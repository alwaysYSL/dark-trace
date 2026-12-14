"""Build the character rig from the decomposed layers in assets/raw/rig/.

For each character (P = player, G = guard):
- All layers are mapped onto the neutral pose canvas (layers may be saved at a different size,
  but cover the same canvas).
- Joints are found from the layers themselves: shoulder = arm end nearest the body,
  elbow = far end of the upper arm, hand socket = near the far end of the forearm.
- The forearm is trimmed at the elbow, so it doesn't stick out behind the elbow when bent.
- Each part is cropped and saved to assets/sprites/rig/ at PX_PER_UNIT.
- assets/rig/rig.json stores, per part, the pivot (sprite origin) and its local position
  in world units, with +x = facing direction and the character origin at the shoulder centre.

Legs and held items are separate images, scaled to a fixed size in world units.

Usage: python tools/process_rig.py   (from the repo root, requires Pillow + numpy)
"""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

RAW = Path("assets/raw/rig")
OUT = Path("assets/sprites/rig")
JSON_OUT = Path("assets/rig/rig.json")
DEBUG = Path("docs/mockups/rig_joints.png")

TORSO_WIDTH = 38.0   # shoulder-to-shoulder width of the torso layer, world units (C = 64)
PX_PER_UNIT = 4.0    # resolution of the saved part sprites
ALPHA_MIN = 24
LEG_LENGTH = 30.0    # hip to toe, world units
BOOT_FRACTION = 0.3  # toe end of the leg image that is the boot
ITEM_LENGTH = {"I1_flashlight": 16.0, "I2_tin_can": 10.0, "I3_radio": 12.0}
SHOULDER_INSET = 0.45  # how far inside the torso edge the shoulder joint sits, in upper-arm widths
PARTS = ["torso", "head", "arm_upper_L", "arm_lower_L", "arm_upper_R", "arm_lower_R"]


def load_on_canvas(path: Path, size: tuple[int, int]) -> np.ndarray:
    im = Image.open(path).convert("RGBA")
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return np.array(im)


def mask_of(a: np.ndarray) -> np.ndarray:
    return a[:, :, 3] > ALPHA_MIN


def bone(mask: np.ndarray, toward: np.ndarray):
    """Principal axis of a limb mask. Returns (near_end, far_end, width) in px, where near_end
    is the end closest to `toward`. Ends are pulled in by half the limb width (joint centres)."""
    ys, xs = np.nonzero(mask)
    pts = np.stack([xs, ys], 1).astype(float)
    c = pts.mean(0)
    _, _, vt = np.linalg.svd(pts - c, full_matrices=False)
    axis = vt[0]
    proj = (pts - c) @ axis
    side = (pts - c) @ np.array([-axis[1], axis[0]])
    width = np.percentile(side, 95) - np.percentile(side, 5)
    lo, hi = c + axis * proj.min(), c + axis * proj.max()
    if np.linalg.norm(lo - toward) > np.linalg.norm(hi - toward):
        lo, hi = hi, lo
    d = (hi - lo) / np.linalg.norm(hi - lo)
    return lo + d * width / 2, hi - d * width / 2, width


def crop_save(arr: np.ndarray, mask: np.ndarray, pivot_px, scale: float, name: str):
    """Crop to the mask, resize to PX_PER_UNIT, save; return normalised origin and size."""
    ys, xs = np.nonzero(mask)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    a = arr.copy()
    a[~mask, 3] = 0
    im = Image.fromarray(a[y0:y1, x0:x1])
    k = scale * PX_PER_UNIT
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    im.save(OUT / f"{name}.png", optimize=True)
    return {
        "key": f"rig_{name}",
        "origin": [round((pivot_px[0] - x0) / (x1 - x0), 4), round((pivot_px[1] - y0) / (y1 - y0), 4)],
        "size": [round((x1 - x0) * scale, 2), round((y1 - y0) * scale, 2)],
    }


