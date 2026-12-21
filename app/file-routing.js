const path = require("node:path");

function classifyFile(file) {
    if (typeof file !== "string" || !file.trim() || file.length > 4096 || file.includes("\0")) {
        throw Object.assign(new Error("Expected a nonempty file path of at most 4096 characters"), {code: "INVALID_PATH"});
    }
    const extension = path.extname(file).toLowerCase();
    if (extension !== ".ans") throw Object.assign(new Error("Only .ans Big5 ANSI artwork is supported"), {code: "UNSUPPORTED_FORMAT"});
    return {path: path.resolve(file), kind: "ansi"};
}

module.exports = {classifyFile};
