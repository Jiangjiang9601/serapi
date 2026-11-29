# -*- coding: utf-8 -*-
"""Compose the Serapi promo images from a real workspace capture.

    python design/promo/compose.py [--src design/promo/raw]

``hero-raw.png`` is produced by ``capture.js`` from the running app with the
synthetic demo state. This script only adds the paper-to-jade backdrop, rounded
corners and a drop shadow; every pixel inside the frame comes from the app.

Reference capture is 1983x1204 (1600x1000 window at 1.25 device scale). Crop
boxes are stored as fractions so a different display scale still works.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets"
REFERENCE = (1983, 1204)

# Fractions of the reference capture: (left, top, right, bottom).
CROP_EDITOR = (416 / REFERENCE[0], 200 / REFERENCE[1], 1420 / REFERENCE[0], 900 / REFERENCE[1])
CROP_RAIL = (1441 / REFERENCE[0], 103 / REFERENCE[1], 1959 / REFERENCE[0], 885 / REFERENCE[1])


def gradient(width, height, top, bottom, glow=None):
    """Vertical gradient with an optional soft radial highlight."""
    y = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None]
    rows = np.array(top, dtype=np.float32)[None, :] * (1.0 - y) + np.array(bottom, dtype=np.float32)[None, :] * y
    img = np.repeat(rows[:, None, :], width, axis=1)

    if glow:
        cx, cy, radius, strength = glow
        xs = np.arange(width, dtype=np.float32)[None, :]
        ys = np.arange(height, dtype=np.float32)[:, None]
        dist = np.sqrt((xs - cx * width) ** 2 + (ys - cy * height) ** 2)
        falloff = np.clip(1.0 - dist / (radius * max(width, height)), 0.0, 1.0) ** 2
        img = img + (255.0 - img) * (falloff * strength)[:, :, None]

    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB")


def rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius=radius, fill=255)
    return mask


def add_shadow(canvas, box, radius, blur, offset, color, opacity):
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    x, y, w, h = box
    ImageDraw.Draw(layer).rounded_rectangle(
        [x, y + offset, x + w, y + h + offset], radius=radius, fill=color + (opacity,)
    )
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


def compose(shot, out, pad, radius, bg, glow):
    width = shot.width + pad * 2
    height = shot.height + pad * 2
    canvas = gradient(width, height, bg[0], bg[1], glow).convert("RGBA")

    box = (pad, pad, shot.width, shot.height)
    add_shadow(canvas, box, radius, blur=max(4, pad * 0.34), offset=int(pad * 0.18), color=(42, 56, 47), opacity=58)
    add_shadow(canvas, box, radius, blur=max(2, pad * 0.1), offset=int(pad * 0.06), color=(42, 56, 47), opacity=46)

    canvas.paste(shot, (pad, pad), rounded_mask(shot.size, radius))

    # Hairline edge keeps the panel crisp on very light screens.
    edge = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(edge).rounded_rectangle(
        [pad, pad, pad + shot.width - 1, pad + shot.height - 1],
        radius=radius, outline=(255, 255, 255, 120), width=1,
    )
    canvas.alpha_composite(edge)

    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(out, optimize=True)
    print(f"{out.name}: {canvas.width}x{canvas.height}")


def crop_fraction(shot, box):
    w, h = shot.size
    left, top, right, bottom = box
    return shot.crop((round(left * w), round(top * h), round(right * w), round(bottom * h)))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", default=str(Path(__file__).resolve().parent / "raw"))
    args = parser.parse_args()

    raw_path = Path(args.src) / "hero-raw.png"
    raw = Image.open(raw_path).convert("RGB")

    hero = raw.copy()
    editor = crop_fraction(raw, CROP_EDITOR)
    rail = crop_fraction(raw, CROP_RAIL)

    compose(
        hero, ASSETS / "serapi-demo.png", pad=96, radius=26,
        bg=((241, 235, 226), (214, 229, 220)), glow=(0.5, 0.1, 0.5, 0.22),
    )
    compose(
        editor, ASSETS / "serapi-editor.png", pad=56, radius=16,
        bg=((250, 246, 239), (230, 239, 232)), glow=(0.35, 0.16, 0.55, 0.32),
    )
    compose(
        rail, ASSETS / "serapi-rail.png", pad=48, radius=14,
        bg=((250, 246, 239), (230, 239, 232)), glow=(0.5, 0.1, 0.62, 0.32),
    )


if __name__ == "__main__":
    main()
