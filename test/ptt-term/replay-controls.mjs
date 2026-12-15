const han = "\xa4\xa4";
const csi = "\x1b[";

export function controlInputs() {
    const beforeScroll = `T${csi}2;1HN${csi}24;80HZ`;
    const layout = [
        `A${han}B`, `${csi}2;79H${han}`, `${csi}3;80HZ${csi}3;80H${han}`,
        `${csi}5;1HQ\nL\rC`, `${csi}7;1HXYZ${csi}7;2H${csi}K`,
        `${csi}8;1HOLD${csi}8;1H${csi}J`
    ].join("");
    const attributes = `${csi}1;5;31;44m\xa4${csi}0;32;41m\xa4${csi}0mS${csi}5;33;46m?`;
    return [
        { bytes: Buffer.from(layout, "latin1"), checkpoints: [{ name: "layout", offset: layout.length }] },
        { bytes: Buffer.from(beforeScroll + han, "latin1"), checkpoints: [
            { name: "before-scroll", offset: beforeScroll.length },
            { name: "after-scroll", offset: beforeScroll.length + han.length }
        ] },
        { bytes: Buffer.from(attributes, "latin1"), checkpoints: [{ name: "attributes", offset: attributes.length }] }
    ];
}
