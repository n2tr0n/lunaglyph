'use strict';
const assert = require('node:assert/strict');
const {ipcRenderer} = require('electron');
const {createGlyphBorderPicker} = require('../../app/big5/glyph-border-picker');
const request = value => ipcRenderer.invoke('glyph-border-picker-test-input', value);
const tick = () => new Promise(resolve => setTimeout(resolve, 25));
const painted = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return {promise, resolve, reject}; };
const snap = (revision = 0, color = '#b0e8ff', visible = true) => ({revision, settings: {version: 1, visible, color}});

async function run({interactive = false} = {}) {
    const root = document.querySelector('#picker');
    let picker, writes, applied, canceled, payloads;
    const $ = selector => root.querySelector(selector);
    const button = text => [...root.querySelectorAll('button')].find(node => node.textContent === text);
    const hex = () => $('input[type=text]');
    const ranges = () => [...root.querySelectorAll('input[type=range]')];
    function mount(options = {}) {
        picker?.dispose(); writes = applied = canceled = 0; payloads = [];
        picker = createGlyphBorderPicker({root, snapshot: snap(), apply: async (settings, revision) => {
            writes++; payloads.push({settings, revision}); return {ok: true, snapshot: {revision: revision + 1, settings}};
        }, onApplied: () => applied++, onCancel: () => canceled++, ...options});
        return picker;
    }
    function text(value) { hex().value = value; hex().dispatchEvent(new Event('input', {bubbles: true})); }
    function range(index, value) { const node = ranges()[index]; node.value = value; node.dispatchEvent(new Event('input', {bubbles: true})); }
    async function key(key, code = key, modifiers = 0) {
        const windowsVirtualKeyCode = {Tab: 9, Escape: 27, Home: 36, End: 35, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40}[key];
        await request({kind: 'key', params: {type: 'keyDown', key, code, windowsVirtualKeyCode, modifiers}});
        await request({kind: 'key', params: {type: 'keyUp', key, code, windowsVirtualKeyCode, modifiers}}); await tick();
    }
    const mouse = async (type, x, y, buttonName = 'left', buttons = type === 'mouseReleased' ? 0 : 1) => {
        await request({kind: 'mouse', params: {type, x, y, button: buttonName, buttons, clickCount: type === 'mouseMoved' ? 0 : 1}}); await tick();
    };
    const field = () => $('[role=img]');
    const point = (x, y) => { const r = field().getBoundingClientRect(); return {x: r.left + r.width * x, y: r.top + r.height * y}; };
    async function clickField(x, y) { const p = point(x, y); await mouse('mousePressed', p.x, p.y); await mouse('mouseReleased', p.x, p.y); }
    const results = [];
    let nativeEvidence;
    let assertions = 0;
    const check = (actual, expected, message) => { assert.deepEqual(actual, expected, message); assertions++; };
    const ok = (value, message) => { assert.ok(value, message); assertions++; };
    async function group(name, test) {
        const before = assertions;
        try { await test(); results.push({name, pass: true, assertions: assertions - before}); }
        catch (error) { results.push({name, pass: false, assertions: assertions - before, error: error.stack}); }
        finally { picker?.dispose(); await mouse('mouseReleased', 1, 1); }
        console.log(JSON.stringify(results[results.length - 1]));
    }
    async function nativePreview() {
        const {loadResourceBundle} = require('../../app/big5/resource-bundle');
        let bundle;
        try { bundle = await loadResourceBundle(process.env.MOEB5_LOCAL_CONFIG || require('node:path').resolve('.local-corpus/moebius-experiment/profile-v1/config.json')); }
        catch (error) {
            if (!interactive) throw error;
            console.error('Native resources could not load (no fallback font):', error.stack); mount(); return {unavailable: true};
        }
        await document.fonts.ready;
        const {renderer, rendering} = bundle;
        mount({renderSample: async ({settings}) => {
            try { return await renderer.renderGlyph({bytes: [0xa4, 0xa3], rendering, attrs: [{fg: 7, bg: 0}, {fg: 14, bg: 4}]}); }
            catch (error) { console.error('Pinned native sample failed:', error.stack); throw error; }
        }});
        for (let i = 0; i < 100 && !$('.gbp-native-sample canvas'); i++) await tick();
        const canvas = $('.gbp-native-sample canvas');
        ok(canvas, 'pinned native preview available');
        await document.fonts.ready; await painted();
        const screenshot = await request({kind: 'screenshot'});
        console.log(JSON.stringify({nativeSample: {rendering, bytes: 'a4a3', attrs: [{fg: 7, bg: 0}, {fg: 14, bg: 4}], size: [canvas.width, canvas.height], screenshot}}));
        return {canvas, rendering, screenshot};
    }
    if (interactive) {
        await nativePreview();
        return {interactive: true};
    }

    // Each group targets a reviewed production defect, with independent literal oracles.
    await group('initial visibility, exact copy and unchanged Apply', async () => {
        for (const visible of [false, true]) {
            mount({snapshot: snap(0, '#b0e8ff', visible)});
            check($('input[type=checkbox]'), null);
            check(ranges().map(input => input.value), ['197', '100', '85']);
            for (const copy of ['Choose border color', 'Reset to default', 'Apply', 'Cancel', 'Hex colour']) ok(root.textContent.includes(copy), copy);
            check(picker.snapshot().draft.dirty, false);
            button('Apply').click(); await picker.idle();
            check(payloads, [{settings: {version: 1, visible, color: '#b0e8ff'}, revision: 0}]); check(applied, 1); check(root.childElementCount, 0);
        }
    });
    await group('raw text, HSL-only dirty and explicit conflict/reload', async () => {
        for (const raw of ['#', '#xxyyzz', '', '#abc', 'red', '#1234567', '12345', '#123456 ']) {
            mount(); text(raw); picker.update(snap(1, '#123456'));
            check(hex().value, raw); check(picker.snapshot().draft.dirty, true); check(picker.snapshot().draft.conflict, true);
            check(button('Apply').disabled, true); check(button('Reload current settings').hidden, false);
        }
        mount(); text('#ff0000'); picker.update(snap(1, '#123456')); text('#123456'); picker.update(snap(2, '#abcdef'));
        check(hex().value, '#123456'); check(picker.snapshot().draft.baseRevision, 0); check(picker.snapshot().draft.conflict, true);
        picker.update(snap(1, '#000000')); check(picker.snapshot().revision, 2);
        button('Reload current settings').click(); check(hex().value, '#abcdef'); check(picker.snapshot().draft.baseRevision, 2); check(picker.snapshot().draft.dirty, false);
        picker.update(snap(2, '#000000')); picker.update(snap(0)); check(hex().value, '#abcdef');
        picker.update(snap(3, '#ffffff', false)); check(hex().value, '#ffffff'); check(picker.snapshot().draft.visible, false);
        for (const color of ['#000000', '#ffffff', '#808080']) {
            mount({snapshot: snap(0, color)}); range(0, '120'); picker.update(snap(1, '#112233'));
            check(hex().value, color); check(picker.snapshot().draft.dirty, true); check(ranges()[0].value, '120');
        }
    });
    await group('optional hash, typed black/grey memory and colour-only reset', async () => {
        mount();
        for (const raw of ['A0B1C2', '#A0B1C2']) { text(raw); check(button('Apply').disabled, false); check(picker.snapshot().draft.color, '#a0b1c2'); }
        text('#00ff00'); text('#000000'); range(2, '50'); check(hex().value, '#00ff00');
        text('#ffffff'); range(2, '50'); check(hex().value, '#00ff00');
        text('#808080'); range(1, '100'); range(2, '50'); check(hex().value, '#00ff00');
        for (const endpoint of ['0', '100']) { range(2, endpoint); range(2, '50'); check(hex().value, '#00ff00'); }
        mount({snapshot: snap(0, '#123456', false)}); button('Reset to default').click(); check(hex().value, '#b0e8ff'); check(picker.snapshot().draft.visible, false);
        text('FF0000'); button('Apply').click(); await picker.idle(); check(payloads[0].settings.color, '#ff0000'); check(payloads[0].settings.visible, false);
    });
    await group('trusted rectangular HSL field paint, marker and repeated red endpoint', async () => {
        mount({snapshot: snap(0, '#ff0000')});
        hex().focus();
        let trusted = 0; field().addEventListener('pointerdown', event => { if (event.isTrusted) trusted++; });
        for (const [dx, dy, rgb, color] of [[1/6, .4, [204, 204, 51], '#cccc33'], [1/3, .4, [51, 204, 51], '#33cc33'], [.5, .4, [51, 204, 204], '#33cccc'], [2/3, .4, [51, 51, 204], '#3333cc'], [5/6, .4, [204, 51, 204], '#cc33cc'], [.5, .8, [102, 153, 153], '#669999']]) {
            text('#ff0000'); await painted(); const p = point(dx, dy), pixel = await request({kind: 'pixel', ...p});
            ok(pixel.every((channel, i) => Math.abs(channel - rgb[i]) <= 6), `paint ${dx},${dy}: ${pixel} vs ${rgb}`);
            await clickField(dx, dy); check(hex().value, color);
            check(document.activeElement, hex(), 'pointer field does not steal keyboard focus');
        }
        await clickField(.48, .36); const before = picker.snapshot().draft.color;
        const marker = $('.gbp-field i').getBoundingClientRect(), selected = point(.48, .36);
        ok(Math.abs(marker.left + marker.width / 2 - selected.x) < .1 && Math.abs(marker.top + marker.height / 2 - selected.y) < .1, 'marker shares field rectangle');
        await mouse('mousePressed', marker.left + marker.width / 2, marker.top + marker.height / 2); await mouse('mouseReleased', marker.left + marker.width / 2, marker.top + marker.height / 2);
        check(picker.snapshot().draft.color, before);
        const dot = $('.gbp-field i').style.cssText;
        for (const value of ['0', '100', '50']) { range(2, value); check($('.gbp-field i').style.cssText, dot, 'brightness does not move field marker'); }
        const p = point(.5, .5), edge = point(1.4, -.4);
        await mouse('mousePressed', p.x, p.y); await mouse('mouseMoved', edge.x, edge.y); await mouse('mouseReleased', edge.x, edge.y);
        check(hex().value, '#ff0000'); check($('.gbp-field i').style.left, '100%'); check($('.gbp-field i').style.top, '0%');
        range(2, '0'); range(2, '50'); check($('.gbp-field i').style.left, '100%');
        await clickField(.9999, .36); ok(Math.abs(parseFloat($('.gbp-field i').style.left) - 99.99) < .001, 'fractional endpoint survives RGB quantization');
        ok(trusted >= 8, 'trusted CDP pointer events reached actual field');
    });
    await group('trusted capture/outside, button policy, cancel/loss and disposal', async () => {
        mount({snapshot: snap(0, '#ff0000')});
        const w = field(), p = point(.5, 0); let id;
        w.addEventListener('pointerdown', event => { id = event.pointerId; });
        await mouse('mousePressed', p.x, p.y); check(w.hasPointerCapture(id), true);
        const outside = point(1.4, -.4); await mouse('mouseMoved', outside.x, outside.y); check(hex().value, '#ff0000');
        await mouse('mouseReleased', outside.x, outside.y); check(w.hasPointerCapture(id), false);
        const saved = hex().value; await mouse('mouseMoved', p.x, p.y, 'none', 0); check(hex().value, saved);
        const q = point(0, .5); await mouse('mousePressed', q.x, q.y, 'right', 2); await mouse('mouseReleased', q.x, q.y, 'right'); check(hex().value, saved);
        w.dispatchEvent(new PointerEvent('pointerdown', {pointerId: 500, isPrimary: false, button: 0, clientX: q.x, clientY: q.y})); check(hex().value, saved);
        for (const kind of ['pointercancel', 'lostpointercapture']) {
            await mouse('mousePressed', p.x, p.y);
            if (kind === 'lostpointercapture') w.releasePointerCapture(id);
            else w.dispatchEvent(new PointerEvent(kind, {pointerId: id}));
            await tick(); const value = hex().value; await mouse('mouseMoved', q.x, q.y); check(hex().value, value, kind); await mouse('mouseReleased', q.x, q.y);
        }
        await mouse('mousePressed', p.x, p.y); picker.dispose(); check(w.hasPointerCapture(id), false);
        await mouse('mouseMoved', q.x, q.y); await mouse('mouseReleased', q.x, q.y); check(root.childElementCount, 0); check(writes, 0);
    });
    await group('trusted keyboard ranges, focus traversal and accessibility tree', async () => {
        mount({snapshot: snap(0, '#ff0000')});
        ranges()[0].focus(); check(document.activeElement, ranges()[0], 'first control is Hue, not a visibility toggle');
        const [h, s, v] = ranges();
        let trusted = 0; root.addEventListener('keydown', event => { if (event.isTrusted) trusted++; }, {once: true});
        await key('End'); check(h.value, '359'); await key('Home'); check(hex().value, '#ff0000'); await key('ArrowRight'); check(h.value, '1'); check(hex().value, '#ff0400'); check(document.activeElement, h);
        await key('Tab'); check(document.activeElement, s); await key('Home'); check(hex().value, '#808080'); await key('End'); check(hex().value, '#ff0400');
        await key('ArrowLeft'); check(s.value, '99'); check(hex().value, '#fe0501'); await key('End');
        await key('Tab'); check(document.activeElement, v); await key('Home'); check(hex().value, '#000000'); await key('End'); check(hex().value, '#ffffff');
        await key('ArrowLeft'); check(v.value, '99'); check(hex().value, '#fffafa'); await key('Home');
        for (let i = 0; i < 50; i++) await key('ArrowRight');
        check(v.value, '50'); check(hex().value, '#ff0400');
        await key('Tab'); check(document.activeElement, hex()); ok(trusted > 0);
        const tree = (await request({kind: 'ax'})).nodes.filter(node => !node.ignored);
        const sliders = tree.filter(node => node.role?.value === 'slider'); check(sliders.length, 3);
        for (const [name, value] of [['Hue', 1], ['Saturation', 100], ['Brightness', 50]]) {
            const slider = sliders.find(node => node.name?.value === name); ok(slider, name); check(slider.value.value, value);
        }
        ok(tree.some(node => node.role?.value === 'textbox' && node.name?.value === 'Hex colour'));
        check(root.querySelectorAll('[role=slider]').length, 0);
    });
    await group('visible native brightness track paints black through selected midpoint to white', async () => {
        mount({snapshot: snap(0, '#00ff00')});
        const slider = ranges()[2];
        // Move thumb away from each sampled coordinate; inspect actual composited track,
        // not a CSS declaration or a decorative strip behind an opaque native track.
        for (const [value, fraction, rgb] of [['100', 0, [0, 0, 0]], ['0', .5, [0, 255, 0]], ['0', 1, [255, 255, 255]]]) {
            range(2, value); await painted();
            const rect = slider.getBoundingClientRect();
            const pixel = await request({kind: 'pixel', x: rect.left + 8 + (rect.width - 16) * fraction, y: rect.top + rect.height / 2});
            ok(pixel.every((channel, i) => Math.abs(channel - rgb[i]) <= 7), `track ${fraction}: ${pixel} vs ${rgb}`);
        }
        for (const endpoint of ['#000000', '#ffffff']) {
            text('#336699'); text(endpoint); range(2, '50'); check(hex().value, '#4080bf');
            range(2, '100'); range(0, '120'); range(1, '100'); range(2, '50'); check(hex().value, '#00ff00');
        }
        const rect = slider.getBoundingClientRect();
        for (const [fraction, value, color] of [[0, '0', '#000000'], [.5, '50', '#00ff00'], [1, '100', '#ffffff']]) {
            const x = rect.left + 8 + (rect.width - 16) * fraction, y = rect.top + rect.height / 2;
            await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y);
            check(slider.value, value); check(hex().value, color);
        }
    });
    await group('trusted touch cancellation and secondary contact isolation', async () => {
        mount({snapshot: snap(0, '#ff0000')});
        const wheel = field(), a = point(.5, .5), b = point(0, .5);
        let primary, secondaryTrusted = false, cancelTrusted = false;
        wheel.addEventListener('pointerdown', event => {
            if (event.isPrimary) primary = event.pointerId;
            else secondaryTrusted = event.isTrusted;
        });
        wheel.addEventListener('pointercancel', event => { if (event.pointerId === primary) cancelTrusted = event.isTrusted; });
        const touch = async (type, touchPoints) => { await request({kind: 'touch', params: {type, touchPoints}}); await tick(); };
        await touch('touchStart', [{...a, id: 0}]); check(wheel.hasPointerCapture(primary), true); check(hex().value, '#40bfbf');
        await touch('touchStart', [{...a, id: 0}, {...b, id: 1}]); check(hex().value, '#40bfbf'); check(secondaryTrusted, true);
        await touch('touchCancel', []); check(cancelTrusted, true); check(wheel.hasPointerCapture(primary), false);
        wheel.dispatchEvent(new PointerEvent('pointermove', {pointerId: primary, clientX: b.x, clientY: b.y})); check(hex().value, '#40bfbf');
    });
    await group('trusted Escape from every focusable control, cancel no writes', async () => {
        mount(); text('#ff0000');
        for (const control of root.querySelectorAll('input,button:not([hidden])')) {
            control.focus(); const before = canceled; await key('Escape'); check(canceled, before + 1);
        }
        check(writes, 0); button('Cancel').click(); check(writes, 0); ok(canceled > 0);
    });
    await group('pending freezes all input/active drag and accessible failure/retry', async () => {
        const gate = deferred();
        mount({apply: (settings, revision) => {
            writes++; payloads.push({settings, revision});
            return writes === 1 ? gate.promise : Promise.resolve({ok: true, snapshot: {revision: 1, settings}});
        }});
        text('#ff0000'); const p = point(.5, 0), q = point(0, .5), w = field(); let id;
        w.addEventListener('pointerdown', event => { id = event.pointerId; });
        await mouse('mousePressed', p.x, p.y); const submitted = picker.snapshot().draft.color;
        button('Apply').click(); await tick(); check(picker.isPending(), true); check(w.hasPointerCapture(id), false);
        for (const control of root.querySelectorAll('input,button')) check(control.disabled, true, control.outerHTML);
        await mouse('mouseMoved', q.x, q.y); await mouse('mouseReleased', q.x, q.y); check(picker.snapshot().draft.color, submitted);
        button('Apply').click(); picker.cancel(); root.focus(); await key('Escape'); check(writes, 1); check(canceled, 0);
        gate.resolve({ok: false, error: {code: 'WRITE_FAILED'}}); await picker.idle();
        check(hex().value, submitted); check(picker.isPending(), false); ok(!$('.gbp-conflict').hidden); ok(/could not|failed|unable/i.test($('.gbp-conflict').textContent)); check($('.gbp-conflict').getAttribute('role'), 'status');
        button('Apply').click(); await picker.idle(); check(writes, 2); check(applied, 1); check(payloads[0], payloads[1]);
        for (const apply of [() => { throw Error('sync'); }, () => Promise.reject(Error('reject'))]) {
            mount({apply}); text('#123456'); button('Apply').click(); await picker.idle(); check(hex().value, '#123456'); ok(!$('.gbp-conflict').hidden); check(picker.isPending(), false);
        }
    });
    await group('stale response recovery, explicit reload/retry and publication ordering', async () => {
        for (const publish of [false, true]) {
            mount({apply: async (settings, revision) => {
                payloads.push({settings, revision});
                if (revision === 0) { if (publish) picker.update(snap(1, '#112233')); return {ok: false, snapshot: snap(1, '#112233'), error: {code: 'STALE_REVISION'}}; }
                return {ok: true, snapshot: {revision: 2, settings}};
            }});
            text('#ff0000'); button('Apply').click(); await picker.idle();
            check(button('Reload current settings').hidden, false); check(hex().value, '#ff0000'); check(picker.snapshot().draft.baseRevision, 0);
            button('Reload current settings').click(); check(hex().value, '#112233'); button('Apply').click(); await picker.idle(); check(payloads.map(p => p.revision), [0, 1]); check(applied, 1);
        }
        mount({apply: async settings => { const committed = {revision: 1, settings}; picker.update(committed); return {ok: true, snapshot: committed}; }});
        text('#ff0000'); button('Apply').click(); await picker.idle(); check(applied, 1); check(root.childElementCount, 0); check(picker.snapshot().draft.dirty, false);
        for (const outcome of ['success', 'failure', 'reject']) {
            const gate = deferred(); mount({apply: () => gate.promise}); text('#123456'); button('Apply').click(); await tick(); picker.dispose();
            if (outcome === 'reject') gate.reject(Error('late rejection'));
            else gate.resolve(outcome === 'success' ? {ok: true, snapshot: snap(1, '#123456')} : {ok: false, snapshot: snap(2)});
            await picker.idle(); check(applied, 0); check(root.childElementCount, 0);
        }
        picker.update(snap(3)); picker.setSampleRenderer(async () => document.createElement('canvas')); picker.cancel(); check(root.childElementCount, 0); check(canceled, 0);
    });
    await group('actual canvas draft guides, rejection, generation/replacement/disposal', async () => {
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 20;
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#ff0000'; ctx.fillRect(0, 0, 10, 20); ctx.fillStyle = '#00ff00'; ctx.fillRect(10, 0, 10, 20);
        const pixels = Array.from(ctx.getImageData(0, 0, 20, 20).data); const requests = [];
        mount({renderSample: async request => { requests.push(request); return {canvas}; }}); await tick();
        check($('.gbp-native-sample canvas'), canvas); check(requests[0], {settings: {version: 1, visible: true, color: '#b0e8ff'}});
        check(getComputedStyle(canvas).outlineColor, 'rgb(176, 232, 255)'); check(getComputedStyle(canvas).outlineWidth, '1px');
        const guidePixel = async () => { await painted(); const rect = canvas.getBoundingClientRect(); return request({kind: 'pixel', x: rect.left - 1, y: rect.top + 10}); };
        check(await guidePixel(), [176, 232, 255], 'visible guide painted outside native canvas');
        picker.update(snap(1, '#b0e8ff', false)); await tick(); check(requests.at(-1).settings.visible, false); check(getComputedStyle(canvas).outlineStyle, 'none');
        check(await guidePixel(), [32, 33, 36], 'hidden guide reveals surrounding background');
        picker.update(snap(2, '#b0e8ff', true)); text('#123456'); await tick(); check(getComputedStyle(canvas).outlineColor, 'rgb(18, 52, 86)'); check(Array.from(ctx.getImageData(0, 0, 20, 20).data), pixels);
        check(await guidePixel(), [18, 52, 86], 'guide colour uses retained draft');
        picker.setSampleRenderer(() => Promise.reject(Error('render failed'))); await tick(); check($('.gbp-native-sample').textContent, 'Glyph preview unavailable');
        const a = deferred(), b = deferred(); picker.setSampleRenderer(() => a.promise); await tick(); picker.setSampleRenderer(() => b.promise); await tick();
        const newer = document.createElement('canvas'); b.resolve(newer); await tick(); a.resolve(canvas); await tick(); check($('.gbp-native-sample canvas'), newer);
        const requestsByColor = new Map();
        picker.setSampleRenderer(({settings}) => { const gate = deferred(); requestsByColor.set(settings.color, gate); return gate.promise; }); await tick();
        text('#ff0000'); await tick(); text('#00ff00'); await tick();
        const green = document.createElement('canvas'); requestsByColor.get('#00ff00').resolve({canvas: green}); await tick();
        requestsByColor.get('#ff0000').resolve({canvas}); await tick(); check($('.gbp-native-sample canvas'), green, 'older same-renderer colour result rejected');
        const c = deferred(); picker.setSampleRenderer(() => c.promise); await tick(); picker.dispose(); c.resolve(canvas); await tick(); check(root.childElementCount, 0);
    });
    await group('typed black retains saturation independently of optional hash', async () => {
        mount(); text('#00ff00'); text('#000000'); range(2, '50'); check(hex().value, '#00ff00');
    });
    await group('HSL-only endpoint and grey changes survive incoming authority', async () => {
        for (const color of ['#000000', '#ffffff', '#808080']) {
            mount({snapshot: snap(0, color)}); range(0, '120'); picker.update(snap(1, '#112233'));
            check(hex().value, color); check(ranges()[0].value, '120'); check(picker.snapshot().draft.conflict, true);
        }
        for (const color of ['#000000', '#ffffff']) {
            mount({snapshot: snap(0, color)}); range(1, '75'); picker.update(snap(1, '#112233'));
            check(hex().value, color); check(ranges()[1].value, '75'); check(picker.snapshot().draft.conflict, true);
            button('Reload current settings').click(); check(picker.snapshot().draft.dirty, false); check(hex().value, '#112233');
        }
    });
    await group('conflict cannot be implicitly cleared by matching latest RGB', async () => {
        mount(); text('#ff0000'); picker.update(snap(1, '#123456')); text('#123456'); picker.update(snap(2, '#abcdef'));
        check(hex().value, '#123456'); check(picker.snapshot().draft.conflict, true); check(picker.snapshot().draft.baseRevision, 0);
    });
    await group('write failures are accessible and preserve raw submitted text', async () => {
        for (const apply of [async () => ({ok: false}), () => { throw Error('sync'); }, () => Promise.reject(Error('reject'))]) {
            mount({apply}); text('#FF0000'); button('Apply').click(); await picker.idle(); check(hex().value, '#FF0000');
            ok(!$('.gbp-conflict').hidden); ok(/could not|failed|unable/i.test($('.gbp-conflict').textContent));
        }
    });
    await group('pinned native sample screenshot with settled fonts', async () => {
        const {canvas, rendering, screenshot} = await nativePreview();
        nativeEvidence = {rendering, screenshot, bytes: 'a4a3', attrs: [{fg: 7, bg: 0}, {fg: 14, bg: 4}]};
        check([canvas.width, canvas.height], [20, 20]);
        const pixels = Array.from(canvas.getContext('2d').getImageData(0, 0, 20, 20).data); ok(new Set(pixels).size > 3, 'actual split glyph painted');
    });
    return {groups: results, passed: results.filter(r => r.pass).length, failed: results.filter(r => !r.pass).length, assertions, nativeEvidence};
}
module.exports = {run};
