const {spawnSync}=require("node:child_process"),path=require("node:path");
const result=spawnSync(path.resolve("node_modules/.bin/electron"),[path.resolve("test/electron/fill-harness.js"),...process.argv.slice(2)],{env:process.env,encoding:"utf8",timeout:115000});
console.log(result.stdout,result.stderr);
const marker=process.env.MOEB5_FILL_ACCEPTANCE==="1"?"PASS: Fill acceptance mode complete":process.env.MOEB5_FILL_PROOF==="1"?"PASS: Fill proof mode complete":process.argv.includes("--hover-only")?"PASS: Fill hover-only mode complete":"PASS: Fill full mode complete";
require("./test-process-result").validateProcessResult(result,marker);
