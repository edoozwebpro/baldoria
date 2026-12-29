// Le Far West : un canyon de grès rouge, des mesas, des villages perchés, des cactus et un train qui longe la course sur son viaduc.
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { rnd, pick, scatter, cyl } from './style.js';
import { rockery, rockMaterial, settle, plants, mist } from './nature.js';
import { Forge, matiere, bloc, tronc, tailler, facettes, profil, plaque, tuyau, une } from './forge.js';
import { canvas, FONT, blob } from './style.js';
import { WAGONS, matiereEvt } from './evenements.js';
import { T } from './images.js';
import CELLS from '../images/farwest.json';

const { sin, cos, PI, abs, floor, max, min, hypot, atan2 } = Math, V = new THREE.Vector3(), W = new THREE.Vector3(), LOW = -36, middle = z => frame(z).cx, beside = i => (i % 2 ? 1 : -1), VOIE = 74; // le viaduc suit la piste à cette distance
const lisse = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Le fond du canyon, puis deux gradins de falaise de chaque côté
const ground = (x, z) => { const q = x > middle(z) ? 1 : -1, d = abs(x - middle(z)) + 16 * sin(z * .017 + q * 2) + 8 * sin(z * .047 + q); return LOW + 1.6 * sin(x * .05 + z * .03) * cos(z * .045) + 17 * lisse(118, 132, d) + 26 * lisse(176, 194, d) + 34 * lisse(250, 275, d); };
const GRES = `float strate = texture2D(roche, vec2(vWater.y * .043 + (rv - .5) * .35, .37)).r, fil = texture2D(roche, vec2(vWater.y * .17 + (rv - .5) * .5, .71)).r; vec3 gres = mix(vec3(.36, .085, .032), vec3(.80, .34, .145), smoothstep(.28, .72, strate)); gres = mix(gres, vec3(.88, .56, .34), smoothstep(.62, .74, fil) * .55); gres *= (.42 + 1.05 * rd) * (1. - .35 * smoothstep(.55, .75, texture2D(roche, vec2(vWater.x + vWater.z, vWater.y * .12) * .045).r));`;
const SABLE = 'vec3 sab = mix(vec3(.55, .245, .105), vec3(.78, .42, .205), rv) * (.62 + .62 * rd);', HAUT = 'float upw = inverseTransformDirection(normalize(vNormal), viewMatrix).y;';
const rockMat = rockMaterial(`${GRES} ${SABLE} ${HAUT} diffuseColor.rgb = mix(gres * (.55 + 1.1 * dot(diffuseColor.rgb, vec3(.5))), sab, smoothstep(.72, .95, upw + (rd - .5) * .3));`, { force: 0 }), falaise = rockMaterial(`${GRES} ${SABLE} ${HAUT} diffuseColor.rgb = mix(gres, sab, smoothstep(.70, .90, upw + (rd - .5) * .2)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.21, .19, .07), smoothstep(.70, .76, texture2D(roche, vWater.xz * .11).r) * step(.85, upw) * .55);`, { force: 0 });
falaise.map = falaise.normalMap = null;

