const path = require("node:path");
const {fail} = require("../app/big5/util");

function parseArgs(argv) {
    const args = require("minimist")(argv, {string: ["mode", "config", "out", "manifest", "intake-root", "acceptance"], boolean: ["check-rendering"]});
    const mode = args.mode || "assess";
    if (!["assess", "verify"].includes(mode) || mode === "assess" && args.acceptance !== undefined) fail("UNSUPPORTED_MODE", "Expected assess or verify mode");
    if (mode === "verify" && (typeof args.acceptance !== "string" || !args.acceptance.trim())) fail("INVALID_ACCEPTANCE", "--mode verify requires --acceptance <reviewed-manifest>");
    if (mode === "verify" && (args.out !== undefined || args["check-rendering"])) fail("INVALID_OUTPUT", "Verify mode is read-only; omit --out and --check-rendering");
    return {configPath: args.config || path.resolve(__dirname, "../app/big5/data/private-slots-default-config.json"),
        out: args.out, mode, acceptancePath: args.acceptance, manifestPath: args.manifest, intakeRoot: args["intake-root"], checkRendering: args["check-rendering"]};
}
module.exports = {parseArgs};
