export const cols = 80;
export const rows = 24;

// Match the fixed review-sheet layout for expected offsets only. The original
// bytes go separately to the upstream parser, including all control bytes.
function fixtureCases(bytes, allowlist) {
    const pattern = /\x1b\[0m([0-9A-F]{4}) ([\s\S]{2}) \x1b\[31;40m([\s\S])\x1b\[32;44m([\s\S])\x1b\[0m/dy;
    const source = String.fromCharCode(...bytes);
    const identities = new Map(allowlist.map(([lead, trail, ch]) => [lead * 256 + trail, ch]));
    const expected = [];
    let offset = 0;
    let row = 0;
    let column = 0;
    while (offset < source.length) {
        pattern.lastIndex = offset;
        const match = pattern.exec(source);
        if (!match) throw new Error(`Unexpected review-sheet layout at byte ${offset}`);
        const [, label, ordinary, left, right] = match;
        const pair = ordinary.charCodeAt(0) * 256 + ordinary.charCodeAt(1);
        const ch = identities.get(pair);
        if (!ch || pair !== Number.parseInt(label, 16) || ordinary !== left + right) {
            throw new Error(`Unexpected review-sheet pair ${label} at byte ${offset}`);
        }
        identities.delete(pair);
        const ordinaryOffset = match.indices[2][0];
        expected.push(
            { pair: label, variant: "ordinary", ch, row, column: column + 5,
                offsets: [ordinaryOffset, ordinaryOffset + 1], colors: [[7, 0], [7, 0]] },
            { pair: label, variant: "split", ch, row, column: column + 8,
                offsets: [match.indices[3][0], match.indices[4][0]], colors: [[1, 0], [2, 4]] }
        );
        offset = pattern.lastIndex;
        const separator = source.slice(offset, offset + 2);
        if (separator === "\r\n") {
            row++;
            column = 0;
        } else if (separator === "  ") {
            column += 12;
        } else {
            throw new Error(`Unexpected review-sheet separator at byte ${offset}`);
        }
        offset += 2;
    }
    if (expected.length !== 258 || identities.size !== 0 || row !== 22) {
        throw new Error("Incomplete UMing HK review sheet");
    }
    return expected;
}

function snapshot({ terminal, parser }) {
    const cells = terminal.lines.map(line => line.map(cell => ({
        ch: cell.ch, isDBCSLead: cell.isDBCSLead, isDBCSTrail: cell.isDBCSTrail,
        fg: cell.fg, bg: cell.bg, bright: cell.bright, blink: cell.blink,
        invert: cell.invert, underLine: cell.underLine
    })));
    const end = { row: terminal.cur_y, column: terminal.cur_x, pendingLead: parser.pendingLead,
        escapeState: parser.state, escapeBuffer: parser.esc };
    return { cells, end };
}

export function accountForInstances(expected, observed, cells) {
    const byOffset = Map.groupBy(observed, entry => entry.offsets.join(","));
    const instances = expected.map(entry => {
        const key = entry.offsets.join(",");
        const hits = byOffset.get(key);
        if (!hits) return { expected: entry, observed: null, differences: ["missing"] };
        const actual = hits.shift();
        if (hits.length === 0) byOffset.delete(key);
        const [lead, trail] = cells[actual.row]?.slice(actual.column, actual.column + 2) ?? [];
        const differences = [];
        if (actual.ch !== entry.ch) differences.push("identity");
        if (actual.row !== entry.row || actual.column !== entry.column) differences.push("position");
        if (!lead?.isDBCSLead || !trail?.isDBCSTrail || lead.ch !== actual.ch) differences.push("cell-pair");
        if ([lead, trail].some((cell, index) => cell?.fg !== entry.colors[index][0] ||
            cell?.bg !== entry.colors[index][1])) differences.push("colors");
        return { expected: entry, observed: actual, differences };
    });
    return { instances, unexpected: [...byOffset.values()].flat() };
}

export function replayFixture(bytes, upstream, allowlist) {
    return replayCases(bytes, upstream, fixtureCases(bytes, allowlist));
}

export function replayCases(bytes, { AnsiParser, TermBuf, b2uTable }, expected) {
    const session = () => {
        const terminal = new TermBuf(cols, rows, "ptt");
        return { terminal, parser: new AnsiParser(terminal, { stream: { isUtf8: false } }) };
    };
    const whole = session();
    whole.parser.feed(bytes);
    const result = snapshot(whole);
    const traced = session();
    const { terminal, parser } = traced;
    const original = terminal.putDBCS;
    const observed = [];
    let offset = 0;
    let leadOffset = null;
    let emitted = false;
    terminal.putDBCS = function (ch, lead, trail) {
        original.call(this, ch, lead, trail);
        observed.push({ offsets: [leadOffset, offset], ch, row: this.cur_y, column: this.cur_x - 2 });
        emitted = true;
    };
    try {
        for (; offset < bytes.length; offset++) {
            const previous = parser.pendingLead;
            const state = parser.state;
            const byte = bytes[offset];
            emitted = false;
            parser.feed(bytes.subarray(offset, offset + 1));
            if (parser.pendingLead === null) {
                leadOffset = null;
            } else if (previous === null || parser.pendingLead !== previous ||
                (!emitted && state === AnsiParser.STATE_TEXT && byte === previous && !b2uTable[previous * 256 + byte])) {
                leadOffset = offset;
            }
        }
    } finally {
        terminal.putDBCS = original;
    }
    const { instances, unexpected } = accountForInstances(expected, observed, result.cells);
    const feedEquivalent = JSON.stringify(result) === JSON.stringify(snapshot(traced));
    return { terminal: whole.terminal, cells: result.cells, instances,
        diagnostics: { end: result.end, feedEquivalent, unexpected } };
}