def register(src: np.ndarray, dst: np.ndarray):
    """Find scale s and offset t so that src mask (x, y) * s + t best overlaps dst mask (IoU).
    Both masks are on canvases of the same size. Works on a 256 px copy."""
    n = 256
    small = lambda m: np.array(Image.fromarray(m.astype(np.uint8) * 255).resize((n, n), Image.BILINEAR)) > 127
    a, b = small(src), small(dst)
    ay, ax = np.nonzero(a); by, bx = np.nonzero(b)
    ca, cb = np.array([ax.mean(), ay.mean()]), np.array([bx.mean(), by.mean()])
    best = (-1, 1, np.zeros(2))
    for s in np.arange(0.85, 1.21, 0.01):
        for dx in range(-8, 9):
            for dy in range(-8, 9):
                t = cb - ca * s + (dx, dy)
                xs = np.round(ax * s + t[0]).astype(int); ys = np.round(ay * s + t[1]).astype(int)
                ok = (xs >= 0) & (xs < n) & (ys >= 0) & (ys < n)
                moved = np.zeros_like(b); moved[ys[ok], xs[ok]] = True
                iou = (moved & b).sum() / (moved | b).sum()
                if iou > best[0]:
                    best = (iou, s, t)
    iou, s, t = best
    return s, t * (src.shape[1] / n), iou


def skin_mask(a: np.ndarray) -> np.ndarray:
    r, g, b, al = (a[..., i].astype(int) for i in range(4))
    return (al > 128) & (r > 150) & (r - g > 25) & (g - b > 5) & (r - b > 45)


def blob(mask: np.ndarray, seed) -> np.ndarray:
    """Connected component of `mask` containing `seed` (x, y)."""
    im = Image.fromarray(mask.astype(np.uint8) * 255).copy()  # copy: fromarray may share a read-only buffer
    ImageDraw.floodfill(im, (int(seed[0]), int(seed[1])), 128)
    return np.array(im) == 128


def fist(a: np.ndarray, side: str) -> np.ndarray:
    """Mask of the fist on one side: the skin blob that reaches furthest out (L = up, R = down)."""
    m = skin_mask(a)
    ys, xs = np.nonzero(m)
    i = ys.argmin() if side == "L" else ys.argmax()
    return blob(m, (xs[i], ys[i]))


# Hanging arm split, as fractions of the arm length (shoulder end = 0, fingertips = 1),
# measured from the width profile of the hang images: shoulder cap + upper arm 0-0.57,
# forearm 0.57-0.76 (narrows to the cuff), cuff + fist 0.76-1.
HANG_ELBOW = 0.57
HANG_WRIST = 0.76
HANG_FEATHER = 0.04   # overlap between pieces; the piece in front fades in over it


def split_hang(arr, m, scale, origin, name):
    """Cut a hanging arm into upper arm, forearm and hand (cuff + fist), so the rig can swing
    the forearm and lift the hand (drawn bigger) independently. Each piece overlaps the next and
    the piece drawn on top fades in over the overlap, so no seam shows when they move."""
    ys, xs = np.nonzero(m)
    x0, x1 = xs.min(), xs.max()
    L = x1 - x0
    axis_y = lambda x: float(np.nonzero(m[:, int(round(x))])[0].mean())
    # shoulder: centre of the rounded back end (rearmost 22% along the facing axis)
    back = xs < x0 + L * 0.22
    shoulder = np.array([xs[back].mean() + L * 0.04, ys[back].mean()])
    ex, wx = x0 + L * HANG_ELBOW, x0 + L * HANG_WRIST
    elbow, wrist = np.array([ex, axis_y(ex)]), np.array([wx, axis_y(wx)])
    f = L * HANG_FEATHER
    col = np.arange(arr.shape[1])[None, :].repeat(arr.shape[0], 0)

    def piece(lo, hi, suffix, pivot):
        a = arr.copy()
        pm = m & (col >= (lo - f if lo is not None else -1)) & (col <= (hi + f if hi is not None else 1e9))
        if lo is not None:   # fade in over the overlap with the piece behind it
            ramp = np.clip((col - (lo - f)) / (2 * f), 0, 1)
            a[..., 3] = (a[..., 3] * ramp).astype(np.uint8)
        return crop_save(a, pm, pivot, scale, f"{name}_{suffix}")

    loc = lambda p: [round(float((p[0] - origin[0]) * scale), 2), round(float((p[1] - origin[1]) * scale), 2)]
    return {
        "upper": piece(None, ex, "up", shoulder),
        "lower": piece(ex, wx, "lo", elbow),
        "hand": piece(wx, None, "hand", wrist),
        "shoulder": loc(shoulder), "elbow": loc(elbow), "wrist": loc(wrist),
    }


