const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { extname, join } = require("node:path");
const { parseArgs } = require("node:util");
const { app, BrowserWindow, protocol, session } = require("electron");
const upng = require("upng-js");
const { configureSoftwareRuntime, runtimeFingerprint } = require("../../app/big5/runtime");
const { readBounded } = require("../../app/big5/util");
const { MAX_ANSI_BYTES } = require("../../app/big5/import");
const { readAnsiDimensions } = require("../../app/big5/ansi-sauce");

const scheme = "ptt-replay";
const host = "local";
const usage = "Usage: replay-harness.cjs --upstream DIR (--controls | --sample ID --corpus DIR [--edited FILE] | --file FILE | --sweep | --audit [--fixtures-only] [--corpus DIR] | --collection DIR [--pilot | --only NAME]) --out NEW_DIR";
const contentTypes = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html",
    ".css": "text/css", ".woff2": "font/woff2" };

configureSoftwareRuntime(app);
app.commandLine.appendSwitch("disable-background-networking");
app.commandLine.appendSwitch("force-device-scale-factor", "1");
protocol.registerSchemesAsPrivileged([{
    scheme, privileges: { standard: true, secure: true, corsEnabled: true }
}]);
const profile = mkdtempSync(join(tmpdir(), "ptt-replay-profile-"));
app.setPath("userData", profile);
app.on("quit", () => rmSync(profile, { recursive: true, force: true }));

function installLocalPage(assets) {
    for (const file of ["replay-page.html", "replay-page.mjs", "replay-core.mjs", "replay-pixels.mjs", "replay-sweep.mjs"]) {
        assets.set(file, readFileSync(join(__dirname, file)));
    }
    session.defaultSession.webRequest.onBeforeRequest(
        { urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] },
        (_details, callback) => callback({ cancel: true })
    );
    protocol.handle(scheme, request => {
        const url = new URL(request.url);
        const file = url.pathname.slice(1);
        const body = assets.get(file);
        const type = contentTypes[extname(file)];
        if (url.host !== host || request.method !== "GET" || !body || !type) return new Response(null, { status: 404 });
        return new Response(body, { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff" } });
    });
}

function fontCandidates(stack, sha256) {
    const format = "%{file}\t%{index}\t%{family}\n";
    const matches = execFileSync("fc-match", ["--sort", "--format", format, stack.replaceAll("'", "")], { encoding: "utf8" });
    const hashes = new Map();
    return matches.trim().split("\n").filter(Boolean).map(line => {
        const [file, index, family] = line.split("\t");
        if (!hashes.has(file)) hashes.set(file, sha256(readFileSync(file)));
        return { file, index: Number(index), family, sha256: hashes.get(file) };
    });
}

function decodeCapture(dataUrl, sha256) {
    const prefix = "data:image/png;base64,";
    assert.ok(dataUrl.startsWith(prefix), "Expected Canvas PNG");
    const png = Buffer.from(dataUrl.slice(prefix.length), "base64");
    const image = upng.decode(png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength));
    const rgba = Buffer.from(upng.toRGBA8(image)[0]);
    return { png, rgba, evidence: { width: image.width, height: image.height, rgbaSha256: sha256(rgba) } };
}

function captureEnvironment(environment, sha256) {
    return {
        ...environment, runtime: runtimeFingerprint(process.versions, process.platform),
        architecture: process.arch, fontconfigCandidates: fontCandidates(environment.fontFace, sha256),
        canvasFontAttribution: "unknown"
    };
}

async function writeSweep(win, write, identity, sha256) {
    const execute = script => win.webContents.executeJavaScript(script);
    const start = await execute("window.beginCharacterSweep()");
    const { inventory, controls } = start;
    assert.ok(controls.han.some(Boolean), "Visible DBCS sweep control did not draw");
    const controlsImage = decodeCapture(start.controlsImage, sha256);
    write("controls.png", controlsImage.png);
    const environment = captureEnvironment(start.environment, sha256);
    const pages = [];
    const seen = new Set();
    const counts = { visible: 0, blank: 0, "suspected-placeholder": 0, "decode-discrepancy": 0 };
    for (let index = 0; index < inventory.pageCount; index++) {
        const capture = await execute(`window.captureSweepPage(${index})`);
        const { cells, instances, diagnostics } = capture;
        const raw = Buffer.from(capture.bytes);
        const screen = decodeCapture(capture.screen, sha256);
        assert.deepEqual([screen.evidence.width, screen.evidence.height], [1040, 624]);
        assert.ok(diagnostics.feedEquivalent, `Sweep page ${index + 1} changed with feed chunk size`);
        for (const { expected, outcome } of instances) {
            assert.ok(!seen.has(expected.pair), `Duplicate sweep pair ${expected.pair}`);
            seen.add(expected.pair);
            counts[outcome]++;
        }
        const name = `page-${String(index + 1).padStart(3, "0")}`;
        write(`${name}.ans`, raw);
        write(`${name}.cells.json`, json(cells));
        write(`${name}.png`, screen.png);
        pages.push({ name, inputSha256: sha256(raw), screen: screen.evidence, diagnostics, instances });
    }
    assert.equal(seen.size, inventory.mappedPairs, "Sweep did not account for every mapped pair");
    write("report.json", json({ ...identity, inventory, counts, environment, controls,
        controlsImage: controlsImage.evidence, pages }));
    console.log(`Captured ${seen.size} mapped pairs across ${pages.length} pages`);
}

const json = value => JSON.stringify(value, null, 2) + "\n";

