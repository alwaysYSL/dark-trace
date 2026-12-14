"""Build the character rig from the decomposed layers in assets/raw/rig/.

For each character (P = player, G = guard):
- All layers are mapped onto the neutral pose canvas (layers may be saved at a different size,
  but cover the same canvas).
- Joints are found from the layers themselves: shoulder = arm end nearest the body,
  elbow = far end of the upper arm, hand socket = near the far end of the forearm.
- The forearm is trimmed at the elbow, so it doesn't stick out behind the elbow when bent.
- The hanging arms (empty hands) are re-proportioned against the flashlight-grip arms and cut into
  shoulder cap, sleeve and hand (see "hanging arm" below).
- For the crouch, a thigh with a drawn knee and a crouched torso are made from the standing art
  (see "crouch" below).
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


# ---- hanging arm (empty hand) ----
# The hang art is drawn in perspective: a wide shoulder cap near the camera, a thin sleeve and a small
# fist far below it. It is also registered to the relaxed pose, whose fist is smaller still. The rest of
# the rig is drawn flat, so next to the flashlight-grip arm the hanging arm looked thin and its fist tiny.
# The arm is therefore re-proportioned against the grip arm of the same side (see reproportion), and cut
# into three pieces: shoulder cap, sleeve and hand (cuff + fist). In the rig the cap stays on the shoulder
# and the sleeve and hand slide out from under its front edge, the way a hanging arm looks from above.
HANG_WRIST = 0.76         # the cuff starts here, as a fraction of the drawn arm length (shoulder end = 0, fingertips = 1)
HANG_FIST_AREA = 0.85     # fist skin area, as a fraction of the grip hand's skin area (a closed fist is a little smaller)
HANG_CAP_LENGTH = 1.0     # length scale of the shoulder cap (its width is scaled to the grip arm's sleeve)
HANG_BLEND = 0.08         # the width scale goes from the cap's to the sleeve's over this much of the arm, at the cap's front
HANG_SLEEVE = 6.0         # length of the sleeve between cap and cuff with the arm fully out, world units
HANG_SLANT = 0.25         # the sleeve points in toward the body by at most this much per unit of length
HANG_EDGE = 0.3           # line weight of the cap's front edge, world units
HANG_EDGE_BULGE = 0.6     # the cap's front edge is an arc; it is this far ahead in the middle of the sleeve
HANG_EDGE_ROUND = 0.8     # ... and its outer corner is rounded off with this radius
HANG_INSET = 0.3          # sleeve and hand sit this far in from the cap's outer outline, so they never show past it
HANG_FEATHER = 0.5        # the hand fades in over the sleeve across twice this distance, world units


def premultiply(a: np.ndarray) -> np.ndarray:
    p = a.astype(np.float32)
    p[..., :3] *= p[..., 3:4] / 255.0
    return p


def unpremultiply(p: np.ndarray) -> np.ndarray:
    al = p[..., 3:4]
    rgb = np.where(al > 0, p[..., :3] * 255.0 / np.maximum(al, 1e-6), 0)
    return np.concatenate([np.clip(rgb, 0, 255), np.clip(al, 0, 255)], -1).round().astype(np.uint8)


def smooth(v: np.ndarray, k: float) -> np.ndarray:
    k = max(3, int(k)) | 1
    return np.convolve(np.pad(v, k // 2, mode="edge"), np.ones(k) / k, mode="valid")


def reproportion(arr: np.ndarray, side: str, scale: float, hand_area: float, sleeve_w: float):
    """Re-proportion a hanging arm (it runs along +x from the shoulder cap to the fist) and return it
    drawn fully extended, as a new image, with the measurements needed to cut it up.
    Every output pixel comes from the source at x = X^-1(x_out), y = (y_out - g(x)) / w(x), where the
    length scale X', the width scale w and the offset g change smoothly along the arm:
    - shoulder cap: width x ws (as wide as the grip arm's upper sleeve), length x HANG_CAP_LENGTH, about
      the shoulder, so the cap keeps its shape and place;
    - cuff and fist: the same scale wf both ways (the fist gets HANG_FIST_AREA of the grip hand's skin area);
    - sleeve in between: the width scale rises so the sleeve is a tube as wide as the cuff from the cap on,
      and the length scale makes it HANG_SLEEVE long.
    The outer outline (the side away from the body) is the one continuous line of the drawing, so widths
    are scaled away from it: it keeps its course, and along the sleeve it runs straight."""
    m = mask_of(arr)
    ys, xs = np.nonzero(m)
    x0, x1 = int(xs.min()), int(xs.max())
    L = x1 - x0
    cols = np.arange(x0, x1 + 1)
    mm, rows = m[:, x0:x1 + 1], np.arange(arr.shape[0])[:, None]
    h = mm.sum(0).astype(float)
    top = np.where(mm, rows, arr.shape[0]).min(0).astype(float)
    bot = np.where(mm, rows, -1).max(0).astype(float)
    hs = smooth(h, L * 0.03)
    u = (cols - x0) / L
    f = fist(arr, side)
    ik = int(round(HANG_WRIST * L))
    # the cap ends at the first column after its widest one where the arm is down to the sleeve's width
    ref = np.median(h[(u > HANG_WRIST - 0.10) & (u < HANG_WRIST - 0.03)])
    iw = int(np.argmax(hs[:ik]))
    ie = iw + int(np.argmax(hs[iw:ik] < ref * 1.12))
    ib = max(0, ie - int(HANG_BLEND * L))
    ws = sleeve_w / (np.percentile(h[: L // 2], 98) * scale)
    wf = math.sqrt(HANG_FIST_AREA * hand_area / (f.sum() * scale * scale))
    tube_w = hs[ik] * wf                                    # width of the sleeve, px
    ease = np.linspace(0, 1, ie - ib + 1)
    ease = ease * ease * (3 - 2 * ease)
    w = np.full(len(cols), ws)
    tube = np.clip(tube_w / hs, ws, wf)
    w[ie:ik + 1] = tube[ie:ik + 1]
    w[ib:ie + 1] = ws + (tube[ie] - ws) * ease
    w[ik:] = wf
    w = smooth(w, L * 0.02)
    ln = np.full(len(cols), HANG_CAP_LENGTH)
    ln[ie:ik] = HANG_SLEEVE / ((ik - ie) * scale)
    ln[ik:] = wf
    ln = smooth(ln, L * 0.03)
    X = np.concatenate([[0.0], np.cumsum((ln[1:] + ln[:-1]) / 2)])   # output x of every source column
    sx = xs[xs < x0 + L * 0.22].mean() + L * 0.04           # shoulder: centre of the rounded back end
    sy = float(np.nonzero(m[:, int(round(sx))])[0].mean())
    X += sx - np.interp(sx, cols, X)                        # the shoulder stays where it is
    inward = 1.0 if side == "L" else -1.0                   # the L arm is drawn with its outer side up
    o = smooth(top if side == "L" else bot, L * 0.03)       # outer outline
    slant = float(np.clip((o[ik] - o[ie]) / (ik - ie) * inward, 0, HANG_SLANT)) * inward
    g = sy * (1 - ws) + o * (ws - w)                        # cap: about the shoulder; its front: about the outer outline
    edge_y = g[ie] + o[ie] * w[ie]                          # outer outline where the sleeve starts
    g[ie:ik + 1] = (edge_y + slant * (X - X[ie]) - o * w)[ie:ik + 1]
    g[ik:] = g[ik]
    g = smooth(g, L * 0.02)

    src = premultiply(arr)
    xo = np.arange(int(np.floor(X[0])) - 2, int(np.ceil(X[-1])) + 3)
    xi = np.interp(xo, X, np.arange(len(cols), dtype=float), left=-1, right=-1)
    inside_x = xi >= 0
    xi = np.clip(xi, 0, len(cols) - 1.001)
    j0 = np.floor(xi).astype(int)
    fx = xi - j0
    wo, go = w[j0] * (1 - fx) + w[j0 + 1] * fx, g[j0] * (1 - fx) + g[j0 + 1] * fx
    y_lo = int(np.floor((go + top.min() * wo).min())) - 2
    yo = np.arange(y_lo, int(np.ceil((go + bot.max() * wo).max())) + 3)
    yi = (yo[:, None] - go[None, :]) / wo[None, :]
    inside = (yi >= 0) & (yi <= arr.shape[0] - 1.001) & inside_x[None, :]
    yi = np.clip(yi, 0, arr.shape[0] - 1.001)
    i0 = np.floor(yi).astype(int)
    fy = (yi - i0)[..., None]
    xa = np.broadcast_to((x0 + j0)[None, :], i0.shape)
    fxx = fx[None, :, None]
    res = ((src[i0, xa] * (1 - fy) + src[i0 + 1, xa] * fy) * (1 - fxx)
           + (src[i0, xa + 1] * (1 - fy) + src[i0 + 1, xa + 1] * fy) * fxx) * inside[..., None]
    at = lambda i: float(X[i] - xo[0])
    centre = lambda i: float(edge_y + slant * (X[i] - X[ie]) + inward * tube_w / 2 - y_lo)   # middle of the sleeve
    print(f"  {side}: cap x{ws:.2f} wide (ends at {ie / L:.2f} of the drawn arm), fist x{wf:.2f}, sleeve {tube_w * scale:.1f} units wide, "
          f"arm {L * scale:.1f} -> {(X[-1] - X[0]) * scale:.1f} units fully out")
    return unpremultiply(res), {
        "offset": np.array([xo[0], y_lo], dtype=float),     # canvas position of the image's top left corner
        "shoulder": np.array([sx - xo[0], sy - y_lo]),
        "edge": np.array([at(ie), centre(ie)]),              # middle of the sleeve where it leaves the cap
        "wrist": np.array([at(ik), centre(ik)]),             # ... and where the cuff starts
        "fist_x": float(np.interp(np.nonzero(f)[1].min(), cols, X) - xo[0]),
        "tube": float(tube_w), "slant": slant, "inward": inward,
    }


def outline_colour(img: np.ndarray) -> np.ndarray:
    """Colour of the line art: median of the darkest opaque pixels."""
    opaque = img[..., 3] > 200
    lum = img[..., :3].astype(float) @ np.array([0.299, 0.587, 0.114])
    return np.median(img[opaque & (lum <= np.percentile(lum[opaque], 5))][:, :3], axis=0)


def split_hang(img: np.ndarray, info: dict, scale: float, origin, name: str):
    """Cut a re-proportioned hanging arm into shoulder cap, sleeve and hand (cuff + fist).
    The cap is drawn on top and ends in a drawn front edge (an arc, in the colour and weight of the line
    art), so the sleeve and hand can slide out from under it. The hand fades in over the end of the sleeve."""
    col = np.arange(img.shape[1])[None, :].astype(float)
    row = np.arange(img.shape[0])[:, None].astype(float)
    ex, ey = info["edge"]
    wx = info["wrist"][0]
    # cap: front edge = arc that is furthest forward in the middle of the sleeve and meets the sleeve's sides
    # at ex, with the corner on the outer side rounded off
    half = info["tube"] / 2
    v = (row - ey) / half
    r = HANG_EDGE_ROUND / scale
    d = np.clip((np.clip(-v * info["inward"], 0, 1) - 1) * half + r, 0, r)    # distance into the corner, 0..r
    front = ex + HANG_EDGE_BULGE / scale * np.clip(1 - v * v, -1, 1) - (r - np.sqrt(r * r - d * d))
    cap = img.astype(np.float32)
    line = np.clip((col - (front - HANG_EDGE / scale)) / 2 + 0.5, 0, 1)[..., None]
    cap[..., :3] = cap[..., :3] * (1 - line) + outline_colour(img) * line
    cap[..., 3] *= np.clip(front - col + 0.5, 0, 1)
    f = HANG_FEATHER / scale
    sleeve = img.astype(np.float32)
    across = np.abs(row - (ey + info["slant"] * (col - ex)))            # distance from the middle of the sleeve
    sleeve[..., 3] *= (col >= ex - 1.5 * r) & (col <= wx + f) & (across <= half + f)
    hand = img.astype(np.float32)
    hand[..., 3] *= np.clip((col - (wx - f)) / (2 * f), 0, 1)

    def piece(a, suffix, pivot):
        a = a.round().astype(np.uint8)
        return crop_save(a, mask_of(a), pivot, scale, f"{name}_{suffix}")

    loc = lambda p: [round(float((p[0] + info["offset"][0] - origin[0]) * scale), 2), round(float((p[1] + info["offset"][1] - origin[1]) * scale), 2)]
    return {
        "upper": piece(cap, "up", info["shoulder"]),
        "lower": piece(sleeve, "lo", info["wrist"]),
        "hand": piece(hand, "hand", info["wrist"]),
        # shoulder: pivot of the cap. edge: middle of the sleeve at the cap's front edge. With the arm fully
        # out the wrist (pivot of sleeve and hand) is `reach` ahead of the edge; it moves `slant` sideways
        # per unit forward. cuff: distance from the wrist to where the skin starts.
        "shoulder": loc(info["shoulder"]), "edge": loc(info["edge"] + np.array([0, info["inward"] * HANG_INSET / scale])),
        "slant": round(info["slant"], 3),
        "reach": round(float((wx - ex) * scale), 2),
        "cuff": round(float((info["fist_x"] - wx) * scale), 2),
    }


def build_hang(c, size, masks, scale, origin, grip):
    """Hanging-arm sprites. The hang images are drawn at their own scale and position, so each is
    matched to the relaxed pose by its fist (size and centre), and the relaxed pose is matched
    to the neutral torso + head, which puts the shoulder where it is in the relaxed pose. The arm is then
    re-proportioned against the grip arm (see reproportion). `grip[side]` = (hand skin area, upper sleeve width)."""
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
        im = Image.fromarray(hang)
        im = im.transform(size, Image.AFFINE, (1 / s, 0, -t[0] / s, 0, 1 / s, -t[1] / s), Image.BICUBIC)
        img, info = reproportion(np.array(im), side, scale, *grip[side])
        out[side] = split_hang(img, info, scale, origin, f"{c}_arm_hang_{side}")
    return out


# ---- crouch (GDD 4.1b) ----
# Seen from above, a crouched body is pitched forward: more of the back shows behind the shoulders, the
# hips are further back, and the thighs point forward and out from under the torso, ending in the knees.
# Two extra sprites are made for it from the standing art:
# - thigh: the upper part of the trousers as a tube of constant width with a drawn, rounded knee. Its pivot
#   is the knee; the hip end is longer than is ever seen and stays under the torso, so nothing is stretched.
# - crouched torso: the part behind the shoulders is lengthened (the back shows), the whole a little
#   narrower (the shoulders come forward) and darker toward the hips (lower, further from the light).
CROUCH_THIGH = 30.0        # length of the thigh sprite, world units
CROUCH_THIGH_PART = 0.8    # it is made from this much of the trousers, from the hip end
CROUCH_THIGH_WIDE = 1.25   # the knee is closer to the camera than a standing leg: drawn this much wider
CROUCH_KNEE_LIGHT = 0.14   # the top of the knee is lighter by this much
CROUCH_HIP_SHADE = 0.3     # ... and the hip end, under the body, darker
CROUCH_BACK = 21.0         # the crouched torso reaches this far behind the shoulder line, world units
CROUCH_BACK_SCALE = (1.12, 1.5)   # ... within these limits of the length scale
CROUCH_BACK_KEEP = 2.0     # the art is unchanged from this far behind the shoulder line forward
CROUCH_NARROW = 0.95       # width scale of the crouched torso
CROUCH_BACK_SHADE = 0.24   # the rear end is darker by this much


def build_thigh(leg: np.ndarray, lm: np.ndarray, x0: float, cut: float, lscale: float, name: str):
    """Thigh with knee for the crouch, from the leg image (hip end on the left)."""
    hi = PX_PER_UNIT * 2                                   # work at twice the saved resolution
    k = lscale * hi
    im = Image.fromarray(leg).resize((round(leg.shape[1] * k), round(leg.shape[0] * k)), Image.LANCZOS)
    a = np.array(im)
    m = mask_of(a)
    xa, xb = int(round(x0 * k)) + 2, int(round((x0 + (cut - x0) * CROUCH_THIGH_PART) * k))
    rows = np.arange(a.shape[0])[:, None]
    mm = m[:, xa:xb]
    top = smooth(np.where(mm, rows, a.shape[0]).min(0).astype(float), 5)
    bot = smooth(np.where(mm, rows, -1).max(0).astype(float), 5)
    src = premultiply(a[:, xa:xb])
    n = xb - xa
    L = round(CROUCH_THIGH * hi)
    W = int(round(np.median(bot - top) * CROUCH_THIGH_WIDE))
    out = np.zeros((W, L, 4), np.float32)
    v = (np.arange(W) + 0.5) / W
    for j in range(L):
        sx = np.clip((j + 0.5) / L * n - 0.5, 0, n - 1.001)
        j0 = int(sx); fx = sx - j0
        col = src[:, j0] * (1 - fx) + src[:, j0 + 1] * fx
        t, b = top[j0] * (1 - fx) + top[j0 + 1] * fx, bot[j0] * (1 - fx) + bot[j0 + 1] * fx
        yy = t + v * (b - t + 1) - 0.5
        for ch in range(4):
            out[:, j, ch] = np.interp(yy, np.arange(a.shape[0]), col[:, ch])
    out = unpremultiply(out).astype(np.float32)
    # knee: the end is a half circle with a drawn outline; lighter on top
    r = W / 2
    cx, cy = L - r, (W - 1) / 2
    xx, yy = np.arange(L)[None, :].astype(float), np.arange(W)[:, None].astype(float)
    dist = np.hypot(xx - cx, yy - cy)
    cap = xx > cx
    lw = HANG_EDGE * hi * 1.3
    line = np.where(cap, np.clip(dist - (r - lw) + 0.5, 0, 1), 0)[..., None]
    light = 1 + CROUCH_KNEE_LIGHT * np.exp(-(dist / (r * 0.8)) ** 2) - CROUCH_HIP_SHADE * np.clip(1 - xx / (L * 0.55), 0, 1) ** 1.5
    out[..., :3] = np.clip(out[..., :3] * light[..., None], 0, 255) * (1 - line) + outline_colour(a) * line
    out[..., 3] *= np.where(cap, np.clip(r - dist + 0.5, 0, 1), 1) * np.clip(xx / (2 * hi), 0, 1)
    im = Image.fromarray(out.round().astype(np.uint8)).resize((L // 2, round(W / 2)), Image.LANCZOS)
    im.save(OUT / f"{name}.png", optimize=True)
    # pivot: centre of the knee
    return {"key": f"rig_{name}", "origin": [round(cx / L, 4), 0.5], "size": [CROUCH_THIGH, round(W / hi, 2)], "knee": round(r / hi, 2)}


def build_crouch_torso(arr: np.ndarray, mask: np.ndarray, origin, scale: float, name: str):
    """Torso for the crouch: the back (behind the shoulder line) lengthened, narrower, darker toward the hips.
    The character faces +x; `origin` (shoulder centre, canvas px) stays where it is."""
    ys, xs = np.nonzero(mask)
    x0, x1 = int(xs.min()), int(xs.max())
    keep = origin[0] - CROUCH_BACK_KEEP / scale            # unchanged from here forward
    rear = (origin[0] - x0) * scale
    k = float(np.clip((CROUCH_BACK - CROUCH_BACK_KEEP) / max(rear - CROUCH_BACK_KEEP, 1e-3), *CROUCH_BACK_SCALE))
    cols = np.arange(x0, x1 + 1)
    ramp = np.clip((keep - cols) / (4.0 / scale), 0, 1)     # the length scale rises from 1 to k over 4 units
    ln = 1 + (k - 1) * ramp * ramp * (3 - 2 * ramp)
    X = np.concatenate([[0.0], np.cumsum((ln[1:] + ln[:-1]) / 2)])
    X += x1 - X[-1]                                         # the front end stays where it is
    pad = int(np.ceil(x0 - X[0])) + 2
    src = premultiply(np.pad(arr, ((0, 0), (pad, 0), (0, 0))))
    xo = np.arange(int(np.floor(X[0])), x1 + 1)
    xi = np.clip(np.interp(xo, X, cols.astype(float)), x0, x1 - 0.001) + pad
    j0 = np.floor(xi).astype(int); fx = (xi - j0)[None, :, None]
    res = np.zeros_like(src)
    res[:, xo + pad] = src[:, j0] * (1 - fx) + src[:, j0 + 1] * fx
    behind = np.clip((keep + pad - np.arange(res.shape[1])) / max(keep - X[0], 1), 0, 1)
    res[..., :3] *= (1 - CROUCH_BACK_SHADE * behind ** 1.3)[None, :, None]
    im = Image.fromarray(unpremultiply(res))
    oy = origin[1]
    im = im.transform(im.size, Image.AFFINE, (1, 0, 0, 0, 1 / CROUCH_NARROW, oy - oy / CROUCH_NARROW), Image.BICUBIC)
    out = np.array(im)
    print(f"  crouched torso: back x{k:.2f}, {rear:.1f} -> {(origin[0] - X[0]) * scale:.1f} units behind the shoulder line")
    return crop_save(out, mask_of(out), (origin[0] + pad, oy), scale, name)


def build_character(c: str, debug: ImageDraw.ImageDraw, dx: int):
    neutral = Image.open(RAW / f"{c}_neutral.png")
    size = neutral.size
    layers = {p: load_on_canvas(RAW / f"{c}_{p}.png", size) for p in PARTS}
    masks = {p: mask_of(a) for p, a in layers.items()}

    ty, tx = np.nonzero(masks["torso"])
    torso_w_px = np.percentile(ty, 99) - np.percentile(ty, 1)
    scale = TORSO_WIDTH / torso_w_px                       # world units per canvas px
    torso_c = np.array([np.median(tx), (ty.min() + ty.max()) / 2])

    joints, grip = {}, {}
    for s in "LR":
        sh, el, w_up = bone(masks[f"arm_upper_{s}"], torso_c)
        # grip arm measurements the hanging arm is matched to: hand skin area (units^2) and sleeve width
        # (bone() measures the middle 90% of the width, which leaves out the flared shoulder end)
        grip[s] = (float((skin_mask(layers[f"arm_lower_{s}"]) & masks[f"arm_lower_{s}"]).sum() * scale * scale), float(w_up * scale))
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
    rig["crouch"] = {"torso": build_crouch_torso(layers["torso"], masks["torso"], origin, scale, f"{c}_torso_crouch")}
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
        print(f"{c}: grip arm L/R hand area {grip['L'][0]:.1f}/{grip['R'][0]:.1f} u2, upper sleeve width {grip['L'][1]:.1f}/{grip['R'][1]:.1f}")
        rig["hang"] = build_hang(c, size, masks, scale, origin, grip)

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
    rig["crouch"]["thigh"] = build_thigh(leg, lm, x0, cut, lscale, f"{c}_thigh")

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
