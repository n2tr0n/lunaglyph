function openChooser(root = document) {
    const chooser = root.querySelector("[data-chooser]");
    if (!chooser) throw new Error("Missing character chooser");
    if (!chooser.hidden) return chooser;
    const labels = [...root.querySelectorAll("[data-slot-label]")];
    if (!labels.length) throw new Error("Missing character slot label");
    const label = labels.find(candidate => !candidate.disabled && !candidate.closest("[hidden]"));
    if (!label) throw new Error("Character slot labels are disabled or hidden");
    label.click();
    // beforeOpen may legitimately wait for a stroke; callers retain their real
    // delayed-opening and stale-document assertions after releasing that gate.
    return chooser;
}

function openManager(root = document) {
    openChooser(root);
    const manager = root.querySelector("#big5-personal-manage");
    if (!manager) throw new Error("Missing personal-bank manager entry");
    if (manager.disabled || manager.closest("[hidden]")) throw new Error("Personal-bank manager entry is disabled or hidden");
    manager.click();
}

module.exports = {openChooser, openManager};
