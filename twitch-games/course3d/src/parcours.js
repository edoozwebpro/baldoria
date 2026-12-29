// Construction en 3D du circuit choisi : la piste, ses obstacles, le départ, l'arrivée et le podium.
import * as THREE from 'three';
import { C, HALF, BEGIN, LANES, DOOR_COUNT, DOOR_W, HAMMER, TILE, TILE_FALL, TILE_BACK, doorX, frame, place, forkAt, gapAt, WAY, hammerAt, gloveAt, pressAt } from './circuits.js';
import { mat, canvas, FONT, Kit, cyl, cone, box as cube, blob, solidMat, floorMat, glowMat } from './style.js';

const { sin, cos, PI, abs, floor, min, max } = Math, WHITE = '#ffffff';
export const INK = '#140f2e', GOLD = '#ffd400';
export function put(object, s, x = 0, y = 0) { place(object.position, s, x, y); object.rotation.set(0, frame(s).th, 0); return object; }

const stripes = (a, b, n = 8) => canvas(256, 32, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n + 1, h); } });
const chevrons = (bg, fg) => canvas(128, 128, g => { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.fillStyle = fg; g.beginPath(); for (const [x, y] of [[0, 128], [64, 64], [128, 128], [128, 80], [64, 16], [0, 80]]) g.lineTo(x, y); g.fill(); });
// Bande posée sur la piste, qui suit ses virages.
function strip(s0, s1, x0, x1, y) {
  const n = max(1, Math.ceil(s1 - s0)), pos = [], uv = [], idx = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * i / n; for (const [x, u] of [[x0, 1], [x1, 0]]) { place(v, s, x, y); pos.push(...v); uv.push(u, (s - s0) / (x1 - x0)); }
    if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Dessins du sol : chaque monde a le sien
const PATTERNS = {
  route: (s, x) => abs(abs(x) - 6) < 1 && floor(s / 5) % 2 ? 2 : 0,
  damier: (s, x) => (floor(s / 6) + floor((x + 100) / 4.25)) % 2,
  chevrons: (s, x) => floor((s + abs(x)) / 7) % 2,
  planches: (s, x) => (floor(s / 3) + (x > 0 ? 1 : 0)) % 2,
  diagonales: (s, x) => floor((s + x) / 8) % 2,
  chapes: s => floor(s / 5) % 2,
  panneaux: (s, x) => abs(x) > 14.9 ? 2 : floor(s / 9) % 2,
};

export function buildTrack(scene, theme) {
  const T = theme.piste, [A, B] = T.obstacles, frameMat = mat({ color: T.cadre }), aMat = mat({ color: A }), bMat = mat({ color: B }), shade = m => { m.castShadow = true; m.receiveShadow = true; return m; }, before = scene.children.length;
  const H = T.habit?.({ scene, put, strip, ombre: shade }) || {}; // un monde peut avoir ses propres obstacles ; sinon, ceux d'origine
  const pos = [], col = [], marks = [], c = new THREE.Color(), P = (s, x, y) => place(new THREE.Vector3(), s, x, y);
  const quad = (a, b, d, e, color, m) => { pos.push(...a, ...b, ...d, ...a, ...d, ...e); c.set(color); for (const i of [0, 1, 2, 0, 2, 3]) { col.push(c.r, c.g, c.b); marks.push(...m[i]); } };
  // « genre » : 0 piste, 1 chemin de la fourche, 2 flancs, 3 passerelle, 4 bordure. « vides » : le bout donne-t-il sur un trou ?
  const slab = (s0, s1, x0, x1, top, bottom, paint, side, columns = 1, genre = 0, vides = []) => {
    const n = max(1, Math.round((s1 - s0) / 1.75)), mid = genre === 3 ? (x0 + x1) / 2 : 0, end = s => min(vides[0] ? s - s0 : 9, vides[1] ? s1 - s : 9), M = l => l.map(([s, x]) => [s, x - mid, genre, end(s)]), F = l => l.map(([u, y]) => [u, y, 2, 9]);
    for (let i = 0; i < n; i++) {
      const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n;
      for (let k = 0; k < columns; k++) { const l = x0 + (x1 - x0) * k / columns, r = x0 + (x1 - x0) * (k + 1) / columns; quad(P(a, l, top), P(b, l, top), P(b, r, top), P(a, r, top), paint((a + b) / 2, (l + r) / 2), M([[a, l], [b, l], [b, r], [a, r]])); }
      const wall = F([[a, 0], [b, 0], [b, bottom], [a, bottom]]); quad(P(a, x1, top), P(b, x1, top), P(b, x1, bottom), P(a, x1, bottom), side, wall); quad(P(b, x0, top), P(a, x0, top), P(a, x0, bottom), P(b, x0, bottom), side, F([[b, 0], [a, 0], [a, bottom], [b, bottom]])); quad(P(a, x0, bottom), P(a, x1, bottom), P(b, x1, bottom), P(b, x0, bottom), side, F([[a, bottom], [a, bottom], [b, bottom], [b, bottom]]));
    }
    quad(P(s0, x1, top), P(s0, x1, bottom), P(s0, x0, bottom), P(s0, x0, top), side, F([[x1, 0], [x1, bottom], [x0, bottom], [x0, 0]])); quad(P(s1, x0, top), P(s1, x0, bottom), P(s1, x1, bottom), P(s1, x1, top), side, F([[x0, 0], [x0, bottom], [x1, bottom], [x1, 0]]));
  };
  const pattern = PATTERNS[T.motif], floorColor = (s, x) => T.sol[pattern(s + 600, x)];
  const holes = [...C.gaps, ...C.tiles, ...C.forks].sort((a, b) => a.a - b.a), cuts = [BEGIN, ...holes.flatMap(g => [g.a, g.b]), C.END];
  for (let i = 0; i < cuts.length; i += 2) slab(cuts[i], cuts[i + 1], -HALF, HALF, 0, -3, floorColor, T.cote, H.sol ? 1 : 16, 0, [holes[i / 2 - 1], holes[i / 2]].map(h => h && !C.forks.includes(h)));
  const rims = []; for (const g of C.forks) for (const d of [-1, 1]) { // les deux chemins, avec leur bordure du côté du vide
    const [x0, x1] = d > 0 ? [1.5, HALF] : [-HALF, -1.5]; slab(g.a, g.b, x0, x1, 0, -3, floorColor, T.cote, H.sol ? 1 : 8, 1);
    slab(g.a, g.b, d > 0 ? .3 : -1.5, d > 0 ? 1.5 : -.3, H.bord ? .25 : .9, -3.2, s => T.bord[floor((s + 600) / 4) % 2], T.bord[0], 1, 4); rims.push([g.a, g.b, d * .9]);
  }
  const open = [...C.gaps, ...C.winds].sort((a, b) => a.a - b.a), edges = [BEGIN, ...open.flatMap(g => [g.a, g.b]), C.END];
  for (let i = 0; i < edges.length; i += 2) for (const d of [-1, 1]) { slab(edges[i], edges[i + 1], d > 0 ? HALF : -HALF - 1.2, d > 0 ? HALF + 1.2 : -HALF, H.bord ? .25 : .9, -3.2, s => T.bord[floor((s + 600) / 4) % 2], T.bord[0], 1, 4); rims.push([edges[i], edges[i + 1], d * (HALF + .7)]); }
  for (const g of C.gaps) for (const [x, w] of g.bridges || []) slab(g.a, g.b, x - w, x + w, 0, -1.4, s => T.bord[floor(s / 3) % 2], T.cote, 1, 3); H.bord?.(rims);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); if (H.sol) { g.setAttribute('piste', new THREE.Float32BufferAttribute(marks, 4)); } const m = new THREE.Mesh(g, H.sol || floorMat); m.userData.fixe = true; m.receiveShadow = true; scene.add(m); }

  if (T.pilier) { // piliers
    const spots = []; for (let s = BEGIN + 12; s < C.END; s += 30) if (forkAt(s)) spots.push(P(s, -WAY, -48.5), P(s, WAY, -48.5)); else if (!gapAt(s)) spots.push(P(s, 0, -48)); const m = new THREE.InstancedMesh(...H.pilier?.() || [cyl(2.4, 3.4, 90, 8), mat({ color: T.pilier })], spots.length), M = new THREE.Matrix4(); spots.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z))); m.computeBoundingSphere(); scene.add(m);
  }

  // Boosts, tapis roulants, glace, bourrasques
  const padMap = chevrons(...T.boost || [GOLD, '#ff2e63']), padMat = new THREE.MeshBasicMaterial({ map: padMap }); for (const p of C.pads) scene.add(new THREE.Mesh(strip(p.s - p.l, p.s + p.l, p.x - p.w, p.x + p.w, .12), padMat));
  const good = chevrons('#00b35a', '#8dffb9'), bad = chevrons('#d3143f', '#ff8fa6'), goodMat = H.tapis?.(1) || mat({ map: good }), badMat = H.tapis?.(-1) || mat({ map: bad }), lw = HALF * 2 / LANES; bad.repeat.y = -1;
  const belts = C.belts.map(b => b.lanes.map((_, i) => { const m = new THREE.Mesh(strip(b.a, b.b, -HALF + i * lw + .15, -HALF + (i + 1) * lw - .15, .05), goodMat); m.receiveShadow = true; scene.add(m); return m; }));
  const iceMat = mat({ map: canvas(256, 256, g => { g.fillStyle = '#8fe3ff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d9f7ff'; for (const [x, y, w, h] of [[20, 0, 26, 120], [60, 0, 9, 120], [150, 90, 34, 130], [196, 90, 10, 130], [90, 170, 16, 86]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - 40, y + h); g.lineTo(x - 40, y + h); g.fill(); } }) });
  for (const z of C.ices) { const m = new THREE.Mesh(strip(z.a, z.b, -HALF + .2, HALF - .2, .06), H.glace?.() || iceMat); m.receiveShadow = true; scene.add(m); }
  const hazard = mat({ map: canvas(64, 64, g => { g.fillStyle = GOLD; g.fillRect(0, 0, 64, 64); g.fillStyle = INK; for (const x of [0, 64]) { g.beginPath(); g.moveTo(x - 32, 0); g.lineTo(x, 0); g.lineTo(x + 32, 64); g.lineTo(x, 64); g.fill(); } }) }), fans = [];
  for (const z of C.winds) {
    for (const d of [-1, 1]) scene.add(new THREE.Mesh(strip(z.a, z.b, d * HALF - .9 - (d > 0 ? .9 : -.9), d * HALF + .9 - (d > 0 ? .9 : -.9), .07), hazard));
    for (const d of [-1, 1]) for (let s = z.a + 9; s < z.b; s += 15) { // ventilateurs sur les côtés
      if (H.ventilo) { const [g, pales] = H.ventilo(); put(g, s, d * (HALF + 5)); g.rotation.y += d > 0 ? 0 : PI; scene.add(g); fans.push(pales); continue; }
      const k = new Kit(); k.add(new THREE.TorusGeometry(5, .8, 8, 24), A, 0, 5, 0, PI / 2); k.add(cyl(.7, .9, 12, 8), T.cadre, 0, -6, 0); const g = put(k.group(true), s, d * (HALF + 5)); scene.add(g);
      const b = new Kit(); for (let i = 0; i < 4; i++) b.add(cube, WHITE, 0, sin(i * PI / 2) * 2.4, cos(i * PI / 2) * 2.4, 0, -i * PI / 2, 0, .3, 1.7, 4); b.add(blob, GOLD, 0, 0, 0, 0, 0, 0, 1); const blades = b.group(); blades.position.y = 5; g.add(blades); fans.push(blades);
    }
  }

  // Barres tournantes
  const barMat = mat({ map: stripes(A, T.rayure || WHITE, 10) }), spinners = C.spinners.map(o => {
    if (H.moulin) return { o, arm: H.moulin(o) };
    const g = put(new THREE.Group(), o.s, o.x), arm = new THREE.Group(), base = shade(new THREE.Mesh(cyl(1.3, 1.9, 3.2, 12), bMat)); base.position.y = 1.6; g.add(base, arm);
    const bar = shade(new THREE.Mesh(new THREE.CapsuleGeometry(.7, o.r * 2 - 1.4, 6, 14).rotateX(PI / 2), barMat)), uv = bar.geometry.attributes.uv, ps = bar.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getZ(i) / o.r / 2 + .5, 0);
    bar.position.y = 1.3; arm.add(bar); scene.add(g); return { o, arm };
  });

  // Portes
  const DOORS = ['#ff5a1f', '#8d2be2', '#00a651', '#ff2e93', '#1f6bff', '#ffc400'], knobMat = mat({ color: WHITE }), walls = C.walls.map(w => {
    if (H.porte) { const g = put(new THREE.Group(), w.s), hinges = DOORS.map((color, i) => { const h = new THREE.Group(); h.position.x = doorX(i); h.add(H.porte.battant(color, i)); g.add(h); return h; }); g.add(H.porte.cadre()); scene.add(g); return { w, hinges }; }
    const g = put(new THREE.Group(), w.s), add = (W, h, d, x, y) => { const q = shade(new THREE.Mesh(new THREE.BoxGeometry(W, h, d), frameMat)); q.position.set(x, y, 0); g.add(q); };
    add(HALF * 2 + 2.4, 2, 1.8, 0, 8.4); for (let i = 0; i <= DOOR_COUNT; i++) add(.9, 7.6, 1.5, -HALF + i * DOOR_W, 3.8);
    const hinges = DOORS.map((color, i) => { const h = new THREE.Group(); h.position.x = doorX(i); g.add(h); const q = shade(new THREE.Mesh(new THREE.BoxGeometry(DOOR_W - .9, 7.3, .5), mat({ color }))); q.position.y = 3.65; const k = new THREE.Mesh(new THREE.SphereGeometry(.38, 10, 8), knobMat); k.position.set(-1.5, 3.4, -.4); h.add(q, k); return h; });
    scene.add(g); return { w, hinges };
  });

  // Marteaux qui se balancent
  const headMats = [aMat, mat({ color: WHITE }), mat({ color: WHITE })], hammers = C.hammers.map(h => {
    if (H.marteau) return { h, swing: H.marteau(h) };
    const g = put(new THREE.Group(), h.s), swing = new THREE.Group(); swing.position.y = HAMMER.pivot;
    for (const d of [-1, 1]) { const q = shade(new THREE.Mesh(cyl(.8, 1.1, 24, 8), frameMat)); q.position.set(d * (HALF + 2.6), 8, 0); g.add(q); }
    const beam = new THREE.Mesh(cyl(.8, .8, HALF * 2 + 6, 8).rotateZ(PI / 2), frameMat); beam.position.y = HAMMER.pivot + .4;
    const rope = new THREE.Mesh(cyl(.35, .35, HAMMER.rope, 6), bMat), head = shade(new THREE.Mesh(cyl(2.7, 2.7, 6.4, 20).rotateZ(PI / 2), headMats)); rope.position.y = -HAMMER.rope / 2; head.position.y = -HAMMER.rope; swing.add(rope, head); g.add(beam, swing); scene.add(g); return { h, swing };
  });

  // Champignons rebondissants
  const mushroom = (() => { const k = new Kit(); k.add(cyl(1.1, 1.5, 2.4, 14), WHITE, 0, 1.2); k.add(new THREE.SphereGeometry(1, 22, 9, 0, PI * 2, 0, PI / 2), A, 0, 2, 0, 0, 0, 0, 2.7, 2.1, 2.7); k.add(cyl(2.7, 2.3, .5, 22), B, 0, 1.85); for (let i = 0; i < 5; i++) { const a = i * PI * .4; k.add(blob, WHITE, sin(a) * 1.85, 3.35, cos(a) * 1.85, a, .75, 0, .58, .2, .58); } k.add(blob, WHITE, 0, 4.1, 0, 0, 0, 0, .75, .16, .75); return k.bake()[0]; })();
  const bumpers = C.bumpers.map(b => { const m = put(H.bulle?.() || shade(new THREE.Mesh(mushroom, solidMat)), b.s, b.x); scene.add(m); return { b, m }; });

  // Barres qui roulent, par zone
  const rollGeo = cyl(.85, .85, HALF * 2 - .4, 14).rotateZ(PI / 2); { const uv = rollGeo.attributes.uv, ps = rollGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / HALF / 2 + .5, 0); }
  const rollers = C.rollers.map(z => Array.from({ length: 6 }, () => { const m = H.rouleau?.() || shade(new THREE.Mesh(rollGeo, barMat)); m.userData.mobile = true; scene.add(m); return m; }).map(m => ({ z, m })));

  // Gants de boxe
  const gloveGeo = (() => { const k = new Kit(); k.add(new THREE.SphereGeometry(1, 18, 12), A, -1.2, 3, 0, 0, 0, 0, 3, 2.6, 2.7); k.add(blob, A, -1.4, 4.1, -2, 0, 0, 0, 1.7, 1.2, 1.1); k.add(cyl(1.8, 1.8, 1.6, 14), WHITE, 2, 3, 0, 0, 0, PI / 2); return k.bake()[0]; })();
  const gloves = C.gloves.map(g => { if (H.gant) { const m = H.gant.poing(), arm = H.gant.bras(), box = put(H.gant.boite(), g.s, g.side * (HALF + 7), 0); box.rotation.y += g.side > 0 ? 0 : PI; m.userData.mobile = arm.userData.mobile = true; scene.add(m, arm, box); return { g, m, arm }; } const m = shade(new THREE.Mesh(gloveGeo, solidMat)), arm = new THREE.Mesh(cyl(.7, .7, 1, 8).rotateZ(PI / 2), frameMat), box = shade(put(new THREE.Mesh(new THREE.BoxGeometry(4, 9, 7), bMat), g.s, g.side * (HALF + 7), 1)); m.userData.mobile = arm.userData.mobile = true; scene.add(m, arm, box); return { g, m, arm }; });

  // Dalles
  const tileW = HALF * 2 / TILE.cols, tileGeo = new THREE.BoxGeometry(tileW - .35, 1.6, TILE.size - .35), tint = new THREE.Color(), Q = new THREE.Object3D(), skin = H.dalle?.(tileW), tiles = C.tiles.map(z => { const m = new THREE.InstancedMesh(skin?.geo || tileGeo, skin?.mat || mat({}), z.cells.length); m.userData.mobile = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return { z, m }; });

  // Presses : de gros blocs grognons
  const pressFace = canvas(256, 160, (g, w, h) => { g.fillStyle = A; g.fillRect(0, 0, w, h); g.fillStyle = WHITE; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(128 + d * 22, 62); g.lineTo(128 + d * 96, 30); g.lineTo(128 + d * 88, 82); g.lineTo(128 + d * 30, 84); g.fill(); } g.fillStyle = INK; for (const d of [-1, 1]) { g.beginPath(); g.arc(128 + d * 50, 66, 11, 0, 7); g.fill(); } g.fillRect(58, 108, 140, 32); g.fillStyle = WHITE; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(60 + i * 20, 108); g.lineTo(78 + i * 20, 108); g.lineTo(69 + i * 20, 126); g.fill(); } });
  const pressMats = [bMat, bMat, bMat, hazard, mat({ map: pressFace }), mat({ map: pressFace })], markMat = new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: .28, depthWrite: false });
  const presses = C.presses.map(p => { const g = put(new THREE.Group(), p.s, p.x), own = H.presse?.(p), m = own || shade(new THREE.Mesh(new THREE.BoxGeometry(9.4, 5, 6.4), pressMats)), mark = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 6.4).rotateX(-PI / 2), own ? markMat.clone() : markMat); mark.position.y = .09; if (!own) { const rod = new THREE.Mesh(cyl(1, 1, 14, 8), frameMat); rod.position.y = 9.5; m.add(rod); } g.add(m, mark); scene.add(g); return { p, g, m, mark, own }; });
  for (const p of C.presses.filter(p => p.way)) { if (H.portique) { H.portique(p.s, p.x, 21, [-10, 10]); continue; } const k = new Kit(); k.add(cube, T.cadre, 0, 21, 0, 0, 0, 0, 20, 2.4, 3); for (const d of [-1, 1]) k.add(cube, T.cadre, d * 9.4, 8, 0, 0, 0, 0, 1.6, 28, 2.4); scene.add(put(k.group(true), p.s, p.x)); }
  for (const s of new Set(C.presses.filter(p => !p.way).map(p => p.s))) { if (H.portique) { H.portique(s, 0, HALF * 2 + 9, [-HALF - 3.6, HALF + 3.6]); continue; } const k = new Kit(); k.add(cube, T.cadre, 0, 21, 0, 0, 0, 0, HALF * 2 + 8, 2.4, 3); for (const d of [-1, 1]) k.add(cube, T.cadre, d * (HALF + 3), 9, 0, 0, 0, 0, 2, 26, 3); scene.add(put(k.group(true), s)); }

  // Fourche : un panneau à deux flèches juste avant la séparation
  for (const g of C.forks) {
    const { cote, noms } = C.def.fourche, names = cote > 0 ? [noms[1], noms[0]] : noms, sign = put(new THREE.Group(), g.a + 3), k = new Kit(); k.add(cyl(.55, .7, 13, 10), T.cadre, 0, 5); k.add(blob, GOLD, 0, 12, 0, 0, 0, 0, 1); sign.add(k.group(true));
    for (const d of [-1, 1]) { // vu par les coureurs, x > 0 est à gauche
      const up = d === cote, color = up ? A : B, board = canvas(512, 160, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = up ? INK : WHITE; c.font = `italic 800 92px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(names[d > 0 ? 1 : 0], w / 2 + (d > 0 ? 34 : -34), h / 2 + 6, 380); const x = d > 0 ? 44 : w - 44, y = up ? -1 : 1; c.beginPath(); c.moveTo(x, h / 2 + y * 48); c.lineTo(x - 34, h / 2 - y * 14); c.lineTo(x + 34, h / 2 - y * 14); c.fill(); c.fillRect(x - 12, h / 2 - (y > 0 ? 46 : -4), 24, 42); });
      const face = mat({ map: board }), side = mat({ color }), q = shade(new THREE.Mesh(new THREE.BoxGeometry(12, 3.75, .6), [side, side, side, side, side, face])); q.position.set(d * 6.4, 8.6, 0); q.rotation.y = d * .14; sign.add(q);
    }
    scene.add(sign);
  }

  // Trampolines
  const trampolines = C.gaps.filter(g => g.jump).map(z => { const beds = [-11, 0, 11].map(x => { if (H.geyser) return H.geyser(z, x); const k = new Kit(); k.add(new THREE.TorusGeometry(4.4, .7, 8, 28), A, 0, .5, 0, 0, PI / 2); k.add(cyl(4.2, 4.2, .3, 28), INK, 0, .4); k.add(cyl(2.2, 2.2, .34, 24), GOLD, 0, .42); k.add(cyl(1.1, 1.1, .38, 20), INK, 0, .44); const g = put(k.group(), z.a - 2.8, x); scene.add(g); return g; }); return { z, beds }; });

  // Départ et arrivée
  const archColor = T.arche || A, archMat = mat({ color: archColor }), arch = (s, text) => {
    if (H.arche) return H.arche(s, text);
    const g = put(new THREE.Group(), s), pole = shade(new THREE.Mesh(new THREE.BoxGeometry(2.4, 24, 2.4), archMat)); for (const d of [-1, 1]) { const q = pole.clone(); q.position.set(d * (HALF + 1.6), 12, 0); g.add(q); }
    const map = canvas(1024, 170, (k, w, h) => { k.fillStyle = archColor; k.fillRect(0, 0, w, h); k.fillStyle = WHITE; for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) k.fillRect(i * 40, j * 18, 40, 18); k.font = `italic 800 128px ${FONT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, w / 2, 106); });
    const face = mat({ map }), q = shade(new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 + 5.6, 6, 2.6), [archMat, archMat, archMat, archMat, face, face])); q.position.y = 22; g.add(q); scene.add(g);
  };
  arch(0, 'DÉPART'); arch(C.LENGTH, 'ARRIVÉE');
  const check = canvas(64, 64, k => { k.fillStyle = WHITE; k.fillRect(0, 0, 64, 64); k.fillStyle = INK; k.fillRect(0, 0, 32, 32); k.fillRect(32, 32, 32, 32); }); check.repeat.set(9, 9); const checkMat = mat({ map: check }); for (const s of [0, C.LENGTH]) scene.add(new THREE.Mesh(strip(s - 2, s + 2, -HALF, HALF, .06), checkMat));

  // Podium
  const podium = put(new THREE.Group(), C.PODIUM); for (const [x, h, color, label] of [[0, 6, GOLD, '1'], [6.4, 4, '#c9d4ea', '2'], [-6.4, 2.6, '#ff8a3d', '3']]) {
    const face = mat({ map: canvas(128, 128, k => { k.fillStyle = color; k.fillRect(0, 0, 128, 128); k.fillStyle = INK; k.font = `italic 800 120px ${FONT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(label, 60, 70); }) }), side = mat({ color }), q = shade(new THREE.Mesh(new THREE.BoxGeometry(6.2, h, 6), side)); q.position.set(x, h / 2, 0); podium.add(q);
    const z = min(h, 4), n = new THREE.Mesh(new THREE.PlaneGeometry(z * .8, z * .8), face); n.position.set(x, h / 2, 3.03); podium.add(n);
  } scene.add(podium);

  // Ce qui est trop loin n'est pas dessiné
  scene.updateMatrixWorld(true); const box = new THREE.Box3(), far = []; for (const o of scene.children.slice(before)) { if (o.userData.mobile || o.userData.fixe || o === H.feu?.maille) continue; box.setFromObject(o); const q = box.getBoundingSphere(new THREE.Sphere()); if (q.radius < 160) far.push([o, q]); }
  return {
    feu: H.eclair, boule: H.boule,
    refresh() { C.belts.forEach((b, i) => b.lanes.forEach((v, j) => { belts[i][j].material = v > 0 ? goodMat : badMat; })); },
    update(time, dt, eye, reach = 700) {
      for (const [o, q] of far) o.visible = q.center.distanceTo(eye) - q.radius < reach;
      padMap.offset.y -= dt * 2.4; good.offset.y -= dt * .8; bad.offset.y -= dt * .7; for (const f of fans) f.rotation.x += dt * 14;
      for (const { o, arm } of spinners) arm.rotation.y = o.angle; for (const { h, swing } of hammers) swing.rotation.z = hammerAt(h, time).angle;
      for (const { w, hinges } of walls) hinges.forEach((h, i) => { const d = w.doors[i]; h.rotation.x = d.open * d.open * 1.53; h.position.z = sin(d.shake * 40) * .25 * d.shake; });
      for (const { b, m } of bumpers) { const k = b.flash || 0; m.scale.set(1 + k * .25 * abs(cos(k * 9)), 1 - k * .3 * abs(cos(k * 9)), 1 + k * .25 * abs(cos(k * 9))); }
      for (const l of rollers) l.forEach(({ z, m }, i) => { const b = z.bars[i]; m.visible = !!b; if (!b) return; put(m, b.s, 0, .85); m.rotateX(-b.s / .85); });
      for (const { g, m, arm } of gloves) { const x = gloveAt(g, time), wall = g.side * (HALF + 6), th = frame(g.s).th; put(m, g.s, x); m.rotation.y = th + (g.side > 0 ? 0 : PI); put(arm, g.s, (x + g.side * 2 + wall) / 2, 3); arm.rotation.y = th; arm.scale.x = max(.1, abs(wall - x - g.side * 2)); }
      for (const { z, m } of tiles) {
        z.cells.forEach((c, i) => { const row = floor(i / TILE.cols), k = i % TILE.cols, fall = max(0, c.t - TILE_FALL), back = max(0, 1 - (TILE_BACK - c.t) * 3); put(Q, z.a + (row + .5) * TILE.size, -HALF + (k + .5) * tileW, -.8 - (c.t && !fall ? .3 + sin(c.t * 60) * .12 : 0) - (back > 0 ? 0 : fall * fall * 40)); Q.scale.setScalar(back > 0 ? back : 1); Q.updateMatrix(); m.setMatrixAt(i, Q.matrix); m.setColorAt(i, skin ? skin.teinte(tint, c, (row + k) % 2) : tint.set(c.t ? '#ff2e4d' : T.dalles[(row + k) % 2])); });
        m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      }
      for (const { p, g, m, mark, own } of presses) { m.position.y = 2.5 + pressAt(p, time); if (own) { m.userData.chaine.visible = Math.hypot(g.position.x - eye.x, g.position.z - eye.z) > 27; // pas de chaîne en travers de la caméra
        const c = (time * p.w + p.phase) % 1, u = c < .56 ? max(0, (c - .28) / .22) : max(0, 1 - (c - .56) * 6); m.userData.alerte(min(1, u)); mark.material.opacity = .2 + min(1, u) * .45; } }
      for (const { z, beds } of trampolines) { z.bounce = max(0, (z.bounce || 0) - dt * 2); for (const b of beds) if (b.userData.souffle) b.userData.souffle(z.bounce); else b.scale.y = 1 + sin(z.bounce * 14) * z.bounce * .9; }
      H.update?.(time, dt);
    },
  };
}
