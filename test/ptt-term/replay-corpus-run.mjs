import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inventoryCorpus, verifyCorpus, selectPilot, binaryNames, readCorpusFile,
    writeCorpusEvidence, corpusArtwork } from "./replay-corpus.mjs";
import { sha256 } from "./replay-inputs.mjs";

const documentedBinaries = {
    "1181.ans": "7c9454e0297bd2a73e2f490d81538b24fdc2d295ab1ae090dbaa8e0918adc68d",
    "3490.ans": "3a1e2e086bdd7ae94922eb0e7683d1d08e8c5dcb13dde1b06ded788f44ed8734",
    "3491.ans": "16416f389ff893e05add53e864217f0151e87414fe769976b020f2b466196ae1"
};
const knownRefusals = new Set(["ROW_OVERFLOW", "ROW_LIMIT", "RESOURCE_LIMIT", "UNSUPPORTED_CONTROL", "UNSUPPORTED_SGR",
    "INCOMPLETE_ESCAPE", "INCOMPLETE_PAIR", "MALFORMED_PAIR", "UNMAPPED_PAIR", "ANSI_SOURCE_DIAGNOSTICS",
    "INVALID_ANSI_SAUCE"]);

function editorPattern(result, bytes) {
    const { stage, code, offset } = result;
    if (!["import", "save"].includes(stage) || !knownRefusals.has(code)) return `editor:${stage}:${code}`;
    let subtype = "";
    if (Number.isInteger(offset) && ["UNSUPPORTED_CONTROL", "UNSUPPORTED_SGR"].includes(code)) {
        const remainder = bytes.subarray(offset, offset + 1027).toString("latin1");
        const csi = /^\x1b\[([0-?]*)([ -/]*)([@-~])/.exec(remainder);
        if (code === "UNSUPPORTED_SGR" && csi) {
            const parameter = csi[1].split(";").map(Number).find(value =>
                ![0, 1, 5, 25].includes(value) && !(value >= 30 && value <= 37) && !(value >= 40 && value <= 47));
            subtype = `:${parameter}`;
        } else {
            const byte = bytes[offset] === 27 ? bytes[offset + 1] : bytes[offset];
            subtype = csi ? `:CSI-${csi[3]}` : `:byte-${byte?.toString(16).padStart(2, "0")}`;
        }
    }
    return `editor:${stage}:${code}${subtype}`;
}

export async function runCollection({ collection, pilot, only, out, write, ptt, BrowserWindow, identity,
    environment, decodeCapture }) {
    const input = realpathSync(collection);
    const output = out;
    const inventory = inventoryCorpus(input, binaryNames);
    const included = inventory.filter(item => item.disposition === "included");
    assert.equal(inventory.length, 5172);
    assert.equal(included.length, 5168);
    const duplicates = inventory.filter(item => item.disposition === "duplicate");
    assert.deepEqual(duplicates.map(item => [item.name, item.duplicateOf]), [["34.ans", "33.ans"]]);
    for (const item of inventory.filter(item => item.disposition === "binary")) {
        assert.equal(item.sha256, documentedBinaries[item.name], `Binary evidence changed: ${item.name}`);
    }
    const intake = pilot ? new Set(JSON.parse(readFileSync(join(dirname(input), "intake-manifest.json"), "utf8"))
        .files.filter(item => ["B5-0021", "B5-0012", "B5-0018", "B5-0022", "B5-0027"].includes(item.sample_id))
        .map(item => item.sha256_before)) : null;
    const selected = pilot ? selectPilot(input, included, intake) :
        only === undefined ? included : included.filter(item => item.name === only);
    assert.ok(selected.length, `Not an included corpus file: ${only}`);
    writeCorpusEvidence(join(output, "inventory.json"), inventory);
    writeCorpusEvidence(join(output, "selection.json"), selected);
    mkdirSync(join(output, "saved"));
    mkdirSync(join(output, "captures"));
    const ledger = join(output, "files.jsonl");
    writeFileSync(ledger, "", { flag: "wx" });
    const fingerprint = environment(await ptt.executeJavaScript("window.prepareCorpusReplay()"), sha256);
    const editor = new BrowserWindow({ show: false, webPreferences: {
        // Only about:blank plus the local editor module; corpus bytes are never evaluated.
        nodeIntegration: true, contextIsolation: false, sandbox: false, backgroundThrottling: false
    } });
    const editorModule = fileURLToPath(new URL("./corpus-editor.cjs", import.meta.url));
    const counts = { complete: 0, exact: 0, discrepant: 0, refused: 0, failed: 0,
        originalReplayAttempts: 0, savedReplayAttempts: 0, originalsReplayed: 0, savedReplayed: 0 };
    const patterns = new Map();
    try {
        await editor.loadURL("about:blank");
        const resources = await editor.webContents.executeJavaScript(
            `require(${JSON.stringify(editorModule)}).openCorpusEditor().then(value => {
                globalThis.corpusEditor = value; return value.resources;
            })`);
        for (const [index, record] of selected.entries()) {
            const name = record.name;
            const bytes = readCorpusFile(input, record);
            const destination = join(output, "saved", name);
            const source = join(input, name);
            const result = await editor.webContents.executeJavaScript(
                `globalThis.corpusEditor.roundTrip(...${JSON.stringify([source, destination, record.sha256])})`);
            const saved = result.saved ? readFileSync(destination) : null;
            if (saved) assert.equal(sha256(saved), result.saved);
            const { artwork, error: originalFooterError } = corpusArtwork(bytes);
            const { artwork: savedArtwork, error: savedFooterError } = saved ? corpusArtwork(saved) : {};
            const replayInput = [artwork.toString("base64"), savedArtwork?.toString("base64") ?? null];
            const replay = await ptt.executeJavaScript(`window.compareCorpusFiles(...${JSON.stringify(replayInput)})`);
            counts.originalReplayAttempts++;
            if (!replay.original.error) counts.originalsReplayed++;
            if (saved) {
                counts.savedReplayAttempts++;
                if (!replay.saved.error) counts.savedReplayed++;
            }
            const issues = replay.comparison?.patterns ?? [];
            for (const [side, summary] of [["original", replay.original], ["saved", replay.saved]]) {
                if (summary?.error) issues.push(`ptt:${side}:${summary.error}`);
            }
            if (result.code) issues.push(editorPattern(result, artwork));
            const footer = { original: bytes.length - artwork.length, saved: saved && saved.length - savedArtwork.length,
                originalError: originalFooterError, savedError: savedFooterError };
            if (originalFooterError) issues.push("format:original-SAUCE-replayed-raw");
            if (savedFooterError) issues.push("format:saved-SAUCE-replayed-raw");
            if (saved && footer.original && !bytes.subarray(artwork.length).equals(saved.subarray(savedArtwork.length))) {
                issues.push("format:SAUCE-changed");
            }
            const firstExamples = [];
            for (const pattern of issues) {
                if (!patterns.has(pattern)) {
                    patterns.set(pattern, { count: 0, example: name, sourceSha256: record.sha256 });
                    firstExamples.push(pattern);
                }
                patterns.get(pattern).count++;
            }
            let capture;
            if (pilot || only || firstExamples.length) {
                const frames = await ptt.executeJavaScript("window.captureCorpusPair()");
                capture = {};
                for (const [label, { visible, hidden, ...frame }] of Object.entries(frames)) {
                    const prefix = `captures/${name}.${label}`;
                    write(`${prefix}.cells.json`, JSON.stringify(frame) + "\n");
                    capture[label] = {};
                    for (const [phase, image] of [["visible", visible], ["hidden", hidden]]) {
                        if (!image) continue;
                        const { png, evidence } = decodeCapture(image, sha256);
                        write(`${prefix}.${phase}.png`, png);
                        capture[label][phase] = evidence;
                    }
                }
            }
            if (replay.original.error || replay.saved?.error) {
                counts.failed++;
            } else if (result.stage === "complete") {
                counts.complete++;
                counts[issues.length ? "discrepant" : "exact"]++;
            } else if (["import", "save"].includes(result.stage) && knownRefusals.has(result.code)) {
                counts.refused++;
            } else {
                counts.failed++;
            }
            appendFileSync(ledger, JSON.stringify({ name, sourceSha256: record.sha256, result, replay, footer,
                issues, firstExamples, capture }) + "\n");
            if ((index + 1) % 256 === 0) console.log(`Accounted for ${index + 1}/${selected.length} files`);
        }
        assert.equal(counts.originalReplayAttempts, selected.length);
        assert.equal(counts.complete + counts.refused + counts.failed, selected.length);
        verifyCorpus(input, inventory);
        const report = { ...identity, resources, environment: fingerprint,
            sourcePaths: inventory.length, duplicatePaths: duplicates.length, excludedBinaryPaths: binaryNames.size,
            distinctTextPaths: included.length, selected: selected.length, sourcesUnchanged: true, counts,
            strictMatch: counts.exact === selected.length,
            patterns: Object.fromEntries([...patterns].sort(([a], [b]) => a < b ? -1 : 1)) };
        writeCorpusEvidence(join(output, "report.json"), report);
        console.log(JSON.stringify(counts));
    } finally {
        editor.destroy();
    }
}
