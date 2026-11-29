// main.js — one job: bootstrap, game loop, input and the build/test flow.
// Modes: title → build (physics frozen, place parts) → test (physics live,
// wrecking ball / quake / launch fire) → result (win/lose + score).
import { W, H, TOOLS, GRAVITY_MODES, WIND_MODES, LEVELS, COSTS, BUDGET } from './config.js';
import { World } from './engine.js';
import { spawnBeam, spawnBox, spawnBall, spawnWheel, spawnRope, spawnAnchor, spawnBomb, togglePin } from './parts.js';
import { setupLevel, judge, presetBridge, presetTower, presetVehicle, launchWrecker } from './levels.js';
import { drawWorld, drawToast } from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const toastEl = document.getElementById('toast');

const world = new World();
world.onBreak = () => { sfx.snap(); };

const state = {
  mode: 'title',
  world,
  levelId: 1,
  level: LEVELS[1],
  cargo: null,
  tool: 'beam',
  gravityIdx: 0,
  windIdx: 0,
  spent: 0,
  partCount: 0,
  testTime: 0,
  phaseHint: 'build your structure, then press TEST',
  result: null,
  toast: null,
  toastUntil: 0,
  dragStart: null,
  grabbed: null,
  mouse: { x: 0, y: 0 },
  now: 0,
  pausedFrom: null,
  demoUsed: false,
};
window.__game = { state, world, LEVELS };

function toast(text, ms = 2200) {
  state.toast = { text };
  state.toastUntil = performance.now() + ms;
  if (toastEl) toastEl.textContent = text;
}

function budget() { return state.levelId === 0 ? Infinity : BUDGET; }

function refreshStatus() {
  const b = budget();
  const parts = world.bodies.filter((x) => !['cargo', 'wrecker', 'anchor'].includes(x.kind)).length;
  state.partCount = parts;
  statusEl.textContent =
    `${state.level.name} — ${state.level.blurb}  ·  Mode: ${state.mode.toUpperCase()}  ·  ` +
    `Tool: ${state.tool}  ·  Gravity: ${GRAVITY_MODES[state.gravityIdx].label}  ·  ` +
    `Wind: ${WIND_MODES[state.windIdx].label}  ·  Spent $${state.spent} / ${b === Infinity ? '∞' : '$' + b}`;
  document.querySelectorAll('#toolbar button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  });
  document.querySelectorAll('#levels button').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.level) === state.levelId);
  });
  document.getElementById('btn-test').textContent = state.mode === 'test' ? '■ STOP TEST' : '▶ TEST (Space)';
  document.getElementById('btn-mute').textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
}

function setLevel(id) {
  state.levelId = id;
  const { level, cargo } = setupLevel(world, id);
  state.level = level;
  state.cargo = cargo;
  state.mode = 'build';
  state.spent = 0;
  state.testTime = 0;
  state.result = null;
  state.phaseHint = level.id === 0 ? 'free play — press TEST to let gravity have it' : 'build, then press TEST';
  toast(`${level.name} — ${level.blurb}`);
  refreshStatus();
}

function setTool(id) {
  state.tool = id;
  state.dragStart = null;
  refreshStatus();
}

function charge(kind) {
  const cost = COSTS[kind] ?? 10;
  if (state.spent + cost > budget()) { toast(`Budget! That ${kind} costs $${cost} — delete something first.`); return false; }
  state.spent += cost;
  return true;
}

function spawnAt(tool, x, y, x2, y2, free = false) {
  let body = null;
  if (tool === 'beam') body = spawnBeam(world, x, y, x2, y2);
  else if (tool === 'box') body = spawnBox(world, x, y);
  else if (tool === 'ball') body = spawnBall(world, x, y);
  else if (tool === 'wheel') body = spawnWheel(world, x, y);
  else if (tool === 'rope') body = spawnRope(world, x, y, x2, y2);
  else if (tool === 'anchor') body = spawnAnchor(world, x, y);
  else if (tool === 'bomb') body = spawnBomb(world, x, y);
  if (!body) return null;
  if (!free) {
    if (!charge(tool)) { world.removeBody(body.id); return null; }
    body.cost = COSTS[tool] ?? 10;
  } else body.cost = 0;
  sfx.place();
  refreshStatus();
  return body;
}

function deleteAt(x, y) {
  const hit = world.bodyAt(x, y, 34);
  if (!hit || !hit.body) return false;
  if (hit.body.kind === 'cargo') { toast('The cargo ball cannot be deleted.'); return false; }
  state.spent = Math.max(0, state.spent - (hit.body.cost || 0));
  world.removeBody(hit.body.id);
  sfx.click();
  refreshStatus();
  return true;
}

