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

/**
 * Visible area: a circle of radius `nearR` around the origin, plus a cone of half-angle `half`
 * and radius `coneR` toward `face`. Returns a flat [x0, y0, x1, y1, ...] polygon.
 */
export function visibilityPolygon(
  segs: Seg[], ox: number, oy: number, face: number,
  half: number, coneR: number, nearR: number, rays = 720,
): number[] {
  const local = nearbySegments(segs, ox, oy, Math.max(coneR, nearR));
  const pts: number[] = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const r = castRay(local, ox, oy, a, Math.abs(angleDiff(a, face)) < half ? coneR : nearR);
    pts.push(ox + Math.cos(a) * r, oy + Math.sin(a) * r);
  }
  return pts;
}

/** Cone polygon (origin first), for drawing a guard's view. */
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

export function hasLineOfSight(segs: Seg[], ax: number, ay: number, bx: number, by: number): boolean {
  const d = Math.hypot(bx - ax, by - ay);
  return castRay(nearbySegments(segs, ax, ay, d), ax, ay, Math.atan2(by - ay, bx - ax), d) >= d - 0.5;
}

export function pointInPolygon(pts: number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export { angleDiff };
