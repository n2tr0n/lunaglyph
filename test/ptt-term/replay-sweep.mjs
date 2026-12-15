import { inkByHalf } from "./replay-pixels.mjs";

const pairsPerRow = 19;
// The client can draw ink outside a glyph's row. Leave a full guard row.
export const sweepPageSize = pairsPerRow * 12;
const hex = pair => pair.toString(16).toUpperCase().padStart(4, "0");

export function sweepInventory(table) {
    const entries = [];
    for (const [pair, codePoint] of table.entries()) {
        if (!codePoint) continue;
        const lead = pair >> 8;
        const trail = pair & 255;
        const validTrail = (trail >= 0x40 && trail <= 0x7e) || (trail >= 0xa1 && trail <= 0xfe);
        if (lead < 0x81 || lead > 0xfe || !validTrail) {
            throw new Error(`Mapped slot ${hex(pair)} is outside Big5 pair syntax`);
        }
        entries.push([pair, String.fromCharCode(codePoint)]);
    }
    if (!entries.length) throw new Error("The Big5-UAO table contains no mapped pairs");
    return entries;
}

export function makeSweepPage(entries) {
    if (!entries.length || entries.length > sweepPageSize) throw new Error("Invalid sweep page size");
    const bytes = [];
    const expected = entries.map(([pair, ch], index) => {
        const row = 2 * Math.floor(index / pairsPerRow);
        const column = (index % pairsPerRow) * 4 + 1;
        const offset = bytes.length + 1;
        bytes.push(0x20, pair >> 8, pair & 255, 0x20);
        if (index === entries.length - 1) {
            bytes.push(13, 10);
        } else if (index % pairsPerRow === pairsPerRow - 1) {
            bytes.push(13, 10, 13, 10);
        }
        return { pair: hex(pair), ch, row, column, offsets: [offset, offset + 1], colors: [[7, 0], [7, 0]] };
    });
    return { bytes: Uint8Array.from(bytes), expected };
}

export function classifySweepTile(tile, blank, placeholders, cellWidth, ch) {
    const ink = inkByHalf(tile, blank, cellWidth);
    if (!ink.some(Boolean)) return { inkByHalf: ink, appearance: "blank", placeholderMatches: [] };
    const matches = Object.entries(placeholders)
        .filter(([name, pixels]) => !(name === "replacement" && ch === "\ufffd") &&
            !inkByHalf(tile, pixels, cellWidth).some(Boolean))
        .map(([name]) => name);
    return { inkByHalf: ink, appearance: matches.length ? "suspected-placeholder" : "visible",
        placeholderMatches: matches };
}
