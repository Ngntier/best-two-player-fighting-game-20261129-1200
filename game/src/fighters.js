// The two fighters: original characters, palettes and silhouettes. Pyra Ember is a
// tall flame-warden with spiked ember hair and a long coat; Marin Tide is a shorter
// wave-runner with a crest of foam-blue hair and a sleeveless tide wrap. Nothing
// here borrows a commercial character's name, look or moves.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'PYRA EMBER',
    title: 'Warden of the Last Flame',
    element: 'fire',
    height: 178,
    main: '#e8491d',
    dark: '#8f1d05',
    light: '#ffb347',
    accent: '#ffd23f',
    skin: '#f2c29b',
    cloth: '#5c1a0e',
    aura: 'rgba(255, 122, 26, 0.55)',
    hair: 'flame',
    specialName: 'INFERNO SURGE',
    blurb: 'A forge-keeper who fights with the heat of a dying sun. Slow, heavy, unstoppable.',
  },
  tide: {
    id: 'tide',
    name: 'MARIN TIDE',
    title: 'Runner of the Ninth Wave',
    element: 'water',
    height: 158,
    main: '#1d9fd8',
    dark: '#0a4d6e',
    light: '#7fe3ff',
    accent: '#b8f3ff',
    skin: '#e8b98d',
    cloth: '#083344',
    aura: 'rgba(56, 189, 248, 0.55)',
    hair: 'wave',
    specialName: 'TIDAL BURST',
    blurb: 'A harbour courier who rides the current. Quick, slippery, always moving.',
  },
};

// Poses are drawn procedurally in render.js from these named stances; each stance is
// a set of joint offsets so the two fighters read differently even mid-animation.
export const STANCES = {
  idle: 'idle', walk: 'walk', jump: 'jump', crouch: 'crouch', block: 'block',
  jab: 'jab', heavy: 'heavy', kick: 'kick', sweep: 'sweep', special: 'special',
  hit: 'hit', ko: 'ko', win: 'win',
};

export function fighterDef(id) {
  return FIGHTERS[id] ?? FIGHTERS.ember;
}