function startTest() {
  if (state.mode === 'test') { stopTest('Test stopped.'); return; }
  if (state.mode === 'title') { setLevel(state.levelId); }
  if (state.mode === 'result') { resetLevel(); }
  state.mode = 'test';
  state.testTime = 0;
  state.result = null;
  state.frozen = false;
  world.time = 0;
  // Fire the challenge trigger.
  if (state.levelId === 1 && state.cargo) {
    const p = state.cargo.particles[0];
    p.px = p.x - (state.level.cargoPush.vx / 60);
    p.py = p.y - (state.level.cargoPush.vy / 60);
    state.phaseHint = 'cargo rolling — will your bridge hold?';
  }
  if (state.levelId === 2) {
    world.quake = 2.5;
    launchWrecker(world);
    state.phaseHint = 'quake + wrecking ball incoming!';
    sfx.launch();
  }
  if (state.levelId === 3) {
    for (const b of world.bodies) {
      if (b.kind === 'cargo' || b.kind === 'wrecker' || b.kind === 'anchor') continue;
      for (const p of b.particles) { p.px = p.x - 3.5; }
    }
    state.phaseHint = 'vehicle launched — reach the flag!';
    sfx.launch();
  }
  if (state.levelId === 0) state.phaseHint = 'gravity is live — watch it fall apart';
  toast('TEST running — Space to stop, R to rebuild');
  refreshStatus();
}

function stopTest(msg) {
  state.mode = 'build';
  state.phaseHint = 'build your structure, then press TEST';
  if (msg) toast(msg);
  refreshStatus();
}

function finishTest(win, reason) {
  const stab = world.stability();
  const score = win
    ? 1000 + Math.round(stab * 400) + Math.max(0, 200 - state.spent)
    : Math.round(stab * 300);
  state.result = { win, title: win ? state.level.winText : state.level.loseText, reason, score };
  state.mode = 'result';
  if (win) sfx.win(); else sfx.lose();
  refreshStatus();
}

function resetLevel() {
  setLevel(state.levelId);
}

function demoBuild() {
  resetLevel();
  if (state.levelId === 1) presetBridge(world);
  else if (state.levelId === 2) presetTower(world);
  else if (state.levelId === 3) presetVehicle(world);
  else { presetBridge(world); }
  state.demoUsed = true;
  toast('Demo structure built — press TEST to try it');
  refreshStatus();
}

function cycleGravity() {
  state.gravityIdx = (state.gravityIdx + 1) % GRAVITY_MODES.length;
  world.gravity = 900 * GRAVITY_MODES[state.gravityIdx].mult;
  toast(`Gravity: ${GRAVITY_MODES[state.gravityIdx].label}`);
  refreshStatus();
}

function cycleWind() {
  state.windIdx = (state.windIdx + 1) % WIND_MODES.length;
  world.wind = WIND_MODES[state.windIdx].force;
  state.windDir = 1;
  toast(`Wind: ${WIND_MODES[state.windIdx].label}`);
  refreshStatus();
}

function dropWrecker() {
  launchWrecker(world);
  toast('Wrecking ball dropped!');
  sfx.launch();
}

// ---- input: mouse ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}

canvas.addEventListener('mousedown', (e) => {
  const { x, y } = canvasPos(e);
  state.mouse = { x, y };
  if (state.mode === 'title') { setLevel(state.levelId); return; }
  if (state.mode === 'result') return;
  if (state.tool === 'beam' || state.tool === 'rope') {
    state.dragStart = { x, y };
    return;
  }
  if (state.tool === 'drag') {
    const p = world.particleAt(x, y, 32);
    if (p) state.grabbed = p;
    return;
  }
  if (state.tool === 'anchor') {
    const near = world.particleAt(x, y, 30);
    if (near && near.kind !== 'anchor-dot') {
      const pinned = togglePin(world, x, y);
      toast(pinned ? 'Pinned in place' : 'Unpinned');
      sfx.pin();
    } else {
      spawnAt('anchor', x, y);
    }
    return;
  }
  if (state.tool === 'delete') { deleteAt(x, y); return; }
  spawnAt(state.tool, x, y);
});

canvas.addEventListener('mousemove', (e) => {
  const { x, y } = canvasPos(e);
  state.mouse = { x, y };
  if (state.grabbed) {
    const p = state.grabbed;
    if (state.mode === 'build' || state.mode === 'paused') {
      p.x = x; p.y = y; p.px = x; p.py = y;
    } else {
      // test mode: drag with a spring — pull previous position toward the mouse
      p.px += (x - p.x) * 0.35;
      p.py += (y - p.y) * 0.35;
    }
  }
});

