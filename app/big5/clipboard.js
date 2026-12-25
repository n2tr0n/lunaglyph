"use strict";
const {isDeepStrictEqual}=require("node:util");
const {captureRepresentations,parseEnvelope}=require("./clipboard-envelope");
function fail() { const e=new Error("Clipboard readback did not match written content");e.code="CLIPBOARD_VERIFY_FAILED";throw e; }
function createClipboardAdapter(clipboard) {
    if (!clipboard || typeof clipboard.write !== "function" || typeof clipboard.read !== "function") {
        throw new TypeError("Clipboard transport must provide read and write");
    }
    return {
        async read(){return clipboard.read();},
        async write(representations){
            const expected=captureRepresentations(representations);
            const envelope=parseEnvelope(expected.html);
            if(!envelope) {const e=new Error("Clipboard write requires a valid tagged envelope");e.code="INVALID_CLIPBOARD";throw e;}
            await clipboard.write(expected);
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
