"use strict";
function createBlinkClock({now, schedule, cancel, onPhase, onError}) {
    let epoch, started = null, timer = null, generation = 0, visible, disposed = false, failed = false;
    function stop() {
        generation++;
        const owned = timer; timer = null;
        if (owned !== null) cancel(owned);
    }
    function paint(value) {
        if (visible === value) return;
        onPhase(value); visible = value;
    }
    function failure(error) {
        failed = true; started = null;
        try { stop(); } catch {}
        try { onPhase(true); visible = true; } catch {}
        try { onError(error); } catch {}
    }
    function arm() {
        const elapsed = Math.max(0, now() - started), token = generation;
        paint(Math.floor(elapsed / 500) % 2 === 0);
        timer = schedule(() => {
            if (disposed || failed || token !== generation || started === null) return;
            timer = null;
            try { arm(); } catch (error) { failure(error); }
        }, 500 - elapsed % 500);
    }
    return Object.freeze({update(next) {
        if (disposed) return;
        try {
            if (epoch !== next.epoch) { stop(); epoch = next.epoch; started = null; failed = false; }
            if (!next.active || !next.hasBlink || failed) { stop(); started = null; paint(true); return; }
            if (started !== null) return;
            started = now(); arm();
        } catch (error) { failure(error); }
    }, dispose() {
        if (disposed) return;
        disposed = true; started = null;
        try { stop(); } catch (error) { try { onError(error); } catch {} }
    }});
}
module.exports = {createBlinkClock};
