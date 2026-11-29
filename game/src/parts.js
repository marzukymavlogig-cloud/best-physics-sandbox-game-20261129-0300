// parts.js — one job: spawn / remove the buildable parts in the world.
// Every part is a body of verlet particles + constraints (see engine.js).
import { makeParticle, makeConstraint } from './engine.js';

function bodyParticles(world, pts, opts) {
  return pts.map(([x, y, r]) => makeParticle(x, y, { ...opts, r }));
}

// A beam endpoint drawn onto terrain nails itself to it (within 16px),
// so a bridge drawn from a cliff edge holds without fiddling with pins.
function nearTerrain(world, x, y, maxD = 16) {
  for (const s of world.segments) {
    const dx = s.x2 - s.x1; const dy = s.y2 - s.y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((x - s.x1) * dx + (y - s.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    if (Math.hypot(x - (s.x1 + dx * t), y - (s.y1 + dy * t)) < maxD) return true;
  }
  return false;
}

export function spawnBeam(world, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 18) return null;
  const a = makeParticle(x1, y1, { r: 7, kind: 'beam-end', pinned: nearTerrain(world, x1, y1) });
  const b = makeParticle(x2, y2, { r: 7, kind: 'beam-end', pinned: nearTerrain(world, x2, y2) });
  const c = makeConstraint(a, b, { kind: 'beam', breakStrain: 0.22, stiff: 1 });
  return world.addBody('beam', 'Beam', [a, b], [c]);
}

export function spawnBox(world, x, y, size = 46) {
  const h = size / 2;
  const pts = [[x - h, y - h, 5], [x + h, y - h, 5], [x + h, y + h, 5], [x - h, y + h, 5]];
  const ps = bodyParticles(world, pts, { kind: 'box-corner', friction: 0.6 });
  const cs = [];
  const edge = (i, j) => cs.push(makeConstraint(ps[i], ps[j], { kind: 'box', breakStrain: 0.3 }));
  edge(0, 1); edge(1, 2); edge(2, 3); edge(3, 0); edge(0, 2); edge(1, 3);
  return world.addBody('box', 'Box', ps, cs);
}

export function spawnBall(world, x, y, r = 16) {
  const p = makeParticle(x, y, { r, kind: 'ball', restitution: 0.55, friction: 0.25 });
  return world.addBody('ball', 'Ball', [p], []);
}

export function spawnCargo(world, x, y, r = 17) {
  const p = makeParticle(x, y, { r, kind: 'cargo', restitution: 0.3, friction: 0.3 });
  const body = world.addBody('cargo', 'Cargo ball', [p], []);
  body.cargo = true;
  return body;
}

export function spawnWheel(world, x, y, r = 26) {
  const hub = makeParticle(x, y, { r: 8, kind: 'wheel-hub' });
  const rim = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    rim.push(makeParticle(x + Math.cos(a) * r, y + Math.sin(a) * r, { r: 7, kind: 'wheel-rim', friction: 0.15 }));
  }
  const cs = [];
  for (let i = 0; i < 6; i++) {
    cs.push(makeConstraint(hub, rim[i], { kind: 'wheel', breakStrain: 0.4 }));
    cs.push(makeConstraint(rim[i], rim[(i + 1) % 6], { kind: 'wheel', breakStrain: 0.4 }));
  }
  return world.addBody('wheel', 'Wheel', [hub, ...rim], cs);
}

export function spawnRope(world, x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.max(3, Math.min(12, Math.round(len / 26)));
  const ps = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    ps.push(makeParticle(x, y, { r: 4, kind: 'rope-link', pinned: (i === 0 || i === n - 1) && nearTerrain(world, x, y) }));
  }
  const cs = [];
  for (let i = 0; i < n - 1; i++) cs.push(makeConstraint(ps[i], ps[i + 1], { kind: 'rope', breakStrain: 0.18 }));
  return world.addBody('rope', 'Rope', ps, cs);
}

export function spawnAnchor(world, x, y) {
  const p = makeParticle(x, y, { r: 6, pinned: true, kind: 'anchor-dot' });
  return world.addBody('anchor', 'Anchor', [p], []);
}

export function spawnBomb(world, x, y) {
  const p = makeParticle(x, y, { r: 12, kind: 'bomb', restitution: 0.3 });
  const body = world.addBody('bomb', 'Bomb', [p], []);
  body.fuse = 1.0;
  return body;
}

// Heavy wrecking ball on a rope from a crane point, for the Tower challenge.
export function spawnWrecker(world, craneX, craneY) {
  const anchor = makeParticle(craneX, craneY, { r: 6, pinned: true, kind: 'anchor-dot' });
  const ball = makeParticle(craneX + 260, craneY + 300, { r: 30, kind: 'wrecker', restitution: 0.2, friction: 0.4 });
  ball.invMass = 0.25; // heavy
  const pts = [anchor];
  const n = 8;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    pts.push(makeParticle(craneX + (ball.x - craneX) * t, craneY + (ball.y - craneY) * t, { r: 4, kind: 'rope-link' }));
  }
  pts.push(ball);
  const cs = [];
  for (let i = 0; i < pts.length - 1; i++) cs.push(makeConstraint(pts[i], pts[i + 1], { kind: 'rope', breakStrain: 0.6 }));
  const body = world.addBody('wrecker', 'Wrecking ball', pts, cs);
  body.wrecker = true;
  return body;
}

export function togglePin(world, x, y) {
  const p = world.particleAt(x, y, 30);
  if (!p || p.kind === 'anchor-dot') return null;
  p.pinned = !p.pinned;
  p.invMass = p.pinned ? 0 : 1;
  p.px = p.x; p.py = p.y;
  return p.pinned;
}
