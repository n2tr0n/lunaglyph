'use strict';

const DEFAULT_GLYPH_BORDERS = Object.freeze({
  version: 1,
  visible: false,
  color: '#b0e8ff',
});

function invalidRecord() {
  const error = new TypeError('Invalid glyph border settings');
  error.code = 'GLYPH_BORDER_INVALID';
  return error;
}

function captureGlyphBorders(value) {
  try {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw invalidRecord();
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw invalidRecord();
    const keys = ['version', 'visible', 'color'];
    const toggles = ['revealSampledGlyph', 'closeFavoritesOnBankSelect', 'allowBlockOverwrite'].filter(key => Object.hasOwn(value, key));
    keys.push(...toggles);
    const hasTheme = Object.hasOwn(value, 'theme');
    if (hasTheme) keys.push('theme');
    if (Reflect.ownKeys(value).length !== keys.length) {
      throw invalidRecord();
    }
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, 'value') || !descriptor.enumerable) {
        throw invalidRecord();
      }
    }
    const {version, visible, color, theme} = value;
    if (version !== 1 || typeof visible !== 'boolean' || typeof color !== 'string' ||
        !/^#[0-9a-f]{6}$/.test(color) ||
        (hasTheme && !['system', 'light', 'dark'].includes(theme)) ||
        toggles.some(key => typeof value[key] !== 'boolean')) throw invalidRecord();
    // Missing means enabled, including in preferences saved before this option.
    const settings = {version, visible, color};
    for (const key of toggles) if (!value[key]) settings[key] = false;
    if (hasTheme && theme !== 'system') settings.theme = theme;
    return settings;
  } catch (error) {
    if (error && error.code === 'GLYPH_BORDER_INVALID') throw error;
    throw invalidRecord();
  }
}

function readGlyphBorders(value) {
  try {
    return captureGlyphBorders(value);
  } catch (_) {
    return {...DEFAULT_GLYPH_BORDERS};
  }
}

function normalizeHex(text) {
  if (typeof text !== 'string' || !/^(?:#[0-9a-fA-F]{6}|[0-9a-fA-F]{6})$/.test(text)) {
    throw new TypeError('Expected six hexadecimal digits');
  }
  return `#${text.replace(/^#/, '').toLowerCase()}`;
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function hexToHsv(color, previousHue = 0) {
  if (typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color) ||
      !finiteNumber(previousHue) || previousHue < 0 || previousHue >= 360) {
    throw new TypeError('Invalid colour or previous hue');
  }
  const rgb = color.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255);
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = previousHue;
  if (delta !== 0) {
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
    if (h < 0) h += 360;
  }
  return {h, s: max === 0 ? 0 : delta / max, v: max};
}

function hsvToHex({h, s, v}) {
  if (![h, s, v].every(finiteNumber) || h < 0 || h >= 360 || s < 0 || s > 1 || v < 0 || v > 1) {
    throw new TypeError('Invalid HSV values');
  }
  const chroma = v * s;
  const sector = h / 60;
  const x = chroma * (1 - Math.abs((sector % 2) - 1));
  let rgb;
  if (sector < 1) rgb = [chroma, x, 0];
  else if (sector < 2) rgb = [x, chroma, 0];
  else if (sector < 3) rgb = [0, chroma, x];
  else if (sector < 4) rgb = [0, x, chroma];
  else if (sector < 5) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];
  const m = v - chroma;
  return `#${rgb.map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}

function hexToHsl(color, previousHue = 0) {
  const {h} = hexToHsv(color, previousHue);
  const rgb = color.slice(1).match(/../g).map(part => parseInt(part, 16));
  const max = Math.max(...rgb), min = Math.min(...rgb), delta = max - min;
  const sum = max + min, l = sum / 510;
  // Integer RGB arithmetic keeps saturated colours exactly in range near the endpoints.
  return {h, s: delta === 0 ? 0 : delta / (sum <= 255 ? sum : 510 - sum), l};
}

function hslToHex({h, s, l}) {
  if (![h, s, l].every(finiteNumber) || h < 0 || h >= 360 || s < 0 || s > 1 || l < 0 || l > 1) {
    throw new TypeError('Invalid HSL values');
  }
  const v = l + s * Math.min(l, 1 - l);
  return hsvToHex({h, s: v === 0 ? 0 : 2 * (1 - l / v), v});
}

module.exports = {
  DEFAULT_GLYPH_BORDERS,
  captureGlyphBorders,
  readGlyphBorders,
  normalizeHex,
  hexToHsv,
  hsvToHex,
  hexToHsl,
  hslToHex,
};
