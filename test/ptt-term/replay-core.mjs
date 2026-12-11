export const cols = 80;
export const rows = 24;
const maxDepartedRows = 2048;
export class ScrollEvidenceLimit extends Error {}

function createSession({ AnsiParser, TermBuf }) {
    const terminal = new TermBuf(cols, rows, "ptt");
    return { terminal, parser: new AnsiParser(terminal, { stream: { isUtf8: false } }) };
}

const copyLine = line => line.map(cell => ({
        ch: cell.ch, isDBCSLead: cell.isDBCSLead, isDBCSTrail: cell.isDBCSTrail,
        fg: cell.fg, bg: cell.bg, bright: cell.bright, blink: cell.blink,
        invert: cell.invert, underLine: cell.underLine
}));

function snapshot({ terminal, parser }) {
    const cells = terminal.lines.map(copyLine);
    const end = { row: terminal.cur_y, column: terminal.cur_x, pendingLead: parser.pendingLead,
        escapeState: parser.state, escapeBuffer: parser.esc };
    return { cells, end };
}

export function replayCorpusStream(bytes, upstream) {
    const session = createSession(upstream);
    const { terminal, parser } = session;
    const departed = [];
    const blank = JSON.stringify(copyLine(terminal.lines[0]));
    const scroll = terminal.scroll;
    terminal.scroll = function (up, n) {
        // Snapshot the lines the pinned buffer is about to clear and reuse.
        let start = Number.isFinite(this.scrollStart) ? Math.floor(this.scrollStart) : 0;
        let end = Number.isFinite(this.scrollEnd) ? Math.floor(this.scrollEnd) : this.rows - 1;
        if (end <= start) {
            start = 0;
            if (end < 1) end = this.rows - 1;
        }
        start = Math.max(0, Math.min(this.rows - 1, start));
        end = Math.max(0, Math.min(this.rows - 1, end));
        const count = Math.min(end - start + 1, Number.isFinite(n) && n > 0 ? Math.floor(n) : 1);
        if (departed.length + count > maxDepartedRows) {
            throw new ScrollEvidenceLimit(`Replay scroll capture exceeds ${maxDepartedRows} rows`);
        }
        const first = up ? end - count + 1 : start;
        for (let y = first; y < first + count; y++) departed.push(copyLine(this.lines[y]));
        return scroll.call(this, up, n);
    };
    try {
        parser.feed(bytes);
    } finally {
        terminal.scroll = scroll;
    }
    return { ...snapshot(session), departed, blank, lines: terminal.lines };
}

const equivalent = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function compareCorpusReplay(before, after) {
    const patterns = new Set();
    const first = {};
    const beforeRows = [...before.departed, ...before.cells].map(line => JSON.stringify(line));
    const afterRows = [...after.departed, ...after.cells].map(line => JSON.stringify(line));
    const trim = (lines, blank) => {
        while (lines.length && lines.at(-1) === blank) lines.pop();
        return lines;
    };
    const padding = before.blank && before.blank === after.blank &&
        equivalent(trim(beforeRows, before.blank), trim(afterRows, after.blank));
    function record(pattern, evidence) {
        if (!patterns.has(pattern)) first[pattern] = evidence;
        patterns.add(pattern);
    }
    for (const [label, left, right] of [
        ["scrolled", before.departed, after.departed], ["eof", before.cells, after.cells]
    ]) {
        if (equivalent(left, right)) continue;
        if (padding) {
            record("ptt:blank-row-padding", { originalScrolled: before.departed.length, savedScrolled: after.departed.length });
            continue;
        }
        if (left.length !== right.length) record(`ptt:${label}:row-count`, { original: left.length, saved: right.length });
        for (let row = 0; row < Math.min(left.length, right.length); row++) {
            for (let column = 0; column < left[row].length; column++) {
                const original = left[row][column], saved = right[row][column];
                if (equivalent(original, saved)) continue;
                const evidence = { row, column, original, saved };
                if (original.ch !== saved.ch) record(`ptt:${label}:identity`, evidence);
                if (original.isDBCSLead !== saved.isDBCSLead || original.isDBCSTrail !== saved.isDBCSTrail) {
                    record(`ptt:${label}:dbcs`, evidence);
                }
                for (const field of ["fg", "bg", "bright", "blink", "invert", "underLine"]) {
                    if (original[field] !== saved[field]) record(`ptt:${label}:${field}`, evidence);
                }
            }
        }
    }
    if (before.end.row !== after.end.row || before.end.column !== after.end.column) {
        record("ptt:cursor", { original: [before.end.row, before.end.column], saved: [after.end.row, after.end.column] });
    }
    for (const field of ["pendingLead", "escapeState", "escapeBuffer"]) {
        if (before.end[field] !== after.end[field]) {
            record(`ptt:${field}`, { original: before.end[field], saved: after.end[field] });
        }
    }
    return { patterns: [...patterns].sort(), first };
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
