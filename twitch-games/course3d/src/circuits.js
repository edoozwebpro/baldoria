// Les circuits : chacun est une suite de tronçons. Aucune 3D ici, seulement des positions
// (s = distance, x = côté, y = hauteur au-dessus du sol), pour pouvoir tester la course sans l'afficher.
import PISTES from './pistes.js';
export const HALF = 17, BEGIN = -58, DOOR_COUNT = 6, DOOR_W = HALF * 2 / DOOR_COUNT, LANES = 4;
export const doorX = i => -HALF + DOOR_W * (i + .5);
export const HAMMER = { pivot: 19, rope: 16, radius: 3 }, TILE = { cols: 6, rows: 8, size: 6 };
const { sin, cos, max, min, atan, PI, abs, floor } = Math;

/* ---------- La fourche : la piste se sépare en deux chemins (x < 0 et x > 0) qui se rejoignent ---------- */
export const WAY = (1.5 + HALF) / 2, WALL = 2.9; // milieu d'un chemin, et distance minimale au centre
const HAUT = [[0, 0], [30, 9], [46, 5.5], [66, 11], [84, 7], [120, 0], [128, 0]], BAS = [[0, 0], [30, -6], [92, -6], [122, 0], [128, 0]];
const PIEGES = { // ce qui attend sur chaque chemin (w = -1 ou 1)
  barre: (add, s, w) => add('spinners', { s, x: w * WAY, r: 6.6, w: 1.5 * w, way: w }), // (chaque piège tient dans la largeur d'un chemin)
  presse: (add, s, w) => add('presses', { s, x: w * WAY, w: .34, phase: s % 1, way: w }),
  gant: (add, s, w) => add('gloves', { s, side: w, w: .42, phase: s % 1, reach: 12.5, way: w }),
  champignon: (add, s, w) => add('bumpers', { s, x: w * 5.6, r: 1.7, way: w }, { s: s + 7, x: w * 12.8, r: 1.7, way: w }),
  boost: (add, s, w) => add('pads', [s, w * WAY]),
};
/* ---------- Tronçons : [longueur, dénivelé, fabrication(ajouter, s0, fourche, v)] ----------
   « v » n'existe que sur une piste nouvelle : v(a, b) tire une valeur entre a et b. Sans lui, la piste est celle d'origine. */
