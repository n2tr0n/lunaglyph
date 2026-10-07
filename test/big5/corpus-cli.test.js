const test = require("node:test");
const assert = require("node:assert/strict");

test("verify_cli_maps_acceptance_and_resources", () => {
    const {parseArgs} = require("../../scripts/big5-corpus-cli");
    const options = parseArgs(["--mode", "verify", "--acceptance", "/review/manifest.json", "--config", "/resources/config.json", "--manifest", "/intake.json", "--intake-root", "/intake"]);
    assert.equal(options.mode, "verify"); assert.equal(options.acceptancePath, "/review/manifest.json");
    assert.equal(options.configPath, "/resources/config.json"); assert.equal(options.manifestPath, "/intake.json"); assert.equal(options.intakeRoot, "/intake");
});
test("verify_cli_rejects_missing_acceptance_and_write_options", () => {
    const {parseArgs} = require("../../scripts/big5-corpus-cli");
    for (const argv of [["--mode", "verify"], ["--mode", "verify", "--acceptance"], ["--mode", "verify", "--acceptance", "a", "--out", "b"], ["--mode", "verify", "--acceptance", "a", "--check-rendering"]]) {
        assert.throws(() => parseArgs(argv), error => ["INVALID_ACCEPTANCE", "INVALID_OUTPUT"].includes(error.code));
    }
});
test("package_verify_command_reaches_read_only_mode", () => {
    const command = require("../../package.json").scripts["test:big5-corpus"];
    assert.ok(command, "package verify command missing");
    const [runtime, harness, ...argv] = command.split(" ");
    assert.equal(runtime, "electron"); assert.equal(harness, "test/electron/corpus-harness.js");
    const {parseArgs} = require("../../scripts/big5-corpus-cli");
    const options = parseArgs([...argv, "--acceptance", "review.json"]);
    assert.equal(options.mode, "verify"); assert.equal(options.acceptancePath, "review.json");
});
test("repeated_acceptance_argument_rejects_as_invalid_manifest_path", () => {
    const {parseArgs} = require("../../scripts/big5-corpus-cli");
    assert.throws(() => parseArgs(["--mode", "verify", "--acceptance", "a", "--acceptance", "b"]), {code: "INVALID_ACCEPTANCE"});
});
