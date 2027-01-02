const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const scratch = fs.mkdtempSync('/tmp/opencode/moeb5-startup-');
const one = path.join(scratch, 'cli.ANS'), two = path.join(scratch, 'cli-two.ans');
fs.writeFileSync(one, 'A'); fs.writeFileSync(two, 'B');
const missing = path.join(scratch, 'missing.ans'), unsupported = path.join(scratch, 'unsupported.mb5');
const digit = path.join(scratch, 'split-digit.ans');
const digitHex = '1b5b33316d981b5b33326d41';
fs.writeFileSync(digit, Buffer.from(digitHex, 'hex'));
const openFolder = path.join(scratch, 'open-folder'), currentFolder = path.join(scratch, 'current-folder');
fs.mkdirSync(openFolder);
fs.mkdirSync(currentFolder);
const openArtwork = path.join(openFolder, 'open.ans'), currentArtwork = path.join(currentFolder, 'current.ans');
fs.writeFileSync(openArtwork, 'A');
fs.writeFileSync(currentArtwork, 'B');
const candidate = {defaultProfile: '0ad4749b9b77e4ebd65ab3dc0ee32f31b51774890e591b15ea7f8516e8652df8', defaultEntries: 19877};
const legacyFavourites = {version: 1, profiles: {
    [candidate.defaultProfile]: {revision: 1, favourites: ['41'], banks: [],
        navigation: {kind: 'fixed', bankId: null, page: 0}},
}};
const reviewFile = path.resolve('.local-corpus/font-recon/p51b-observed/candidate-config.json');
const reviewConfig = JSON.parse(fs.readFileSync(reviewFile, 'utf8'));
const unavailableFonts = ['missing', 'wrong'].map(kind => {
    const config = path.join(scratch, `${kind}-font.json`);
    const serifPath = kind === 'missing' ? path.join(scratch, 'missing.otf') : reviewConfig.observedGlyphFonts.deJavuPath;
    fs.writeFileSync(config, JSON.stringify({...reviewConfig, observedGlyphFonts: {...reviewConfig.observedGlyphFonts, serifPath}}));
    return {name: `${kind}-candidate-font`, args: [digit], environmentPath: config,
        preferences: {debug: false, sentinel: {preserve: true}, big5_default_config_path: process.env.MOEB5_LOCAL_CONFIG},
        expected: {windows: 1, errors: 0, setupError: kind === 'missing' ? 'ENOENT' : 'Pinned supplement fingerprint differs', setupErrorIncludes: true}};
});
const cases = [
    ...['environment'].flatMap(origin => ['recover', 'close'].map(action => ({
        name: `invalid-${origin}-${action}`, args: [one], environmentPath: origin === 'environment' ? '   ' : undefined,
        preferences: {debug: false, sentinel: {preserve: true}, big5_default_config_path: origin === 'environment' ? process.env.MOEB5_LOCAL_CONFIG : {invalid: true}},
        expected: {windows: 1, errors: 0, setupError: `Invalid ${origin} configuration path`, action, sources: [one], recoveryConfig: process.env.MOEB5_LOCAL_CONFIG},
    }))),
    ...[undefined, process.env.MOEB5_LOCAL_CONFIG, {obsolete: true}].map((remembered, index) => ({
        name: `normal-default-${index}`, args: [], environmentPath: undefined,
        preferences: {debug: false, sentinel: {preserve: true}, ...(remembered === undefined ? {} : {big5_default_config_path: remembered})},
        expected: {windows: 1, errors: 0, ...candidate, preservePreferences: true, checkLoading: index === 0},
    })),
    // Keep each heavy default-resource admission within the existing process
    // deadline, rather than serializing two admissions in one test process.
    {name: 'normal-new-after-explicit-config', args: [],
        expected: {windows: 1, errors: 0, checkNew: candidate.defaultProfile}},
    {name: 'normal-default-cli-split-digit', args: [digit], environmentPath: undefined,
        expected: {windows: 1, errors: 0, ...candidate, sources: [digit], digitHex}},
    {name: 'startup-shell-failure', args: [], environmentPath: undefined,
        preferences: {debug: false},
        expected: {windows: 1, errors: 0, shellFailure: true, setupError: 'Injected startup shell failure'}},
    {name: 'welcome-close-at-ready', args: [], expected: {windows: 1, errors: 0, closeOnReady: true}},
    ...['button','escape'].map(method => ({name: `welcome-close-${method}`, args: [],
        expected: {windows: 0, errors: 0, welcomeClose: method}})),
    {name: 'welcome-new-before-reveal', args: [], expected: {windows: 1, errors: 0, earlyNew: true}},
    ...(process.platform === 'linux' ? [{name: 'welcome-new-without-editor-paint', args: [],
        expected: {windows: 1, errors: 0, withoutEditorPaint: true}}] : []),
    {name: 'welcome-settings', args: [], preferences: {big5_glyph_borders: {version: 1, visible: false, color: '#123456', theme: 'light'}},
        expected: {windows: 1, errors: 0, welcomeSettings: true, welcomeReset: true, legacyLightTheme: true}},
    {name: 'renamed-profile-favourites', args: [], legacyPreferences: {big5_personal_character_banks: legacyFavourites},
        expected: {windows: 1, errors: 0, renamedPreferences: {hash: candidate.defaultProfile, expected: ['41']}}},
    {name: 'renamed-profile-existing-preferences', args: [], legacyPreferences: {big5_personal_character_banks: legacyFavourites},
        preferences: {debug: false},
        expected: {windows: 1, errors: 0, renamedPreferences: {hash: candidate.defaultProfile, expected: []}}},
    {name: 'renamed-profile-invalid-legacy', args: [], legacyPreferences: '{unclosed',
        expected: {windows: 1, errors: 0, renamedPreferences: {hash: candidate.defaultProfile, expected: []}}},
    {name: 'welcome-settings-os-open', args: [], expected: {windows: 1, errors: 0, welcomeSettings: true, settingsOSFile: one, sources: [one]}},
    {name: 'welcome-settings-menu-new-pending', args: [], expected: {windows: 1, errors: 0, menuNewPending: true}},
    {name: 'welcome-setup-recover', args: [], environmentPath: '   ',
        preferences: {debug: false, sentinel: {preserve: true}},
        expected: {windows: 1, errors: 0, setupError: 'Invalid environment configuration path', action: 'recover',
            recoveryConfig: process.env.MOEB5_LOCAL_CONFIG}},
    {name: 'welcome-open-ansi', args: [],
        expected: {welcomeOpen: 'ansi', windows: 2, errors: 1, sources: [one, two], missing, errorPaths: ['missing.ans']}},
    {name: 'artwork-picker-folders-save', userDataName: 'artwork-picker-folders', args: [],
        expected: {welcomeOpen: 'picker-folders', windows: 1, errors: 0, sources: [openArtwork],
            pickerFolders: {openFolder, currentFolder, currentArtwork}}},
    {name: 'artwork-picker-folders-restart', userDataName: 'artwork-picker-folders', args: [],
        expected: {windows: 1, errors: 0, pickerFolders: {openFolder, currentFolder, currentArtwork, restarted: true}}},
    {name: 'welcome-open-saved-ansi', args: [], environmentPath: undefined,
        expected: {welcomeOpen: 'saved-ansi', windows: 1, errors: 0, savedAnsi: path.join(scratch, 'welcome.ans')}},
    {name: 'welcome-open-existing', args: [],
        expected: {welcomeOpen: 'existing', windows: 1, errors: 0, sources: [one]}},
    {name: 'welcome-open-continue-after-close', args: [],
        expected: {welcomeOpen: 'continue-after-close', windows: 1, errors: 0, firstPath: one, sources: [two]}},
    {name: 'welcome-open-renderer-exit', args: [],
        expected: {welcomeOpen: 'renderer-exit', crashPath: one}},
    {name: 'welcome-open-unsupported-format', args: [],
        expected: {welcomeOpen: 'unsupported', unsupported}},
    ...['recover', 'close'].map(action => ({name: `welcome-open-setup-${action}`, args: [], environmentPath: '   ',
        preferences: {debug: false, sentinel: {preserve: true}},
        expected: {welcomeOpen: 'setup', windows: 1, errors: 0, sources: [one],
            setupError: 'Invalid environment configuration path', action, recoveryConfig: process.env.MOEB5_LOCAL_CONFIG}})),
    ...unavailableFonts,
    {name: 'no-file', args: [], expected: {windows: 1, errors: 0}},
    {name: 'obsolete-backend', args: ['--backend', 'legacy'], expected: {windows: 1, errors: 0, welcome: true}},
    {name: 'pre-ready-os-linux-simulation', args: [], expected: {windows: 1, errors: 0, sources: [one], preReadyOS: one}},
    {name: 'cli-multiple', args: [one, two, one], expected: {windows: 2, errors: 0, sources: [one, two]}},
    {name: 'cli-invalid', args: [path.join(scratch, 'stale.ans'), path.join(scratch, 'wrong.bin'), path.join(scratch, 'unsupported.mb5'), '123'], expected: {windows: 0, errors: 4, errorPaths: ['stale.ans', 'wrong.bin', 'unsupported.mb5', '123']}},
];
for (const item of cases) {
    if (process.env.MOEB5_STARTUP_CASE && !item.name.includes(process.env.MOEB5_STARTUP_CASE)) continue;
    const appData = path.join(scratch, item.userDataName || item.name);
    const userData = item.legacyPreferences ? path.join(appData, 'LunaGlyph') : appData;
    fs.mkdirSync(userData, {recursive: true});
    const legacyFile = path.join(appData, 'moebius', 'preferences.json');
    const legacyText = typeof item.legacyPreferences === 'string' ? item.legacyPreferences : JSON.stringify(item.legacyPreferences);
    if (item.legacyPreferences) {
        fs.mkdirSync(path.dirname(legacyFile));
        fs.writeFileSync(legacyFile, legacyText);
    }
    if (item.preferences) fs.writeFileSync(path.join(userData, 'preferences.json'), JSON.stringify(item.preferences));
    const resultFile = path.join(scratch, item.name + '.json');
    const env = {...process.env, MOEB5_STARTUP_USER_DATA: userData, MOEB5_STARTUP_RESULT: resultFile,
        MOEB5_STARTUP_EXPECT: JSON.stringify({welcome: !item.args.length && !item.expected.preReadyOS, ...item.expected})};
    if (item.legacyPreferences) env.XDG_CONFIG_HOME = appData;
    if (Object.hasOwn(item, 'environmentPath')) {
        if (item.environmentPath === undefined) delete env.MOEB5_LOCAL_CONFIG;
        else env.MOEB5_LOCAL_CONFIG = item.environmentPath;
    }
    const child = spawnSync(path.resolve('node_modules/.bin/electron'), [path.resolve('test/electron/startup-child.js'), ...item.args], {
        env,
        encoding: 'utf8', timeout: 20000,
    });
    console.log(item.name, child.stdout, child.stderr);
    assert.equal(child.status, 0, `${item.name}: real production startup failed (${child.error || ''})`);
    assert.ok(fs.existsSync(resultFile));
    if (item.legacyPreferences) {
        assert.equal(fs.readFileSync(legacyFile, 'utf8'), legacyText);
        const written = require('json5').parse(fs.readFileSync(path.join(userData, 'preferences.json'), 'utf8'));
        assert.equal(written.nick, 'LunaGlyph artist');
        assert.deepEqual(written.big5_personal_character_banks,
            item.preferences ? undefined : item.legacyPreferences.big5_personal_character_banks);
    }
    console.log('PASS:', item.name, fs.readFileSync(resultFile, 'utf8'));
}