window.addEventListener('mouseup', (e) => {
  if (state.grabbed) { state.grabbed = null; return; }
  if (state.dragStart) {
    const { x, y } = canvasPos(e);
    const len = Math.hypot(x - state.dragStart.x, y - state.dragStart.y);
    if (len >= 18) spawnAt(state.tool, state.dragStart.x, state.dragStart.y, x, y);
    else toast('Drag further to draw a beam or rope');
    state.dragStart = null;
  }
});

// ---- input: keyboard ----
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  const toolByKey = TOOLS.find((t) => t.key.toLowerCase() === k);
  if (toolByKey) { setTool(toolByKey.id); return; }
  if (k === ' ') { e.preventDefault(); if (state.mode === 'test') pauseToggle(); else startTest(); }
  else if (k === 'p') pauseToggle();
  else if (k === 'g') cycleGravity();
  else if (k === 'w') cycleWind();
  else if (k === 'b') dropWrecker();
  else if (k === 'r') resetLevel();
  else if (k === 'm') { toggleMute(); refreshStatus(); }
  else if (k === 'enter') { if (state.mode === 'title') setLevel(state.levelId); else if (state.mode === 'result') resetLevel(); }
  else if (k === 'l') setLevel((state.levelId + 1) % LEVELS.length);
  else if (k === 'd') demoBuild();
  else if (k === 'escape') { if (state.mode !== 'title') state.mode = 'title'; refreshStatus(); }
});

function pauseToggle() {
  if (state.mode === 'test') { state.pausedFrom = 'test'; state.mode = 'paused'; }
  else if (state.mode === 'paused') { state.mode = state.pausedFrom || 'test'; }
  refreshStatus();
}

// ---- toolbar / controls (built from config so the DOM matches the game) ----
function buildToolbar() {
  const bar = document.getElementById('toolbar');
  for (const t of TOOLS) {
    const b = document.createElement('button');
    b.dataset.tool = t.id;
    b.title = `${t.hint} (key ${t.key})`;
    b.textContent = `${t.label} [${t.key}]`;
    b.addEventListener('click', () => { setTool(t.id); sfx.click(); });
    bar.appendChild(b);
  }
  const lv = document.getElementById('levels');
  for (const l of LEVELS) {
    const b = document.createElement('button');
    b.dataset.level = String(l.id);
    b.textContent = l.short;
    b.title = l.blurb;
    b.addEventListener('click', () => { setLevel(l.id); sfx.click(); });
    lv.appendChild(b);
  }
  const bind = (id, fn) => document.getElementById(id).addEventListener('click', fn);
  bind('btn-test', () => startTest());
  bind('btn-reset', () => { resetLevel(); sfx.click(); });
  bind('btn-demo', () => demoBuild());
  bind('btn-gravity', () => cycleGravity());
  bind('btn-wind', () => cycleWind());
  bind('btn-wrecker', () => dropWrecker());
  bind('btn-mute', () => { toggleMute(); refreshStatus(); });
}

// ---- main loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.now = now / 1000;
  if (state.mode === 'test' && !state.frozen) {
    state.testTime += dt;
    // bombs tick
    for (const b of [...world.bodies]) {
      if (b.kind === 'bomb') {
        b.fuse -= dt;
        if (b.fuse <= 0) {
          const p = b.particles[0];
          world.explode(p.x, p.y, 180, 2800);
          world.removeBody(b.id);
          sfx.boom();
          toast('BOOM!');
        }
      }
    }
    const sub = dt / 2;
    world.step(sub);
    world.step(sub);
    const verdict = judge({ level: state.level, world, cargo: state.cargo, testTime: state.testTime });
    if (verdict.over) finishTest(verdict.win, verdict.reason);
  }
  drawWorld(ctx, state);
  if (state.toast && now < state.toastUntil) drawToast(ctx, state.toast);
  else state.toast = null;
  requestAnimationFrame(frame);
}

// ---- boot ----
buildToolbar();
setupLevel(world, 1);
state.level = LEVELS[1];
state.cargo = world.bodies.find((b) => b.kind === 'cargo') || null;
state.mode = 'title';
refreshStatus();
applyShot(state, world, { startTest, setLevel, resetLevel, spawnAt, finishTest, refresh: refreshStatus });
requestAnimationFrame(frame);

// Test API (used by the headless play-test; also handy in the console).
window.__game.startTest = startTest;
window.__game.stopTest = stopTest;
window.__game.resetLevel = resetLevel;
window.__game.setLevel = setLevel;
window.__game.setTool = setTool;
window.__game.spawnAt = spawnAt;
window.__game.demoBuild = demoBuild;
window.__game.cycleGravity = cycleGravity;
window.__game.cycleWind = cycleWind;
window.__game.dropWrecker = dropWrecker;
window.__game.step = (n = 1) => { for (let i = 0; i < n; i++) world.step(1 / 60); };
window.__game.finishTest = finishTest;
