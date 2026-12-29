// Le Manoir Hanté en version réaliste : vallée brumeuse, buttes moussues, cimetières, lanternes, manoirs, fantômes et chauves-souris d'après photo.
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { rnd, pick, Kit, scatter, cyl, cone, box } from './style.js';
import { rockery, rockMaterial, settle, plants, mist } from './nature.js';
import { T } from './images.js';
import CELLS from '../images/manoir.json';

const { sin, cos, PI, abs, floor, max, min } = Math, V = new THREE.Vector3(), LOW = -32, middle = z => frame(z).cx, beside = i => (i % 2 ? 1 : -1);
// Le sol : un vallon sous la piste, des collines sur les côtés
const ground = (x, z) => { const d = max(0, abs(x - middle(z)) - 40), side = min(1, d / 190); return LOW + 2.2 * sin(x * .045 + z * .021) * cos(z * .038) + side * side * (26 + 20 * sin(z * .011 + (x > middle(z) ? 2 : 0))) + side * 5 * sin(x * .03 + z * .02); };
const MOSS = 'vec3 moss = mix(vec3(.016, .026, .014), vec3(.062, .082, .034), rd) * (.6 + rv);', LOWLIGHT = `
    outgoingLight += vec3(.016, .10, .062) * smoothstep(${LOW + 14}., ${LOW - 3}., vWater.y) * (.4 + 1.2 * texture2D(roche, vWater.xz * .006 + time * .004).r);`;
const UP = 'float upw = inverseTransformDirection(normalize(vNormal), viewMatrix).y;';
const rockMat = rockMaterial(`
    ${UP} ${MOSS} vec3 stone = (diffuseColor.rgb * .8 + .1) * mix(vec3(.24, .24, .28), vec3(.36, .33, .31), smoothstep(.5, .8, rv)) * (rd * 2.1); diffuseColor.rgb = mix(stone, moss * 1.5, smoothstep(.25, .7, upw + (rd - .55) * .8 + (rv - .5) * .5));`, { force: .15, light: LOWLIGHT });
const groundMat = rockMaterial(`
    ${MOSS} float path = smoothstep(.56, .7, rv + (rd - .5) * .3); moss *= .55 + 1.1 * smoothstep(.3, .75, texture2D(roche, vWater.xz * .0043).r); diffuseColor.rgb = mix(moss * 1.1, vec3(.075, .058, .046) * (rd * 1.8), path);`, { force: 0, light: LOWLIGHT });
groundMat.map = groundMat.normalMap = null;

