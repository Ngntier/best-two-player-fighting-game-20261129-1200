// Entry point: canvas setup, the screen state machine (title, character select,
// fight, help), live input wiring, and the deterministic ?shot= staging used for
// screenshots. The fight itself lives in engine.js; the drawing in render.js.
import { STEP, VIEW } from './config.js';
import { Match, PHASE } from './engine.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { drawGame, drawHelp, drawSelect, drawTitle } from './render.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const input = new Input();
const match = new Match(seed);
let screen = 'title';
let showHelp = false;
let frozenTime = 0;
let animTime = 0;
let last = performance.now();
let acc = 0;
const sel = { p1: 'ember', p2: 'tide' };

// Canvas letterboxing: the game draws at 1280x720 and scales to fit the window.
let viewScale = 1;
let viewX = 0;
let viewY = 0;
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  viewScale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  viewX = (canvas.width - VIEW.width * viewScale) / 2;
  viewY = (canvas.height - VIEW.height * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(clientX, clientY) {
  return { x: (clientX - viewX) / viewScale, y: (clientY - viewY) / viewScale };
}

function inRect(p, x, y, w, h) {
  return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
}

function cyclePick(current, dir) {
  return current === 'ember' ? (dir > 0 ? 'tide' : 'tide') : 'ember';
}

function startFight() {
  match.startMatch(sel.p1, sel.p2);
  screen = 'fight';
  sfx.round();
  status.textContent = `${match.p1.def.name} versus ${match.p2.def.name}. Round 1.`;
}

function backToTitle() {
  screen = 'title';
  match.startMatch('ember', 'tide');
}

function readFighterInput(keys) {
  const now = animTime;
  return {
    left: input.anyHeld(keys.left),
    right: input.anyHeld(keys.right),
    jump: input.anyPressed(keys.jump),
    down: input.anyHeld(keys.down),
    jab: input.anyPressed(keys.jab),
    kick: input.anyPressed(keys.kick),
    special: input.anyPressed(keys.special),
    dash: input.dashDirection(keys.left.concat(keys.right), now),
  };
}

function handleMenus() {
  const click = input.takeClick();
  if (input.anyPressed(['Enter', 'NumpadEnter', 'Space'])) {
    unlockAudio();
    if (screen === 'title') { screen = 'select'; sfx.select(); return; }
    if (screen === 'select') { startFight(); return; }
    if (screen === 'fight' && match.phase === PHASE.MATCH_END) { startFight(); return; }
  }
  if (input.anyPressed(['KeyH'])) { showHelp = !showHelp; return; }
  if (input.anyPressed(['KeyM'])) { toggleMute(); return; }
  if (showHelp) {
    if (click) showHelp = false;
    return;
  }
  if (screen === 'title') {
    if (click) {
      unlockAudio();
      const p = toGameCoords(click.x, click.y);
      if (inRect(p, 490, 320, 300, 60)) { screen = 'select'; sfx.select(); }
    }
    return;
  }
  if (screen === 'select') {
    if (input.anyPressed(['KeyA'])) { sel.p1 = cyclePick(sel.p1, -1); sfx.select(); }
    if (input.anyPressed(['KeyD'])) { sel.p1 = cyclePick(sel.p1, 1); sfx.select(); }
    if (input.anyPressed(['ArrowLeft'])) { sel.p2 = cyclePick(sel.p2, -1); sfx.select(); }
    if (input.anyPressed(['ArrowRight'])) { sel.p2 = cyclePick(sel.p2, 1); sfx.select(); }
    if (click) {
      unlockAudio();
      const p = toGameCoords(click.x, click.y);
      if (inRect(p, 490, 622, 300, 56)) { startFight(); return; }
      if (inRect(p, 180, 140, 400, 430)) { sel.p1 = cyclePick(sel.p1, 1); sfx.select(); }
      if (inRect(p, 700, 140, 400, 430)) { sel.p2 = cyclePick(sel.p2, 1); sfx.select(); }
    }
    return;
  }
  if (screen === 'fight') {
    if (input.anyPressed(['KeyR']) && match.phase === PHASE.MATCH_END) { startFight(); return; }
    if (input.anyPressed(['KeyT'])) { backToTitle(); return; }
    if (click && match.phase === PHASE.MATCH_END) {
      const p = toGameCoords(click.x, click.y);
      if (inRect(p, 540, 470, 200, 52)) startFight();
    }
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  animTime += dt;
  acc += dt;
  handleMenus();
  if (screen === 'fight' && !showHelp) {
    while (acc >= STEP) {
      acc -= STEP;
      match.step(readFighterInput(P1_KEYS), readFighterInput(P2_KEYS));
    }
  } else {
    acc = 0;
  }
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0e1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewX, viewY);
  const t = shotName ? frozenTime : animTime;
  if (screen === 'title') drawTitle(ctx, match, t, sel);
  else if (screen === 'select') drawSelect(ctx, match, t, sel);
  else drawGame(ctx, match, t);
  if (showHelp) drawHelp(ctx);
}

// ---------------------------------------------------------------- shot mode
if (shotName) {
  const staged = stageShot(shotName, match);
  screen = staged.screen === 'fight' ? 'fight' : staged.screen;
  frozenTime = staged.time;
  if (screen === 'fight' && match.phase === PHASE.INTRO) {
    // The play/special scenes step straight into the fight; skip the intro banner
    // wait by fast-forwarding the intro so the frame shows live combat.
    match.phase = PHASE.FIGHT;
    match.phaseTime = 0;
    match.banner = '';
  }
  resize();
  draw();
  window.__shotReady = true;
  document.title = `shot:${shotName}`;
} else {
  match.startMatch('ember', 'tide');
  requestAnimationFrame(frame);
}
