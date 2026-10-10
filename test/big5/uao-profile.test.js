const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {parseRubyUAOTable, buildUAOProfile} = require("../../scripts/build-big5-uao-profile");
const {createProfile} = require("../../app/big5/profile");

const source = fs.readFileSync(path.join(__dirname, "../../third-party/ruby/big5-uao-tbl.rb"));
const picker = require("./helpers").profileData().picker;

test("pinned Ruby table parses to the complete legal distinct byte identity set", () => {
    const parsed = parseRubyUAOTable(source);
    assert.equal(Object.keys(parsed).length, 19782);
    assert.equal(parsed["a2cc"], "十");
    assert.equal(parsed["a451"], "十");
    assert.equal(new Set(Object.keys(parsed)).size, 19782);
    assert.equal(createProfile({id: "converter-ruby-uao-v1", pairs: parsed, picker}).lookup([0xa2, 0xcc]).bytes.join(","), "162,204");
});

test("build output is stable and includes ASCII in the 19,877 identity inventory", () => {
    const one = buildUAOProfile(source);
    const two = buildUAOProfile(source);
    assert.equal(one.id, "converter-ruby-uao-v1");
    assert.deepEqual(one, two);
    assert.equal(fs.readFileSync(path.join(__dirname, "../../app/big5/data/ruby-uao-v1.json"), "utf8"), `${JSON.stringify(one, null, 2)}\n`);
    assert.deepEqual(one.picker, picker);
    assert.equal(Object.keys(one.pairs).length, 19782);
    assert.equal(Object.keys(one.pairs).length + 95, 19877);
    assert.equal(createProfile(one).lookup([0xa2, 0xcc]).unicode, "十");
});

test("rejects changed, truncated, duplicate and illegal table data without evaluating Ruby", () => {
    assert.throws(() => parseRubyUAOTable(Buffer.from(source.toString().replace("0x4E17", "0x4E18"))), /SHA-256/);
    assert.throws(() => parseRubyUAOTable(source.subarray(0, source.length - 8)), /SHA-256/);
    const duplicate = Buffer.from(source.toString().replace('  ["8141",0x4E22],', '  ["8140",0x4E17],'));
    assert.throws(() => parseRubyUAOTable(duplicate), /SHA-256/);
    assert.throws(() => parseRubyUAOTable(Buffer.from("process.exit()")), /SHA-256/);
});
