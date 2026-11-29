// The fight itself: match flow, fighter physics, hit detection, meter, rounds and
// particles. Pure state — no drawing here — so the staged screenshot scenes can
// step it forward with scripted inputs and get a deterministic frame.
import {
  ARENA, DASH_SPEED, FIGHTER_HALF_WIDTH, GRAVITY, GROUND_Y, JUMP_SPEED,
  MAX_HP, MAX_METER, MOVES, ROUND_TIME, ROUNDS_TO_WIN, SPECIAL_COST, STEP,
  WALK_SPEED,
} from './config.js';
import { fighterDef } from './fighters.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export const PHASE = {
  INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd',
};

function newFighter(id, x, facing) {
  return {
    def: fighterDef(id), x, y: GROUND_Y, vx: 0, vy: 0, facing,
    state: 'idle', stateTime: 0, hp: MAX_HP, meter: 0, rounds: 0,
    blocking: false, crouching: false, onGround: true,
    move: null, moveTime: 0, moveHit: false, hasControl: true,
    combo: 0, comboTimer: 0, dashTime: 0, dashDir: 0,
    flash: 0, ko: false,
  };
}

export class Match {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.p1 = newFighter('ember', 420, 1);
    this.p2 = newFighter('tide', 860, -1);
    this.particles = [];
    this.texts = [];
    this.shake = 0;
    this.hitstop = 0;
    this.winner = null;
    this.matchWinner = null;
    this.banner = 'ROUND 1';
    this.announce = '';
    this.time = 0;
    this.sparks = [];
    for (let i = 0; i < 40; i += 1) {
      this.sparks.push({ x: this.rng() * 1280, y: 300 + this.rng() * 260, s: 0.5 + this.rng() * 1.5, v: 0.2 + this.rng() * 0.6 });
    }
  }

  resetRound() {
    this.p1 = newFighter(this.p1.def.id, 420, 1);
    this.p2 = newFighter(this.p2.def.id, 860, -1);
    this.p1.rounds = this.roundsP1;
    this.p2.rounds = this.roundsP2;
    this.timer = ROUND_TIME;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.winner = null;
    this.banner = `ROUND ${this.round}`;
    this.announce = '';
    this.particles.length = 0;
    this.texts.length = 0;
    this.hitstop = 0;
    this.shake = 0;
  }

  startMatch(p1Id, p2Id) {
    this.round = 1;
    this.roundsP1 = 0;
    this.roundsP2 = 0;
    this.matchWinner = null;
    this.p1 = newFighter(p1Id, 420, 1);
    this.p2 = newFighter(p2Id, 860, -1);
    this.resetRound();
  }

  startRound() {
    this.phase = PHASE.FIGHT;
    this.phaseTime = 0;
    this.banner = 'FIGHT!';
    sfx.bell();
  }

  endRound(winner) {
    this.winner = winner;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    loser.state = 'ko';
    loser.ko = true;
    loser.stateTime = 0;
    winner.state = 'win';
    winner.stateTime = 0;
    winner.rounds += 1;
    this.roundsP1 = this.p1.rounds;
    this.roundsP2 = this.p2.rounds;
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    this.banner = 'K.O.!';
    this.announce = `${winner.def.name} TAKES ROUND ${this.round}`;
    this.shake = 14;
    sfx.ko();
    if (winner.rounds >= ROUNDS_TO_WIN) {
      this.matchWinner = winner;
      this.phase = PHASE.MATCH_END;
      this.banner = `${winner.def.name} WINS!`;
      this.announce = 'CHAMPION OF THE TWIN FLAMES';
    }
  }

  // One fixed step. `in1`/`in2` are {left,right,jump,down,jab,kick,special,dash} inputs.
  step(in1, in2) {
    this.time += STEP;
    if (this.hitstop > 0) { this.hitstop -= 1; this.updateFx(); return; }
    this.phaseTime += STEP;
    if (this.phase === PHASE.INTRO && this.phaseTime > 1.6) this.startRound();
    if (this.phase === PHASE.FIGHT) {
      this.timer -= STEP;
      if (this.timer <= 0) {
        this.timer = 0;
        const w = this.p1.hp === this.p2.hp ? (this.p1.x < this.p2.x ? this.p1 : this.p2)
          : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
        this.endRound(w);
      }
    }
    if ((this.phase === PHASE.ROUND_END || this.phase === PHASE.MATCH_END) && this.phaseTime > 3.2) {
      if (this.phase === PHASE.MATCH_END) { /* stays until rematch */ }
      else { this.round += 1; this.resetRound(); }
    }
    if (this.phase === PHASE.FIGHT) {
      this.controlFighter(this.p1, this.p2, in1);
      this.controlFighter(this.p2, this.p1, in2);
      this.resolveHits(this.p1, this.p2);
      this.resolveHits(this.p2, this.p1);
    }
    this.updateFighter(this.p1);
    this.updateFighter(this.p2);
    this.separate();
    this.updateFx();
  }

  controlFighter(f, foe, input) {
    if (!input) input = {};
    f.stateTime += STEP;
    if (f.state === 'hit' || f.state === 'ko' || f.state === 'win') return;
    if (f.move) {
      const m = MOVES[f.move];
      f.moveTime += STEP;
      const total = (m.startup + m.active + m.recover) / 60;
      if (f.moveTime >= total) { f.move = null; f.state = f.crouching ? 'crouch' : 'idle'; f.stateTime = 0; }
      return;
    }
    f.blocking = false;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const toward = Math.sign(foe.x - f.x) || 1;
    f.facing = toward;
    // Holding away from the foe is the guard; holding down is a crouch.
    if (dir === -toward && f.onGround) {
      f.blocking = true;
      f.state = 'block';
      f.vx = 0;
      if (input.jab) this.startMove(f, 'jab');
      return;
    }
    if (input.down && f.onGround) {
      f.crouching = true;
      f.state = 'crouch';
      if (input.kick) this.startMove(f, 'sweep');
      else if (input.jab) this.startMove(f, 'heavy');
      return;
    }
    f.crouching = false;
    if (input.jump && f.onGround) {
      f.vy = -JUMP_SPEED;
      f.onGround = false;
      f.state = 'jump';
      sfx.jump();
      return;
    }
    if (input.dash && f.onGround && f.dashTime <= 0) {
      f.dashTime = 0.16;
      f.dashDir = input.dash;
      f.vx = input.dash * DASH_SPEED;
      sfx.dash();
      this.burst(f.x, f.y - 20, f.def.accent, 6, 120);
    }
    if (f.dashTime > 0) {
      f.dashTime -= STEP;
      f.state = 'walk';
    } else if (dir !== 0) {
      f.vx = dir * WALK_SPEED;
      f.state = 'walk';
    } else {
      f.vx = 0;
      f.state = 'idle';
    }
    if (input.jab) this.startMove(f, 'jab');
    else if (input.kick) this.startMove(f, 'kick');
    else if (input.special && f.meter >= SPECIAL_COST) this.startMove(f, 'special');
  }

  startMove(f, name) {
    const m = MOVES[name];
    if (name === 'special') f.meter -= SPECIAL_COST;
    f.move = name;
    f.moveTime = 0;
    f.moveHit = false;
    f.state = name;
    f.stateTime = 0;
    f.vx = 0;
    if (name === 'special') sfx.special();
    else if (name === 'heavy' || name === 'sweep') sfx.heavy();
  }

  resolveHits(att, def) {
    if (!att.move || att.moveHit) return;
    const m = MOVES[att.move];
    const t = att.moveTime * 60;
    if (t < m.startup || t > m.startup + m.active) return;
    const reach = m.reach;
    const gap = Math.abs(def.x - att.x);
    const inRange = gap < reach + FIGHTER_HALF_WIDTH && Math.abs(def.y - att.y) < 190;
    if (!inRange) return;
    att.moveHit = true;
    const facingRight = def.x > att.x;
    const blocked = def.blocking || (def.state === 'block');
    const chip = blocked ? 1 : 0;
    const dmg = blocked ? chip : m.damage;
    def.hp = Math.max(0, def.hp - dmg);
    def.meter = Math.min(MAX_METER, def.meter + (blocked ? 6 : 4));
    att.meter = Math.min(MAX_METER, att.meter + m.meter);
    const dir = facingRight ? 1 : -1;
    def.vx = dir * (blocked ? m.knock * 0.3 : m.knock);
    if (!blocked) {
      def.state = 'hit';
      def.stateTime = 0;
      def.move = null;
      att.combo += 1;
      att.comboTimer = 2;
    }
    this.hitstop = m.hitstop;
    this.shake = Math.max(this.shake, blocked ? 3 : 7);
    const hx = att.x + dir * (reach * 0.55);
    const hy = att.y - 110;
    this.burst(hx, hy, blocked ? '#9fd8ff' : att.def.accent, blocked ? 8 : 16, blocked ? 180 : 320);
    this.texts.push({ x: hx, y: hy - 30, text: blocked ? 'BLOCK' : `${dmg}`, life: 0.7, color: blocked ? '#bfe9ff' : '#ffd23f' });
    if (blocked) sfx.block();
    else if (att.move === 'kick' || att.move === 'sweep') sfx.kick();
    else if (att.move === 'special') { /* whoosh already played */ }
    else if (att.move === 'heavy') sfx.heavy();
    else sfx.jab();
    if (def.hp <= 0) this.endRound(att);
  }

  updateFighter(f) {
    if (f.comboTimer > 0) { f.comboTimer -= STEP; if (f.comboTimer <= 0) f.combo = 0; }
    if (f.flash > 0) f.flash -= STEP;
    if (!f.onGround) {
      f.vy += GRAVITY * STEP;
      f.y += f.vy * STEP;
      if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; } }
    }
    f.x += f.vx * STEP;
    if (f.onGround && !f.move) {
      if (f.state === 'hit') f.vx *= 0.85;
      else if (f.state !== 'walk') f.vx *= 0.6;
    }
    f.x = Math.max(ARENA.left + FIGHTER_HALF_WIDTH, Math.min(ARENA.right - FIGHTER_HALF_WIDTH, f.x));
    if (f.state === 'hit' && f.stateTime > 0.35) { f.state = 'idle'; f.stateTime = 0; }
  }

  separate() {
    const min = FIGHTER_HALF_WIDTH * 2;
    const gap = this.p2.x - this.p1.x;
    if (Math.abs(gap) < min) {
      const push = (min - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.p1.x = Math.max(ARENA.left + FIGHTER_HALF_WIDTH, this.p1.x - push * dir);
      this.p2.x = Math.min(ARENA.right - FIGHTER_HALF_WIDTH, this.p2.x + push * dir);
    }
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.4 + this.rng() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80,
        life: 0.35 + this.rng() * 0.35, max: 0.7, size: 2 + this.rng() * 4, color,
      });
    }
  }

  updateFx() {
    for (const p of this.particles) {
      p.x += p.vx * STEP; p.y += p.vy * STEP; p.vy += 500 * STEP; p.life -= STEP;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) { t.y -= 40 * STEP; t.life -= STEP; }
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 30 * STEP);
    for (const s of this.sparks) {
      s.y -= s.v * 60 * STEP;
      if (s.y < 280) { s.y = 560; s.x = this.rng() * 1280; }
    }
  }
}
