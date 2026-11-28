#!/bin/bash
# Regenerate the macOS icon assets from workspace/icon-a.svg.
#
# macOS only (iconutil comes with the Xcode command line tools). The Windows
# raster set (icon-32/64/256.png) is upstream artwork and is not touched here.
#
#   bash electron/scripts/build-icons.sh
#
# Requires PyQt6 in the repo venv (`.venv314/bin/python3`), or point PYTHON at an
# interpreter that has it.
set -euo pipefail
cd "$(dirname "$0")/../.." || exit 1   # repo root

PY="${PYTHON:-.venv314/bin/python3}"
SVG="electron/workspace/icon-a.svg"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT

if [ ! -f "$SVG" ]; then
  echo "missing artwork: $SVG" >&2
  exit 1
fi
if ! command -v iconutil >/dev/null 2>&1; then
  echo "iconutil not found; this script only runs on macOS" >&2
  exit 1
fi

QT_QPA_PLATFORM=offscreen "$PY" - "$SVG" "$OUT" <<'PY'
import sys

from PyQt6.QtCore import Qt
from PyQt6.QtGui import QGuiApplication, QImage, QPainter
from PyQt6.QtSvg import QSvgRenderer

svg, out = sys.argv[1], sys.argv[2]
app = QGuiApplication(sys.argv[:1])
renderer = QSvgRenderer(svg)
if not renderer.isValid():
    raise SystemExit(f"cannot render {svg}")

for size in (16, 22, 32, 44, 64, 128, 256, 512, 1024):
    image = QImage(size, size, QImage.Format.Format_ARGB32)
    image.fill(Qt.GlobalColor.transparent)
    painter = QPainter(image)
    renderer.render(painter)
    painter.end()
    if not image.save(f"{out}/icon-{size}.png", "PNG"):
        raise SystemExit(f"cannot write {size}px icon")
PY

ICONSET="$OUT/Serapi.iconset"
mkdir -p "$ICONSET"
cp "$OUT/icon-16.png"   "$ICONSET/icon_16x16.png"
cp "$OUT/icon-32.png"   "$ICONSET/icon_16x16@2x.png"
cp "$OUT/icon-32.png"   "$ICONSET/icon_32x32.png"
cp "$OUT/icon-64.png"   "$ICONSET/icon_32x32@2x.png"
cp "$OUT/icon-128.png"  "$ICONSET/icon_128x128.png"
cp "$OUT/icon-256.png"  "$ICONSET/icon_128x128@2x.png"
cp "$OUT/icon-256.png"  "$ICONSET/icon_256x256.png"
cp "$OUT/icon-512.png"  "$ICONSET/icon_256x256@2x.png"
cp "$OUT/icon-512.png"  "$ICONSET/icon_512x512.png"
cp "$OUT/icon-1024.png" "$ICONSET/icon_512x512@2x.png"

iconutil -c icns "$ICONSET" -o electron/assets/Serapi.icns
cp "$OUT/icon-22.png" electron/assets/tray-mac-22.png
cp "$OUT/icon-44.png" electron/assets/tray-mac-44.png

echo "wrote electron/assets/Serapi.icns, tray-mac-22.png, tray-mac-44.png"
