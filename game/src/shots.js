// shots.js — one job: deterministic screenshot scenes (?shot=1..4).
// Each scene builds a preset structure, runs the physics forward a fixed
// number of steps, and leaves the game in a photogenic state. No randomness.
import { presetBridge, presetTower, presetVehicle, launchWrecker } from './levels.js';

function stepN(world, n) {
  for (let i = 0; i < n; i++) world.step(1 / 60);
}

export function applyShot(state, world, api) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return;
  // Hide the title screen for every shot, then freeze the test so the
  // screenshot catches the exact moment (the live loop must not run on).
  const runTest = (levelId, build) => {
    api.setLevel(levelId);
    build(world);
    state.mode = 'test';
    state.testTime = 0;
    state.result = null;
    state.frozen = false;
  };
  const freeze = () => {
    state.frozen = true;
    state.toast = null; // no toast pill over the screenshot
    state.phaseHint = 'demo run';
    if (api.refresh) api.refresh();
  };
  if (shot === '1') {
    // Bridge: cargo ball mid-crossing, truss bridge flexing under it.
    runTest(1, presetBridge);
    const p = state.cargo.particles[0];
    p.px = p.x - 2.5; // rolling push
    stepN(world, 150); // 2.5s: ball on the bridge, beams strained
    state.testTime = 2.5;
    freeze();
  } else if (shot === '2') {
    // Tower: quake + wrecking ball mid-swing, tower mid-collapse.
    runTest(2, presetTower);
    world.quake = 2.5;
    launchWrecker(world);
    stepN(world, 170); // 2.8s: wrecker into the tower, debris flying
    state.testTime = 2.8;
    freeze();
  } else if (shot === '3') {
    // Vehicle: cart launched off the ramp, mid-flight toward the flag.
    runTest(3, presetVehicle);
    for (const b of world.bodies) {
      if (['cargo', 'wrecker', 'anchor'].includes(b.kind)) continue;
      for (const p of b.particles) p.px = p.x - 3.5;
    }
    stepN(world, 45); // 0.75s: cart still on the ramp, mid-flight, assembled
    state.testTime = 0.75;
    freeze();
  } else if (shot === '4') {
    // Result: cargo delivered, win screen up, bridge intact behind it.
    runTest(1, presetBridge);
    const p = state.cargo.particles[0];
    p.px = p.x - 2.5;
    stepN(world, 150);
    // Place the cargo squarely in the goal and declare the win.
    const g = state.level.goal;
    p.x = g.x + g.w / 2; p.y = g.y + g.h / 2; p.px = p.x; p.py = p.y;
    state.testTime = 4.2;
    api.finishTest(true, 'Cargo reached the flag!');
    if (api.refresh) api.refresh();
  }
}
