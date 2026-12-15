const { join } = require("node:path");
const { isDeepStrictEqual } = require("node:util");
const { importAnsi, MAX_ANSI_BYTES } = require("../../app/big5/import");
const { createProjectIO } = require("../../app/big5/project-io");
const { loadResourceBundle } = require("../../app/big5/resource-bundle");
const { hash, readBounded } = require("../../app/big5/util");
const { firstAnsiGridDifference } = require("../ansi-grid.cjs");

async function openCorpusEditor() {
    const defaults = await loadResourceBundle(join(__dirname, "../../app/big5/data/private-slots-default-config.json"));
    const { profile, rendering } = defaults;
    const io = createProjectIO();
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

module.exports = { openCorpusEditor };
