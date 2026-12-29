// Les circuits : chacun est une suite de tronçons. Aucune 3D ici, seulement des positions
// (s = distance, x = côté, y = hauteur au-dessus du sol), pour pouvoir tester la course sans l'afficher.
export const HALF = 17, BEGIN = -58, DOOR_COUNT = 6, DOOR_W = HALF * 2 / DOOR_COUNT, LANES = 4;
export const doorX = i => -HALF + DOOR_W * (i + .5);
export const HAMMER = { pivot: 19, rope: 16, radius: 3 }, TILE = { cols: 6, rows: 8, size: 6 };
const { sin, cos, max, min, atan, PI, abs, floor } = Math;

/* ---------- Tronçons : [longueur, dénivelé, fabrication(ajouter, s0)] ---------- */
const PIECES = {
  moulins: [50, 0, (add, s) => { add('spinners', { s: s + 11, x: -8.5, r: 7.8, w: 1.6 }, { s: s + 11, x: 8.5, r: 7.8, w: -1.6 }, { s: s + 35, x: 0, r: 15.6, w: 1.1 }); }],
  toupies: [50, 0, (add, s) => { add('spinners', { s: s + 17, x: 0, r: 15.6, w: -1.35 }, { s: s + 41, x: -8.5, r: 7.8, w: 2 }, { s: s + 41, x: 8.5, r: 7.8, w: 2 }); }],
  trous: [54, 0, (add, s) => { add('pads', [s + 4, 0]); add('gaps', { a: s + 15, b: s + 22 }, { a: s + 39, b: s + 47 }); }],
  passerelles: [60, 0, (add, s) => { add('gaps', { a: s + 14, b: s + 50, bridges: [[-14, 2.7], [0, 5], [14, 2.7]] }); add('pads', [s + 32, -14], [s + 32, 14]); }],
  portes: [74, -2, (add, s) => add('walls', { s: s + 20 }, { s: s + 40 }, { s: s + 60 })],
  tapis: [54, 0, (add, s) => add('belts', { a: s + 5, b: s + 49 })],
  montee: [104, 13, (add, s) => { add('hills', { a: s + 4, b: s + 98 }); add('pads', [s + 14, -14], [s + 14, 14]); }],
  marteaux: [68, 0, (add, s) => add('hammers', ...[12, 27, 42, 57].map((d, i) => ({ s: s + d, w: 1.45 + i * .12, phase: i * 1.7 })))],
  champignons: [60, 0, (add, s) => { for (let r = 0; r < 5; r++) for (let i = 0; i < 3 - r % 2; i++) add('bumpers', { s: s + 9 + r * 10.5, x: r % 2 ? i * 12 - 6 : i * 12 - 12, r: 2 }); }],
  tremplin: [78, -4, (add, s) => add('gaps', { a: s + 14, b: s + 56, jump: true })],
  barres: [72, 0, (add, s) => add('rollers', { a: s + 5, b: s + 66 })],
  gants: [66, 0, (add, s) => add('gloves', ...[10, 22, 34, 46, 58].map((d, i) => ({ s: s + d, side: i % 2 ? 1 : -1, w: .42, phase: i * .23 })))],
  dalles: [62, 0, (add, s) => add('tiles', { a: s + 7, b: s + 7 + TILE.rows * TILE.size })],
  presses: [62, 0, (add, s) => { for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) add('presses', { s: s + 13 + r * 17, x: i * 11.2, w: .34, phase: (r * .4 + (i + 1) * .33) % 1 }); }],
  glisse: [72, -9, (add, s) => { add('ices', { a: s + 2, b: s + 68 }); add('bumpers', { s: s + 24, x: -8, r: 2 }, { s: s + 24, x: 8, r: 2 }, { s: s + 44, x: 0, r: 2 }); }],
  vent: [64, 0, (add, s) => add('winds', { a: s + 8, b: s + 56, phase: s % 6 })],
  boost: [22, -3, (add, s) => add('pads', [s + 10, -12], [s + 10, 0], [s + 10, 12])],
};
export const PIECE_NAMES = Object.keys(PIECES);