// Le fantôme qui vient chercher un coureur : une grande image toujours tournée vers la caméra.
export function esprit(scene) { return plants(scene, [{ type: 'fantome', x: 0, y: -999, z: 0, s: 11, sway: .5 }], { map: T.manoirElements, cells: CELLS, cols: 3, rows: 2, glow: 0, light: [1.15, 1.4, 1.32] }); }
export function manoir(scene) {
  const W = 1300, L = C.LENGTH + 1400, land = new THREE.PlaneGeometry(W, L, 90, 230).rotateX(-PI / 2), p = land.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + C.LENGTH / 2; p.setXYZ(i, p.getX(i), ground(p.getX(i), z), z); } land.computeVertexNormals();
  const soil = new THREE.Mesh(land, groundMat); scene.add(soil);

  // Buttes de roche moussue
  const { add, tower, solid, build } = rockery((x, z) => ground(x, z) - 4), sorts = [];
  for (let i = 0, s = BEGIN - 20; s < C.END + 90; s += 21, i++) {
    const d = beside(i), r = rnd(10, 16), f = frame(s), x = HALF + 9 + r * 1.35 + rnd() ** 2 * 30; place(V, s, d * x, 0); if (abs(V.x - middle(V.z)) < HALF + 6 + r) continue;
    sorts[solid.length] = pick(['arbre', 'tombe', 'courge', 'tombe']); tower(V.x, V.z, r, f.y + (d < 0 ? rnd(-14, 1) : rnd(-19, -8)), .3);
  }
  for (let i = 0; i < 24; i++) { const z = BEGIN - 40 + i * (C.END + 260) / 24, x = middle(z) + beside(i) * rnd(100, 200), r = rnd(16, 28); sorts[solid.length] = 'arbre'; tower(x, z, r, ground(x, z) + rnd(8, 26), .4, 1.1); }
  for (let i = 0; i < 130; i++) { const z = rnd(BEGIN - 60, C.END + 120), x = middle(z) + beside(i) * rnd(5, 150), s = rnd(1.5, 6); add(x, ground(x, z), z, s, .7); }

  // Arbres, tombes et citrouilles
  const things = [], put = (type, x, y, z, s) => things.push({ type, x, y, z, s }), SIZE = { arbre: [15, 25], tombe: [5, 7.5], citrouille: [3.6, 6] }, KIND = { arbre: ['arbre', 'tombe', 'citrouille', 'tombe'], tombe: ['tombe', 'tombe', 'citrouille', 'tombe', 'arbre'], courge: ['citrouille', 'citrouille', 'tombe', 'citrouille', 'arbre'] };
  const cliffs = build(scene, rockMat); settle(cliffs, solid, () => 8, (q, k, i) => { if (q.y < LOW + 3) return; const l = KIND[sorts[k]], type = i ? l[i % l.length] : l[0]; put(type, q.x, q.y, q.z, rnd(...SIZE[type]) * (type === 'arbre' && i ? .7 : 1)); }, .95);
  for (let i = 0; i < 150; i++) { const z = rnd(BEGIN - 60, C.END + 200), x = middle(z) + beside(i) * (HALF + 14 + rnd() ** 1.3 * 200); put('arbre', x, ground(x, z), z, rnd(18, 34)); }
  // Cimetières clôturés, avec leurs lanternes
  const iron = '#23262c', stone = '#7d7f86', fence = new Kit(), post = new Kit(), rails = [], posts = []; for (const y of [.8, 4]) fence.add(box, iron, 0, y, 0, 0, 0, 0, 10, .22, .22); for (let i = 0; i < 10; i++) { const x = i - 4.5; fence.add(cyl(.11, .11, 5, 5), iron, x, 2.5, 0); fence.add(cone(.24, .8, 5), iron, x, 5.3, 0); }
  post.add(box, stone, 0, 2.8, 0, 0, 0, 0, 1.9, 7, 1.9); post.add(box, stone, 0, 6.5, 0, 0, 0, 0, 2.5, .6, 2.5); post.add(cyl(.5, .8, .5, 6), iron, 0, 7, 0); for (let i = 0; i < 4; i++) post.add(box, iron, i & 1 ? .6 : -.6, 8.1, i & 2 ? .6 : -.6, 0, 0, 0, .14, 1.9, .14); post.add(cone(1.25, 1.1, 4), iron, 0, 9.6, 0, PI / 4); post.light(box, '#ffd27a', 0, 8.1, 0, 0, 1); post.light(box, '#ffb03c', 0, 8, 0, .8, .8);
  const yards = 22; for (let k = 0; k < yards; k++) {
    const z0 = -20 + k * (C.LENGTH + 60) / yards, d = beside(k), x0 = middle(z0) + d * rnd(HALF + 32, HALF + 58), n = 3, half = n * 5;
    for (const [ux, uz, sx, sz] of [[1, 0, 0, -1], [1, 0, 0, 1], [0, 1, 1, 0], [0, 1, -1, 0]]) for (let i = 0; i < n; i++) { if (sx === -d && i === 1) continue; const t = (i - 1) * 10, x = x0 + ux * t + sx * half, z = z0 + uz * t + sz * half; rails.push({ x, y: ground(x, z) - .4, z, r: ux ? 0 : PI / 2, s: 1 }); }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = x0 + a * half, z = z0 + b * half; posts.push({ x, y: ground(x, z) - .5, z, r: 0, s: 1 }); }
    for (let i = 0; i < 9; i++) { const x = x0 + (i % 3 - 1) * 9 + rnd(-1.5, 1.5), z = z0 + (floor(i / 3) - 1) * 9 + rnd(-1.5, 1.5); put(i % 5 === 3 ? 'citrouille' : 'tombe', x, ground(x, z), z, i % 5 === 3 ? rnd(3.5, 5) : rnd(5.5, 8)); }
  }
  scatter(scene, fence.bake(), rails); scatter(scene, post.bake(), posts);
  for (let i = things.length - 1; i > 0; i--) { const j = floor(rnd(0, i + 1)); [things[i], things[j]] = [things[j], things[i]]; }
  const sheet = { map: T.manoirElements, cells: CELLS, cols: 3, rows: 2, glow: 1 }, wood = plants(scene, things, { ...sheet, light: [.78, .80, .92] }), all = things.length;
  // Les manoirs, sur leurs collines
  const homes = []; for (let i = 0; i < 9; i++) { const z = 70 + i * (C.LENGTH + 180) / 9, x = middle(z) + beside(i) * rnd(105, 150); homes.push({ type: 'manoir', x, y: ground(x, z) - 2, z, s: rnd(62, 84) }); } plants(scene, homes, { ...sheet, light: [.8, .82, .98] });

  // Fantômes et chauves-souris, en mouvement
  const NG = 30, NB = 66, spirits = plants(scene, Array.from({ length: NG }, () => ({ type: 'fantome', x: 0, y: 0, z: 0, s: rnd(9, 13), sway: .5 })), { ...sheet, glow: 0, light: [1.0, 1.25, 1.18] }), bats = plants(scene, Array.from({ length: NB }, () => ({ type: 'chauve', x: 0, y: 0, z: 0, s: rnd(5, 8) })), { ...sheet, glow: 0, light: [1.15, 1.05, 1.3], flap: true });
  const move = (m, i, x, y, z) => { const a = m.geometry.attributes.at; a.array[i * 4] = x; a.array[i * 4 + 1] = y; a.array[i * 4 + 2] = z; a.needsUpdate = true; };

  // Nappes de brume verte
  const veils = []; for (let i = 0; i < 90; i++) { const z = BEGIN - 60 + i * (C.LENGTH + 380) / 90, x = middle(z) + beside(i) * rnd(20, 210); veils.push([x, ground(x, z) - 6, z, rnd(30, 56), rnd(.55, .85)]); }
  const fog = mist(scene, veils, { gain: [.32, .85, .62], plus: [.03, .16, .105], wide: 2.6, tall: .62, gris: true });
  return {
    setLight(on) { wood.geometry.instanceCount = floor(all * (on ? .6 : 1)); fog.geometry.instanceCount = on ? 24 : veils.length; },
    update(t) {
      for (let i = 0; i < NG; i++) { const s = 15 + i * C.LENGTH / NG + sin(t * .3 + i) * 12; place(V, s, beside(i) * (HALF + 13 + i % 3 * 8 + sin(t * .4 + i * 2) * 4), i % 4 * 3 - 4 + sin(t * 1.3 + i) * 2); move(spirits, i, V.x, V.y, V.z); }
      for (let i = 0; i < NB; i++) { const s = floor(i / 6) * C.LENGTH / 11 + 40, a = t * .7 + i * 1.05, r = 26 + i % 6 * 7; place(V, s, sin(a) * r, 22 + i % 5 * 4 + sin(t * 3 + i) * 2); move(bats, i, V.x, V.y, V.z + cos(a) * r); }
    },
  };
}
