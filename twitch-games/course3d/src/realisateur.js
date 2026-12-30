// La réalisation, comme à la télé : repérer ce qui se passe (et ce qui va se passer), choisir un plan où on le voit bien, commenter.
// Rien n'est dessiné ici, donc on peut mesurer la réalisation sans afficher la course.
import * as THREE from 'three';
import { C, HALF, place, frame, forkAt, hauteur, hammerAt, pressAt, gloveAt } from './circuits.js';

const { abs, max, min, hypot, sign, atan, cos, sin, PI, exp } = Math, DEG = 180 / PI;
const pick = l => l[Math.floor(Math.random() * l.length)], clamp = (v, a, b) => max(a, min(b, v)), doux = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3();
const BORD = HALF + 7; // au-delà commence le décor

/* ---------- Ce qui bouche la vue ---------- */
let portiques = [], encombre = []; // encombre : les endroits où une caméra au ras du sol prendrait un obstacle // s, épaisseur, « plein » jusqu'à cette hauteur, poutre de « bas » à « haut », « garde » = hauteur où passer au-dessus
function relever(idoles) {
  const l = [0, C.LENGTH].map(s => ({ s, ep: 2.6, plein: 0, bas: 18, haut: 27, garde: 28, l: 25, arche: true }));
  for (const w of C.walls) l.push({ s: w.s, ep: 1.4, plein: 9.8, bas: 9.8, haut: 9.8, garde: 13.5, l: 19 });
  for (const h of C.hammers) l.push({ s: h.s, ep: 3.4, plein: 0, bas: 17.4, haut: 27, garde: 29, l: 22, danger: true });
  for (const s of new Set(C.presses.map(p => p.s))) l.push({ s, ep: 3.6, plein: 15, bas: 15, haut: 25, garde: idoles ? 24 : 29, l: 22, danger: true });
  for (const g of C.forks) for (const d of [1, 3, 5]) l.push({ s: g.a + d, ep: 1, plein: 0, bas: 4.4, haut: 13.6, garde: 17, l: 13.5 }); // le panneau
  portiques = l; encombre = [...l.filter(p => !p.arche).map(p => [p.s - 4, p.s + 4]), ...C.spinners.map(o => [o.s - o.r - 2, o.s + o.r + 2]), ...C.gloves.map(g => [g.s - 4, g.s + 4]), ...[...C.hills, ...C.rollers, ...C.gaps, ...C.tiles].map(g => [g.a, g.b])];
}
const bouche = (p, x, y) => abs(x) < p.l && y < p.haut && (y < p.plein || y > p.bas || abs(x) > HALF + .4);
function versPiste(p) { let s = p.z, x = 0, f; for (let i = 0; i < 3; i++) { f = frame(s); x = (p.x - f.cx) * cos(f.th) - (p.z - s) * sin(f.th); s = p.z + x * sin(f.th); } return { s, x, y: p.y - f.y }; }
function vue(oeil, cible) { // voit-on la cible depuis l'œil ? (portiques, bosses du terrain, décor au bord)
  let avant = versPiste(oeil); const n = max(6, Math.ceil(oeil.distanceTo(cible) / 5));
  for (let i = 1; i <= n; i++) {
    const p = versPiste(R.lerpVectors(oeil, cible, i / n)), dans = !!forkAt(p.s);
    for (const o of portiques) { const a = avant.s - o.s, b = p.s - o.s; if (a * b < 0 && abs(b) > .5) { const k = a / (a - b); if (bouche(o, avant.x + (p.x - avant.x) * k, avant.y + (p.y - avant.y) * k)) return false; } }
    if (i < n && abs(p.x) > BORD + (dans ? 11 : 2) && p.y < 24) return false;
    if (i < n - 1 && abs(p.x) < HALF + (dans ? 9 : 0) && R.y < hauteur(p.s, p.x) + .5) return false;
    avant = p;
  }
  return true;
}
const libre = (a, b) => !encombre.some(([u, v]) => v > a && u < b), sansMur = (a, b, y) => !portiques.some(p => p.plein && p.s > a - 1 && p.s < b + 1) && !(y < 9 && C.gloves.some(g => g.s > a - 2 && g.s < b + 2)); // rien au sol, ou aucun mur, sur ce trajet
const ecarter = s => { for (let i = 0; i < 9; i++) for (const d of [i, -i]) if (!portiques.some(p => abs(p.s - s - d) < 5)) return s + d; return s; }; // une caméra posée se met entre deux portiques
function monter(s, x, y) { // la grue s'élève avant un portique, et redescend après
  let h = y; if (abs(x) < HALF + 5) for (const p of portiques) if (!(p.arche && y < 17)) h = max(h, y + max(0, p.garde - y) * doux((21 - abs(s - p.s)) / 12));
  else if (abs(x) > HALF && C.winds.some(z => s > z.a - 9 && s < z.b + 9)) h = max(h, 14); return h; // les ventilateurs
}

/* ---------- Les plans ----------
   Chaque plan reçoit c (s, x, y du sujet, k = côté, t = âge du plan, n = étalement du groupe) et rend : œil (s, x, y), regard (s, x, y), puis l'angle ou la taille à cadrer.
   duree : combien de temps il tient. bas : passe sous les portiques, donc seulement si la voie est libre. fixe : la caméra est posée et tourne. */