const PIECES = {
  moulins: [50, 0, (add, s) => { add('spinners', { s: s + 11, x: -8.5, r: 7.8, w: 1.6 }, { s: s + 11, x: 8.5, r: 7.8, w: -1.6 }, { s: s + 35, x: 0, r: 15.6, w: 1.1 }); }],
  toupies: [50, 0, (add, s) => { add('spinners', { s: s + 17, x: 0, r: 15.6, w: -1.35 }, { s: s + 41, x: -8.5, r: 7.8, w: 2 }, { s: s + 41, x: 8.5, r: 7.8, w: 2 }); }],
  trous: [54, 0, (add, s, f, v) => { add('pads', [s + 4, v ? v(-9, 9) : 0]); const d = v ? v(-3, 3) : 0; add('gaps', { a: s + 15, b: s + (v ? v(21, 23) : 22) }, { a: s + 39 + d, b: s + 47 + d + (v ? v(-1, .3) : 0) }); }],
  passerelles: [60, 0, (add, s, f, v) => { const [l, m, r, w] = v ? [v(-14, -11.5), v(-2, 2), v(11.5, 14), v(3.6, 5)] : [-14, 0, 14, 5]; add('gaps', { a: s + 14, b: s + 50, bridges: [[l, 2.7], [m, w], [r, 2.7]] }); add('pads', [s + 32, l], [s + 32, r]); }],
  portes: [74, -2, (add, s) => add('walls', { s: s + 20 }, { s: s + 40 }, { s: s + 60 })],
  tapis: [54, 0, (add, s) => add('belts', { a: s + 5, b: s + 49 })],
  montee: [104, 13, (add, s) => { add('hills', { a: s + 4, b: s + 98 }); add('pads', [s + 14, -14], [s + 14, 14]); }],
  marteaux: [68, 0, (add, s) => add('hammers', ...[12, 27, 42, 57].map((d, i) => ({ s: s + d, w: 1.45 + i * .12, phase: i * 1.7 })))],
  champignons: [60, 0, (add, s, f, v) => { if (v) return semer(v, 12, 8.4).forEach(([a, x]) => add('bumpers', { s: s + 6 + a, x, r: 2 })); for (let r = 0; r < 5; r++) for (let i = 0; i < 3 - r % 2; i++) add('bumpers', { s: s + 9 + r * 10.5, x: r % 2 ? i * 12 - 6 : i * 12 - 12, r: 2 }); }],
  tremplin: [78, -4, (add, s) => add('gaps', { a: s + 14, b: s + 56, jump: true })],
  barres: [72, 0, (add, s) => add('rollers', { a: s + 5, b: s + 66 })],
  gants: [66, 0, (add, s, f, v) => add('gloves', ...[10, 22, 34, 46, 58].map((d, i) => ({ s: s + d, side: v ? (v(0, 1) < .5 ? 1 : -1) : i % 2 ? 1 : -1, w: .42, phase: v ? v(0, 1) : i * .23 })))],
  dalles: [62, 0, (add, s) => add('tiles', { a: s + 7, b: s + 7 + TILE.rows * TILE.size })],
  presses: [62, 0, (add, s, f, v) => { for (let r = 0; r < 3; r++) { const d = v ? v(0, 1) : r * .4, sens = v && v(0, 1) < .5 ? -1 : 1; for (let i = -1; i <= 1; i++) add('presses', { s: s + 13 + r * 17, x: i * 11.2, w: .34, phase: (d + (i * sens + 1) * .33) % 1 }); } }],
  glisse: [72, -9, (add, s) => { add('ices', { a: s + 2, b: s + 68 }); add('bumpers', { s: s + 24, x: -8, r: 2 }, { s: s + 24, x: 8, r: 2 }, { s: s + 44, x: 0, r: 2 }); }],
  vent: [64, 0, (add, s) => add('winds', { a: s + 8, b: s + 56, phase: s % 6 })],
  boost: [22, -3, (add, s) => add('pads', [s + 10, -12], [s + 10, 0], [s + 10, 12])],
};
// Sème n points au hasard sur 48 de long, jamais trop près les uns des autres (il reste toujours un passage).
function semer(v, n, ecart) { const l = []; for (let k = 0; k < 400 && l.length < n; k++) { const p = [v(3, 48), v(-13, 13)]; if (l.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > ecart)) l.push(p); } return l; }
Object.assign(PIECES, {
  bosses: [84, 0, (add, s) => add('pads', [s + 33, -10], [s + 33, 10])],
  fourche: [140, 0, (add, s, { cote, haut, bas, vite }) => { add('forks', { a: s + 6, b: s + 134, haut: cote, vite }); haut.forEach((k, i) => PIEGES[k](add, s + 48 + i * 20, cote)); bas.forEach((k, i) => PIEGES[k](add, s + 46 + i * 17, -cote)); add('pads', [s + 30, -cote * WAY]); }],
});
const PENTES = { tapis: 4, gants: 4, barres: 5, champignons: 3, vent: -4, marteaux: -4, passerelles: -3 }; // un peu de relief en plus des montées et des descentes
export const PIECE_NAMES = Object.keys(PIECES);

