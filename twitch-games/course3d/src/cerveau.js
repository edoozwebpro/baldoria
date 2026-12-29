// Le cerveau des chats : chacun regarde 36 unités devant lui et cherche le meilleur chemin sur une grille,
// en prévoyant où sera chaque obstacle quand il y arrivera. Ses réglages viennent de l'entraînement (savoir.js).
import { C, HALF, LANES, TILE, TILE_FALL, TILE_BACK, forkAt, WAY, windAt, pressAt, hammerAt } from './circuits.js';
import SAVOIR from './savoir.js';

const { min, max, abs, floor, ceil, hypot, sin, sign, random } = Math;
const COLS = 16, RANGS = 12, PAS = 3, X = Array.from({ length: COLS }, (_, j) => -15 + j * 2), cout = new Float32Array(COLS * RANGS), total = new Float32Array(COLS * (RANGS + 1)), choix = new Int8Array(COLS * RANGS);
export const savoir = { ...SAVOIR };
// Chance de voir venir chaque piège à temps. C'est là-dessus que joue l'équilibrage : un chat trop attentif ne tombe jamais, et on s'ennuie.
export const ATTENTION = { trous: .82, passerelles: .75, moulins: .93, marteaux: .8, montee: .94, champignons: .6, barres: .9, gants: .8, dalles: .93, presses: .7, tremplin: .86, vent: .78, tapis: .4, evenement: .58 };
export const attention = { ...ATTENTION };
export const attentif = (r, genre) => random() < min(.99, attention[genre] + r.help * .05); // ceux qui viennent de tomber font plus attention
export function voit(r, o, genre) { let k = r.vu.get(o); if (k === undefined) r.vu.set(o, k = attentif(r, genre)); return k; }

