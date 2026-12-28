const fs = require("node:fs");
const {nativeImage} = require("electron");
const {fail} = require("./util");

const maxFileBytes = 16 * 1024 * 1024;
const maxPixels = 16_000_000;
const maxSide = 8192;
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function unreadable() {
    fail("INVALID_REFERENCE_IMAGE", "The selected PNG or JPEG could not be read.");
}

function readImageBytes(file) {
    const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0));
    try {
        const stat = fs.fstatSync(fd);
        if (!stat.isFile()) unreadable();
        if (stat.size > maxFileBytes) fail("REFERENCE_IMAGE_TOO_LARGE", "Choose an image file no larger than 16 MiB.");

        // Use the same bounded bytes for the size check and for decoding.
        // An extra byte detects a file that grows while it is being read.
        const bytes = Buffer.alloc(stat.size + 1);
        let offset = 0;
        while (offset < bytes.length) {
            const count = fs.readSync(fd, bytes, offset, bytes.length - offset, null);
            if (count === 0) break;
            offset += count;
        }
        if (offset !== stat.size) unreadable();
        return bytes.subarray(0, offset);
    } finally {
        fs.closeSync(fd);
    }
}

function imageDimensions(bytes) {
    if (bytes.length >= 33 && bytes.subarray(0, 8).equals(pngSignature) &&
        bytes.readUInt32BE(8) === 13 && bytes.toString("ascii", 12, 16) === "IHDR") {
        return {width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20)};
    }

    if (bytes.length < 2 || bytes.readUInt16BE(0) !== 0xffd8) unreadable();
    // JPEG metadata can precede the Start of Frame segment that holds the dimensions.
    let offset = 2;
    while (bytes[offset] === 0xff) {
        while (bytes[offset] === 0xff) offset++;
        const marker = bytes[offset++];
        if (marker === 0 || marker === 1 || (marker >= 0xd0 && marker <= 0xda) ||
            offset + 2 > bytes.length) break;
        const length = bytes.readUInt16BE(offset);
        if (length < 2 || offset + length > bytes.length) break;
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
            if (length < 8) break;
            return {width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3)};
        }
        offset += length;
    }
    unreadable();
}

function checkDimensions({width, height}) {
    if (width < 1 || height < 1) unreadable();
    if (width > maxSide || height > maxSide || width * height > maxPixels) {
        fail("REFERENCE_IMAGE_TOO_LARGE", "Choose an image with at most 16 million pixels and no side over 8,192 pixels.");
    }
}

function referenceImageDataUrl(file) {
    if (!file || !/\.(png|jpe?g)$/i.test(file)) fail("INVALID_REFERENCE_IMAGE", "Choose a PNG or JPEG image.");
    const bytes = readImageBytes(file);
    checkDimensions(imageDimensions(bytes));
    const image = nativeImage.createFromBuffer(bytes);
    if (image.isEmpty()) unreadable();
    checkDimensions(image.getSize());
    return image.toDataURL();
}

module.exports = {referenceImageDataUrl};
