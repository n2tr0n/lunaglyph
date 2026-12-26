const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const {fail} = require("./big5/util");
const {startLocalDrawingServer} = require("./local-drawing-server");

const sessionPattern = /^([1-9]\d*)-([1-9]\d*)$/;
const endpointPrefix = "/tmp/lunaglyph-mcp-";
const endpointPattern = /^\/tmp\/lunaglyph-mcp-[a-zA-Z0-9]{6}$/;
let nextSession = Date.now();

function sessionRegistry(profile, create) {
    if (create) fs.mkdirSync(profile, {recursive: true, mode: 0o700});
    const profileStat = fs.statSync(profile, {throwIfNoEntry: false});
    if (!profileStat) return;
    if (!profileStat.isDirectory() || profileStat.uid !== process.getuid() || (profileStat.mode & 0o022)) {
        fail("INVALID_MCP_DIRECTORY", "LunaGlyph's profile must be owned by you and writable only by you");
    }
    const registry = path.join(profile, "mcp-sessions");
    if (create) {
        try { fs.mkdirSync(registry, {mode: 0o700}); }
        catch (error) { if (error.code !== "EEXIST") throw error; }
    }
    const stat = fs.lstatSync(registry, {throwIfNoEntry: false});
    if (!stat) return;
    if (!privateDirectory(stat)) {
        fail("INVALID_MCP_DIRECTORY", "LunaGlyph's local connection directory is not private");
    }
    return registry;
}

function privateDirectory(stat) {
    return stat?.isDirectory() && stat.uid === process.getuid() && !(stat.mode & 0o077);
}

function findSession(registry, requested) {
    const live = [];
    for (const file of registry ? fs.readdirSync(registry) : []) {
        if (!file.endsWith(".json")) continue;
        const id = file.slice(0, -5);
        const match = sessionPattern.exec(id);
        if (!match || (requested && requested !== id)) continue;
        try {
            process.kill(Number(match[1]), 0);
            const {name, directory} = JSON.parse(fs.readFileSync(path.join(registry, file), "utf8"));
            if (typeof directory !== "string" || !endpointPattern.test(directory) ||
                !privateDirectory(fs.lstatSync(directory, {throwIfNoEntry: false}))) continue;
            const socketPath = path.join(directory, "socket");
            if (fs.lstatSync(socketPath, {throwIfNoEntry: false})?.isSocket()) live.push({id, name, socketPath});
        } catch {
            // The session may have exited or removed its record during discovery.
        }
    }
    if (!live.length) fail("MCP_SESSION_NOT_FOUND", "No matching LunaGlyph MCP window is open");
    if (live.length > 1) {
        const choices = live.map(({id, name}) => `${id} (${name})`);
        fail("MCP_SESSION_AMBIGUOUS", `Multiple MCP windows are open. Use --mcp-attach=<sessionId>: ${choices.join(", ")}`);
    }
    return live[0];
}

async function startAttachableDrawing(profile, invoke, {stdio = true, name = "Untitled", onConnectionChange = () => {}} = {}) {
    const registry = sessionRegistry(profile, true);
    const sessionId = `${process.pid}-${++nextSession}`;
    const infoPath = path.join(registry, `${sessionId}.json`);
    const pendingInfo = `${infoPath}.tmp`;
    // Keep socket paths short, even with long profiles or different TMPDIRs.
    const directory = fs.mkdtempSync(endpointPrefix);
    const socketPath = path.join(directory, "socket");
    let lastName;
    function setName(next) {
        if (next === lastName) return;
        try {
            fs.writeFileSync(pendingInfo, JSON.stringify({name: next, directory}), {mode: 0o600, flag: "wx"});
            fs.renameSync(pendingInfo, infoPath);
        } catch (error) {
            removeFile(pendingInfo);
            throw error;
        }
        lastName = next;
    }
    function removeFile(file) {
        try { fs.rmSync(file, {force: true}); }
        catch (error) { console.error(`Could not remove drawing session file: ${error.message}`); }
    }
    function removeDirectory() {
        try { fs.rmdirSync(directory); }
        catch (error) { console.error(`Could not remove drawing session directory: ${error.message}`); }
    }
    const dispatch = async (tool, args, signal) => {
        const result = await invoke(tool, args, signal);
        return tool === "canvas" && result.ok ? {...result, sessionId} : result;
    };
    let active = null;
    const listener = net.createServer(socket => {
        socket.on("error", () => socket.destroy());
        if (active) { socket.end("0"); return; }
        socket.write("1");
        active = startLocalDrawingServer(dispatch, {stdin: socket, stdout: socket, onClose() {
            active = null;
            socket.end();
            onConnectionChange(false);
        }});
        socket.once("close", active.close);
        onConnectionChange(true);
    });
    try {
        // Reserve the original transport before advertising the local endpoint.
        if (stdio) active = startLocalDrawingServer(dispatch, {onClose() {
            active = null;
            process.stdout.end();
            onConnectionChange(false);
        }});
        await new Promise((resolve, reject) => {
            listener.once("error", reject);
            listener.listen(socketPath, resolve);
        });
        setName(name);
    } catch (error) {
        if (listener.listening) listener.close();
        active?.close();
        removeDirectory();
        throw error;
    }
    let closed = false;
    return {
        sessionId, setName,
        close() {
            if (closed) return;
            closed = true;
            removeFile(infoPath);
            listener.close();
            removeDirectory();
            active?.close();
        }
    };
}

async function attachDrawing(profile, requested, {stdin = process.stdin, stdout = process.stdout} = {}) {
    if (requested && !sessionPattern.test(requested)) fail("INVALID_MCP_SESSION", "Use the sessionId returned by canvas");
    const {socketPath} = findSession(sessionRegistry(profile, false), requested);
    const socket = net.createConnection(socketPath);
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
