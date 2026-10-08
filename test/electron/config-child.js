const {app} = require("electron");
const path = require("node:path");
app.setPath("userData", process.argv[2]);
app.whenReady().then(() => {
    const prefs = require("../../app/prefs");
    if (prefs.peek("big5_default_config_path") !== process.argv[3]) process.exitCode = 2;
    app.quit();
}).catch(error => { console.error(error); process.exitCode = 1; app.quit(); });
