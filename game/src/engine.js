// engine.js — one job: the tiny verlet physics engine.
// Particles + distance constraints, no libraries. Bodies are particle clusters
// (box = 4 particles + 6 constraints, wheel = hub + rim, rope = chain).
// Constraints snap (break) past a strain limit, which is what makes bridges
// collapse and towers fall — the core of the game.

let nextParticleId = 1;
let nextBodyId = 1;
let nextConstraintId = 1;

export function makeParticle(x, y, opts = {}) {
  return {
    id: nextParticleId++,
    x, y, px: x, py: y,
    pinned: !!opts.pinned,
    r: opts.r ?? 6,
    invMass: opts.pinned ? 0 : (opts.invMass ?? 1),
    friction: opts.friction ?? 0.4,
    restitution: opts.restitution ?? 0.2,
    bodyId: opts.bodyId ?? 0,
    kind: opts.kind ?? 'part',
    dead: false,
  };
}

export function makeConstraint(a, b, opts = {}) {
  const rest = opts.rest ?? Math.hypot(a.x - b.x, a.y - b.y);
  return {
    id: nextConstraintId++,
    a, b, rest,
    kind: opts.kind ?? 'beam',
    breakStrain: opts.breakStrain ?? 0.35, // fractional stretch before snapping
    stiff: opts.stiff ?? 1,
    broken: false,
    strain: 0,
    bodyId: opts.bodyId ?? 0,
  };
}

