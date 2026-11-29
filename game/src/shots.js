// The staged screenshot scenes behind ?shot=start|select|play|special|end. Each one
// plays the real rules forward from a fresh match for a fixed number of steps,
// steered by a simple scripted pilot, so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { PHASE } from './engine.js';

const STEP = 1 / 60;

// A pilot that walks toward its foe and attacks on a fixed rhythm. `style` picks
// how aggressive it is; a passive pilot just stands and blocks now and then.
function pilot(match, me, foe, frame, style) {
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x;
  const input = { left: false, right: false, jump: false, down: false, jab: false, kick: false, special: false, dash: 0 };
  if (match.phase !== PHASE.FIGHT) return input;
  if (style === 'passive') {
    if (frame % 90 < 40) input.left = !toward ? false : false;
    if (frame % 120 < 30) { if (toward) input.left = true; else input.right = true; }
    return input;
  }
  if (gap > 110) {
    input.right = toward;
    input.left = !toward;
    if (frame % 240 === 0) input.dash = toward ? 1 : -1;
    return input;
  }
  const beat = frame % 48;
  if (beat === 0) input.jab = true;
  else if (beat === 16) input.kick = true;
  else if (beat === 32 && me.meter >= 50) input.special = true;
  else if (beat === 40) input.jump = true;
  return input;
}

function stepMatch(match, frames, style1, style2) {
  for (let i = 0; i < frames; i += 1) {
    match.step(
      pilot(match, match.p1, match.p2, i, style1),
      pilot(match, match.p2, match.p1, i + 24, style2),
    );
    if (match.phase === PHASE.MATCH_END) break;
  }
}

/**
 * Stage the named scene on `match` and return the screen to draw and the frozen
 * animation time to render with. Live play never calls this.
 */
export function stageShot(name, match) {
  match.startMatch('ember', 'tide');
  if (name === 'select') return { screen: 'select', time: 2.0 };
  if (name === 'start') return { screen: 'title', time: 2.0 };
  if (name === 'play') {
    stepMatch(match, 60 * 9, 'aggressive', 'aggressive');
    return { screen: 'fight', time: 9.0 };
  }
  if (name === 'special') {
    // Give Ember a full meter, then let the pilots fight until a special fires.
    stepMatch(match, 60 * 6, 'aggressive', 'passive');
    match.p1.meter = 100;
    for (let i = 0; i < 60 * 4; i += 1) {
      const in1 = pilot(match, match.p1, match.p2, i, 'aggressive');
      if (match.p1.meter >= 50 && Math.abs(match.p2.x - match.p1.x) < 200) in1.special = true;
      match.step(in1, pilot(match, match.p2, match.p1, i + 24, 'passive'));
      if (match.p1.state === 'special' && match.p1.moveTime * 60 > 16) break;
      if (match.phase !== PHASE.FIGHT) break;
    }
    return { screen: 'fight', time: 10.0 };
  }
  // end: Ember keeps attacking a passive Tide until the round is decided.
  for (let i = 0; i < 60 * 60; i += 1) {
    match.step(
      pilot(match, match.p1, match.p2, i, 'aggressive'),
      pilot(match, match.p2, match.p1, i + 24, 'passive'),
    );
    if (match.phase === PHASE.ROUND_END || match.phase === PHASE.MATCH_END) break;
  }
  // Let the KO banner settle for a moment.
  for (let i = 0; i < 90; i += 1) match.step({}, {});
  return { screen: 'fight', time: 12.0 };
}