function mesa(seed, talus = .42) { // une butte : un pied d'éboulis, puis une falaise ravinée. Hauteur 1, rayon 1 au sommet
  const A = 44, P = [[1.75, 0], [1.5, .1], [1.28, talus * .55], [1.12, talus], [1.02, talus + .03], [1.0, .62], [.985, .8], [.97, .93], [.93, .985], [.8, 1], [0, 1.01]], g = new THREE.CylinderGeometry(1, 1, 1, A, P.length - 1, true), p = g.attributes.position;
  P.forEach(([r, y], j) => { for (let i = 0; i <= A; i++) { const a = i / A * PI * 2, n = 1 + .13 * sin(a * 2 + seed) + .08 * sin(a * 5 + seed * 2) + (.05 * sin(a * 13 + seed * 3) + .035 * sin(a * 21 + seed)) * (y > talus ? 1 : .4); p.setXYZ(j * (A + 1) + i, sin(a) * r * n, y + (y > .1 && y < .98 ? .012 * sin(a * 7 + y * 9 + seed) : 0), cos(a) * r * n); } }); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); return g;
}
export const saguaro = (bras, seed = 0) => { // un cactus candélabre, côtelé
  const k = new Forge(), tige = (pts, r) => { const g = tuyau(pts, 1, 16, 12), p = g.attributes.position, n = g.attributes.normal, c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), w = 17; for (let j = 0; j <= 12; j++) { const o = c.getPointAt(j / 12), q = r * (j > 10 ? (j === 11 ? .82 : .3) : 1); for (let i = 0; i < w; i++) { const t = j * w + i, f = q * (i % 2 ? .82 : 1.08); p.setXYZ(t, o.x + (p.getX(t) - o.x) * f, o.y + (p.getY(t) - o.y) * f, o.z + (p.getZ(t) - o.z) * f); } } g.computeVertexNormals(); k.add(g, (x, y, z, i) => (i * 7 % 5 ? '#4f7d3a' : '#5d8d44'), [], [], 1, .5); };
  tige([[0, -.6, 0], [0, 4, 0], [.06, 8, 0], [0, 10, 0]], .82); for (const [a, y, h] of bras) { const x = sin(a + seed), z = cos(a + seed); tige([[x * .4, y, z * .4], [x * 1.9, y + .1, z * 1.9], [x * 2.35, y + 1.1, z * 2.35], [x * 2.4, y + h, z * 2.4]], .56); } for (const [x, y] of [[.15, 10.1], [-.25, 10]]) k.add(blob, '#ff8fb0', [x, y, 0], [], .24, .5); return k.fin();
};

