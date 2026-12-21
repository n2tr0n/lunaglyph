const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '../..');
const retiredPaths = [
    'app/legacy-controller.js', 'server.js', 'app/server.js', 'app/discord.js',
    'app/web_client/script.js', 'app/web_client/web_canvas.js', 'app/web_client/web_doc.js',
    'server/index.html', 'server/script.js', 'server/style.css',
    'app/big5/project.js', 'app/big5/project-io.js', 'app/big5/resources.js',
    'test/big5/project.test.js', 'test/big5/project-io.test.js',
    'test/big5/project-save-failures.test.js', 'test/big5/resources.test.js',
    'test/electron/legacy-tests.js', 'test/electron/modal-tests.js'
];
const removedPackages = ['browserify', 'express', 'ws', 'discord-rpc', 'discord.js', 'jquery', 'react', 'react-dom'];
const retainedVersions = {
    '@electron/remote': '2.1', electron: '28.0', 'electron-builder': '24.9', json5: '2.2',
    'linkify-plugin-ticket': '4.1', 'linkify-string': '4.1', linkifyjs: '4.1', minimist: '1.2', 'upng-js': '2.1'
};

test('retired_direct_dependencies_are_absent', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
    for (const name of removedPackages) {
        for (const manifest of [pkg, lock.packages['']]) {
            assert.equal(Object.hasOwn(manifest.dependencies || {}, name), false, name);
            assert.equal(Object.hasOwn(manifest.devDependencies || {}, name), false, name);
        }
    }
});

test('retained_direct_dependency_versions_are_unchanged', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    for (const [name, version] of Object.entries(retainedVersions)) {
        assert.equal(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name], version, name);
    }
});

