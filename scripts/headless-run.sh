#!/usr/bin/env bash
# Run one command on an isolated, authenticated Xvfb display.
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
cd -- "$root"

if command -v xvfb-run >/dev/null 2>&1 && command -v Xvfb >/dev/null 2>&1; then
    runner=$(command -v xvfb-run)
    test_path=$PATH
else
    tools=${MOEB5_HEADLESS_TOOLS:-$HOME/.local/share/moeb5ius/headless}
    runner=$tools/usr/bin/xvfb-run
    test_path=$tools/usr/bin:$PATH
fi

for tool in "$runner"; do
    if [[ ! -x $tool ]]; then
        printf 'Headless prerequisite missing: executable xvfb-run not found at %s. See docs/development/headless-testing.md.\n' "$tool" >&2
        exit 127
    fi
done
if ! PATH=$test_path command -v Xvfb >/dev/null 2>&1; then
    printf 'Headless prerequisite missing: Xvfb is not available with the selected xvfb-run. See docs/development/headless-testing.md.\n' >&2
    exit 127
fi
if ! PATH=$test_path command -v xauth >/dev/null 2>&1; then
    printf 'Headless prerequisite missing: xauth is required for authenticated Xvfb.\n' >&2
    exit 127
fi
if (($# == 0)); then
    printf 'Usage: scripts/headless-run.sh COMMAND [ARG ...]\n' >&2
    exit 2
fi

config=${MOEB5_HEADLESS_CONFIG:-$root/app/big5/data/private-slots-default-config.json}
if [[ ! -f $config ]]; then
    printf 'Required Big5 test configuration is missing: %s\n' "$config" >&2
    exit 2
fi
config=$(realpath -- "$config")
mkdir -p /tmp/opencode "$root/.superpowers/sdd"
exec env -u DISPLAY -u XAUTHORITY -u ELECTRON_RUN_AS_NODE \
    PATH="$test_path" TMPDIR=/tmp/opencode \
    MOEB5_LOCAL_CONFIG="$config" \
    MOEB5_ENABLE_GPU=0 \
    "$runner" --auto-servernum --server-num=99 \
    --server-args='-screen 0 1280x1024x24 -nolisten tcp' \
    --error-file="$root/.superpowers/sdd/headless-xvfb-server.log" \
    bash -c 'printf "Headless DISPLAY=%s XAUTHORITY=%s MOEB5_LOCAL_CONFIG=%s\n" "$DISPLAY" "$XAUTHORITY" "$MOEB5_LOCAL_CONFIG" >&2; exec "$@"' bash "$@"
