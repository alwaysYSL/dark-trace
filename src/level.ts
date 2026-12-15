// Level data for the Phase 1 prototype: a small apartment.
// Units: world units. C (character width) = 64 units. See GDD section 3.1 for the scale table.

export type Rect = { x: number; y: number; w: number; h: number };
export type Room = Rect & { name: string; floor: string };
export type Prop = { sprite: string; x: number; y: number; rot: number; w: number; flat?: boolean };
export type Waypoint = { x: number; y: number; wait?: number };

export const WALL = 22;

type Gap = [number, number];

function span(a: number, b: number, gaps: Gap[]): Gap[] {
  const out: Gap[] = [];
  let c = a;
  for (const [g1, g2] of gaps) { out.push([c, g1]); c = g2; }
  out.push([c, b]);
  return out;
}
const hWall = (y: number, x1: number, x2: number, gaps: Gap[] = []): Rect[] =>
  span(x1 - WALL / 2, x2 + WALL / 2, gaps).map(([a, b]) => ({ x: a, y: y - WALL / 2, w: b - a, h: WALL }));
const vWall = (x: number, y1: number, y2: number, gaps: Gap[] = []): Rect[] =>
  span(y1 - WALL / 2, y2 + WALL / 2, gaps).map(([a, b]) => ({ x: x - WALL / 2, y: a, w: WALL, h: b - a }));

// Grid lines of the apartment
const L = -280, R = 940, TOP = -160, BOT = 760;

export const walls: Rect[] = [
  ...hWall(TOP, L, R), ...hWall(BOT, L, R), ...vWall(L, TOP, BOT), ...vWall(R, TOP, BOT),
  ...vWall(120, TOP, BOT, [[-100, -20], [180, 260], [560, 640]]),  // west rooms <-> corridor
  ...vWall(240, TOP, BOT, [[0, 80], [300, 380], [600, 680]]),      // corridor <-> kitchen / living / study
  ...vWall(600, TOP, BOT, [[-100, -20], [250, 330], [600, 680]]),  // laundry / bedroom / storage
  ...hWall(60, L, 120), ...hWall(340, L, 120),                     // storage / bathroom / bedroom 2
  ...hWall(200, 240, 600, [[290, 370]]), ...hWall(520, 240, 600),  // kitchen / living / study
  // laundry / bedroom / storage SE. Phase 2B: doors laundry <-> bedroom and bedroom <-> storage SE,
  // so the east side has its own loop and a long loop runs through the study (GDD 16, 2B)
  ...hWall(60, 600, R, [[852, 929]]), ...hWall(400, 600, R, [[620, 700]]),
];

export const rooms: Room[] = [
  { name: 'storage-nw', x: L, y: TOP, w: 400, h: 220, floor: 'H5_floor_herringbone' },
  { name: 'bathroom', x: L, y: 60, w: 400, h: 280, floor: 'H2_floor_bathroom_tile' },
  { name: 'bedroom-2', x: L, y: 340, w: 400, h: 420, floor: 'H4_floor_carpet' },
  { name: 'corridor', x: 120, y: TOP, w: 120, h: BOT - TOP, floor: 'H5_floor_herringbone' },
  { name: 'kitchen', x: 240, y: TOP, w: 360, h: 360, floor: 'H3_floor_kitchen_tile' },
  { name: 'living', x: 240, y: 200, w: 360, h: 320, floor: 'H1_floor_wood' },
  { name: 'study', x: 240, y: 520, w: 360, h: 240, floor: 'H1_floor_wood' },
  { name: 'laundry', x: 600, y: TOP, w: 340, h: 220, floor: 'H3_floor_kitchen_tile' },
  { name: 'bedroom', x: 600, y: 60, w: 340, h: 340, floor: 'H4_floor_carpet' },
  { name: 'storage-se', x: 600, y: 400, w: 340, h: 360, floor: 'H5_floor_herringbone' },
];

/**
 * How loud footsteps are on each floor (GDD 5.1 B): carpet x0.6, tiles x1.2, wood x1.0.
 * Rugs (flat props) count as carpet.
 */
