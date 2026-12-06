import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const revision = "c782dff8a88449a6402e63a21b28c2db2b0e00d2";
export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
export const upstreamHashes = JSON.parse(readFileSync(new URL("./upstream-sha256.json", import.meta.url)));

export function readFixture(file) {
    const bytes = readFileSync(file);
    if (bytes.length !== 4644 || sha256(bytes) !== "91435d2826da2366629d2efff3c5821b50c06a437e576896b638f46e02a9d0de") {
        throw new Error("Unexpected UMing HK fixture SHA-256 or byte length");
    }
    return bytes;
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
