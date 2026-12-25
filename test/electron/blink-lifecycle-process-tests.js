const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {app}=require("electron");
require("../../app/big5/runtime").configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname,"../.."));
const dir=fs.mkdtempSync("/tmp/opencode/blink-lifecycle-");app.setPath("userData",path.join(dir,"user"));
const watchdog=setTimeout(()=>{console.error("Blink lifecycle timeout");app.exit(1);},115000);
async function checkFirstBlink(win) {
    const {js, command, click, colors, state, idle, frame, stroke} = await require("./half-block-driver").createDriver(win);
    const flags = async () => (await state()).cells.flatMap((cell, index) => cell.blink ? [index] : []);
    const bankSlot = '[data-bank-slot="0"] [data-glyph]';
    const phases = () => js(`(() => {
        const bands = id => [...document.querySelectorAll('#' + id + ' canvas')];
        const visible = bands('ice_color_container'), hidden = bands('blink_off_container');
        if (!visible.length || visible.length !== hidden.length) return {visible: visible.length, hidden: hidden.length};
        const changed = new Set(), hiddenColors = new Set();
        visible.forEach((canvas, index) => {
            const width = canvas.width, height = canvas.height;
            const rowTop = parseInt(canvas.style.top || '0', 10) / 20;
            const a = canvas.getContext('2d').getImageData(0, 0, width, height).data;
            const b = hidden[index].getContext('2d').getImageData(0, 0, width, height).data;
            for (let i = 0; i < a.length; i += 4) {
                const x = Math.floor((i / 4 % width) / 10), y = rowTop + Math.floor(i / 4 / width / 20);
                if (y === 0 && x === 5) hiddenColors.add(b.subarray(i, i + 4).join(','));
                if (a[i] !== b[i] || a[i+1] !== b[i+1] || a[i+2] !== b[i+2] || a[i+3] !== b[i+3]) {
                    changed.add(y * (width / 10) + x);
                }
            }
        });
        return {changed: [...changed], hiddenColors: [...hiddenColors]};
    })()`);
    await command({type: "place", x: 0, y: 0, bytes: [65]});
    for (const rows of [25, 320]) {
        await command({type: "resizeCanvas", columns: 80, rows});
        if (rows === 320) await command({type: "place", x: 0, y: 100, bytes: [65]});
        await command({type: "select", x: 5, y: 0});
        await colors(0, 12);
        await click(bankSlot);
        const inserted = (await state()).cells[5];
        const expected = Array.from({length: inserted.bytes.length}, (_, half) => 5 + half);
        assert.deepEqual(await flags(), expected, `only the bank glyph has Blink on a ${rows}-row canvas`);
        assert.deepEqual(await phases(), {changed: expected, hiddenColors: ["0,0,128,255"]},
            `both phases are complete, and only the bank glyph changes on a ${rows}-row canvas`);
        assert.equal(await js(`(async () => {
            const hidden = document.getElementById('blink_off_container');
            for (let i = 0; i < 30; i++) {
                if (hidden.style.display === 'block') return !!hidden.querySelector('canvas');
                await new Promise(resolve => setTimeout(resolve, 50));
            }
            return false;
        })()`), true, "the blink clock displays the populated hidden phase");
        if (rows === 320) {
            const scroll = async top => {
                await js(`(() => {
                    const viewport = document.getElementById('viewport');
                    viewport.scrollTop = ${top};
                    viewport.dispatchEvent(new Event('scroll'));
                })()`);
                await frame();
            };
            await scroll(2000);
            assert.ok(await js("parseInt(document.querySelector('#ice_color_container canvas').style.top, 10) > 0"));
            assert.deepEqual((await phases()).changed, [], "bands mounted after scrolling are steady in both phases");
            await scroll(0);
            assert.deepEqual((await phases()).changed, expected);
        }
        await command({type: "undo"});
        assert.deepEqual(await flags(), []);
        await command({type: "redo"});
        assert.deepEqual((await phases()).changed, expected);

        // Replace the last blinking glyph through the same incremental path.
        await command({type: "select", x: 5, y: 0});
        await colors(7, 0);
        await click(bankSlot);
        assert.deepEqual(await flags(), []);
        assert.equal((await phases()).hidden, 0);
        await command({type: "select", x: 5, y: 0});
        await colors(0, 12);
        win.webContents.sendInputEvent({type: "keyDown", keyCode: "A"});
        win.webContents.sendInputEvent({type: "char", keyCode: "a"});
        win.webContents.sendInputEvent({type: "keyUp", keyCode: "A"});
        await idle();
        assert.deepEqual(await flags(), [5]);
        assert.deepEqual((await phases()).changed, [5]);
        await command({type: "select", x: 2, y: 0});
        await colors(7, 0);
        await js("window.blinkTestBand = document.querySelector('#blink_off_container canvas'); true");
        await click(bankSlot);
        assert.equal(await js("document.querySelector('#blink_off_container canvas') === window.blinkTestBand"), true,
            "insertion without a Blink transition keeps the existing band mounted");
        assert.deepEqual((await phases()).changed, [5]);
        const file = path.join(dir, `first-blink-${rows}.ans`);
        await command({type: "saveAs", destination: file});
        await command({type: "open", kind: "ansi", path: file});
        assert.deepEqual(await flags(), [5]);
        assert.deepEqual((await phases()).changed, [5]);
        await command({type: "select", x: 5, y: 0});
        await colors(7, 0);
        await click(bankSlot);
        await command({type: "save"});
    }
    await click("#big5-tool-draw");
    await colors(0, 12);
    await stroke([8, 0]);
    const drawn = (await state()).cells[8];
    const drawnCells = Array.from({length: drawn.bytes.length}, (_, half) => 8 + half);
    assert.deepEqual(await flags(), drawnCells);
    assert.deepEqual((await phases()).changed, drawnCells, "Draw keeps the rest of the artwork steady");
    await command({type: "undo"});
    await command({type: "place", x: 10, y: 0, bytes: [0xa2, 0x69],
        attrs: [{fg: 7, bg: 0}, {fg: 11, bg: 4, blink: true}]});
    assert.deepEqual(await flags(), [11]);
    assert.deepEqual((await phases()).changed, [11], "only the marked half of a two-cell glyph blinks");
    await command({type: "undo"});
    win.webContents.debugger.detach();
}
app.whenReady().then(async()=>{
    const win=await require("../../app/moebius").new_document_window({backend:"big5",configPath:path.resolve(process.env.MOEB5_LOCAL_CONFIG)});
    const controller=`require(${JSON.stringify(path.resolve("app/big5/controller.js"))}).ready`;
    const js=code=>win.webContents.executeJavaScript(code);
    await js(`${controller}.then(ui=>ui.idle())`);win.show();win.focus();
    await checkFirstBlink(win);
    console.log("PASS bank and typing Blink transitions, Draw, split halves, history, and ANSI reopen");
    if (process.argv.includes("--first-blink")) {
        win.destroy();clearTimeout(watchdog);app.exit(0);return;
    }
    const file=path.join(dir,"blink.ans");fs.writeFileSync(file,Buffer.from([27,91,53,109,0xa4,0x40]));
    assert.equal(await js(`${controller}.then(ui=>ui.command(${JSON.stringify({type:"open",kind:"ansi",path:file})})).then(r=>r.ok)`),true);
    await js(`${controller}.then(ui=>ui.idle())`);
    const pair=await js(`['ice_color_container','blink_off_container'].map(id=>document.getElementById(id).querySelectorAll('canvas').length)`);
    assert.deepEqual(pair,[1,1],"production publication installs visible and hidden arrays atomically");
    const before=await js(`${controller}.then(ui=>ui.session.snapshot())`);
    assert.equal(await js(`(async()=>{const hidden=document.getElementById('blink_off_container');let seen=false;const original=CanvasRenderingContext2D.prototype.putImageData;let paints=0;CanvasRenderingContext2D.prototype.putImageData=function(...args){paints++;return original.apply(this,args);};try{for(let i=0;i<30;i++){if(hidden.style.display!=='none'){seen=true;break;}await new Promise(r=>setTimeout(r,50));}return seen&&paints===0;}finally{CanvasRenderingContext2D.prototype.putImageData=original;}})()`),true,"clock changes phase without raster calls");
    assert.deepEqual(await js(`${controller}.then(ui=>ui.session.snapshot())`),before,"ticks never mutate session state/history/dirty");
    win.hide();
    await new Promise(resolve=>setTimeout(resolve,100));
    assert.equal(await js("document.getElementById('ice_color_container').style.display"),"block","hide restores static visible image");
    win.show();win.focus();
    const plain=path.join(dir,"plain.ans");fs.writeFileSync(plain,"A");
    assert.equal(await js(`${controller}.then(ui=>ui.command(${JSON.stringify({type:"open",kind:"ansi",path:plain})})).then(r=>r.ok)`),true);
    await js(`${controller}.then(ui=>ui.idle())`);
    assert.equal(await js("document.getElementById('blink_off_container').querySelectorAll('canvas').length"),0);
    await new Promise(resolve=>setTimeout(resolve,600));
    assert.equal(await js("document.getElementById('ice_color_container').style.display"),"block");
    await require("./blink-race-checks").run(win,controller,dir);
    await require("./blink-race-checks").recovery(require("../../app/moebius"),controller,dir,await js(`${controller}.then(ui=>ui.session.snapshot().state)`));
    console.log("PASS production paired publication, temporal phase, no tick raster/history/dirty, hidden/resume and replacement");
    win.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(error=>{console.error(error);clearTimeout(watchdog);app.exit(1);});
