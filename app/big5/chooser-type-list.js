let nextListId = 0;

function createChooserTypeList({parent, el, onPreview, onSelect}) {
    const heading = el("h3", "Type", parent);
    const list = el("div", undefined, parent);
    list.dataset.typeList = "";
    list.dataset.focusKey = "type-list";
    list.id = `big5-type-list-${++nextListId}`;
    list.tabIndex = 0;
    list.setAttribute("role", "listbox");
    let options = [], selected = 0, active = 0, previewing = false;
    let banks = false, disabled = false;

    function highlight(index, scroll = false, showPreview = false) {
        options[active]?.node.removeAttribute("data-active");
        active = index;
        const {item, node} = options[index];
        node.dataset.active = "";
        list.setAttribute("aria-activedescendant", node.id);
        if (scroll) {
            const heading = node.parentElement.firstElementChild;
            const inset = heading?.hasAttribute("data-type-heading") ? heading.offsetHeight : 0;
            const end = node.offsetTop + node.offsetHeight;
            if (node.offsetTop < list.scrollTop + inset) list.scrollTop = node.offsetTop - inset;
            else if (end > list.scrollTop + list.clientHeight) list.scrollTop = end - list.clientHeight;
        }
        previewing = showPreview && !banks;
        onPreview(previewing ? item : null);
    }

    function resetPreview() {
        if (!previewing && active === selected) return false;
        highlight(selected, document.activeElement === list);
        return true;
    }

    function choose(index) {
        if (disabled) return;
        const changed = index !== selected;
        if (!changed) resetPreview();
        if (changed || !banks) onSelect(options[index].item.id);
    }

    list.onkeydown = event => {
        if (disabled || !options.length) return;
        if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            const index = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 :
                Math.max(0, Math.min(options.length - 1, active + (event.key === "ArrowDown" ? 1 : -1)));
            highlight(index, true, true);
        } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!event.repeat) choose(active);
        }
    };
    list.onpointerleave = event => {
        if (previewing && event.pointerType !== "touch") resetPreview();
    };
    list.onblur = resetPreview;

    function setOptions(items, value, personal) {
        const rebuilt = items.length !== options.length || items.some((item, index) => {
            const previous = options[index].item;
            return item.id !== previous.id || item.label !== previous.label || item.section !== previous.section;
        });
        const previousSelection = options[selected]?.item.id;
        banks = personal;
        heading.textContent = banks ? "Banks" : "Type";
        list.setAttribute("aria-label", heading.textContent);
        if (rebuilt) {
            list.replaceChildren();
            let section, group = list;
            options = items.map((item, index) => {
                if (item.section !== section) {
                    section = item.section;
                    group = el("div", undefined, list);
                    group.setAttribute("role", "group");
                    group.setAttribute("aria-label", section);
                    const label = el("div", section, group);
                    label.dataset.typeHeading = "";
                    label.setAttribute("aria-hidden", "true");
                }
                const node = el("div", item.label, group);
                node.dataset.typeOption = item.id;
                node.id = `${list.id}-${index}`;
                node.setAttribute("role", "option");
                node.onpointerenter = event => {
                    if (!disabled && !banks && event.pointerType !== "touch") highlight(index, false, true);
                };
                node.onmousedown = event => {
                    event.preventDefault();
                    if (!disabled) list.focus({preventScroll: true});
                };
                node.onclick = () => choose(index);
                return {item, node};
            });
        }
        selected = Math.max(0, items.findIndex(item => item.id === value));
        for (const [index, {node}] of options.entries()) node.setAttribute("aria-selected", String(index === selected));
        highlight(selected, rebuilt || previousSelection !== value);
    }

    function setDisabled(value) {
        disabled = value;
        list.tabIndex = value ? -1 : 0;
        list.setAttribute("aria-disabled", String(value));
    }

    return {resetPreview, setOptions, setDisabled};
}

module.exports = {createChooserTypeList};
