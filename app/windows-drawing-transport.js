const {spawn: spawnProcess} = require("node:child_process");
const {randomUUID} = require("node:crypto");
const path = require("node:path");
const {createInterface} = require("node:readline");
const {startLocalDrawingServer} = require("./local-drawing-server");

const windowsSessionId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function windowsLauncherPath({packaged, resourcesPath}) {
    const directory = packaged ? resourcesPath : path.resolve(__dirname, "../dist/windows-mcp");
    return path.join(directory, "lunaglyph-mcp.exe");
}

async function startWindowsDrawing(invoke, {executable, sessionId = randomUUID(), spawn = spawnProcess,
    onConnectionChange = () => {}, onFailure = () => {}}) {
    if (!windowsSessionId.test(sessionId)) throw Error("Invalid Windows drawing session ID");
    let endpoint, closed = false;
    const dispatch = async (tool, args, signal) => {
        const result = await invoke(tool, args, signal);
        return tool === "canvas" && result.ok ? {...result, sessionId} : result;
    };

    function listen() {
        return new Promise((resolve, reject) => {
            const child = spawn(executable, ["--serve", sessionId, String(process.pid)], {windowsHide: true, stdio: ["pipe", "pipe", "pipe"]});
            const own = endpoint = {child};
            own.exited = new Promise(resolve => child.once("close", resolve));
            const notices = createInterface({input: child.stderr});
            let ready = false, connected = false, failure = "";
            const timer = setTimeout(() => {
                reject(Error("The Windows drawing pipe did not start"));
                child.kill();
            }, 8000);
            child.stdin.on("error", () => own.server?.close());
            notices.on("line", line => {
                if (closed || endpoint !== own) return;
                if (line === "READY" && !ready) {
                    ready = true;
                    clearTimeout(timer);
                    resolve();
                } else if (line === "CONNECTED" && ready && !connected) {
                    connected = true;
                    own.server = startLocalDrawingServer(dispatch, {stdin: child.stdout, stdout: child.stdin,
                        onClose() { child.stdin.end(); onConnectionChange(false); }
                    });
                    onConnectionChange(true);
                } else failure = line;
            });
            child.once("error", error => {
                clearTimeout(timer);
                if (!ready) reject(Error(`Cannot start the Windows drawing launcher: ${error.message}. From source, run npm run build:mcp-win.`));
            });
            child.once("close", code => {
                clearTimeout(timer);
                clearTimeout(own.drainTimeout);
                notices.close();
                if (!ready) {
                    reject(Error(failure || `The Windows drawing launcher exited with code ${code}`));
                    return;
                }
                own.server?.close();
                if (closed || endpoint !== own) return;
                if (connected && code === 0) {
                    listen().catch(error => { if (!closed) onFailure(error); });
                } else onFailure(Error(failure || `The Windows drawing pipe closed unexpectedly (${code})`));
            });
        });
    }

    await listen();
    return {
        sessionId,
        close() {
            if (closed) return endpoint.exited;
            closed = true;
            if (endpoint.server) {
                const own = endpoint;
                // Let the last reply drain, but do not leave a stalled client in control.
                own.drainTimeout = setTimeout(() => own.child.kill(), 1000);
                own.drainTimeout.unref();
                own.server.close();
            } else endpoint.child.kill();
            return endpoint.exited;
        }
    };
}

module.exports = {startWindowsDrawing, windowsLauncherPath, windowsSessionId};
