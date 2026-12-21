"use strict";
const {captureReplacePlan} = require("../../../app/big5/replace-command");
const {createReplaceWork, planReplaceWorkBatch} = require("../../../app/big5/replace-work");

function planReplaceBatch(before, plan, profile) {
    const {from, to, targets} = captureReplacePlan(plan);
    const {work, ...result} = planReplaceWorkBatch(createReplaceWork(before, {from,to}, profile), targets);
    return Object.freeze(result);
}
module.exports = {planReplaceBatch};
