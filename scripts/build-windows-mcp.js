const {spawnSync} = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist/windows-mcp");
fs.mkdirSync(output, {recursive: true});
// One 32-bit Windows console executable works with both packaged architectures.
const result = spawnSync(process.env.ZIG || "zig", ["cc", "-target", "x86-windows-gnu", "-O2",
    "-municode", "-Wall", "-Wextra", "-Wno-missing-field-initializers",
    path.join(__dirname, "windows-mcp/launcher.c"), "-ladvapi32", "-lole32",
    "-o", path.join(output, "lunaglyph-mcp.exe")], {cwd: root, stdio: "inherit"});
if (result.error) {
    console.error(`Cannot build the Windows MCP launcher: ${result.error.message}. Install Zig or set ZIG to its executable.`);
}
process.exitCode = result.status ?? 1;