export const floorNoise: Record<string, number> = {
  H1_floor_wood: 1, H2_floor_bathroom_tile: 1.2, H3_floor_kitchen_tile: 1.2,
  H4_floor_carpet: 0.6, H5_floor_herringbone: 1,
};
export const RUG_NOISE = 0.6;

// World size of one texture repeat, per floor texture
export const floorTile: Record<string, number> = {
  H1_floor_wood: 300, H2_floor_bathroom_tile: 240, H3_floor_kitchen_tile: 230,
  H4_floor_carpet: 300, H5_floor_herringbone: 220,
};

const Q = Math.PI / 2;
export const props: Prop[] = [
  // storage NW
  { sprite: 'F2_wooden_crate', x: -220, y: -95, rot: 0.1, w: 52 },
  { sprite: 'F1_cardboard_box', x: -160, y: -110, rot: -0.2, w: 40 },
  { sprite: 'F1_cardboard_box', x: -215, y: -35, rot: 0.3, w: 36 },
  { sprite: 'E2_wardrobe', x: -20, y: -122, rot: 0, w: 120 },
  // bathroom
  { sprite: 'D1_bathtub', x: -230, y: 175, rot: 0, w: 70 },
  { sprite: 'D2_toilet', x: -120, y: 296, rot: Math.PI, w: 40 },
  { sprite: 'D3_bathroom_sink', x: -70, y: 95, rot: 0, w: 52 },
  { sprite: 'B7_potted_plant', x: 80, y: 95, rot: 0.4, w: 44 },
  // bedroom 2
  { sprite: 'E1_double_bed', x: -170, y: 440, rot: 0, w: 140 },
  { sprite: 'B6_floor_lamp', x: -60, y: 375, rot: 0, w: 30 },
  { sprite: 'B4_rug', x: -150, y: 620, rot: 0, w: 120, flat: true },
  { sprite: 'E2_wardrobe', x: -100, y: 726, rot: 0, w: 120 },
  // corridor
  { sprite: 'B7_potted_plant', x: 206, y: 728, rot: 1.1, w: 40 },
  // kitchen
  { sprite: 'C1_kitchen_counter', x: 420, y: -111, rot: 0, w: 260 },
  { sprite: 'C2_dining_set', x: 500, y: 105, rot: 0, w: 135 },
  { sprite: 'B7_potted_plant', x: 576, y: -128, rot: 0.2, w: 40 },
  // living
  { sprite: 'B5_tv_stand', x: 490, y: 228, rot: 0, w: 150 },
  { sprite: 'B7_potted_plant', x: 272, y: 232, rot: 0.4, w: 50 },
  { sprite: 'F1_cardboard_box', x: 566, y: 232, rot: 0.15, w: 40 },
  { sprite: 'B4_rug', x: 425, y: 400, rot: 0, w: 180, flat: true },
  { sprite: 'B3_coffee_table', x: 425, y: 400, rot: 0, w: 92 },
  { sprite: 'B1_sofa_3seat', x: 425, y: 470, rot: Math.PI, w: 170 },
  { sprite: 'B2_sofa_2seat', x: 556, y: 430, rot: Q, w: 120 },
  { sprite: 'B6_floor_lamp', x: 276, y: 488, rot: 0, w: 32 },
  // study
  { sprite: 'B3_coffee_table', x: 500, y: 570, rot: 0, w: 92 },
  { sprite: 'B2_sofa_2seat', x: 460, y: 718, rot: Math.PI, w: 120 },
  { sprite: 'B7_potted_plant', x: 574, y: 734, rot: 0.8, w: 40 },
  { sprite: 'F1_cardboard_box', x: 290, y: 734, rot: -0.1, w: 36 },
  // laundry
  { sprite: 'F2_wooden_crate', x: 880, y: -100, rot: 0.05, w: 52 },
  { sprite: 'F1_cardboard_box', x: 815, y: -122, rot: 0.25, w: 40 },
  { sprite: 'E2_wardrobe', x: 720, y: 26, rot: 0, w: 120 },
  // bedroom
  { sprite: 'E1_double_bed', x: 775, y: 163, rot: 0, w: 140 },
  { sprite: 'B6_floor_lamp', x: 650, y: 96, rot: 0, w: 30 },
  { sprite: 'B4_rug', x: 790, y: 290, rot: 0, w: 110, flat: true },
  { sprite: 'E2_wardrobe', x: 790, y: 362, rot: 0, w: 120 },
  // storage SE
  { sprite: 'F2_wooden_crate', x: 650, y: 590, rot: 0.1, w: 50 },
  { sprite: 'F1_cardboard_box', x: 735, y: 520, rot: -0.2, w: 40 },
  { sprite: 'F1_cardboard_box', x: 880, y: 460, rot: 0.4, w: 38 },
  { sprite: 'F2_wooden_crate', x: 870, y: 700, rot: -0.1, w: 56 },
];

