const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const test = require("node:test");

const sourceRoot = path.resolve(__dirname, "..");
const sourceWrapper = path.join(sourceRoot, "scripts/headless-run.sh");

function isolatedFixture(t, {installed = [], fallback = []} = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "moeb5-headless-"));
    t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
    const repo = path.join(dir, "repo");
    const scripts = path.join(repo, "scripts");
    const pathBin = path.join(dir, "path-bin");
    const fallbackBin = path.join(dir, "fallback", "usr", "bin");
    fs.mkdirSync(scripts, {recursive: true});
    fs.mkdirSync(pathBin, {recursive: true});
    fs.mkdirSync(fallbackBin, {recursive: true});
    const config = path.join(repo, "app/big5/data/private-slots-default-config.json");
    fs.mkdirSync(path.dirname(config), {recursive: true});
    fs.writeFileSync(config, "{}\n");
    fs.copyFileSync(sourceWrapper, path.join(scripts, "headless-run.sh"));
    fs.chmodSync(path.join(scripts, "headless-run.sh"), 0o755);
    for (const tool of ["bash", "dirname", "env", "mkdir", "realpath"]) {
        fs.symlinkSync(fs.realpathSync(`/usr/bin/${tool}`), path.join(pathBin, tool));
    }
    const record = path.join(dir, "record.json");
    const recorder = path.join(dir, "record.js");
    fs.writeFileSync(recorder, `
        const fs = require('node:fs');
        fs.writeFileSync(process.env.RECORD, JSON.stringify({args: process.argv.slice(2), env: process.env, cwd: process.cwd()}));
    `);
    function addTool(bin, name, identity = name) {
        const file = path.join(bin, name);
        if (name === "xvfb-run") {
            fs.writeFileSync(file, `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(recorder)} ${JSON.stringify(identity)} "$@"\n`);
        } else {
            fs.writeFileSync(file, "#!/bin/sh\nexit 0\n");
        }
        fs.chmodSync(file, 0o755);
    }
    for (const name of installed) addTool(pathBin, name, `installed-${name}`);
    for (const name of fallback) addTool(fallbackBin, name, `fallback-${name}`);
    return {dir, repo, pathBin, fallbackBin, record, config};
}

function invoke(f, {args = ["command", "arg with spaces", "$literal"], pathBins = [f.pathBin], extraEnv = {}} = {}) {
    const env = {...process.env, HOME: f.dir, PATH: pathBins.join(":"), RECORD: f.record,
        DISPLAY: ":77", XAUTHORITY: "/desktop/auth", ELECTRON_RUN_AS_NODE: "1",
        MOEB5_LOCAL_CONFIG: "/private/config.json"};
    delete env.MOEB5_HEADLESS_TOOLS;
    delete env.MOEB5_HEADLESS_CONFIG;
    Object.assign(env, extraEnv);
    return spawnSync(path.join(f.repo, "scripts/headless-run.sh"), args, {cwd: "/", env, encoding: "utf8"});
}

test("isolated wrapper prefers installed pair and forwards exact args and scoped environment", t => {
    const f = isolatedFixture(t, {installed: ["xvfb-run", "Xvfb", "xauth"], fallback: ["xvfb-run", "Xvfb", "xauth"]});
    const result = invoke(f, {extraEnv: {MOEB5_HEADLESS_TOOLS: path.join(f.dir, "fallback"), MOEB5_ENABLE_GPU: "1"}});
    assert.equal(result.status, 0, result.stderr);
    const seen = JSON.parse(fs.readFileSync(f.record, "utf8"));
    assert.equal(seen.args[0], "installed-xvfb-run");
    assert.deepEqual(seen.args.slice(1, 5), ["--auto-servernum", "--server-num=99", "--server-args=-screen 0 1280x1024x24 -nolisten tcp", `--error-file=${path.join(f.repo, ".superpowers/sdd/headless-xvfb-server.log")}`]);
    assert.deepEqual(seen.args.slice(-3), ["command", "arg with spaces", "$literal"]);
    assert.equal(seen.cwd, f.repo);
    assert.equal(seen.env.DISPLAY, undefined);
    assert.equal(seen.env.XAUTHORITY, undefined);
    assert.equal(seen.env.ELECTRON_RUN_AS_NODE, undefined);
    assert.equal(seen.env.TMPDIR, "/tmp/opencode");
    assert.equal(seen.env.MOEB5_LOCAL_CONFIG, f.config);
    assert.equal(seen.env.MOEB5_ENABLE_GPU, "0");
});

test("isolated wrapper uses explicit extraction only when installed pair is unavailable", t => {
    const f = isolatedFixture(t, {fallback: ["xvfb-run", "Xvfb", "xauth"]});
    const result = invoke(f, {pathBins: [f.pathBin], extraEnv: {MOEB5_HEADLESS_TOOLS: path.join(f.dir, "fallback")}});
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(fs.readFileSync(f.record, "utf8")).args[0], "fallback-xvfb-run");
});

test("isolated wrapper uses the persistent default extraction when installed pair is unavailable", t => {
    const f = isolatedFixture(t, {fallback: ["xvfb-run", "Xvfb", "xauth"]});
    const persistent = path.join(f.dir, ".local/share/moeb5ius/headless/usr/bin");
    fs.mkdirSync(persistent, {recursive: true});
    for (const name of ["xvfb-run", "Xvfb", "xauth"]) {
        const source = path.join(f.fallbackBin, name);
        const target = path.join(persistent, name);
        const identity = name === "xvfb-run" ? `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(path.join(f.dir, "record.js"))} persistent-xvfb-run "$@"\n` : "#!/bin/sh\nexit 0\n";
        fs.writeFileSync(target, name === "xvfb-run" ? identity : fs.readFileSync(source));
        fs.chmodSync(target, 0o755);
    }
    const result = invoke(f, {pathBins: [f.pathBin]});
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(fs.readFileSync(f.record, "utf8")).args[0], "persistent-xvfb-run");
});

test("isolated wrapper clearly reports missing runner", t => {
    const f = isolatedFixture(t);
    const result = invoke(f, {pathBins: [f.pathBin], extraEnv: {MOEB5_HEADLESS_TOOLS: path.join(f.dir, "fallback")}});
    assert.equal(result.status, 127);
    assert.match(result.stderr, /xvfb-run/);
});

test("isolated wrapper clearly reports missing Xvfb from selected extraction", t => {
    const f = isolatedFixture(t, {fallback: ["xvfb-run", "xauth"]});
    const result = invoke(f, {pathBins: [f.pathBin], extraEnv: {MOEB5_HEADLESS_TOOLS: path.join(f.dir, "fallback")}});
    assert.equal(result.status, 127);
    assert.match(result.stderr, /Xvfb/);
});

test("isolated wrapper clearly reports missing xauth", t => {
    const f = isolatedFixture(t, {installed: ["xvfb-run", "Xvfb"]});
    const result = invoke(f);
    assert.equal(result.status, 127);
    assert.match(result.stderr, /xauth/);
});
