const assert = require('node:assert/strict');
const test = require('node:test');

const {
  DEFAULT_GLYPH_BORDERS,
  captureGlyphBorders,
  readGlyphBorders,
  normalizeHex,
  hexToHsv,
  hsvToHex,
  hexToHsl,
  hslToHex,
} = require('../../app/big5/glyph-border-settings');

test('defaults are fresh records and saved data is captured without mutation', () => {
  const missing = readGlyphBorders(undefined);
  assert.deepEqual(missing, {version: 1, visible: false, color: '#b0e8ff'});
  assert.deepEqual(readGlyphBorders({version: 1, visible: true, color: '#b0e8ff'}),
    {version: 1, visible: true, color: '#b0e8ff'});
  assert.notEqual(readGlyphBorders(null), missing);
  assert.ok(Object.isFrozen(DEFAULT_GLYPH_BORDERS));

  const source = {version: 1, visible: false, color: '#123456'};
  const captured = captureGlyphBorders(source);
  assert.deepEqual(captured, source);
  assert.notEqual(captured, source);
  assert.deepEqual(source, {version: 1, visible: false, color: '#123456'});
  assert.deepEqual(readGlyphBorders({version: 9, visible: false, color: '#123456'}),
    {version: 1, visible: false, color: '#b0e8ff'});
  assert.deepEqual(readGlyphBorders({version: 1, visible: false, color: 'red'}),
    {version: 1, visible: false, color: '#b0e8ff'});
});

test('capture rejects non-data, inherited, accessor, symbol, extra-key and invalid records', () => {
  assert.throws(() => captureGlyphBorders(Object.create({version: 1})), {code: 'GLYPH_BORDER_INVALID'});
  const accessor = {visible: true, color: '#b0e8ff'};
  Object.defineProperty(accessor, 'version', {enumerable: true, get() { return 1; }});
  assert.throws(() => captureGlyphBorders(accessor), {code: 'GLYPH_BORDER_INVALID'});
  assert.throws(() => captureGlyphBorders({version: 1, visible: true, color: '#b0e8ff', extra: 0}),
    {code: 'GLYPH_BORDER_INVALID'});
  const symbolRecord = {version: 1, visible: true, color: '#b0e8ff', [Symbol('extra')]: 1};
  assert.throws(() => captureGlyphBorders(symbolRecord), {code: 'GLYPH_BORDER_INVALID'});
  for (const invalid of [null, [], {version: 1, visible: 1, color: '#b0e8ff'},
    {version: 1, visible: true, color: '#B0E8FF'}]) {
    assert.throws(() => captureGlyphBorders(invalid), {code: 'GLYPH_BORDER_INVALID'});
  }
});

test('capture accepts null-prototype records and rejects decorated or custom-prototype records', () => {
  const nullPrototypeRecord = Object.assign(Object.create(null), {
    version: 1, visible: true, color: '#b0e8ff',
  });
  assert.deepEqual(captureGlyphBorders(nullPrototypeRecord),
    {version: 1, visible: true, color: '#b0e8ff'});

  class SettingsRecord {
    constructor() {
      this.version = 1;
      this.visible = true;
      this.color = '#b0e8ff';
    }
  }
  const decoratedDate = Object.assign(new Date(0), {
    version: 1, visible: true, color: '#b0e8ff',
  });
  const decoratedClass = new SettingsRecord();
  const customPrototype = Object.assign(Object.create({extra: true}), {
    version: 1, visible: true, color: '#b0e8ff',
  });

  for (const value of [decoratedDate, decoratedClass, customPrototype]) {
    assert.throws(() => captureGlyphBorders(value), {code: 'GLYPH_BORDER_INVALID'});
    assert.deepEqual(readGlyphBorders(value), {version: 1, visible: false, color: '#b0e8ff'});
  }
});

test('hex input is normalized only by normalizeHex and rejects incomplete or decorated values', () => {
  assert.equal(normalizeHex('B0E8FF'), '#b0e8ff');
  assert.equal(normalizeHex('#B0e8Ff'), '#b0e8ff');
  for (const invalid of ['red', '#fff', '#12345678', ' #123456', '#123456 ', '#12']) {
    assert.throws(() => normalizeHex(invalid));
  }
});

