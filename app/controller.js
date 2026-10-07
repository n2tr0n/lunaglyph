// Select the immutable backend before loading any document/input/tool modules.
const backend = new URLSearchParams(location.search).get("backend");
module.exports = backend === "big5" ? require("./big5/controller") : require("./legacy-controller");
