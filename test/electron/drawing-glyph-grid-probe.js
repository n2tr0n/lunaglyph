const {app, BrowserWindow} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
require("../../app/big5/runtime").configureSoftwareRuntime(app);

app.whenReady().then(async () => {
    if (!process.argv[2]) throw Error("Supply an output PNG path");
    const win = new BrowserWindow({show:false, webPreferences:{nodeIntegration:true, contextIsolation:false,sandbox:false}});
    await win.loadURL("data:text/html,<html></html>");
    const preview = await win.webContents.executeJavaScript(`(${run})(${JSON.stringify(path.resolve(__dirname,"../.."))})`);
    fs.writeFileSync(process.argv[2], Buffer.from(preview.png.split(",")[1], "base64"), {flag:"wx"});
    console.log(preview.edges);
    app.exit(0);
}).catch(error => { console.error(error); app.exit(1); });

async function run(root) {
    const {profile, renderer, rendering} = await require(`${root}/app/big5/resource-bundle`).loadResourceBundle(
        `${root}/app/big5/data/private-slots-default-config.json`);
    const candidates = [
        ["Horizontal","─",["─","—","–","‐","－"]],
        ["Upper/lower","▔",["▔","￣","＿"]],
        ["Vertical","│",["│","｜","∣","∥"]],
        ["Diagonals","╱",["╱","／","∕","╲","＼","╳","×"]],
        ["Details","·",["·","・","‧","•","．","●","○","　"," "]],
        ["Pointers","→",["←","→","↑","↓","↔","↕","◄","▶","☞","☛"]]
    ];
    const canvas = document.createElement("canvas"); canvas.width=760; canvas.height=390;
    const ctx=canvas.getContext("2d"); ctx.fillStyle="#161616"; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.font="12px monospace";
    const entries=profile.entries(), edges=[];
    for (const [row,[label, reference, glyphs]] of candidates.entries()) {
        const ref=entries.find(e=>e.unicode===reference);
        const refTile=await tile(ref);
        const y=row*64;
        ctx.fillStyle="#eee"; ctx.fillText(label, 8,y+13);
        let col=0;
        for (const ch of glyphs) for (const entry of entries.filter(e=>e.unicode===ch && renderer.glyphStatus(e.bytes).available)) {
            const x=8+col++*51, candidate=await tile(entry), key=Buffer.from(entry.bytes).toString("hex");
            ctx.drawImage(refTile,x,y+20); ctx.drawImage(candidate,x+refTile.width,y+20);
            ctx.fillText(key,x,y+55);
            const c=candidate.getContext("2d").getImageData(0,0,candidate.width,candidate.height).data;
            const ink=(x,y)=>c[(y*candidate.width+x)*4]>32;
            const edge = (n, fn)=>Array.from({length:n},(_,i)=>i).filter(fn).join(",")||"-";
            edges.push(`${label} ${key} ${ch}: L${edge(20,i=>ink(0,i))} R${edge(20,i=>ink(candidate.width-1,i))} T${edge(candidate.width,i=>ink(i,0))} B${edge(candidate.width,i=>ink(i,19))}`);
        }
    }
    async function tile(entry) { return (await renderer.renderGlyph({bytes:entry.bytes,rendering,attrs:Array.from({length:entry.width},()=>({fg:15,bg:0}))})).canvas; }
    return {png:canvas.toDataURL(), edges:edges.join("\n")};
}