export function chemin(race, r) {
  const th = r.savoir, vs = max(8, r.vs), t = race.time, s0 = r.s + 1.5, end = s0 + RANGS * PAS, near = (o, m = 3) => o.s > r.s - m && o.s < end + m;
  for (let k = 0; k < RANGS; k++) { const s = s0 + k * PAS, fork = r.way && forkAt(s), wind = windAt(s); for (let j = 0; j < COLS; j++) { const x = X[j]; cout[k * COLS + j] = th.ligne * (x - r.ligne) ** 2 + (fork && x * r.way < 4 ? 99 : 0) + (wind && abs(x) > 9 ? th.bord * (abs(x) - 8) : 0); } }
  // Un disque ou un rectangle à éviter (ou à viser, si le prix est négatif)
  const disque = (s, x, R, prix) => { const a = max(0, floor((s - R - 1.5 - s0) / PAS)), b = min(RANGS - 1, ceil((s + R + 1.5 - s0) / PAS)); for (let k = a; k <= b; k++) for (let j = 0; j < COLS; j++) { const d = hypot(max(0, abs(s0 + k * PAS - s) - 1.5), X[j] - x); if (d < R) cout[k * COLS + j] += prix; else if (d < R + 1.6) cout[k * COLS + j] += prix * .2; } };
  const bloc = (s, x, ls, lx, prix) => { const a = max(0, floor((s - ls - s0) / PAS + .5)), b = min(RANGS - 1, floor((s + ls - s0) / PAS + .5)); for (let k = a; k <= b; k++) for (let j = 0; j < COLS; j++) if (abs(X[j] - x) < lx) cout[k * COLS + j] += prix; };
  const arrive = s => max(0, s - r.s) / vs, m = th.marge;
  for (const b of C.bumpers) if (near(b) && voit(r, b, 'champignons')) disque(b.s, b.x, b.r + 1.4 + m, 6);
  for (const h of C.hills) if (r.s > h.a - 6 && r.s < h.b) for (const b of h.balls) if (b.s > r.s && b.s < r.s + 60 && voit(r, b, 'montee')) disque(r.s + (b.s - r.s) * vs / (vs + b.v), b.x, b.r + 1.1 + m, 8);
  for (const q of C.presses) if (near(q) && voit(r, q, 'presses')) { const a = arrive(q.s - 4); if (min(pressAt(q, t + a), pressAt(q, t + a + .35), pressAt(q, t + a + .7)) < 3.8) bloc(q.s, q.x, 4, 5.6, 3); }
  for (const h of C.hammers) if (near(h) && voit(r, h, 'marteaux')) disque(h.s, hammerAt(h, t + arrive(h.s)).x, HAMMER_R + m, 2.5);
  for (const g of C.gloves) if (near(g) && voit(r, g, 'gants')) for (let j = 0; j < COLS; j++) if (X[j] * g.side > (g.reach ? 4 : -2)) { const k = floor((g.s - s0) / PAS + .5); if (k >= 0 && k < RANGS) cout[k * COLS + j] += .7 + (X[j] * g.side + 2) * .06; }
  for (const z of C.tiles) if (z.b > r.s && z.a < end && voit(r, z, 'dalles')) for (let row = max(0, floor((r.s - z.a) / TILE.size)); row < TILE.rows; row++) { const s = z.a + (row + .5) * TILE.size; if (s > end) break; const a = arrive(s - 2); for (let i = 0; i < TILE.cols; i++) { const c = z.cells[row * TILE.cols + i]; if (c.t && c.t + a > TILE_FALL * .55 && c.t + a < TILE_BACK + .15) bloc(s, -HALF + (i + .5) * HALF * 2 / TILE.cols, 3, HALF / TILE.cols + .4, 7); } }
  for (const b of C.belts) if (b.b > r.s && b.a < end && voit(r, b, 'tapis')) for (let k = 0; k < RANGS; k++) { const s = s0 + k * PAS; if (s > b.a && s < b.b) for (let j = 0; j < COLS; j++) cout[k * COLS + j] -= .12 * b.lanes[floor((X[j] + HALF) / (HALF * 2 / LANES))]; }
  for (const p of C.pads) if (near(p) && (r.envie.get(p) ?? r.envie.set(p, random() < .35).get(p))) bloc(p.s, p.x, p.l, p.w + .6, -th.elan);
  for (const p of race.props) {
    if (p.kind === 'banane' || p.kind === 'flaque') { if (near(p) && voit(r, p, 'evenement')) disque(p.s, p.x, (p.kind === 'banane' ? 1.7 : 2.7) + m * .7, 5); }
    else if ((p.kind === 'neige' || p.kind === 'requin') && p.s > r.s - 2 && p.s < r.s + 80 && voit(r, p, 'evenement')) { const a = (p.s - r.s) / (vs + p.v); disque(r.s + a * vs, p.kind === 'requin' ? p.x0 + sin((p.t + a) * 1.9) * 5 : p.x, (p.kind === 'requin' ? 3.8 : p.r + 1) + m, 8); }
    else if (p.kind === 'rocher' && p.s < r.s && p.s > r.s - 60 && voit(r, p, 'evenement')) { const a = (r.s - p.s) / max(4, p.v - vs), x = forkAt(r.s + a * vs) ? p.c * WAY : 7.5 * sin((p.t + a) * .8 + p.a); if (a < 2.6) disque(r.s + a * vs, x, 5.6 + m, 8); }
    else if (p.kind === 'pied' && p.n && !p.pose && near(p, 6) && voit(r, p.cle, 'evenement')) disque(p.s, p.x, 5.4 + m, 7);
    else if ((p.kind === 'char' || p.kind === 'train') && near(p, 5) && voit(r, p, 'evenement')) bloc(p.s, p.x + p.v * arrive(p.s), 5, 6, 5);
  }
  for (const q of race.meteors) if (near(q) && q.t > 0 && abs(arrive(q.s) - q.t) < .45 && voit(r, q, 'evenement')) disque(q.s, q.x, q.r + 1.3 + m, 6);
  for (const o of race.proches(r)) { const d = o.s - r.s; if (o !== r && d > 1 && d < 10 && o.vs < r.vs + 1 && o.way === r.way) bloc(o.s + 2, o.x, 2, 2, th.foule); } // on dépasse par l'extérieur
  // Du fond vers le chat : pour chaque case, le chemin le moins cher jusqu'au bout
  total.fill(0, RANGS * COLS);
  for (let k = RANGS - 1; k >= 0; k--) for (let j = 0; j < COLS; j++) {
    let best = total[(k + 1) * COLS + j], c = 0; if (j && total[(k + 1) * COLS + j - 1] + th.virer < best) { best = total[(k + 1) * COLS + j - 1] + th.virer; c = -1; } if (j < COLS - 1 && total[(k + 1) * COLS + j + 1] + th.virer < best) { best = total[(k + 1) * COLS + j + 1] + th.virer; c = 1; }
    total[k * COLS + j] = cout[k * COLS + j] + best; choix[k * COLS + j] = c;
  }
  let j = max(0, min(COLS - 1, floor((r.x + 16) / 2))), first = j, best = 1e9; for (const d of [0, -1, 1]) { const q = first + d; if (q >= 0 && q < COLS && total[q] + abs(d) * th.virer < best) { best = total[q] + abs(d) * th.virer; j = q; } }
  const from = j; for (let k = 0; k < max(1, Math.round(th.regard)); k++) j += choix[k * COLS + j];
  return j === first && from === first ? r.x + (X[j] - r.x) * .3 : X[j];
}
const HAMMER_R = 4.2;
