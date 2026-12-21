"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");

async function write(state, file) {
    const configPath = path.resolve("app/big5/data/private-slots-default-config.json");
    const bundle = await require("../../app/big5/resource-bundle").loadResourceBundle(configPath);
    await fs.writeFile(file, require("../../app/big5/ansi-write").encodeAnsi(state, bundle), {flag: "wx"});
}

module.exports = {write};
