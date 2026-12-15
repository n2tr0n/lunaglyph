// Generate small ANSI artwork and control fixtures for independent clients.
// Run: node test/ptt-term/playback-gallery.cjs NEW_OUTPUT_DIRECTORY
const {mkdirSync, writeFileSync} = require("node:fs");
const {join} = require("node:path");

const reset = "\x1b[0m";
const han = "\xa4\xa4"; // 中
const block = "\xa2\x69"; // █
const triangle = "\xa2\xa8"; // ◢
const star = "\xa1\xb9"; // ★
const sgr = (...attributes) => `\x1b[${attributes.join(";")}m`;
const at = (row, column) => `\x1b[${row};${column}H`;
const lines = rows => rows.join("\r\n");
const pair = (char, left, right) => sgr(0, ...left) + char[0] +
    sgr(0, ...right) + char[1] + reset;

const palette = [
    "         0   1   2   3   4   5   6   7",
    `normal   ${Array.from({length: 8}, (_, i) => sgr(0, 30 + i, i === 0 ? 47 : 40) + block + reset).join("  ")}`,
    `bright   ${Array.from({length: 8}, (_, i) => sgr(0, 1, 30 + i) + block + reset).join("  ")}`,
    `back     ${Array.from({length: 8}, (_, i) => sgr(0, 40 + i) + "  " + reset).join("  ")}`,
    "reset    plain text"
];
const glyphs = [
    `ASCII A${han}Z | Han ${han}\xa4\xe5 | ${star} ${block} ${triangle}`,
    "Big5-UAO extension: \x81\x40",
    "Line and corner: \xa2\x77 | \xf9\xfa",
    "Same character, different stored bytes: \xa2\xcc | \xa4\x51",
    "Ideographic space: [\xa1\x40]"
];
const splits = [
    `foreground only     ${pair(block, [31], [36])}`,
    `background only     ${pair(triangle, [37, 41], [37, 44])}`,
    `foreground + back   ${pair(triangle, [1, 32, 45], [33, 44])}`,
    `Han and star        ${pair(han, [36, 41], [37, 44])} ${pair(star, [33], [1, 32, 41])}`
];
const blink = [
    `neither   ${pair(block, [1, 31, 44], [32, 45])}`,
    `left      ${pair(block, [1, 5, 31, 44], [32, 45])}`,
    `right     ${pair(block, [1, 31, 44], [5, 32, 45])}`,
    `both      ${pair(block, [1, 5, 31, 44], [5, 32, 45])}`,
    `ASCII     ${sgr(0, 5, 33, 44)}*${reset} stable`,
    `triangle  ${pair(triangle, [5, 33, 41], [1, 36, 44])}`
];
const cases = {
    "palette": ["round-trip", lines(palette)],
    "glyphs": ["round-trip", lines(glyphs)],
    "split-colours": ["round-trip", lines(splits)],
    "split-blink": ["round-trip", lines(blink)],
    "edge-fit": ["round-trip", lines([
        "Big5 fits in columns 79-80; next row starts at column 1.",
        `L${" ".repeat(77)}${pair(block, [31], [36])}`, `R${han}`,
        `Written spaces at the end ->  `
    ])],
    "line-endings": ["round-trip", "CRLF:\r\nLF only:\nend of row"],
    "scroll": ["round-trip", lines(Array.from({length: 31}, (_, i) =>
        `${sgr(0, 40 + i % 8)}${String(i + 1).padStart(2, "0")} ${han}${reset}`))],
    "wide-100": ["wide", lines([
        `${"1234567890".repeat(10)}`, `${" ".repeat(77)}${han}|${pair(block, [31], [36])}${" ".repeat(16)}ZZ`,
        `Full width is 100; | is at column 80 and ZZ is at columns 99-100.`
    ])],
    "combined": ["round-trip", lines([
        `${sgr(0, 1, 36)}+---------------- BIG5 NIGHT MARKET ----------------+${reset}`,
        `| ${han}\xa4\xe5   ${pair(block, [1, 5, 31, 44], [32, 45])}${pair(triangle, [35, 42], [5, 33, 44])}   ${star}   ${sgr(0, 5, 36)}OPEN${reset} |`,
        `|  ${pair(star, [33, 41], [1, 32, 44])}   ${sgr(0, 1, 37, 41)}BRIGHT${reset}    ${sgr(0, 30, 47)}DARK${reset}    \x81\x40  |`,
        `|`.padEnd(78, " ") + pair(block, [35], [1, 36]),
        "+----------------------------------------------------+"
    ])],
    "cursor-erase": ["playback-only", "OLD" + at(1, 2) + "\x1b[K" + at(2, 1) + `B${han}` +
        at(4, 1) + "TEMP" + at(4, 1) + "\x1b[J" + at(3, 1) + "DONE"],
    "right-edge-overflow": ["playback-only", at(2, 79) + han + "X" + at(4, 1) + "END"],
    "malformed-pair": ["refusal", "The next lead byte has an invalid trail: \xa4\x7f"]
};

const output = process.argv[2];
if (!output || process.argv.length !== 3) {
    console.error("Usage: node test/ptt-term/playback-gallery.cjs NEW_OUTPUT_DIRECTORY");
    process.exitCode = 2;
} else {
    mkdirSync(output);
    const index = [];
    for (const [name, [scope, source]] of Object.entries(cases)) {
        const file = `${name}.ans`;
        writeFileSync(join(output, file), Buffer.from(source, "latin1"), {flag: "wx"});
        index.push({file, scope});
    }
    writeFileSync(join(output, "index.json"), `${JSON.stringify(index, null, 2)}\n`, {flag: "wx"});
}
