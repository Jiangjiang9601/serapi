#!/bin/bash
# Serapi macOS launcher (unpacked build).
# Double-click in Finder or run from a terminal.
set -u
cd "$(dirname "$0")/electron" || exit 1

# electron-builder names the output directory after the target arch:
# mac-arm64 / mac (x64) / mac-universal. Only arm64 is built today, but do not
# hardcode one name - a stale path here looks exactly like "the build failed".
find_app() {
  for dir in dist/mac-arm64 dist/mac-universal dist/mac; do
    if [ -x "$dir/Serapi.app/Contents/MacOS/Serapi" ]; then
      printf '%s\n' "$dir/Serapi.app/Contents/MacOS/Serapi"
      return 0
    fi
  done
  return 1
}

APP_BIN="$(find_app)" || {
  echo "Electron build not found under dist/."
  echo "Build it first:  cd electron && npm run dist:mac:dir"
  exit 1
}

# Launching the .app bundle needs no node_modules: the Python sidecar is already
# packaged into Contents/Resources/sidecar by the build step.
exec "$APP_BIN"
