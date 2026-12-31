const DRAG_DISTANCE = 5;
const SCROLL_EDGE = 28;
const MAX_SCROLL_STEP = 18;
const SLIDE = {duration: 160, easing: "cubic-bezier(.2,.8,.2,1)"};

function bindFavoritesDrag(root, lists, canReorder, onDrop) {
    const view = root.ownerDocument.defaultView;
    const listeners = new view.AbortController();
    const on = (type, handler, capture = false) => root.addEventListener(type, handler, {capture, signal: listeners.signal});
    const reducedMotion = view.matchMedia("(prefers-reduced-motion: reduce)");
    const sliding = new Map();
    let drag = null, frame = null, suppressClick = false;

    function cancel() {
        if (!drag) return false;
        const {active, item, pointerId, list, originalNext, preview, focused, onLayout} = drag;
        drag = null;
        for (const animation of sliding.values()) animation.cancel();
        sliding.clear();
        if (active) {
            if (item.nextElementSibling !== originalNext) list.insertBefore(item, originalNext);
            onLayout?.();
            delete item.dataset.reorderDrop;
            preview.remove();
            if (root.contains(focused)) focused.focus({preventScroll: true});
        }
        if (frame !== null) view.cancelAnimationFrame(frame);
        frame = null;
        if (root.hasPointerCapture(pointerId)) root.releasePointerCapture(pointerId);
        return active;
    }

    function viewport(list) {
        const {left, top} = list.getBoundingClientRect();
        return {left, top, right: left + list.clientWidth, bottom: top + list.clientHeight};
    }

    function bounds({list, scroller}) {
        const area = viewport(list);
        if (!scroller) return area;
        const clip = viewport(scroller);
        return {left: Math.max(area.left, clip.left), top: Math.max(area.top, clip.top),
            right: Math.min(area.right, clip.right), bottom: Math.min(area.bottom, clip.bottom)};
    }

    function inside({left, top, right, bottom}, x, y) {
        return x >= left && x < right && y >= top && y < bottom;
    }

    function lift() {
        const {item, x, y} = drag;
        const rect = item.getBoundingClientRect();
        const preview = root.ownerDocument.createElement("div");
        preview.dataset.reorderPreview = "";
        preview.inert = true;
        preview.setAttribute("aria-hidden", "true");
        preview.style.width = `${rect.width}px`;
        preview.style.height = `${rect.height}px`;
        const copy = (drag.grid ? item : item.firstElementChild).cloneNode(true);
        const originals = item.querySelectorAll("canvas");
        copy.querySelectorAll("canvas").forEach((canvas, index) => {
            canvas.getContext("2d").drawImage(originals[index], 0, 0);
        });
        preview.append(copy);
        root.append(preview);
        drag.preview = preview;
        drag.grabX = x - rect.left;
        drag.grabY = y - rect.top;
        drag.originalNext = item.nextElementSibling;
        drag.focused = root.ownerDocument.activeElement;
        root.focus({preventScroll: true});
        item.dataset.reorderDrop = "";
    }

    function layoutRect(item, area, list) {
        // Offsets report the layout position even while a neighboring tile is sliding.
        const left = area.left + item.offsetLeft - list.scrollLeft;
        const top = area.top + item.offsetTop - list.scrollTop;
        return {left, top, right: left + item.offsetWidth, bottom: top + item.offsetHeight};
    }

    function slide(item, from, to) {
        const dx = from.left - to.left, dy = from.top - to.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        const animation = item.animate([{transform: `translate(${dx}px, ${dy}px)`}, {transform: "none"}], SLIDE);
        sliding.set(item, animation);
        animation.onfinish = () => { if (sliding.get(item) === animation) sliding.delete(item); };
    }

    function moveGap(items, next, area) {
        const {item, list, scroller = list, onLayout} = drag;
        if (next === item || next === item.nextElementSibling) return;
        const visible = new Map();
        if (!reducedMotion.matches) {
            for (const neighbor of items) {
                if (neighbor === item) continue;
                const rect = neighbor.getBoundingClientRect();
                if (rect.bottom > area.top && rect.top < area.bottom) visible.set(neighbor, rect);
            }
        }
        const scrollTop = scroller.scrollTop;
        list.insertBefore(item, next);
        onLayout?.();
        scroller.scrollTop = scrollTop;
        for (const [neighbor, from] of visible) {
            sliding.get(neighbor)?.cancel();
            sliding.delete(neighbor);
            slide(neighbor, from, neighbor.getBoundingClientRect());
        }
    }

    function positionGap() {
        const {item: source, list, selector, x, y, grid, slots, preview, grabX, grabY} = drag;
        preview.style.transform = `translate(${x - grabX}px, ${y - grabY}px)`;
        const area = bounds(drag);
        if (!inside(area, x, y)) return;
        const origin = slots ? viewport(list) : area;
        let target, before;
        let rowDistance = Infinity, columnDistance = Infinity;
        const items = list.querySelectorAll(selector);
        for (const item of items) {
            const rect = layoutRect(item, origin, list);
            if (rect.bottom <= area.top || rect.top >= area.bottom) continue;
            const dy = Math.max(rect.top - y, y - rect.bottom, 0);
            const dx = grid ? Math.abs(x - (rect.left + rect.right) / 2) : 0;
            if (dy > rowDistance || (dy === rowDistance && dx >= columnDistance)) continue;
            rowDistance = dy;
            columnDistance = dx;
            target = item;
            const horizontal = grid && !item.hasAttribute("data-unavailable");
            before = horizontal ? x < (rect.left + rect.right) / 2 : y < (rect.top + rect.bottom) / 2;
        }
        if (slots) {
            if (target && target !== source) {
                const following = source.compareDocumentPosition(target) & view.Node.DOCUMENT_POSITION_FOLLOWING;
                moveGap(items, following ? target.nextElementSibling : target, area);
            }
            return;
        }
        const last = items[items.length - 1];
        if (last && y >= layoutRect(last, area, list).bottom) moveGap(items, null, area);
        else if (target && target !== drag.item) moveGap(items, before ? target : target.nextElementSibling, area);
    }

    function scrollStep() {
        const area = bounds(drag);
        if (!inside(area, drag.x, drag.y)) return 0;
        const edge = Math.min(SCROLL_EDGE, (area.bottom - area.top) / 2);
        const toTop = drag.y - area.top, toBottom = area.bottom - drag.y;
        if (toTop < edge) return -Math.ceil(MAX_SCROLL_STEP * (1 - toTop / edge));
        if (toBottom < edge) return Math.ceil(MAX_SCROLL_STEP * (1 - toBottom / edge));
        return 0;
    }

    function scroll() {
        frame = null;
        if (!drag?.active) return;
        const scroller = drag.scroller || drag.list;
        const previous = scroller.scrollTop;
        scroller.scrollTop += scrollStep();
        if (previous === scroller.scrollTop) return;
        positionGap();
        frame = view.requestAnimationFrame(scroll);
    }

    on("pointerdown", event => {
        suppressClick = false;
        if (drag || !event.isPrimary || event.button !== 0 || event.pointerType === "touch" || !canReorder()) return;
        if (event.target.closest("[data-personal-favourite-remove]")) return;
        for (const spec of lists) {
            const item = event.target.closest(spec.selector);
            if (item?.parentElement !== spec.list) continue;
            if (spec.canLift && !spec.canLift(item)) return;
            drag = {...spec, item, pointerId: event.pointerId, x: event.clientX, y: event.clientY, active: false};
            break;
        }
    });
    on("pointermove", event => {
        if (drag?.pointerId !== event.pointerId) return;
        if (!(event.buttons & 1)) {
            cancel();
            return;
        }
        if (!drag.active) {
            if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_DISTANCE) return;
            if (event.isTrusted) root.setPointerCapture(event.pointerId);
            drag.active = true;
            lift();
            suppressClick = true;
        }
        event.preventDefault();
        drag.x = event.clientX; drag.y = event.clientY;
        positionGap();
        if (frame === null && scrollStep()) frame = view.requestAnimationFrame(scroll);
    });
    on("pointerup", event => {
        if (drag?.pointerId !== event.pointerId) return;
        if (event.button !== 0) {
            cancel();
            return;
        }
        if (drag.active && (drag.x !== event.clientX || drag.y !== event.clientY)) {
            drag.x = event.clientX; drag.y = event.clientY;
            positionGap();
        }
        const {active, item, grid, slots, list, originalNext, preview} = drag;
        const next = item.nextElementSibling;
        const target = next || item.previousElementSibling;
        const position = next ? "before" : "after";
        const drop = active && inside(bounds(drag), drag.x, drag.y) && next !== originalNext && target && canReorder();
        const destinationIndex = [...list.children].indexOf(item);
        const from = drop && preview.getBoundingClientRect();
        cancel();
        if (!drop) return;
        const destination = onDrop({item, target, position, grid, slots, destinationIndex});
        if (destination && !reducedMotion.matches) slide(destination, from, destination.getBoundingClientRect());
    });
    for (const type of ["pointercancel", "lostpointercapture"]) {
        on(type, event => { if (drag?.pointerId === event.pointerId) cancel(); });
    }
    on("pointerleave", () => { if (drag && !drag.active) cancel(); });
    on("contextmenu", event => {
        if (!drag?.active && !suppressClick) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);
    on("click", event => {
        if (!suppressClick || !event.detail) return;
        suppressClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);
    return {cancel, dispose() { cancel(); listeners.abort(); }};
}

module.exports = {bindFavoritesDrag};