export const CIRCUITS = [
  { id: 'ville', nom: 'Minou-Ville', texte: 'Au-dessus des toits, entre les marteaux et les portes piégées', couleur: '#ff3d2e', virage: [26, 92], fourche: { vite: 1.15, cote: 1, haut: ['champignon', 'boost'], bas: ['gant', 'barre', 'gant'], noms: ['Les toits', 'La rue'] }, suite: ['moulins', 'trous', 'portes', 'bosses', 'tapis', 'boost', 'montee', 'marteaux', 'glisse', 'fourche', 'tremplin', 'champignons', 'passerelles', 'gants', 'boost', 'barres', 'toupies'] },
  { id: 'volcan', nom: 'Volcan Griffu', texte: 'Des dalles qui s’effondrent au-dessus de la lave', couleur: '#ff7a00', virage: [30, 120], fourche: { vite: 1.1, cote: -1, haut: ['boost', 'champignon'], bas: ['presse', 'barre', 'presse'], noms: ['La crête', 'Le cratère'] }, suite: ['trous', 'dalles', 'moulins', 'bosses', 'passerelles', 'boost', 'montee', 'tremplin', 'presses', 'barres', 'fourche', 'dalles', 'glisse', 'marteaux', 'trous', 'tremplin', 'toupies', 'boost'] },
  { id: 'banquise', nom: 'Banquise Polaire', texte: 'Ça glisse, et le vent pousse', couleur: '#00a8f0', virage: [34, 128], fourche: { vite: 1.04, cote: 1, haut: ['champignon', 'champignon'], bas: ['gant', 'champignon', 'barre'], noms: ['La corniche', 'La crevasse'] }, suite: ['champignons', 'glisse', 'vent', 'bosses', 'trous', 'gants', 'montee', 'glisse', 'champignons', 'tremplin', 'fourche', 'barres', 'vent', 'tapis', 'marteaux', 'boost', 'glisse', 'moulins'] },
  { id: 'ocean', nom: 'Grand Bleu', texte: 'Course sous l’eau, entre les coraux, les tortues et les raies', couleur: '#00b894', virage: [32, 110], fourche: { vite: 1.12, cote: -1, haut: ['boost', 'gant'], bas: ['barre', 'champignon', 'presse'], noms: ['Le récif', 'Les abysses'] }, suite: ['tapis', 'champignons', 'passerelles', 'bosses', 'gants', 'boost', 'portes', 'vent', 'montee', 'tremplin', 'fourche', 'toupies', 'tapis', 'presses', 'champignons', 'boost', 'trous', 'barres'] },
  { id: 'manoir', nom: 'Manoir Hanté', texte: 'Presses, portes et fantômes sous la pleine lune', couleur: '#8d3dff', virage: [28, 100], fourche: { vite: 1.08, cote: 1, haut: ['champignon', 'gant'], bas: ['presse', 'presse', 'barre'], noms: ['Le balcon', 'La crypte'] }, suite: ['portes', 'presses', 'trous', 'bosses', 'marteaux', 'dalles', 'boost', 'montee', 'gants', 'fourche', 'passerelles', 'presses', 'moulins', 'glisse', 'portes', 'barres', 'tremplin'] },
  { id: 'espace', nom: 'Station Croquette', texte: 'Gravité faible et sauts de géant dans les étoiles', couleur: '#ff2fa0', virage: [36, 135], gravite: .5, fourche: { vite: 1.03, cote: -1, haut: ['boost', 'champignon'], bas: ['gant', 'presse', 'barre'], noms: ['La passerelle', 'Le conduit'] }, suite: ['tremplin', 'toupies', 'vent', 'dalles', 'bosses', 'boost', 'gants', 'tremplin', 'montee', 'barres', 'fourche', 'passerelles', 'presses', 'tremplin', 'champignons', 'dalles', 'boost', 'moulins'] },
  { id: 'jungle', nom: 'Jungle Perdue', texte: 'Un temple oublié, des lianes et des plantes qui mordent', couleur: '#2f9e44', virage: [33, 104], fourche: { vite: 1.05, cote: 1, haut: ['champignon', 'boost'], bas: ['barre', 'presse', 'gant'], noms: ['La canopée', 'Le temple'] }, suite: ['trous', 'champignons', 'moulins', 'bosses', 'passerelles', 'marteaux', 'boost', 'montee', 'barres', 'dalles', 'fourche', 'gants', 'tremplin', 'portes', 'glisse', 'marteaux', 'passerelles', 'presses'] },
  { id: 'bonbons', nom: 'Usine à Bonbons', texte: 'Tapis roulants, chocolat fondu et machines un peu folles', couleur: '#ff9ed2', virage: [29, 116], fourche: { vite: 1.14, cote: -1, haut: ['boost', 'champignon'], bas: ['presse', 'gant', 'presse'], noms: ['Les tuyaux', 'La fabrique'] }, suite: ['tapis', 'presses', 'champignons', 'bosses', 'tapis', 'barres', 'trous', 'montee', 'glisse', 'marteaux', 'fourche', 'tremplin', 'dalles', 'boost', 'gants', 'tapis', 'presses', 'moulins'] },
  { id: 'farwest', nom: 'Far West', texte: 'Canyon, saloon, et un train qui ne s’arrête jamais', couleur: '#c8641e', virage: [35, 124], fourche: { vite: 1.2, cote: 1, haut: ['gant', 'champignon'], bas: ['barre', 'champignon', 'presse'], noms: ['La falaise', 'La mine'] }, suite: ['champignons', 'trous', 'marteaux', 'bosses', 'passerelles', 'portes', 'montee', 'boost', 'barres', 'gants', 'fourche', 'vent', 'tremplin', 'presses', 'passerelles', 'moulins', 'boost', 'marteaux'] },
  { id: 'cuisine', nom: 'Cuisine Géante', texte: 'Minuscules sur la nappe, entre les poêles et les tartines', couleur: '#ffcf33', virage: [27, 98], fourche: { vite: 1.05, cote: -1, haut: ['champignon', 'gant'], bas: ['barre', 'gant', 'champignon'], noms: ['L’étagère', 'Le tiroir'] }, suite: ['gants', 'barres', 'trous', 'bosses', 'dalles', 'marteaux', 'glisse', 'montee', 'champignons', 'portes', 'fourche', 'boost', 'passerelles', 'presses', 'tremplin', 'gants', 'dalles', 'barres'] },
  { id: 'tokyo', nom: 'Tokyo Néon', texte: 'Sushis géants et néons, sous l’œil de Chat-Zilla', couleur: '#e6195a', virage: [31, 108], fourche: { vite: 1.2, cote: 1, haut: ['boost', 'barre'], bas: ['gant', 'champignon', 'presse'], noms: ['Les toits', 'Le métro'] }, suite: ['moulins', 'tapis', 'gants', 'bosses', 'trous', 'champignons', 'boost', 'montee', 'dalles', 'marteaux', 'fourche', 'tapis', 'presses', 'tremplin', 'barres', 'glisse', 'portes', 'toupies'] },
];

