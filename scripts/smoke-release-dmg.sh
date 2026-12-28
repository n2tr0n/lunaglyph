#!/usr/bin/env bash
set -euo pipefail

dmg=$1
arch=$2
test "$(uname -m)" = "$arch"

scratch=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/lunaglyph-dmg.XXXXXX")
volume="$scratch/volume"
mkdir "$volume" "$scratch/smoke cwd"
hdiutil verify "$dmg"
hdiutil attach -readonly -nobrowse -mountpoint "$volume" "$dmg"
trap 'hdiutil detach "$volume"' EXIT
lipo "$volume/LunaGlyph.app/Contents/MacOS/LunaGlyph" -verify_arch x86_64 arm64
cp -R "$volume/LunaGlyph.app" "$scratch/LunaGlyph.app"
hdiutil detach "$volume"
trap - EXIT

MOEB5_ENABLE_GPU=0 node scripts/smoke-local-drawing.js \
    --exe "$scratch/LunaGlyph.app/Contents/MacOS/LunaGlyph" --cwd "$scratch/smoke cwd" \
    -- "--user-data-dir=$scratch/profile" --mcp
