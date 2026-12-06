import { AnsiParser } from "./src/js/ansi_parser.js";
import { TermBuf, termColors } from "./src/js/term_buf.js";
import { initUAO, b2uTable } from "./src/conv/uao.js";
import { DEFAULT_PREFS } from "./src/js/pref.js";
import { CanvasRenderer } from "./src/components/Canvas/CanvasRenderer.js";
import { cols, rows, replayCases, replayFixture } from "./replay-core.mjs";
import { inkByHalf, verifyBlankTile } from "./replay-pixels.mjs";
import { classifySweepTile, makeSweepPage, sweepInventory, sweepPageSize } from "./replay-sweep.mjs";

const chw = 13;
const chh = 26;
const { fontFace, colorScheme, smoothAnsiArt, minimumContrast } = DEFAULT_PREFS;
const upstream = { AnsiParser, TermBuf, b2uTable };
const black = [0, 0, 0, 255];

function draw(lines, width, height) {
    const canvas = document.createElement("canvas");
    new CanvasRenderer().draw(canvas, { cols: width, rows: height, chw, chh, fontSize: 26,
        lines, charset: "big5", fontFace, smoothAnsiArt });
    return canvas;
}

function readTile(canvas, row, column) {
    return canvas.getContext("2d").getImageData(column * chw, row * chh, 2 * chw, chh).data;
}

function controls() {
    const terminal = new TermBuf(6, 2, "ptt");
    const parser = new AnsiParser(terminal, { stream: { isUtf8: false } });
    // Three two-cell tiles per row: blank, literal ?, and visible DBCS control.
    const textBytes = text => Array.from(text, char => char.charCodeAt(0));
    parser.feed(Uint8Array.from([
        ...textBytes("  ? "), 0xa4, 0xa4, ...textBytes("\r\n"),
        ...textBytes("\x1b[31;40m \x1b[32;44m \x1b[31;40m?\x1b[32;44m \x1b[31;40m"),
        0xa4, ...textBytes("\x1b[32;44m"), 0xa4
    ]));
    const canvas = draw(terminal.lines, 6, 2);
    const tiles = [0, 1].map(row => [0, 2, 4].map(column => readTile(canvas, row, column)));
    const blue = [0, 0, 128, 255];
    const evidence = {
        blank: verifyBlankTile(tiles[0][0], chw, [black, black]),
        splitBlank: verifyBlankTile(tiles[1][0], chw, [black, blue]),
        question: { inkByHalf: inkByHalf(tiles[0][1], tiles[0][0], chw) },
        han: { inkByHalf: inkByHalf(tiles[0][2], tiles[0][0], chw) },
        splitQuestion: { inkByHalf: inkByHalf(tiles[1][1], tiles[1][0], chw) },
        splitHan: { inkByHalf: inkByHalf(tiles[1][2], tiles[1][0], chw) }
    };
    return { canvas, evidence, questions: tiles.map(tilesInRow => tilesInRow[1]) };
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

window.captureReplay = async (input, allowlist) => {
    initUAO();
    const { terminal, cells, instances, diagnostics } = replayFixture(Uint8Array.from(input), upstream, allowlist);
    const environment = await prepareCanvas();
    const screen = draw(terminal.lines, cols, rows);
    const reference = terminal.lines.map(line => line.slice());
    const located = instances.filter(({ observed, differences }) => observed && !differences.includes("cell-pair"));
    for (const { observed: { row, column } } of located) {
        const cell = terminal.lines[row][column];
        reference[row][column] = Object.assign(Object.create(Object.getPrototypeOf(cell)), cell, { ch: " " });
    }
    const blankScreen = draw(reference, cols, rows);
    const control = controls();
    for (const entry of instances) {
        if (!entry.observed || entry.differences.includes("cell-pair")) {
            entry.pixelUnavailableReason = entry.observed ? "no intact two-cell glyph" : "no matching replay event";
            continue;
        }
        const { row, column } = entry.observed;
        const tile = readTile(screen, row, column);
        const blank = readTile(blankScreen, row, column);
        const ink = inkByHalf(tile, blank, chw);
        const questionDiff = inkByHalf(tile, control.questions[entry.expected.variant === "split" ? 1 : 0], chw);
        entry.pixels = { inkByHalf: ink, appearance: ink.some(Boolean) ? "visible" : "blank",
            matchesLiteralQuestionTile: !questionDiff.some(Boolean) };
    }
    return {
        cells, instances, diagnostics, controls: control.evidence,
        screen: screen.toDataURL(), controlsImage: control.canvas.toDataURL(),
        environment
    };
};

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