test('lockfile_retirement_matches_task1_records_except_npm_classification_flags', () => {
    const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/package-lock-baseline.json'), 'utf8'));
    const current = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
    const classificationFlags = new Set(['dev', 'optional', 'devOptional']);
    const baselinePaths = baseline.packagePaths;
    const currentPaths = Object.keys(current.packages).filter(name => name.startsWith('node_modules/'));
    const removedPaths = baselinePaths.filter(name => !Object.hasOwn(current.packages, name));
    assert.equal(removedPaths.length, 226, 'exclusive package branches removed');
    assert.deepEqual(currentPaths.filter(name => !Object.hasOwn(baseline.packages, name)), [], 'no package records added');

    const changedRecords = [];
    for (const name of Object.keys(baseline.packages)) {
        const before = baseline.packages[name];
        const after = current.packages[name];
        if (!after) continue;
        const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
        const changedFields = [];
        for (const key of keys) {
            if (JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
            assert.equal(classificationFlags.has(key), true, `${name}.${key} changed`);
            changedFields.push(key);
        }
        if (changedFields.length) changedRecords.push([name, changedFields.sort()]);
    }
    assert.deepEqual(changedRecords.sort(([left], [right]) => left.localeCompare(right)), [
        ['node_modules/buffer', ['optional']],
        ['node_modules/define-data-property', ['devOptional', 'optional']],
        ['node_modules/define-properties', ['devOptional', 'optional']],
        ['node_modules/fast-deep-equal', ['dev']],
        ['node_modules/function-bind', ['devOptional', 'optional']],
        ['node_modules/get-intrinsic', ['devOptional', 'optional']],
        ['node_modules/gopd', ['devOptional', 'optional']],
        ['node_modules/has-property-descriptors', ['devOptional', 'optional']],
        ['node_modules/has-proto', ['devOptional', 'optional']],
        ['node_modules/has-symbols', ['devOptional', 'optional']],
        ['node_modules/hasown', ['devOptional', 'optional']],
        ['node_modules/ieee754', ['optional']],
        ['node_modules/lodash', ['dev']],
        ['node_modules/node-addon-api', ['dev']],
        ['node_modules/object-keys', ['devOptional', 'optional']]
    ], 'only reviewed npm-derived classification changes are present');
});

test('exclusive_legacy_entrypoints_are_absent', () => {
    for (const name of retiredPaths) assert.equal(fs.existsSync(path.resolve(root, name)), false, name);
    assert.equal(Object.hasOwn(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts, 'build-script'), false);
});

test('preserved_migration_and_attribution_sources_exist', () => {
    const preservedPaths = [
        'LICENSE.txt', 'app/big5-config-ipc.js', 'app/big5-config-validation.js',
        'app/big5/config-selection.js', 'app/big5/controller.js', 'app/big5/font-resource.js',
        'app/big5/geometry.js', 'app/big5/history.js', 'app/big5/import.js', 'app/big5/input.js',
        'app/big5/model.js', 'app/big5/operations.js', 'app/big5/panel.js', 'app/big5/preference-store.js',
         'app/big5/profile-config.js', 'app/big5/profile.js', 'app/big5/renderer.js', 'app/big5/resource-bundle.js', 'app/big5/runtime.js',
        'app/big5/session.js', 'app/big5/util.js', 'app/controller.js', 'app/css/acknowledgements.css',
        'app/css/big5.css', 'app/css/changelog.css', 'app/css/cheatsheet.css', 'app/css/connecting.css',
        'app/css/controlcharacters.css', 'app/css/document.css', 'app/css/fkey_prefs.css', 'app/css/global.css',
        'app/css/new_connection.css', 'app/css/numpad_mappings.css', 'app/css/preferences.css',
        'app/css/rendering.css', 'app/css/requester.css', 'app/css/splash_screen.css', 'app/css/toolbar.css',
        'app/document/doc.js', 'app/document/input/keyboard.js', 'app/document/input/mouse.js',
        'app/document/palette.js', 'app/document/tools/brush.js', 'app/document/tools/brushes.js',
        'app/document/tools/clipboard.js', 'app/document/tools/cursor.js', 'app/document/tools/ellipse_filled.js',
        'app/document/tools/ellipse_outline.js', 'app/document/tools/fill.js', 'app/document/tools/line.js',
        'app/document/tools/overlay.js', 'app/document/tools/rectangle_filled.js',
        'app/document/tools/rectangle_outline.js', 'app/document/tools/sample.js', 'app/document/tools/select.js',
        'app/document/tools/shifter.js', 'app/document/ui/canvas.js', 'app/document/ui/chat.js',
        'app/document/ui/ui.js', 'app/document/ui/workspace-controls.js', 'app/document/ui/workspace-view.js',
        'app/file-routing.js', 'app/fonts/amiga/MicroKnight.F16', 'app/fonts/amiga/MicroKnightPlus.F16',
        'app/fonts/amiga/P0T-NOoDLE.F16', 'app/fonts/amiga/TopazPlus_a1200.F16',
        'app/fonts/amiga/TopazPlus_a500.F16', 'app/fonts/amiga/Topaz_a1200.F16',
        'app/fonts/amiga/Topaz_a500.F16', "app/fonts/amiga/mO'sOul.F16", 'app/fonts/c64/PETSCII shifted.F08',
        'app/fonts/c64/PETSCII unshifted.F08', 'app/fonts/ibm/CP437.F08', 'app/fonts/ibm/CP437.F14',
        'app/fonts/ibm/CP437.F16', 'app/fonts/ibm/CP437.F19', 'app/fonts/ibm/CP737.F08',
        'app/fonts/ibm/CP737.F14', 'app/fonts/ibm/CP737.F16', 'app/fonts/ibm/CP775.F08',
        'app/fonts/ibm/CP775.F14', 'app/fonts/ibm/CP775.F16', 'app/fonts/ibm/CP850.F08',
        'app/fonts/ibm/CP850.F14', 'app/fonts/ibm/CP850.F16', 'app/fonts/ibm/CP850.F19',
        'app/fonts/ibm/CP851.F08', 'app/fonts/ibm/CP851.F14', 'app/fonts/ibm/CP851.F16',
        'app/fonts/ibm/CP851.F19', 'app/fonts/ibm/CP852.F08', 'app/fonts/ibm/CP852.F14',
        'app/fonts/ibm/CP852.F16', 'app/fonts/ibm/CP852.F19', 'app/fonts/ibm/CP853.F08',
        'app/fonts/ibm/CP853.F14', 'app/fonts/ibm/CP853.F16', 'app/fonts/ibm/CP853.F19',
        'app/fonts/ibm/CP855.F08', 'app/fonts/ibm/CP855.F14', 'app/fonts/ibm/CP855.F16',
        'app/fonts/ibm/CP857.F08', 'app/fonts/ibm/CP857.F14', 'app/fonts/ibm/CP857.F16',
        'app/fonts/ibm/CP860.F08', 'app/fonts/ibm/CP860.F14', 'app/fonts/ibm/CP860.F16',
        'app/fonts/ibm/CP860.F19', 'app/fonts/ibm/CP861.F08', 'app/fonts/ibm/CP861.F14',
        'app/fonts/ibm/CP861.F16', 'app/fonts/ibm/CP861.F19', 'app/fonts/ibm/CP862.F08',
        'app/fonts/ibm/CP862.F14', 'app/fonts/ibm/CP862.F16', 'app/fonts/ibm/CP863.F08',
        'app/fonts/ibm/CP863.F14', 'app/fonts/ibm/CP863.F16', 'app/fonts/ibm/CP863.F19',
        'app/fonts/ibm/CP864.F08', 'app/fonts/ibm/CP864.F14', 'app/fonts/ibm/CP864.F16',
        'app/fonts/ibm/CP865.F08', 'app/fonts/ibm/CP865.F14', 'app/fonts/ibm/CP865.F16',
        'app/fonts/ibm/CP865.F19', 'app/fonts/ibm/CP866.F08', 'app/fonts/ibm/CP866.F14',
        'app/fonts/ibm/CP866.F16', 'app/fonts/ibm/CP869.F08', 'app/fonts/ibm/CP869.F14',
        'app/fonts/ibm/CP869.F16', 'app/hourly_saver.js', 'app/html/acknowledgements.html',
        'app/html/changelog.html', 'app/html/cheatsheet.html', 'app/html/connecting.html',
        'app/html/controlcharacters.html', 'app/html/document.html', 'app/html/fkey_prefs.html',
        'app/html/new_connection.html', 'app/html/numpad_mappings.html', 'app/html/preferences.html',
        'app/html/rendering.html', 'app/html/resize.html', 'app/html/sauce.html',
        'app/html/select_attribute.html', 'app/html/splash_screen.html', 'app/img/active_indicator.png',
        'app/img/arrow_left.png', 'app/img/arrow_right.png', 'app/img/away_indicator.png', 'app/img/brush.png',
        'app/img/crosshair.png', 'app/img/crosshair_2x.png', 'app/img/ellipse.png', 'app/img/ellipse_filled.png',
        'app/img/ellipse_outline.png', 'app/img/fill.png', 'app/img/idle_indicator.png', 'app/img/line.png',
        'app/img/rectangle.png', 'app/img/rectangle_filled.png', 'app/img/rectangle_outline.png',
        'app/img/sample.png', 'app/img/select.png', 'app/img/selected_bg.png', 'app/img/selected_fg.png',
        'app/img/selection_border.gif', 'app/img/selection_border_operation.gif', 'app/img/shifter.png',
        'app/img/web_indicator.png', 'app/libtextmode/ansi.js', 'app/libtextmode/binary_text.js',
        'app/libtextmode/canvas.js', 'app/libtextmode/encodings.js', 'app/libtextmode/font.js',
        'app/libtextmode/libtextmode.js', 'app/libtextmode/palette.js', 'app/libtextmode/textmode.js',
        'app/libtextmode/xbin.js', 'app/modals/fkey_prefs.js', 'app/modals/resize.js', 'app/modals/sauce.js',
        'app/modals/select_attribute.js', 'app/prefs.js', 'app/senders.js', 'app/touchbar.js',
        'app/windows/acknowledgements.js', 'app/windows/changelog.js', 'app/windows/cheatsheet.js',
        'app/windows/controlcharacters.js', 'app/windows/new_connection.js', 'app/windows/numpad_mappings.js',
        'app/windows/preferences.js', 'app/windows/splash_screen.js',
        'build/active_indicator.pxd/QuickLook/Icon.tiff', 'build/active_indicator.pxd/QuickLook/Preview.tiff',
        'build/active_indicator.pxd/QuickLook/Thumbnail.tiff', 'build/active_indicator.pxd/metadata.info',
        'build/alpha-king-moebius-masked.ans', 'build/ans/6.5.ans', 'build/ans/MB4K.ans',
        'build/ans/acknowledgements.ans', 'build/ans/anst-moebius.ans', 'build/ans/changelog.ans',
        'build/ans/cheatsheet.ans', 'build/ans/controlcharacters.ans', 'build/ans/numpad_mappings.ans',
        'build/away_indicator.pxd/QuickLook/Icon.tiff', 'build/away_indicator.pxd/QuickLook/Preview.tiff',
        'build/away_indicator.pxd/QuickLook/Thumbnail.tiff', 'build/away_indicator.pxd/metadata.info',
        'build/document_icon.icns', 'build/document_icon.ico', 'build/icon.icns', 'build/icon.ico',
        'build/icon.png', 'build/icons/facebook_page_profile.png', 'build/icons/icon_1024x1024.png',
        'build/icons/icon_128x128.png', 'build/icons/icon_16x16.png', 'build/icons/icon_256x256.png',
        'build/icons/icon_32x32.png', 'build/icons/icon_512x512.png',
        'build/idle_indicator.pxd/QuickLook/Icon.tiff', 'build/idle_indicator.pxd/QuickLook/Preview.tiff',
        'build/idle_indicator.pxd/QuickLook/Thumbnail.tiff', 'build/idle_indicator.pxd/metadata.info',
        'build/png/controlcharacters.png', 'build/web_indicator.pxd/QuickLook/Icon.tiff',
        'build/web_indicator.pxd/QuickLook/Preview.tiff', 'build/web_indicator.pxd/QuickLook/Thumbnail.tiff',
        'build/web_indicator.pxd/metadata.info', 'test/big5/compare.test.js', 'test/big5/config-ipc.test.js',
        'test/big5/config-persistence.test.js', 'test/big5/config-selection.test.js', 'test/big5/corpus-cli.test.js',
        'test/big5/corpus-profile.test.js', 'test/big5/corpus.test.js', 'test/big5/file-routing.test.js',
        'test/big5/font-resource.test.js', 'test/big5/geometry.test.js', 'test/big5/helpers.js',
        'test/big5/history.test.js', 'test/big5/import.test.js', 'test/big5/local-import.test.js',
        'test/big5/local-profile.test.js', 'test/big5/model.test.js', 'test/big5/operations.test.js',
        'test/big5/profile-config.test.js', 'test/big5/profile.test.js', 'test/big5/session.test.js',
        'test/big5/workflow.test.js', 'test/electron/authentic-workflow-harness.js',
        'test/electron/config-child.js', 'test/electron/config-harness.js', 'test/electron/config-tests.js',
        'test/electron/corpus-harness.js', 'test/electron/corpus-tests.js', 'test/electron/renderer-harness.js',
        'test/electron/renderer-tests.js', 'test/electron/request-tests.js', 'test/electron/resource-tests.js',
        'test/electron/routing-harness.js', 'test/electron/routing-tests.js', 'test/electron/runtime-harness.js',
        'test/electron/session-tests.js', 'test/electron/setup-tests.js', 'test/electron/startup-child.js',
        'test/electron/startup-process-tests.js', 'test/electron/startup-tests.js', 'test/electron/ui-harness.js',
        'test/electron/window-tests.js', 'test/electron/workflow-tests.js'
    ];
    assert.equal(preservedPaths.length, 276, 'Reviewed public preservation inventory size');
    for (const name of preservedPaths) assert.equal(fs.existsSync(path.resolve(root, name)), true, name);
    // These literal requires occur inside renderer JavaScript strings. Their
    // resolution base is app/html/document.html, or an absolute path is built
    // by the harness; they are not imports relative to this test module.
    const scannerContextExceptions = new Map([
        ['test/electron/authentic-workflow-harness.js', new Set(['../big5/controller'])],
        ['test/electron/resource-tests.js', new Set(['../big5/controller'])],
        ['test/electron/setup-tests.js', new Set(['../big5/controller'])],
        ['test/electron/startup-child.js', new Set(['../big5/controller', '../big5/character-banks'])],
        ['test/electron/startup-tests.js', new Set(['../big5/controller'])],
        ['test/electron/ui-harness.js', new Set(['../big5/controller'])],
        ['test/electron/corpus-harness.js', new Set(['../../scripts/big5-corpus.js'])],
        ['test/electron/renderer-harness.js', new Set(['../../scripts/big5-compare.js', '../../scripts/big5-renderer.js'])]
    ]);
    const moduleExists = target => ['', '.js', '.json', '.node'].some(ext => fs.existsSync(target + ext)) || fs.existsSync(path.join(target, 'index.js'));
    for (const name of preservedPaths.filter(name => name.endsWith('.js'))) {
        const source = fs.readFileSync(path.resolve(root, name), 'utf8');
        for (const match of source.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) {
            const target = path.resolve(path.dirname(path.resolve(root, name)), match[1]);
            if (scannerContextExceptions.get(name)?.has(match[1])) continue;
            assert.ok(moduleExists(target), `${name}: ${match[1]}`);
        }
    }
});

test('application_source_has_no_inert_legacy_registrar', () => {
    for (const name of ['app/moebius.js', 'app/menu.js']) {
        const source = fs.readFileSync(path.resolve(__dirname, '../..', name), 'utf8');
        assert.doesNotMatch(source, /ipcMain:\s*\{on\(\)\s*\{\}\}/);
        assert.doesNotMatch(source, /if\s*\(false\)/);
    }
    assert.equal(fs.existsSync(path.resolve(__dirname, '../../app/backend-ipc.js')), false);
    assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname, '../../app/window.js'), 'utf8'), /backend-ipc/);
});

test('builder_associations_match_supported_file_routes', () => {
    const yaml = fs.readFileSync(path.join(root, 'electron-builder.yml'), 'utf8');
    const extensions = [...yaml.matchAll(/^\s+- ext:\s*\.?([a-z0-9]+)\s*$/gm)].map(match => match[1]);
    assert.deepEqual(extensions.sort(), ['ans']);
});
