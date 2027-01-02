"use strict";
const {createHalfBlockPath} = require("./half-block-path");
const {createStairStepPath, midpoint, pixel} = require("./stair-step-path");
function createHalfBlockInput({element, snapshot, command, getChoice, getBrushSize = () => 1, captureOwner, isBlocked, onPreview, onClearPreview,
    onPathPreview = () => {}, onClearPath = () => {}, focusArtwork}) {
    let active = null, disposed = false, lastId = 0, hover = null, enterHeld = false;
    const pending = new Set();
    const modified = e => e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;
    const geometry = () => { const r = element.getBoundingClientRect(); return {left:r.left,top:r.top,width:r.width,height:r.height}; };
    function point(e, stair, bendDrag) {
        const r = geometry(), s = snapshot().state;
        if (![r.left,r.top,r.width,r.height,e.clientX,e.clientY].every(Number.isFinite) || r.width <= 0 || r.height <= 0) return null;
        if (!stair) {
            const x = Math.floor((e.clientX - r.left) * s.columns / r.width);
            const hy = Math.floor((e.clientY - r.top) * s.rows * 2 / r.height);
            return x >= 0 && x < s.columns && hy >= 0 && hy < s.rows * 2 ? {x, hy} : null;
        }
        let px = Math.floor((e.clientX - r.left - (bendDrag?.offsetX ?? 0)) * s.columns * 10 / r.width);
        let py = Math.floor((e.clientY - r.top - (bendDrag?.offsetY ?? 0)) * s.rows * 20 / r.height);
        if (bendDrag) {
            px = Math.max(0, Math.min(s.columns * 10 - 1, px));
            py = Math.max(0, Math.min(s.rows * 20 - 1, py));
        }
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
        s.interrupted = true; s.path?.discard(); active = null; onClearPath();
        // Revocation enters controller/session synchronously, before any pump await.
        if (s.begun) track(command({type:"interruptHalfBlock",...s.token}));
        releaseCapture(s);
    }
    function refresh() {
        if (disposed) return;
        if (active && !owned(active)) { interrupt(); return; }
        if (active && (!active.path || active.staged && !active.released)) return;
        if (!hover) { clear(); return; }
        const choice = active?.choice || getChoice(), status = snapshot();
        if (!hover || !choice || !choice.allowed() || isBlocked() || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) { clear(); return; }
        if (!!choice.stair !== ("pixelX" in hover)) { clear(); return; }
        onPreview({...hover,color:active?.color ?? choice.fg,documentEpoch:status.documentEpoch,profileHash:choice.profileHash,
            ...(choice.stair && {stair: choice.stair})});
    }
    function pathStyle(s) {
        return s.autoStair && s.choice.path === "curve" ?
            {stair: s.autoStair.horizontal, verticalEdge: s.autoStair.vertical.edge} : {stair: s.choice.stair};
    }
    function showPath(s) {
        onPathPreview({origin: s.origin, endpoint: s.endpoint, bend: s.bend ?? null, color: s.color, ...pathStyle(s),
            handle: s.adjusting ? s.bend ?? midpoint(s.origin, s.endpoint) : null,
            adjusting: s.adjusting, allowed: () => owned(s) && !s.released});
    }
    function createPath(s) {
        const {choice, origin, columns, rows} = s;
        return choice.stair ? createStairStepPath(origin, choice.stair, {columns, rows}, choice.path === "freehand" && choice.stair.triangles) :
            createHalfBlockPath({columns, rows, origin, brushSize: getBrushSize()});
    }
    function resolveDirection(s, target, released = false) {
        // A staged line can be replanned from its endpoints before release.
        // Freehand keeps its first axis. Auto Curve chooses its axes when
        // the path is planned from the endpoints and bend, not during input.
        if (s.path && (!s.autoStair || s.choice.path !== "line")) return true;
        const origin = pixel(s.origin), end = pixel(target);
        const dx = Math.abs(end.x - origin.x), dy = Math.abs(end.y - origin.y);
        const clearMovement = Math.max(dx, dy) >= 4;
        if (!clearMovement && !released && !s.path) return false;
        const stair = clearMovement && dy > dx ? s.autoStair.vertical : s.autoStair.horizontal;
        if (s.choice.stair !== stair) s.choice = {...s.choice, stair};
        s.path ??= createPath(s);
        return true;
    }
    function applyPath() {
        const s = active;
        if (!s?.staged || s.released || !owned(s) || s.choice.path === "curve" && !s.adjusting) return false;
        s.path.finish(); s.released = true; hover = s.endpoint;
        onClearPath(); releaseCapture(s); pump(s);
        return true;
    }
    function curveClick(s, e, outside) {
        if (!s?.adjusting || s.released || s.dragBend || modified(e) || e.isPrimary === false ||
            ![0, 2].includes(e.button) || e.buttons !== (e.button === 2 ? 2 : 1) || !owned(s)) return false;
        const bend = pixel(s.bend ?? midpoint(s.origin, s.endpoint)), r = s.geometry;
        const offsetX = e.clientX - r.left - bend.x * r.width / (s.columns * 10);
        const offsetY = e.clientY - r.top - bend.y * r.height / (s.rows * 20);
        e.preventDefault();
        if (outside || Math.hypot(offsetX, offsetY) > 10) return applyPath();
        if (e.isTrusted) {
            try { element.setPointerCapture(e.pointerId); }
            catch { return true; }
        }
        s.id = e.pointerId;
        s.dragBend = {button: e.button, offsetX, offsetY};
        return true;
    }
    function pump(s) {
        if (s.pumping || s.interrupted) return;
        if (s.choice.stair?.triangles && !s.begun && !s.released && !s.path.hasMovement()) return;
        s.pumping = true;
        const work = (async () => {
            if (!owned(s)) { interrupt(); return; }
            if (!s.begun) {
                s.begun = true;
                const origin = s.path.take(1)[0] ?? s.origin;
                const {stair, verticalEdge} = pathStyle(s);
                const result = await command({type:"beginHalfBlock",...s.token,color:s.color,origin,
                    ...(stair && {stair}),
                    ...(s.staged && {path: {endpoint: s.endpoint, bend: s.bend ?? null, ...(verticalEdge && {verticalEdge})}})});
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
        if (active) {
            const s = active;
            if (!s.adjusting && e.pointerId === s.id && (e.button !== s.button || e.buttons !== s.mask)) interrupt();
            else curveClick(s, e, false);
            return true;
        }
        const status = snapshot(), choice = getChoice(), origin = point(e, choice?.stair), mask = e.button === 2 ? 2 : 1;
        if (disposed || pending.size || isBlocked() || !choice || !choice.allowed() || !origin || modified(e) || e.isPrimary === false || ![0,2].includes(e.button) || e.buttons !== mask || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return true;
        focusArtwork();
        const s = {choice,color:e.button === 2 ? choice.bg : choice.fg,origin,path:null,columns:status.state.columns,rows:status.state.rows,
            autoStair: choice.verticalStair ? {horizontal: choice.stair, vertical: choice.verticalStair} : null,
            staged: !!choice.path && choice.path !== "freehand", endpoint: origin,
            id:e.pointerId,pointerType:e.pointerType,button:e.button,mask,geometry:geometry(),owner:captureOwner(),
            token:{strokeId:++lastId,documentEpoch:status.documentEpoch,profileHash:choice.profileHash},released:false,interrupted:false,pumping:false,begun:false,terminal:false};
        if (!s.autoStair) s.path = createPath(s);
        active=s;hover=origin;
        if (e.isTrusted) { try { element.setPointerCapture(e.pointerId); } catch { active=null;clear();return true; } }
        if (!s.path) clear();
        else if (s.staged) { clear(); showPath(s); }
        else { pump(s); refresh(); }
        return true;
    }
    function move(e, mouse) {
        const s=active;
        if (s) {
            if (s.released || mouse && s.pointerType !== "mouse" || !mouse && e.pointerId !== s.id) return true;
            if (s.adjusting && !s.dragBend) return true;
            const target=point(e, s.choice.stair, s.dragBend);
            const mask = s.dragBend ? (s.dragBend.button === 2 ? 2 : 1) : s.mask;
            if (!owned(s) || !target || e.buttons !== mask || modified(e)) { interrupt();return true; }
            if (!resolveDirection(s, target)) return true;
            if (s.staged) {
                if (s.adjusting) s.bend = target;
                else s.endpoint = target;
                showPath(s); return true;
            }
            hover=target;s.path.push(target);pump(s);refresh();return true;
        }
        const choice = getChoice();
        if (!choice) return false;
        hover=point(e, choice.stair);refresh();return true;
    }
    function pointerUp(e) {
        const s=active;if (!s) return !!getChoice();
        if (s.released || s.adjusting && !s.dragBend || e.pointerId !== s.id || e.button !== (s.dragBend?.button ?? s.button)) return true;
        const target=point(e, s.choice.stair, s.dragBend);
        if (!owned(s) || !target || modified(e) || e.buttons !== 0) { interrupt();return true; }
        resolveDirection(s, target, true);
        if (s.staged) {
            if (s.adjusting) {
                s.bend = target; s.dragBend = null; releaseCapture(s); showPath(s);
            } else {
                s.endpoint = target;
                if (s.choice.path === "curve") { s.adjusting = true; releaseCapture(s); showPath(s); }
                else applyPath();
            }
            return true;
        }
        s.path.push(target);s.path.finish();s.released=true;hover=target;releaseCapture(s);pump(s);return true;
    }
    const idle = async () => { while (pending.size) await Promise.all([...pending]); };
    return {pointerDown,pointerMove:e=>move(e,false),mouseMove:e=>move(e,true),pointerUp,
        cancelPointer(e) {
            if (!active || active.id !== e.pointerId) return false;
            if (!(e.type === "lostpointercapture" && (active.released || active.adjusting && !active.dragBend))) interrupt();
            return true;
        },
        keyDown(e) {
            if (e.key === "Enter" && (enterHeld || active?.staged)) {
                if (!enterHeld && !e.repeat && active.choice.path === "curve" && active.adjusting) {
                    enterHeld = applyPath();
                }
                e.preventDefault();
                return true;
            }
            if (!active) return false;
            interrupt();
            if (e.key === "Escape") { e.preventDefault(); return true; }
            return false;
        },
        keyUp(e) { if (e.key === "Enter") enterHeld = false; },
        contextmenu(e) { if (getChoice() && e.button === 2) {e.preventDefault();return true;}return false; },
        applyPath, clickOutside: e => curveClick(active, e, true),
        pointerLeave() { if (!active?.adjusting) interrupt(); },
        leave() { enterHeld = false; interrupt(); }, refresh,
        finishForCommand({retireReleased=false}={}) { if (active && (!active.released || retireReleased)) interrupt();return idle(); },
        owns:token=>!!active && active.token.strokeId===token.strokeId && active.token.documentEpoch===token.documentEpoch && active.token.profileHash===token.profileHash && owned(active),
        busy:()=>!!active || pending.size>0,idle,clearPreview:clear,
        dispose() { if(disposed)return;interrupt();disposed=true; }};
}
module.exports={createHalfBlockInput};
