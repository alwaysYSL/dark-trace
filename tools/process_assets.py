"""Process raw AI-generated assets into game-ready sprites and textures.

- Sprites (PNG with alpha): drop faint alpha noise, crop to the visible bounding box,
  scale so the longest side is SPRITE_MAX px, save to assets/sprites/.
- Floor textures (JPG): scale to TEXTURE_SIZE px, save to assets/textures/.
- Writes a contact sheet to docs/mockups/asset_contact_sheet.png for review.

Usage: python tools/process_assets.py   (run from the repo root, requires Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw

RAW = Path("assets/raw")
SPRITES = Path("assets/sprites")
TEXTURES = Path("assets/textures")
SHEET = Path("docs/mockups/asset_contact_sheet.png")
SPRITE_MAX = 512
TEXTURE_SIZE = 1024
ALPHA_THRESHOLD = 12


def process_sprite(src: Path) -> Image.Image:
    im = Image.open(src).convert("RGBA")
    a = im.getchannel("A").point(lambda v: 0 if v < ALPHA_THRESHOLD else v)
    im.putalpha(a)
    im = im.crop(a.getbbox())
    scale = SPRITE_MAX / max(im.size)
    if scale < 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im.save(SPRITES / src.name, optimize=True)
    return im


def process_texture(src: Path) -> Image.Image:
    im = Image.open(src).convert("RGB").resize((TEXTURE_SIZE, TEXTURE_SIZE), Image.LANCZOS)
    im.save(TEXTURES / src.name, quality=88, optimize=True)
    return im


def main() -> None:
    SPRITES.mkdir(parents=True, exist_ok=True)
    TEXTURES.mkdir(parents=True, exist_ok=True)
    SHEET.parent.mkdir(parents=True, exist_ok=True)
    items = []
    for src in sorted(RAW.iterdir()):
        if src.suffix == ".png":
            items.append((src.stem, process_sprite(src)))
        elif src.suffix == ".jpg":
            items.append((src.stem, process_texture(src)))

    cell, cols = 260, 6
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (40, 40, 40))
    d = ImageDraw.Draw(sheet)
    for i, (name, im) in enumerate(items):
        x, y = (i % cols) * cell, (i // cols) * cell
        th = im.copy()
        th.thumbnail((cell - 20, cell - 40))
        bg = Image.new("RGB", th.size, (70, 70, 70))
        if th.mode == "RGBA":
            bg.paste(th, mask=th.getchannel("A"))
        else:
            bg = th
        sheet.paste(bg, (x + (cell - th.width) // 2, y + 8))
        d.text((x + 8, y + cell - 22), f"{name} {im.width}x{im.height}", fill=(230, 230, 230))
    sheet.save(SHEET)
    print(f"processed {len(items)} assets -> {SPRITES}, {TEXTURES}, {SHEET}")


if __name__ == "__main__":
    main()
