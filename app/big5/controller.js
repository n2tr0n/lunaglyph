const {ipcRenderer} = require("electron");
const remote = require("@electron/remote");
const {realpath} = require("node:fs/promises");
const path = require("node:path");
const {isDeepStrictEqual, types: {isProxy}} = require('node:util');
const {writePng} = require("./png-io");
const {referenceImageDataUrl} = require("./reference-image");
const {loadResourceBundle} = require("./resource-bundle");
const ansiConfig = require("./data/private-slots-default-config.json");
const {createSession} = require("./session");
const {createPanel} = require("./panel");
const {bindInput, formFocused} = require("./input");
const {createClipboardAdapter} = require("./clipboard");
const desktopClipboard = require("./desktop-clipboard");
const {createPreview} = require("./preview");
const {createBankNavigationPersistence} = require("./bank-navigation");
const {createPersonalBankClient} = require("./personal-bank-client");
const {createPersonalBankLifecycle} = require("./personal-bank-lifecycle");
const {createResizeDialog} = require("./resize-dialog");
const {createWorkspaceView} = require("../document/ui/workspace-view");
const {createWorkspaceControls, bindWorkspaceZoom} = require("../document/ui/workspace-controls");
const win = remote.getCurrentWindow();
const $ = id => document.getElementById(id);
const send = (channel, data = {}) => ipcRenderer.send(channel, {id: win.id, ...data});
let ui, settingsShell, setupChoosing = false, stopped = false, delivery = Promise.resolve();
function settingsCommand(cmd) {
    if (cmd?.type === 'showSettings') {
        if (Object.keys(cmd).length === 1) {
            if (ui?.session.snapshot().halfBlock || ui?.session.snapshot().line?.mode === 'half-block') ui.finishFreehand({retireReleased:true}).then(() => settingsShell?.open());
            else settingsShell?.open();
        }
        return true;
    }
    if (cmd?.type === 'setGlyphBorderVisibility') {
        const visible = cmd.visible;
        if (Object.keys(cmd).length === 2 && typeof visible === 'boolean') settingsShell?.setVisible(visible);
        return true;
    }
    return false;
}
let pendingDocumentChanges = 0;
const {floatingActions} = require("./session-selection");
const documentActions = new Set(["undo", "redo", "copySelection", "cutSelection", "beginPaste", "selectAll", "selectRectangle", "deselect",
    "clearSelection", "beginCopyBlock", "beginMoveBlock", "positionPreview", "placePreview", "cancelPreview", "select", "navigate", "moveCursor",
    "commitText", "typeEncoded", "stampEncoded", "deleteText", "backspaceText", "enterText", "place", "replace", "colors", "showResizeCanvas", ...floatingActions]);
const documentChanges = new Set(["new", "open", "revert", "close"]);
const saveActions = new Set(["save", "saveAs"]);
const selectionStarts = new Set(["beginCopyBlock", "beginMoveBlock"]);
const referenceActions = new Set(["openReferenceImage", "toggleReferenceImage", "increaseReferenceOpacity", "decreaseReferenceOpacity"]);
const {drawingGridPresets} = require("../drawing-grid-presets");
const {createDrawingGridView} = require("./drawing-grid-view");
const {strokeCommands, captureStrokeCommand} = require("./freehand-command");
const {candidateCommands: lineCommands, captureCandidateCommand: captureLineCommand} = require("./line-command");
const {halfBlockCommands, captureHalfBlockCommand} = require("./half-block-command");
const queued = [];
let resolveReady;
const ready = new Promise(resolve => { resolveReady = resolve; });
let apiBusy = false, setupFailure, finishInitialSetup;
const initialSetup = new Promise(resolve => { finishInitialSetup = resolve; });