export const CIRCUITS = [
  { id: 'ville', nom: 'Minou-Ville', texte: 'Au-dessus des toits, entre les marteaux et les portes piégées', couleur: '#ff3d2e', virage: [26, 92], suite: ['moulins', 'trous', 'portes', 'tapis', 'boost', 'montee', 'glisse', 'marteaux', 'tremplin', 'champignons', 'passerelles', 'gants', 'boost', 'barres', 'toupies'] },
  { id: 'volcan', nom: 'Volcan Griffu', texte: 'Des dalles qui s’effondrent au-dessus de la lave', couleur: '#ff7a00', virage: [30, 120], suite: ['trous', 'dalles', 'moulins', 'passerelles', 'boost', 'montee', 'tremplin', 'presses', 'barres', 'dalles', 'glisse', 'marteaux', 'trous', 'tremplin', 'toupies', 'boost'] },
  { id: 'banquise', nom: 'Banquise Polaire', texte: 'Ça glisse, et le vent pousse', couleur: '#00a8f0', virage: [34, 128], suite: ['champignons', 'glisse', 'vent', 'trous', 'gants', 'montee', 'glisse', 'champignons', 'tremplin', 'barres', 'vent', 'tapis', 'marteaux', 'boost', 'glisse', 'moulins'] },
  { id: 'ocean', nom: 'Grand Bleu', texte: 'Course sous l’eau, entre les coraux, les tortues et les raies', couleur: '#00b894', virage: [32, 110], suite: ['tapis', 'champignons', 'passerelles', 'gants', 'boost', 'portes', 'vent', 'montee', 'tremplin', 'toupies', 'tapis', 'presses', 'champignons', 'boost', 'trous', 'barres'] },
  { id: 'manoir', nom: 'Manoir Hanté', texte: 'Presses, portes et fantômes sous la pleine lune', couleur: '#8d3dff', virage: [28, 100], suite: ['portes', 'presses', 'trous', 'marteaux', 'dalles', 'boost', 'montee', 'gants', 'passerelles', 'presses', 'moulins', 'glisse', 'portes', 'barres', 'tremplin'] },
  { id: 'espace', nom: 'Station Croquette', texte: 'Gravité faible et sauts de géant dans les étoiles', couleur: '#ff2fa0', virage: [36, 135], gravite: .5, suite: ['tremplin', 'toupies', 'vent', 'dalles', 'boost', 'gants', 'tremplin', 'montee', 'barres', 'passerelles', 'presses', 'tremplin', 'champignons', 'dalles', 'boost', 'moulins'] },
];

/* ---------- Circuit en cours ---------- */
export let C;
export const KINDS = ['gaps', 'pads', 'spinners', 'walls', 'belts', 'hills', 'hammers', 'bumpers', 'rollers', 'gloves', 'tiles', 'presses', 'ices', 'winds'];
export function choisir(id) {
  const def = CIRCUITS.find(c => c.id === id) || CIRCUITS[0], c = { def, gravite: def.gravite || 1, relief: [[0, 0]] }; for (const k of KINDS) c[k] = [];
  const add = (kind, ...items) => c[kind].push(...items); let s = 40, y = 0;
  for (const name of def.suite) {
    const [length, dy, make] = PIECES[name]; make(add, s);
    if (dy) c.relief.push([s + 4, y], [s + (name === 'montee' ? length - 8 : name === 'boost' ? length + 4 : length - 10), y += dy]);
    if (name === 'montee') c.relief.push([s + length, y], [s + length + 22, y -= 7]);
    s += length + (name === 'montee' ? 26 : 6);
  }
  c.LENGTH = Math.ceil(s + 22); c.END = c.LENGTH + 96; c.PODIUM = c.LENGTH + 62;
  const low = min(...c.relief.map(r => r[1])); c.relief = c.relief.map(([a, h]) => [a, h - low + 4]);
  c.pads = c.pads.map(([s, x]) => ({ s, x, w: 2.1, l: 4 }));
  c.hills.forEach(h => { h.balls = []; h.timer = 0; }); c.rollers.forEach(z => { z.bars = []; z.timer = 0; });
  c.tiles.forEach(z => { z.cells = Array.from({ length: TILE.cols * TILE.rows }, () => ({ t: 0 })); });
  c.belts.forEach(b => { b.lanes = Array(LANES).fill(0); }); c.walls.forEach(w => { w.doors = Array.from({ length: DOOR_COUNT }, () => ({})); });
  C = c; return c;
}

