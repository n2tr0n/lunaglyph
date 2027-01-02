const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const UPNG = require("upng-js");
const {assessCorpus} = require("../../scripts/big5-corpus");
const {verifySnapshot} = require("../../scripts/big5-compare");
const {importAnsi} = require("../../app/big5/import");
const {parseJson,readBounded,hash} = require("../../app/big5/util");
const electron45Approval = require("./fixtures/approved-electron-45.8.3.json");

// The approved runtime update replaces only the reviewed pixel hashes.
// The original manifest still defines inputs, geometry and exclusions.
async function verify({acceptancePath, manifestPath=path.resolve(".local-corpus/intake-manifest.json"), intakeRoot=path.resolve(".local-corpus/intake"), ...bundle}) {
    const historicalApproval = await readBounded(acceptancePath,1024*1024);
    assert.equal(hash(historicalApproval), electron45Approval.previousAcceptanceSha256, "Original artwork approval changed");
    const approved = parseJson(historicalApproval,1024*1024);
    assert.equal(approved.version,1);assert.equal(approved.id,"p1a-canvas-clipped-v1");
    assert.equal(approved.fixtures.length,31);
    const expected = new Map(approved.fixtures.map(row=>[row.id,row]));assert.equal(expected.size,31);
    for(let i=1;i<=31;i++) {
        const row=expected.get(`B5-${String(i).padStart(4,"0")}`);
        assert.equal(row?.review?.accepted,true);assert.ok(row.review.note.trim());
    }
    const reviewedIds = approved.fixtures.filter(row => row.status !== "blocked").map(row => row.id).sort();
    assert.deepEqual(Object.keys(electron45Approval.rgbaSha256ById).sort(), reviewedIds);
    const scratch=await fs.mkdtemp("/tmp/opencode/draw-blink-corpus-");
    const report=await assessCorpus({...bundle,manifestPath,intakeRoot,out:path.join(scratch,"assessment")});
    const manifest=parseJson(await readBounded(manifestPath,16*1024*1024),16*1024*1024),root=await fs.realpath(intakeRoot);
    for(const row of report.fixtures) {
        const prior=expected.get(row.id);
        assert.equal(row.rawHash,prior.rawHash);assert.equal(row.referenceHash,prior.referenceHash);
        if(row.id === "B5-0022") {
            assert.equal(prior.status,"blocked");assert.equal(prior.diagnostics[0].code,"UNSUPPORTED_SGR");assert.equal(prior.diagnostics[0].offset,137);
            assert.equal(row.status,"supported");assert.deepEqual(row.diagnostics,[]);
            const record=manifest.files.find(file=>file.sample_id===row.id);
            const file=await fs.realpath(path.resolve(root,record.relative_path)),relative=path.relative(root,file);
            assert.ok(relative&&relative!==".."&&!relative.startsWith(`..${path.sep}`)&&!path.isAbsolute(relative));
            const bytes=await readBounded(file,2*1024*1024);assert.equal(hash(bytes),row.rawHash);
            const sgr=/^\x1b\[([0-9;]*)m/.exec(bytes.subarray(137).toString("latin1"));
            assert.ok(sgr);assert.ok(sgr[1].split(";").includes("5"));
            const state=importAnsi(bytes,bundle.profile,bundle.rendering);
            assert.ok(state.cells.some(cell=>cell.blink));assert.deepEqual(Buffer.from(state.source.bytesBase64,"base64"),bytes);
            row.visualStatus="new-blink-supported-not-frozen";
        } else if (row.id === "B5-0027") {
            assert.equal(prior.status, "blocked");
            assert.deepEqual([prior.diagnostics[0].code, prior.diagnostics[0].offset], ["ROW_OVERFLOW", 2549]);
            assert.equal(row.status, "supported");
            assert.deepEqual(row.diagnostics, []);
            const record = manifest.files.find(file => file.sample_id === row.id);
            const bytes = await readBounded(path.join(root, record.relative_path), 2 * 1024 * 1024);
            assert.equal(hash(bytes), row.rawHash);
            const state = importAnsi(bytes, bundle.profile, bundle.rendering);
            assert.deepEqual([state.columns, state.rows], [90, 23]);
            assert.deepEqual(Buffer.from(state.source.bytesBase64, "base64"), bytes);
            row.visualStatus = "new-wide-supported-not-frozen";
        } else {
            assert.equal(row.status,prior.status);
            if(row.status === "blocked") {
                assert.equal(row.diagnostics[0].code,prior.diagnostics[0].code);assert.equal(row.diagnostics[0].offset,prior.diagnostics[0].offset);
                assert.deepEqual(row.diagnostics.filter(d=>typeof d==="string"),prior.diagnostics.filter(d=>typeof d==="string"));
            } else {
                assert.deepEqual(row.diagnostics,prior.diagnostics);
                const bytes=await readBounded(row.candidatePath,16*1024*1024),png=UPNG.decode(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
                try {
                    verifySnapshot(new Uint8Array(UPNG.toRGBA8(png)[0]), row, {
                        ...prior,
                        runtimeFingerprint: electron45Approval.runtimeFingerprint,
                        rgbaHash: electron45Approval.rgbaSha256ById[row.id]
                    });
                } catch (cause) {
                    throw new Error(`${row.id}: ${cause.message} (${row.candidatePath})`, {cause});
                }
                row.visualStatus="reviewed-exact-match";
            }
        }
    }
    assert.equal(report.fixtures.filter(row=>row.visualStatus==="reviewed-exact-match").length,28);
    assert.equal(report.fixtures.filter(row=>row.status==="blocked").length,1);
    assert.equal(report.fixtures.filter(row=>row.visualStatus==="new-blink-supported-not-frozen").length,1);
    assert.equal(report.fixtures.filter(row=>row.visualStatus==="new-wide-supported-not-frozen").length,1);
    return report;
}
module.exports={verify};