test('HSV conversion handles primaries, endpoints, achromatic hue retention and RGB round trips', () => {
  assert.equal(hsvToHex({h: 0, s: 1, v: 1}), '#ff0000');
  assert.equal(hsvToHex({h: 120, s: 1, v: 1}), '#00ff00');
  assert.equal(hsvToHex({h: 240, s: 1, v: 1}), '#0000ff');
  assert.equal(hsvToHex({h: 359.999, s: 1, v: 1}), '#ff0000');
  assert.equal(hsvToHex({h: 0, s: 0, v: 0}), '#000000');
  assert.equal(hexToHsv('#000000', 240).h, 240);
  assert.equal(hexToHsv('#808080', 120).h, 120);
  for (const color of ['#b0e8ff', '#123456', '#ff8000', '#008080']) {
    assert.equal(hsvToHex(hexToHsv(color)), color);
  }
  const draft = {h: 240, s: 0.5, v: 0.75};
  assert.deepEqual(draft, {h: 240, s: 0.5, v: 0.75});
  assert.equal(hsvToHex(draft), '#6060bf');
});

test('HSV rejects non-finite and out-of-range values', () => {
  for (const value of [NaN, Infinity, -Infinity]) assert.throws(() => hsvToHex({h: value, s: 0, v: 0}));
  for (const draft of [{h: 360, s: 0, v: 0}, {h: 0, s: -0.1, v: 0}, {h: 0, s: 0, v: 1.1}]) {
    assert.throws(() => hsvToHex(draft));
  }
  assert.throws(() => hexToHsv('#000000', NaN));
});

test('HSL midpoint, black/white endpoints and grey hue memory preserve quantized RGB', () => {
  assert.equal(typeof hslToHex, 'function');
  for (const [h, color] of [[0, '#ff0000'], [60, '#ffff00'], [120, '#00ff00'], [180, '#00ffff'], [240, '#0000ff'], [300, '#ff00ff']]) {
    assert.equal(hslToHex({h, s: 1, l: .5}), color);
    assert.equal(hslToHex({h, s: .7, l: 0}), '#000000');
    assert.equal(hslToHex({h, s: .7, l: 1}), '#ffffff');
  }
  assert.deepEqual(hexToHsl('#ff0000'), {h: 0, s: 1, l: .5});
  for (const color of ['#000000', '#ffffff', '#808080']) assert.equal(hexToHsl(color, 217.25).h, 217.25);
  for (const color of ['#b0e8ff', '#123456', '#ff8000', '#008080', '#010203', '#fefdfc', '#808080', '#000000', '#ffffff']) {
    assert.equal(hslToHex(hexToHsl(color)), color);
  }
  assert.equal(hslToHex({h: 240, s: .5, l: .75}), '#9f9fdf');
});

test('HSL rejects non-finite, nonnumeric and out-of-range components and hue memory', () => {
  assert.equal(typeof hexToHsl, 'function');
  for (const key of ['h', 's', 'l']) for (const value of [NaN, Infinity, -Infinity, '0', null, undefined, -0.1]) {
    assert.throws(() => hslToHex({...{h: 0, s: .5, l: .5}, [key]: value}), TypeError);
  }
  for (const draft of [{h: 360, s: 0, l: 0}, {h: 0, s: 1.1, l: 0}, {h: 0, s: 0, l: 1.1}]) assert.throws(() => hslToHex(draft), TypeError);
  for (const hue of [NaN, Infinity, -1, 360, '0']) assert.throws(() => hexToHsl('#808080', hue), TypeError);
  for (const color of ['#fff', 'ffffff', 'red', null]) assert.throws(() => hexToHsl(color), TypeError);
});

test('HSL round trips saturated near-black and near-white RGB without range drift', () => {
  for (const color of ['#000001', '#010000', '#000100', '#fffffe', '#fffeff', '#feffff']) {
    const local = hexToHsl(color);
    assert.equal(local.s, 1);
    assert.equal(hslToHex(local), color);
  }
});