const PLANS = {
  arriere: { duree: [5, 8], f: c => [c.s - 33, c.x * .8, 16, c.s + 14, c.x * .7, 3.2, 49] },
  avant: { duree: [4, 6], f: c => [c.s + 25, c.x * .5 + c.k * 6, 9.5, c.s, c.x, 1.4, 47] },
  cote: { duree: [4, 6], f: c => [c.s + 9 - c.t * 1.6, c.k * BORD, 9, c.s - 2, c.x * .6, c.y * .75 + 2.2, 50] },
  ras: { duree: [3.5, 5], bas: true, f: c => [c.s - 14, c.x + c.k * 3, 6.4, c.s + 12, c.x, 3.2, 62] },
  heros: { duree: [3, 4.5], bas: true, f: c => [c.s + 16, c.x + c.k * (6 - c.t), 3.8, c.s - 1, c.x, 2.9, 0, 15] },
  geant: { duree: [3, 5], bas: true, f: c => [c.s + 25, c.x * .7 + c.k * (9 - c.t), 4.4, c.s, c.x, 4.6, 0, 20] },
  geantHaut: { duree: [3, 5], f: c => [c.s + 23, c.x * .5 + c.k * 9, 16.5, c.s, c.x, 4, 0, 21] },
  grue: { duree: [5, 7], f: c => { const u = doux(c.t / 5.5); return [c.s - 15 - 17 * u, c.x * .7 + c.k * 9 * (1 - u), 7 + 16 * u, c.s + 6 + 8 * u, c.x * .7, 2.5, 56 - 8 * u]; } },
  helico: { duree: [4.5, 6], f: c => [c.s - 27 + c.t * 2.4, c.k * (20 - c.t * 1.6), 31, c.s + 7, c.x * .4, 0, 42] },
  bord: { duree: [4, 9], fixe: 46, f: c => [c.s + 46, c.k * (HALF + 5.5), C.bumpers.some(b => abs(b.s - c.s - 20) < 30) ? 11 : 7.5, c.s + 2.5, c.x, 2.8, 0, max(16, c.n * .9 + 10)] },
  zoom: { duree: [4, 7], fixe: 84, f: c => [c.s + 84, c.k * 7, 12, c.s + 1.5, c.x * .8, 2.6, 0, max(16, c.n * .8 + 10)] },
  fourche: { duree: [4, 40], f: c => [c.s - 40, c.x * .3, 30, c.s + 17, c.x * .4, 2, 49] },
  // actions
  piegeDevant: { duree: [2.6, 6], fixe: 0, f: c => [c.o.b + 16, c.k * 10, 8.5, clamp(c.s + 1, c.o.a - 26, c.o.b + 3), c.x * .8, max(c.y, 0) * .6 + 2.4, 0, max(17, c.n + 10)] },
  piegeHaut: { duree: [2.6, 6], fixe: 0, f: c => [c.o.b + 15, c.k * 12, 17, clamp(c.s + 1, c.o.a - 26, c.o.b + 3), c.x * .8, max(c.y, 0) * .6 + 1.5, 0, max(18, c.n + 11)] },
  piegeDos: { duree: [2.6, 6], fixe: 0, f: c => [c.o.a - 21, c.k * 9, 10.5, clamp(c.s + 2, c.o.a - 10, c.o.b + 4), c.x * .8, max(c.y, 0) * .6 + 2.4, 0, max(17, c.n + 9)] },
  saut: { duree: [3, 6], fixe: 0, f: c => [(c.o.a + c.o.b) / 2 + 12, c.k * (HALF + 6), 6, c.s + 1.5, c.x, c.y * .92 + 2.4, 0, max(21, c.n + 10)] },
  proche: { duree: [2.4, 4], suit: 6, f: c => [c.s + 14, c.x + c.k * 8, 7.5, c.s, c.x, c.y * .8 + 2.2, 0, 14] },
  prochehaut: { duree: [2.4, 4], suit: 6, f: c => [c.s + 11, c.x * .6 + c.k * 7, 16, c.s, c.x, c.y * .8 + 1.8, 0, 15] },
  prochedos: { duree: [2.4, 4], suit: 6, f: c => [c.s - 14, c.x + c.k * 7, 8.5, c.s + 1, c.x, c.y * .8 + 2.2, 0, 15] },
  vide: { duree: [2.2, 3.4], fixe: 0, f: c => [c.s + 12, c.x * .5 + c.k * 7, 14, c.s, c.x, clamp(c.y, -11, 6) + 1.5, 0, 16] },
  dessus: { duree: [2.4, 5], suit: 5, f: c => [c.s - 13, c.x * .7 + c.k * 6, 21, c.s + 1, c.x, c.y * .7 + 1.5, 0, max(19, c.n + 12)] }, // le plan de secours : presque toujours dégagé
  duel: { duree: [3, 5], suit: 5, f: c => [c.s + 7 + c.n * .3, c.x * .4 + c.k * 16, 6.8, c.s, c.x, c.y * .8 + 2.6, 0, max(13, c.n * .95 + 7)] },
  duelDevant: { duree: [3, 5], suit: 5, f: c => [c.s + 17 + c.n * .5, c.x + c.k * 6, 9.5, c.s, c.x, c.y * .8 + 2.4, 0, max(14, c.n * .8 + 7)] },
  menace: { duree: [3.5, 5.5], f: c => [c.s - 17, c.x * .6 + c.k * 6, 9.5, c.s + 20, c.x * .3, 3, 58] },
  pluie: { duree: [3.5, 5.5], f: c => [c.s - 15, c.x * .5 + c.k * 7, 7.5, c.s + 13, c.x * .4, 8.5, 62] },
  boulet: { duree: [4, 6], autour: c => c.o.p.s, f: c => [c.o.p.s + 34, c.k * 9, 14.5, c.o.p.s + 6, c.o.p.x * .5, 3.5, 50] }, // la boule du temple vue de face, le peloton qui fuit devant
  bouletDos: { duree: [4, 6], autour: c => c.o.p.s, f: c => [c.o.p.s - 23, c.k * 7, 17, c.o.p.s + 12, c.o.p.x * .5, 3, 54] },
  zilla: { duree: [4, 6.5], f: c => [c.s - 30, c.x * .3 + c.k * 9, 17, c.s + 12, c.x * .2, 6.5, 60] },
  lieuFace: { duree: [3.5, 5.5], fixe: 0, f: c => [c.o.a + 26, c.k * 13, 13, c.o.a - 3, 0, 4, 54] },
  lieu: { duree: [3.5, 5.5], fixe: 0, f: c => [c.o.a - 27, c.k * 12, 14, c.o.a + 1, 0, 4.5, 52] },
  arrivee: { duree: [3, 60], fixe: 0, f: c => [C.LENGTH + 9.5, c.k * 12, 8.6, min(c.s + 1, C.LENGTH + 3), c.x * .8, 2.8, 0, max(17, c.n * .6 + 13)] },
};
/* Le recul : 1 = les plans tels qu'ils sont écrits ci-dessus, au plus près. Au-delà, la caméra s'éloigne du sujet, et l'objectif s'ouvre quand elle ne peut pas aller plus loin.
   Les plans serrés reculent en entier, ceux qui sont déjà larges presque pas : on voit plus de monde sans que les chats deviennent des fourmis. */
