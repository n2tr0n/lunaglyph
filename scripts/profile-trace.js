const fs = require('node:fs');
const path = require('node:path');

// Diagnostic-only main-process recorder. No renderer IPC, permissions changes,
// screenshots or automatic startup recording. Electron 28 writes trace JSON.
function createTraceRecorder({directory, contentTracing, report = console.log, schedule = setTimeout, cancel = clearTimeout}) {
    let phase = 'idle', owner, destination, timer, transition = Promise.resolve();
    const publish = message => { try { report(message); } catch { /* Diagnostics must not break artwork. */ } };
    const failed = error => {
        phase = 'failed';
        publish(`PROFILE TRACE ERROR: ${error.message}. Restart the diagnostic launcher before trying again.`);
    };
    function start(source) {
        phase = 'starting'; owner = source;
        transition = (async () => {
            try {
                const captureDirectory = fs.mkdtempSync(path.join(directory, 'trace-'));
                destination = path.join(captureDirectory, 'trace.json');
                await contentTracing.startRecording({
                    recording_mode:'record-until-full', trace_buffer_size_in_kb:32768,
                    included_categories:[
                        'devtools.timeline', 'disabled-by-default-devtools.timeline',
                        'disabled-by-default-devtools.timeline.frame', 'disabled-by-default-devtools.timeline.stack',
                        'v8.execute', 'blink.console', 'blink.user_timing', 'latencyInfo',
                        'disabled-by-default-v8.cpu_profiler', 'disabled-by-default-v8.cpu_profiler.hires'
                    ], excluded_categories:['*']
                });
                phase = 'recording';
                timer = schedule(() => stop(), 30000);
                publish('PROFILE TRACE STARTED: Ctrl+Shift+F9 stops and saves; automatic stop after 30 seconds.');
            } catch (error) { failed(error); }
        })();
        return transition;
    }
    function stop(source) {
        if (source && source !== owner) return Promise.resolve();
        if (phase === 'starting') return transition.then(() => stop(source));
        if (phase !== 'recording') return transition;
        phase = 'stopping'; cancel(timer); timer = undefined;
        transition = (async () => {
            try {
                const file = await contentTracing.stopRecording(destination);
                if (!fs.statSync(file).size) throw Error('The trace file is empty');
                phase = 'idle'; owner = undefined;
                publish(`PROFILE TRACE SAVED ${file}`);
            } catch (error) { failed(error); }
        })();
        return transition;
    }
    return Object.freeze({
        toggle(source) {
            if (phase === 'idle') return start(source);
            if (phase === 'recording') return stop();
            return transition;
        },
        stop
    });
}

module.exports = {createTraceRecorder};
