const {GRID_LIMITS, validateDimensions} = require("./model");

function createResizeDialog({document, onApply, onOpenChange, suppressKeyRepeat}) {
    const dialog = document.createElement("dialog");
    dialog.id = "big5-resize-dialog";
    dialog.setAttribute("aria-labelledby", "big5-resize-title");
    const form = document.createElement("form");
    const title = document.createElement("h2");
    title.id = "big5-resize-title";
    title.textContent = "Set Canvas Size";
    form.append(title);

    function field(name, labelText) {
        const label = document.createElement("label");
        label.textContent = labelText;
        const input = document.createElement("input");
        input.name = name;
        input.inputMode = "numeric";
        input.autocomplete = "off";
        input.spellcheck = false;
        label.append(input);
        form.append(label);
        return input;
    }
    const columns = field("columns", "Columns");
    const rows = field("rows", "Rows");
    columns.autofocus = true;
    const limits = document.createElement("p");
    limits.textContent = `Up to ${GRID_LIMITS.columns} columns and ${GRID_LIMITS.rows} rows.`;
    const error = document.createElement("p");
    error.setAttribute("role", "alert");
    const buttons = document.createElement("footer");
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    const apply = document.createElement("button");
    apply.type = "submit";
    apply.textContent = "Resize";
    buttons.append(cancel, apply);
    form.append(limits, error, buttons);
    dialog.append(form);
    document.body.append(dialog);

    let submitting = false, showing = false;
    function finishClose(restoreFocus) {
        if (!showing) return;
        showing = false;
        onOpenChange(false, restoreFocus);
    }
    function close(restoreFocus = true) {
        if (dialog.open) dialog.close();
        finishClose(restoreFocus);
    }
    function setSubmitting(value) {
        submitting = value;
        for (const input of [columns, rows, cancel, apply]) input.disabled = value;
    }
    cancel.onclick = () => close();
    function cancelDialog(event) {
        event.preventDefault();
        if (!submitting && !event.repeat) close();
    }
    dialog.addEventListener("keydown", event => {
        if (event.isComposing) return;
        if (event.key !== "Escape" && event.key !== "Enter") return;
        // The artwork listener must not consume the repeat guard on this press.
        event.stopPropagation();
        suppressKeyRepeat(event.code || event.key);
        if (event.key === "Escape") {
            cancelDialog(event);
        } else {
            if (event.repeat || submitting) event.preventDefault();
            else if (event.target === columns || event.target === rows) {
                event.preventDefault();
                form.requestSubmit();
            }
        }
    });
    dialog.addEventListener("cancel", cancelDialog);
    dialog.addEventListener("close", () => { if (!dialog.open) finishClose(true); });
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (!dialog.open || submitting) return;
        const number = input => /^\d+$/.test(input.value.trim()) ? Number(input.value) : NaN;
        const width = number(columns), height = number(rows);
        try { validateDimensions(width, height); }
        catch {
            error.textContent = `Enter whole numbers: 1–${GRID_LIMITS.columns} columns and 1–${GRID_LIMITS.rows} rows.`;
            return;
        }
        error.textContent = "";
        setSubmitting(true);
        try {
            const result = await onApply(width, height);
            if (result.ok) close();
            else if (dialog.open) error.textContent = result.error.message;
        } catch (failure) {
            if (dialog.open) error.textContent = failure.message;
        } finally {
            setSubmitting(false);
            if (dialog.open) columns.focus();
        }
    });
    return {
        open(width, height) {
            if (dialog.open || submitting) return;
            columns.value = width;
            rows.value = height;
            error.textContent = "";
            dialog.showModal();
            showing = true;
            columns.select();
            onOpenChange(true, false);
        },
        close,
        dispose() { dialog.remove(); }
    };
}

module.exports = {createResizeDialog};
