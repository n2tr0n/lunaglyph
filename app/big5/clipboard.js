"use strict";
const {isDeepStrictEqual}=require("node:util");
const {captureRepresentations,parseEnvelope}=require("./clipboard-envelope");
function fail() { const e=new Error("Clipboard readback did not match written content");e.code="CLIPBOARD_VERIFY_FAILED";throw e; }
function createClipboardAdapter(electronClipboard) {
    if(!electronClipboard||typeof electronClipboard.write!=="function"||typeof electronClipboard.readText!=="function"||typeof electronClipboard.readHTML!=="function") throw new TypeError("Electron clipboard must provide write, readText and readHTML");
    return {
        async read(){return {text:electronClipboard.readText(),html:electronClipboard.readHTML()};},
        async write(representations){
            const expected=captureRepresentations(representations);
            const envelope=parseEnvelope(expected.html);
            if(!envelope) {const e=new Error("Clipboard write requires a valid tagged envelope");e.code="INVALID_CLIPBOARD";throw e;}
            electronClipboard.write({text:expected.text,html:expected.html});
            try {
                const actual=captureRepresentations(await this.read());
                const readback=parseEnvelope(actual.html);
                if(actual.text!==expected.text||!readback||!isDeepStrictEqual(readback,envelope)) fail();
            } catch {fail();}
            return true;
        }
    };
}
module.exports = {createClipboardAdapter};
