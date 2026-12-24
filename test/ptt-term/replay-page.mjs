import { AnsiParser } from "./src/js/ansi_parser.js";
import { TermBuf, termColors } from "./src/js/term_buf.js";
import { initUAO, b2uTable } from "./src/conv/uao.js";
import { DEFAULT_PREFS } from "./src/js/pref.js";
import { CanvasRenderer } from "./src/components/Canvas/CanvasRenderer.js";
import { cols, rows, replayCases, replayCheckpoints, replayCorpusStream, compareCorpusReplay,
    ScrollEvidenceLimit } from "./replay-core.mjs";
import { inkByHalf, verifyBlankTile } from "./replay-pixels.mjs";
import { classifySweepTile, makeSweepPage, sweepInventory, sweepPageSize } from "./replay-sweep.mjs";

const chw = 13;
const chh = 26;
const { fontFace, colorScheme, smoothAnsiArt, minimumContrast } = DEFAULT_PREFS;
const upstream = { AnsiParser, TermBuf, b2uTable };
const black = [0, 0, 0, 255];

function draw(lines, width, height, smoothing = smoothAnsiArt) {
    const canvas = document.createElement("canvas");
    new CanvasRenderer().draw(canvas, { cols: width, rows: height, chw, chh, fontSize: 26,
        lines, charset: "big5", fontFace, smoothAnsiArt: smoothing });
    return canvas;
}

function readTile(canvas, row, column) {
    return canvas.getContext("2d").getImageData(column * chw, row * chh, 2 * chw, chh).data;
}

async function prepareCanvas() {
    if (devicePixelRatio !== 1) throw new Error(`Expected DPR 1, got ${devicePixelRatio}`);
    const loaded = await document.fonts.load("26px SymMingLiu");
    await document.fonts.ready;
    if (!loaded.some(face => face.status === "loaded")) throw new Error("Pinned SymMingLiu web font did not load");
    const tableDigest = await crypto.subtle.digest("SHA-256", b2uTable.buffer);
    return {
        fontFace, colorScheme, smoothAnsiArt, minimumContrast,
        palette: [...termColors], dpr: devicePixelRatio, cell: [chw, chh], fontSize: 26,
        b2uTableSha256: Array.from(new Uint8Array(tableDigest), b => b.toString(16).padStart(2, "0")).join("")
    };
}

function readPixels(canvas) {
    const rgba = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    return new Uint32Array(rgba.buffer);
}

function captureFrame({ cells, end }, lines) {
    const visible = draw(lines, cols, rows);
    const withBlink = cells.some(line => line.some(cell => cell.blink));
    let hidden;
    if (withBlink) {
        document.body.classList.add("blink--active");
        try {
            hidden = draw(lines, cols, rows);
        } finally {
            document.body.classList.remove("blink--active");
        }
    }
    const blanks = lines.map(line => line.map(cell =>
        Object.assign(Object.create(Object.getPrototypeOf(cell)), cell, { ch: " " })));
    const visiblePixels = readPixels(visible);
    const hiddenPixels = hidden ? readPixels(hidden) : visiblePixels;
    const background = readPixels(draw(blanks, cols, rows));
    const probes = [];
    const changedCells = [];
    for (const [row, line] of cells.entries()) {
        for (const [column, cell] of line.entries()) {
            let ink = 0;
            let hiddenInk = 0;
            let changed = 0;
            let backgroundMismatches = 0;
            for (let y = row * chh; y < (row + 1) * chh; y++) {
                const start = y * visible.width + column * chw;
                for (let i = start; i < start + chw; i++) {
                    const foreground = visiblePixels[i] !== background[i];
                    ink += Number(foreground);
                    hiddenInk += Number(hiddenPixels[i] !== background[i]);
                    if (visiblePixels[i] !== hiddenPixels[i]) {
                        changed++;
                        if (!foreground) backgroundMismatches++;
                    }
                }
            }
            if (cell.isDBCSTrail || (cell.ch !== " " && cell.ch !== "")) {
                const trail = line[column + 1];
                const split = Boolean(cell.isDBCSLead && trail?.isDBCSTrail &&
                    (cell.fg !== trail.fg || cell.bg !== trail.bg || cell.bright !== trail.bright ||
                        cell.blink !== trail.blink || cell.invert !== trail.invert));
                probes.push({ row, column, ink, split });
            }
            if (changed) changedCells.push({ row, column, changed, visibleInk: ink, hiddenInk, backgroundMismatches });
        }
    }
    return { cells, end, probes, changedCells, visible: visible.toDataURL(), hidden: hidden?.toDataURL() };
}

window.captureStreams = async streams => {
    initUAO();
    const environment = await prepareCanvas();
    const captures = streams.map(({ bytes, checkpoints }) =>
        replayCheckpoints(Uint8Array.from(bytes), upstream, checkpoints, captureFrame));
    return { environment, captures };
};

