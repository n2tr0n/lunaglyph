import assert from "node:assert/strict";
import test from "node:test";
import { verifyBlankTile } from "./replay-pixels.mjs";

test("blank controls check every pixel against its half's expected background", () => {
    const black = [0, 0, 0, 255];
    const blue = [0, 0, 128, 255];
    const pixels = Uint8ClampedArray.from([...black, ...blue, ...black, ...blue]);
    assert.deepEqual(verifyBlankTile(pixels, 1, [black, blue]).inkByHalf, [0, 0]);
    // A corrupt blue pixel on the second scanline leaves both sampled corners intact.
    pixels[14] = 0;
    assert.throws(() => verifyBlankTile(pixels, 1, [black, blue]), /Blank Canvas control has 0\/1 off-background pixels/);
});
