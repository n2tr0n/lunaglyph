const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const {profileData} = require("./helpers");
const {createProfile} = require("../../app/big5/profile");
const {hash} = require("../../app/big5/util");

test("config generation publishes nothing when write, sync or close fails", async t => {
    const parent = path.join(os.tmpdir(), "opencode"); await fs.mkdir(parent, {recursive: true});
    const dir = await fs.mkdtemp(path.join(parent, "moeb5-config-atomic-"));
    t.after(() => fs.rm(dir, {recursive: true, force: true}));
    const definition = profileData(), font = Buffer.from("synthetic hash-only configuration resource");
    await fs.writeFile(path.join(dir, "profile.json"), JSON.stringify(definition));
    await fs.writeFile(path.join(dir, "font.bin"), font);
    const source = path.join(dir, "source.json");
    await fs.writeFile(source, JSON.stringify({profilePath: "profile.json", profileHash: createProfile(definition).fingerprint,
        fontPath: "font.bin", fontHash: hash(font), faceIndex: 0}));
    const before = await fs.readFile(source), script = path.resolve(__dirname, "../../scripts/create-big5-uao-config.js");
    for (const fault of ["writeFile", "sync", "close"]) {
        const output = path.join(dir, `${fault}.json`);
        // Patch only the real output handle's failing operation, retaining actual
        // reads, exclusive creation, partial writes, close and cleanup side effects.
        const program = `const fs=require('node:fs/promises');const open=fs.open;
            fs.open=async(...args)=>{const h=await open(...args);if(args[1]==='wx'){
                const operation=h[${JSON.stringify(fault)}].bind(h);
                h[${JSON.stringify(fault)}]=async(...values)=>{
                    if(${JSON.stringify(fault)}==='writeFile') await operation(Buffer.from(values[0]).subarray(0,32));
                    if(${JSON.stringify(fault)}==='close') await operation();
                    throw new Error('injected ${fault} failure');
                };}return h;};
            require(${JSON.stringify(script)}).main(${JSON.stringify(["--source-config", source, "--output-config", output])})
                .then(()=>{process.exitCode=0;},e=>{console.error(e.message);process.exitCode=1;});`;
        const result = spawnSync(process.execPath, ["-e", program], {encoding: "utf8"});
        assert.equal(result.status, 1, result.stderr);
        assert.match(result.stderr, new RegExp(`injected ${fault} failure`));
        await assert.rejects(fs.access(output), {code: "ENOENT"}, `${fault}: no usable output may be published on failure`);
        assert.deepEqual(await fs.readFile(source), before);
        assert.deepEqual((await fs.readdir(dir)).sort(), ["font.bin", "profile.json", "source.json"]);
    }
});
