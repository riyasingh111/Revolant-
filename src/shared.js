// Shared by the server and the browser: the city layout, collision and hero data.
// Both sides generate the same city from the same seed.

export const PITCH = 60;      // distance between road centre lines
export const ROAD = 8;        // half width of a road
export const WALK = 3;        // sidewalk width
export const HALF = 240;      // the city spans -HALF..HALF
export const EDGE = HALF + 7; // players cannot walk past this

export const CREWS = [
  { name: 'Amber', color: '#ffb02e' },
  { name: 'Teal', color: '#2fe0c8' },
  { name: 'Coral', color: '#ff5d5d' },
  { name: 'Lime', color: '#b6f04a' },
];

export const LIFE = 2; // every hero's health is hp times this, in the rules and on screen
export const HEROES = {
  tidewire: {
    name: 'Tidewire', real: 'Ines Marrow', role: 'Controller', hp: 110, speed: 1.0, color: '#27c4d9', suit: '#123b4a', trim: '#d8f3f0',
    bio: 'A harbour diver whose blood turned to living current.',
    q: { n: 'Undertow', cd: 6, d: 'Drag enemies into one spot' },
    e: { n: 'Slipstream', cd: 4, d: 'Dash on a ribbon of water' },
    r: { n: 'Maelstrom', d: 'A whirlpool that grinds a whole street' },
    bark: { q: 'Get in here!', r: 'The harbour wants you back!' },
  },
  cinderjack: {
    name: 'Cinderjack', real: 'Jack Oyelaran', role: 'Striker', hp: 100, speed: 1.03, color: '#ff7a2f', suit: '#3a2620', trim: '#f2c14e',
    bio: 'A foundry worker who walked out of the furnace, still burning.',
    q: { n: 'Forge Comet', cd: 5, d: 'Throw an exploding slug of molten iron' },
    e: { n: 'Ember Leap', cd: 6, d: 'Rocket up, then slam down' },
    r: { n: 'Furnace Rain', d: 'Call molten iron down on the block' },
    bark: { q: 'Catch!', r: 'Everybody out of the kitchen!' },
  },
  lumoth: {
    name: 'Lumoth', real: 'Priya Vale', role: 'Skirmisher', hp: 90, speed: 1.08, color: '#ffe27a', suit: '#4b5a3a', trim: '#fff6d8',
    bio: 'A night-shift botanist followed everywhere by moths made of light.',
    q: { n: 'Lantern Swarm', cd: 5, d: 'Six homing moths of light' },
    e: { n: 'Paper Wings', cd: 9, d: 'Fly freely for four seconds' },
    r: { n: 'White Night', d: 'Burst with enough light to erase shadows' },
    bark: { q: 'Go on, little ones!', r: 'Night is over!' },
  },
  basalt: {
    name: 'Basalt', real: 'Bram Teague', role: 'Guardian', hp: 150, speed: 0.92, color: '#e0564f', suit: '#4a4e55', trim: '#c9b79c',
    bio: 'A bridge engineer the bedrock decided to keep.',
    q: { n: 'Faultline', cd: 6, d: 'Split the street with stone teeth' },
    e: { n: 'Bulwark', cd: 10, d: 'Block most damage for four seconds' },
    r: { n: 'Upheaval', d: 'Lift the ground and everyone on it' },
    bark: { q: 'Mind the gap!', r: 'I am the street!' },
  },
  vex: {
    name: 'Echo Vex', real: 'Tomas Vex', role: 'Assassin', hp: 95, speed: 1.06, color: '#9be8a0', suit: '#20302c', trim: '#e9efe6',
    bio: 'A clockmaker who lives half a second away from everyone else.',
    q: { n: 'Afterimage', cd: 4, d: 'Blink through enemies and cut them' },
    e: { n: 'Rewind', cd: 10, d: 'Return to where you were 3 seconds ago' },
    r: { n: 'Dead Second', d: 'Nearly stop time around you' },
    bark: { q: 'Too slow.', r: 'Hold still. All of you.' },
  },
};

