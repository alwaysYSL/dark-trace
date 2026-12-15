// 2D line-of-sight helpers: wall segments, ray casting, visibility polygon.
import type { Rect } from './level';

export type Seg = [number, number, number, number];

export function segmentsFromRects(rects: Rect[]): Seg[] {
  const segs: Seg[] = [];
  for (const { x, y, w, h } of rects) {
    segs.push([x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]);
  }
  return segs;
}

/** Segments that could be hit within `range` of (ox, oy). */
export function nearbySegments(segs: Seg[], ox: number, oy: number, range: number): Seg[] {
  return segs.filter(([x1, y1, x2, y2]) =>
    Math.max(x1, x2) >= ox - range && Math.min(x1, x2) <= ox + range &&
    Math.max(y1, y2) >= oy - range && Math.min(y1, y2) <= oy + range);
}

export function castRay(segs: Seg[], ox: number, oy: number, angle: number, max: number): number {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let best = max;
  for (const [x1, y1, x2, y2] of segs) {
    const sx = x2 - x1, sy = y2 - y1;
    const den = dx * sy - dy * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - ox) * sy - (y1 - oy) * sx) / den;
    const u = ((x1 - ox) * dy - (y1 - oy) * dx) / den;
    if (t > 0 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best;
}

const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Circle of radius r around the origin, clipped by walls. Flat polygon. */
export function circlePolygon(segs: Seg[], ox: number, oy: number, r: number, rays = 96): number[] {
  const local = nearbySegments(segs, ox, oy, r);
  const pts: number[] = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2, d = castRay(local, ox, oy, a, r);
    pts.push(ox + Math.cos(a) * d, oy + Math.sin(a) * d);
  }
  return pts;
}

/** Cone polygon (origin first), clipped by walls. */
export function conePolygon(segs: Seg[], ox: number, oy: number, face: number, half: number, r: number, rays = 48): number[] {
  const local = nearbySegments(segs, ox, oy, r);
  const pts = [ox, oy];
  for (let i = 0; i <= rays; i++) {
    const a = face - half + (2 * half * i) / rays;
    const d = castRay(local, ox, oy, a, r);
    pts.push(ox + Math.cos(a) * d, oy + Math.sin(a) * d);
  }
  return pts;
}

/** No wall between a and b. Called many times per frame, so it allocates nothing. */
export function hasLineOfSight(segs: Seg[], ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
  if (d < 1e-6) return true;
  const ux = dx / d, uy = dy / d, minX = Math.min(ax, bx), maxX = Math.max(ax, bx), minY = Math.min(ay, by), maxY = Math.max(ay, by);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], x1 = s[0], y1 = s[1], x2 = s[2], y2 = s[3];
    if (Math.max(x1, x2) < minX || Math.min(x1, x2) > maxX || Math.max(y1, y2) < minY || Math.min(y1, y2) > maxY) continue;
    const sx = x2 - x1, sy = y2 - y1, den = ux * sy - uy * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - ax) * sy - (y1 - ay) * sx) / den, u = ((x1 - ax) * uy - (y1 - ay) * ux) / den;
    if (t > 0 && t < d - 0.5 && u >= 0 && u <= 1) return false;
  }
  return true;
}

export function pointInPolygon(pts: number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Does the segment a-b pass through the rectangle (Liang-Barsky clipping)? */
export function segmentHitsRect(ax: number, ay: number, bx: number, by: number, r: Rect): boolean {
  const dx = bx - ax, dy = by - ay;
  let t0 = 0, t1 = 1;
  const clip = (p: number, q: number) => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    return true;
  };
  return clip(-dx, ax - r.x) && clip(dx, r.x + r.w - ax) && clip(-dy, ay - r.y) && clip(dy, r.y + r.h - ay) && t0 <= t1;
}

export { angleDiff };