def build_hang(c, size, masks, scale, origin):
    """Hanging-arm sprites. The hang images are drawn at their own scale and position, so each is
    matched to the relaxed pose by its fist (size and centre), and the relaxed pose is matched
    to the neutral torso + head. At rest the fist then sits exactly where it is in the relaxed pose."""
    relaxed = load_on_canvas(RAW / f"{c}_relaxed.png", size)
    rs, rt, iou = register(mask_of(relaxed), masks["torso"] | masks["head"])
    print(f"{c}: relaxed -> neutral scale {rs:.2f}, offset {rt.round(1)}, IoU {iou:.2f}")
    out = {}
    for side in "LR":
        hang = load_on_canvas(RAW / f"{c}_arm_hang_{side}.png", size)
        fr, fh = fist(relaxed, side), fist(hang, side)
        k = math.sqrt(fr.sum() / fh.sum())
        cr = np.array([np.nonzero(fr)[1].mean(), np.nonzero(fr)[0].mean()])
        ch = np.array([np.nonzero(fh)[1].mean(), np.nonzero(fh)[0].mean()])
        # hang -> relaxed: x' = k*x + (cr - k*ch); relaxed -> neutral: x'' = rs*x' + rt
        s = k * rs
        t = rs * (cr - k * ch) + rt
        print(f"  {side}: hang scale {k:.2f} (fist {fh.sum()} -> {fr.sum()} px)")
        im = Image.fromarray(hang)
        im = im.transform(size, Image.AFFINE, (1 / s, 0, -t[0] / s, 0, 1 / s, -t[1] / s), Image.BICUBIC)
        arr = np.array(im); m = mask_of(arr)
        out[side] = split_hang(arr, m, scale, origin, f"{c}_arm_hang_{side}")
    return out