Object.assign(HEROES, {
  galewright: {
    name: 'Galewright', real: 'Odile Farrow', role: 'Stormcaller', hp: 105, speed: 1.0, color: '#a9c8ff', suit: '#26324f', trim: '#d8b36a',
    bio: 'The last lighthouse keeper. The hurricane she trapped in her lantern has started to answer back.',
    q: { n: 'Lantern Arc', cd: 5, d: 'Lightning that jumps between five enemies' },
    e: { n: 'Updraft', cd: 7, d: 'Ride a column of wind and throw enemies back' },
    r: { n: 'Landfall', d: 'Open the lantern. Let the hurricane out' },
    bark: { q: 'Mind the light!', r: 'You wanted a storm. Here is all of it!' },
  },
  manyfold: {
    name: 'Manyfold', real: 'Kit Sorrel', role: 'Shape-changer', hp: 115, speed: 1.02, color: '#ff8fb0', suit: '#efe6d2', trim: '#c8385a',
    bio: 'A bookbinder who learned to fold themself into anything paper can become.',
    q: { n: 'Fold: Bear', cd: 6, d: 'Become a paper bear and crush the street' },
    e: { n: 'Fold: Heron', cd: 9, d: 'Become a heron and fly' },
    r: { n: 'Fold: Leviathan', d: 'Become something with far too many teeth' },
    bark: { q: 'Crease here!', r: 'Page one. Monster!' },
  },
});

// Each realm lasts two waves, then the city slips into the next one.
export const REALMS = ['Volthaven', 'The Aurora', 'The World\'s End', 'The Afterlife', 'The Skyline Cup', 'Two Skies', 'Moonfall', 'Neon Rain', 'The Golden Plain', 'The Red Dusk'];

