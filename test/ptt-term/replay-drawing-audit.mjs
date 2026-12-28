import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readSample } from "./replay-inputs.mjs";
import { corpusArtwork } from "./replay-corpus.mjs";

const contexts = ["isolated", "horizontal", "vertical"];
const sheetSize = 50;
const drawing = /[\u2500-\u259f\u25a0\u25e2-\u25e5\uffe3]/u;
const hexKey = pair => pair.toString(16).toUpperCase().padStart(4, "0");

function makeSheet(entries) {
    const lines = Array.from({ length: 24 }, () => []);
    entries.forEach((entry, index) => {
        const row = Math.floor(index / 10) * 5;
        const column = (index % 10) * 8 + 1;
        const bytes = Buffer.from(entry.hex, "hex");
        const width = bytes.length;
        entry.placements = [
            { row, column },
            { row, column: column + 3 },
            { row, column: column + 3 + width },
            { row: row + 2, column },
            { row: row + 3, column }
        ].map(placement => {
            lines[placement.row].push({ ...placement, width, bytes });
            return lines[placement.row].at(-1);
        });
    });
    const raw = [];
    lines.forEach((line, row) => {
        let column = 0;
        for (const placement of line) {
            raw.push(...Array(placement.column - column).fill(32));
            placement.offset = raw.length;
            raw.push(...placement.bytes);
            delete placement.bytes;
            column = placement.column + placement.width;
        }
        if (row === lines.length - 1) raw.push(32);
        else raw.push(13, 10);
    });
    return Buffer.from(raw);
}

function measure(image, cell, { row, column, width }, context, placeholders) {
    const [cw, ch] = cell;
    const w = width * cw * (context === "horizontal" ? 2 : 1);
    const h = ch * (context === "vertical" ? 2 : 1);
    const start = row * ch * image.evidence.width + column * cw;
    const stride = image.evidence.width * 4;
    let ink = 0, partial = 0, solidJoin = 0;
    let left = w, right = -1, top = h, bottom = -1;
    const tile = placeholders && width === 2 && context === "isolated" ? Buffer.alloc(w * h * 4) : null;
    for (let y = 0; y < h; y++) {
        const offset = start * 4 + y * stride;
        if (tile) image.rgba.copy(tile, y * w * 4, offset, offset + w * 4);
        for (let x = 0; x < w; x++) {
            const pixel = image.rgba[offset + x * 4];
            if (!pixel) continue;
            ink++;
            if (pixel !== 192) partial++;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
            if (pixel === 192 && ((context === "vertical" && y === ch && image.rgba[offset + x * 4 - stride] === 192) ||
                (context === "horizontal" && x === w / 2 && image.rgba[offset + x * 4 - 4] === 192))) solidJoin++;
        }
    }
    return { ink, partial, solidJoin, bounds: ink ? [left / w, top / h, (right + 1) / w, (bottom + 1) / h] : null,
        ...(tile ? { placeholderMatches: Object.entries(placeholders).filter(([, control]) => tile.equals(control)).map(([name]) => name) } : {}) };
}

function measureContexts(image, cell, placements, placeholders) {
    return Object.fromEntries(contexts.map((context, index) =>
        [context, measure(image, cell, placements[[0, 1, 3][index]], context, placeholders)]));
}

function compare(entry) {
    const { editor, ptt } = entry;
    const differences = [];
    if (!editor.expected || !ptt.expected) differences.push("mapping-only");
    else if (editor.expected !== ptt.expected) differences.push("identity");
    if (ptt.status === "decode-discrepancy") differences.push("ptt-decode");
    if (editor.status === "missing-glyph") differences.push("editor-missing");
    if (ptt.status === "suspected-placeholder") differences.push("ptt-placeholder");
    if (editor.pixels && ptt.pixels && Boolean(editor.pixels.isolated.ink) !== Boolean(ptt.pixels.isolated.ink)) {
        differences.push("ink-presence");
    }
    if (drawing.test(ptt.expected ?? "") && editor.expected === ptt.expected && editor.pixels && ptt.pixels) {
        for (const direction of ["horizontal", "vertical"]) {
            if (Boolean(editor.pixels[direction].solidJoin) !== Boolean(ptt.pixels[direction].solidJoin)) {
                differences.push(`${direction}-join`);
            }
        }
    }
    return differences;
}