export const RECULS = { proche: 1, normale: 1.45, large: 1.9 };
function cadre(p, c, recul) {
  const l = p.f(c); if (recul === 1) return l; let [es, ex, ey, ls, lx, ly, a, taille] = l; const s0 = p.autour ? p.autour(c) : c.s, loin = (s, x, y) => hypot(s - s0, x - c.x, y - 2.4), d = loin(es, ex, ey), t = Math.tan(a / 2 / DEG);
  const m = 1 + (recul - 1) * clamp((44 - (taille || 2 * d * t)) / 22, .2, 1);
  if (p.fixe === undefined) { es = s0 + (es - s0) * m; if (abs(ex) <= HALF) ex = clamp(c.x + (ex - c.x) * m, -max(HALF - 2, abs(ex)), max(HALF - 2, abs(ex))); } else if (!p.fixe) es += sign(es - ls) * 11 * (m - 1);
  if (!(p.fixe > 0)) ey = p.bas ? min(9, 2.4 + (ey - 2.4) * m) : ey < 17 ? min(16.9, 2.4 + (ey - 2.4) * m) : ey * (1 + (m - 1) * .6); // sous 17, on passe encore sous l'arche de départ
  return [es, ex, ey, ls, lx, ly, a && min(66, 2 * atan(t * m * d / loin(es, ex, ey)) * DEG), taille && taille * m];
}
const RONDE = ['arriere', 'bord', 'ras', 'avant', 'helico', 'heros', 'arriere', 'zoom', 'cote', 'grue']; // les beaux plans, entre deux actions
const VEDETTE = ['heros', 'bord', 'proche', 'cote', 'avant'], ANCIENS = { arriere: 'arriere', avant: 'avant', cote: 'cote' };

