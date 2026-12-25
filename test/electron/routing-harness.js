const {app} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
require('../../app/big5/runtime').configureSoftwareRuntime(app);
app.setAppPath(path.resolve(__dirname, '../..'));
const scratch = fs.mkdtempSync('/tmp/opencode/moeb5-routing-');
app.setPath('userData', scratch);
const timeout = setTimeout(() => { console.error('Routing timeout'); app.exit(1); }, 60000);
app.whenReady().then(async () => {
    const main = require('../../app/moebius');
    const win = await main.new_document_window({configPath: process.env.MOEB5_LOCAL_CONFIG, backend: 'big5'});
    console.log(await require(process.argv.includes('--startup') ? './startup-tests' : './routing-tests').run({win, scratch}));
    clearTimeout(timeout); app.exit(0);
}).catch(error => { console.error(error); clearTimeout(timeout); app.exit(1); });
