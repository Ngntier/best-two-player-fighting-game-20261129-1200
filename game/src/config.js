// Arena, match and move tuning for Ember & Tide. One place for every number the
// engine and the renderer share, so a balance tweak never needs a second edit.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 566;
export const ARENA = { left: 90, right: 1190 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// Move table: reach in pixels from the fighter's centre, damage, frame counts at 60fps
// and knockback. Jab is quick and short, heavy is slow and long, kick reaches furthest,
// the special spends meter for a fire/water burst with the longest reach of all.
export const MOVES = {
  jab:     { startup: 4,  active: 3,  recover: 8,  reach: 78,  damage: 5,  knock: 90,  hitstop: 4,  meter: 8 },
  heavy:   { startup: 11, active: 4,  recover: 16, reach: 104, damage: 10, knock: 260, hitstop: 7,  meter: 12 },
  kick:    { startup: 8,  active: 4,  recover: 13, reach: 128, damage: 8,  knock: 200, hitstop: 6,  meter: 10 },
  sweep:   { startup: 13, active: 5,  recover: 20, reach: 118, damage: 9,  knock: 300, hitstop: 7,  meter: 12 },
  special: { startup: 14, active: 6,  recover: 22, reach: 210, damage: 14, knock: 420, hitstop: 10, meter: 0 },
};

export const WALK_SPEED = 250;
export const DASH_SPEED = 620;
export const JUMP_SPEED = 780;
export const GRAVITY = 2300;
export const FIGHTER_HALF_WIDTH = 34;
