const pairs = {a262: "▁", a265: "▄", a268: "▇", a269: "█", a2a8: "◢", a2a9: "◣", a2ab: "◤", a2aa: "◥", a277: "─", a278: "│", a440: "一", a451: "十", a2cc: "十"};
const picker = ["a262", "a265", "a268", "a269", "a2a8", "a2a9", "a2ab", "a2aa", "a277", "a278"];
function profileData() { return {id: "synthetic-v1", pairs: {...pairs}, picker: [...picker]}; }
function profile() { return require("../../app/big5/profile").createProfile(profileData()); }
const palette = ["000000", "800000", "008000", "808000", "000080", "800080", "008080", "c0c0c0", "808080", "ff0000", "00ff00", "ffff00", "0000ff", "ff00ff", "00ffff", "ffffff"];
function rendering() { return {id: "converter-canvas-v1", fontHash: "0".repeat(64), faceIndex: 0, cellWidth: 10, cellHeight: 20, fontSize: 20, baselinePx: 17, palette: [...palette], geometryVersion: "converter-shapes-v1", runtimeFingerprint: "synthetic"}; }
function assertRetiredPrivateKeys(keys) {
    const assert = require("node:assert/strict");
    const {createHash} = require("node:crypto");
    // Fingerprint of the sorted byte keys in the former independent fixture.
    assert.equal(keys.length, 129);
    const digest = createHash("sha256").update([...keys].sort().join("")).digest("hex");
    assert.equal(digest, "19bbe49ba4d817ef7dbd45be3e59f4e45aaf88360c096699d1d5331b65e221e7");
}
module.exports = {profileData, profile, rendering, palette, assertRetiredPrivateKeys};
