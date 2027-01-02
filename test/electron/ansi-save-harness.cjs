const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {app, dialog} = require("electron");
const {configureSoftwareRuntime} = require("../../app/big5/runtime");
const {assertAnsiGrid} = require("../ansi-grid.cjs");

const [corpus, destination] = process.argv.slice(2);
const root = path.resolve(__dirname, "../..");
const controller = JSON.stringify(path.join(root, "app/big5/controller"));
const inEditor = (win, action) => win.webContents.executeJavaScript(
    `require(${controller}).ready.then(${action})`);
const deliver = (win, commands) => inEditor(win, `async ui => {
    const {ipcRenderer} = require("electron");
    for (const command of ${JSON.stringify(commands)}) ipcRenderer.emit("big5_command", {}, command);
    await ui.idle();
}`);
const output = path.resolve(destination);
configureSoftwareRuntime(app);
app.setAppPath(root);

async function run() {
    const scratch = await fs.mkdtemp("/tmp/opencode/lunaglyph-ansi-profile-");
    app.setPath("userData", scratch);
    delete process.env.MOEB5_LOCAL_CONFIG;
    const originalDialog = dialog.showSaveDialog;
    const originalErrorBox = dialog.showErrorBox;
    try {
        const {readSample, sha256} = await import("../ptt-term/replay-inputs.mjs");
        const original = readSample(corpus, "B5-0022");
        await app.whenReady();
        const main = require("../../app/moebius");
        // Keep an editor open when the first Save As document is closed.
        const blank = await main.new_document_window();
        const win = await main.open_file(original.file);
        assert.ok(win, "LunaGlyph did not open the original");
        const edited = await inEditor(win, `async ui => {
            await ui.idle();
            const check = require("node:assert/strict");
            const before = ui.session.snapshot().state;
            check.deepEqual(before.cells[147].bytes, [0xc4, 0xb1]);
            check.equal(before.cells[85].blink, true);
            for (const edit of [
                {type: "replace", x: 67, y: 1, bytes: [0xa4, 0xa4]},
                {type: "colors", x: 4, y: 1, target: "right", fg: 10, bg: 1}
            ]) {
                const result = await ui.command(edit);
                check.ok(result.ok && result.changed, JSON.stringify(result.error));
            }
            return ui.session.snapshot().state;
        }`);
        const wanted = original.bytes;
        assert.equal(edited.source.sha256, sha256(wanted));

        let dialogs = 0;
        // Supply only the native file choice; use the production command and I/O.
        dialog.showSaveDialog = async (_win, options) => {
            assert.deepEqual(options.filters[0].extensions, ["ans"]);
            return ++dialogs === 1 ? {canceled: true} : {canceled: false, filePath: output};
        };
        const save = [{type: "saveAs"}];
        await deliver(win, save);
        await assert.rejects(fs.stat(output), {code: "ENOENT"});
        await deliver(win, save);
        assert.equal(dialogs, 2);
        assert.deepEqual(await fs.readFile(original.file), wanted);
        const notices = window => inEditor(window, `() => document.querySelector("#big5-notification-list").textContent`);
        assert.doesNotMatch(await notices(win), /may wrap/);

        const closedOutput = new Promise(resolve => win.once("closed", resolve));
        win.close();
        await closedOutput;
        const reopened = await main.open_file(output);
        assert.ok(reopened, "LunaGlyph did not reopen the saved ANSI");
        const state = await inEditor(reopened, "async ui => { await ui.idle(); return ui.session.snapshot().state; }");
        assert.deepEqual([state.columns, state.rows], [edited.columns, edited.rows]);
        assertAnsiGrid(edited.cells, state.cells);

        const alternate = readSample(corpus, "B5-0021");
        const stale = path.join(scratch, "stale.ans");
        await deliver(reopened, [{type: "open", path: alternate.file, kind: "ansi"},
            {type: "save", destination: stale}, ...save]);
        assert.equal(await inEditor(reopened, "ui => ui.session.snapshot().sourcePath"), alternate.file);
        assert.equal(dialogs, 2, "ANSI save received during Open must not act on the replacement");
        await assert.rejects(fs.stat(stale), {code: "ENOENT"});

        for (const {name, columns, rows, source} of [
            {name: "wide", columns: 120, rows: 23, source: original},
            {name: "small", columns: 40, rows: 10, source: original},
            {name: "tall", columns: 80, rows: 266, source: readSample(corpus, "B5-0018")}
        ]) {
            const artwork = await main.open_file(source.file);
            assert.ok(artwork, name);
            const expected = await inEditor(artwork, `async ui => {
                await ui.idle();
                const assert = require("node:assert/strict");
                if (${columns} !== 80) {
                    const resize = await ui.command({type:"resizeCanvas", columns:${columns}, rows:${rows}});
                    assert.ok(resize.ok && resize.changed, JSON.stringify(resize.error));
                }
                const change = await ui.command({type:"replace", x:0, y:0, bytes:[${name === "wide" ? 67 : 65}]});
                assert.ok(change.ok && change.changed, JSON.stringify(change.error));
                return ui.session.snapshot().state;
            }`);
            assert.deepEqual([expected.columns, expected.rows], [columns, rows]);
            const copy = path.join(path.dirname(output), `${name}.ans`);
            dialog.showSaveDialog = async () => ({canceled: false, filePath: copy});
            const previousNotices = await notices(artwork);
            await deliver(artwork, save);
            const message = await notices(artwork);
            if (columns > 80) assert.match(message, /120 columns.*may wrap/);
            else assert.equal(message, previousNotices);
            const saved = await fs.readFile(copy);
            assert.equal(saved.subarray(-128, -121).toString() === "SAUCE00", name === "small");
            assert.deepEqual(await fs.readFile(source.file), source.bytes);
            const closedCopy = new Promise(resolve => artwork.once("closed", resolve));
            artwork.close();
            await closedCopy;
            const copyWindow = await main.open_file(copy);
            assert.ok(copyWindow);
            const copyState = await inEditor(copyWindow, `async ui => {
                await ui.idle();
                const state = ui.session.snapshot().state;
                const result = await ui.command({type:"replace", x:0, y:0, bytes:[66]});
                require("node:assert/strict").ok(result.ok && result.changed, JSON.stringify(result.error));
                return state;
            }`);
            assert.deepEqual([copyState.columns, copyState.rows], [columns, rows]);
            assertAnsiGrid(expected.cells, copyState.cells);
        }

        const saveNormal = [{type: "save"}];
        const first = path.join(scratch, "first.ans");
        const saveStatus = window => inEditor(window, `() => document.querySelector("#big5-save-status").textContent`);
        let firstDialogs = 0;
        dialog.showSaveDialog = async (_win, options) => {
            assert.deepEqual(options.filters[0].extensions, ["ans"]);
            return ++firstDialogs === 1 ? {canceled: true} : {canceled: false, filePath: first};
        };
        await deliver(blank, saveNormal);
        await assert.rejects(fs.stat(first), {code: "ENOENT"});
        assert.equal(await saveStatus(blank), "Unsaved");
        await deliver(blank, saveNormal);
        assert.equal(firstDialogs, 2);
        assert.equal(await saveStatus(blank), "Saved");
        assert.match(blank.getTitle(), /^first\.ans/);
        assert.ok((await fs.stat(first)).isFile());

        const working = path.join(scratch, "working.ans");
        await fs.writeFile(working, wanted, {flag: "wx"});
        const active = await main.open_file(working);
        const snapshot = window => inEditor(window, "async ui => { await ui.idle(); return ui.session.snapshot(); }");
        const applyEdit = (window, command) => inEditor(window, `async ui => {
            await ui.idle();
            const result = await ui.command(${JSON.stringify(command)});
            require("node:assert/strict").ok(result.ok && result.changed, JSON.stringify({command: ${JSON.stringify(command)}, result}));
        }`);
        await applyEdit(active, {type: "replace", x: 67, y: 1, bytes: [0xa4, 0xa4]});
        await applyEdit(active, {type: "colors", x: 4, y: 1, target: "right", fg: 10, bg: 1});
        dialog.showSaveDialog = async () => { firstDialogs++; throw Error("Unexpected chooser for in-place Save"); };
        await deliver(active, saveNormal);
        assert.equal(firstDialogs, 2);
        assert.equal(await saveStatus(active), "Saved");
        assert.match(active.getTitle(), /^working\.ans/);
        const good = await fs.readFile(working);
        assert.notDeepEqual(good, wanted);
        const closed = new Promise(resolve => active.once("closed", resolve));
        active.close();
        await closed;
        const continued = await main.open_file(working);
        const savedArtwork = (await snapshot(continued)).state;
        assert.deepEqual([savedArtwork.columns, savedArtwork.rows], [edited.columns, edited.rows]);
        assertAnsiGrid(edited.cells, savedArtwork.cells);
        await applyEdit(continued, {type: "replace", x: 67, y: 1, bytes: [0xc4, 0xb1]});
        const pending = await snapshot(continued);
        // Cancel the conflict through the real Save route, then approve an overwrite.
        await fs.writeFile(working, wanted);
        const answerConflict = (choice, type = "save") => inEditor(continued, `async ui => {
            const save = ui.handleCommand({type: ${JSON.stringify(type)}});
            const check = require("node:assert/strict");
            while (!document.querySelector("#big5-save-conflict[open]")) {
                const done = await Promise.race([save.then(() => true), new Promise(resolve => requestAnimationFrame(() => resolve(false)))]);
                check.equal(done, false, "Save finished before the conflict dialog appeared");
            }
            const conflict = document.querySelector("#big5-save-conflict");
            if (${JSON.stringify(type)} === "saveAs") {
                check.equal(conflict.querySelector("p").textContent, "“next.ans” already exists.");
                check.deepEqual([...conflict.querySelectorAll("button")].map(button => button.textContent),
                    ["Overwrite", "Choose New Name…", "Cancel"]);
                check.equal(document.activeElement.value, "cancel");
            }
            conflict.querySelector('#big5-save-conflict button[value=${choice}]').click();
            return save;
        }`);
        assert.equal((await answerConflict("cancel")).canceled, true);
        assert.deepEqual(await fs.readFile(working), wanted);
        assert.deepEqual(await snapshot(continued), pending);
        assert.equal((await answerConflict("overwrite")).ok, true);
        assert.equal(await saveStatus(continued), "Saved");
        assert.notDeepEqual(await fs.readFile(working), good);
        assert.equal(firstDialogs, 2);
        assert.deepEqual(await fs.readFile(original.file), wanted);

        const next = path.join(scratch, "next.ans");
        await fs.writeFile(next, wanted);
        dialog.showSaveDialog = async () => ({canceled: false, filePath: next});
        assert.equal((await answerConflict("cancel", "saveAs")).canceled, true);
        assert.equal((await snapshot(continued)).savePath, working);
        assert.deepEqual(await fs.readFile(next), wanted);
        const fresh = path.join(scratch, "fresh.ans");
        dialog.showSaveDialog = async (_win, options) => ({
            canceled: false, filePath: options.defaultPath === next ? fresh : next
        });
        assert.equal((await answerConflict("saveAs", "saveAs")).path, fresh);
        assert.deepEqual(await fs.readFile(next), wanted);
        dialog.showSaveDialog = async () => ({canceled: false, filePath: next});
        assert.equal((await answerConflict("overwrite", "saveAs")).ok, true);
        assert.equal((await snapshot(continued)).savePath, next);
        assert.deepEqual(await fs.readFile(next), await fs.readFile(working));
        const previous = await main.open_file(working);
        assert.notEqual(previous.id, continued.id);
        assertAnsiGrid(pending.state.cells, (await snapshot(previous)).state.cells);
        const beforeRejectedSave = await snapshot(continued);
        const project = path.join(scratch, "retired.mb5");
        dialog.showSaveDialog = async (_win, options) => {
            assert.deepEqual(options.filters[0].extensions, ["ans"]);
            return {canceled: false, filePath: project};
        };
        await deliver(continued, [{type: "saveAs"}]);
        assert.deepEqual(await snapshot(continued), beforeRejectedSave);
        await assert.rejects(fs.stat(project), {code: "ENOENT"});
        let rejectedOpen;
        dialog.showErrorBox = (_title, message) => { rejectedOpen = message; };
        assert.ok(!await main.open_file(project), "The retired artwork extension must not open");
        assert.match(rejectedOpen, /UNSUPPORTED_FORMAT/);

        const recoveredSource = path.join(scratch, "recovered-original.ans");
        const recoveredCopy = path.join(scratch, "recovered-copy.ans");
        const recoveredBytes = Buffer.from("A\xa4\x1b[m\r\nB", "latin1");
        await fs.writeFile(recoveredSource, recoveredBytes, {flag: "wx"});
        const recovered = await main.open_file(recoveredSource);
        assert.ok(recovered);
        await applyEdit(recovered, {type: "replace", x: 0, y: 0, bytes: [67]});
        assert.equal((await snapshot(recovered)).savePath, null);
        let recoveryDialogs = 0;
        dialog.showSaveDialog = async (_win, options) => {
            assert.deepEqual(options.filters[0].extensions, ["ans"]);
            assert.equal(options.defaultPath, "recovered-original-copy.ans");
            recoveryDialogs++;
            return recoveryDialogs === 1 ? {canceled: true} : {canceled: false, filePath: recoveredCopy};
        };
        await deliver(recovered, saveNormal);
        assert.equal((await snapshot(recovered)).dirty, true);
        await assert.rejects(fs.stat(recoveredCopy), {code: "ENOENT"});
        assert.equal((await notices(recovered)).match(/Skipped an incomplete Big5 character on row 1/g)?.length, 1);
        await deliver(recovered, saveNormal);
        assert.equal((await snapshot(recovered)).savePath, recoveredCopy);
        await applyEdit(recovered, {type: "replace", x: 0, y: 0, bytes: [68]});
        await deliver(recovered, saveNormal);
        assert.equal(recoveryDialogs, 2, "Saving the recovered copy should not reopen the chooser");
        assert.equal((await snapshot(recovered)).dirty, false);
        assert.deepEqual(await fs.readFile(recoveredSource), recoveredBytes);
        assert.match((await fs.readFile(recoveredCopy)).toString("latin1"), /D\r\nB/);

        const data = path.join(root, "app/big5/data");
        const equivalent = JSON.parse(await fs.readFile(path.join(data, "private-slots-default-config.json")));
        for (const key of ["profilePath", "fontPath"]) equivalent[key] = path.resolve(data, equivalent[key]);
        for (const [role, file] of Object.entries(equivalent.observedGlyphFonts)) {
            equivalent.observedGlyphFonts[role] = path.resolve(data, file);
        }
        const equivalentConfig = path.join(scratch, "equivalent.json");
        const equivalentOutput = path.join(scratch, "equivalent.ans");
        await fs.writeFile(equivalentConfig, JSON.stringify(equivalent), {flag: "wx"});
        const equivalentWin = await main.new_document_window({configPath: equivalentConfig});
        assert.equal((await inEditor(equivalentWin, `ui => ui.command({
            type: "saveAs", destination: ${JSON.stringify(equivalentOutput)}
        })`)).ok, true, "Matching resources at another path can save ANSI");
        assert.ok((await fs.stat(equivalentOutput)).isFile());

        const config = JSON.parse(await fs.readFile(path.join(data, "default-config.json")));
        config.profilePath = path.join(root, "app/big5/data", config.profilePath);
        config.fontPath = path.join(root, "assets/fonts/uming.ttc");
        config.resourceConfigPaths = [];
        const legacyConfig = path.join(scratch, "legacy.json");
        await fs.writeFile(legacyConfig, JSON.stringify(config), {flag: "wx"});
        const legacyWin = await main.new_document_window({configPath: legacyConfig});
        assert.ok(legacyWin);
        const setupError = await legacyWin.webContents.executeJavaScript(`new Promise(resolve => {
            const root = document.documentElement;
            const check = () => {
                const error = document.getElementById("big5-setup-error");
                if (error?.textContent) { observer.disconnect(); resolve(error.textContent); }
            };
            const observer = new MutationObserver(check);
            observer.observe(root, {subtree: true, childList: true, characterData: true});
            check();
        })`);
        assert.match(setupError, /requires LunaGlyph’s packaged mapping and font settings/);
        console.log("PASS: native Save As Big5 ANSI cancellation and new-file save; reopened exact edited cells");
        console.log("PASS: wide, small and tall ANSI reopened exactly and accepted another edit");
        console.log("PASS: normal Save, close/reopen/edit, disk-conflict retention and retry, Save As adoption and retired-format refusal");
        console.log("PASS: recovered ANSI warns once; Save cancellation retains edits and subsequent Save updates the copy");
        console.log("PASS: identical resources at another path can save; incompatible resources stop at setup");
    } finally {
        dialog.showSaveDialog = originalDialog;
        dialog.showErrorBox = originalErrorBox;
        await fs.rm(scratch, {recursive: true, force: true});
    }
}

run().then(() => app.exit(0), error => { console.error(error); app.exit(1); });
