const {hash} = require("../../../app/big5/util");

function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
}
function stateIdentity(state) { return hash(JSON.stringify(canonical(state))); }

module.exports = {stateIdentity};