/* ---------- Le commentaire ---------- */
const MOTS = {
  marteaux: ['n’a pas vu le marteau', 'prend le marteau de plein fouet', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous la presse'], trous: ['a raté la marche', 'saute… dans le vide', 'a oublié de sauter'],
  passerelles: ['tombe de la passerelle', 'n’a pas marché droit'], tremplin: ['rebondit trop court', 'rate son atterrissage'], portes: ['a choisi la mauvaise porte', 'embrasse la porte'], gants: ['se mange un gros coup de gant', 'est K.-O.'],
  barres: ['se fait rouler dessus', 'n’a pas sauté à temps'], moulins: ['se fait faucher', 'prend la barre dans les pattes'], dalles: ['passe à travers les dalles', 'n’a plus de sol sous les pattes'], vent: ['s’envole avec le vent'], montee: ['se fait renverser par un ballon', 'fait du bowling, côté quille'],
  requin: ['se fait croquer'], char: ['se fait rouler dessus par un char'], neige: ['devient un bonhomme de neige'], banane: ['glisse sur une peau de banane'], rocher: ['se fait aplatir par la boule du temple', 'n’a pas couru assez vite'], train: ['prend le train… en pleine figure', 'a voulu passer avant le train'], lait: ['boit la tasse… de lait', 'est emporté par le lait'], pied: ['passe sous la patte de Chat-Zilla', 'finit en galette de chat'], flaque: ['a chaud aux pattes'], boule: ['prend une boule sur la tête'], autre: ['mord la poussière'],
};
// Dans chaque monde, les obstacles ont une autre tête : on les appelle par leur nom.
const MOTS_MONDES = {
  ville: { marteaux: ['n’a pas vu le maillet', 'prend le maillet de plein fouet', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous le pop-corn'], moulins: ['se fait faucher', 'prend le sucre d’orge dans les pattes'], barres: ['se fait aplatir au rouleau à pâtisserie', 'n’a pas sauté à temps'], dalles: ['passe à travers la gaufre', 'n’a plus de gaufre sous les pattes'], montee: ['se fait renverser par un ballon de plage', 'fait du bowling, côté quille'], portes: ['a choisi la mauvaise cabine', 'embrasse la porte'] },
  volcan: { montee: ['se fait renverser par un rocher', 'fait du bowling, côté quille'], marteaux: ['n’a pas vu le rocher', 'prend le rocher de plein fouet', 'part en vol plané'], moulins: ['se fait faucher', 'prend le tronc dans les pattes'], presses: ['finit en crêpe', 'est tout plat', 'passe sous l’idole'] },
  banquise: { marteaux: ['n’a pas vu le bonhomme de neige', 'prend le bonhomme de neige de plein fouet', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous le glaçon'], moulins: ['se fait faucher', 'se prend un poisson congelé'], montee: ['se fait renverser par une boule de neige', 'fait du bowling, côté quille'], gants: ['se mange un gros coup de moufle', 'est K.-O.'], dalles: ['passe à travers la glace', 'n’a plus de glace sous les pattes'], vent: ['s’envole avec le blizzard'] },
  ocean: { marteaux: ['n’a pas vu l’ancre', 'prend l’ancre de plein fouet', 'part en vol plané'], presses: ['se fait croquer par le coffre', 'est tout plat', 'passe sous le coffre au trésor'], moulins: ['se fait faucher par la pieuvre', 'prend un tentacule dans les pattes'], barres: ['se fait rouler dessus par un mât', 'n’a pas sauté à temps'], montee: ['se fait renverser par une perle géante', 'fait du bowling, côté quille'], gants: ['se fait pincer par le crabe', 'est K.-O.'], vent: ['est emporté par le courant'] },
  manoir: { marteaux: ['n’a pas vu la citrouille', 'prend la citrouille de plein fouet', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous le piano'], moulins: ['se fait faucher', 'prend un os dans les pattes'], barres: ['se fait rouler dessus par un tonneau', 'n’a pas sauté à temps'], montee: ['se fait renverser par un œil géant', 'fait du bowling, côté quille'], gants: ['se prend une claque de zombie', 'est K.-O.'], dalles: ['passe à travers la trappe', 'n’a plus de plancher sous les pattes'] },
  espace: { marteaux: ['n’a pas vu le boulet', 'prend le boulet de plein fouet', 'part en orbite'], presses: ['finit en crêpe', 'est tout plat', 'passe sous le robot'], moulins: ['se fait faucher par le laser', 'prend le laser dans les pattes'], montee: ['se fait renverser par une planète', 'fait du bowling, côté quille'], gants: ['se mange un poing de robot', 'est K.-O.'], trous: ['a raté la marche', 'saute… dans l’espace', 'a oublié de sauter'] },
  jungle: { marteaux: ['se fait croquer par la plante', 'n’a pas vu la plante carnivore', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous le singe de pierre'], moulins: ['se fait faucher', 'prend un serpent dans les pattes'], barres: ['se fait rouler dessus par un bambou', 'n’a pas sauté à temps'], montee: ['se fait renverser par une noix de coco', 'fait du bowling, côté quille'], gants: ['se mange un poing de gorille', 'est K.-O.'], dalles: ['passe à travers les dalles du temple', 'n’a plus de dalle sous les pattes'], portes: ['a choisi le mauvais masque', 'embrasse la porte'] },
  bonbons: { marteaux: ['n’a pas vu le berlingot', 'prend le berlingot de plein fouet', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous le gros biscuit'], moulins: ['se fait faucher', 'prend une sucette dans les pattes'], barres: ['se fait rouler dessus par un réglisse', 'n’a pas sauté à temps'], montee: ['se fait renverser par une boule de gomme', 'fait du bowling, côté quille'], gants: ['se mange une guimauve', 'est K.-O.'], dalles: ['passe à travers la tablette', 'n’a plus de chocolat sous les pattes'], trous: ['a raté la marche', 'saute… dans le chocolat', 'a oublié de sauter'] },
  farwest: { marteaux: ['se fait sonner les cloches', 'n’a pas vu la cloche', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous le coffre-fort'], moulins: ['se fait faucher', 'prend une pioche dans les pattes'], barres: ['se fait rouler dessus par la dynamite', 'n’a pas sauté à temps'], montee: ['se fait renverser par un buisson qui roule', 'fait du bowling, côté quille'], gants: ['se mange un coup de sabot', 'est K.-O.'], trous: ['a raté la marche', 'saute… dans le canyon', 'a oublié de sauter'], portes: ['a choisi la mauvaise porte', 'embrasse la porte du saloon'] },
  cuisine: { marteaux: ['n’a pas vu la poêle', 'prend la poêle de plein fouet', 'part en vol plané'], presses: ['finit en crêpe', 'est tout plat', 'passe sous la cocotte'], moulins: ['se fait faucher', 'prend la cuillère en bois dans les pattes'], barres: ['se fait rouler dessus par une baguette', 'n’a pas sauté à temps'], montee: ['se fait renverser par une orange', 'fait du bowling, côté quille'], gants: ['se mange une tartine', 'est K.-O.'], dalles: ['passe à travers le biscuit', 'n’a plus de biscuit sous les pattes'], trous: ['a raté la marche', 'tombe de la nappe', 'a oublié de sauter'], portes: ['a choisi le mauvais placard', 'embrasse la porte'], tremplin: ['rebondit trop court', 'rate son atterrissage sur les crêpes'] },
  tokyo: { marteaux: ['n’a pas vu la lanterne', 'prend la lanterne de plein fouet', 'part en vol plané'], presses: ['finit en sushi', 'est tout plat', 'passe sous le nigiri'], moulins: ['se fait faucher', 'prend une baguette dans les pattes'], barres: ['se fait rouler dessus par des makis', 'n’a pas sauté à temps'], montee: ['se fait renverser par une bille de pachinko', 'fait du bowling, côté quille'], gants: ['se mange une canette', 'est K.-O.'], dalles: ['rate un pas de danse', 'passe à travers la piste de danse'], tremplin: ['rebondit trop court', 'rate le tambour'] },
};
const phrase = g => pick(MOTS_MONDES[C.def?.id]?.[g] || MOTS[g]);

export function creerRealisateur({ camera, commente = () => {}, ralenti = () => {} }) {
  const oeil = new THREE.Vector3(), regard = new THREE.Vector3(), c = { s: 0, x: 0, y: 0, v: 0, leve: 0, k: 1, t: 0, n: 0, o: { a: 0, b: 0 } };
  let race, temps = 0, plan = 'arriere', sujets = [], tete = true, action = null, fin = 0, debut = 0, coupe = true, pose = null, cache = 0, ronde = 0, cote = 1, force = 0, actions = [], suite = [], danger = 0, verif = 0, leader = null, tenu = 0, dernierMot = -9, dernierRalenti = -30, angle = 49, voie = 0, arrivee = false, dit = null, photo = false, recul = RECULS.normale, chrono = 0, choisi = null, dernier = {};
  const futur = {}, vus = new WeakSet(), antenne = new Map(), repere = new Map(), montres = new Map();
  const vivant = r => r && !r.place, nom = r => ({ name: r.name, color: r.color }), dire = (...mots) => { if (temps - dernierMot < 2.2) return; dernierMot = temps; commente(mots); };

  /* Qui mérite l'image : la tête, les joueurs du chat, et ceux qu'on n'a pas vus depuis longtemps */
  const poids = r => { const i = race.rangs.indexOf(r); return (i === 0 ? 3 : i < 3 ? 2 : i < 10 ? 1 : .4) + (r.bot ? 0 : .8) + min(1.6, (temps - (antenne.get(r) ?? temps - 8)) / 16); };
  const enjeu = r => { const i = race.rangs.indexOf(r); return i === 0 ? 8.3 : i < 3 ? 6.8 : 3.3 + poids(r) * .9; }; // l'importance d'une chute
  const proposer = a => { a.ne = temps; a.jusque ??= temps + .9; const b = a.cle && actions.find(q => q.cle === a.cle); if (b) Object.assign(b, a, { ne: b.ne }); else actions.push(a); };
  const lasse = a => a.score - (montres.has(a.type) ? 2.6 * exp((montres.get(a.type) - temps) / 11) : 0); // on ne montre pas dix fois de suite la même chose

  /* ---------- Repérer ---------- */
  function prevoir() { // les chats distraits que l'obstacle va avoir, dans une ou deux secondes
    const l = new Map();
    for (const r of race.runners) {
      if (r.place || !['run', 'air'].includes(r.mode) || r.giant > 0 || r.immune > .5) continue;
      for (const [f, p] of r.plans) {
        if (!f.genre || f.end < r.s) continue; const v = max(9, r.vs), t = (f.s - r.s) / v, o = f.objet; let q = 0, dans = t;
        if (f.genre === 'trous') q = p.ok ? 0 : .85; else if (f.genre === 'tremplin') { q = p.ok ? 0 : .95; dans = t + 1.6; }
        else if (f.genre === 'passerelles') q = p.ok ? 0 : .3; else if (f.genre === 'dalles') { q = r.vu.get(o) === false ? .5 : 0; dans = t + .8; }
        else if (f.genre === 'portes') q = o.doors[p.door]?.real || o.doors[p.door]?.opening ? 0 : .85;
        else if (f.genre === 'marteaux' && !p.sharp) { const d = o.s - r.s, u = d / v; dans = u; q = d > -1 && [-.12, 0, .12].some(e => abs(hammerAt(o, race.time + u + e).x - r.x) < 3.4) ? .8 : 0; }
        else if (f.genre === 'presses' && !p.sharp && abs(r.x - o.x) < 5) { const d = o.s - r.s; dans = d / v; for (let u = max(0, d - 3.5) / v; u < (d + 3.5) / v; u += .1) if (pressAt(o, race.time + u) < 2.6) { q = .8; break; } }
        else if (f.genre === 'gants') { const u = (o.s - r.s) / v, x = gloveAt(o, race.time + u); dans = u; if (u > 0 && o.side * x < HALF - 1 && o.side * r.x > o.side * x - 3 && gloveAt(o, race.time + u + .05) * o.side < x * o.side) q = .6; }
        if (q > .2 && dans > .3 && dans < 3) { const g = l.get(f) || { f, l: [], q: 0, t: 9 }; g.l.push(r); g.q = max(g.q, q / .85 * enjeu(r)); g.t = min(g.t, dans); l.set(f, g); }
      }
    }
    for (const g of l.values()) if (g.t < 2.1) { const { f } = g, a = f.s, b = f.genre === 'tremplin' || f.genre === 'trous' || f.genre === 'passerelles' ? f.end : f.s + 3; proposer({ cle: f, type: f.genre, sujets: g.l.slice(0, 6), o: { a, b }, score: min(8.8, g.q + (g.l.length - 1) * .7), dure: g.t + 2.1, jusque: temps + .3, plans: f.genre === 'tremplin' ? ['saut', 'piegeDevant'] : f.genre === 'portes' ? ['piegeDos', 'piegeHaut'] : f.genre === 'presses' ? ['piegeDos', 'piegeDevant', 'piegeHaut'] : ['piegeDevant', 'piegeDos', 'piegeHaut'] }); }
  }
  function observer() {
    race.rangs = race.order.filter(r => !r.place); const [un, deux] = race.rangs; if (!un) return;
    for (const p of race.props) if (!vus.has(p)) { vus.add(p); const { a, b } = p;
      if (p.kind === 'patte') proposer({ type: 'grab', sujets: [a, b], score: (p.rate ? 1.6 : 2.7) + (poids(a) + poids(b)) * .52, dure: 3, plans: ['duel', 'duelDevant', 'prochehaut'], mots: p.rate ? [nom(a), ' rate son grab sur ', nom(b)] : [nom(a), ' attrape ', nom(b), ' !'] });
      else if (p.kind === 'fantome') proposer({ type: 'fantome', sujets: [p.r], score: 9.5, dure: 4.6, plans: ['proche', 'prochehaut', 'prochedos'], jusque: temps + 2 });
      else if (p.kind === 'trou') proposer({ type: 'trou', sujets: [], o: { a: p.s, b: p.s }, score: 9, dure: 5.2, plans: ['lieu'], jusque: temps + 2 });
      else if (p.kind === 'gomme') proposer({ cle: 'gomme', type: 'gomme', sujets: [p.r], score: 8.6, dure: 5, plans: ['prochehaut', 'proche', 'prochedos'], jusque: temps + 2 });
      else if (p.kind === 'rocher') proposer({ type: 'rocher', sujets: [], o: { a: p.s, b: p.s, p }, score: 9.2, dure: 6, plans: ['boulet', 'bouletDos'], jusque: temps + 3 });
      else if (p.kind === 'pied') proposer({ type: 'pied', tete: true, sujets: [un], score: 9, dure: 6.5, plans: ['zilla', 'arriere'], jusque: temps + 2 });
      else if (p.kind === 'char' || p.kind === 'rails') proposer({ cle: p.kind, type: p.kind, sujets: [], o: { a: p.s, b: p.s }, score: 8.5, dure: 5.5, plans: ['lieu', 'lieuFace', 'menace'], jusque: temps + 2 });
      else if (['requin', 'neige', 'banane', 'lait'].includes(p.kind)) proposer({ cle: p.kind, type: p.kind, tete: true, sujets: [un], score: p.kind === 'banane' ? 6.5 : 8.5, dure: 4.5, plans: ['menace', 'arriere'], jusque: temps + 2 }); }
    if (race.meteors.some(m => !vus.has(m))) { const l = race.meteors.filter(m => !vus.has(m)); l.forEach(m => vus.add(m)); const s = l.reduce((a, m) => a + m.s, 0) / l.length, r = [...race.rangs].sort((a, b) => abs(a.s + 16 - s) - abs(b.s + 16 - s))[0]; proposer({ cle: 'pluie', type: 'pluie', sujets: [r], score: 8.5, dure: 5, plans: ['pluie', 'avant'], jusque: temps + 2 }); }
    for (const r of race.runners) { const g = r.giant > 0; if (g && !vus.has(r)) { vus.add(r); proposer({ type: 'geant', sujets: [r], score: 8.5, dure: 4.2, plans: ['geant', 'geantHaut'], jusque: temps + 2 }); } else if (!g) vus.delete(r); }
    // Les duels et les dépassements en tête
    if (un !== leader) { if (leader && tenu > 3 && temps > 6 && !race.finished) proposer({ type: 'tete', sujets: [un, leader].filter(vivant), score: 5.2, dure: 3.4, plans: ['duelDevant', 'duel', 'avant'], mots: [nom(un), ' prend la tête !'], jusque: temps + 1.5 }); leader = un; tenu = 0; }
    if (deux && race.finished < 3 && un.s - deux.s < 5 && un.s > 60) { if (temps - (repere.get('duel') ?? -99) > 16) { repere.set('duel', temps); proposer({ type: 'duel', sujets: [un, deux], score: 4 + (un.s > C.LENGTH * .8 ? 2 : 0), dure: 4, plans: ['duel', 'duelDevant'], mots: [nom(un), ' et ', nom(deux), ` se disputent la ${['première', 'deuxième', 'troisième'][race.finished]} place`], jusque: temps + 2 }); } }
  }
  /* Appelés par le jeu au moment du choc */
  function choc(r, genre) { if (!race || r.place) return; const prop = race.props.find(p => !['patte', 'rails', 'gomme'].includes(p.kind) && abs(p.s - r.s) < 6), g = genre === 'evenement' ? prop?.kind || 'boule' : genre; arrive(r, MOTS[g] ? g : 'autre', false); }
  function chute(r, genre) { if (race && !r.place) arrive(r, MOTS[genre] ? genre : 'autre', true); }
  const recents = [];
  function arrive(r, g, vide) {
    recents.push({ r, t: temps, s: r.s }); while (recents[0]?.t < temps - 1.6) recents.shift(); const pres = recents.filter(q => abs(q.s - r.s) < 22), a = action;
    if (voit(r)) { // on l'a en direct : on commente, et si c'est gros on ralentit
      const gros = pres.length >= 3 || r === race.rangs?.[0] || a?.sujets.includes(r) && a.score > 6; if (pres.length >= 3) dire(`${pres.length} chats au tapis !`); else dire(nom(r), ' ' + phrase(g));
      if (gros && temps - dernierRalenti > 15) { dernierRalenti = temps; ralenti(.75); } if (a && fin - temps < 1.5) fin = temps + 1.5; return;
    }
    if (pres.length >= 3) proposer({ cle: 'groupe', type: 'groupe', sujets: pres.map(q => q.r), score: 5 + pres.length * .5, dure: 2.8, plans: ['prochehaut', 'proche', 'prochedos'], jusque: temps + .5 });
    else proposer({ cle: r, type: vide ? 'vide' : 'choc', sujets: [r], score: enjeu(r) - (r === race.rangs?.[0] ? .3 : 1.6), dure: vide ? 2.2 : 2.6, plans: vide ? ['vide', 'prochehaut'] : ['proche', 'prochedos', 'prochehaut'], jusque: temps + .35, mots: [nom(r), ' ' + phrase(g)] });
  }
  const vedette = (r, mots) => { if (race && vivant(r)) proposer({ type: 'vedette', sujets: [r], score: 9.4, dure: 4.2, plans: VEDETTE, jusque: temps + 12, mots }); }; // un cadeau du chat : son chat passe à l'écran

  /* ---------- Cadrer ---------- */
  function sujet(dt) { // la position suivie, lissée mais sans retard
    let s, x, y = 0, n = 0; const l = sujets.filter(r => r.mode !== 'done' || !r.place), un = race.rangs[0];
    if (tete || !l.length && !action?.o) { const f = race.rangs.find(r => r.mode !== 'void') || un; if (!f) return false; const suivi = race.rangs[4]; s = min(suivi ? f.s - min(9, (f.s - suivi.s) * .5) : f.s, C.LENGTH + 6); x = f.x * .6; y = max(0, f.y) * .4; n = min(24, f.s - (race.rangs[2] || f).s); }
    else if (!l.length) { s = action.o.a; x = 0; }
    else { const a = min(...l.map(r => r.s)), b = max(...l.map(r => r.s)); s = l.length > 2 ? l.reduce((t, r) => t + r.s, 0) / l.length : (a + b) / 2; x = l.reduce((t, r) => t + r.x, 0) / l.length; y = l.reduce((t, r) => t + r.y, 0) / l.length; n = min(30, max(b - a, max(...l.map(r => r.x)) - min(...l.map(r => r.x)))); }
    if (coupe || !dt) { c.s = s; c.x = x; c.y = y; c.n = n; c.v = 12; c.vise = s; } else {
      const v = clamp((s - c.vise) / dt, -25, 32); c.vise = s; c.v += (v - c.v) * (1 - exp(-dt * 3)); c.s += c.v * dt; const k = 1 - exp(-dt * (PLANS[plan].suit || 3.6)); c.s += (s - c.s) * k; c.x += (x - c.x) * k; c.y += (y - c.y) * (1 - exp(-dt * 9)); c.n += (n - c.n) * k; }
    return true;
  }
  const choisirVoie = () => { const [r, ...l] = tete ? [] : sujets; voie = r && forkAt(r.s) && l.every(q => sign(q.x) === sign(r.x)) ? sign(r.x) || 1 : 0; }; // à la fourche, de quel côté sont ceux qu'on filme
  const poser = (out, s, x, y) => voie ? place(out, s, voie * max(.7, x * voie), y) : place(out, s, x, y, true);
  function passerAuDessus(dt) { // un chat juste devant l'objectif : la caméra s'élève au-dessus de lui
    let h = 0; for (const r of race.runners) { if (r.mode === 'void') continue; place(Q, r.s, r.x, r.y); const d = hypot(Q.x - oeil.x, Q.z - oeil.z), tete = Q.y + 5.4 * r.scale + 1.6; h = max(h, (tete - oeil.y + c.leve) * doux((10.5 - d) / 4.5)); }
    c.leve += (h - c.leve) * (dt ? 1 - exp(-dt * 5) : 1); }
  function cadrer(q) { // place l'œil et le regard, rend l'angle
    const [es, ex, ey, ls, lx, ly, a, taille] = cadre(PLANS[plan], c, recul); if (pose) oeil.copy(pose); else if (PLANS[plan].fixe !== undefined) poser(oeil, ecarter(es), ex, ey); else poser(oeil, es, ex, monter(es, voie ? 0 : ex, ey) + (q ? 0 : c.y * .4)); poser(regard, ls, lx, ly); if (!pose && c.leve > 0) oeil.y += c.leve;
    return a || clamp(2 * atan(taille / 2 / oeil.distanceTo(regard)) * DEG, 13, 66);
  }
  function essayer(nomPlan, k, court) { // ce plan est-il dégagé, maintenant et dans une seconde ?
    const p = PLANS[nomPlan], garde = [plan, c.k, c.t, pose]; plan = nomPlan; c.k = voie && (nomPlan === 'cote' || nomPlan === 'bord') ? voie : k; c.t = 0; pose = null; let ok = true; const f = cadre(p, c, recul), v = max(8, c.v);
    if (p.bas && !libre(f[0] - 2, f[0] + 2 + v * p.duree[0])) ok = false;
    if (p.fixe === undefined && f[2] < 14 && !sansMur(min(f[0], c.s), max(f[0], c.s) + v * p.duree[0], f[2])) ok = false; // un mur ou un gant passerait devant l'image
    if (p.fixe !== undefined && (C.winds.some(z => f[0] > z.a - 9 && f[0] < z.b + 9) && abs(f[1]) > HALF && f[2] < 12)) ok = false; // dans un ventilateur
    if (p.fixe && f[0] > C.LENGTH + 20) ok = false;
    if (nomPlan.startsWith('lieu') && !sansMur(min(f[0], c.o.a), max(f[0], c.o.a), 9)) ok = false; // des portes cacheraient l'événement
    if (ok) { cadrer(true); const v0 = versPiste(oeil); if (!voie && portiques.some(q => abs(q.s - v0.s) < q.ep + 1.5 && bouche(q, v0.x, v0.y))) ok = false; }
    if (ok) { const l = sujets.length && !tete ? sujets.slice(0, 3) : race.rangs.slice(0, 2); let vuS = 0; for (const r of l) { // l'œil avance avec le sujet, ou reste posé
      let n = 0; for (const t of court ? [0, .4, .9, 1.5] : [0, .5, 1, 1.7, 2.5, 3.3]) { if (p.fixe === undefined) { const [es, ex, ey] = cadre(p, Object.assign(futur, c, { s: c.s + v * t, t }), recul); poser(oeil, es, ex, monter(es, voie ? 0 : ex, ey)); } if (r.y > -4 && vue(oeil, poserSujet(Q, r, r.mode === 'down' ? 0 : v * t))) n++; else if (!t) break; }
      if (n >= (court ? 3 : 5)) vuS++; } if (l.length && !vuS && !(action?.o && !action.sujets.length)) ok = false; if (p.fixe === undefined) cadrer(true); }
    if (!ok) [plan, c.k, c.t, pose] = garde; else if (p.fixe !== undefined) pose = oeil.clone(); return ok;
  }
  const poserSujet = (out, r, d) => place(out, r.s + d, r.x, max(r.y, 0) + 2.4);
  function couper(plans, l, enTete, a) { // si aucun plan ne montre l'action, on ne change rien
    const avant = [plan, sujets, tete, action, voie, pose, coupe, angle, { ...c }];
    sujets = l; tete = enTete; action = a; coupe = true; const r = l[0] || race.rangs[0], g = r && forkAt(r.s); choisirVoie(); c.o = a?.o || c.o; sujet(0);
    if (g && !voie) plans = ['fourche']; // à la fourche, on prend de la hauteur pour voir les deux chemins
    let bon = false; for (const p of a?.sujets.length && !a.tete ? [...plans, 'dessus'] : plans) for (const k of [cote, -cote]) if (!bon && essayer(p, k, !!a)) { bon = true; cote = k; }
    if (!bon) { if (a) { let k; [plan, sujets, tete, action, voie, pose, coupe, angle, k] = avant; Object.assign(c, k); return false; } if (avant[0] === 'arriere' && avant[2] && enTete && !g) { let k; [plan, sujets, tete, action, voie, pose, coupe, angle, k] = avant; Object.assign(c, k); fin = temps + 2; cache = 0; return true; } plan = g ? 'fourche' : 'arriere'; pose = null; c.k = cote; }
    c.t = 0; debut = temps; c.leve = 0; cadrer(); passerAuDessus(0); if (temps - dernierMot > .9) commente(null); const [d0, d1] = PLANS[plan].duree; fin = temps + (a ? clamp(a.dure + .4, d0, 7) : d0 + .8 + Math.random() * (d1 - d0)); cache = 0; angle = cadrer(); return true;
  }
  const dedans = s => C.forks.some(g => s > g.a + 42 && s < g.b - 30);
  function tournerLaRonde(suivi) { // pas d'action : un beau plan, surtout sur la tête, parfois sur ceux qu'on voit peu
    const l = [], n = RONDE.length; for (let i = 0; i < n; i++) l.push(RONDE[(ronde + i) % n]); const avantDernier = plan; const ordre = l.filter(p => p !== avantDernier); ronde++;
    if (suivi) return couper([...VEDETTE, 'arriere', 'ras'].slice(ronde % 4).filter(p => p !== avantDernier).concat('arriere'), [suivi], false, null);
    const un = race.rangs[0]; if (dedans(un.s) && couper(ronde % 2 ? ['avant', 'proche', 'dessus', 'prochedos'] : ['prochedos', 'proche', 'dessus', 'avant'], [un], false, null) && plan !== 'fourche') return; // le chemin est choisi : on suit le premier sur sa voie
    if (race.rangs.length > 5 && ronde % 4 === 0) { // du temps d'antenne pour les autres
      const r = race.rangs.slice(3).filter(r => r.mode === 'run').sort((a, b) => (antenne.get(a) ?? -1) - (antenne.get(b) ?? -1) + (a.bot ? 6 : 0) - (b.bot ? 6 : 0))[0];
      if (r && !forkAt(r.s)) { if (couper(['proche', 'avant', 'bord', 'cote'], [r], false, null) && plan !== 'arriere') { dit = [nom(r), `, ${race.rangs.indexOf(r) + race.finished + 1}e pour l’instant`]; return; } }
    }
    couper(ordre, [], true, null);
  }
  const voit = r => { place(P, r.s, r.x, r.y + 2).project(camera); if (P.z > 1 || abs(P.x) > .94 || abs(P.y) > .94) return false; const d = place(Q, r.s, r.x, r.y + 2).distanceTo(camera.position); return 4.2 / (2 * d * Math.tan(camera.fov / 2 / DEG)) > .045; };

  return {
    oeil, regard, choc, chute, vedette, voit, vue: r => vue(camera.position, poserSujet(Q, r, 0)),
    get angle() { return angle; }, get s() { return c.s; }, get plan() { return plan; }, get action() { return action; }, get coupe() { return coupe; }, get recul() { return recul; }, set recul(v) { recul = v; },
    demarrer(r, idoles) { race = r; relever(idoles); temps = 0; actions = []; action = null; sujets = []; tete = true; leader = null; tenu = 0; ronde = 0; force = 0; arrivee = photo = false; dernierMot = -9; dernierRalenti = -30; dit = null; antenne.clear(); repere.clear(); montres.clear(); recents.length = 0; race.rangs = race.order; chrono = race.time; cote = Math.random() < .5 ? 1 : -1; couper(['arriere'], [], true, null); fin = 5.5; },
    forcer(nomPlan, duree) { force = duree; action = null; sujets = []; tete = true; voie = 0; plan = ANCIENS[nomPlan] || nomPlan; pose = null; coupe = true; c.k = nomPlan === 'avant' ? -1 : 1; debut = temps; c.t = 0; fin = temps + duree; },
    filmer(dt, suivi) { // à chaque image
      coupe = false; if (!race) return; const saut = race.time - chrono > dt + .5; chrono = race.time; temps += dt; tenu += dt; c.t += dt; observer(); if (!race.rangs.length) return; // tous arrivés : l'image ne bouge plus
      if (saut) { if (force > 0) { coupe = true; sujet(0); pose = null; angle = cadrer(); } else { arrivee = false; tournerLaRonde(suivi); } } // l'image s'était arrêtée : on repart d'un plan neuf
      else if (suivi !== choisi && !(force > 0)) { arrivee = false; tournerLaRonde(suivi); } choisi = suivi; // un joueur choisi dans le classement : on y va tout de suite
      if ((verif -= dt) <= 0) { verif = .25; for (const r of race.runners) if (!r.place && voit(r)) antenne.set(r, temps); }
      if ((danger -= dt) <= 0) { danger = .15; prevoir(); }
      actions = actions.filter(a => a.jusque > temps && (!a.sujets.length || a.sujets.some(vivant)));
      if (force > 0) { force -= dt; actions = []; } else {
        const age = temps - debut, un = race.rangs[0], final = un && un.s > C.LENGTH - (race.finished ? 80 : 62) && race.finished < 3;
        // la ligne d'arrivée passe avant tout le reste
        if (final && !arrivee && !suivi) { arrivee = true; if (!couper(['arrivee'], race.rangs.slice(0, 3).filter(r => r.s > un.s - 22), false, { type: 'arrivee', sujets: [], o: { a: C.LENGTH, b: C.LENGTH }, score: 99, dure: 60 })) arrivee = false; }
        else if (arrivee) { if (final) sujets = race.rangs.slice(0, 3).filter(r => r.s > un.s - 22); else if (!(un && un.s > C.LENGTH - 40) && age > 3) { arrivee = false; fin = 0; } else if (un?.s > C.LENGTH - 30) sujets = [un]; }
        if (arrivee) { if (!photo && un && un.s > C.LENGTH - 6 && !race.finished) { photo = true; ralenti(1.5); } }
        else {
          const seuil = action ? (age > 2.4 ? action.score + 2.6 : 99) : age < 2.4 ? 99 : age < 4 ? 7.8 : 7.2 - 3.4 * doux((age - 4) / 4), a = !suivi && actions.sort((p, q) => lasse(q) - lasse(p))[0];
          let fait = false; if (a && lasse(a) > seuil) for (const q of actions.slice(0, 3)) if (lasse(q) > seuil && couper(q.plans, q.sujets.filter(vivant).slice(0, 6), !!q.tete, q)) { fait = true; actions = actions.filter(z => z !== q); montres.set(q.type, temps); dit = q.mots; break; }
          if (!fait) {
            const seul = !tete && sujets.length === 1 ? sujets[0] : null, parti = seul && seul === dernier.r && abs(seul.s - dernier.s) > 9, voieAvant = voie; dernier = { r: seul, s: seul?.s }; choisirVoie(); // un chat remis en piste ailleurs, ou qui choisit son chemin
            const p = PLANS[plan], e = versPiste(oeil); // le plan est-il encore bon ?
            const bouge = p.fixe === undefined; if (!vueOk()) cache += dt; else cache = max(0, cache - dt * 2);
            const passe = p.fixe > 0 && c.s > e.s + 20, mur = p.bas && bouge && encombre.some(([u]) => u - e.s > 0 && u - e.s < 3 + c.v * .3), fourche = plan === 'fourche' ? !forkAt(c.s) && !forkAt(c.s + 30) || age > 4 && dedans(race.rangs[0].s) : tete && !action && forkAt(c.s + 18);
            if (plan !== 'fourche' && (temps > fin || cache > .7) || passe || mur || fourche || parti || voie && !voieAvant && !action || !tete && !action?.o && !sujets.some(vivant)) tournerLaRonde(suivi);
          }
        }
      }
      if (!coupe) { choisirVoie(); sujet(dt); passerAuDessus(dt); const a = cadrer(); angle += (a - angle) * (1 - exp(-dt * 5)); }
      if (dit && temps - debut > .35 && (action?.type !== 'vedette' || temps - dernierMot >= 2.2)) { // merci à quelqu'un : la phrase attend son tour au lieu de sauter
        dire(...dit); dit = null; }
    },
  };
  function vueOk() { if (action?.o && !sujets.length) return true; const l = tete || !sujets.length ? race.rangs.slice(0, 1) : sujets.filter(vivant).slice(0, 2); return !l.length || l.some(r => r.mode === 'void' || r.mode === 'held' || vue(oeil, poserSujet(Q, r, 0))); }
}