async function writeStreams(win, write, identity, streams, sha256) {
    const inputs = streams.map(({ bytes, checkpoints }) => ({ bytes: [...bytes], checkpoints }));
    const { environment, captures } = await win.webContents.executeJavaScript(
        `window.captureStreams(${JSON.stringify(inputs)})`
    );
    const feedEquivalent = captures.every(capture => capture.feedEquivalent);
    assert.ok(feedEquivalent, "Checkpoint feed did not reach EOF or differed from a fresh byte-prefix replay");
    const checkpoints = captures.flatMap(capture => capture.frames.map(frame => {
        const { name, cells, visible, hidden, ...details } = frame;
        write(`${name}.cells.json`, json(cells));
        const writeImage = (phase, image) => {
            const { png, evidence } = decodeCapture(image, sha256);
            assert.deepEqual([evidence.width, evidence.height], [1040, 624]);
            write(`${name}.${phase}.png`, png);
            return evidence;
        };
        return { name, ...details, visible: writeImage("visible", visible),
            ...(hidden ? { hidden: writeImage("hidden", hidden) } : {}) };
    }));
    const inputsSha256 = streams.map(({ bytes }) => sha256(bytes));
    write("report.json", json({ ...identity, inputSha256: streams.length === 1 ? inputsSha256[0] : inputsSha256,
        environment: captureEnvironment(environment, sha256), feedEquivalent, checkpoints }));
    console.log(`Captured ${checkpoints.length} checkpoints`);
}

async function run() {
    const { values } = parseArgs({ args: process.argv.slice(2), options: {
        upstream: { type: "string" }, controls: { type: "boolean" }, sweep: { type: "boolean" }, audit: { type: "boolean" },
        sample: { type: "string" }, corpus: { type: "string" }, edited: { type: "string" },
        file: { type: "string" }, out: { type: "string" }, collection: { type: "string" }, "fixtures-only": { type: "boolean" },
        pilot: { type: "boolean" }, only: { type: "string" }
    } });
    const { upstream, controls, sweep, audit, sample, corpus, edited, file, out, collection, pilot, only } = values;
    const hasSample = sample !== undefined;
    if (!upstream || !out || [controls, sweep, audit, hasSample, file !== undefined, collection !== undefined].filter(Boolean).length !== 1 ||
        (values["fixtures-only"] && !audit) ||
        ((pilot || only !== undefined) && !collection) || (pilot && only !== undefined) ||
        (hasSample ? !sample || !corpus : !audit && corpus !== undefined) ||
        (file !== undefined && extname(file).toLowerCase() !== ".ans") ||
        (edited !== undefined && (sample !== "B5-0022" || extname(edited).toLowerCase() !== ".ans"))) throw new Error(usage);
    const { readSample, readUpstream, revision, sha256, upstreamHashes } = await import("./replay-inputs.mjs");
    const assets = readUpstream(upstream);
    const output = collection ? (await import("./replay-corpus.mjs")).collectionOutputPath(collection, out) : out;
    let streams = controls ? (await import("./replay-controls.mjs")).controlInputs() :
        sample ? [readSample(corpus, sample)] : null;
    const identity = { revision, upstreamHashes, sample };
    if (file !== undefined) {
        const source = await readBounded(file, MAX_ANSI_BYTES);
        const { artwork: bytes } = readAnsiDimensions(source);
        const firstBreak = bytes.indexOf(10);
        const firstRowEnd = firstBreak > 0 && bytes[firstBreak - 1] === 13 ? firstBreak - 1 : firstBreak;
        const checkpoints = [{ name: "eof", offset: bytes.length }];
        if (firstRowEnd > 0) checkpoints.unshift({ name: "first-row", offset: firstRowEnd });
        streams = [{ bytes, checkpoints }];
        identity.fileSha256 = sha256(source);
        identity.footerBytes = source.length - bytes.length;
    }
    if (edited !== undefined) {
        const original = streams[0].bytes;
        const editedSource = await readBounded(edited, MAX_ANSI_BYTES);
        const { artwork: output } = readAnsiDimensions(editedSource);
        identity.editedFileSha256 = sha256(editedSource);
        identity.editedFooterBytes = editedSource.length - output.length;
        streams = [
            {bytes: original, checkpoints: [{name: "original", offset: original.length}]},
            {bytes: output, checkpoints: [{name: "edited", offset: output.length}]}
        ];
    }
    try {
        mkdirSync(output);
    } catch (error) {
        if (error.code === "EEXIST") throw new Error(`Output directory already exists: ${out}`);
        throw error;
    }
    const write = (file, content) => writeFileSync(join(output, file), content, { flag: "wx" });
    await app.whenReady();
    installLocalPage(assets);
    const win = new BrowserWindow({ show: false, webPreferences: {
        sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false
    } });
    try {
        await win.loadURL(`${scheme}://${host}/replay-page.html`);
        if (collection) {
            const { runCollection } = await import("./replay-corpus-run.mjs");
            await runCollection({ collection, pilot, only, out: output, write, ptt: win.webContents, BrowserWindow,
                identity: { revision, upstreamHashes }, environment: captureEnvironment, decodeCapture });
        } else if (sweep) {
            await writeSweep(win, write, { revision, upstreamHashes }, sha256);
        } else if (audit) {
            const { runDrawingAudit } = await import("./replay-drawing-audit.mjs");
            await runDrawingAudit({ ptt: win.webContents, BrowserWindow, identity, captureEnvironment, decodeCapture, sha256, write, corpus,
                fixturesOnly: values["fixtures-only"] });
        } else {
            await writeStreams(win, write, identity, streams, sha256);
        }
    } finally {
        win.destroy();
    }
}

run().then(() => app.exit(0), error => {
    console.error(error);
    app.exit(1);
});