def build_character(c: str, debug: ImageDraw.ImageDraw, dx: int):
    neutral = Image.open(RAW / f"{c}_neutral.png")
    size = neutral.size
    layers = {p: load_on_canvas(RAW / f"{c}_{p}.png", size) for p in PARTS}
    masks = {p: mask_of(a) for p, a in layers.items()}

    ty, tx = np.nonzero(masks["torso"])
    torso_w_px = np.percentile(ty, 99) - np.percentile(ty, 1)
    scale = TORSO_WIDTH / torso_w_px                       # world units per canvas px
    torso_c = np.array([np.median(tx), (ty.min() + ty.max()) / 2])

    joints = {}
    for s in "LR":
        sh, el, w_up = bone(masks[f"arm_upper_{s}"], torso_c)
        el2, hand_end, w_lo = bone(masks[f"arm_lower_{s}"], el)
        d_up = (el - sh) / np.linalg.norm(el - sh)
        # the visible upper arm starts at the edge of the torso; the real joint sits inside it
        sh = sh - d_up * w_up * SHOULDER_INSET
        hand = hand_end - (hand_end - el) / np.linalg.norm(hand_end - el) * w_lo * 0.15
        joints[s] = {"shoulder": sh, "elbow": el, "hand": hand}
        # round the elbow: upper-arm pixels past the elbow and forearm pixels behind it
        # must lie within a circle around the elbow, so the joint looks the same at any bend
        r = max(w_up, w_lo) * 0.5
        for part, dirv in ((f"arm_upper_{s}", d_up), (f"arm_lower_{s}", -(hand - el) / np.linalg.norm(hand - el))):
            m = masks[part]
            ys, xs = np.nonzero(m)
            ahead = (xs - el[0]) * dirv[0] + (ys - el[1]) * dirv[1] > 0
            far = np.hypot(xs - el[0], ys - el[1]) > r
            cut = ahead & far
            m[ys[cut], xs[cut]] = False

    origin = (joints["L"]["shoulder"] + joints["R"]["shoulder"]) / 2   # shoulder centre
    to_local = lambda p: [round(float((p[0] - origin[0]) * scale), 2), round(float((p[1] - origin[1]) * scale), 2)]

    hy, hx = np.nonzero(masks["head"])
    head_pivot = np.array([hx.mean(), hy.mean()])
    rig = {"parts": {}, "arms": {}}
    rig["parts"]["torso"] = {**crop_save(layers["torso"], masks["torso"], origin, scale, f"{c}_torso"), "pos": [0, 0]}
    rig["parts"]["head"] = {**crop_save(layers["head"], masks["head"], head_pivot, scale, f"{c}_head"), "pos": to_local(head_pivot)}
    for s in "LR":
        j = joints[s]
        up = crop_save(layers[f"arm_upper_{s}"], masks[f"arm_upper_{s}"], j["shoulder"], scale, f"{c}_arm_upper_{s}")
        lo = crop_save(layers[f"arm_lower_{s}"], masks[f"arm_lower_{s}"], j["elbow"], scale, f"{c}_arm_lower_{s}")
        ang = lambda a, b: round(math.atan2(b[1] - a[1], b[0] - a[0]), 4)
        rig["arms"][s] = {
            "upper": up, "lower": lo,
            "shoulder": to_local(j["shoulder"]), "elbow": to_local(j["elbow"]), "hand": to_local(j["hand"]),
            "upperAngle": ang(j["shoulder"], j["elbow"]), "lowerAngle": ang(j["elbow"], j["hand"]),
            "upperLen": round(float(np.linalg.norm(j["elbow"] - j["shoulder"]) * scale), 2),
            "lowerLen": round(float(np.linalg.norm(j["hand"] - j["elbow"]) * scale), 2),
        }

    # hanging arms (empty hands): drawn on the relaxed-pose canvas, which is placed differently,
    # so register the relaxed body onto the neutral torso + head first
    if (RAW / f"{c}_relaxed.png").exists():
        rig["hang"] = build_hang(c, size, masks, scale, origin)

    # legs: hip end on the left, toe on the right. Split into boot (never stretched, pivot at the heel)
    # and trousers (stretched between hip and heel, pivot at the hip end).
    leg = np.array(Image.open(RAW / f"{c}_leg.png").convert("RGBA"))
    lm = mask_of(leg)
    ly, lx = np.nonzero(lm)
    x0, x1 = lx.min(), lx.max()
    lscale = LEG_LENGTH / (x1 - x0)
    cut = x1 - (x1 - x0) * BOOT_FRACTION
    mid = lambda xa, xb: float(np.median(ly[(lx >= xa) & (lx <= xb)]))
    boot_m = lm.copy(); boot_m[:, : int(cut)] = False
    trou_m = lm.copy(); trou_m[:, int(cut) + 3:] = False      # small overlap under the boot
    rig["boot"] = crop_save(leg, boot_m, (cut, mid(cut, cut + 30)), lscale, f"{c}_boot")
    rig["trousers"] = crop_save(leg, trou_m, (x0, mid(x0, x0 + 60)), lscale, f"{c}_trousers")
    rig["trousers"]["length"] = round(float((cut - x0) * lscale), 2)
    rig["boot"]["length"] = round(float((x1 - cut) * lscale), 2)

    # debug drawing
    small = neutral.convert("RGBA").resize((512, 512))
    k = 512 / size[0]
    bg = Image.new("RGBA", (512, 512), (60, 60, 60, 255)); bg.alpha_composite(small)
    debug.bitmap((dx, 0), Image.new("1", (1, 1)))
    debug._image.paste(bg.convert("RGB"), (dx, 0))
    dot = lambda p, col: debug.ellipse([dx + p[0] * k - 5, p[1] * k - 5, dx + p[0] * k + 5, p[1] * k + 5], fill=col)
    for s in "LR":
        j = joints[s]
        debug.line([dx + j["shoulder"][0] * k, j["shoulder"][1] * k, dx + j["elbow"][0] * k, j["elbow"][1] * k, dx + j["hand"][0] * k, j["hand"][1] * k], fill=(255, 255, 0), width=2)
        dot(j["shoulder"], (255, 60, 60)); dot(j["elbow"], (60, 220, 60)); dot(j["hand"], (60, 160, 255))
    dot(origin, (255, 255, 255)); dot(head_pivot, (255, 140, 0))
    return rig


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGB", (1034, 512), (30, 30, 30))
    d = ImageDraw.Draw(sheet)
    data = {"pxPerUnit": PX_PER_UNIT, "characters": {}}
    for i, c in enumerate("PG"):
        data["characters"][c] = build_character(c, d, i * 522)
    data["items"] = {}
    for name, length in ITEM_LENGTH.items():
        arr = np.array(Image.open(RAW / f"{name}.png").convert("RGBA"))
        m = mask_of(arr)
        ys, xs = np.nonzero(m)
        s = length / (xs.max() - xs.min())
        grip = np.array([xs.min() + (xs.max() - xs.min()) * 0.3, (ys.min() + ys.max()) / 2])
        data["items"][name] = crop_save(arr, m, grip, s, name)
    JSON_OUT.write_text(json.dumps(data, indent=1))
    sheet.save(DEBUG)
    print(json.dumps({c: {s: {k: v for k, v in a.items() if k not in ("upper", "lower")} for s, a in ch["arms"].items()} for c, ch in data["characters"].items()}, indent=1))


if __name__ == "__main__":
    main()
