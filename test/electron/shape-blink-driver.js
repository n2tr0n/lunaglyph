const assert = require('node:assert/strict'), path = require('node:path');
async function createDriver(win) {
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js = async code => {
        const result = await win.webContents.executeJavaScript(
            `Promise.resolve().then(() => eval(${JSON.stringify(code)})).then(value => ({value}), error => ({error: error.stack || String(error)}))`);
        assert.ok(!result.error, result.error);
        return result.value;
    };
    const idle = () => js(`${controller}.then(ui=>ui.idle())`);
    const state = () => js(`${controller}.then(ui=>ui.session.snapshot().state)`);
    const status = () => js(`${controller}.then(ui=>{const {state,cursor,selection,rectangle,dirty,canUndo,canRedo}=ui.session.snapshot();return {state,cursor,selection,rectangle,dirty,canUndo,canRedo};})`);
    const frame = () => js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    const command = async c => { const r = await js(`${controller}.then(ui=>ui.command(${typeof c === 'string' ? c : JSON.stringify(c)})).then(r=>({ok:r.ok,error:r.error,canceled:r.canceled}))`); assert.equal(r.ok,true,JSON.stringify(r)); await idle(); return r; };
    win.webContents.debugger.attach('1.3');
    const mouse = async (type,p,button='left',buttons=type==='mouseReleased'?0:button==='right'?2:1) => {
        await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type,...p,button,buttons,clickCount:1,pointerType:'mouse'}); await frame();
    };
    const point = (x,y) => js(`(()=>{const r=document.getElementById('canvas_container').getBoundingClientRect();return{x:r.x+${x}*10+5,y:r.y+${y}*20+10}})()`);
    const pointer = async (type,x,y=1,button='left',buttons) => mouse(type,await point(x,y),button,buttons);
    const click = async (selector,settle=true,button='left') => {
        const p = await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n||n.disabled||n.closest('[hidden]'))return null;const r=n.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
        assert.ok(p,`reachable ${selector}`); await mouse('mousePressed',p,button); await mouse('mouseReleased',p,button); if(settle) await idle();
    };
    const stroke = async (a,b=a,button='left') => { await pointer('mousePressed',...a,button); await pointer('mouseMoved',...b,button); await pointer('mouseReleased',...b,button); await idle(); };
    const shape = async (family,fill='outline') => {
        await click(`#big5-tool-${family}`);
        if (family !== 'line' && await js(`document.getElementById('big5-tool-${family}').dataset.style`) !== fill) {
            await click(`#big5-tool-${family}`,true,'right');
        }
        if (await js("document.getElementById('big5-panel').dataset.activeTool") !== `${family}-blink`) await click(`#big5-${family}-blink`);
    };
    return {win,controller,js,idle,state,status,frame,command,point,pointer,click,stroke,shape};
}
module.exports = {createDriver};