function mixedFixture(pttInventory, editorInventory) {
    const pairs = new Map();
    for (const [hex, ch] of pttInventory) {
        if (editorInventory.get(hex)?.ch === ch && !pairs.has(ch)) pairs.set(ch, Buffer.from(hex, "hex"));
    }
    const row = text => Buffer.concat(Array.from(text, ch => {
        const bytes = pairs.get(ch);
        assert.ok(bytes, `Missing fixture character ${ch}`);
        return bytes;
    }));
    const crlf = Buffer.from("\r\n");
    const block = pairs.get("▕");
    return Buffer.concat([
        row("┌─┬─┐  ╔═╦═╗  ◢▂▃◣  ╱╲╳  ▓■█"), crlf,
        row("├─┼─┤  ╠═╬═╣  ◥▆▇◤  ╲╱╳  ▁▔█"), crlf,
        row("└─┴─┘  ╚═╩═╝  ▏▎▍▌▋▊▉▕"), crlf,
        Buffer.from("\x1b[32;44m"), block.subarray(0, 1), Buffer.from("\x1b[0;5;31;40m"),
        block.subarray(1), Buffer.from("\x1b[0m"), crlf,
        Buffer.alloc(78, 32), block
    ]);
}

async function captureFixtures({ execPtt, execEditor, pttInventory, editorInventory, decodeCapture, sha256, write, corpus }) {
    const fixtures = [
        ["welcome-logo", readFileSync(new URL("../../assets/ansi/NI-LOGO1.ANS", import.meta.url))],
        ["mixed-drawing", mixedFixture(pttInventory, editorInventory)],
        ["block-joins", Buffer.from([
            "\xa2\x62\xa2\x69", "\xa2\x65\xa2\x65\xa2\x69", "\xa2\x62\xa2\x65\xa2\x68",
            "\xa2\x69\xa2\x69\xa2\x69", "\xa2\x69  \xa2\x69", "\xa2\x69\xa2\x69\xa2\x69",
            "\xa2\x1b[31m\x65\xa2\x68\x1b[0m", "\xa2\x62\x1b[5m\xa2\x68\x1b[0m",
            " \x1b[43m \x1b[0m ", " \x1b[33m\xa2\x6f\x1b[0m", "  \x1b[43m \x1b[0m ",
            "", "", "\x1b[30;47m\xa2\x79\x1b[0m", "\x1b[47m  \x1b[0m\xa2\x6d",
            "", "", "  \xa2\x69\xa2\xab", "\x1b[47m  \x1b[0m\xa2\x69",
        ].join("\r\n"), "latin1")]
    ];
    if (corpus) {
        for (const id of ["B5-0021", "B5-0012", "B5-0022", "B5-0027"]) fixtures.push([id, readSample(corpus, id).bytes]);
    }
    const results = [];
    for (const [name, raw] of fixtures) {
        const { artwork, error } = corpusArtwork(raw);
        const ptt = await execPtt(`window.captureDrawingFixture(${JSON.stringify(artwork.toString("base64"))})`);
        const args = JSON.stringify(raw.toString("base64"));
        const editor = await execEditor(`globalThis.drawingAudit.fixture(${args}, ${name === "mixed-drawing"})`);
        const editorSmoothed = await execEditor(`globalThis.drawingAudit.fixture(${args}, false, true)`);
        const save = (label, data) => {
            if (!data) return null;
            const image = decodeCapture(data, sha256);
            write(`${name}.${label}.png`, image.png);
            return image;
        };
        const variants = [["ptt", ptt.smoothed], ["ptt-unsmoothed", ptt.unsmoothed], ["editor", editor], ["editor-smoothed", editorSmoothed]];
        const captures = variants.map(([label, variant]) => [label, {
            visible: save(label, variant.visible),
            hidden: save(`${label}-hidden`, variant.hidden)
        }]);
        if (name === "block-joins") {
            const images = Object.fromEntries(captures);
            const probe = (image, cellWidth, cellHeight, row, x, y, phase) => {
                const {rgba, evidence: {width}} = image[phase];
                const offset = ((row * cellHeight + Math.floor(y * cellHeight)) * width + Math.floor(x * cellWidth)) * 4;
                return [...rgba.subarray(offset, offset + 3)];
            };
            for (const [row, x, y, phase, color] of [
                [0, 1.85, 0.62, "visible", 0], [1, 3.85, 0.32, "visible", 0],
                [2, 0.02, 0.91, "visible", 0], [2, 5.95, 0.08, "visible", 192],
                [4, 3.5, 0.4, "visible", 0], [6, 1.95, 0.47, "visible", 128],
                [7, 1.95, 0.62, "visible", 192], [7, 1.95, 0.62, "hidden", 0],
                [8, 2.02, 0.98, "visible", 128],
                [14, 2.35, 0.025, "visible", 0], [14, 3.75, 0.975, "visible", 192],
                [18, 3.75, 0.525, "visible", 192]
            ]) {
                const reference = probe(images.ptt, 13, 26, row, x, y, phase);
                assert.equal(reference[0], color, `pinned ptt-term probe ${row},${x},${y},${phase}`);
                assert.deepEqual(probe(images["editor-smoothed"], 10, 20, row, x, y, phase), reference, `LunaGlyph probe ${row},${x},${y},${phase}`);
            }
        }
        const screens = Object.fromEntries(captures.map(([label, images]) => [label, {
            visible: images.visible?.evidence,
            hidden: images.hidden?.evidence
        }]));
        if (name === "welcome-logo" || name === "mixed-drawing") assert.ok(editor.visible, `${name}: ${editor.code}`);
        if (name === "mixed-drawing") assert.ok(editor.hidden && ptt.smoothed.hidden, "Mixed fixture must exercise both blink phases");
        write(`${name}.ptt.cells.json`, JSON.stringify(ptt.cells) + "\n");
        results.push({ name, inputSha256: sha256(raw), artworkSha256: sha256(artwork), scrolledRows: ptt.scrolledRows,
            footerBytes: raw.length - artwork.length, footerError: error,
            editor: { ...editor, visible: undefined, hidden: undefined }, screens });
    }
    return results;
}

