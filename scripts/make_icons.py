"""Генерация PNG-иконок PWA без внешних зависимостей (чистый Python + zlib)."""

import math
import os
import struct
import zlib

OUT = os.path.join(os.path.dirname(__file__), "..", "public")


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


def sd_rounded_rect(px, py, cx, cy, hw, hh, r):
    qx = abs(px - cx) - (hw - r)
    qy = abs(py - cy) - (hh - r)
    ax, ay = max(qx, 0.0), max(qy, 0.0)
    return math.hypot(ax, ay) + min(max(qx, qy), 0.0) - r


def sd_segment(px, py, ax, ay, bx, by):
    pax, pay = px - ax, py - ay
    bax, bay = bx - ax, by - ay
    h = max(0.0, min(1.0, (pax * bax + pay * bay) / (bax * bax + bay * bay)))
    return math.hypot(pax - bax * h, pay - bay * h)


def render(size: int, maskable: bool = False, rounded: bool = True):
    rows = []
    for y in range(size):
        row = bytearray()
        t = y / max(1, size - 1)
        base = (
            int(79 + (124 - 79) * t),
            int(70 + (58 - 70) * t),
            int(229 + (237 - 229) * t),
        )
        for x in range(size):
            if rounded:
                d_rect = sd_rounded_rect(x + 0.5, y + 0.5, size / 2, size / 2, size / 2, size / 2, size * 0.22)
                a_rect = 1.0 - smoothstep(-1.0, 1.0, d_rect)
            else:
                a_rect = 1.0
            if a_rect <= 0.001:
                row += bytes((0, 0, 0, 0))
                continue

            cx, cy = size * 0.5, size * 0.52
            rad = size * (0.20 if maskable else 0.26)
            ring_w = size * 0.032

            d_ring = abs(math.hypot(x + 0.5 - cx, y + 0.5 - cy) - rad) - ring_w
            a_ring = 1.0 - smoothstep(-1.0, 1.0, d_ring)

            hand_w = size * 0.026
            d_h1 = sd_segment(x + 0.5, y + 0.5, cx, cy, cx, cy - rad * 0.62) - hand_w
            d_h2 = sd_segment(x + 0.5, y + 0.5, cx, cy, cx + rad * 0.46, cy + rad * 0.2) - hand_w
            a_hands = max(1.0 - smoothstep(-1.0, 1.0, d_h1), 1.0 - smoothstep(-1.0, 1.0, d_h2))

            d_dot = math.hypot(x + 0.5 - cx, y + 0.5 - cy) - size * 0.032
            a_dot = 1.0 - smoothstep(-1.0, 1.0, d_dot)

            a_white = min(1.0, a_ring + a_hands + a_dot)
            r = int(base[0] * (1 - a_white) + 255 * a_white)
            g = int(base[1] * (1 - a_white) + 255 * a_white)
            b = int(base[2] * (1 - a_white) + 255 * a_white)
            row += bytes((r, g, b, int(255 * a_rect)))
        rows.append(bytes(row))
    return rows


def write_png(path: str, rows, size: int):
    raw = b"".join(b"\x00" + row for row in rows)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)
    print("written", path)


def main():
    os.makedirs(OUT, exist_ok=True)
    for size, name in [(512, "pwa-512x512.png"), (192, "pwa-192x192.png")]:
        write_png(os.path.join(OUT, name), render(size), size)
    write_png(os.path.join(OUT, "maskable-512x512.png"), render(512, maskable=True, rounded=False), 512)
    write_png(os.path.join(OUT, "apple-touch-icon.png"), render(180, rounded=False), 180)


if __name__ == "__main__":
    main()
