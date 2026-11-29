// config.js — one job: constants and level definitions for Bridgewright.
// Game: "Bridgewright — Cargo Run". Original physics sandbox: build with beams,
// boxes, balls, wheels, ropes and anchors, then test the construction against
// gravity, wind, a wrecking ball and a quake. Three challenges + free sandbox.
export const W = 1280;
export const H = 760; // canvas play area (toolbar is DOM above it)
export const GRAVITY = 900; // px/s^2 at gravity x1
export const SUBSTEPS = 2;
export const ITERATIONS = 10;

export const TOOLS = [
  { id: 'drag', label: 'Drag', key: 'V', hint: 'Drag parts around' },
  { id: 'beam', label: 'Beam', key: '1', hint: 'Click-drag to draw a beam' },
  { id: 'box', label: 'Box', key: '2', hint: 'Click to place a box' },
  { id: 'ball', label: 'Ball', key: '3', hint: 'Click to place a ball' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'Click to place a wheel' },
  { id: 'rope', label: 'Rope', key: '5', hint: 'Click-drag to hang a rope' },
  { id: 'anchor', label: 'Anchor', key: '6', hint: 'Click a part to pin / unpin it' },
  { id: 'bomb', label: 'Bomb', key: '7', hint: 'Click to plant a bomb (1s fuse)' },
  { id: 'delete', label: 'Delete', key: '8', hint: 'Click a part to remove it' },
];

export const GRAVITY_MODES = [
  { id: 'earth', label: 'Earth x1', mult: 1 },
  { id: 'moon', label: 'Moon x0.4', mult: 0.4 },
  { id: 'zero', label: 'Zero-G', mult: 0 },
  { id: 'heavy', label: 'Heavy x1.8', mult: 1.8 },
];

export const WIND_MODES = [
  { id: 'calm', label: 'Calm', force: 0 },
  { id: 'breeze', label: 'Breeze', force: 140 },
  { id: 'gale', label: 'Gale', force: 320 },
];

// Levels: terrain segments (static), cargo start, goal rect, win rule.
// Coordinates are canvas pixels. y grows downwards.
export const LEVELS = [
  {
    id: 0, name: 'Sandbox', short: 'Sandbox',
    blurb: 'Free play. Build anything, then press TEST to let gravity have it.',
    terrain: [
      { x1: 0, y1: 700, x2: 1280, y2: 700 },
    ],
    cargo: null, goal: null, goalLabel: '',
    winText: '', loseText: '',
  },
  {
    id: 1, name: 'Bridge the Gap', short: 'Bridge',
    blurb: 'Build a bridge across the gorge so the cargo ball can roll to the flag.',
    terrain: [
      { x1: 0, y1: 560, x2: 330, y2: 560 },      // left cliff top
      { x1: 0, y1: 560, x2: 0, y2: 760 },        // left cliff face
      { x1: 330, y1: 560, x2: 330, y2: 760 },    // left gorge wall
      { x1: 950, y1: 616, x2: 950, y2: 760 },    // right gorge wall
      { x1: 950, y1: 616, x2: 1280, y2: 616 },   // right cliff top (lower: the deck slopes down to it)
      { x1: 1280, y1: 616, x2: 1280, y2: 760 },
      { x1: 330, y1: 760, x2: 950, y2: 760 },    // gorge floor
    ],
    cargo: { x: 210, y: 520, r: 17 },
    cargoPush: { vx: 150, vy: 0 },
    goal: { x: 1010, y: 530, w: 150, h: 90 },
    goalLabel: 'DELIVERY FLAG',
    winText: 'DELIVERED!',
    loseText: 'CARGO LOST',
  },
  {
    id: 2, name: 'Tower vs the Wrecking Ball', short: 'Tower',
    blurb: 'Build a tower that reaches the blue line, then survive the quake and the wrecking ball.',
    terrain: [
      { x1: 0, y1: 700, x2: 1280, y2: 700 },
    ],
    cargo: null,
    goal: null, goalLabel: '',
    targetLine: 300, // tower must reach this height
    winText: 'TOWER STANDS!',
    loseText: 'TOWER DOWN',
  },
  {
    id: 3, name: 'Roller — Build a Vehicle', short: 'Vehicle',
    blurb: 'Build a vehicle (box + wheels) and launch it down the ramp to the flag.',
    terrain: [
      { x1: 0, y1: 300, x2: 0, y2: 760 },
      { x1: 0, y1: 300, x2: 420, y2: 640 },  // launch ramp
      { x1: 420, y1: 640, x2: 1280, y2: 640 }, // valley floor
      { x1: 1280, y1: 640, x2: 1280, y2: 760 },
      { x1: 0, y1: 760, x2: 1280, y2: 760 },
    ],
    cargo: null,
    goal: { x: 1060, y: 520, w: 140, h: 120 },
    goalLabel: 'FINISH FLAG',
    winText: 'FINISH!',
    loseText: 'STALLED OUT',
  },
];

export const COSTS = { beam: 10, box: 25, ball: 15, wheel: 30, rope: 12, anchor: 5, bomb: 20 };
export const BUDGET = 400; // parts budget per challenge (sandbox: unlimited)
