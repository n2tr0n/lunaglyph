const assert = require("node:assert/strict");

function validateProcessResult(result, terminalMarker) {
    assert.ok(result && typeof result === "object", "child process result exists");
    assert.ok(result.error == null, `child process spawn error: ${result.error?.message || result.error || "none"}`);
    assert.ok(result.signal == null, `child process was terminated by signal ${result.signal}`);
    assert.equal(result.status, 0, `child process status must be zero (got ${result.status})`);
    assert.ok(typeof terminalMarker === "string" && terminalMarker.length > 0, "expected terminal marker is nonempty");
    const lines = String(result.stdout ?? "").split(/\r?\n/);
    assert.equal(lines.filter(line => line === terminalMarker).length, 1,
        `child stdout must contain exactly one complete terminal marker line: ${terminalMarker}`);
    return result;
}

module.exports = {validateProcessResult};
