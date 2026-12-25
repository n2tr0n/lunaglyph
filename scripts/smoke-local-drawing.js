const {spawn} = require("node:child_process");
const {createInterface} = require("node:readline");
const {isAbsolute} = require("node:path");

async function bounded(pending, message, ms = 12000) {
    let timer;
    try {
        return await Promise.race([pending, new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error(message)), ms);
        })]);
    } finally { clearTimeout(timer); }
}

async function main(argv) {
    const [exeFlag, executable, cwdFlag, cwd, separator, ...args] = argv;
    if (exeFlag !== "--exe" || cwdFlag !== "--cwd" || separator !== "--" ||
        !executable || !cwd || !isAbsolute(executable) || !isAbsolute(cwd)) {
        throw Error("Usage: node scripts/smoke-local-drawing.js --exe <absolute executable> --cwd <absolute folder> -- [app arguments]");
    }
    const child = spawn(executable, args, {cwd, stdio: ["pipe", "pipe", "pipe"], windowsHide: true});
    const lines = createInterface({input: child.stdout});
    const replies = lines[Symbol.asyncIterator]();
    let diagnostic = "", id = 0, stage = "transport", streamError, keepEditor = false;
    const exited = new Promise(resolve => child.once("exit", (code, signal) => resolve(code ?? signal)));
    child.stderr.setEncoding("utf8").on("data", chunk => { diagnostic = (diagnostic + chunk).slice(-2000); });
    child.on("error", error => { streamError = error; lines.close(); });
    child.stdin.on("error", error => { streamError = error; lines.close(); });
    const send = message => child.stdin.write(`${JSON.stringify({jsonrpc: "2.0", ...message})}\n`);
    const started = performance.now();
    async function request(method, params) {
        send({id: ++id, method, params});
        const line = await bounded(replies.next(), `No reply to ${method}`);
        if (line.done) throw streamError || Error(`Connection closed during ${method}`);
        const reply = JSON.parse(line.value);
        if (reply.id !== id) throw Error(`Unexpected reply to ${method}`);
        if (reply.error) throw Error(reply.error.message);
        return reply.result;
    }
    const call = async (name, options) => {
        const result = await request("tools/call", {name, arguments: options});
        if (result.isError) throw Error(result.structuredContent?.error?.message || "The editor refused the request");
        return result.structuredContent;
    };
    try {
        await request("initialize", {protocolVersion: "2025-11-25", capabilities: {},
            clientInfo: {name: "lunaglyph-smoke", version: "1"}});
        send({method: "notifications/initialized"});
        stage = "editor readiness";
        const canvas = await call("canvas", {});
        const canvasMs = Math.round(performance.now() - started);
        if (!Number.isInteger(canvas?.columns) || !Number.isInteger(canvas?.rows)) throw Error("No canvas dimensions received");
        const attached = args.some(arg => /^--mcp-attach(?:=|$)/.test(arg));
        stage = "cleanup";
        if (!attached) {
            keepEditor = true;
            if ((await call("editor", {action: "close"})).closed !== true) throw Error("The test window did not close");
            keepEditor = false;
        }
        child.stdin.end();
        const code = await bounded(exited, "The client process did not exit", 3000);
        if (code !== 0) throw Error(`The client process exited with ${code}`);
        console.log(`OK session=${canvas.sessionId ?? "unavailable"} canvas=${canvas.columns}x${canvas.rows} window=${canvas.windowId ?? "unavailable"} canvas_ms=${canvasMs}`);
    } catch (error) {
        const detail = [error.message, diagnostic.trim()].filter(Boolean).join("\n");
        if (/ERR_FILE_NOT_FOUND|ENOENT.*(?:html|fonts|config)/i.test(detail)) stage = "assets";
        throw Error(`${stage}: ${detail}`);
    } finally {
        child.stdin.end();
        lines.close();
        if (child.exitCode === null && child.signalCode === null) {
            if (!keepEditor) child.kill();
            child.stdout.destroy();
            child.stderr.destroy();
            child.unref();
        }
    }
}

main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
