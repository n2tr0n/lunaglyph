const assert = require('node:assert/strict'), path = require('node:path');
async function createDriver(win) {
    const controller = `require(${JSON.stringify(path.resolve('app/big5/controller.js'))}).ready`;
    const js = code => win.webContents.executeJavaScript(code);
    const idle = () => js(`${controller}.then(ui=>ui.idle())`);
    const state = () => js(`${controller}.then(ui=>ui.session.snapshot().state)`);
    const status = () => js(`${controller}.then(ui=>{const {state,cursor,selection,rectangle,dirty,canUndo,canRedo}=ui.session.snapshot();return {state,cursor,selection,rectangle,dirty,canUndo,canRedo};})`);
    const frame = () => js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    const command = async c => { const r = await js(`${controller}.then(ui=>ui.command(${typeof c === 'string' ? c : JSON.stringify(c)})).then(r=>({ok:r.ok,error:r.error,canceled:r.canceled}))`); assert.equal(r.ok,true,JSON.stringify(r)); await idle(); return r; };
    win.webContents.debugger.attach('1.3');
    const mouse = async (type,p,button='left',buttons=type==='mouseReleased'?0:button==='right'?2:1,settleFrame=true) => {
        await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type,...p,button,buttons,clickCount:1,pointerType:'mouse'}); if(settleFrame)await frame();
    };
    const point = (x,hy) => js(`${controller}.then(ui=>{const r=document.getElementById('canvas_container').getBoundingClientRect(),s=ui.session.snapshot().state;return {x:r.left+(${x}+.5)*r.width/s.columns,y:r.top+(${hy}+.5)*r.height/(s.rows*2)}})`);
    const pointer = async (type,x,hy=2,button='left',buttons,settleFrame=true) => mouse(type,await point(x,hy),button,buttons,settleFrame);
    const click = async selector => {
        const p = await js(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n||n.disabled||n.closest('[hidden]'))return null;const r=n.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
        assert.ok(p,`reachable ${selector}`);await mouse('mousePressed',p);await mouse('mouseReleased',p);await idle();
    };
    const stroke = async (a,b=a,button='left') => {await pointer('mousePressed',...a,button);await pointer('mouseMoved',...b,button);await pointer('mouseReleased',...b,button);await idle();};
    const colors = (fg,bg) => command({type:'setTypingColors',fg,bg});
    return {win,controller,js,idle,state,status,frame,command,point,pointer,mouse,click,stroke,colors};
}
module.exports={createDriver};