// ---------- The big games. Their rules are in games.js ----------
export const GAMES = {
  epic: { name: 'Mahayuddh', tag: 'Elephants, chariots, astras', line: 'The great war of the Mahabharata, on an open plain. Bring down the war banners, face Pitamah Bhishma, break the Chakravyuh, outlast Karna, and meet Duryodhana mace to mace. Five chapters, five different battles.' },
  ink: { name: 'Living Ink', tag: 'Draw a power. It comes alive', line: 'Draw anything in the air and it becomes a real power. Throw one drawing into another, yours or a friend\'s, and they fuse. The Copycat steals what you draw.' },
  stars: { name: 'Star Battle', tag: 'Dogfights in open space', line: 'Take a ship up. Shoot down the Returns Department fleet, break the Head Office, then fly through the gate to the next sector.' },
  war: { name: 'City War', tag: 'Two armies, three posts', line: 'Fight beside your own soldiers. Hold posts A, B and C to drain the enemy army before it drains yours.' },
  jump: { name: 'Universe Jump', tag: 'New universe, new rules', line: 'Grab three shards, reach the gate and leap. Be a giant, float on the moon, or get drawn in ink. How many can you cross?' },
};
export const SPACE = 430; // how far from the middle a ship can fly
export const SECTORS = ['Volthaven Orbit', 'The Ember Reach', 'The Pale Rings', 'The Hole in the Sky'];
export function rocks(sector) { // the same rocks for everyone in a sector
  const r = rng(500 + sector * 77), out = [];
  while (out.length < [44, 58, 74, 40][sector]) {
    const a = r() * 6.283, u = (r() * 2 - 1) * 0.55, d = 70 + r() * 340, q = Math.sqrt(1 - u * u), o = { x: Math.cos(a) * q * d, y: u * d, z: Math.sin(a) * q * d, r: 4 + r() ** 3 * 24, s: r() };
    if (Math.hypot(o.x, o.y, o.z - 150) > o.r + 45 && !out.some(p => Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) < p.r + o.r + 12)) out.push(o);
  }
  return out;
}
export const POSTS = [{ n: 'A', x: 60, z: 60 }, { n: 'B', x: 0, z: 0 }, { n: 'C', x: -60, z: -60 }], FRONT = 120; // crossings to hold, and how far back each army starts
// g gravity, sp your speed, size of you, foe enemy speed, soft how much hurts you, many and thin: more enemies with less health, cool how fast powers return.
export const UNIVERSES = [
  { name: 'Moonfall', line: 'Gravity took the day off.', realm: 6, g: 0.28, up: 7 },
  { name: 'The Drawn World', line: 'Somebody drew this in a hurry. Including you.', realm: 4, look: 'comic' },
  { name: 'Giant Day', line: 'You are four storeys tall. Mind the lamp posts.', realm: 0, size: 4.5, sp: 1.25, soft: 0.45, many: 1.5 },
  { name: 'Fast Forward', line: 'Everything here is late for something.', realm: 1, sp: 1.65, foe: 1.35, cool: 1.6 },
  { name: 'Neon Rain', line: 'Twice the enemies. Half the health. All of the lights.', realm: 7, many: 2, thin: 0.5, cool: 2.5 },
  { name: 'The Quiet', line: 'All the colour has gone somewhere. Follow it.', realm: 3, gray: 0.85, foe: 0.75 },
];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCity(seed = 7717) {
  const r = rng(seed);
  const buildings = [], parks = [], cars = [];
  const n = (HALF * 2) / PITCH;
  const inner = PITCH / 2 - ROAD - WALK; // half size of the buildable lot
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const cx = -HALF + PITCH * (i + 0.5), cz = -HALF + PITCH * (j + 0.5);
    const far = Math.hypot(cx, cz) / HALF;
    const kind = r();
    if (kind < 0.13) { parks.push({ x: cx, z: cz, s: inner }); continue; }
    const tall = Math.max(0.15, 1.1 - far);
    const add = (x, z, hx, hz) => {
      const h = Math.round((9 + r() * 20 + tall * r() * 75) / 3.2) * 3.2;
      buildings.push({ x, z, hx, hz, h, c: r() });
      // Stepped crown on taller towers gives the skyline some shape.
      if (h > 38 && r() < 0.7) buildings.push({ x, z, hx: hx * 0.62, hz: hz * 0.62, h: h + 6.4 + Math.round(r() * 5) * 3.2, c: r(), crown: true });
    };
    if (kind < 0.4) add(cx, cz, inner - r() * 4, inner - r() * 4);
    else if (kind < 0.68) {
      const g = 2.5, w = (inner - g) / 2;
      if (r() < 0.5) { add(cx - g - w, cz, w, inner - 1); add(cx + g + w, cz, w, inner - 1 - r() * 5); }
      else { add(cx, cz - g - w, inner - 1, w); add(cx, cz + g + w, inner - 1 - r() * 5, w); }
    } else {
      const g = 2.5, w = (inner - g) / 2;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (r() < 0.9) add(cx + sx * (g + w), cz + sz * (g + w), w - r(), w - r());
    }
  }
  for (let i = 0; i < 26; i++) {
    const line = (Math.floor(r() * (n - 1)) + 1) * PITCH - HALF;
    const along = -HALF + PITCH * (Math.floor(r() * n) + 0.5) + (r() - 0.5) * 22;
    const side = r() < 0.5 ? 1 : -1;
    if (r() < 0.5) cars.push({ id: i, x: line + side * 6, z: along, yaw: side > 0 ? 0 : Math.PI, c: r() });
    else cars.push({ id: i, x: along, z: line + side * 6, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2, c: r() });
  }
  // Parked cars along the kerb. Their own dice, so the rest of the city stays as it was.
  const q = rng(seed + 5), parked = [], clear = (x, z) => cars.every(c => Math.hypot(c.x - x, c.z - z) > 9) && [[9.6, 14], [-9.6, -74], [129.6, 46], [-129.6, 46]].every(s => Math.hypot(s[0] - x, s[1] - z) > 9);
  for (let i = 1; i < n; i++) for (let j = 0; j < n; j++) for (const v of [0, 1]) for (const s of [-1, 1]) for (const k of [-11, -5, 6.5, 12.5]) {
    if (q() < 0.79) continue; const line = i * PITCH - HALF + s * 6.75, along = -HALF + PITCH * (j + 0.5) + k + (q() - 0.5) * 0.7, x = v ? along : line, z = v ? line : along;
    if (clear(x, z)) parked.push({ x, z, hx: v ? 2.25 : 0.92, hz: v ? 0.92 : 2.25, h: 1.4, yaw: v ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : s > 0 ? 0 : Math.PI, c: q() });
  }
  return { buildings, parks, cars, parked };
}

