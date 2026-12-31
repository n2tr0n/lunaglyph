"use strict";
const {createHalfBlockPath} = require("./half-block-path");
const {createStairStepPath} = require("./stair-step-path");
function createHalfBlockInput({element, snapshot, command, getChoice, getBrushSize = () => 1, captureOwner, isBlocked, onPreview, onClearPreview, focusArtwork}) {
    let active = null, disposed = false, lastId = 0, hover = null;
    const pending = new Set();
    const modified = e => e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;
    const geometry = () => { const r = element.getBoundingClientRect(); return {left:r.left,top:r.top,width:r.width,height:r.height}; };
    function point(e, stair) {
        const r = geometry(), s = snapshot().state;
        if (![r.left,r.top,r.width,r.height,e.clientX,e.clientY].every(Number.isFinite) || r.width <= 0 || r.height <= 0) return null;
        if (!stair) {
            const x = Math.floor((e.clientX - r.left) * s.columns / r.width);
            const hy = Math.floor((e.clientY - r.top) * s.rows * 2 / r.height);
            return x >= 0 && x < s.columns && hy >= 0 && hy < s.rows * 2 ? {x, hy} : null;
        }
        const px = Math.floor((e.clientX - r.left) * s.columns * 10 / r.width);
        const py = Math.floor((e.clientY - r.top) * s.rows * 20 / r.height);
        const x = Math.floor(px / 10), hy = Math.floor(py / 10);
        if (x < 0 || x >= s.columns || hy < 0 || hy >= s.rows * 2) return null;
        return {x, hy, pixelX: px % 10, pixelY: py % 20};
    }
    function owned(s) {
        const status = snapshot(), r = geometry();
        return active === s && !s.interrupted && !disposed && !isBlocked() && s.owner() && s.choice.allowed() &&
            !status.closed && !status.blockedReasons.length && status.selectionMode === "unit" && status.documentEpoch === s.token.documentEpoch &&
            status.state.profileHash === s.token.profileHash && status.state.columns === s.columns && status.state.rows === s.rows &&
            Object.keys(r).every(k => r[k] === s.geometry[k]);
    }
    const track = promise => {
        const task = Promise.resolve(promise).catch(() => false).finally(() => pending.delete(task)); pending.add(task); return task;
    };
    function releaseCapture(s) { if (element.hasPointerCapture?.(s.id)) element.releasePointerCapture(s.id); }
    function clear() { hover = null; onClearPreview(); }
    function interrupt() {
        const s = active; clear();
        if (!s || s.interrupted) return;
        s.interrupted = true; s.path.discard(); active = null;
        // Revocation enters controller/session synchronously, before any pump await.
        track(command({type:"interruptHalfBlock",...s.token})); releaseCapture(s);
    }
    function refresh() {
        if (disposed) return;
        if (active && !owned(active)) { interrupt(); return; }
        if (!hover) { clear(); return; }
        const choice = active?.choice || getChoice(), status = snapshot();
        if (!hover || !choice || !choice.allowed() || isBlocked() || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) { clear(); return; }
        if (!!choice.stair !== ("pixelX" in hover)) { clear(); return; }
        onPreview({...hover,color:active?.color ?? choice.fg,documentEpoch:status.documentEpoch,profileHash:choice.profileHash,
            ...(choice.stair && {stair: choice.stair})});
    }
    function pump(s) {
        if (s.pumping || s.interrupted) return;
        s.pumping = true;
        const work = (async () => {
            if (!owned(s)) { interrupt(); return; }
            if (!s.begun) {
                s.begun = true;
                const result = await command({type:"beginHalfBlock",...s.token,color:s.color,origin:s.origin,
                    ...(s.choice.stair && {stair: s.choice.stair})});
                if (!result.ok) { interrupt(); return; }
            }
            while (!s.interrupted && s.path.pendingCount()) {
                if (!owned(s)) { interrupt(); return; }
                const targets = s.path.take(128);
                if (!targets.length) break;
                const result = await command({type:"extendHalfBlock",...s.token,targets});
                if (!result.ok) { interrupt(); return; }
            }
            if (s.interrupted) return;
            if (!owned(s)) { interrupt(); return; }
            if (s.released) {
                s.terminal = true;
                await command({type:"endHalfBlock",...s.token});
                if (active === s) active = null;
                refresh();
            }
        })().finally(() => {
            s.pumping = false;
            if (active === s && !s.interrupted && !s.terminal && (s.path.pendingCount() || s.released)) pump(s);
        });
        track(work);
    }
    function pointerDown(e) {
        if (!getChoice() && !active) return false;
        e.preventDefault();
        if (active) { if (e.pointerId === active.id && (e.button !== active.button || e.buttons !== active.mask)) interrupt(); return true; }
        const status = snapshot(), choice = getChoice(), origin = point(e, choice?.stair), mask = e.button === 2 ? 2 : 1;
        if (disposed || pending.size || isBlocked() || !choice || !choice.allowed() || !origin || modified(e) || e.isPrimary === false || ![0,2].includes(e.button) || e.buttons !== mask || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return true;
        focusArtwork();
        const path = choice.stair ? createStairStepPath(origin, choice.stair, status.state) :
            createHalfBlockPath({...status.state,origin,brushSize:getBrushSize()});
        path.take(1);
        const s = {choice,color:e.button === 2 ? choice.bg : choice.fg,origin,path,columns:status.state.columns,rows:status.state.rows,
            id:e.pointerId,pointerType:e.pointerType,button:e.button,mask,geometry:geometry(),owner:captureOwner(),
            token:{strokeId:++lastId,documentEpoch:status.documentEpoch,profileHash:choice.profileHash},released:false,interrupted:false,pumping:false,begun:false,terminal:false};
        active=s;hover=origin;
        if (e.isTrusted) { try { element.setPointerCapture(e.pointerId); } catch { active=null;clear();return true; } }
        pump(s);refresh();return true;
    }
    function move(e, mouse) {
        const s=active;
        if (s) {
            if (s.released || mouse && s.pointerType !== "mouse" || !mouse && e.pointerId !== s.id) return true;
            const target=point(e, s.choice.stair);
            if (!owned(s) || !target || e.buttons !== s.mask || modified(e)) { interrupt();return true; }
            hover=target;s.path.push(target);pump(s);refresh();return true;
        }
        const choice = getChoice();
        if (!choice) return false;
        hover=point(e, choice.stair);refresh();return true;
    }
    function pointerUp(e) {
        const s=active;if (!s) return !!getChoice();
        if (s.released || e.pointerId !== s.id || e.button !== s.button) return true;
        const target=point(e, s.choice.stair);
        if (!owned(s) || !target || modified(e) || e.buttons !== 0) { interrupt();return true; }
        s.path.push(target);s.path.finish();s.released=true;hover=target;releaseCapture(s);pump(s);return true;
    }
    const idle = async () => { while (pending.size) await Promise.all([...pending]); };
    return {pointerDown,pointerMove:e=>move(e,false),mouseMove:e=>move(e,true),pointerUp,
        cancelPointer(e) { if (!active || active.id !== e.pointerId) return false; if (!(active.released && e.type === "lostpointercapture")) interrupt();return true; },
        keyDown(e) { if (active) { interrupt();if(e.key === "Escape") {e.preventDefault();return true;} }return false; },
        contextmenu(e) { if (getChoice() && e.button === 2) {e.preventDefault();return true;}return false; },
        leave:interrupt,refresh,
        finishForCommand({retireReleased=false}={}) { if (active && (!active.released || retireReleased)) interrupt();return idle(); },
        owns:token=>!!active && active.token.strokeId===token.strokeId && active.token.documentEpoch===token.documentEpoch && active.token.profileHash===token.profileHash && owned(active),
        busy:()=>!!active || pending.size>0,idle,clearPreview:clear,
        dispose() { if(disposed)return;interrupt();disposed=true; }};
}
module.exports={createHalfBlockInput};