// The main process sends MCP calls only to the explicitly shared window.
// Prevent a manual gesture from starting while an API edit is in progress.
for (const type of ["pointerdown", "pointermove", "pointerup", "pointerleave", "pointercancel",
    "mousedown", "mousemove", "mouseup", "mouseleave", "click", "dblclick", "contextmenu", "wheel",
    "keydown", "beforeinput", "paste", "cut", "drop"]) {
    window.addEventListener(type, event => {
        if (!apiBusy || !event.isTrusted) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, {capture: true, passive: false});
}
ipcRenderer.on("lunaglyph_mcp_call", async (event, id, tool, args) => {
    let result;
    try {
        await initialSetup;
        if (setupFailure) throw Object.assign(Error(setupFailure), {code: "SETUP_REQUIRED"});
        const editor = await ready;
        if (!alive()) throw Object.assign(Error("Shared window closed"), {code: "WINDOW_CLOSED"});
        result = await editor.localDrawing(tool, args);
    } catch (error) {
        result = {ok: false, error: {code: error.code || "EDITOR_ERROR", message: error.message}};
    }
    ipcRenderer.send("lunaglyph_mcp_reply", id, result);
});
function alive() { try { return !stopped && !win.isDestroyed(); } catch { return false; } }
window.addEventListener("unload", () => { stopped = true; queued.length = 0; }, {once: true});
function receive(cmd) {
    if (!alive() || !cmd || typeof cmd.type !== "string") return;
    if (cmd.type === "togglePreview") {
        if (Object.keys(cmd).length === 1) ui?.togglePreview(!apiBusy);
        return;
    }
    if (apiBusy) {
        if (cmd.type === "close") send("big5_close_canceled");
        if (cmd.type === "open" && cmd.requestId) send("big5_open_complete", {requestId: cmd.requestId});
        if (cmd.type === "setDrawingGrid") ui?.setDrawingGrid(null, cmd.requestId, false);
        return;
    }
    if (cmd.type === "setDrawingGrid") {
        if (!ui || !Object.hasOwn(cmd, "presetId") || !Object.hasOwn(cmd, "requestId") || Object.keys(cmd).length !== 3 ||
            !Number.isSafeInteger(cmd.requestId) || cmd.requestId < 1) return;
        const preset = drawingGridPresets.find(entry => entry.id === cmd.presetId);
        if (preset || cmd.presetId === null) ui.setDrawingGrid(preset ?? null, cmd.requestId);
        return;
    }
    if (referenceActions.has(cmd.type)) {
        if (!ui || Object.keys(cmd).length !== 1) return;
        if (cmd.type === "openReferenceImage") {
            queued.push({cmd});
            drain();
        } else void ui.handleReferenceAction(cmd.type);
        return;
    }
    if (cmd.type === "resizeCanvas" || (cmd.type === "showResizeCanvas" && (!ui || Object.keys(cmd).length !== 1))) return;
    if (ui?.isResizeOpen() && cmd.type !== "close") {
        if (cmd.type === "open" && Number.isSafeInteger(cmd.requestId) && cmd.requestId > 0) send("big5_open_complete", {requestId: cmd.requestId});
        return;
    }
    if (settingsCommand(cmd)) return;
    if (settingsShell?.isOpen()) {
        if (cmd.type !== 'close') return;
        settingsShell.idle().then(() => settingsShell.close()).then(closed => { if (closed) receive(cmd); }); return;
    }
    if (cmd.type === "openFavoritesManager") {
        if (Object.keys(cmd).length === 1) ui?.openFavoritesManager();
        return;
    }
    // Stroke batches are local input/session work, never native menu IPC work.
    if (cmd.type === "fillColor" || strokeCommands.includes(cmd.type) || lineCommands.includes(cmd.type) || halfBlockCommands.includes(cmd.type)) return;
    if (cmd.type === "stampEncoded") {
        const status = ui?.session.snapshot();
        if (!status || status.selectionMode !== "unit" || status.closed || status.blockedReasons.length) return;
        try { cmd = require("./stamp-input").captureStampInput(cmd); } catch { return; }
        if (cmd.documentEpoch !== status.documentEpoch || cmd.profileHash !== status.state.profileHash) return;
    }
    if (cmd.type === "close" && !ui) {
        stopped = true; queued.length = 0; send("big5_close_ready"); return;
    }
    // Authorization belongs to ingress, not to a later document/focus state.
    // Lifecycle/setup requests stay ordered; artwork received during a pending
    // replacement is discarded even if that replacement fails or is canceled.
    // Before activation the sole possible target is the initial epoch-zero
    // document. Preserve setup's ordered prior edits without letting them run
    // on an already activated replacement when boot eventually drains.
    const needsDocument = documentActions.has(cmd.type) || saveActions.has(cmd.type);
    const receipt = needsDocument ? (ui ? ui.nativeContext(cmd.type) :
        {documentEpoch: 0, authorized: !formFocused(document.activeElement)}) : null;
    if (needsDocument && (!receipt?.authorized || pendingDocumentChanges)) return;
    const changesDocument = documentChanges.has(cmd.type);
    if (changesDocument) { pendingDocumentChanges++; ui?.refreshToolControls(); }
    ui?.finishFreehand({retireReleased: changesDocument}); // Stop held input at native receipt, not delayed delivery.
    queued.push({cmd, receipt, changesDocument});
    if (ui) drain();
}
function drain() {
    for (const {cmd, receipt, changesDocument} of queued.splice(0)) delivery = delivery.then(() => {
        if (!alive()) return;
        if (cmd.type === "openReferenceImage") return ui.handleReferenceAction(cmd.type);
        if (receipt) {
            const current = ui.nativeContext(cmd.type);
            if (!current.authorized || current.documentEpoch !== receipt.documentEpoch || current.previewId !== receipt.previewId) return;
        }
        return ui.handleCommand(cmd);
    }).catch(error => {
        if (alive()) ui?.notify({message: error.message});
    }).finally(() => {
        if (changesDocument) { pendingDocumentChanges--; ui?.refreshToolControls(); }
        // A queued setup request is not complete until its actual session dispatch
        // settles (activation, rejection or cancellation), including error display.
        if (alive() && cmd.type === "open" && Number.isSafeInteger(cmd.requestId) && cmd.requestId > 0) send("big5_open_complete", {requestId: cmd.requestId});
    });
}
ipcRenderer.on("big5_command", (event, cmd) => receive(cmd));
ipcRenderer.on("big5_initialize", (event, candidate) => {
    if (candidate?.path) receive({type: "open", path: candidate.path, kind: candidate.kind, requestId: candidate.requestId});
});

function showSetupError(message) {
    setupFailure = message;
    finishInitialSetup?.();
    const error = $("big5-setup-error");
    if (!alive() || !error) return;
    $("big5-loading").hidden = true;
    $("big5-setup").hidden = false;
    error.textContent = message;
}

async function boot() {
    document.body.dataset.backend = "big5";
    const {createDrawingClientView} = require("./drawing-client-view");
    const drawingClientView = createDrawingClientView({document,
        copyText: text => desktopClipboard.writeText(text),
        stopSharing: sessionId => ipcRenderer.invoke("lunaglyph_stop_drawing_client", {id: win.id, sessionId}),
        focusArtwork: () => ui?.focusArtwork()
    });
    ipcRenderer.on("lunaglyph_drawing_client_state", (_event, state) => drawingClientView.publish(state));
    const makeClient = () => require('./glyph-border-client').createGlyphBorderClient({
        read: () => ipcRenderer.invoke('big5_settings_read', {id: win.id}),
        write: request => ipcRenderer.invoke('big5_settings_write', {id: win.id, ...request}),
        onChanged(listener) { const changed = (event, value) => listener(value); ipcRenderer.on('big5_settings_changed', changed); return () => ipcRenderer.removeListener('big5_settings_changed', changed); },
        publish: snapshot => settingsShell?.publish(snapshot)});
    let currentClient = makeClient();
    const client = {
        async start() {
            const result = await currentClient.start();
            if (!result?.ok && !currentClient.snapshot()) { currentClient.dispose(); currentClient = makeClient(); }
            return result;
        },
        snapshot: () => currentClient.snapshot(), apply: (...request) => currentClient.apply(...request),
        idle: () => currentClient.idle(), dispose: () => currentClient.dispose()
    };
    settingsShell = require('./settings-shell').createSettingsShell({document, client,
        canOpen: () => alive() && !setupChoosing && !pendingDocumentChanges && (!ui || ui.settingsAllowed()),
        onModalState: async open => {
            const result = await ipcRenderer.invoke('big5_settings_modal', {id: win.id, open});
            ui?.refreshToolControls();
            if (result.ok) send('big5_form_focus', {focused: open || formFocused(document.activeElement)});
            return result;
        }, focusArtwork: () => ui?.focusArtwork()});
    window.addEventListener('unload', () => settingsShell.dispose(), {once: true});
    const style = document.createElement("link"); style.rel = "stylesheet"; style.href = "../css/big5.css"; document.head.appendChild(style);
    const elements = Object.fromEntries(["viewport", "preview", "view_frame", "canvas_container", "ice_color_container", "blink_off_container", "blink_on_container", "zoom"].map(id => [id, $(id)]));
    const view = createWorkspaceView({elements});
    const controls = createWorkspaceControls({webContents: remote.getCurrentWebContents(), elements, onZoom: () => view.updateFrame()});
    const outline = document.createElement("div"); outline.id = "big5-selection"; $("editing_layer").appendChild(outline);
    const loading = document.createElement("div"); loading.id = "big5-loading";
    loading.setAttribute("role", "status"); loading.textContent = "Loading editor…";
    const setup = document.createElement("div"); setup.id = "big5-setup"; setup.hidden = true;
    const choose = document.createElement("button"); choose.id = "big5-setup-choose"; choose.textContent = "Choose local configuration…";
    const error = document.createElement("div"); error.id = "big5-setup-error"; error.setAttribute("role", "alert");
    const notice = document.createElement("div"); notice.id = "big5-config-notice";
    setup.append(choose, error); $("toolbar").append(loading, setup, notice);
    let attempting = false;
    async function attempt(configPath, userSelected = false) {
        if (attempting || ui || !alive()) return;
        attempting = true; choose.disabled = true;
        try {
            if (userSelected) {
                setupChoosing = true;
                const selected = await remote.dialog.showOpenDialog(win, {title: "Choose Big5 local configuration", filters: [{name: "Local configuration", extensions: ["json"]}], properties: ["openFile"]});
                if (!alive() || selected.canceled) return;
                configPath = selected.filePaths[0];
            }
            if (!configPath) throw Error("Choose a Big5 local profile configuration to begin");
            const defaultBundle = await loadResourceBundle(await realpath(configPath));
            const {profile, rendering} = defaultBundle;
            // The loader checks the actual font files and the policy's pinned
            // supplemental faces. Paths need not match the packaged configuration.
            if (profile.fingerprint !== ansiConfig.profileHash || rendering.fontHash !== ansiConfig.fontHash ||
                rendering.faceIndex !== ansiConfig.faceIndex || rendering.supplement?.policyId !== ansiConfig.observedGlyphPolicy) {
                throw Error("Editing Big5 ANSI requires LunaGlyph’s packaged mapping and font settings. Choose a matching configuration.");
            }
            if (!alive()) return;
            const candidate = await createUI({defaultBundle, elements, view, controls, outline});
            if (!alive()) return;
            if (userSelected) {
                try {
                    const result = await ipcRenderer.invoke("big5_remember_config", {id: win.id, configPath: defaultBundle.configPath});
                    if (!result.ok) throw Error(result.error.message);
                } catch (failure) {
                    if (alive()) notice.textContent = `Temporary selection — configuration was not remembered: ${failure.message}`;
                }
            }
            if (!alive()) return;
            ui = candidate.activate(); setup.hidden = true; setupFailure = null;
            loading.hidden = true;
            send("big5_ready"); drain(); resolveReady(ui); finishInitialSetup?.();
        } catch (failure) {
            showSetupError(`${configPath || "Configuration"}: ${failure.message}`);
        } finally { setupChoosing = false; attempting = false; if (alive()) { choose.disabled = false; ui?.refreshToolControls(); } }
    }
    choose.onclick = () => attempt(null, true);
    send("big5_shell_ready");
    const query = new URLSearchParams(location.search);
    // Main's strict selection failed: do not reinterpret absence as permission
    // to try a lower-priority configuration. The chooser remains recoverable.
    if (query.has("configError")) showSetupError(query.get("configError"));
    else await attempt(query.get("config") || process.env.MOEB5_LOCAL_CONFIG);
}
async function createUI({defaultBundle, elements, view, controls, outline}) {
    const {profile, rendering, renderer} = defaultBundle;
    const ansiDefaults = defaultBundle;
    const drawingGrid = createDrawingGridView({element: $("big5-drawing-grid"),
        cellWidth: rendering.cellWidth, cellHeight: rendering.cellHeight});
    let activeGrid = null;
    const notificationView = require('./notification-view').createNotificationView({document,
        focusArtwork: () => input?.focus(), allowed: () => alive() && !settingsShell.isOpen() && !panel?.chooserOpen()});
    const notifier = {push: notificationView.store.push, attachPersistentFeedback: notificationView.attachPersistentFeedback, feedbackCursor: {lastId: 0}};
    let sourceWarningEpoch;
    const statusView = require('./status-view').createStatusView({document});
    window.addEventListener('unload', notificationView.dispose, {once: true});
    window.addEventListener('unload', statusView.dispose, {once: true});
    let panel, panelResources, bankNavigation, personalClient, personalLifecycle, input, trace, pending = Promise.resolve(), retiredBankWrites = Promise.resolve();
    let leavePending = 0, leaveGeneration = 0;
    let nativeDialogPending = 0, selectionStartPending = null;
    let resizeOwner = null;
    const referenceImage = $("reference_image");
    const defaultReferenceOpacity = 40;
    let referenceLoaded = false, referenceShown = false, referenceOpacity = defaultReferenceOpacity;
    referenceImage.hidden = true;
    // Window-local tool setting, independent of document/resource panel lifetimes.
    let drawBrushSize = 1;
    const setBrushSize = size => {
        if (!Number.isSafeInteger(size) || size < 1 || size > 9) throw new TypeError("Invalid Draw brush size");
        drawBrushSize = size;
    };
    const invalidateLeave = () => { leaveGeneration++; };
    window.addEventListener("blur", invalidateLeave);
    const ordinaryFormFocused = target => !!resizeOwner || !!nativeDialogPending || settingsShell.isOpen() || !!panel?.chooserOpen() ||
        !!target?.closest?.('#big5-notifications') || (formFocused(target) && !input?.ownsFocus(target));
    function setDrawingGrid(preset, requestId, apply = true) {
        const status = session.snapshot();
        if (apply && !status.closed && !status.saving && !leavePending && !pendingDocumentChanges &&
            !ordinaryFormFocused(document.activeElement) && !panel?.attributePickerOpen()) {
            drawingGrid.setPreset(preset);
            activeGrid = preset;
        }
        // A modal can take focus between the native click and renderer delivery.
        send("big5_drawing_grid_state", {requestId, presetId: activeGrid?.id ?? null});
    }
    function viewActionAllowed() {
        const status = session.snapshot();
        return alive() && !status.closed && !status.saving && !setupChoosing && !pendingDocumentChanges && !leavePending &&
            !selectionStartPending && !ordinaryFormFocused(document.activeElement) && !panel?.attributePickerOpen() &&
            !panel?.toolChangeBusy() && !input?.interactionBusy() && !input?.quarantined();
    }
    function togglePreview(apply) {
        if (apply && viewActionAllowed()) view.setPreviewVisible(elements.preview.hidden);
        send("big5_preview_state", {shown: !elements.preview.hidden});
    }
    function publishReferenceState() {
        referenceImage.hidden = !referenceShown;
        send("big5_reference_state", {loaded: referenceLoaded, shown: referenceShown});
    }
    function setReferenceOpacity(percent) {
        referenceOpacity = Math.max(0, Math.min(100, percent));
        referenceImage.style.opacity = referenceOpacity / 100;
    }
    function loadReference(file) {
        referenceImage.style.backgroundImage = `url("${referenceImageDataUrl(file)}")`;
        setReferenceOpacity(defaultReferenceOpacity);
        referenceLoaded = referenceShown = true;
        publishReferenceState();
    }
    async function handleReferenceAction(type) {
        if (!viewActionAllowed()) {
            if (type === "toggleReferenceImage" && alive()) publishReferenceState();
            return;
        }
        if (type === "openReferenceImage") {
            const epoch = session.snapshot().documentEpoch;
            try {
                const result = await nativeDialog(() => ipcRenderer.invoke("big5_pick_reference_image", {id: win.id}));
                if (!result || result.canceled || !viewActionAllowed() || epoch !== session.snapshot().documentEpoch) return;
                loadReference(result.filePaths[0]);
            } catch (error) {
                if (viewActionAllowed()) notifier.push({message: `Could not open reference image: ${error.message}`, severity: "error"});
            }
            return;
        }
        if (type === "toggleReferenceImage") {
            referenceShown = referenceLoaded && !referenceShown;
            publishReferenceState();
        } else if (referenceShown) {
            setReferenceOpacity(referenceOpacity + (type === "increaseReferenceOpacity" ? 5 : -5));
        }
    }
    function referenceWheel(event) {
        if (!referenceShown || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
            !event.deltaY || !viewActionAllowed()) return;
        event.preventDefault();
        setReferenceOpacity(referenceOpacity + (event.deltaY < 0 ? 5 : -5));
    }
    function selectionStartAllowed() {
        const status = session.snapshot();
        return alive() && !setupChoosing && !pendingDocumentChanges && !leavePending && !nativeDialogPending && !selectionStartPending &&
            !ordinaryFormFocused(document.activeElement) && !panel?.toolChangeBusy() && !input?.interactionBusy() &&
            !status.closed && !status.saving && !status.blockedReasons.length && status.selectionMode === 'rectangle' && !!status.rectangle && !status.preview;
    }
    function resizeAllowed(status = session.snapshot()) {
        return alive() && !setupChoosing && !pendingDocumentChanges && !leavePending && !nativeDialogPending && !selectionStartPending &&
            !settingsShell.isOpen() && !panel?.chooserOpen() && !panel?.attributePickerOpen() && !panel?.toolChangeBusy() &&
            !input?.interactionBusy() && !input?.quarantined() && !status.closed && !status.saving && !status.blockedReasons.length && !status.preview;
    }
    async function nativeDialog(show) {
        nativeDialogPending++;
        refreshToolControls();
        send('big5_form_focus', {focused: true});
        try { return await show(); } finally {
            nativeDialogPending--;
            refreshToolControls();
            if (alive()) send('big5_form_focus', {focused: !!nativeDialogPending || ordinaryFormFocused(document.activeElement)});
        }
    }
    function refreshToolControls() { if (alive()) { panel?.refreshToolControls(); input?.refreshHover(); } }
    function refreshPanel(status) {
        const active = session.activeResources();
        const sameResources = active === panelResources || (active && panelResources &&
            active.profile === panelResources.profile && active.rendering === panelResources.rendering && active.renderer === panelResources.renderer);
        if (!panel || !sameResources) {
            input?.clearHover();
            if (personalClient) retiredBankWrites = Promise.all([retiredBankWrites, personalClient.idle()]).then(() => undefined);
            personalLifecycle?.retire();
            if (bankNavigation) retiredBankWrites = Promise.all([retiredBankWrites, bankNavigation.writesIdle()]).then(() => undefined);
            bankNavigation?.dispose();
            if (panel) panel.dispose();
            panelResources = active;
            settingsShell.setSampleRenderer(active && active.profile.lookup([0xa2, 0x62]) && active.renderer.glyphStatus([0xa2, 0x62]).available ?
                () => active.renderer.renderGlyph({bytes: [0xa2, 0x62], attrs: [{fg: 7, bg: 0}, {fg: 7, bg: 0}], rendering: active.rendering}) : null);
            const ownedResources = panelResources, activeProfile = active?.profile || profile, activeRenderer = active?.renderer || renderer;
            let ownedPanel;
            const ownedClient = createPersonalBankClient({profileHash: activeProfile.fingerprint,
                lookupEntry: key => {
                    const bytes = [...Buffer.from(key, "hex")], entry = activeProfile.lookup(bytes);
                    return entry ? {...entry, available: activeRenderer.glyphStatus(bytes).available} : null;
                }, transport: {
                    subscribe: profileHash => ipcRenderer.invoke("big5_personal_banks_subscribe", {id: win.id, profileHash}),
                    mutate: request => ipcRenderer.invoke("big5_personal_banks_mutate", {id: win.id, ...request}),
                    unsubscribe: subscriptionId => ipcRenderer.invoke("big5_personal_banks_unsubscribe", {id: win.id, subscriptionId}),
                    onChanged(listener) {
                        const changed = (event, value) => listener(value);
                        ipcRenderer.on("big5_personal_banks_changed", changed);
                        return () => ipcRenderer.removeListener("big5_personal_banks_changed", changed);
                    }
                }, publish: value => { if (alive() && panel === ownedPanel && panelResources === ownedResources) ownedPanel.updatePersonal(value); }});
            personalClient = ownedClient;
            const personalAllowed = () => alive() && !settingsShell.isOpen() && !leavePending && !pendingDocumentChanges && personalClient === ownedClient;
            const refusePersonal = () => Promise.resolve({ok: false, error: {code: "INPUT_ROUTE_DISABLED", message: "Personal-bank input is unavailable during document departure"}});
            const panelClient = {...ownedClient,
                submit: operation => personalAllowed() ? ownedClient.submit(operation) : refusePersonal(),
                setLocalNavigation: value => personalAllowed() ? ownedClient.setLocalNavigation(value) : refusePersonal(),
                retry: () => personalAllowed() ? ownedClient.retry() : refusePersonal(),
                discard: () => { if (personalAllowed()) ownedClient.discard(); }};
            panel = createPanel({profile: active?.profile || profile, rendering: active?.rendering || rendering,
                 getBrushSize: () => drawBrushSize, setBrushSize, revealSampledGlyph: settingsShell.revealSampledGlyph,
                 closeFavoritesOnBankSelect: settingsShell.closeFavoritesOnBankSelect,
                 personalClient: panelClient, notifier, strokeBusy: () => !!input?.freehandBusy(),
                 pendingFill: () => input?.pendingFill(),
                isToolChangeAllowed: () => alive() && !settingsShell.isOpen() && panel === ownedPanel && !setupChoosing && !nativeDialogPending && !selectionStartPending && !leavePending && !pendingDocumentChanges && !input?.quarantined(),
                renderer: active?.renderer || renderer, command, deselectForToolSwitch: session.deselectForToolSwitch,
                splitColourTarget: () => !resizeOwner && session.splitColourTarget(),
                finishFreehand: options => input?.finishFreehand(options) || Promise.resolve(), focusArtwork: () => input?.focus(),
                onPickerCloseWhileHeld: keys => input?.suppressKeyRepeats(keys),
                activateBank: choice => {
                    if (settingsShell.isOpen()) return;
                    const epoch = session.snapshot().documentEpoch;
                    input?.activateBank(choice, true).then(result => {
                        if (result?.ok && alive() && epoch === session.snapshot().documentEpoch && !panel?.chooserOpen()) input.focus();
                    });
                },
                onNavigation: value => bankNavigation?.changed(value), onHoverInvalidated: () => input?.clearHover(),
                onInputStateChanged: () => input?.refreshHover(),
                onChooserState: open => send("big5_form_focus", {focused: open || ordinaryFormFocused(document.activeElement),
                     pickerOpen: !!ownedPanel?.colourDialogOpen()})});
            ownedPanel = panel;
            personalLifecycle = createPersonalBankLifecycle({client: ownedClient, finishStroke: () => input?.finishFreehand() || Promise.resolve(),
                isCurrent: () => alive() && panel === ownedPanel && personalClient === ownedClient,
                confirmLeaveUnresolved: async () => {
                    const generation = leaveGeneration, epoch = session.snapshot().documentEpoch;
                    const {response} = await nativeDialog(() => remote.dialog.showMessageBox(win, {
                        message: "The favorite transfer may already have saved. Stay to retry checking it, or leave without resolving?",
                        buttons: ["Stay", "Leave without resolving"], defaultId: 0, cancelId: 0}));
                    return response === 1 && generation === leaveGeneration && epoch === session.snapshot().documentEpoch;
                },
                confirmDiscard: async () => {
                    const generation = leaveGeneration, epoch = session.snapshot().documentEpoch;
                    const {response} = await nativeDialog(() => remote.dialog.showMessageBox(win, {message: "Personal character-bank changes are not saved. Discard them and leave?",
                        buttons: ["Stay", "Discard"], defaultId: 0, cancelId: 0}));
                    return response === 1 && generation === leaveGeneration && epoch === session.snapshot().documentEpoch;
                }});
            ownedClient.start();
            bankNavigation = createBankNavigationPersistence({profileHash: (active?.profile || profile).fingerprint, pageCounts: panel.bankPageCounts(),
                read: profileHash => ipcRenderer.invoke("big5_bank_navigation_read", {id: win.id, profileHash}),
                write: (profileHash, navigation) => ipcRenderer.invoke("big5_bank_navigation_write", {id: win.id, profileHash, navigation}),
                restore: value => ownedPanel.restoreBankNavigation(value), feedback: message => ownedPanel.bankFeedback(message)});
        }
        panel.update(status);
        // Actual document activation owns source-warning arrival. Resource-only
        // panel replacement and ordinary publications retain the same epoch.
        if (sourceWarningEpoch !== status.documentEpoch) {
            sourceWarningEpoch = status.documentEpoch;
            (status.state.source?.diagnostics || []).forEach((message, index) =>
                notifier.push({message, severity: 'warning', key: `source:${status.documentEpoch}:${index}`}));
        }
        input?.refreshHover();
    }
    const {createViewportBands, mountBandCanvas} = require("./viewport-bands");
    let displayedArtwork = null, artworkPreviews = [], phaseVisible = true, updateArtworkBands;
    function showPhase(visible) {
        phaseVisible = visible;
        // A temporary last-flag removal has no hidden canvases, but must not
        // reset the committed artwork's cadence if the candidate is canceled.
        const showVisible = visible || !displayedArtwork?.hasBlink || session.snapshot().line?.mode === 'half-block';
        elements.ice_color_container.style.display = showVisible ? "block" : "none";
        elements.blink_off_container.style.display = showVisible ? "none" : "block";
        elements.blink_on_container.style.display = "none";
        previewView.setBlinkPhase(showVisible);
    }
    const blinkClock = require("./blink-clock").createBlinkClock({now: () => performance.now(),
        schedule: (callback, delay) => setTimeout(callback, delay), cancel: clearTimeout,
        onPhase: showPhase, onError: () => notifier.push({message: "Blink animation unavailable; showing visible artwork.", severity: "warning", key: "blink-animation"})});
    function updateBlinkClock() {
        const status = session.snapshot();
        blinkClock.update({epoch: status.documentEpoch, hasBlink: !!displayedArtwork?.hasBlink || (!!status.line && status.state.cells.some(cell => cell.blink)),
            active: alive() && !status.closed && !status.blockedReasons.length && !document.hidden && document.hasFocus()});
    }
    window.addEventListener("focus", updateBlinkClock);
    window.addEventListener("blur", updateBlinkClock);
    document.addEventListener("visibilitychange", updateBlinkClock);
    function disposeBlink() {
        blinkClock.dispose();
        window.removeEventListener("focus", updateBlinkClock); window.removeEventListener("blur", updateBlinkClock);
        document.removeEventListener("visibilitychange", updateBlinkClock);
    }
    function patchArtwork(render) {
        const {left, strips, paintThumbnail} = render.patch;
        const x = left * 10;
        for (const {band, row, visible, hidden} of strips) {
            const offset = band * render.bandRows * 20, y = row * 20 - offset;
            const [canvas, blinkCanvas] = updateArtworkBands ? updateArtworkBands.at(offset) || [] :
                [displayedArtwork.canvases[band], displayedArtwork.hiddenCanvases?.[band]];
            canvas?.getContext("2d").drawImage(visible, x, y);
            blinkCanvas?.getContext("2d").drawImage(hidden || visible, x, y);
            if (paintThumbnail) continue;
            const preview = artworkPreviews[band], ctx = preview.getContext("2d");
            const sx = preview.width / canvas.width, sy = preview.height / canvas.height;
            // Include the pixels just outside the edit that downscaling can
            // blend with it. Keep the same transform as the initial thumbnail.
            const padX = Math.ceil(sx), padY = Math.ceil(sy);
            const l = Math.floor(x * sx) - padX, t = Math.floor(y * sy) - padY;
            ctx.save();
            ctx.beginPath();
            ctx.rect(l, t, Math.ceil((x + visible.width) * sx) + padX - l, Math.ceil((y + visible.height) * sy) + padY - t);
            ctx.clip();
            ctx.drawImage(canvas, 0, 0, preview.width, preview.height);
            ctx.restore();
        }
        if (paintThumbnail) paintThumbnail(artworkPreviews[0]);
        // Existing bands stay mounted; newly scrolled-in bands use this state.
        displayedArtwork = {...displayedArtwork, state: render.state, hasBlink: render.hasBlink, paintBand: render.paintBand};
        updateBlinkClock(); showPhase(phaseVisible);
    }
    function showArtwork(render) {
        if (render?.patch) {
            // A patch cannot add or remove the hidden phase's canvas bands.
            if (render.patch.base === displayedArtwork?.state && render.hasBlink === displayedArtwork.hasBlink) {
                patchArtwork(render); return;
            }
            render = render.full();
        }
        displayedArtwork = render;
        updateArtworkBands?.(0, 0);
        updateArtworkBands = null;
        if (!render) {
            artworkPreviews = [];
            const state = session.snapshot().state;
            const width = state.columns * rendering.cellWidth, height = state.rows * rendering.cellHeight;
            view.setArtwork({width, height, ice_color_collection: [], blink_off_collection: [], blink_on_collection: [], preview_collection: []});
            drawingGrid.setArtworkSize(width, height);
            updateBlinkClock(); showPhase(true);
            outline.hidden = true; return;
        }
        if (render.paintBand) {
            updateArtworkBands = createViewportBands({...render, paintBand: row => displayedArtwork.paintBand(row)}, ({visible, hidden}, offset) => {
                const mounted = [mountBandCanvas(visible, elements.ice_color_container, offset)];
                if (hidden) mounted.push(mountBandCanvas(hidden, elements.blink_off_container, offset));
                return mounted;
            });
        }
        artworkPreviews = render.paintThumbnail ? [render.paintThumbnail()] : render.canvases.map(c => {
            const p = document.createElement("canvas");
            p.width = 260; p.height = Math.round(c.height * 260 / render.width);
            p.getContext("2d").drawImage(c, 0, 0, p.width, p.height);
            return p;
        });
        view.setArtwork({...render, ice_color_collection: render.canvases, blink_off_collection: render.hiddenCanvases || [],
            blink_on_collection: [], preview_collection: artworkPreviews, refreshViewport(top, bottom) {
                updateArtworkBands?.(top, bottom);
                previewView.refreshViewport(top, bottom);
                halfBlockShapeView?.refreshViewport(top, bottom);
            }});
        drawingGrid.setArtworkSize(render.width, render.height);
        updateBlinkClock(); showPhase(phaseVisible);
    }
    const previewView = createPreview({layer: $("editing_layer"), outline, showArtwork, viewport: elements.viewport});
    const blocksPathView = require("./blocks-path-view").createBlocksPathView({
        layer: $("editing_layer"), toolbar: $("toolbar"), showArtwork: previewView.showStairPath,
        previewPath: (...args) => session.previewBlocksPath(...args),
        getContext: () => {
            const {state} = session.snapshot();
            return {state, baseRender: displayedArtwork?.state === state ? displayedArtwork : previewView.committedArtwork()};
        }
    });
    let halfBlockView = null, halfBlockViewResources = null, halfBlockViewColumns = null, halfPreviewGeneration = 0;
    let halfBlockShapeView = null, halfBlockShapeColumns = null, halfBlockShapeVisible = false;
    function clearHalfBlockPreview() { halfPreviewGeneration++; halfBlockView?.clear(); }
    function previewHalfBlock(request) {
        const generation = ++halfPreviewGeneration, resources = session.activeResources(), status = session.snapshot();
        if (!resources) { clearHalfBlockPreview(); return; }
        if (!halfBlockView || halfBlockViewResources !== resources || halfBlockViewColumns !== status.state.columns) {
            halfBlockView?.dispose(); halfBlockViewResources = resources; halfBlockViewColumns = status.state.columns;
            halfBlockView = require('./half-block-view').createHalfBlockView({layer: $('editing_layer'), statusRoot: $('toolbar'), ...resources, columns: status.state.columns});
        }
        try {
            const tool = panel?.getTool(), shape = ['line-half-block', 'rectangle-half-block', 'ellipse-half-block'].includes(tool);
            const choice = shape ? panel.captureShapeHalfBlockChoice() : null;
            const before = {state: status.state, cursor: status.cursor, selection: status.selection, rectangle: status.rectangle};
            const outcome = shape ? require('./half-block-shape-edit').planHalfBlockShape(before, {family: 'Line', origin: {x: request.x, hy: request.hy},
                 endpoint: {x: request.x, hy: request.hy}, color: request.color,
                 overwrite: settingsShell.allowBlockOverwrite()}, resources.profile).outcomes[0] : session.previewHalfBlock(request);
            halfBlockView.show({outcome, color: request.color, isCurrent: () => alive() && generation === halfPreviewGeneration && resources === session.activeResources() && status.state === session.snapshot().state &&
                (shape ? !!choice?.allowed() && !session.snapshot().line : !!panel?.captureHalfBlockChoice()?.allowed()) && !panel?.chooserOpen()});
        } catch { clearHalfBlockPreview(); }
    }
    const session = createSession({defaultBundle, ansiDefaults, clipboard: createClipboardAdapter(desktopClipboard),
        allowBlockOverwrite: settingsShell.allowBlockOverwrite,
        canPatchText: before => displayedArtwork?.state === before,
        halfBlockInputAllowed: token => alive() && !!input?.ownsHalfBlock(token),
        lineInputAllowed: token => alive() && !pendingDocumentChanges && !panel?.chooserOpen() && !!input?.ownsLine(token), notify(status, textPatch) {
        if (!alive()) return;
        trace?.publication(status);
        statusView.update(status);
        if (panel) refreshPanel(status);
        if (textPatch) previewView.commit(textPatch, status);
        else previewView.update(status);
        if (status.line?.mode === 'half-block') {
            clearHalfBlockPreview();
            if (!halfBlockShapeView || halfBlockShapeColumns !== status.state.columns) {
                halfBlockShapeView?.dispose(); halfBlockShapeColumns = status.state.columns;
                halfBlockShapeView = require('./half-block-shape-view').createHalfBlockShapeView({layer: $('editing_layer'), statusRoot: $('toolbar'),
                    columns: status.state.columns, viewport: elements.viewport});
            }
            const line = status.line;
            halfBlockShapeView.show({...line, isCurrent: () => alive() && session.snapshot().line?.render === line.render && session.snapshot().line?.version === line.version});
        } else halfBlockShapeView?.clear();
        if (status.closed) disposeBlink(); else updateBlinkClock();
        // A no-op candidate installs no render, and an unchanged clock phase
        // emits no callback. Enter/exit static shape presentation explicitly.
        if (status.line?.mode === 'half-block' || halfBlockShapeVisible) {
            halfBlockShapeVisible = status.line?.mode === 'half-block'; showPhase(phaseVisible);
        }
        $("insert_mode").textContent = status.editMode === "insert" ? "Ins" : "";
        $("columns").textContent = status.state.columns; $("rows").textContent = status.state.rows;
        $("cursor_x").textContent = status.cursor.x + 1; $("cursor_y").textContent = status.cursor.y + 1;
        send("big5_session_status", {path: status.savePath, sourcePath: status.sourcePath, dirty: status.dirty, saving: status.saving, canUndo: status.canUndo, canRedo: status.canRedo, blocked: status.blockedReasons.length > 0,
             selectionMode: status.selectionMode, hasRectangle: !!status.rectangle, previewValid: !!status.preview?.valid,
             placementMode: status.preview?.mode ?? null, editMode: status.editMode, display: status.display});
    }});
    async function chooseDestination(previousDestination) {
        const status = session.snapshot();
        const file = status.savePath || status.sourcePath;
        const basename = file ? `${path.parse(file).name}-copy` : "Untitled";
        const result = await nativeDialog(() => remote.dialog.showSaveDialog(win, {
            defaultPath: previousDestination || `${basename}.ans`,
            filters: [{name: "Big5 ANSI", extensions: ["ans"]}]
        }));
        if (result.canceled || !alive() || session.snapshot().documentEpoch !== status.documentEpoch) return null;
        if (path.extname(result.filePath).toLowerCase() !== ".ans") {
            throw Object.assign(new Error("Choose an .ans filename."), {code: "INVALID_EXTENSION"});
        }
        return result.filePath;
    }
    function reportAnsiSave(saved) {
        if (saved.columns > 80) notifier.push({
            message: `ANSI saved at ${saved.columns} columns. It may wrap on an 80-column BBS.`,
            severity: "warning"
        });
        if (saved.cleanupError) panel.error(`ANSI saved, but temporary file cleanup failed: ${saved.cleanupError.message}`, {severity: "warning"});
    }
    async function confirm() {
        const {response} = await nativeDialog(() => remote.dialog.showMessageBox(win, {message: "Save changes to your Big5 artwork?", buttons: ["Save", "Cancel", "Discard"], defaultId: 0, cancelId: 1}));
        return ["save", "cancel", "discard"][response];
    }
    async function confirmOverwrite(destination, mode) {
        const dialog = document.createElement("dialog");
        dialog.id = "big5-save-conflict";
        dialog.setAttribute("aria-labelledby", "big5-save-conflict-title");
        dialog.setAttribute("aria-describedby", "big5-save-conflict-message");
        dialog.innerHTML = `
            <header id="big5-save-conflict-title">LunaGlyph</header>
            <form method="dialog">
                <p id="big5-save-conflict-message"></p>
                <footer>
                    <button value="overwrite">Overwrite</button>
                    <button value="saveAs">Save As…</button>
                    <button value="cancel" autofocus>Cancel</button>
                </footer>
            </form>`;
        const filename = `“${path.basename(destination)}”`;
        dialog.querySelector("p").textContent = mode === "saveAs" ?
            `${filename} already exists.` : `${filename} changed since you last opened, or saved it.`;
        if (mode === "saveAs") dialog.querySelector('button[value="saveAs"]').textContent = "Choose New Name…";
        dialog.returnValue = "cancel";
        dialog.addEventListener("keydown", event => {
            event.stopPropagation();
            if (event.key === "Escape" || event.key === "Enter") {
                input?.suppressKeyRepeats([event.code || event.key]);
                if (event.repeat) event.preventDefault();
            }
        });
        document.body.append(dialog);
        try {
            return await nativeDialog(async () => {
                const closed = new Promise(resolve => dialog.addEventListener("close", resolve, {once: true}));
                dialog.showModal();
                await closed;
                return dialog.returnValue;
            });
        } finally { dialog.remove(); }
    }
    function command(cmd, fillOwned, expectedPreview) {
        // Routing is itself part of capture: never read a caller's type getter
        // or Proxy before deciding which strict local command family owns it.
        if (!cmd || isProxy(cmd)) return Promise.resolve({ok:false,changed:false,error:{code:'INVALID_COMMAND',message:'Expected a data command'}});
        const type = Object.getOwnPropertyDescriptor(cmd, 'type');
        if (!type?.enumerable || !Object.hasOwn(type, 'value') || typeof type.value !== 'string') return Promise.resolve({ok:false,changed:false,error:{code:'INVALID_COMMAND',message:'Command type must be an own data field'}});
        // A strictly captured local interrupt must revoke owned work even after a
        // modal/departure blocker has made ordinary artwork commands unavailable.
        if (halfBlockCommands.includes(type.value)) {
            try { cmd = captureHalfBlockCommand(cmd); }
            catch (error) { return Promise.resolve({ok:false,changed:false,error:{code:error.code,message:error.message}}); }
            if (cmd.type === 'interruptHalfBlock') return artworkCommand(cmd);
        }
        if (lineCommands.includes(type.value)) {
            try { cmd = captureLineCommand(cmd); }
            catch (error) { return Promise.resolve({ok:false,changed:false,error:{code:error.code,message:error.message}}); }
            // A captured local cancel revokes its matching owner even after a
            // modal or document-departure blocker has closed ordinary admission.
            if (cmd.type.startsWith('cancel')) return artworkCommand(cmd);
        }
        if (settingsCommand(cmd)) return Promise.resolve({ok: true});
        if (resizeOwner && !["resizeCanvas", "close"].includes(cmd.type)) return Promise.resolve({ok: false, changed: false,
            error: {code: "INPUT_ROUTE_DISABLED", message: "Close Set Canvas Size before using artwork commands"}});
        if (selectionStarts.has(cmd.type)) {
            if (!selectionStartAllowed()) return Promise.resolve({ok: false, changed: false, error: {code: 'INPUT_ROUTE_DISABLED', message: 'Selection actions are currently unavailable'}});
            selectionStartPending = artworkCommand(cmd, fillOwned).then(result => {
                if (result.ok && alive() && !ordinaryFormFocused(document.activeElement)) input?.focus();
                return result;
            }).finally(() => { selectionStartPending = null; refreshToolControls(); });
            refreshToolControls();
            return selectionStartPending;
        }
        if (settingsShell.isOpen()) return Promise.resolve({ok: false, changed: false, error: {code: 'INPUT_ROUTE_DISABLED', message: 'Close settings before artwork commands'}});
        if (floatingActions.includes(cmd.type) && (pendingDocumentChanges || leavePending || ordinaryFormFocused(document.activeElement) ||
            panel?.attributePickerOpen() || panel?.toolChangeBusy() || input?.quarantined())) {
            return Promise.resolve({ok: false, changed: false, error: {code: "INPUT_ROUTE_DISABLED", message: "Floating selection controls are unavailable"}});
        }
        if (documentChanges.has(cmd.type)) {
            const ownedLifecycle = personalLifecycle, epoch = session.snapshot().documentEpoch;
            const captured = {...cmd};
            leavePending++;
            refreshToolControls();
            const task = (async () => {
                if (!await ownedLifecycle.beforeLeave() || ownedLifecycle !== personalLifecycle || epoch !== session.snapshot().documentEpoch) return {ok: true, canceled: true, closed: false};
                return artworkCommand(captured, fillOwned);
            })().finally(() => { leavePending--; refreshToolControls(); });
            pending = Promise.all([pending, task]).then(() => undefined);
            return task;
        }
        if (leavePending && (documentActions.has(cmd.type) || strokeCommands.includes(cmd.type) || lineCommands.includes(cmd.type) || halfBlockCommands.includes(cmd.type) ||
            cmd.type === "fillColor" || cmd.type === "applySplitColours")) {
            return Promise.resolve({ok: false, changed: false, error: {code: "INPUT_ROUTE_DISABLED", message: "Document departure is pending"}});
        }
        return artworkCommand(cmd, fillOwned, expectedPreview);
    }
    function artworkCommand(cmd, fillOwned, expectedPreview) {
        const halfBlock = halfBlockCommands.includes(cmd.type);
        if (halfBlock) {
            try { cmd = captureHalfBlockCommand(cmd); }
            catch (error) { return Promise.resolve({ok:false,changed:false,error:{code:error.code,message:error.message}}); }
            if (cmd.type !== 'interruptHalfBlock' && (pendingDocumentChanges || panel?.chooserOpen() || input?.quarantined() || settingsShell.isOpen() || leavePending || nativeDialogPending)) return Promise.resolve({ok:false,changed:false,error:{code:'INPUT_ROUTE_DISABLED',message:'Half Block input is unavailable'}});
        }
        const fill = cmd.type === "fillColor";
        if (fill) {
            try { cmd = require("./fill-edit").captureFillInput(cmd); }
            catch (error) { return Promise.resolve({ok: false, changed: false, error: {code: error.code, message: error.message}}); }
            if (typeof fillOwned !== "function" || !fillOwned() || pendingDocumentChanges || panel?.chooserOpen() || input?.quarantined()) return Promise.resolve({ok: false, changed: false, error: {code: "INPUT_ROUTE_DISABLED", message: "Fill input is currently unavailable"}});
        }
        const line = lineCommands.includes(cmd.type);
        if (line) {
            try { cmd = captureLineCommand(cmd); }
            catch (error) { return Promise.resolve({ok: false, changed: false, error: {code: error.code, message: error.message}}); }
            if (!cmd.type.startsWith("cancel") && (pendingDocumentChanges || panel?.chooserOpen() || input?.quarantined())) {
                input?.cancelLine();
                return Promise.resolve({ok: false, changed: false, error: {code: "INPUT_ROUTE_DISABLED", message: "Line input is currently unavailable"}});
            }
        } else if (session.snapshot().line?.mode !== 'half-block') input?.cancelLine();
        const freehand = strokeCommands.includes(cmd.type);
        if (freehand) {
            try { cmd = captureStrokeCommand(cmd); }
            catch (error) { return Promise.resolve({ok: false, changed: false, error: {code: error.code, message: error.message}}); }
        }
        // Capture caller-owned Stamp data before an active input stroke drains.
        if (cmd.type === "stampEncoded") {
            try { cmd = require("./stamp-input").captureStampInput(cmd); }
            catch (error) { return Promise.resolve({ok: false, changed: false, error: {code: error.code, message: error.message}}); }
        }
        if (["beginFreehand", "beginColorize", "beginBlink", "beginReplace"].includes(cmd.type) && (pendingDocumentChanges || panel?.chooserOpen() || input?.quarantined())) return Promise.resolve({ok: false, changed: false,
            error: {code: "INPUT_ROUTE_DISABLED", message: "Drawing input is currently unavailable"}});
        if (cmd.type === "stampEncoded" && pendingDocumentChanges) return Promise.resolve({ok: false, changed: false,
            error: {code: "INPUT_ROUTE_DISABLED", message: "Document replacement is pending"}});
        if (panel?.chooserOpen() && documentActions.has(cmd.type)) {
            return Promise.resolve({ok: false, changed: false, error: {code: "INPUT_ROUTE_DISABLED", message: "Close the open chooser before artwork commands"}});
        }
        if (input?.quarantined() && ["typeEncoded", "stampEncoded", "copySelection", "cutSelection", "beginPaste", "selectAll", "beginCopyBlock", "beginMoveBlock", "placePreview"].includes(cmd.type)) {
            const result = {ok: false, changed: false, error: {code: "INPUT_ROUTE_DISABLED", message: "Finish composition and press a fresh artwork key before block commands"}};
            panel.error(`${result.error.code}: ${result.error.message}`); return Promise.resolve(result);
        }
        const epoch = session.snapshot().documentEpoch;
        const feedbackBefore = session.snapshot().inputFeedback.at(-1)?.id || 0;
        const ownedPanel = panel, ownedResources = session.activeResources();
        // Exact selection command fields are part of the session trust boundary.
        const routed = documentChanges.has(cmd.type) ? {confirm, chooseDestination, ...cmd} :
            saveActions.has(cmd.type) ? {chooseDestination, ...cmd} : cmd;
        const dispatch = () => fill ? session.fillArtwork(routed, fillOwned) : session.dispatch(routed, expectedPreview);
        const task = (!freehand && !halfBlock && !line && input?.freehandBusy() ? input.finishFreehand({retireReleased:documentChanges.has(cmd.type) || cmd.type === 'setTypingColors'}).then(dispatch) : dispatch()).then(result => {
            if (!alive()) return result;
            if ((line || fill) && (epoch !== session.snapshot().documentEpoch || panel !== ownedPanel || session.activeResources() !== ownedResources)) return result;
            if (["new", "open", "revert"].includes(cmd.type) && result.ok && !result.canceled && session.snapshot().documentEpoch !== epoch) {
                input?.resetForDocument();
                send("lunaglyph_mcp_document_changed");
            }
            const requested = cmd.type === "open" && typeof cmd.path === "string" ? `${cmd.path}\n` : "";
            // Diagnostic publications already produce their own messages. Never
            // infer command ownership from the latest global feedback record:
            // another queued command may have published before this callback.
            // Enrich Fill wording only when its returned diagnostics uniquely
            // identify an event. Ambiguous identical events retain their own
            // original notices rather than overwriting or duplicating either.
            const diagnostics = result.diagnostics || [];
            const records = diagnostics.length ? session.snapshot().inputFeedback.filter(record => record.id > feedbackBefore &&
                record.originalText === result.originalText && isDeepStrictEqual(record.diagnostics, diagnostics)) : [];
            const record = records.length === 1 ? records[0] : null;
            const diagnosticIndex = record ? record.diagnostics.findIndex(d => d.code.startsWith('FILL_')) : -1;
            const reportFill = message => { if (diagnosticIndex >= 0) panel.error(message, {severity: 'warning', key: `input:${session.snapshot().documentEpoch}:${record.id}:${diagnosticIndex}`}); };
            if (fill && diagnostics.some(d => d.code === "FILL_SKIPPED")) {
                const count = result.diagnostics.find(d => d.code === "FILL_SKIPPED").count;
                reportFill(result.changed ? `Fill applied. ${count} cell(s) could not be represented safely and were left unchanged.` :
                    `Fill: ${count} cell(s) could not be represented safely. Nothing was changed.`);
            }
            else if (fill && result.refused) {
                const code = result.diagnostics?.[0]?.code;
                reportFill(code === "FILL_NOT_REPRESENTABLE" ?
                    "This fill cannot be represented with supported Big5 blocks without changing other artwork. Nothing was changed." :
                    code === "FILL_BLOCK_UNAVAILABLE" ? "The active profile has no supported two-cell full block for this fill. Nothing was changed." :
                    "Fill: ordinary visible text and unsupported shapes are barriers. Click a supported visible-colour region. Artwork unchanged.");
            }
            // A failed drawing operation may also have emitted a retained-work
            // diagnostic. Its distinct underlying failure detail is useful,
            // but a diagnostic-bearing input result is already fully reported.
            else if (!result.ok && !diagnostics.length) panel.error(`${requested}${result.error.code}: ${result.error.message}${result.error.offset === undefined ? "" : ` (byte offset ${result.error.offset})`}`);
            if (result.ok && !result.canceled) reportAnsiSave(result.confirmationSave || result);
            if (result.ok && Object.hasOwn(result, "render") && !result.render?.patch) previewView.commit(result.render, session.snapshot());
            return result;
        });
        pending = Promise.all([pending, task]).then(() => undefined);
        return task;
    }
    async function handleCommand(cmd, fromApi = false) {
        if (!cmd || typeof cmd.type !== "string") return;
        if (resizeOwner) {
            if (cmd.type !== "close") return;
            resizeDialog.close(false);
        }
        if (settingsCommand(cmd)) return;
        if (settingsShell.isOpen()) return;
        const epoch = session.snapshot().documentEpoch;
        if (selectionStarts.has(cmd.type) && !selectionStartAllowed()) return;
        await input?.finishFreehand({retireReleased:documentChanges.has(cmd.type)});
        if (panel?.colourDialogOpen() && (saveActions.has(cmd.type) || ["open", "revert", "exportPng"].includes(cmd.type))) return;
        if (selectionStarts.has(cmd.type) && (epoch !== session.snapshot().documentEpoch || !selectionStartAllowed())) return;
        if (floatingActions.includes(cmd.type) && epoch !== session.snapshot().documentEpoch) return;
        if (cmd.type === "showResizeCanvas") {
            const status = session.snapshot();
            if (epoch !== status.documentEpoch || !resizeAllowed(status) || ordinaryFormFocused(document.activeElement)) return;
            resizeOwner = {epoch, state: status.state};
            resizeDialog.open(status.state.columns, status.state.rows);
            return;
        }
        if (["undo", "redo", "copySelection", "cutSelection", "beginPaste", "selectAll"].includes(cmd.type) &&
            (ordinaryFormFocused(document.activeElement) || input?.quarantined())) return;
        if (["undo", "redo", "copySelection", "cutSelection", "beginPaste", "selectAll"].includes(cmd.type)) input?.resetForShortcut();
        if (["zoomIn", "zoomOut", "actualSize"].includes(cmd.type)) return controls[cmd.type]();
        if (saveActions.has(cmd.type) && epoch !== session.snapshot().documentEpoch) return;
        if (cmd.type === "exportPng") {
            const destination = await nativeDialog(() => remote.dialog.showSaveDialog(win, {defaultPath: "Artwork.png", filters: [{name: "PNG", extensions: ["png"]}]}));
            if (destination.canceled) return;
            const result = await command(cmd);
            if (result.ok) {
                try {
                if (path.extname(destination.filePath).toLowerCase() !== ".png" || destination.filePath === session.snapshot().sourcePath || destination.filePath === session.snapshot().savePath) throw Error("PNG export requires a separate .png destination");
                    const saved = await writePng({destination: destination.filePath, bytes: result.bytes});
                    if (saved.cleanupError) panel.error(`PNG saved, but temporary file cleanup failed: ${saved.cleanupError.message}`, {severity: 'warning'});
                } catch (error) {
                    panel.error(`PNG export failed: ${error.message}${error.cleanupError ? `; temporary file cleanup failed: ${error.cleanupError.message}` : ""}`);
                }
            }
            return;
        }
        const result = await command(!fromApi && (documentChanges.has(cmd.type) || saveActions.has(cmd.type)) ?
            {...cmd, confirmOverwrite} : cmd);
        if (cmd.type === "close" && result.closed) {
            // Keep this window authorized until captured navigation is durable.
            // Closing the document first prevents new artist navigation meanwhile.
            await retiredBankWrites; await bankNavigation?.writesIdle();
            await personalLifecycle?.idle(); personalLifecycle?.retire();
            notificationView.dispose();
            statusView.dispose();
            stopped = true; queued.length = 0;
            if (!fromApi) send("big5_close_ready");
        }
        else if (cmd.type === 'close') send('big5_close_canceled');
        return result;
    }
    let painted;
    try { painted = await renderer.render(session.snapshot().state); }
    catch (error) { notificationView.dispose(); statusView.dispose(); throw error; }
    if (!alive()) { notificationView.dispose(); statusView.dispose(); return; }
    const resizeDialog = createResizeDialog({document, suppressKeyRepeat: key => input?.suppressKeyRepeats([key]),
        async onApply(columns, rows) {
            const status = session.snapshot();
            if (!resizeAllowed(status) || resizeOwner?.epoch !== status.documentEpoch || resizeOwner.state !== status.state) {
                return {ok: false, error: {message: "Artwork changed or is busy. Close this dialog and try again."}};
            }
            if (columns === status.state.columns && rows === status.state.rows) return {ok: true};
            return command({type: "resizeCanvas", columns, rows});
        },
        onOpenChange(open, restoreFocus) {
            if (!open) resizeOwner = null;
            if (!alive()) return;
            if (restoreFocus) input?.focus();
            refreshToolControls();
            send("big5_form_focus", {focused: ordinaryFormFocused(document.activeElement), resizeOpen: open});
        }
    });
    return {activate() {
        statusView.update(session.snapshot());
        refreshPanel(session.snapshot()); previewView.commit(painted, session.snapshot());
        const disposeWorkspaceZoom = bindWorkspaceZoom({document, viewport: elements.viewport,
            canHandle: () => alive() && !setupChoosing && !resizeOwner && !settingsShell.isOpen() && !panel?.chooserOpen() &&
                !nativeDialogPending && !leavePending && !pendingDocumentChanges && !input?.interactionBusy() &&
                (!formFocused(document.activeElement) || input?.ownsFocus(document.activeElement)),
            onCommand: type => handleCommand({type})});
        elements.canvas_container.addEventListener("wheel", referenceWheel, {passive: false});
        input = bindInput({element: elements.canvas_container, snapshot: session.snapshot, command,
            getBrushSize: () => drawBrushSize,
             getHalfBlockChoice: () => panel?.captureHalfBlockChoice(), getShapeHalfBlockChoice: () => panel?.captureShapeHalfBlockChoice(), previewHalfBlock, clearHalfBlockPreview,
             previewBlocksPath: blocksPathView.show, clearBlocksPath: blocksPathView.clear,
            hoverArtwork: (cell, status) => {
                if (!cell) { panel?.updateHover(null); return; }
                const unit = require("./model").unitAt(status.state, cell.x, cell.y), attrs = status.state.cells[cell.y * status.state.columns + cell.x];
                const owner = unit.y * status.state.columns + unit.x;
                panel?.updateHover({bytes: [...unit.bytes], fg: attrs.fg, bg: attrs.bg,
                    attrs: Array.from({length: unit.width}, (_, i) => { const {fg, bg} = status.state.cells[owner + i]; return {fg, bg}; })});
            },
            getTool: () => panel?.getTool() || "select", getStampChoice: () => panel?.getStampChoice(), getDrawingChoice: () => panel?.getDrawingChoice(), getColorizeChoice: () => panel?.getColorizeChoice(), getReplaceChoice: () => panel?.getReplaceChoice(),
            getRectangleFill: () => panel?.getRectangleFill() || "outline",
            getEllipseFill: () => panel?.getEllipseFill() || "outline",
             captureLineOwner: () => {
                const ownedPanel = panel, resources = session.activeResources();
                return () => panel === ownedPanel && session.activeResources() === resources;
            },
            cancelEyedropper: () => panel?.cancelEyedropper(),
            openAttributePicker: () => panel?.openAttributePicker(),
            onDrawingShortcut: (...action) => panel?.drawingShortcut(...action),
            captureSample: () => {
                const ownedPanel = panel, resources = session.activeResources(), status = session.snapshot(), accept = ownedPanel?.captureSample();
                if (!accept) return null;
                return (cell, admitted) => session.sampleArtwork({...cell, documentEpoch: status.documentEpoch, profileHash: status.state.profileHash}, sample =>
                    alive() && !pendingDocumentChanges && !input.quarantined() && panel === ownedPanel && session.activeResources() === resources && admitted() && accept(sample));
            },
            captureFill: intent => {
                const ownedPanel = panel, resources = session.activeResources(), status = session.snapshot(), choice = ownedPanel?.captureFill(intent);
                if (!choice) return null;
                return (point, admitted) => command({type: "fillColor", ...point, color: choice.color, profileHash: choice.profileHash, documentEpoch: status.documentEpoch}, () =>
                    alive() && !pendingDocumentChanges && !input.quarantined() && panel === ownedPanel && session.activeResources() === resources && session.snapshot().state === status.state && admitted() && choice.allowed());
            },
            getBankSlot: index => panel?.getBankSlot(index), selectNamedBank: index => panel?.selectNamedBank(index),
            pendingSelectionStart: () => selectionStartPending,
            artworkInputBlocked: () => !alive() || !!resizeOwner || settingsShell.isOpen() || !!selectionStartPending || nativeDialogPending > 0 || leavePending > 0 || pendingDocumentChanges > 0 || !!panel?.chooserOpen() || !!panel?.toolChangeBusy()});
        if (new URLSearchParams(location.search).get("diagnoseSelection") === "1") {
            trace = require("./selection-trace").createSelectionTrace({enabled: true, element: elements.canvas_container, outline,
                eligible: event => {
                    const status = session.snapshot();
                    return !input.quarantined() && !status.preview && !status.closed && !status.blockedReasons.length &&
                        !!require("./input").cellFromPointer(event, elements.canvas_container, status.state);
                }, emit: report => send("big5_selection_trace", {report})});
            trace.publication(session.snapshot());
        }
        const focus = () => { if (alive()) { refreshToolControls(); send("big5_form_focus", {focused: ordinaryFormFocused(document.activeElement)}); } };
        const blur = () => queueMicrotask(focus);
        document.addEventListener("focusin", focus); document.addEventListener("focusout", blur);
        window.addEventListener("unload", () => {
              resizeDialog.dispose();
             elements.canvas_container.removeEventListener("wheel", referenceWheel);
             disposeWorkspaceZoom(); disposeBlink(); halfBlockView?.dispose(); halfBlockShapeView?.dispose(); trace?.dispose(); bankNavigation?.dispose(); personalLifecycle?.retire(); panel?.dispose(); input.dispose(); blocksPathView.dispose(); previewView.dispose(); document.removeEventListener("focusin", focus); document.removeEventListener("focusout", blur); window.removeEventListener("blur", invalidateLeave);
        }, {once: true});
        const localDrawing = createDrawingApi();
        return {session, command, controls, view, handleCommand, handleReferenceAction, setDrawingGrid, togglePreview, localDrawing,
             refreshToolControls, notify: notifier.push, finishFreehand: options => input.finishFreehand(options),
            isResizeOpen: () => !!resizeOwner,
            openFavoritesManager: () => panel?.openFavoritesManager(),
            settingsAllowed: () => !resizeOwner && !leavePending && !nativeDialogPending && !selectionStartPending && !panel?.chooserOpen() && !panel?.toolChangeBusy() && !input.interactionBusy(), focusArtwork: () => input.focus(),
             nativeContext: type => {
                 const status = session.snapshot(), floating = floatingActions.includes(type);
                  if (saveActions.has(type)) return {documentEpoch: status.documentEpoch,
                     authorized: !status.closed && !status.saving && !status.blockedReasons.length &&
                          !nativeDialogPending && !panel?.colourDialogOpen()};
                 return {documentEpoch: status.documentEpoch, previewId: floating ? status.preview?.id : undefined,
                    authorized: !ordinaryFormFocused(document.activeElement) && !input.quarantined() && (!floating || !!status.preview) &&
                    (!selectionStarts.has(type) || selectionStartAllowed()) && (type !== "showResizeCanvas" || resizeAllowed())};
            },
             idle: async () => { await delivery; await input.idle(); await panel?.idle(); await pending; await halfBlockView?.idle(); await halfBlockShapeView?.idle(); await blocksPathView.idle(); await retiredBankWrites; await bankNavigation?.idle(); await personalClient?.idle(); }};
    }};

    function createDrawingApi() {
        const {createLocalDrawing, localPath} = require("./local-drawing");
        const {createControlAccess} = require("./local-drawing-controls");
        const {fail} = require("./util");
        const invoke = createLocalDrawing({
            session, command, lifecycle: cmd => handleCommand(cmd, true),
            stateOfControls: () => ({tool: panel?.getTool(), brushSize: drawBrushSize,
                drawing: panel?.getDrawingChoice(), rectangleFill: panel?.getRectangleFill(), ellipseFill: panel?.getEllipseFill(),
                drawingGrid: activeGrid?.id ?? null, reference: {loaded: referenceLoaded, shown: referenceShown, opacity: referenceOpacity}}),
            operateControls: createControlAccess(document),
            gesture: args => input.drawGesture(args),
            async viewAction(action, args) {
                if (["zoomIn", "zoomOut", "actualSize"].includes(action)) await controls[action]();
                else if (action === "setDrawingGrid") {
                    const preset = drawingGridPresets.find(entry => entry.id === args.presetId);
                    if (!preset && args.presetId !== null) fail("INVALID_ACTION", "Unknown drawing grid preset");
                    drawingGrid.setPreset(preset ?? null); activeGrid = preset ?? null;
                    send("lunaglyph_mcp_grid", {presetId: activeGrid?.id ?? null});
                } else if (action === "referenceOpen") loadReference(localPath(args.path));
                else if (action === "referenceVisible") {
                    if (typeof args.shown !== "boolean") fail("INVALID_ACTION", "Supply shown as a boolean");
                    referenceShown = referenceLoaded && args.shown; publishReferenceState();
                } else if (action === "referenceOpacity") {
                    if (!Number.isInteger(args.opacity) || args.opacity < 0 || args.opacity > 100) fail("INVALID_ACTION", "Opacity is an integer from 0 to 100");
                    setReferenceOpacity(args.opacity);
                } else if (["increaseReferenceOpacity", "decreaseReferenceOpacity"].includes(action)) await handleReferenceAction(action);
                else if (action === "showSettings") return {ok: await settingsShell.open()};
                else if (action === "sourceCode") return {ok: true, url: "https://github.com/n2tr0n/lunaglyph"};
                else if (action === "artistGuide") return {ok: true, path: path.join(remote.app.isPackaged ? process.resourcesPath : remote.app.getAppPath(), "docs", "user-guide.md")};
                else fail("INVALID_ACTION", "Unknown editor action");
                return {ok: true};
            }
        });
        return async (tool, args) => {
            if (tool === "canvas") return invoke(tool, args);
            const status = session.snapshot();
            const control = tool === "controls";
            if (control && !args.id) return invoke(tool, args);
            if (apiBusy || input.interactionBusy() || input.quarantined() || nativeDialogPending || status.saving ||
                leavePending || pendingDocumentChanges || panel?.toolChangeBusy() ||
                (!control && (resizeOwner || settingsShell.isOpen() || panel?.chooserOpen() || panel?.attributePickerOpen()))) {
                fail("EDITOR_BUSY", "Finish the current gesture or dialog and retry");
            }
            apiBusy = true;
            try {
                await pending;
                const result = await invoke(tool, args);
                await input.idle();
                await panel?.idle();
                await settingsShell.idle();
                await pending;
                return result;
            } finally { apiBusy = false; }
        };
    }
}
window.addEventListener("DOMContentLoaded", () => boot().catch(error => showSetupError(error.message)), {once: true});
module.exports = {ready};
