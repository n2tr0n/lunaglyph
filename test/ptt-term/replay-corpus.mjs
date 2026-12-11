import assert from "node:assert/strict";
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { readAnsiDimensions } from "../../app/big5/ansi-sauce.js";
import { sha256 } from "./replay-inputs.mjs";

export const binaryNames = new Set(["1181.ans", "3490.ans", "3491.ans"]);

export function collectionOutputPath(input, out) {
    const selected = resolve(out);
    const canonical = join(realpathSync(dirname(selected)), basename(selected));
    const fromInput = relative(realpathSync(input), canonical);
    assert.ok(fromInput === ".." || fromInput.startsWith(`..${sep}`), "Output must be outside the source directory");
    return canonical;
}

export function corpusArtwork(bytes) {
    try {
        return readAnsiDimensions(bytes);
    } catch (error) {
        if (error.code !== "INVALID_ANSI_SAUCE") throw error;
        // A rejected footer has no trusted boundary. Report a raw replay, not
        // an artwork-only comparison against a guessed byte prefix.
        return { artwork: bytes, error: { code: error.code, offset: error.offset, message: error.message } };
    }
}

function namesIn(dir) {
    return readdirSync(dir, { withFileTypes: true }).filter(entry => /\.ans$/i.test(entry.name))
        .map(entry => {
            assert.ok(entry.isFile(), `Expected a regular corpus file: ${entry.name}`);
            return entry.name;
        }).sort();
}

export function inventoryCorpus(dir, exclusions) {
    const seen = new Map();
    return namesIn(dir).map(name => {
        const bytes = readFileSync(join(dir, name));
        const hash = sha256(bytes);
        const entry = { name, size: bytes.length, sha256: hash };
        if (exclusions.has(name)) return { ...entry, disposition: "binary" };
        if (seen.has(hash)) return { ...entry, disposition: "duplicate", duplicateOf: seen.get(hash) };
        seen.set(hash, name);
        return { ...entry, disposition: "included" };
    });
}

export function verifyCorpus(dir, records) {
    assert.deepEqual(namesIn(dir), records.map(({ name }) => name), "Corpus paths changed");
    for (const record of records) readCorpusFile(dir, record);
}

export function readCorpusFile(dir, record) {
    const bytes = readFileSync(join(dir, record.name));
    assert.equal(bytes.length, record.size, `Source size changed: ${record.name}`);
    assert.equal(sha256(bytes), record.sha256, `Source hash changed: ${record.name}`);
    return bytes;
}

function features(bytes, sourceByHash, hash) {
    const text = bytes.toString("latin1");
    const rows = text.replace(/\x1b\[[0-9;]*m/g, "").split(/\r?\n/);
    const tags = [];
    if (/[\x81-\xfe]\x1b\[[0-9;]*m[\x40-\x7e\xa1-\xfe]/.test(text)) tags.push("split-candidate");
    if (/\x1b\[(?:\d+;)*5[;m]/.test(text)) tags.push("blink");
    if (/[\x81-\xa0\xfa-\xfe][\x40-\x7e\xa1-\xfe]/.test(rows.join("\n"))) tags.push("UAO-candidate");
    if (rows.some(row => row.length > 80)) tags.push("wide");
    if (rows.length > 24) tags.push("tall");
    if (/\x1b(?:\[[0-9;]*)?$/.test(text)) tags.push("escape-tail");
    if (/\x1b\[[0-9;]*[A-Za-ln-z]|\x1b[^\[]/.test(text)) tags.push("non-SGR");
    if (!text.includes("\x1b")) tags.push("plain");
    if (tags.length === 0) tags.push("ordinary");
    if (sourceByHash.has(hash)) tags.push("intake-reference");
    return tags;
}

export function selectPilot(dir, included, intake) {
    const candidates = included.map(record => ({
        ...record, tags: features(readCorpusFile(dir, record), intake, record.sha256)
    })).sort((a, b) => a.sha256 < b.sha256 ? -1 : 1);
    const selected = new Map();
    for (const [tag, quota] of [
        ["intake-reference", 5], ["plain", 2], ["escape-tail", 5], ["non-SGR", 5], ["ordinary", 5],
        ["split-candidate", 6], ["blink", 5], ["UAO-candidate", 6], ["wide", 5], ["tall", 6]
    ]) {
        const distinct = candidates.filter(record => record.tags.includes(tag) && !selected.has(record.name));
        for (const record of distinct.slice(0, quota)) selected.set(record.name, { ...record, stratum: tag });
    }
    for (const record of candidates) {
        if (selected.size === 50) break;
        if (!selected.has(record.name)) selected.set(record.name, { ...record, stratum: "hash-fill" });
    }
    assert.equal(selected.size, 50);
    return [...selected.values()];
}

export function writeCorpusEvidence(file, report) {
    writeFileSync(file, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
}
