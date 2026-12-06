export function inkByHalf(tile, reference, halfWidth) {
    const counts = [0, 0];
    for (let i = 0; i < tile.length; i += 4) {
        if (tile[i] !== reference[i] || tile[i + 1] !== reference[i + 1] ||
            tile[i + 2] !== reference[i + 2] || tile[i + 3] !== reference[i + 3]) {
            const column = (i / 4) % (2 * halfWidth);
            counts[column < halfWidth ? 0 : 1]++;
        }
    }
    return counts;
}

export function verifyBlankTile(pixels, halfWidth, backgrounds) {
    const reference = new Uint8ClampedArray(pixels.length);
    for (let i = 0; i < reference.length; i += 4) {
        const column = (i / 4) % (2 * halfWidth);
        reference.set(backgrounds[column < halfWidth ? 0 : 1], i);
    }
    const counts = inkByHalf(pixels, reference, halfWidth);
    if (counts.some(Boolean)) {
        throw new Error(`Blank Canvas control has ${counts.join("/")} off-background pixels`);
    }
    return { inkByHalf: counts, backgrounds };
}
