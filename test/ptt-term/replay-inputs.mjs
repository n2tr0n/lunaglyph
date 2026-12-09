import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

export const revision = "c782dff8a88449a6402e63a21b28c2db2b0e00d2";
export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
export const upstreamHashes = JSON.parse(readFileSync(new URL("./upstream-sha256.json", import.meta.url)));

const selections = new Map([
    ["B5-0021", { row: 10, name: "ordinary" }],
    ["B5-0012", { row: 10, name: "split" }],
    ["B5-0018", { row: 10, name: "early" }],
    ["B5-0022", { row: 10, name: "blink" }],
    ["B5-0027", { row: 15, name: "long-row" }]
]);

export function readSample(corpus, sample) {
    const selection = selections.get(sample);
    if (!selection) throw new Error(`Unsupported sample: ${sample}`);
    const manifest = JSON.parse(readFileSync(join(corpus, "intake-manifest.json"), "utf8"));
    const records = manifest.files.filter(entry => entry.sample_id === sample);
    const [record] = records;
    if (records.length !== 1 || record.file_role !== "raw" ||
        !/^ANS\/\d+\.ans$/i.test(record.relative_path) ||
        !/^[0-9a-f]{64}$/.test(record.sha256_before) || record.sha256_before !== record.sha256_after) {
        throw new Error(`Invalid intake record for ${sample}`);
    }
    const dir = realpathSync(join(corpus, "intake", "ANS"));
    const file = join(dir, record.relative_path.slice(4));
    if (realpathSync(file) !== file) throw new Error(`Source file is a symlink for ${sample}`);
    const bytes = readFileSync(file);
    if (bytes.length !== record.byte_size || sha256(bytes) !== record.sha256_before) {
        throw new Error(`Source hash or byte length mismatch for ${sample}`);
    }
    let endOfRow = -1;
    for (let row = 0; row < selection.row; row++) {
        endOfRow = bytes.indexOf(0x0a, endOfRow + 1);
        if (endOfRow < 0) throw new Error(`Missing physical row ${selection.row} in ${sample}`);
    }
    if (bytes[endOfRow - 1] === 0x0d) endOfRow--;
    return { file, bytes, checkpoints: [{ name: selection.name, offset: endOfRow },
        { name: "eof", offset: bytes.length }] };
}

export function readUpstream(directory) {
    const assets = new Map();
    for (const [file, expected] of Object.entries(upstreamHashes)) {
        let content;
        try {
            content = readFileSync(join(directory, file));
        } catch (error) {
            throw new Error(`Missing pinned ptt-term asset: ${file}`, { cause: error });
        }
        if (sha256(content) !== expected) throw new Error(`Pinned ptt-term asset hash mismatch: ${file}`);
        assets.set(file, content);
    }
    return assets;
}