export const playerStart = { x: 180, y: 690, face: -Math.PI / 2 };

// Guard patrol: living room -> kitchen -> corridor -> living room
export const patrol: Waypoint[] = [
  { x: 470, y: 290 },
  { x: 330, y: 262 },
  { x: 330, y: 140, wait: 1.6 },
  { x: 300, y: 40 },
  { x: 180, y: 40 },
  { x: 180, y: 340, wait: 2.0 },
  { x: 320, y: 340 },
];

export const bounds: Rect = { x: L - 40, y: TOP - 40, w: R - L + 80, h: BOT - TOP + 80 };

// ---- Phase 2C (GDD 5.4, 6.1, 16): items, objective, exit ----
/** Glass bottles lying on the floor, picked up with AMBIL (GDD 6.1). */
export const bottleSpots: Vec2[] = [
  { x: 0, y: 250 },      // bathroom
  { x: 300, y: 600 },    // study
];
/** The exit key is at one of these, chosen at random when the level starts. */
export const keySpots: (Vec2 & { room: string })[] = [
  { x: -100, y: -20, room: 'gudang barat laut' },
  { x: 790, y: -60, room: 'ruang cuci' },
  { x: 800, y: 640, room: 'gudang tenggara' },
];
/** The main door at the north end of the corridor (drawn on the outer wall). */
export const exitDoor: Rect = { x: 145, y: TOP - WALL / 2, w: 70, h: WALL };
type Vec2 = { x: number; y: number };

// ---- Phase 3A (GDD 3.6): room lamps, wall switches, the fuse panel ----
/**
 * Rooms with a ceiling lamp. `on` = its normal state at night with the power on: the resident keeps the
 * living room and the kitchen lit. `switch` is on the wall next to the doorway (reachable from the door),
 * `stand` is where an NPC stands to use it.
 */
export type Lamp = { room: string; switch: Vec2; stand: Vec2; on: boolean; spill: Spill[] };
/**
 * Light spilling out of a doorway into the next room (GDD 3.7 B): a strip `SPILL` units deep beyond the
 * door line, fading away from the door. `to` is the side it fades toward.
 */
export type Spill = { x: number; y: number; w: number; h: number; to: 'w' | 'e' | 'n' | 's' };
export const SPILL = 40;
export const lamps: Lamp[] = [
  { room: 'living', switch: { x: 253, y: 290 }, stand: { x: 282, y: 292 }, on: true, spill: [
    { x: 240 - SPILL, y: 300, w: SPILL, h: 80, to: 'w' },   // to the corridor
    { x: 600, y: 250, w: SPILL, h: 80, to: 'e' },           // to the bedroom
  ] },
  { room: 'kitchen', switch: { x: 253, y: -10 }, stand: { x: 282, y: -8 }, on: true, spill: [
    { x: 240 - SPILL, y: 0, w: SPILL, h: 80, to: 'w' },     // to the corridor
    { x: 600, y: -100, w: SPILL, h: 80, to: 'e' },          // to the laundry
  ] },
];
/** Fuse panel on the north wall of the laundry: cuts every lamp at once. */
export const fusePanel = { x: 650, y: -147, stand: { x: 650, y: -112 } };