const smooth = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
function height(s) { const r = C.relief; let i = 1; while (i < r.length && r[i][0] < s) i++; if (i >= r.length) return r.at(-1)[1]; const [a, h] = r[i - 1], [b, k] = r[i]; return h + (k - h) * smooth((s - a) / (b - a)); }
const bend = s => { const [size, wave] = C.def.virage; return size * (sin(s / wave) + .35 * sin(s / wave * 1.7 + 1)) * smooth(s / 110) * (1 - smooth((s - C.LENGTH + 100) / 100)); };
export const frame = s => ({ cx: bend(s), y: height(s), th: atan(bend(s + .5) - bend(s - .5)) });
export function place(out, s, x, y) { const f = frame(s); return out.set(f.cx + x * cos(f.th), f.y + y, s - x * sin(f.th)); }

/* ---------- Sol ---------- */
const inside = (list, s) => list.find(g => s > g.a && s < g.b);
export const gapAt = s => inside(C.gaps, s), iceAt = s => inside(C.ices, s), windAt = s => inside(C.winds, s), tileAt = s => inside(C.tiles, s);
export const openAt = s => gapAt(s) || windAt(s); // pas de bordure : on peut tomber sur le côté
export const cellOf = (z, s, x) => z.cells[floor((s - z.a) / TILE.size) * TILE.cols + max(0, min(TILE.cols - 1, floor((x + HALF) / (HALF * 2 / TILE.cols))))];
export const TILE_FALL = .5, TILE_BACK = 2.6;
export function supported(s, x) {
  if (abs(x) > HALF + .5) return false;
  const z = tileAt(s); if (z) { const c = cellOf(z, s, x); return !c || c.t < TILE_FALL; }
  const g = gapAt(s); return !g || !!g.bridges?.some(([c, w]) => abs(x - c) < w);
}

/* ---------- Mouvement des obstacles ---------- */
export function hammerAt(h, t) { const a = sin(t * h.w + h.phase); return { angle: a, x: sin(a) * HAMMER.rope, y: HAMMER.pivot - cos(a) * HAMMER.rope }; }
export function gloveAt(g, t) { const c = (t * g.w + g.phase) % 1, e = c < .09 ? c / .09 : c < .2 ? 1 : c < .5 ? 1 - (c - .2) / .3 : c > .9 ? -(c - .9) * .8 : 0; return g.side * (HALF + 1.5 - e * 20); }
export function pressAt(p, t) { const c = (t * p.w + p.phase) % 1; return c < .5 ? 10 : c < .56 ? 10 * (1 - ((c - .5) / .06) ** 2) : c < .7 ? 0 : 10 * smooth((c - .7) / .3); }
export const gustAt = (z, t) => sin(t * .9 + z.phase) * 7;

export function melanger() { // tout ce qui change d'une course à l'autre
  for (const b of C.belts) { const flip = Math.random() < .5; b.lanes = b.lanes.map((_, i) => (i % 2 === 0) === flip ? 6 : -5); }
  for (const w of C.walls) { const real = new Set(); while (real.size < 4) real.add(floor(Math.random() * DOOR_COUNT)); w.doors.forEach((d, i) => Object.assign(d, { real: real.has(i), open: 0, shake: 0, opening: false, known: false })); }
  const dir = Math.random() < .5 ? -1 : 1; for (const s of C.spinners) { s.angle = Math.random() * 6; s.dir = dir; }
  for (const z of C.tiles) for (const c of z.cells) c.t = c.load = 0; for (const h of C.hills) h.balls = []; for (const z of C.rollers) z.bars = [];
}
export function animer(dt) { // horloge commune des obstacles
  for (const s of C.spinners) s.angle += s.w * s.dir * dt;
  for (const w of C.walls) for (const d of w.doors) { if (d.opening) d.open = min(1, d.open + dt * 4); d.shake = max(0, d.shake - dt * 2.5); }
  for (const z of C.tiles) for (const c of z.cells) if (c.t > 0 && (c.t += dt) > TILE_BACK) c.t = 0;
  for (const b of C.bumpers) b.flash = max(0, (b.flash || 0) - dt * 3);
}
