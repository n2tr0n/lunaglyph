const {createInterface} = require("node:readline");
const {version} = require("../package.json");

const integer = {type: "integer", minimum: 0};
const string = {type: "string", minLength: 1};
const object = (properties, required = [], additionalProperties = false) =>
    ({type: "object", properties, required, additionalProperties});
const tools = [
    {name: "canvas", description: "Read a canvas rectangle as Big5 glyphs with attributes. Without a rectangle, return editor state.",
        inputSchema: object({x: integer, y: integer, width: integer, height: integer})},
    {name: "draw", description: "Run an ordered batch of artwork actions as one undo step. Use blockRuns for compact flat-colour rows.",
        inputSchema: object({actions: {type: "array", minItems: 1, maxItems: 64, items: object({type: string}, ["type"], true)}}, ["actions"])},
    {name: "editor", description: "Manage the shared editor and local files. Use drawingCapabilities for palette and block support, and previewRecolor then applyRecolor to recolour a region.",
        inputSchema: object({action: string}, ["action"], true)},
    {name: "controls", description: "List the current desktop controls or operate one by its returned id.",
        inputSchema: object({id: string, operation: {enum: ["click", "context", "set"]}, value: {type: ["string", "boolean", "number"]}})}
];

const versions = ["2025-11-25", "2025-06-18"];
const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);

function toolResult({image, ...data}) {
    const content = [{type: "text", text: JSON.stringify(data)}];
    if (image) content.push({type: "image", mimeType: "image/png", data: image});
    return {content, structuredContent: data, ...(data.ok === false && {isError: true})};
}

function matches(value, schema) {
    if (schema.enum) return schema.enum.includes(value);
    if (Array.isArray(schema.type)) return schema.type.includes(typeof value);
    if (schema.type === "integer") return Number.isSafeInteger(value) && value >= schema.minimum;
    if (schema.type === "string") return typeof value === "string" && value.length >= schema.minLength;
    if (schema.type === "array") {
        return Array.isArray(value) && value.length >= schema.minItems && value.length <= schema.maxItems &&
            value.every(item => matches(item, schema.items));
    }
    return isObject(value) && schema.required.every(key => Object.hasOwn(value, key)) &&
        Object.entries(value).every(([key, item]) => Object.hasOwn(schema.properties, key) ?
            matches(item, schema.properties[key]) : schema.additionalProperties);
}

function startLocalDrawingServer(invoke, {stdin = process.stdin, stdout = process.stdout, onClose = () => {}} = {}) {
    const lines = createInterface({input: stdin, crlfDelay: Infinity});
    const pending = new Map();
    let phase = "new", closed = false;
    const send = message => { if (!closed) stdout.write(`${JSON.stringify({jsonrpc: "2.0", ...message})}\n`); };
    const error = (id, code, message) => send({id, error: {code, message}});
    function close() {
        if (closed) return;
        closed = true;
        lines.close();
        for (const controller of pending.values()) controller.abort();
        pending.clear();
        onClose();
    }
    async function receive(line) {
        if (line.length > 2_000_000) return error(null, -32600, "Request exceeds the editor message limit");
        let request;
        try { request = JSON.parse(line); }
        catch { return error(null, -32700, "Invalid JSON"); }
        if (!isObject(request)) return error(null, -32600, "Expected one JSON-RPC message");
        const {id, jsonrpc, method, params} = request;
        const validId = typeof id === "string" || Number.isSafeInteger(id);
        if (jsonrpc !== "2.0" || typeof method !== "string" || (id !== undefined && !validId)) {
            return error(validId ? id : null, -32600, "Invalid JSON-RPC request");
        }
        if (id === undefined) {
            if (method === "notifications/initialized" && phase === "initializing") phase = "ready";
            if (method === "notifications/cancelled") pending.get(params?.requestId)?.abort();
            return;
        }
        if (method === "ping") return send({id, result: {}});
        if (method === "initialize") {
            if (phase !== "new") return error(id, -32600, "Already initialized");
            if (typeof params?.protocolVersion !== "string" || !isObject(params.capabilities) ||
                typeof params.clientInfo?.name !== "string" || typeof params.clientInfo?.version !== "string") {
                return error(id, -32602, "Expected protocolVersion, capabilities, and clientInfo");
            }
            phase = "initializing";
            const protocolVersion = versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0];
            return send({id, result: {protocolVersion, capabilities: {tools: {}}, serverInfo: {name: "lunaglyph", version},
                instructions: "Call controls with no arguments to list the shared window's controls. See docs/local-drawing-api.md for the tool reference."}});
        }
        if (phase !== "ready") return error(id, -32002, "Initialize the MCP connection first");
        if (method === "tools/list") return send({id, result: {tools}});
        if (method !== "tools/call") return error(id, -32601, "Method not found");
        const tool = tools.find(item => item.name === params?.name);
        if (!tool) return error(id, -32602, "Unknown tool");
        const args = params.arguments === undefined ? {} : params.arguments;
        if (!matches(args, tool.inputSchema)) {
            return send({id, result: toolResult({ok: false, error: {code: "INVALID_ARGUMENTS", message: "Arguments do not match the tool schema"}})});
        }
        if (pending.has(id) || pending.size >= 32) return error(id, -32000, "Duplicate or too many pending requests");
        const controller = new AbortController();
        pending.set(id, controller);
        try {
            const result = await invoke(tool.name, args, controller.signal);
            if (!controller.signal.aborted) send({id, result: toolResult(result)});
        } catch (failure) {
            if (!controller.signal.aborted) send({id, result: toolResult({ok: false,
                error: {code: failure.code || "EDITOR_ERROR", message: failure.message}})});
        } finally {
            pending.delete(id);
        }
    }
    lines.on("line", line => { void receive(line); });
    lines.once("close", close);
    lines.once("error", close);
    stdout.on("error", close);
    return {close};
}

module.exports = {startLocalDrawingServer};
