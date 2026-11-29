// render.js — one job: draw the world, HUD and screens on the canvas.
// All art is drawn in code (gradients, shapes, text) — no image assets.
import { W, H, BUDGET } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, state) {
  const { world, level } = state;
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#8ec9ee');
  sky.addColorStop(0.55, '#cfe8f7');
  sky.addColorStop(1, '#f7e8c8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sun + clouds
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1120, 90, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[220, 90, 1], [520, 60, 0.7], [820, 120, 0.85], [150, 200, 0.6]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 24 * s, cy - 8 * s, 18 * s, 0, Math.PI * 2);
    ctx.arc(cx + 48 * s, cy, 20 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Goal zone + flag
  if (level.goal) {
    const g = level.goal;
    ctx.fillStyle = 'rgba(46,204,113,0.18)';
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.strokeStyle = '#27ae60'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]); ctx.strokeRect(g.x, g.y, g.w, g.h); ctx.setLineDash([]);
    const fx = g.x + g.w / 2;
    ctx.strokeStyle = '#5b4636'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(fx, g.y + g.h); ctx.lineTo(fx, g.y + 6); ctx.stroke();
    ctx.fillStyle = '#2ecc71';
    ctx.beginPath(); ctx.moveTo(fx, g.y + 6); ctx.lineTo(fx + 44, g.y + 18); ctx.lineTo(fx, g.y + 32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1e8449'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(level.goalLabel, fx, g.y + g.h + 18);
  }

  // Tower target line
  if (level.targetLine) {
    ctx.strokeStyle = '#2980b9'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(0, level.targetLine); ctx.lineTo(W, level.targetLine); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#2980b9'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('▲ BUILD ABOVE THIS LINE — then survive the wrecking ball', 24, level.targetLine - 10);
  }

  // Terrain
  for (const s of world.segments) {
    ctx.strokeStyle = '#6b4f2a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
  }
  // Grass tops on horizontal terrain
  for (const s of world.segments) {
    if (s.y1 === s.y2 && s.y1 >= 550) {
      ctx.strokeStyle = '#58a34a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1 - 4); ctx.lineTo(s.x2, s.y2 - 4); ctx.stroke();
    }
  }

  // Constraints (beams / ropes / box edges)
  for (const c of world.constraints) {
    if (c.broken) continue;
    const strain = Math.min(1, c.strain / (c.breakStrain || 0.3));
    if (c.kind === 'rope') {
      ctx.strokeStyle = '#7a5c2e'; ctx.lineWidth = 2.5;
    } else if (c.kind === 'wheel') {
      ctx.strokeStyle = strain > 0.7 ? '#e74c3c' : '#5d6d7e'; ctx.lineWidth = 3;
    } else if (c.kind === 'box') {
      ctx.strokeStyle = strain > 0.7 ? '#e74c3c' : '#b9770e'; ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = strain > 0.7 ? '#e74c3c' : '#a67c52'; ctx.lineWidth = 7;
    }
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(c.a.x, c.a.y); ctx.lineTo(c.b.x, c.b.y); ctx.stroke();
    if (c.kind === 'beam') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c.a.x, c.a.y - 2); ctx.lineTo(c.b.x, c.b.y - 2); ctx.stroke();
    }
  }

  // Particles / bodies
  for (const body of world.bodies) {
    if (body.kind === 'cargo') {
      const p = body.particles[0];
      ctx.fillStyle = '#f39c12';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7e5109'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('CARGO', p.x, p.y + 4);
    } else if (body.kind === 'bomb') {
      const p = body.particles[0];
      const blink = body.fuse < 0.4 ? (Math.floor(state.now * 12) % 2 === 0 ? '#e74c3c' : '#2c3e50') : '#2c3e50';
      ctx.fillStyle = blink;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - p.r); ctx.quadraticCurveTo(p.x + 8, p.y - p.r - 10, p.x + 12, p.y - p.r - 6); ctx.stroke();
      ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('💣'.length ? '!' : '', p.x, p.y + 4);
    } else if (body.kind === 'ball') {
      const p = body.particles[0];
      ctx.fillStyle = '#3498db';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1a5276'; ctx.lineWidth = 2.5; ctx.stroke();
    } else if (body.kind === 'anchor') {
      const p = body.particles[0];
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e74c3c'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PIN', p.x, p.y - 12);
    } else if (body.kind === 'wrecker') {
      const p = body.particles[body.particles.length - 1];
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#95a5a6'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ecf0f1'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('WRECKER', p.x, p.y + 5);
    } else {
      // box / wheel / beam-end particles
      for (const p of body.particles) {
        if (p.kind === 'wheel-hub') {
          ctx.fillStyle = '#34495e';
          ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ecf0f1'; ctx.lineWidth = 2; ctx.stroke();
        } else if (p.kind === 'wheel-rim') {
          ctx.fillStyle = '#2c3e50';
          ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
        } else if (p.kind === 'rope-link') {
          // rope links drawn by their constraint lines already
        } else if (p.kind === 'anchor-dot') {
          ctx.fillStyle = '#e74c3c';
          ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = p.pinned ? '#e74c3c' : '#d68910';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#7e5109'; ctx.lineWidth = 2; ctx.stroke();
          if (p.pinned) {
            ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('×', p.x, p.y + 3);
          }
        }
      }
    }
  }

  // Mouse drag preview (beam / rope being drawn)
  if (state.dragStart) {
    ctx.strokeStyle = 'rgba(41,128,185,0.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.moveTo(state.dragStart.x, state.dragStart.y);
    ctx.lineTo(state.mouse.x, state.mouse.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#2980b9'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
    const len = Math.hypot(state.mouse.x - state.dragStart.x, state.mouse.y - state.dragStart.y);
    ctx.fillText(`${state.tool} ${Math.round(len)}px`, state.mouse.x + 12, state.mouse.y - 10);
  }

  // HUD: stability meter + budget + timer (counts computed live from the world)
  const stab = world.stability();
  const partCount = world.bodies.filter((x) => !['cargo', 'wrecker', 'anchor'].includes(x.kind)).length;
  const budgetText = state.levelId === 0 ? '∞' : `$${BUDGET}`;
  const sx = 20, sy = 20;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(ctx, sx - 8, sy - 8, 250, 64, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`STABILITY ${Math.round(stab * 100)}%`, sx, sy + 12);
  ctx.fillStyle = '#333'; roundRect(ctx, sx, sy + 20, 220, 12, 6); ctx.fill();
  ctx.fillStyle = stab > 0.6 ? '#2ecc71' : stab > 0.35 ? '#f39c12' : '#e74c3c';
  roundRect(ctx, sx, sy + 20, Math.max(4, 220 * stab), 12, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif';
  ctx.fillText(`Parts ${partCount} · Spent $${state.spent} / ${budgetText}`, sx, sy + 52);
  if (state.mode === 'test') {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`TEST ${state.testTime.toFixed(1)}s — ${state.phaseHint}`, sx + 260, sy + 12);
  }

  // Wind indicator
  if (world.wind > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`${world.windDir > 0 ? '→' : '←'} WIND ${world.wind === 320 ? 'GALE' : 'BREEZE'}`, W - 20, 36);
  }

  // Title / pause / result overlays
  if (state.mode === 'title') {
    ctx.fillStyle = 'rgba(20,30,50,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('BRIDGEWRIGHT', W / 2, 260);
    ctx.font = 'bold 28px sans-serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText('— CARGO RUN —', W / 2, 305);
    ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif';
    ctx.fillText('A physics sandbox: build bridges, towers and vehicles from beams,', W / 2, 360);
    ctx.fillText('boxes, wheels and ropes — then test them against gravity, wind,', W / 2, 388);
    ctx.fillText('a wrecking ball and a quake. Deliver the cargo. Keep it standing.', W / 2, 416);
    ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Click a level below, or press ENTER to start building', W / 2, 470);
    ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif';
    ctx.fillText('1–8 tools · drag to draw beams & ropes · Space test · G gravity · W wind · B wrecking ball · R reset · M mute', W / 2, 520);
  } else if (state.mode === 'paused') {
    ctx.fillStyle = 'rgba(20,30,50,0.5)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 48px sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press Space or P to resume', W / 2, H / 2 + 36);
  } else if (state.mode === 'result' && state.result) {
    ctx.fillStyle = 'rgba(20,30,50,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.result.win ? '#2ecc71' : '#e74c3c';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(state.result.title, W / 2, 300);
    ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif';
    ctx.fillText(state.result.reason, W / 2, 350);
    ctx.font = 'bold 24px sans-serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText(`SCORE ${state.result.score}   ·   Stability ${Math.round(world.stability() * 100)}%   ·   Parts ${state.partCount}`, W / 2, 400);
    ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif';
    ctx.fillText('Press R to rebuild · 1/2/3 to switch challenge · 0 for Sandbox', W / 2, 450);
  }
}

export function drawToast(ctx, toast) {
  if (!toast) return;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  const w = ctx.measureText(toast.text).width + 28;
  roundRect(ctx, (W - w) / 2, H - 56, w, 34, 17); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(toast.text, W / 2, H - 34);
}