/* ---------- Pistes nouvelles : le même monde, mais un tracé inventé à partir d'un numéro ---------- */
// Même numéro, même piste. Chaque monde garde ses propres obstacles ; seuls l'ordre, les virages et les réglages changent.
export function hasard(graine) { let a = graine >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const VIDE = ['trous', 'dalles', 'passerelles', 'tremplin'], CALME = ['boost', 'bosses'], DOUX = ['trous', 'champignons', 'tapis', 'moulins', 'gants'], FINAL = ['toupies', 'marteaux', 'moulins', 'barres', 'presses', 'champignons', 'gants', 'trous'];
const longueur = suite => suite.reduce((n, k) => n + PIECES[k][0] + (k === 'montee' ? 26 : 6), 62);
function bonne(suite) { // les règles d'une piste agréable à regarder
  const n = suite.length, at = k => suite.indexOf(k) / n;
  if (!DOUX.includes(suite[0]) || at('fourche') < .42 || at('fourche') > .72 || at('montee') < .2 || at('montee') > .82 || at('bosses') > .5) return false; // un début facile, la fourche au milieu
  if (!FINAL.includes(suite.findLast(k => k !== 'boost'))) return false; // une fin qui peut encore tout changer
  for (let i = 1; i < n; i++) { if (suite[i] === suite[i - 1] || suite[i] === suite[i - 2]) return false; if (CALME.includes(suite[i]) && CALME.includes(suite[i - 1])) return false; if (i > 1 && [0, 1, 2].every(d => VIDE.includes(suite[i - d]))) return false; }
  return suite[suite.indexOf('fourche') + 1] !== 'montee' && suite[suite.indexOf('montee') + 1] !== 'fourche'; // pas deux fois du relief d'affilée
}
function inventer(def, graine) {
  const h = hasard(graine * 7919 + def.id.length * 31), v = (a, b) => a + h() * (b - a), un = l => l[floor(h() * l.length)], base = def.suite, but = longueur(base), sortes = [...new Set(base)], unique = ['fourche', 'montee', 'bosses'];
  let suite = base; for (let essai = 0; essai < 4000; essai++) {
    const l = [...sortes]; while (l.length < base.length) l.push(un(base.filter(k => !unique.includes(k)))); // chaque obstacle du monde au moins une fois, les plus typiques plus souvent
    for (let i = l.length - 1; i > 0; i--) { const j = floor(h() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    if (abs(longueur(l) - but) < but * .07 && bonne(l)) { suite = l; break; }
  }
  const f = def.fourche, pieges = [...new Set([...f.haut, ...f.bas])], durs = pieges.filter(k => k !== 'boost'), haut = [un(pieges), un(durs.filter(k => k !== 'presse').concat('champignon'))], bas = [un(durs), un(durs), un(durs)]; if (h() < .5) haut.reverse();
  return { ...def, graine, suite, v, virage: [def.virage[0] * v(.8, 1.15), def.virage[1] * v(.88, 1.2), v(0, 6.28), v(0, 6.28)], fourche: { ...f, cote: h() < .5 ? 1 : -1, haut, bas, vite: reglee(def.id, graine) || f.vite } };
}

// Les pistes déjà essayées en simulation (entrainement/pistes.mjs) : aucune ne bloque, et leurs deux chemins se valent.
export function tirer(id) { const l = PISTES[id] || []; return l.length ? l[floor(Math.random() * l.length / 2) * 2] : 1 + floor(Math.random() * 9999); }
const reglee = (id, graine) => { const l = PISTES[id] || []; for (let i = 0; i < l.length; i += 2) if (l[i] === graine) return l[i + 1] / 100; };

/* ---------- Circuit en cours ---------- */
export let C;
export const KINDS = ['gaps', 'pads', 'spinners', 'walls', 'belts', 'hills', 'hammers', 'bumpers', 'rollers', 'gloves', 'tiles', 'presses', 'ices', 'winds', 'forks'];
export function choisir(id, graine = 0) { // graine 0 : la piste d'origine
  const own = CIRCUITS.find(c => c.id === id) || CIRCUITS[0], def = graine ? inventer(own, graine) : own, { v } = def, c = { def, gravite: def.gravite || 1, relief: [[0, 0]] }; for (const k of KINDS) c[k] = [];
  let s = 40, y = 0, m = 1; const add = (kind, ...items) => { // sur une piste nouvelle, un tronçon peut être inversé, et chaque obstacle a son rythme
    if (v && !items[0].way) for (const o of items) { if (Array.isArray(o)) o[1] *= m; else { if (o.x) o.x *= m; if (o.bridges) o.bridges = o.bridges.map(([c, w]) => [c * m, w]); if (o.side) o.side *= m; if (kind === 'spinners') o.w *= m; if (o.w) o.w *= v(.9, 1.12); if (kind === 'hammers') o.phase += v(0, 6); } }
    c[kind].push(...items); };
  for (const name of def.suite) {
    const [length, own, make] = PIECES[name], dy = own + (PENTES[name] || 0); m = v && v(0, 1) < .5 ? -1 : 1; make(add, s, def.fourche, v);
    if (name === 'bosses') c.relief.push(...[[4, 0], [18, 4.5], [33, .4], [49, 5.4], [65, .8], [80, 0]].map(([a, h]) => [s + a, y + h]));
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
const bend = s => { const [size, wave, p = 0, q = 0] = C.def.virage; return size * (sin(s / wave + p) + .35 * sin(s / wave * 1.7 + 1 + q)) * smooth(s / 110) * (1 - smooth((s - C.LENGTH + 100) / 100)); };
export const frame = s => ({ cx: bend(s), y: height(s), th: atan(bend(s + .5) - bend(s - .5)) });
export const forkAt = s => C.forks.find(g => s > g.a && s < g.b);
const profil = (l, d) => { let i = 1; while (i < l.length - 1 && l[i][0] < d) i++; const [a, h] = l[i - 1], [b, k] = l[i]; return h + (k - h) * smooth((d - a) / (b - a)); };
export const ecart = (g, s) => 10 * smooth((s - g.a) / 34) * (1 - smooth((s - g.b + 34) / 34)); // de combien les chemins s'écartent
export const surplomb = (g, s, side) => profil(side === g.haut ? HAUT : BAS, s - g.a);
export const hauteur = (s, x) => { const g = forkAt(s); return height(s) + (g ? surplomb(g, s, x < 0 ? -1 : 1) : 0); };
export const pente = (s, x) => (hauteur(s + 1, x) - hauteur(s - 1, x)) / 2;
export const cap = (s, x) => { const g = forkAt(s); return g ? atan((ecart(g, s + .5) - ecart(g, s - .5)) * (x < 0 ? -1 : 1)) : 0; };
export function place(out, s, x, y, plat = false) { // « plat » : sans suivre les deux chemins, pour la caméra
  const f = frame(s), g = !plat && forkAt(s); if (g) { const k = max(-1, min(1, x / .3)); x += k * ecart(g, s); y += abs(k) * surplomb(g, s, k < 0 ? -1 : 1); }
  return out.set(f.cx + x * cos(f.th), f.y + y, s - x * sin(f.th)); }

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
export function gloveAt(g, t) { const c = (t * g.w + g.phase) % 1, e = c < .09 ? c / .09 : c < .2 ? 1 : c < .5 ? 1 - (c - .2) / .3 : c > .9 ? -(c - .9) * .8 : 0; return g.side * (HALF + 1.5 - e * (g.reach || 20)); }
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
