#!/usr/bin/env python3
"""Draws the Polyglot icon at every size the manifest needs.

Pure standard library (no Pillow): shapes are tested per pixel with 4x4
supersampling for anti-aliasing, then written as RGBA PNGs.

Usage: python3 scripts/make_icons.py
"""

import os
import struct
import zlib

SIZES = (16, 32, 48, 128)
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")

INDIGO = (75, 72, 168)
WHITE = (255, 255, 255)
AMBER = (245, 184, 65)

# Geometry on a 128-unit canvas.
def in_round_rect(x, y, x0, y0, x1, y1, r):
    if x < x0 or x > x1 or y < y0 or y > y1:
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def in_triangle(x, y, a, b, c):
    def sign(p, q, r):
        return (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1])

    d1, d2, d3 = sign((x, y), a, b), sign((x, y), b, c), sign((x, y), c, a)
    neg = d1 < 0 or d2 < 0 or d3 < 0
    pos = d1 > 0 or d2 > 0 or d3 > 0
    return not (neg and pos)


def bubble(x0, y0, x1, y1, r, tail, grow=0):
    """A speech bubble: rounded rect plus a tail triangle, optionally grown outward."""
    a, b, c = tail

    def test(x, y):
        if in_round_rect(x, y, x0 - grow, y0 - grow, x1 + grow, y1 + grow, r + grow):
            return True
        if grow:
            return any(in_triangle(x + dx, y + dy, a, b, c) for dx in (-grow, 0, grow) for dy in (-grow, 0, grow))
        return in_triangle(x, y, a, b, c)

    return test


BACK = bubble(52, 50, 108, 94, 14, ((84, 90), (100, 90), (104, 110)))
FRONT = bubble(20, 22, 84, 70, 15, ((30, 66), (48, 66), (24, 88)))
FRONT_GAP = bubble(20, 22, 84, 70, 15, ((30, 66), (48, 66), (24, 88)), grow=5)


def line(y, x0, x1, thickness=7):
    return lambda x, py: in_round_rect(x, py, x0, y - thickness / 2, x1, y + thickness / 2, thickness / 2)


# Painted bottom to top: (shape, colour).
LAYERS = [
    (lambda x, y: in_round_rect(x, y, 0, 0, 128, 128, 28), INDIGO),
    (BACK, AMBER),
    (FRONT_GAP, INDIGO),
    (FRONT, WHITE),
    (line(39, 33, 71), INDIGO),
    (line(53, 33, 60), INDIGO),
]

# Tiny sizes drop the text lines: they would only read as noise.
LAYERS_SMALL = LAYERS[:4]


def render(size):
    layers = LAYERS if size >= 32 else LAYERS_SMALL
    samples = 4
    scale = 128 / size
    rows = []
    for py in range(size):
        row = bytearray([0])  # PNG filter type: none
        for px in range(size):
            acc = [0.0, 0.0, 0.0, 0.0]
            for sy in range(samples):
                for sx in range(samples):
                    x = (px + (sx + 0.5) / samples) * scale
                    y = (py + (sy + 0.5) / samples) * scale
                    colour = None
                    for test, fill in layers:
                        if test(x, y):
                            colour = fill
                    if colour:
                        acc[0] += colour[0]
                        acc[1] += colour[1]
                        acc[2] += colour[2]
                        acc[3] += 1
            n = samples * samples
            alpha = acc[3] / n
            if acc[3]:
                row += bytes(round(acc[i] / acc[3]) for i in range(3))
            else:
                row += b"\x00\x00\x00"
            row.append(round(alpha * 255))
        rows.append(bytes(row))
    return b"".join(rows)


def write_png(path, size, raw):
    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for size in SIZES:
        path = os.path.join(OUT_DIR, f"icon-{size}.png")
        write_png(path, size, render(size))
        print("wrote", os.path.normpath(path))


if __name__ == "__main__":
    main()
