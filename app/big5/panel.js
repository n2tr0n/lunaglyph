const {unitAt} = require("./model");
const {createCharacterCatalog, CHARACTER_BANK_GROUPS} = require("./character-banks");
const {createCharacterBankView} = require("./character-bank-view");
const {captureDrawingAttrs, uniformDrawingAttrs} = require("./drawing-attributes");
const {createPersonalBankManager} = require("./personal-bank-manager");
const {createTypingPalette} = require("./typing-palette");
function createPanel({profile, rendering, renderer, command, personalClient, strokeBusy = () => false, finishFreehand = () => Promise.resolve(), activateBank = () => {}, onNavigation = () => {}, focusArtwork = () => {}, onChooserState = () => {}}) {
    const root = document.createElement("div"); root.id = "big5-panel";
    const picker = document.createElement("div"); picker.id = "big5-picker"; root.appendChild(picker);
    let choice = profile.picker()[0], status, banks, bankCatalog, pendingPalette = 0, paletteGeneration = 0;
    const make = (tag, id, text, parent = root) => { const e = document.createElement(tag); e.id = id; if (text) e.textContent = text; parent.appendChild(e); return e; };
    for (const entry of profile.picker()) {
        const b = make("button", `big5-glyph-${Buffer.from(entry.bytes).toString("hex")}`, entry.unicode, picker);
        b.title = `${entry.unicode} · ${Buffer.from(entry.bytes).toString("hex").toUpperCase()}`;
        b.onclick = () => { choice = entry; for (const c of picker.children) c.classList.toggle("chosen", c === b); };
    }
    if (picker.firstChild) picker.firstChild.classList.add("chosen");
    const controls = make("div", "big5-colors");
    const splitLabel = make("label", "big5-split-label", "Split colours / 雙色字 ", controls);
    const split = make("input", "big5-split", null, splitLabel); split.type = "checkbox";
    const left = make("span", "big5-left", null, controls), right = make("span", "big5-right", null, controls);
    function swatch(id, count, initial, parent, label) {
        const l = make("label", `${id}-label`, label, parent), select = make("select", id, null, l);
        for (let i = 0; i < count; i++) { const opt = document.createElement("option"); opt.value = i; opt.textContent = `${i} · #${rendering.palette[i]}`; opt.style.backgroundColor = `#${rendering.palette[i]}`; opt.style.color = i < 7 ? "white" : "black"; select.appendChild(opt); }
        select.value = initial; return select;
    }
    const lf = swatch("big5-left-fg", 16, 7, left, "Fg "), lb = swatch("big5-left-bg", 8, 0, left, "Bg ");
    const rf = swatch("big5-right-fg", 16, 7, right, "Right fg "), rb = swatch("big5-right-bg", 8, 0, right, "Right bg ");
    right.hidden = true; split.onchange = () => { right.hidden = !split.checked; };
    const attrs = () => [{fg: Number(lf.value), bg: Number(lb.value)}, {fg: Number(split.checked ? rf.value : lf.value), bg: Number(split.checked ? rb.value : lb.value)}];
    const selected = () => ({x: status.selection.x, y: status.selection.y});
    const stamp = make("button", "big5-stamp", "Stamp into spaces"), replace = make("button", "big5-replace", "Replace unit"), apply = make("button", "big5-apply", "Apply colours");
    stamp.onclick = () => command({type: "place", ...selected(), bytes: choice.bytes, attrs: attrs().slice(0, choice.width)});
    replace.onclick = () => command({type: "replace", ...selected(), bytes: choice.bytes});
    apply.onclick = () => command(split.checked ? {type: "colors", ...selected(), target: "split", attrs: attrs()} : {type: "colors", ...selected(), target: "whole", ...attrs()[0]});
    const typing = make("div", "big5-typing-controls");
    const paletteRoot = make("div", "big5-typing-palette", null, document.getElementById("sidebar"));
    const typingPalette = createTypingPalette({root: paletteRoot, palette: rendering.palette,
        isAllowed: () => !disposed && !!status && !status.closed && !status.blockedReasons.length && !modalOpen(),
        onChange: colors => queueTypingColors(colors),
        onFeedback: message => showError(message)});
    const typingColors = () => typingPalette.getColors();
    const modeLabel = make("label", "big5-edit-mode-label", "Mode ", typing);
    const mode = make("select", "big5-edit-mode", null, modeLabel);
    const toolLabel = make("label", "big5-tool-label", "Artwork tool ", typing);
    const tool = make("select", "big5-tool-mode", null, toolLabel);
    for (const [value, label] of [["select", "Select / Text"], ["stamp", "Stamp (click once)"], ["freehand", "Freehand (overwrite)"], ["colorize", "Colorize"], ["fill", "Fill — colour bucket"], ["eyedropper", "Eyedropper (sample once)"], ["line-character", "Line — Character"], ["line-colorize", "Line — Colorize"], ["rectangle-character", "Rectangle — Character"], ["rectangle-colorize", "Rectangle — Colorize"], ["ellipse-character", "Ellipse — Character"], ["ellipse-colorize", "Ellipse — Colorize"]]) {
        const option = document.createElement("option"); option.value = value; option.textContent = label; tool.appendChild(option);
    }
    const channels = make("div", "big5-colorize-channels", null, typing); channels.hidden = true;
    const fgLabel = make("label", "big5-colorize-fg-label", "Paint FG ", channels), bgLabel = make("label", "big5-colorize-bg-label", "Paint BG ", channels);
    const paintFg = make("input", "big5-colorize-fg", null, fgLabel), paintBg = make("input", "big5-colorize-bg", null, bgLabel);
    paintFg.type = paintBg.type = "checkbox"; paintFg.checked = true; paintBg.checked = false;
    const fillLabel = make("label", "big5-rectangle-fill-label", "Rectangle style ", typing);
    const fill = make("select", "big5-rectangle-fill", null, fillLabel);
    for (const [value, label] of [["outline", "Outline"], ["filled", "Filled"]]) {
        const option = document.createElement("option"); option.value = value; option.textContent = label; fill.appendChild(option);
    }
    fillLabel.hidden = true;
    const ellipseFillLabel = make("label", "big5-ellipse-fill-label", "Ellipse style ", typing);
    const ellipseFill = make("select", "big5-ellipse-fill", null, ellipseFillLabel);
    for (const [value, label] of [["outline", "Outline"], ["filled", "Filled"]]) {
        const option = document.createElement("option"); option.value = value; option.textContent = label; ellipseFill.appendChild(option);
    }
    ellipseFillLabel.hidden = true;
    function updateToolControls() {
        channels.hidden = !["colorize", "line-colorize", "rectangle-colorize", "ellipse-colorize"].includes(tool.value);
        fillLabel.hidden = !["rectangle-character", "rectangle-colorize"].includes(tool.value);
        ellipseFillLabel.hidden = !["ellipse-character", "ellipse-colorize"].includes(tool.value);
        updateDrawingControls();
        if (stampChoice && brushColors !== brushKey(stampChoice)) paintBrush(stampChoice);
        if (status) updateGuidance();
    }
    function finishControlChange() { const epoch = status?.documentEpoch; finishFreehand().then(() => { if (!disposed && epoch === status?.documentEpoch) focusArtwork(); }); }
    let previousTool = "select", lastTool = "select", sampleGeneration = 0;
    tool.onchange = () => {
        sampleGeneration++;
        if (tool.value === "eyedropper" && lastTool !== "eyedropper") previousTool = lastTool;
        lastTool = tool.value; updateToolControls(); finishControlChange();
    };
    function cancelEyedropper() {
        if (tool.value !== "eyedropper") return false;
        sampleGeneration++; tool.value = lastTool = previousTool;
        updateToolControls(); return true;
    }
    paintFg.onchange = paintBg.onchange = fill.onchange = ellipseFill.onchange = finishControlChange;
    const drawing = make("div", "big5-drawing-controls", null, typing); drawing.hidden = true;
    const drawingLabel = make("label", "big5-drawing-split-label", "Split drawing ", drawing);
    const drawingSplit = make("input", "big5-drawing-split", null, drawingLabel); drawingSplit.type = "checkbox";
    const drawingPairs = make("div", "big5-drawing-pairs", null, drawing); drawingPairs.hidden = true;
    const dlf = swatch("big5-drawing-left-fg", 16, 7, drawingPairs, "Left FG "), dlb = swatch("big5-drawing-left-bg", 8, 0, drawingPairs, "Left BG ");
    const drf = swatch("big5-drawing-right-fg", 16, 7, drawingPairs, "Right FG "), drb = swatch("big5-drawing-right-bg", 8, 0, drawingPairs, "Right BG ");
    const rightUnused = make("span", "big5-drawing-right-unused", "Right unused for a one-cell character", drawingPairs); rightUnused.hidden = true;
    const brush = make("div", "big5-stamp-character", null, typing); brush.setAttribute("role", "status");
    let stampChoice = null, brushGeneration = 0, disposed = false, brushColors = null, manager;
    const modalOpen = () => !!manager?.isOpen() || !!banks?.snapshot().chooserOpen;
    function updatePaletteState() { typingPalette.update({disabled: !status || !!status.closed || !!status.blockedReasons.length || modalOpen()}); }
    updatePaletteState();
    const favourite = personalClient ? make("button", "big5-personal-favourite", "Add brush to favourites", typing) : null;
    function updateFavourite() {
        if (!favourite) return;
        const state = personalClient.snapshot(), key = stampChoice && Buffer.from(stampChoice.bytes).toString("hex");
        favourite.textContent = state.effective.favourites.includes(key) ? "Remove brush from favourites" : "Add brush to favourites";
        favourite.disabled = !key || state.phase !== "ready" || modalOpen() || !!status?.closed || !!status?.blockedReasons.length;
    }
    const drawingTool = () => ["stamp", "freehand"].includes(tool.value);
    function drawingAttrs(entry) {
        return drawingSplit.checked ? captureDrawingAttrs([{fg: Number(dlf.value), bg: Number(dlb.value)}, {fg: Number(drf.value), bg: Number(drb.value)}].slice(0, entry.width), entry.width) :
            uniformDrawingAttrs(typingColors().fg, typingColors().bg, entry.width);
    }
    const previewAttrs = entry => drawingTool() ? drawingAttrs(entry) : uniformDrawingAttrs(typingColors().fg, typingColors().bg, entry.width);
    const brushKey = entry => `${tool.value}:${JSON.stringify(previewAttrs(entry))}`;
    function updateDrawingControls() {
        drawing.hidden = !drawingTool(); drawingPairs.hidden = !drawingSplit.checked;
        const unused = stampChoice?.width === 1;
        rightUnused.hidden = !drawingSplit.checked || !unused;
        drf.disabled = drb.disabled = !!unused || !!status?.blockedReasons.length || !!status?.closed || (status && status.selectionMode !== "unit");
    }
    drawingSplit.onchange = dlf.onchange = dlb.onchange = drf.onchange = drb.onchange = () => { finishControlChange(); updateToolControls(); };
    const defaultStamp = () => profile.lookup([35]);
    function paintBrush(entry, available = entry && renderer?.glyphStatus(entry.bytes).available) {
        stampChoice = entry; const generation = ++brushGeneration;
        updateFavourite();
        brush.replaceChildren();
        make("span", "big5-stamp-character-label", available ? `Stamp character: ${entry.unicode === " " ? "Space" : entry.unicode} · ${Buffer.from(entry.bytes).toString("hex").toUpperCase()} · ${entry.width} cell${entry.width === 1 ? "" : "s"} (choose in character chooser)` : "Stamp character unavailable in pinned font", brush);
        brushColors = entry ? brushKey(entry) : null;
        updateDrawingControls();
        if (!available) { stampChoice = null; updateFavourite(); return; }
        const payload = {bytes: [...entry.bytes], rendering, attrs: previewAttrs(entry)};
        Promise.resolve().then(() => renderer.renderGlyph(payload)).then(result => {
            if (disposed || generation !== brushGeneration) return;
            const canvas = result.canvas || result; canvas.setAttribute("aria-hidden", "true"); brush.prepend(canvas);
        }).catch(() => {
            if (disposed || generation !== brushGeneration) return;
            stampChoice = null; updateFavourite(); brush.textContent = "Stamp character preview unavailable — choose another character";
        });
    }
    paintBrush(defaultStamp());
    for (const [value, label] of [["overwrite", "Overwrite"], ["insert", "Insert"]]) {
        const option = document.createElement("option"); option.value = value; option.textContent = label; mode.appendChild(option);
    }
    // Typing palette captures the complete colour pair before queuing commands.
    // Sampled split controls remain exclusively for explicit artwork operations.
    function queueTypingColors(colors) {
        const generation = paletteGeneration, epoch = status.documentEpoch;
        pendingPalette++;
        const settled = () => {
            if (disposed || generation !== paletteGeneration || epoch !== status.documentEpoch) return;
            if (--pendingPalette === 0) typingPalette.update({colors: status.typingColors});
        };
        Promise.resolve(command({type: "setTypingColors", ...colors})).then(settled, error => {
            if (!disposed && generation === paletteGeneration && epoch === status.documentEpoch) showError(error.message);
            settled();
        });
    }
    mode.onchange = () => command({type: "setEditMode", mode: mode.value});
    if (renderer) {
        const host = make("div", "big5-bank-host");
        const selectChoice = bytes => {
            const entry = profile.lookup(bytes);
            if (entry) {
                choice = entry;
                for (const button of picker.children) button.classList.toggle("chosen", button.id === `big5-glyph-${Buffer.from(bytes).toString("hex")}`);
            }
        };
        bankCatalog = createCharacterCatalog({profile, glyphStatus: renderer.glyphStatus});
        banks = createCharacterBankView({root: host, catalog: bankCatalog,
            beforeOpen: () => {
                if (disposed || modalOpen()) return false;
                if (!strokeBusy()) return true;
                const epoch = status?.documentEpoch;
                return finishFreehand().then(() => !disposed && epoch === status?.documentEpoch && !modalOpen());
            },
            personalState: personalClient?.snapshot().effective,
            onPersonalOperation: operation => personalClient.submit(operation),
            onPersonalNavigation: navigation => personalClient.setLocalNavigation(navigation),
            renderGlyph: renderer.renderGlyph, rendering, getTypingColors: () => status?.typingColors || {fg: 7, bg: 0},
            onActivate: activateBank,
            onSelect: ({bytes}) => { const epoch = status?.documentEpoch; finishFreehand().then(() => { if (!disposed && epoch === status?.documentEpoch) { selectChoice(bytes); paintBrush(profile.lookup(bytes)); } }); },
            onNavigation, onChooserState: open => { sampleGeneration++; if (open) finishFreehand(); updateFavourite(); updatePaletteState(); onChooserState(open || !!manager?.isOpen()); },
            focusArtwork: () => { if (!manager?.isOpen()) focusArtwork(); }});
        if (personalClient) {
            const manage = make("button", "big5-personal-manage", "Manage banks…");
            const personalFeedback = make("div", "big5-personal-status"); personalFeedback.setAttribute("role", "status");
            const retry = make("button", "big5-personal-retry", "Retry personal change"), discard = make("button", "big5-personal-discard", "Discard personal change");
            const managerRoot = make("section", "big5-personal-manager");
            manager = createPersonalBankManager({root: managerRoot, catalog: bankCatalog, renderGlyph: renderer.renderGlyph, rendering,
                getTypingColors: () => status?.typingColors || {fg: 7, bg: 0}, getState: () => personalClient.snapshot().effective,
                mutate: operation => personalClient.submit(operation),
                chooseCharacter: args => banks.openAssignmentChooser({...args,
                    onChoose: key => { args.onChoose(key); if (!disposed && manager.isOpen()) managerRoot.focus(); },
                    onCancel: () => { args.onCancel?.(); if (!disposed && manager.isOpen()) managerRoot.focus(); }}),
                onModalState: open => { sampleGeneration++; updateFavourite(); updatePaletteState(); onChooserState(open || banks.snapshot().chooserOpen); }, focusArtwork});
            manage.onclick = async () => {
                const epoch = status?.documentEpoch;
                await finishFreehand();
                if (!disposed && epoch === status?.documentEpoch && !status.closed && !status.blockedReasons.length && !banks.snapshot().chooserOpen) manager.open();
            };
            favourite.onclick = () => {
                const key = stampChoice && Buffer.from(stampChoice.bytes).toString("hex");
                if (!key || modalOpen() || disposed) return;
                personalClient.submit({type: personalClient.snapshot().effective.favourites.includes(key) ? "favouriteRemove" : "favouriteAdd", key});
            };
            retry.onclick = () => personalClient.retry(); discard.onclick = () => personalClient.discard();
            function personalFocus(event) { if (manager.isOpen() && !banks.snapshot().chooserOpen && !managerRoot.contains(event.target)) managerRoot.focus(); }
            document.addEventListener("focusin", personalFocus);
            root.personalCleanup = () => document.removeEventListener("focusin", personalFocus);
            let collectionKey, navigationKey;
            root.personalUpdate = value => {
                const nextCollections = JSON.stringify([value.effective.favourites, value.effective.banks]), nextNavigation = JSON.stringify(value.localNavigation);
                if (collectionKey !== nextCollections) { banks.updatePersonal(value.effective); collectionKey = nextCollections; }
                if (navigationKey !== nextNavigation && banks.restorePersonalNavigation(value.localNavigation)) navigationKey = nextNavigation;
                personalFeedback.textContent = value.feedback;
                retry.hidden = discard.hidden = value.phase !== "unsaved";
                manage.disabled = !["ready", "saving", "unsaved"].includes(value.phase) || !!status?.closed || !!status?.blockedReasons.length;
                manager.update(); updateFavourite();
            };
            root.personalUpdate(personalClient.snapshot());
        }
    }
    const blockControls = make("div", "big5-block-controls"), blockButtons = {};
    for (const [id, label, type] of [["copy", "Copy", "copySelection"], ["cut", "Cut", "cutSelection"], ["paste", "Paste", "beginPaste"],
        ["select-all", "Select All", "selectAll"], ["clear", "Clear selection", "clearSelection"], ["copy-block", "Copy block", "beginCopyBlock"],
        ["move-block", "Move block", "beginMoveBlock"], ["place-preview", "Place (Enter)", "placePreview"], ["cancel-preview", "Cancel (Escape)", "cancelPreview"]]) {
        const button = make("button", `big5-${id}`, label, blockControls);
        button.onclick = async () => { const result = await command({type}); if (result.ok) focusArtwork(); }; blockButtons[id] = button;
    }
    const guidance = make("div", "big5-mode-guidance", null, blockControls); guidance.setAttribute("role", "status");
    function updateGuidance() {
        const next = status, previewing = next.selectionMode === "preview", rectangle = next.selectionMode === "rectangle";
        guidance.textContent = previewing ? `${next.preview.kind} preview · cell ${next.preview.position.x + 1},${next.preview.position.y + 1} · ${next.preview.valid ? "Click/Enter to place" : "No whole character fits — reposition or cancel"} · arrows move by cells; Escape cancels` :
            rectangle ? `${next.rectangle.bounds.columns} × ${next.rectangle.bounds.rows} cells selected · Copy/Cut/Clear or Copy block/Move block; Escape deselects. Typing and colour edits disabled.` : tool.value === "fill" ? "Fill: spaces/invisible characters only · Typing BG. Click once to fill matching flat colour up/down/left/right; visible characters are barriers. One Undo per fill." : "Select/Text: drag or Shift+arrows to select. Stamp: click into spaces. Freehand: drag to overwrite; one Undo per stroke. Split drawing: dedicated left/right FG/BG for Stamp/Freehand only; ASCII uses Left. Otherwise drawing uses Typing colours. Colorize: paint enabled Typing colours on each cell/half; one Undo per stroke. Eyedropper: click once to sample character and Typing colours, then return; Escape cancels. Line/Rectangle/Ellipse: drag to preview, release to place; leaving artwork or Escape discards. Rectangle/Ellipse use inclusive opposite bounding corners, Outline or Filled. Character uses Typing colours on both new halves; Colorize paints enabled channels on physical cells.";
    }
    const info = make("span", "big5-info"), error = make("div", "big5-error"); error.setAttribute("role", "alert");
    const showError = message => {
        error.textContent = message || "";
        if (!message) return;
        const panelRect = root.getBoundingClientRect(), errorRect = error.getBoundingClientRect();
        if (errorRect.bottom > panelRect.bottom) root.scrollTop += errorRect.bottom - panelRect.bottom;
        else if (errorRect.top < panelRect.top) root.scrollTop -= panelRect.top - errorRect.top;
    };
    const warnings = make("ul", "big5-source-warnings");
    const feedback = make("ul", "big5-input-warnings"); feedback.setAttribute("role", "status"); feedback.setAttribute("aria-live", "polite");
    feedback.setAttribute("aria-label", "Input warnings");
    const dismiss = make("button", "big5-dismiss-input-warnings", "Dismiss input warnings");
    dismiss.onclick = () => command({type: "dismissInputFeedback"});
    document.getElementById("toolbar").appendChild(root);
    let selectedOwner = null, selectedState = null;
    return {update(next) {
        const activated = status && status.documentEpoch !== next.documentEpoch;
        status = next;
        warnings.replaceChildren(...(next.state.source?.diagnostics || []).map(message => {
            const item = document.createElement("li"); item.textContent = message; return item;
        }));
        if (activated || next.closed || next.blockedReasons.length) { paletteGeneration++; pendingPalette = 0; }
        if (!pendingPalette) typingPalette.update({colors: next.typingColors}); mode.value = next.editMode;
        if (activated) {
            manager?.close();
            sampleGeneration++; previousTool = lastTool = tool.value = "select"; fill.value = ellipseFill.value = "outline"; paintFg.checked = true; paintBg.checked = false;
            drawingSplit.checked = false; dlf.value = drf.value = "7"; dlb.value = drb.value = "0"; paintBrush(defaultStamp());
        }
        updateToolControls();
        feedback.replaceChildren(...next.inputFeedback.flatMap(record => record.diagnostics.map(diagnostic => {
            const item = document.createElement("li"), parts = [`#${record.id} · ${diagnostic.code}`];
            if (record.originalText !== undefined) parts.push(`submitted ${JSON.stringify(record.originalText)}`);
            const original = diagnostic.original ?? (diagnostic.tokenIndex !== undefined ? Array.from(record.originalText || "")[diagnostic.tokenIndex] : record.originalText);
            if (original !== undefined) {
                const points = Array.from(original, c => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
                parts.push(`original ${JSON.stringify(original)} (${points})`);
            }
            if (diagnostic.tokenIndex !== undefined) parts.push(`position ${diagnostic.tokenIndex + 1}`);
            if (diagnostic.x !== undefined) parts.push(`column ${diagnostic.x + 1}`);
            if (diagnostic.y !== undefined) parts.push(`row ${diagnostic.y + 1}`);
            item.textContent = parts.join(" · "); return item;
        })));
        dismiss.hidden = !next.inputFeedback.length;
        const strokeWarning = next.inputFeedback.at(-1)?.diagnostics.find(d => ["FREEHAND_NO_FIT", "FREEHAND_FAILED", "COLORIZE_FAILED", "LINE_NO_FIT", "LINE_FAILED", "RECTANGLE_NO_FIT", "RECTANGLE_FAILED", "ELLIPSE_NO_FIT", "ELLIPSE_FAILED"].includes(d.code));
        if (strokeWarning) showError(strokeWarning.code.endsWith("NO_FIT") ? `${strokeWarning.code}: Character skipped where it cannot fit; drawing does not wrap.` : ["LINE_FAILED", "RECTANGLE_FAILED", "ELLIPSE_FAILED"].includes(strokeWarning.code) ? `${strokeWarning.code}: Preview discarded; artwork and history unchanged.` : `${strokeWarning.code}: Drawing stopped; the last rendered part was kept. Undo removes it.`);
        const unit = unitAt(next.state, next.selection.x, next.selection.y), owner = unit.y * next.state.columns + unit.x;
        if (selectedOwner !== owner || selectedState !== next.state) {
            const a = next.state.cells[owner], b = next.state.cells[owner + (unit.width === 2 ? 1 : 0)];
            lf.value = a.fg; lb.value = a.bg; rf.value = b.fg; rb.value = b.bg;
            selectedOwner = owner; selectedState = next.state;
        }
        info.textContent = `${next.blockedReasons.length ? "Blocked: " + next.blockedReasons.join(", ") : "Big5"} · ${next.dirty ? "Unsaved" : "Clean"}${next.saving ? " · Saving…" : ""} · selected half ${next.selection.half + 1}`;
        for (const control of root.querySelectorAll("button, select, input")) control.disabled = !!next.blockedReasons.length || next.closed;
        const unavailable = !!next.blockedReasons.length || next.closed;
        if (banks) {
            banks.update(next);
            if (unavailable) for (const control of root.querySelectorAll("#big5-bank-host button, #big5-bank-host select, #big5-bank-host input")) control.disabled = true;
        }
        if (personalClient) root.personalUpdate(personalClient.snapshot());
        updatePaletteState();
        const previewing = next.selectionMode === "preview", rectangle = next.selectionMode === "rectangle";
        for (const control of [stamp, replace, apply, split, lf, lb, rf, rb]) control.disabled = unavailable || previewing || rectangle;
        for (const control of [drawingSplit, dlf, dlb, drf, drb]) control.disabled = unavailable || previewing || rectangle;
        updateDrawingControls();
        for (const [id, button] of Object.entries(blockButtons)) {
            const placement = ["place-preview", "cancel-preview"].includes(id);
            button.hidden = placement !== previewing;
            button.disabled = unavailable || (placement ? !previewing || (id === "place-preview" && !next.preview.valid) :
                previewing || (!["paste", "select-all"].includes(id) && !rectangle));
        }
    }, getBankSlot: index => !modalOpen() ? banks?.getBankSlot(index) || null : null,
    updatePersonal: value => { if (!disposed) root.personalUpdate?.(value); },
    getTool: () => tool.value,
    getRectangleFill: () => fill.value,
    getEllipseFill: () => ellipseFill.value,
    cancelEyedropper,
    captureFill() {
        const generation = sampleGeneration, epoch = status?.documentEpoch;
        const allowed = () => !disposed && generation === sampleGeneration && epoch === status?.documentEpoch && tool.value === "fill" && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length;
        return allowed() ? {bg: typingColors().bg, profileHash: profile.fingerprint, allowed} : null;
    },
    captureSample() {
        const generation = sampleGeneration, epoch = status?.documentEpoch;
        if (disposed || tool.value !== "eyedropper" || modalOpen() || status?.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return null;
        return sample => {
            if (disposed || generation !== sampleGeneration || epoch !== status?.documentEpoch || tool.value !== "eyedropper" || modalOpen() || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length || sample.profileHash !== profile.fingerprint) return false;
            const entry = profile.lookup(sample.bytes); if (!entry) return false;
            choice = entry;
            for (const button of picker.children) button.classList.toggle("chosen", button.id === `big5-glyph-${Buffer.from(entry.bytes).toString("hex")}`);
            // The owning session already checked this exact renderer's glyph.
            typingPalette.update({colors: {fg: sample.fg, bg: sample.bg}}); cancelEyedropper(); paintBrush(entry, true); return true;
        };
    },
    getColorizeChoice: () => !disposed && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {profileHash: profile.fingerprint, paintFg: paintFg.checked, paintBg: paintBg.checked, ...typingColors()} : null,
    getStampChoice: () => stampChoice && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {bytes: [...stampChoice.bytes], profileHash: profile.fingerprint, ...typingColors()} : null,
    getDrawingChoice: () => stampChoice && !modalOpen() && status?.selectionMode === "unit" && !status.closed && !status.blockedReasons.length ?
        {bytes: [...stampChoice.bytes], profileHash: profile.fingerprint, attrs: drawingAttrs(stampChoice)} : null,
    restoreBankNavigation: value => banks?.restoreNavigation(value) || false,
    bankNavigation: () => banks?.snapshot(),
    bankPageCounts: () => Object.fromEntries(CHARACTER_BANK_GROUPS.map(({id}) => [id, Math.ceil((id === "all" ? bankCatalog.all : bankCatalog.groups[id]).length / 12)])),
    bankFeedback: message => banks?.update({feedback: message}),
     chooserOpen: modalOpen, error: showError, dispose() {
         disposed = true; brushGeneration++;
         root.personalCleanup?.(); manager?.dispose();
         typingPalette.dispose(); paletteRoot.remove();
        banks?.dispose();
        for (const control of root.querySelectorAll("button, select, input")) { control.onclick = null; control.onchange = null; }
        root.remove();
    }};
}
module.exports = {createPanel};
