export const cols = 80;
export const rows = 24;

function createSession({ AnsiParser, TermBuf }) {
    const terminal = new TermBuf(cols, rows, "ptt");
    return { terminal, parser: new AnsiParser(terminal, { stream: { isUtf8: false } }) };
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

export function replayCheckpoints(bytes, upstream, checkpoints, capture) {
    const replay = createSession(upstream);
    let offset = 0;
    const frames = checkpoints.map(checkpoint => {
        replay.parser.feed(bytes.subarray(offset, checkpoint.offset));
        offset = checkpoint.offset;
        const current = snapshot(replay);
        const fresh = createSession(upstream);
        fresh.parser.feed(bytes.subarray(0, offset));
        const prefixEquivalent = JSON.stringify(current) === JSON.stringify(snapshot(fresh));
        return { ...checkpoint, prefixEquivalent, ...capture(current, replay.terminal.lines) };
    });
    return { frames, feedEquivalent: offset === bytes.length && frames.every(frame => frame.prefixEquivalent) };
}

export function replayCases(bytes, upstream, expected) {
    const { AnsiParser, b2uTable } = upstream;
    const whole = createSession(upstream);
    whole.parser.feed(bytes);
    const result = snapshot(whole);
    const traced = createSession(upstream);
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
