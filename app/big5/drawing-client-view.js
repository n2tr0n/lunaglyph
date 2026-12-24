function createDrawingClientView({document, copyText, stopSharing, focusArtwork}) {
    const dialog = document.createElement("dialog");
    dialog.id = "drawing-client-dialog";
    dialog.dataset.drawingClientLocal = "";
    dialog.setAttribute("aria-labelledby", "drawing-client-title");
    dialog.innerHTML = `
        <h2 id="drawing-client-title">Connect an AI drawing client</h2>
        <p><strong>Drawing:</strong> <span id="drawing-client-name"></span></p>
        <p><strong>Status:</strong> <span id="drawing-client-status" role="status"></span></p>
        <p id="drawing-client-instructions">Copy the connection settings into your AI client’s MCP settings. This lets it edit the drawing shown above.</p>
        <details id="drawing-client-details">
            <summary>Connection details</summary>
            <p><strong>Session ID:</strong> <code id="drawing-client-session-id"></code></p>
        </details>
        <p id="drawing-client-feedback" role="status"></p>
        <footer>
            <button type="button" id="drawing-client-copy">Copy connection settings</button>
            <button type="button" id="drawing-client-close" autofocus>Close</button>
            <button type="button" id="drawing-client-stop">Stop sharing</button>
        </footer>`;
    document.body.append(dialog);
    const find = name => dialog.querySelector(`#drawing-client-${name}`);
    const name = find("name"), status = find("status"), instructions = find("instructions");
    const details = find("details"), sessionId = find("session-id"), feedback = find("feedback");
    const copy = find("copy"), close = find("close"), stop = find("stop");
    const indicator = document.createElement("button");
    indicator.id = "drawing-client-indicator";
    indicator.type = "button";
    indicator.dataset.drawingClientLocal = "";
    indicator.textContent = "Sharing";
    indicator.hidden = true;
    document.getElementById("statusbar").append(indicator);

    let state, stopping = false;
    function open() {
        if (!dialog.open) {
            details.open = false;
            dialog.show();
        }
    }
    indicator.onclick = open;
    function dismiss() {
        const restoreFocus = dialog.contains(document.activeElement);
        dialog.close();
        if (restoreFocus) focusArtwork();
    }
    close.onclick = dismiss;
    dialog.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            dismiss();
        }
    });
    copy.onclick = async () => {
        if (!state?.settings) return;
        try {
            await copyText(JSON.stringify(state.settings, null, 2));
            feedback.textContent = "Connection settings copied.";
        } catch {
            feedback.textContent = "Could not copy the connection settings. Try again.";
        }
    };
    stop.onclick = async () => {
        if (stopping || !state?.sessionId) return;
        stopping = true;
        stop.disabled = true;
        try {
            const result = await stopSharing(state.sessionId);
            if (!result.ok) feedback.textContent = result.message;
        } catch {
            feedback.textContent = "Could not stop sharing. Try again.";
        } finally {
            stopping = false;
            stop.disabled = !state?.canStop;
        }
    };

    return {
        publish(next) {
            const active = !!next.sessionId;
            if (state?.phase !== next.phase || next.show) feedback.textContent = "";
            state = next;
            name.textContent = next.name;
            const labels = {starting: "Starting…", waiting: "Waiting for a client", connected: "Connected",
                stopped: "Sharing stopped", error: "Could not start sharing"};
            status.textContent = labels[next.phase];
            instructions.hidden = !active;
            details.hidden = !active;
            sessionId.textContent = next.sessionId ?? "";
            if (next.error) feedback.textContent = next.error;
            copy.disabled = !active;
            stop.disabled = stopping || !next.canStop;
            indicator.hidden = !active;
            indicator.setAttribute("aria-label", `Sharing — ${status.textContent}. Show connection details`);
            if (next.show) open();
        }
    };
}

module.exports = {createDrawingClientView};
