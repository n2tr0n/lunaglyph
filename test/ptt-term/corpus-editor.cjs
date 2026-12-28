const { join } = require("node:path");
const { isDeepStrictEqual } = require("node:util");
const { importAnsi, MAX_ANSI_BYTES } = require("../../app/big5/import");
const { createAnsiIO } = require("../../app/big5/ansi-io");
const { loadResourceBundle } = require("../../app/big5/resource-bundle");
const { hash, readBounded } = require("../../app/big5/util");
const { firstAnsiGridDifference } = require("../ansi-grid.cjs");
const { isRetiredPrivatePair } = require("../../app/big5/supplement-policy");

async function openCorpusEditor() {
    const defaults = await loadResourceBundle(join(__dirname, "../../app/big5/data/private-slots-default-config.json"));
    const { profile, rendering } = defaults;
    const io = createAnsiIO();
    async function open(file) {
        return importAnsi(await readBounded(file, MAX_ANSI_BYTES), profile, rendering);
    }
    return {
        resources: { profile: profile.id, profileHash: profile.fingerprint, rendering },
        async roundTrip(source, destination, expectedSourceHash) {
            let stage = "import", before, saved;
            try {
                before = await open(source);
                if (before.source.sha256 !== expectedSourceHash ||
                    hash(Buffer.from(before.source.bytesBase64, "base64")) !== expectedSourceHash) {
                    return { stage, code: "SOURCE_BYTES", dimensions: [before.columns, before.rows] };
                }
                stage = "save";
                saved = await io.saveAnsi({ state: before, defaults, destination });
                stage = "reopen";
                const after = await open(destination);
                if (after.source.sha256 !== saved.sha256) return { stage, code: "SAVED_BYTES", saved: saved.sha256 };
                const dimensions = [before.columns, before.rows];
                const reopened = [after.columns, after.rows];
                const different = firstAnsiGridDifference(before.cells, after.cells, before.columns);
                if (!isDeepStrictEqual(dimensions, reopened) || different !== -1) {
                    return { stage, code: "GRID_MISMATCH", saved: saved.sha256, dimensions, reopened,
                        first: different < 0 ? null : { index: different, original: before.cells[different], saved: after.cells[different] } };
                }
                return { stage: "complete", dimensions, saved: saved.sha256 };
            } catch (error) {
                return { stage, code: error.code ?? "UNEXPECTED", offset: error.offset, message: error.message,
                    diagnostics: before?.source.diagnostics, saved: saved?.sha256 };
            }
        }
    };
}

async function openDrawingAudit() {
    const { profile, rendering, renderer } = await loadResourceBundle(join(__dirname, "../../app/big5/data/private-slots-default-config.json"));
    return {
        inventory: profile.entries().map(entry => ({
            hex: Buffer.from(entry.bytes).toString("hex").toUpperCase(), ch: entry.unicode,
            retiredPrivate: isRetiredPrivatePair(entry), ...renderer.glyphStatus(entry.bytes)
        })),
        resources: { profile: profile.id, profileHash: profile.fingerprint, rendering },
        async fixture(encoded, captureCells, smoothAnsiArt = false) {
            let stage = "import";
            try {
                const state = importAnsi(Buffer.from(encoded, "base64"), profile, rendering);
                stage = "render";
                renderer.setDisplay({smoothAnsiArt, smoothText: true});
                const visible = `data:image/png;base64,${Buffer.from(await renderer.exportPng(state)).toString("base64")}`;
                const frame = await renderer.render(state);
                let hidden;
                if (frame.hasBlink) {
                    const canvas = document.createElement("canvas");
                    canvas.width = frame.width;
                    canvas.height = frame.height;
                    const ctx = canvas.getContext("2d");
                    for (let row = 0; row < state.rows; row += frame.bandRows) {
                        const band = frame.paintBand ? frame.paintBand(row).hidden : frame.hiddenCanvases[row / frame.bandRows];
                        ctx.drawImage(band, 0, row * rendering.cellHeight);
                    }
                    hidden = canvas.toDataURL();
                }
                const cells = captureCells ? Array.from({ length: state.rows }, (_, row) =>
                    state.cells.slice(row * state.columns, (row + 1) * state.columns)) : undefined;
                return { visible, hidden, columns: state.columns, rows: state.rows, diagnostics: state.source.diagnostics, cells };
            } catch (error) {
                if (!error.code || (stage === "render" && error.code !== "MISSING_GLYPH")) throw error;
                return { stage, code: error.code, offset: error.offset };
            } finally {
                renderer.setDisplay({smoothAnsiArt: false, smoothText: true});
            }
        },
        async capture(encoded, placements, entries, status) {
            if (status === "unmapped") {
                return { refusals: entries.map(hex => {
                    try {
                        importAnsi(Buffer.from(hex, "hex"), profile, rendering);
                    } catch (error) {
                        return error.code;
                    }
                    throw new Error(`Editor accepted unmapped pair ${hex}`);
                }) };
            }
            const state = importAnsi(Buffer.from(encoded, "base64"), profile, rendering);
            const cells = placements.map(({ row, column, width }) => {
                const start = row * state.columns + column;
                return state.cells.slice(start, start + width).map(({ owner, ...cell }) =>
                    ({ ...cell, owner: owner - start }));
            });
            const visible = status === "visible"
                ? `data:image/png;base64,${Buffer.from(await renderer.exportPng(state)).toString("base64")}` : null;
            return { cells, visible };
        }
    };
}

module.exports = { openCorpusEditor, openDrawingAudit };