// Spatial index so collision only looks at nearby buildings.
export function indexCity(city) {
  const cell = new Map();
  for (const b of city.parked ? [...city.buildings, ...city.parked] : city.buildings) {
    const k = Math.floor((b.x + HALF) / PITCH) + ',' + Math.floor((b.z + HALF) / PITCH);
    (cell.get(k) || cell.set(k, []).get(k)).push(b);
  }
  city.near = (x, z) => cell.get(Math.floor((x + HALF) / PITCH) + ',' + Math.floor((z + HALF) / PITCH)) || [];
  return city;
}

// Pushes a circle out of walls and returns what it touched. Mutates p {x,y,z}.
export function collide(city, p, rad) {
  let hit = null;
  // Roads separate lots by more than any radius we use, so one cell is enough.
  for (const b of city.near(p.x, p.z)) {
    if (p.y >= b.h - 0.35) continue;
    const dx = p.x - b.x, dz = p.z - b.z;
    const px = b.hx + rad - Math.abs(dx), pz = b.hz + rad - Math.abs(dz);
    if (px <= 0 || pz <= 0) continue;
    if (px < pz) { const s = dx < 0 ? -1 : 1; p.x += px * s; hit = { nx: s, nz: 0, b }; }
    else { const s = dz < 0 ? -1 : 1; p.z += pz * s; hit = { nx: 0, nz: s, b }; }
  }
  p.x = Math.max(-EDGE, Math.min(EDGE, p.x));
  p.z = Math.max(-EDGE, Math.min(EDGE, p.z));
  return hit;
}

export function groundAt(city, x, z, y) {
  let g = 0;
  for (const b of city.near(x, z)) {
    if (Math.abs(x - b.x) < b.hx + 0.2 && Math.abs(z - b.z) < b.hz + 0.2 && y >= b.h - 0.6 && b.h > g) g = b.h;
  }
  return g;
}

// Distance along a ray to the first building (or the ground), up to max.
export function rayCity(city, o, d, max) {
  let best = max;
  if (d.y < -1e-5) best = Math.min(best, -o.y / d.y);
  for (const b of city.buildings) {
    let t0 = 0, t1 = best;
    const axes = [[o.x, d.x, b.x - b.hx, b.x + b.hx], [o.y, d.y, 0, b.h], [o.z, d.z, b.z - b.hz, b.z + b.hz]];
    let ok = true;
    for (const [oo, dd, lo, hi] of axes) {
      if (Math.abs(dd) < 1e-7) { if (oo < lo || oo > hi) { ok = false; break; } continue; }
      let a = (lo - oo) / dd, c = (hi - oo) / dd;
      if (a > c) [a, c] = [c, a];
      if (a > t0) t0 = a;
      if (c < t1) t1 = c;
      if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best) best = t0;
  }
  return Math.max(0, best);
}

export function streetSpot(r) {
  const n = (HALF * 2) / PITCH;
  const line = (Math.floor(r() * (n - 1)) + 1) * PITCH - HALF;
  const along = (r() * 2 - 1) * (HALF - 30);
  return r() < 0.5 ? { x: line, z: along } : { x: along, z: line };
}
