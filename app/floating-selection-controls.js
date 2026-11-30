"use strict";

const controls = Object.freeze([
    {id: "flip_selection_x", key: "x", label: "Flip Left/Right (X)", command: {type: "transformPreview", direction: "x"}},
    {id: "flip_selection_y", key: "y", label: "Flip Top/Bottom (Y)", command: {type: "transformPreview", direction: "y"}},
    {id: "rotate_selection", key: "r", label: "Rotate Clockwise (R)", command: {type: "transformPreview", direction: "r"}},
    {id: "center_selection", key: "=", label: "Center Horizontally (=)", command: {type: "centerPreview"}},
    {id: "stamp_selection", key: "s", label: "Stamp (S)", command: {type: "stampPreview"}},
    {id: "selection_over", key: "o", label: "Over (O)", command: {type: "setPreviewPlacementMode", mode: "over"}},
    {id: "selection_underneath", key: "u", label: "Underneath (U)", command: {type: "setPreviewPlacementMode", mode: "underneath"}},
    {id: "selection_transparent", key: "t", label: "Transparent (T)", command: {type: "setPreviewPlacementMode", mode: "transparent"}}
].map(control => Object.freeze({...control, command: Object.freeze(control.command)})));

module.exports = controls;