let corpusPair;
window.prepareCorpusReplay = () => {
    initUAO();
    return prepareCanvas();
};

window.compareCorpusFiles = async (original, saved) => {
    function replay(encoded) {
        try {
            return replayCorpusStream(Uint8Array.from(atob(encoded), char => char.charCodeAt(0)), upstream);
        } catch (error) {
            if (!(error instanceof ScrollEvidenceLimit)) throw error;
            return { error: "SCROLL_EVIDENCE_LIMIT" };
        }
    }
    const before = replay(original);
    const after = saved === null ? null : replay(saved);
    corpusPair = { before, after };
    const summary = async capture => {
        if (capture.error) return capture;
        const bytes = new TextEncoder().encode(JSON.stringify([capture.departed, capture.cells, capture.end]));
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        return { scrolledRows: capture.departed.length, end: capture.end,
            sha256: Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("") };
    };
    return {
        original: await summary(before), saved: after && await summary(after),
        comparison: after && !before.error && !after.error && compareCorpusReplay(before, after)
    };
};

window.captureCorpusPair = () => Object.fromEntries(Object.entries(corpusPair)
    .filter(([, capture]) => capture && !capture.error).map(([label, capture]) => {
        const { departed, lines } = capture;
        return [label, { ...captureFrame(capture, lines), departed }];
    }));

let characterSweep;

window.beginCharacterSweep = async () => {
    initUAO();
    const environment = await prepareCanvas();
    const entries = sweepInventory(b2uTable);
    const terminal = new TermBuf(10, 1, "ptt");
    // Draw controls through the same two-cell path, without adding artificial
    // Unicode or invalid encodings to the raw sweep pages.
    for (const ch of [" ", "中", "\ufffd", "\uffff"]) terminal.putDBCS(ch);
    const canvas = draw(terminal.lines, 10, 1);
    const [blank, han, replacement, missing] = [0, 2, 4, 6].map(column => readTile(canvas, 0, column));
    const blankEvidence = verifyBlankTile(blank, chw, [black, black]);
    const controls = { blank: blankEvidence, han: inkByHalf(han, blank, chw),
        replacement: inkByHalf(replacement, blank, chw), missing: inkByHalf(missing, blank, chw) };
    characterSweep = { entries, blank, placeholders: { replacement, missing } };
    return { environment, controls, controlsImage: canvas.toDataURL(),
        inventory: { mappedPairs: entries.length, distinctIdentities: new Set(entries.map(([, ch]) => ch)).size,
            pageCount: Math.ceil(entries.length / sweepPageSize) } };
};

window.drawingAuditInventory = () => sweepInventory(b2uTable);

window.captureSweepPage = page => {
    const { entries, blank, placeholders } = characterSweep;
    const start = page * sweepPageSize;
    const { bytes, expected } = makeSweepPage(entries.slice(start, start + sweepPageSize));
    const { terminal, cells, instances, diagnostics } = replayCases(bytes, upstream, expected);
    const canvas = draw(terminal.lines, cols, rows);
    for (const entry of instances) {
        if (entry.differences.length) {
            entry.outcome = "decode-discrepancy";
            continue;
        }
        const { row, column, ch } = entry.observed;
        entry.pixels = classifySweepTile(readTile(canvas, row, column), blank, placeholders, chw, ch);
        entry.outcome = entry.pixels.appearance;
    }
    return { bytes: [...bytes], cells, instances, diagnostics, screen: canvas.toDataURL() };
};

window.captureDrawingAudit = (encoded, placements, withUnsmoothed) => {
    const { lines, cells, departed } = replayCorpusStream(Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0)), upstream);
    if (departed.length) throw new Error("Drawing audit sheet scrolled");
    return {
        cells: placements.map(({ row, column, width }) => cells[row].slice(column, column + width)),
        visible: draw(lines, cols, rows).toDataURL(),
        ...(withUnsmoothed ? { unsmoothed: draw(lines, cols, rows, false).toDataURL() } : {})
    };
};

window.captureDrawingFixture = encoded => {
    const { lines, cells, departed } = replayCorpusStream(Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0)), upstream);
    const mode = smoothing => {
        const visible = draw(lines, cols, rows, smoothing).toDataURL();
        if (!cells.some(row => row.some(cell => cell.blink))) return { visible };
        document.body.classList.add("blink--active");
        try {
            return { visible, hidden: draw(lines, cols, rows, smoothing).toDataURL() };
        } finally {
            document.body.classList.remove("blink--active");
        }
    };
    return { cells, scrolledRows: departed.length, smoothed: mode(smoothAnsiArt), unsmoothed: mode(false) };
};
