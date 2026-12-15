const crypto = require("node:crypto");
const fs = require("node:fs/promises");

function fail(code, message, offset) {
    const error = new Error(message);
    error.code = code;
    if (offset !== undefined) error.offset = offset;
    throw error;
}

function hash(bytes) { return crypto.createHash("sha256").update(bytes).digest("hex"); }
function freeze(value) {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
        for (const child of Object.values(value)) freeze(child);
        Object.freeze(value);
    }
    return value;
}

// JSON.parse discards duplicate object keys; check them before accepting a profile.
function parseJson(bytes, maximumBytes) {
    if (bytes.length > maximumBytes) fail("RESOURCE_LIMIT", "JSON exceeds the resource limit");
    let value;
    let text;
    try { text = new TextDecoder("utf-8", {fatal: true}).decode(bytes); value = JSON.parse(text); } catch { fail("INVALID_JSON", "Invalid UTF-8 JSON"); }
    const tokens = text.match(/"(?:[^"\\]|\\.)*"|[{}\[\]:,]|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) || [];
    const stack = [];
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token === "{") stack.push(new Set());
        else if (token === "[") stack.push(null);
        else if (token === "}" || token === "]") stack.pop();
        else if (token[0] === '"' && tokens[i + 1] === ":") {
            const key = JSON.parse(token);
            const keys = stack[stack.length - 1];
            if (!keys || keys.has(key) || ["__proto__", "prototype", "constructor"].includes(key)) fail("INVALID_JSON", "Duplicate or unsafe JSON key");
            keys.add(key);
        }
    }
    return value;
}

async function readBounded(file, maximumBytes, filesystem = fs, flags = "r") {
    const handle = await filesystem.open(file, flags);
    try {
        const stat = await handle.stat();
        if (!stat.isFile()) fail("INVALID_RESOURCE", "Resource is not a regular file");
        if (stat.size > maximumBytes) fail("RESOURCE_LIMIT", "Resource exceeds size limit");
        const chunks = [];
        let total = 0;
        while (true) {
            const chunk = Buffer.alloc(Math.min(65536, maximumBytes + 1 - total));
            const {bytesRead} = await handle.read(chunk, 0, chunk.length, null);
            if (!bytesRead) break;
            total += bytesRead;
            if (total > maximumBytes) fail("RESOURCE_LIMIT", "Resource exceeds size limit");
            chunks.push(chunk.subarray(0, bytesRead));
        }
        return Buffer.concat(chunks, total);
    } finally { await handle.close(); }
}

module.exports = {fail, hash, freeze, parseJson, readBounded};
