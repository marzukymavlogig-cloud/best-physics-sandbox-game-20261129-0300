// levels.js — one job: set up a level in the world and judge win/lose.
// Terrain, cargo ball, goal zone and preset demo builds live here.
import { LEVELS } from './config.js';
import { makeParticle, makeConstraint } from './engine.js';
import { spawnCargo, spawnWrecker, spawnBeam, spawnBox, spawnWheel, spawnRope } from './parts.js';

export function setupLevel(world, levelId) {
  const level = LEVELS[levelId];
  world.reset();
  world.segments = level.terrain.map((s) => ({ ...s }));
  world.gravity = 900;
  world.wind = 0;
  world.windDir = 1;
  world.quake = 0;
  let cargo = null;
  if (level.cargo) cargo = spawnCargo(world, level.cargo.x, level.cargo.y, level.cargo.r);
  return { level, cargo };
}

// A proper truss: ONE body whose beams share joint particles. Separate beams
// spawned on top of each other used to explode apart (coincident particles
// repel), so the deck is built from shared nodes instead. The deck slopes
// gently down toward the goal so the cargo ball keeps rolling.
export function presetBridge(world) {
  const x0 = 330, x1 = 950, y0 = 566, y1 = 616;
  const bays = 10, step = (x1 - x0) / bays;
  const deckY = (x) => y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  const nodes = [];
  for (let i = 0; i <= bays; i++) {
    // End nodes are nailed to the cliffs so the bridge cannot fall as a unit.
    const pinned = i === 0 || i === bays;
    nodes.push(makeParticle(x0 + i * step, deckY(x0 + i * step), { r: 6, kind: 'beam-end', pinned }));
  }
  const peaks = [];
  for (let i = 0; i < bays; i++) {
    // The truss hangs BELOW the deck: diagonals rise from the deck nodes
    // downward, so nothing blocks the cargo ball rolling on the top chord.
    // (Peaks above the deck acted as a wall across the walking surface.)
    const x = x0 + i * step + step / 2;
    peaks.push(makeParticle(x, deckY(x) + 52, { r: 6, kind: 'beam-end' }));
  }
  const cs = [];
  for (let i = 0; i < bays; i++) {
    cs.push(makeConstraint(nodes[i], nodes[i + 1], { kind: 'beam', breakStrain: 0.22 }));
    cs.push(makeConstraint(nodes[i], peaks[i], { kind: 'beam', breakStrain: 0.22 }));
    cs.push(makeConstraint(peaks[i], nodes[i + 1], { kind: 'beam', breakStrain: 0.22 }));
  }
  world.addBody('bridge', 'Truss bridge', [...nodes, ...peaks], cs);
  // No deck boxes on the walking surface: a 40px box sitting on the chord
  // blocks the cargo ball. The truss alone is the bridge.
}

export function presetTower(world) {
  // A braced lattice tower on a pinned foundation: two posts with shared
  // nodes, rungs and alternating diagonals, all one body. Reaches y 286,
  // above the blue line (y 300). (Stacked loose boxes toppled in the quake
  // because nothing tied them together — the lattice fixes that.)
  const levels = 8, spacing = 58, baseY = 692, xl = 600, xr = 700;
  const left = [], right = [];
  for (let i = 0; i < levels; i++) {
    const y = baseY - i * spacing;
    left.push(makeParticle(xl, y, { r: 6, kind: 'beam-end', pinned: i === 0 }));
    right.push(makeParticle(xr, y, { r: 6, kind: 'beam-end', pinned: i === 0 }));
  }
  const cs = [];
  const beam = (a, b) => cs.push(makeConstraint(a, b, { kind: 'beam', breakStrain: 0.3 }));
  for (let i = 0; i < levels; i++) {
    beam(left[i], right[i]); // rung
    if (i < levels - 1) {
      beam(left[i], left[i + 1]);
      beam(right[i], right[i + 1]);
      if (i % 2 === 0) beam(left[i], right[i + 1]);
      else beam(right[i], left[i + 1]);
    }
  }
  world.addBody('tower', 'Lattice tower', [...left, ...right], cs);
  // A crown box on top, and two ballast boxes at the base.
  spawnBox(world, 650, 262, 40);
  spawnBox(world, 560, 668, 40);
  spawnBox(world, 740, 668, 40);
}

export function presetVehicle(world) {
  // A boxy cart with two wheels, parked ON the ramp: both wheel hubs sit
  // one wheel-radius above the slope surface (along the ramp's normal), so
  // the cart starts settled instead of dropping and tumbling. Axles tie the
  // hubs to the box's bottom corners.
  const box = spawnBox(world, 250, 420, 60);
  const w1 = spawnWheel(world, 185, 419, 24);
  const w2 = spawnWheel(world, 265, 484, 24);
  const hub1 = w1.particles[0]; const hub2 = w2.particles[0];
  const c1 = box.particles[3]; const c2 = box.particles[2];
  // Two axles only: a fully triangulated chassis high-centers on the ramp
  // lip and stalls the cart, while two axles let it articulate over the lip.
  world.constraints.push(makeConstraint(hub1, c1, { kind: 'wheel', breakStrain: 0.5 }));
  world.constraints.push(makeConstraint(hub2, c2, { kind: 'wheel', breakStrain: 0.5 }));
  return box;
}

export function launchWrecker(world) {
  return spawnWrecker(world, 640, 40);
}

// Win/lose judgement, called every frame during a test.
export function judge(state) {
  const { level, world, cargo, testTime } = state;
  if (level.id === 1 && cargo) {
    const p = cargo.particles[0];
    const g = level.goal;
    if (p.x > g.x && p.x < g.x + g.w && p.y > g.y && p.y < g.y + g.h) {
      return { over: true, win: true, reason: 'Cargo reached the flag!' };
    }
    if (p.y > 740 || p.x > 1270 || p.x < 10) return { over: true, win: false, reason: 'The cargo fell into the gorge.' };
    if (testTime > 14) return { over: true, win: false, reason: 'Time up — the cargo never arrived.' };
  }
  if (level.id === 2) {
    if (testTime > 6) {
      const top = world.highestPlayerY();
      const standing = world.stability();
      if (top <= (level.targetLine ?? 300) + 40 && standing > 0.45) {
        return { over: true, win: true, reason: `Tower still reaches the line (top ${Math.round(top)}px, ${Math.round(standing * 100)}% intact).` };
      }
      return { over: true, win: false, reason: `Tower collapsed (top ${top === Infinity ? '—' : Math.round(top)}px, ${Math.round(standing * 100)}% intact).` };
    }
  }
  if (level.id === 3) {
    const g = level.goal;
    for (const b of world.bodies) {
      if (b.kind === 'cargo' || b.kind === 'wrecker' || b.kind === 'anchor') continue;
      for (const p of b.particles) {
        if (p.x > g.x && p.x < g.x + g.w && p.y > g.y && p.y < g.y + g.h) {
          return { over: true, win: true, reason: 'Your vehicle crossed the finish flag!' };
        }
      }
    }
    if (testTime > 12) return { over: true, win: false, reason: 'Time up — the vehicle stalled before the flag.' };
  }
  return { over: false };
}