export class World {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.bodies = []; // {id, kind, label, particleIds, constraintIds, cargo?}
    this.segments = []; // static terrain {x1,y1,x2,y2}
    this.gravity = 900;
    this.wind = 0; // px/s^2 horizontal
    this.windDir = 1;
    this.time = 0;
    this.quake = 0; // remaining quake seconds
    this.brokenCount = 0;
    this.madeCount = 0;
    this.onBreak = null; // (constraint) => void
    this.onCollide = null;
  }

  reset() {
    this.particles = [];
    this.constraints = [];
    this.bodies = [];
    this.time = 0;
    this.quake = 0;
    this.brokenCount = 0;
    this.madeCount = 0;
  }

  addBody(kind, label, particles, constraints, extra = {}) {
    const id = nextBodyId++;
    for (const p of particles) { p.bodyId = id; this.particles.push(p); }
    for (const c of constraints) { c.bodyId = id; this.constraints.push(c); }
    const body = { id, kind, label, particles, constraints, ...extra };
    this.bodies.push(body);
    this.madeCount += constraints.length;
    return body;
  }

  removeBody(id) {
    const body = this.bodies.find((b) => b.id === id);
    if (!body) return;
    for (const p of body.particles) p.dead = true;
    for (const c of body.constraints) c.broken = true;
    this.particles = this.particles.filter((p) => p.bodyId !== id);
    this.constraints = this.constraints.filter((c) => c.bodyId !== id);
    this.bodies = this.bodies.filter((b) => b.id !== id);
  }

  bodyAt(x, y, maxDist = 30) {
    let best = null; let bestD = maxDist;
    for (const p of this.particles) {
      if (p.dead || p.kind === 'anchor-dot') continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (!best) return null;
    return { particle: best, body: this.bodies.find((b) => b.id === best.bodyId) || null, dist: bestD };
  }

  particleAt(x, y, maxDist = 26) {
    let best = null; let bestD = maxDist;
    for (const p of this.particles) {
      if (p.dead) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  // Explode: radial impulse + snap nearby constraints.
  explode(x, y, radius = 170, power = 2600) {
    let snapped = 0;
    for (const p of this.particles) {
      if (p.dead || p.pinned || p.invMass === 0) continue;
      const dx = p.x - x; const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const f = (1 - d / radius) * power;
        p.px -= (dx / d) * f * 0.016;
        p.py -= (dy / d) * f * 0.016 - f * 0.008;
      }
    }
    for (const c of this.constraints) {
      if (c.broken) continue;
      const mx = (c.a.x + c.b.x) / 2; const my = (c.a.y + c.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < radius * 0.8) {
        c.broken = true; this.brokenCount++; snapped++;
        if (this.onBreak) this.onBreak(c);
      }
    }
    return snapped;
  }

  step(dt) {
    this.time += dt;
    const g = this.gravity;
    const wind = this.wind * this.windDir;
    const quakeX = this.quake > 0 ? Math.sin(this.time * 31) * 340 * Math.min(1, this.quake) : 0;
    if (this.quake > 0) this.quake -= dt;

    for (const p of this.particles) {
      if (p.dead || p.pinned || p.invMass === 0) { p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * 0.999;
      const vy = (p.y - p.py) * 0.999;
      p.px = p.x; p.py = p.y;
      p.x += vx + (wind + quakeX) * dt * dt;
      p.y += vy + g * dt * dt;
    }

    for (let it = 0; it < 10; it++) {
      for (const c of this.constraints) {
        if (c.broken) continue;
        const dx = c.b.x - c.a.x; const dy = c.b.y - c.a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - c.rest) / d;
        c.strain = Math.abs(diff);
        const w1 = c.a.invMass; const w2 = c.b.invMass;
        const sum = w1 + w2;
        if (sum === 0) continue;
        const k = 0.5 * c.stiff;
        const ox = dx * diff * k; const oy = dy * diff * k;
        c.a.x += ox * (w1 / sum); c.a.y += oy * (w1 / sum);
        c.b.x -= ox * (w2 / sum); c.b.y -= oy * (w2 / sum);
      }
      this.collideSegments();
      this.collideConstraints();
      this.collideParticles();
    }

    // Break over-strained constraints (checked once per step, after solving).
    for (const c of this.constraints) {
      if (c.broken) continue;
      const d = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
      const strain = Math.abs(d - c.rest) / c.rest;
      c.strain = strain;
      if (strain > c.breakStrain) {
        c.broken = true; this.brokenCount++;
        if (this.onBreak) this.onBreak(c);
      }
    }
  }

  // Particles rest and roll on beams / box edges / wheel rims: treat every
  // unbroken constraint as a capsule. Without this, a ball would fall straight
  // through a bridge — only the beam endpoints would hold it up.
  collideConstraints() {
    const thick = { beam: 5, box: 4, wheel: 3, rope: 1.5 };
    for (const c of this.constraints) {
      if (c.broken) continue;
      const t = thick[c.kind] ?? 3;
      const dx = c.b.x - c.a.x; const dy = c.b.y - c.a.y;
      const len2 = dx * dx + dy * dy || 1;
      for (const p of this.particles) {
        if (p.dead || p.pinned) continue;
        if (p === c.a || p === c.b) continue;
        if (p.bodyId !== 0 && p.bodyId === c.bodyId) continue;
        let s = ((p.x - c.a.x) * dx + (p.y - c.a.y) * dy) / len2;
        s = Math.max(0, Math.min(1, s));
        const cx = c.a.x + dx * s; const cy = c.a.y + dy * s;
        let ox = p.x - cx; let oy = p.y - cy;
        const d = Math.hypot(ox, oy);
        const min = p.r + t;
        if (d < min && d > 0.0001) {
          const nx = ox / d; const ny = oy / d;
          p.x = cx + nx * min; p.y = cy + ny * min;
          const vx = p.x - p.px; const vy = p.y - p.py;
          const vn = vx * nx + vy * ny;
          if (vn < 0) {
            p.px = p.x - (vx - vn * nx * (1 + p.restitution)) * (1 - p.friction * 0.05);
            p.py = p.y - (vy - vn * ny * (1 + p.restitution));
          }
        }
      }
    }
  }

  collideSegments() {
    for (const p of this.particles) {
      if (p.dead || p.pinned) continue;
      for (const s of this.segments) {
        const dx = s.x2 - s.x1; const dy = s.y2 - s.y1;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = s.x1 + dx * t; const cy = s.y1 + dy * t;
        let ox = p.x - cx; let oy = p.y - cy;
        const d = Math.hypot(ox, oy);
        const r = p.r;
        if (d < r && d > 0.0001) {
          const nx = ox / d; const ny = oy / d;
          p.x = cx + nx * r; p.y = cy + ny * r;
          // simple friction / bounce on the contact normal
          const vx = p.x - p.px; const vy = p.y - p.py;
          const vn = vx * nx + vy * ny;
          if (vn < 0) {
            const rest = p.restitution;
            // Gentle rolling resistance: tangential velocity survives mostly,
            // so balls and wheels keep rolling instead of stopping dead.
            p.px = p.x - (vx - vn * nx * (1 + rest)) * (1 - p.friction * 0.05);
            p.py = p.y - (vy - vn * ny * (1 + rest));
          }
        } else if (d <= 0.0001) {
          p.y = cy - r; p.py = p.y;
        }
      }
      // world bounds
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > 1280 - p.r) { p.x = 1280 - p.r; }
      if (p.y > 760 - p.r) { p.y = 760 - p.r; p.py = p.y; }
      if (p.y < p.r) { p.y = p.r; }
    }
  }

  collideParticles() {
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.dead) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.dead) continue;
        if (a.bodyId !== 0 && a.bodyId === b.bodyId) continue; // same rigid body
        const dx = b.x - a.x; const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 < min * min && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const nx = dx / d; const ny = dy / d;
          const overlap = (min - d) / 2;
          const w1 = a.invMass; const w2 = b.invMass; const sum = w1 + w2;
          if (sum === 0) continue;
          a.x -= nx * overlap * (w1 / sum);
          a.y -= ny * overlap * (w1 / sum);
          b.x += nx * overlap * (w2 / sum);
          b.y += ny * overlap * (w2 / sum);
          // Velocity impulse: without it a ball hitting a pinned joint
          // bounces backwards instead of climbing over it.
          const vax = a.x - a.px; const vay = a.y - a.py;
          const vbx = b.x - b.px; const vby = b.y - b.py;
          const vn = (vax - vbx) * nx + (vay - vby) * ny;
          if (vn < 0) {
            const e = Math.min(a.restitution, b.restitution);
            const imp = (-(1 + e) * vn) / sum;
            const ax = vax + imp * w1 * nx; const ay = vay + imp * w1 * ny;
            const bx = vbx - imp * w2 * nx; const by = vby - imp * w2 * ny;
            a.px = a.x - ax; a.py = a.y - ay;
            b.px = b.x - bx; b.py = b.y - by;
          }
        }
      }
    }
  }

  // Stability: fraction of player-built constraints still intact.
  stability() {
    const built = this.constraints.filter((c) => c.kind !== 'cargo');
    if (built.length === 0) return 1;
    const intact = built.filter((c) => !c.broken).length;
    return intact / built.length;
  }

  // Highest point of the structure, ignoring rope links (a flung rope end
  // is not the tower). Used by the Tower win check.
  highestPlayerY() {
    let top = Infinity;
    for (const p of this.particles) {
      if (p.dead || p.bodyId === 0) continue;
      if (p.kind === 'rope-link') continue;
      const body = this.bodies.find((b) => b.id === p.bodyId);
      if (body && (body.kind === 'cargo' || body.kind === 'wrecker' || body.kind === 'rope')) continue;
      if (p.y < top) top = p.y;
    }
    return top;
  }
}