/* ---------- Le village ---------- */
const BOIS = ['#a87a4c', '#94683e', '#b98c5c'], ROUGE = '#a33a26', CREME = '#ecd9ae', NUIT = '#2a1c18', LAMPE = '#ffd080';
function facade(k, x, w, h, d, c, toit) { // une maison de bois à fausse façade
  k.add(bloc(w, h, d, .12), c, [x, h / 2, 0]); for (let y = .9; y < h; y += 1.1) k.add(bloc(w + .12, .1, d + .12, .02), '#6d4a2c', [x, y, 0], [], 1, .5); k.add(plaque([[-w / 2 - .3, 0], [w / 2 + .3, 0], [w / 2 + .3, 3], [w / 4, 3], [w / 4, 4.3], [-w / 4, 4.3], [-w / 4, 3], [-w / 2 - .3, 3]], .5, .08), toit, [x, h, d / 2 - .2]); k.add(bloc(w + 1, .35, .9, .08), CREME, [x, h + 3.1, d / 2 - .1]);
  k.add(bloc(w + .8, .3, 4.4, .06), BOIS[1], [x, .15, d / 2 + 2]); k.add(bloc(w + .9, .26, 4.6, .06), '#7a4a30', [x, 4.9, d / 2 + 2], [.09, 0, 0]); for (let i = 0; i < 4; i++) k.add(cyl(.16, .16, 4.8, 6), CREME, [x - w / 2 + i * w / 3, 2.5, d / 2 + 3.9]);
  for (const e of [-1, 1]) for (const y of h > 9 ? [2.6, 8] : [2.6]) { k.add(bloc(1.9, 2.3, .2, .05), CREME, [x + e * w * .3, y, d / 2 + .02], [], 1, .5); k.add(bloc(1.45, 1.85, .24, .04), LAMPE, [x + e * w * .3, y, d / 2 + .05], [], 1, 2); k.add(bloc(1.5, .12, .3, .02), CREME, [x + e * w * .3, y, d / 2 + .1], [], 1, .5); k.add(bloc(.12, 1.9, .3, .02), CREME, [x + e * w * .3, y, d / 2 + .1], [], 1, .5); } k.add(bloc(2.1, 3.3, .2, .04), NUIT, [x, 1.9, d / 2 + .03], [], 1, .5);
}
const saloon = une(() => { const k = new Forge(); facade(k, 0, 15, 10, 10, BOIS[0], ROUGE); for (const e of [-1, 1]) { k.add(plaque([[-.95, 0], [.95, 0], [.95, 1.7], [0, 2], [-.95, 1.7]], .14, .03), ROUGE, [e * .98, 1.1, 5.35], [0, e * .5, 0]); k.add(cyl(.9, .9, 1.9, 12), '#8a5a30', [e * 6, 1.2, 8], [], 1, .5); for (const y of [.7, 1.7]) k.add(new THREE.TorusGeometry(.92, .08, 5, 14).rotateX(PI / 2), '#4a4a50', [e * 6, y, 8], [], 1, 1.25); } k.add(bloc(15.6, .25, 4, .05), BOIS[2], [0, 5.4, 7]); for (let i = 0; i < 16; i++) k.add(cyl(.08, .08, 1.2, 5), CREME, [-7.4 + i * .99, 6.1, 8.8]); k.add(bloc(15.4, .16, .2, .03), CREME, [0, 6.8, 8.8]); return k.fin(); });
const rue = une(() => { const k = new Forge(); facade(k, -8, 12, 7, 9, '#8fa39a', '#5d766e'); facade(k, 8, 13, 8, 9, '#c9a06a', '#7a4a30'); k.add(tailler(cyl(1, 1, 2.6, 10), .02), '#8a5a30', [0, 1.3, 6], [], 1, .5); return k.fin(); });
const chateau = une(() => { // un château d'eau
  const k = new Forge(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(cyl(.3, .42, 14, 6), BOIS[1], [x * 3, 7, z * 3], [-z * .06, 0, x * .06]); for (const y of [4, 9]) for (let i = 0; i < 4; i++) k.add(bloc(7.4, .35, .3, .04), BOIS[2], [sin(i * PI / 2) * 3, y, cos(i * PI / 2) * 3], [0, i * PI / 2, i % 2 ? .6 : -.6]); k.add(cyl(4.6, 4.6, .5, 14), BOIS[0], [0, 14, 0]); const g = cyl(4, 4.1, 6.4, 18); k.add(g, (x, y, z) => (floor((atan2(z, x) + PI) / PI * 9) % 2 ? '#a5764a' : '#8f623a'), [0, 17.4, 0]); for (const y of [15.2, 17.4, 19.6]) k.add(new THREE.TorusGeometry(4.12, .12, 5, 22).rotateX(PI / 2), '#4a4a50', [0, y, 0], [], 1, 1.25); k.add(facettes(new THREE.ConeGeometry(4.9, 3, 14)), ROUGE, [0, 22.1, 0]); k.add(tuyau([[3.6, 15.4, 0], [6, 14.6, 0], [6.6, 12, 0]], .35, 7, 6), '#4a4a50', [], [], 1, 1.25); return k.fin();
});
const eolienne = une(() => { const k = new Forge(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(cyl(.14, .2, 20, 5), '#8d8478', [x * 1.4, 10, z * 1.4], [-z * .065, 0, x * .065]); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const w = 2.5 - i * .32; k.add(bloc(w * 1.6, .14, .14, .02), '#8d8478', [sin(j * PI / 2) * w * .74, 2 + i * 3.1, cos(j * PI / 2) * w * .74], [0, j * PI / 2, (i + j) % 2 ? .7 : -.7]); } k.add(plaque([[0, -.2], [4, -1.3], [4.4, 0], [4, 1.3], [0, .2]], .12, .03), ROUGE, [0, 20.4, -.3], [0, PI / 2, 0]); return k.fin(); });
export const helice = une(() => { const k = new Forge(); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.add(plaque([[-.22, 1], [.22, 1], [.62, 4.2], [-.62, 4.2]], .08, .02), i % 2 ? '#d9d2c4' : ROUGE, [0, 0, 0], [0, 0, a], 1, 1); } for (const r of [1, 3.4]) k.add(new THREE.TorusGeometry(r, .07, 5, 30), '#6a6460', [0, 0, 0], [], 1, 1.25); k.add(blob, '#e9b23a', [0, 0, .1], [], [.6, .6, .3], 1.25); return k.fin(); });
const panneau = (texte, w, fond) => new THREE.Mesh(new THREE.PlaneGeometry(w, w * .2), new THREE.MeshStandardMaterial({ roughness: .8, map: canvas(640, 128, (c, X, Y) => { c.fillStyle = fond; c.fillRect(0, 0, X, Y); c.strokeStyle = '#ecd9ae'; c.lineWidth = 7; c.strokeRect(9, 9, X - 18, Y - 18); c.font = `800 78px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe9b8'; c.fillText(texte, X / 2, Y / 2 + 5, X - 60); }) }));

export function farwest(scene) {
  const bois = matiere({ etire: [1, 1, 1], taille: .16, bosse: .4, rugueux: .9 }), L = C.LENGTH + 1500, land = new THREE.PlaneGeometry(1300, L, 130, 260).rotateX(-PI / 2), p = land.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + C.LENGTH / 2; p.setXYZ(i, p.getX(i), ground(p.getX(i), z), z); } land.computeVertexNormals(); scene.add(new THREE.Mesh(land, falaise));

  // Les villages : un plateau à hauteur de piste, des maisons dessus
  const solides = [], buttes = [], libre = (x, z, r) => !solides.some(([a, b, c]) => hypot(x - a, z - b) < c + r), sites = [], VILLES = ['SALOON DU MATOU', 'BANQUE', 'SHÉRIF', 'SALOON', 'HÔTEL DU CHAT BOTTÉ', 'BARBIER'];
  for (let i = 0; i < 6; i++) { const s = 90 + (C.LENGTH - 130) * i / 5.2, d = i % 3 === 1 ? 1 : -1, f = frame(s); place(V, s, d * (HALF + 33), 0); if (abs(V.x - middle(V.z)) < HALF + 26) continue; const y = f.y - 7, r = 21; buttes.push({ x: V.x, z: V.z, y: LOW - 3, r: i, s: r, h: (y - LOW + 3) / r }); solides.push([V.x, V.z, r * 1.6]); sites.push({ x: V.x, y, z: V.z, r: f.th + (d > 0 ? -PI / 2 : PI / 2), i, d }); }
  const met = (geo, liste) => scatter(scene, [geo], liste, null, bois), local = (o, x, z, plus = {}) => ({ x: o.x + cos(o.r) * x + sin(o.r) * z, y: o.y, z: o.z - sin(o.r) * x + cos(o.r) * z, r: o.r, s: .95, ...plus });
  met(saloon(), sites.filter(o => o.i % 2 === 0).map(o => local(o, 0, 2))); met(rue(), sites.filter(o => o.i % 2).map(o => local(o, 0, 2))); met(chateau(), sites.filter(o => o.i % 2 === 0).map(o => local(o, 14.5, -2))); met(eolienne(), sites.filter(o => o.i % 2).map(o => local(o, 17, -5)));
  const helices = sites.filter(o => o.i % 2).map(o => { const m = new THREE.Mesh(helice(), bois), q = local(o, 17, -5); m.position.set(q.x, q.y + 19.4, q.z); m.rotation.y = o.r; m.translateZ(1.1); scene.add(m); return m; });
  for (const o of sites) for (const [x, y, t, w] of o.i % 2 ? [[-8, 9.1, VILLES[o.i], 8.6], [8, 10.1, 'ÉPICERIE', 9]] : [[0, 12.1, VILLES[o.i], 11.5]]) { const m = panneau(t, w, o.i % 2 ? '#4f3322' : '#7a2418'), q = local(o, x, 2); m.position.set(q.x, q.y + y * .95, q.z); m.rotation.y = o.r; m.translateZ(o.i % 2 ? 4.65 : 5.15); scene.add(m); }

  // Mesas, buttes et cheminées
  for (let i = 0; i < 30; i++) { const z = BEGIN - 80 + i * (C.END + 420) / 30, x = middle(z) + beside(i) * rnd(135, 300), r = rnd(16, 52), h = rnd(46, 118) * (r < 24 ? 1.15 : 1); if (!libre(x, z, r * 1.4)) continue; buttes.push({ x, z, y: ground(x, z) - 6, r: rnd(0, 6), s: r, h: h / r }); solides.push([x, z, r * 1.5]); }
  for (const [k, f] of [[0, 1], [1, 4], [2, 9]]) scatter(scene, [mesa(f)], buttes.filter((_, i) => i % 3 === k), null, falaise);
  const { add, tower, solid, build } = rockery((x, z) => ground(x, z) - 4), sorte = [];
  for (let i = 0, s = BEGIN - 20; s < C.END + 90; s += 25, i++) { const d = beside(i), r = rnd(8, 13), f = frame(s), x = HALF + 9 + r * 1.35 + rnd() ** 2 * 22; place(V, s, d * x, 0); if (abs(V.x - middle(V.z)) < HALF + 6 + r || !libre(V.x, V.z, r)) continue; sorte[solid.length] = 1; tower(V.x, V.z, r, f.y + (d < 0 ? rnd(-15, -2) : rnd(-20, -8)), .3, 1.1); }
  for (let i = 0; i < 90; i++) { const z = rnd(BEGIN - 60, C.END + 120), x = middle(z) + beside(i) * rnd(5, 120), s = rnd(1.2, 5); if (libre(x, z, s)) add(x, ground(x, z), z, s, .8); }
  const rocs = build(scene, rockMat); solides.push(...solid);

  // Le viaduc et son train
  const bati = new Forge(); for (const d of [-1, 1]) { bati.add(bloc(.9, 40, .9, .1), '#6d4629', [d * 2.6, -20.6, 0], [0, 0, d * .06], 1, .5); bati.add(bloc(.5, .5, 12.2, .06), '#5c3a22', [d * 2.2, -.45, 0], [], 1, .5); bati.add(bloc(.24, .3, 12.2, .04), '#9a9ca6', [d * 1.75, .06, 0], [], 1, 1.25); } for (const y of [-6, -15, -24]) { bati.add(bloc(8, .55, .5, .06), '#7d5433', [0, y, 0], [], 1, .5); bati.add(bloc(11, .45, .4, .06), '#7d5433', [0, y - 4.5, .1], [0, 0, y % 2 ? .75 : -.75], 1, .5); } for (let i = 0; i < 7; i++) bati.add(bloc(5.4, .3, .7, .05), '#5c3a22', [0, -.12, -5.2 + i * 1.72], [], 1, .5);
  const voie = [], HV = -9, sv = s => { place(V, s, VOIE, 0); return V; }; for (let s = BEGIN - 260; s < C.END + 300; s += 12) { sv(s); const f = frame(s); voie.push({ x: V.x, y: f.y + HV, z: V.z, r: f.th, s: 1 }); } scatter(scene, [bati.fin()], voie, null, bois);
  const wagons = WAGONS.map(f => { const m = new THREE.Mesh(f().fin(), matiereEvt()); scene.add(m); return m; }), panache = [];

  // Cactus et plantes sèches
  const cactus = [[[0, 3.4, 4.4], [PI, 4.6, 3.2]], [[.4, 4.2, 3.4]], [[0, 3, 5.2], [2.2, 4.8, 3], [4.1, 3.8, 3.6]]].map((b, i) => [saguaro(b, i), []]), flore = [], KIND = ['succulente', 'buisson', 'fleuri', 'buisson', 'aloes', 'souche'], TAILLE = { aloes: [8, 14], aloes2: [12, 18], succulente: [3, 5], buisson: [5, 9], fleuri: [4, 7], souche: [6, 9] }, plante = (type, x, y, z, k = 1) => flore.push({ type, x, y: y - .3, z, s: rnd(...TAILLE[type]) * k, sway: type === 'souche' ? 0 : .08 });
  settle(rocs, solid.slice(0, sorte.length), () => 6, (h, k, i) => { if (h.y < LOW + 6) return; if (i === 0) pick(cactus)[1].push({ x: h.x, y: h.y - .4, z: h.z, r: rnd(0, 6), s: rnd(.7, 1.05) }); else plante(pick(KIND), h.x, h.y, h.z, .8); }, .95);
  for (const o of sites) for (const [x, z] of [[-14.5, 6], [15, 9], [-15, -6]]) pick(cactus)[1].push({ ...local(o, x, z), y: o.y - .3, s: rnd(.8, 1.1), r: rnd(0, 6) });
  for (let i = 0; i < 230; i++) { const z = rnd(BEGIN - 60, C.END + 200), x = middle(z) + beside(i) * rnd(3, 118); if (!libre(x, z, 3)) continue; if (i % 3 === 0) pick(cactus)[1].push({ x, y: ground(x, z) - .3, z, r: rnd(0, 6), s: rnd(1, 2) }); else plante(pick([...KIND, 'aloes2']), x, ground(x, z), z, 1.3); }
  for (const [g, l] of cactus) scatter(scene, [g], l, null, bois); for (let i = flore.length - 1; i > 0; i--) { const j = floor(rnd(0, i + 1)); [flore[i], flore[j]] = [flore[j], flore[i]]; }
  const herbes = plants(scene, flore, { map: T.farwestPlantes, cells: CELLS, cols: 3, rows: 2, light: [1.15, .98, .78] }), n1 = flore.length;

  // Poussière au fond du canyon, et la fumée du train
  const voiles = []; for (let i = 0; i < 46; i++) { const z = BEGIN - 60 + i * (C.LENGTH + 380) / 46, x = middle(z) + beside(i) * rnd(20, 170); voiles.push([x, ground(x, z) - 6, z, rnd(30, 54), rnd(.16, .34)]); } const poussiere = mist(scene, voiles, { gain: [.8, .55, .38], plus: [.45, .28, .17], wide: 2.6, tall: .5, gris: true });
  const bouffees = Array.from({ length: 9 }, () => [0, -999, 0, 6, .7]), fumee = mist(scene, bouffees, { gain: [.8, .76, .74], plus: [.34, .31, .29], wide: 1, tall: .9, gris: true });
  // Des vautours qui tournent
  const vautours = [0, 1, 2].map(n => { const g = new THREE.Group(), k = new Forge(); k.add(blob, '#2a201e', [0, 0, 0], [], [.5, .42, 1.4], .5); k.add(blob, '#d8553a', [0, .15, 1.5], [], .3, .5); g.add(new THREE.Mesh(k.fin(), bois)); const ailes = [-1, 1].map(d => { const w = new Forge(); w.add(plaque([[0, -.7], [d * 2.2, -.9], [d * 4.4, -.2], [d * 4, .35], [0, .8]], .1, .02).rotateX(-PI / 2), '#2a201e', [], [], 1, .5); const m = new THREE.Mesh(w.fin(), bois); g.add(m); return m; }); scene.add(g); return { g, ailes, n }; });
  return {
    setLight(on) { herbes.geometry.instanceCount = floor(n1 * (on ? .55 : 1)); poussiere.geometry.instanceCount = on ? 18 : voiles.length; },
    update(t, dt, eye) {
      for (const m of helices) m.rotation.z = t * 1.6; const D = C.LENGTH + 420, s0 = (t * 19 + 200) % D - 200;
      wagons.forEach((m, i) => { const s = s0 - i * 10.4; place(V, s, VOIE, HV + .15); place(W, s + 4, VOIE, HV + .15); m.position.copy(V); m.lookAt(W); m.rotateY(-PI / 2); m.visible = V.distanceTo(eye) < 620; });
      const a = fumee.geometry.attributes.at; for (let i = 0; i < 9; i++) { const u = (t * .9 + i / 9) % 1, s = s0 + 3 - u * 26; place(V, s, VOIE + 3 * sin(i * 3) * u, HV + 7 + u * 13); a.setXYZW(i, V.x, V.y, V.z, 3 + u * 9); } a.needsUpdate = true;
      for (const { g, ailes, n } of vautours) { const s = C.LENGTH * (n + .5) / 3, a = t * .22 + n * 2, r = 46 + n * 9; place(V, s, sin(a) * r, 44 + n * 6); g.position.set(V.x, V.y, V.z + cos(a) * r); g.rotation.set(0, a + PI / 2, -.35); const b = .12 + .22 * max(0, sin(t * .7 + n * 2)) * sin(t * 6); ailes[0].rotation.z = -b; ailes[1].rotation.z = b; }
    },
  };
}