export async function runDrawingAudit({ ptt, BrowserWindow, identity, captureEnvironment, decodeCapture, sha256, write, corpus, fixturesOnly }) {
    const execPtt = script => ptt.executeJavaScript(script);
    const baseline = await execPtt("window.beginCharacterSweep()");
    const environment = captureEnvironment(baseline.environment, sha256);
    const controls = decodeCapture(baseline.controlsImage, sha256);
    const placeholders = Object.fromEntries([["replacement", 4], ["missing", 6]].map(([name, column]) => {
        const tile = Buffer.alloc(26 * 26 * 4);
        for (let y = 0; y < 26; y++) {
            const start = (y * controls.evidence.width + column * 13) * 4;
            controls.rgba.copy(tile, y * 26 * 4, start, start + 26 * 4);
        }
        return [name, tile];
    }));
    const pttInventory = new Map((await execPtt("window.drawingAuditInventory()")).map(([pair, ch]) => [hexKey(pair), ch]));
    for (let byte = 32; byte <= 126; byte++) pttInventory.set(byte.toString(16).toUpperCase(), String.fromCharCode(byte));
    const editorWindow = new BrowserWindow({ show: false, webPreferences: {
        nodeIntegration: true, contextIsolation: false, sandbox: false, backgroundThrottling: false
    } });
    try {
        await editorWindow.loadURL("about:blank");
        const execEditor = script => editorWindow.webContents.executeJavaScript(script);
        const module = fileURLToPath(new URL("./corpus-editor.cjs", import.meta.url));
        const { inventory, resources } = await execEditor(`require(${JSON.stringify(module)}).openDrawingAudit().then(audit => {
            globalThis.drawingAudit = audit;
            return { inventory: audit.inventory, resources: audit.resources };
        })`);
        const editorInventory = new Map(inventory.map(entry => [entry.hex, entry]));
        const keys = [...new Set([...pttInventory.keys(), ...editorInventory.keys()])].sort();
        const groups = Map.groupBy(keys, hex => {
            const entry = editorInventory.get(hex);
            const status = !entry ? "unmapped" : entry.available || entry.retiredPrivate ? "visible" : "missing-glyph";
            return `${status}:${pttInventory.has(hex)}`;
        });
        const fixtures = await captureFixtures({ execPtt, execEditor, pttInventory, editorInventory,
            decodeCapture, sha256, write, corpus });
        if (fixturesOnly) {
            write("report.json", JSON.stringify({ ...identity, environment, resources, fixtures }) + "\n");
            console.log(`Compared ${fixtures.length} drawing fixtures in both smoothing modes`);
            return;
        }
        const counts = {};
        const pages = [];
        const seen = new Set();
        for (const [group, members] of groups) {
            const [editorStatus] = group.split(":");
            for (let first = 0; first < members.length; first += sheetSize) {
                const entries = members.slice(first, first + sheetSize).map(hex => ({ hex,
                    ptt: { expected: pttInventory.get(hex) ?? null },
                    editor: { expected: editorInventory.get(hex)?.ch ?? null, status: editorStatus,
                        retiredPrivate: editorInventory.get(hex)?.retiredPrivate ?? false }
                }));
                const name = `page-${String(pages.length + 1).padStart(3, "0")}`;
                const raw = makeSheet(entries);
                const placements = entries.flatMap(entry => entry.placements);
                const encoded = raw.toString("base64");
                const withUnsmoothed = entries.some(entry => drawing.test(entry.ptt.expected ?? ""));
                const pttCapture = await execPtt(`window.captureDrawingAudit(${JSON.stringify(encoded)}, ${JSON.stringify(placements)}, ${withUnsmoothed})`);
                const editorArgs = [encoded, placements, entries.map(entry => entry.hex), editorStatus];
                const editorCapture = await execEditor(`globalThis.drawingAudit.capture(...${JSON.stringify(editorArgs)})`);
                assert.equal(pttCapture.cells.length, placements.length);
                if (editorStatus === "unmapped") {
                    assert.deepEqual(editorCapture.refusals, entries.map(() => "UNMAPPED_PAIR"));
                } else assert.equal(editorCapture.cells.length, placements.length);
                const saveImage = (label, data) => {
                    if (!data) return null;
                    const image = decodeCapture(data, sha256);
                    write(`${name}.${label}.png`, image.png);
                    return image;
                };
                const pttImage = saveImage("ptt", pttCapture.visible);
                const editorImage = saveImage("editor", editorCapture.visible);
                const unsmoothed = saveImage("ptt-unsmoothed", pttCapture.unsmoothed);
                const editorCell = [resources.rendering.cellWidth, resources.rendering.cellHeight];
                for (const [index, entry] of entries.entries()) {
                    const start = index * entry.placements.length;
                    const { ptt: terminal, editor } = entry;
                    terminal.placementCells = pttCapture.cells.slice(start, start + entry.placements.length);
                    terminal.cells = terminal.placementCells[0];
                    terminal.pixels = measureContexts(pttImage, environment.cell, entry.placements, placeholders);
                    const width = entry.hex.length / 2;
                    const decoded = terminal.placementCells.every(([lead, trail]) => lead.ch === terminal.expected &&
                        lead.isDBCSLead === (width === 2) && !lead.isDBCSTrail && (width === 1 || trail.isDBCSTrail));
                    const candidate = terminal.pixels.isolated.placeholderMatches?.some(match =>
                        match !== "replacement" || terminal.expected !== "\ufffd");
                    terminal.status = !terminal.expected ? "unmapped" : !decoded ? "decode-discrepancy" :
                        !terminal.pixels.isolated.ink ? "blank" : candidate ? "suspected-placeholder" : "visible";
                    if (unsmoothed && drawing.test(terminal.expected ?? "")) {
                        terminal.unsmoothed = measureContexts(unsmoothed, environment.cell, entry.placements);
                    }
                    if (editorCapture.cells) {
                        editor.placementCells = editorCapture.cells.slice(start, start + entry.placements.length);
                        editor.cells = editor.placementCells[0];
                        for (const cells of editor.placementCells) {
                            assert.equal(Buffer.from(cells[0].bytes).toString("hex").toUpperCase(), entry.hex);
                            assert.equal(cells.length, width);
                            assert.ok(cells.every(cell => cell.owner === 0));
                        }
                    } else editor.refusal = editorCapture.refusals[index];
                    if (editorImage) {
                        editor.pixels = measureContexts(editorImage, editorCell, entry.placements);
                        if (!editor.pixels.isolated.ink) editor.status = "blank";
                    }
                    entry.differences = compare(entry);
                    for (const difference of entry.differences) counts[difference] = (counts[difference] ?? 0) + 1;
                    assert.ok(!seen.has(entry.hex), `Repeated audit item ${entry.hex}`);
                    seen.add(entry.hex);
                }
                write(`${name}.ans`, raw);
                pages.push({ name, inputSha256: sha256(raw), entries,
                    screens: { ptt: pttImage.evidence, editor: editorImage?.evidence, unsmoothed: unsmoothed?.evidence } });
            }
        }
        assert.equal(seen.size, keys.length);
        write("report.json", JSON.stringify({ ...identity, environment, resources, counts,
            inventory: { union: keys.length, ptt: pttInventory.size, editor: editorInventory.size }, fixtures, pages }) + "\n");
        console.log(`Compared ${seen.size} byte sequences in ${pages.length} sheets`);
    } finally {
        editorWindow.destroy();
    }
}
