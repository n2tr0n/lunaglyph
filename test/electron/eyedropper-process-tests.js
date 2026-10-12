const {spawnSync}=require("node:child_process"),assert=require("node:assert/strict"),path=require("node:path");
const result=spawnSync(path.resolve("node_modules/.bin/electron"),[path.resolve("test/electron/eyedropper-harness.js"),...process.argv.slice(2)],{env:process.env,encoding:"utf8",timeout:115000});
console.log(result.stdout,result.stderr);assert.equal(result.status,0,"Eyedropper production interaction completes");
