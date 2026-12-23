const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const {fail, hash} = require("./big5/util");
const {startLocalDrawingServer} = require("./local-drawing-server");

const sessionPattern = /^([1-9]\d*)-([1-9]\d*)$/;

function sessionDirectory(profile) {
    // A short, private directory keeps socket paths within the Unix limit,
    // even when the profile path is long or the two clients have different TMPDIRs.
    const dir = `/tmp/lunaglyph-mcp-${process.getuid()}-${hash(profile).slice(0, 12)}`;
    try { fs.mkdirSync(dir, {mode: 0o700}); }
    catch (error) { if (error.code !== "EEXIST") throw error; }
    const stat = fs.lstatSync(dir);
    if (!stat.isDirectory() || stat.uid !== process.getuid() || (stat.mode & 0o077)) {
        fail("INVALID_MCP_DIRECTORY", "LunaGlyph's local connection directory is not private");
    }
    return dir;
}

function findSession(dir, requested) {
    const live = fs.readdirSync(dir).filter(name => {
        const match = sessionPattern.exec(name);
        if (!match || (requested && requested !== name)) return false;
        try { process.kill(Number(match[1]), 0); return true; }
        catch { return false; }
    });
    if (!live.length) fail("MCP_SESSION_NOT_FOUND", "No matching LunaGlyph MCP window is open");
    if (live.length > 1) fail("MCP_SESSION_AMBIGUOUS", `Multiple MCP windows are open. Use --mcp-attach=<sessionId>: ${live.join(", ")}`);
    return live[0];
}

async function startAttachableDrawing(profile, invoke) {
    const dir = sessionDirectory(profile);
    const sessionId = `${process.pid}-${Date.now()}`;
    const dispatch = async (tool, args, signal) => {
        const result = await invoke(tool, args, signal);
        return tool === "canvas" && result.ok ? {...result, sessionId} : result;
    };
    // Reserve the original transport before advertising the local endpoint.
    let active = startLocalDrawingServer(dispatch, {onClose() {
        active = null;
        process.stdout.end();
    }});
    const listener = net.createServer(socket => {
        socket.on("error", () => socket.destroy());
        if (active) { socket.end("0"); return; }
        socket.write("1");
        active = startLocalDrawingServer(dispatch, {stdin: socket, stdout: socket, onClose() {
            active = null;
            socket.end();
        }});
        socket.once("close", active.close);
    });
    try {
        await new Promise((resolve, reject) => {
            listener.once("error", reject);
            listener.listen(path.join(dir, sessionId), resolve);
        });
    } catch (error) {
        active?.close();
        throw error;
    }
    let closed = false;
    return {
        close() {
            if (closed) return;
            closed = true;
            listener.close();
            active?.close();
        }
    };
}

async function attachDrawing(profile, requested, {stdin = process.stdin, stdout = process.stdout} = {}) {
    if (requested && !sessionPattern.test(requested)) fail("INVALID_MCP_SESSION", "Use the sessionId returned by canvas");
    const dir = sessionDirectory(profile);
    const sessionId = findSession(dir, requested);
    const socket = net.createConnection(path.join(dir, sessionId));
    try {
        await new Promise((resolve, reject) => {
            const failConnection = () => reject(Error("The LunaGlyph MCP window is no longer available"));
            socket.once("error", failConnection);
            socket.once("close", failConnection);
            socket.once("data", data => {
                if (data.toString("ascii") !== "1") {
                    reject(Error("The LunaGlyph MCP window already has a client. Disconnect it first."));
                    return;
                }
                socket.pause();
                socket.removeListener("error", failConnection);
                socket.removeListener("close", failConnection);
                resolve();
            });
        });
        await new Promise((resolve, reject) => {
            const cleanUp = () => {
                stdin.removeListener("error", onError);
                stdout.removeListener("error", onError);
            };
            const onError = error => { cleanUp(); reject(error); };
            stdin.once("error", onError);
            stdout.once("error", onError);
            socket.once("error", onError);
            socket.once("close", () => {
                // Flush any final MCP response before the proxy process exits.
                stdout.write("", error => {
                    cleanUp();
                    if (error) reject(error);
                    else resolve();
                });
            });
            stdin.pipe(socket);
            socket.pipe(stdout, {end: false});
        });
    } finally {
        stdin.unpipe(socket);
        stdin.pause();
        socket.destroy();
    }
}

module.exports = {startAttachableDrawing, attachDrawing};
