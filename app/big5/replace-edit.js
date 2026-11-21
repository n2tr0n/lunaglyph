"use strict";
const {captureReplacePlan} = require("./replace-command");
const {createReplaceWork, planReplaceWorkBatch} = require("./replace-work");

function planReplaceBatch(before, plan, profile) {
    const {from, to, targets} = captureReplacePlan(plan);
    const {work, ...result} = planReplaceWorkBatch(createReplaceWork(before, {from,to}, profile), targets);
    return Object.freeze(result);
}
module.exports = {planReplaceBatch};
