#!/usr/bin/env python3
"""Builds launcher icons, the splash emblem and Play Store graphics from ../khulood/img/khulood-logo.webp.

Usage: python3 tools/make_icons.py
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "app/src/main/res")
LOGO = os.path.join(ROOT, "../khulood/img/khulood-logo.webp")
STORE = os.path.join(ROOT, "store/graphics")
CREAM = (251, 245, 230)


def white_to_alpha(im):
    """Turn the logo's white paper into transparency, keeping anti-aliased edges."""
    im = im.convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = px[x, y]
            a = max(255 - r, 255 - g, 255 - b)
            if a == 0:
                px[x, y] = (255, 255, 255, 0)
                continue
            f = 255 / a
            px[x, y] = (int(255 - (255 - r) * f), int(255 - (255 - g) * f), int(255 - (255 - b) * f), a)
    return im


def emblem():
    im = Image.open(LOGO)
    w, h = im.size
    # emblem + the word «خلود», without the small tagline under it
    crop = im.crop((int(w * .14), int(h * .035), int(w * .86), int(h * .785)))
    return white_to_alpha(crop)


def fit(im, box):
    im = im.copy()
    im.thumbnail((box, box), Image.LANCZOS)
    return im


def centered(canvas, im):
    canvas.alpha_composite(im, ((canvas.width - im.width) // 2, (canvas.height - im.height) // 2))
    return canvas


def main():
    em = emblem()
    dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for d, k in dens.items():
        folder = os.path.join(RES, f"mipmap-{d}")
        os.makedirs(folder, exist_ok=True)
        # adaptive foreground: 108dp canvas, art inside the 66dp safe circle
        n = int(108 * k)
        fg = centered(Image.new("RGBA", (n, n), (0, 0, 0, 0)), fit(em, int(n * .60)))
        fg.save(os.path.join(folder, "ic_launcher_foreground.png"))
        # themed-icon layer (Android 13+): the emblem's shape in a single colour
        mono = Image.new("RGBA", fg.size, (0, 0, 0, 0))
        mono.putalpha(fg.getchannel("A").point(lambda a: 255 if a > 90 else 0))
        Image.composite(Image.new("RGBA", fg.size, (255, 255, 255, 255)), mono, mono).save(os.path.join(folder, "ic_launcher_monochrome.png"))
        # legacy icons (Android 7)
        n = int(48 * k)
        sq = Image.new("RGBA", (n, n), (0, 0, 0, 0))
        ImageDraw.Draw(sq).rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * .2), fill=CREAM + (255,))
        centered(sq, fit(em, int(n * .82))).save(os.path.join(folder, "ic_launcher.png"))
        rd = Image.new("RGBA", (n, n), (0, 0, 0, 0))
        ImageDraw.Draw(rd).ellipse((0, 0, n - 1, n - 1), fill=CREAM + (255,))
        centered(rd, fit(em, int(n * .70))).save(os.path.join(folder, "ic_launcher_round.png"))

    nodpi = os.path.join(RES, "drawable-nodpi")
    os.makedirs(nodpi, exist_ok=True)
    centered(Image.new("RGBA", (768, 768), (0, 0, 0, 0)), fit(em, 470)).save(os.path.join(nodpi, "splash_logo.png"))

    os.makedirs(STORE, exist_ok=True)
    icon = Image.new("RGBA", (512, 512), CREAM + (255,))
    centered(icon, fit(em, 430)).convert("RGB").save(os.path.join(STORE, "icon-512.png"))
    print("icons written")


if __name__ == "__main__":
    main()
