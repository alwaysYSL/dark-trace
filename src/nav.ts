// Navigation grid + A* for the guards (GDD 5.2), and path distance for sound (GDD 5.1 B, Phase 2B).
// The grid covers the level bounds; a cell is blocked when a wall or furniture box, grown by the
// walker's radius, overlaps its centre. Paths are smoothed by skipping nodes that have a clear line.
import type { Rect } from './level';

export type Vec = { x: number; y: number };

const SQRT2 = Math.SQRT2;

export class NavGrid {
  readonly cols: number;
  readonly rows: number;
  private blocked: Uint8Array;

  private scratch: Float64Array | null = null;

  constructor(private bounds: Rect, blockers: Rect[], radius: number, readonly cell = 12) {
    this.cols = Math.ceil(bounds.w / cell);
    this.rows = Math.ceil(bounds.h / cell);
    this.blocked = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = bounds.x + (c + 0.5) * cell, y = bounds.y + (r + 0.5) * cell;
        for (const b of blockers) {
          if (x > b.x - radius && x < b.x + b.w + radius && y > b.y - radius && y < b.y + b.h + radius) {
            this.blocked[r * this.cols + c] = 1;
            break;
          }
        }
      }
    }
  }

  private idx(x: number, y: number) {
    const c = Math.floor((x - this.bounds.x) / this.cell), r = Math.floor((y - this.bounds.y) / this.cell);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1;
    return r * this.cols + c;
  }
  private centre(i: number): Vec {
    return { x: this.bounds.x + ((i % this.cols) + 0.5) * this.cell, y: this.bounds.y + (Math.floor(i / this.cols) + 0.5) * this.cell };
  }

  walkable(x: number, y: number) {
    const i = this.idx(x, y);
    return i >= 0 && !this.blocked[i];
  }

  /** Nearest walkable cell (ring search), for points inside furniture or walls. */
  nearestWalkable(x: number, y: number): number {
    const i0 = this.idx(x, y);
    if (i0 >= 0 && !this.blocked[i0]) return i0;
    const c0 = Math.floor((x - this.bounds.x) / this.cell), r0 = Math.floor((y - this.bounds.y) / this.cell);
    for (let d = 1; d < 12; d++) {
      let best = -1, bd = Infinity;
      for (let r = r0 - d; r <= r0 + d; r++) {
        for (let c = c0 - d; c <= c0 + d; c++) {
          if (Math.max(Math.abs(r - r0), Math.abs(c - c0)) !== d || c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
          const i = r * this.cols + c;
          if (this.blocked[i]) continue;
          const p = this.centre(i), dd = (p.x - x) ** 2 + (p.y - y) ** 2;
          if (dd < bd) { bd = dd; best = i; }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  /** Straight walk from a to b stays on walkable cells (sampled every half cell). */
  clear(a: Vec, b: Vec) {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / (this.cell * 0.5));
    for (let k = 1; k < n; k++) {
      if (!this.walkable(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n)) return false;
    }
    return true;
  }

  /**
   * Distances (in world units, along walkable cells) from (x, y) to every cell, up to maxDist.
   * Dijkstra with 8 neighbours. Used for sound (path distance) and for picking search points.
   */
  distanceField(x: number, y: number, maxDist: number): Float64Array {
    // Float64: with Float32 the stored distance rounds below the queued priority and cells get skipped.
    // One buffer is reused for every call (each footstep makes one): the result is only valid until the next call.
    const dist = (this.scratch ??= new Float64Array(this.cols * this.rows)).fill(Infinity);
    const s = this.nearestWalkable(x, y);
    if (s < 0) return dist;
    dist[s] = 0;
    const heap = new MinHeap();
    heap.push(s, 0);
    while (heap.size) {
      const [i, d] = heap.pop();
      if (d > dist[i] || d > maxDist) continue;
      this.forNeighbours(i, (j, w) => {
        const nd = d + w * this.cell;
        if (nd < dist[j]) { dist[j] = nd; heap.push(j, nd); }
      });
    }
    return dist;
  }

  distanceAt(field: Float64Array, x: number, y: number) {
    const i = this.nearestWalkable(x, y);
    return i < 0 ? Infinity : field[i];
  }

  /** Random walkable point whose path distance from the field's origin is between min and max. */
  randomPointWithin(field: Float64Array, min: number, max: number, rnd = Math.random): Vec | null {
    const cand: number[] = [];
    for (let i = 0; i < field.length; i++) if (field[i] >= min && field[i] <= max) cand.push(i);
    return cand.length ? this.centre(cand[Math.floor(rnd() * cand.length)]) : null;
  }

  private forNeighbours(i: number, fn: (j: number, w: number) => void) {
    const c = i % this.cols, r = Math.floor(i / this.cols);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows) continue;
        const j = nr * this.cols + nc;
        if (this.blocked[j]) continue;
        // no corner cutting: both orthogonal neighbours must be free for a diagonal step
        if (dr && dc && (this.blocked[r * this.cols + nc] || this.blocked[nr * this.cols + c])) continue;
        fn(j, dr && dc ? SQRT2 : 1);
      }
    }
  }

  /** A* path from a to b as smoothed waypoints (the start is not included). Null if unreachable. */
  findPath(a: Vec, b: Vec): Vec[] | null {
    const s = this.nearestWalkable(a.x, a.y), t = this.nearestWalkable(b.x, b.y);
    if (s < 0 || t < 0) return null;
    if (s === t) return [this.walkable(b.x, b.y) ? { x: b.x, y: b.y } : this.centre(t)];
    const tp = this.centre(t);
    const g = new Float64Array(this.cols * this.rows).fill(Infinity);
    const from = new Int32Array(this.cols * this.rows).fill(-1);
    const h = (i: number) => { const p = this.centre(i); const dx = Math.abs(p.x - tp.x), dy = Math.abs(p.y - tp.y); return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy); };
    const heap = new MinHeap();
    g[s] = 0; heap.push(s, h(s));
    let found = false;
    while (heap.size) {
      const [i] = heap.pop();
      if (i === t) { found = true; break; }
      this.forNeighbours(i, (j, w) => {
        const ng = g[i] + w * this.cell;
        if (ng < g[j]) { g[j] = ng; from[j] = i; heap.push(j, ng + h(j)); }
      });
    }
    if (!found) return null;
    const cells: Vec[] = [];
    for (let i = t; i !== s; i = from[i]) cells.push(this.centre(i));
    cells.reverse();
    if (this.walkable(b.x, b.y)) cells[cells.length - 1] = { x: b.x, y: b.y };
    // string pulling: from each kept point, jump to the furthest point with a clear straight walk
    const out: Vec[] = [];
    let cur: Vec = a, k = 0;
    while (k < cells.length) {
      let far = k;
      for (let j = cells.length - 1; j > k; j--) if (this.clear(cur, cells[j])) { far = j; break; }
      out.push(cells[far]);
      cur = cells[far];
      k = far + 1;
    }
    return out;
  }
}

/** Binary min-heap of (index, priority). */
class MinHeap {
  private items: number[] = [];
  private pri: number[] = [];
  get size() { return this.items.length; }
  push(i: number, p: number) {
    const it = this.items, pr = this.pri;
    it.push(i); pr.push(p);
    let k = it.length - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (pr[up] <= pr[k]) break;
      [it[up], it[k]] = [it[k], it[up]]; [pr[up], pr[k]] = [pr[k], pr[up]];
      k = up;
    }
  }
  pop(): [number, number] {
    const it = this.items, pr = this.pri;
    const top: [number, number] = [it[0], pr[0]];
    const li = it.pop()!, lp = pr.pop()!;
    if (it.length) {
      it[0] = li; pr[0] = lp;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < it.length && pr[l] < pr[m]) m = l;
        if (r < it.length && pr[r] < pr[m]) m = r;
        if (m === k) break;
        [it[m], it[k]] = [it[k], it[m]]; [pr[m], pr[k]] = [pr[k], pr[m]];
        k = m;
      }
    }
    return top;
  }
}
