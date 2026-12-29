// La Jungle Perdue : une rivière au fond d'une vallée, des ruines de temples mangées par la mousse, des cascades et une végétation d'après de vraies plantes (Poly Haven, domaine public).
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { eau, rnd, pick, scatter, blob, cone } from './style.js';
import { rockery, rockMaterial, settle, plants, flows, mist, panorama, PANO_GLSL } from './nature.js';
import { Forge, matiere, bloc, tailler, facettes, tuyau, une } from './forge.js';
import { THEMES } from './mondes.js';
import { T } from './images.js';
import CELLS from '../images/jungle.json'; import VOLCAN from '../images/volcan.json';

const { sin, cos, PI, abs, floor, max, min } = Math, V = new THREE.Vector3(), EAU = -33, middle = z => frame(z).cx, beside = i => (i % 2 ? 1 : -1);
const lit = z => middle(z) + 34 * sin(z * .0105) + 12 * sin(z * .031); // la rivière serpente d'un côté puis de l'autre
const ground = (x, z) => { const r = abs(x - lit(z)) - 24, d = max(0, abs(x - middle(z)) - 60), u = min(1, d / 190); return EAU - 4 + min(5.5, max(-3, r * .32)) + min(1, max(0, r / 14)) * (3 + 2.4 * sin(x * .05 + z * .023) * cos(z * .041)) + u * u * (34 + 22 * sin(z * .012 + (x > middle(z) ? 2 : 0))); };
const MOUSSE = 'vec3 moss = mix(vec3(.022, .062, .006), vec3(.135, .225, .020), rd) * (.55 + rv);';
const rockMat = rockMaterial(`
    float upw = inverseTransformDirection(normalize(vNormal), viewMatrix).y; ${MOUSSE} vec3 stone = (diffuseColor.rgb * .8 + .1) * mix(vec3(.23, .21, .16), vec3(.42, .37, .27), smoothstep(.45, .8, rv)) * (rd * 2.1); diffuseColor.rgb = mix(stone, moss * 1.5, smoothstep(.0, .55, upw + (rd - .55) * .9 + (rv - .5) * .9));`, { force: .5 });
const groundMat = rockMaterial(`
    ${MOUSSE} float rive = smoothstep(${(EAU + 2.4).toFixed(1)}, ${EAU.toFixed(1)}, vWater.y + (rd - .5) * 2.); moss *= .5 + 1.2 * smoothstep(.3, .75, texture2D(roche, vWater.xz * .0043).r); diffuseColor.rgb = mix(mix(moss * 1.25, vec3(.10, .068, .034) * (rd * 1.8), smoothstep(.60, .74, rv + (rd - .5) * .3)), vec3(.30, .235, .145) * (.5 + rd), rive);`, { force: .4 });
groundMat.map = groundMat.normalMap = null;
// La pierre taillée des ruines : claire au soleil, verte dès qu'elle est à plat
export const RUINE = `float mou = brut * smoothstep(.15, .85, vNor.y + (rd - .5) * 1.1 + (rv - .5) * .9), coule = brut * smoothstep(.52, .72, texture2D(roche, vec2(vLoc.x + vLoc.z, vLoc.y * .22) * .11).r) * .75; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .135, .022) * (.45 + 1.1 * rd), max(mou * .92, coule));`;

const PIERRE = ['#b3a684', '#9c9070', '#c4b894'];
const pyramide = une(() => { // sept étages, un escalier devant, un petit temple au sommet
  const k = new Forge(); for (let i = 0; i < 7; i++) { const w = 62 - i * 7.6; k.add(tailler(bloc(w, 5.4, w, .5), .3), PIERRE[i % 3], [0, i * 5.4 + 2.7, 0]); k.add(bloc(w + 1.4, .9, w + 1.4, .2), PIERRE[2], [0, i * 5.4 + 5.3, 0]); }
  for (const d of [-1, 1]) { for (let i = 0; i < 19; i++) k.add(bloc(12, 2.1, 2, .12), PIERRE[i % 2], [d * (32.6 - i * 1.32), i * 2 + 1, 0], [0, PI / 2, 0]); for (const e of [-1, 1]) k.add(bloc(46, 2.4, 1.8, .2), PIERRE[2], [d * 20.4, 20, e * 6.8], [0, 0, -d * .985]); }
  k.add(tailler(bloc(14, 9, 14, .4), .2), PIERRE[1], [0, 42, 0]); k.add(bloc(17, 2, 17, .3), PIERRE[2], [0, 47.4, 0]); for (const d of [-1, 1]) { k.add(bloc(.6, 6.4, 5, .1), '#1a160e', [d * 7, 41, 0], [], 1, .5); for (const e of [-1, 1]) k.add(facettes(new THREE.ConeGeometry(2.4, 5, 4)), PIERRE[0], [e * 4.6, 51, d * 4.6], [0, PI / 4, 0]); } return k.fin();
});
const idole = une(() => { // une tête de chat géante, à moitié mangée par la mousse
  const k = new Forge(); k.add(tailler(bloc(15, 4, 13, .5), .3), PIERRE[1], [0, 2, 0]); k.add(tailler(new THREE.BoxGeometry(13, 11, 10, 4, 4, 3), .7), PIERRE[0], [0, 9.4, 0]); k.add(tailler(bloc(14.4, 2, 11.4, .4), .2), PIERRE[2], [0, 13.6, -.2]);
  for (const e of [-1, 1]) { k.add(facettes(new THREE.ConeGeometry(3.4, 6.4, 4)), PIERRE[0], [e * 4.4, 17.4, 0], [0, PI / 4, -e * .14], [1, 1, .7]); k.add(bloc(3.9, 2.5, 1, .4), '#141008', [e * 3.2, 10.8, -5], [0, 0, e * .16], 1, .5); k.add(bloc(1.1, 2, .7, .2), '#ffcf52', [e * 3.2, 10.8, -5.4], [], 1, 2); for (let i = 0; i < 3; i++) k.add(bloc(3.6, .42, .5, .1), PIERRE[2], [e * 5.1, 7.8 - i * 1.1, -5.2], [0, 0, e * (.18 - i * .16)]); k.add(tailler(bloc(3, 6, 3.4, .4), .2), PIERRE[1], [e * 4.6, 3, -6.4]); }
  k.add(facettes(new THREE.ConeGeometry(1.3, 1.6, 3)), PIERRE[2], [0, 8.7, -5.5], [PI, 0, 0]); k.add(bloc(5.4, 1.5, .8, .3), '#141008', [0, 6.7, -5], [], 1, .5); for (let i = 0; i < 4; i++) k.add(facettes(new THREE.ConeGeometry(.5, 1.2, 4)), PIERRE[2], [-1.9 + i * 1.27, 7, -5.4], [PI, 0, 0]); return k.fin();
});
const portail = une(() => { // un arc brisé
  const k = new Forge(); for (const d of [-1, 1]) for (let i = 0; i < (d > 0 ? 6 : 5); i++) k.add(tailler(bloc(4.6 - i * .12, 4, 4.6, .4), .3), PIERRE[i % 3], [d * 9 + sin(i * 2.2) * .3, 2 + i * 4, cos(i * 3) * .3], [0, sin(i * 4) * .06, 0]);
  k.add(tailler(bloc(14, 4.2, 5, .5), .4), PIERRE[2], [4.6, 26, 0], [0, 0, -.05]); k.add(tailler(bloc(8, 4, 5, .5), .4), PIERRE[1], [-7, 1.4, 6], [.3, .5, .2]); k.add(tailler(bloc(5, 4, 4.4, .5), .4), PIERRE[0], [-2, 1, -7], [.2, 1.1, .1]); return k.fin();
});
const colonnes = une(() => { const k = new Forge(); for (const [x, z, h, a] of [[-7, 0, 15, 0], [0, 2, 9, 0], [7, -1, 13, .04]]) { for (let i = 0; i * 2.4 < h; i++) k.add(tailler(new THREE.CylinderGeometry(1.75, 1.85, 2.3, 9), .16), PIERRE[i % 3], [x + i * a, 1.2 + i * 2.4, z], [0, i, 0]); if (h > 12) k.add(tailler(bloc(5, 1.5, 5, .3), .15), PIERRE[2], [x + .2, h + 1.6, z]); } k.add(tailler(new THREE.CylinderGeometry(1.8, 1.8, 11, 9).rotateZ(PI / 2), .3), PIERRE[1], [3, 1.4, 8], [0, .4, 0]); return k.fin(); });
const kapok = une(() => { // un arbre géant à contreforts, avec ses lianes
  const k = new Forge(), g = new THREE.CylinderGeometry(3.2, 6.6, 92, 14, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 46, z = p.getZ(i), a = Math.atan2(z, x), b = Math.exp(-y / 13), n = 1 + .10 * sin(a * 5 + y * .06) + b * 1.35 * max(0, cos(a * 5)) ** 2; p.setXYZ(i, x * n + 2.6 * sin(y * .035), y, z * n + 1.6 * sin(y * .05 + 2)); } g.computeVertexNormals(); k.add(g, '#8a745a');
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + .3, y = 62 + i * 6; k.add(tuyau([[0, y, 0], [sin(a) * 9, y + 7, cos(a) * 9], [sin(a) * 21, y + 11, cos(a) * 21]], 1.25, 6, 5), '#7d694f'); } for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 6 + i % 4 * 4, y = 74 + i % 3 * 4, bas = 24 + i % 4 * 9; k.add(tuyau([[sin(a) * r, y, cos(a) * r], [sin(a) * r * 1.1, (y + bas) / 2, cos(a) * r * 1.05], [sin(a) * r * .95, bas, cos(a) * r]], .22, 4, 4), '#4c5a2a', [], [], 1, .5); } return k.fin();
});

export function jungle(scene) {
  const ruine = matiere({ taille: .075, bosse: .55, rugueux: .95, plus: RUINE });
  const W = 1300, L = C.LENGTH + 1400, land = new THREE.PlaneGeometry(W, L, 96, 230).rotateX(-PI / 2), p = land.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + C.LENGTH / 2; p.setXYZ(i, p.getX(i), ground(p.getX(i), z), z); } land.computeVertexNormals(); scene.add(new THREE.Mesh(land, groundMat));

  // La rivière : vert émeraude au fond, reflets du ciel et écume le long du courant
  const river = new THREE.PlaneGeometry(120, L, 1, 230).rotateX(-PI / 2), q = river.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i) + C.LENGTH / 2; q.setXYZ(i, q.getX(i) + lit(z), EAU, z); }
  scene.add(new THREE.Mesh(river, new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...panorama(THEMES.jungle.lointain), time: eau.time, reflets: eau.reflets, roche: { value: T.roche } },
    vertexShader: `varying vec3 w; varying vec2 u;
      #include <fog_pars_vertex>
      void main(){ w = position; u = uv; vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D reflets, roche; uniform float time; varying vec3 w; varying vec2 u;
      #include <common>
      #include <fog_pars_fragment>
      ${PANO_GLSL}
      void main(){ vec2 p = w.xz * vec2(.030, .014) + vec2(0., time * .022); float a = texture2D(roche, p + texture2D(roche, w.xz * .009).rg * .35).r, b = texture2D(roche, p * 2.3 + vec2(.4, time * .035)).r, rive = smoothstep(.30, .19, abs(u.x - .5));
        vec3 vers = normalize(w - cameraPosition), n = normalize(vec3((a - .5) * .5, 1., (b - .5) * .4)), r = reflect(vers, n); float f = .10 + .85 * pow(1. - max(dot(-vers, n), 0.), 3.);
        vec3 k = mix(vec3(.09, .20, .10), vec3(.008, .115, .085), rive) * (.75 + .5 * a); k = mix(k, pano(normalize(vec3(r.x, abs(r.y) + .03, r.z))) * .9, clamp(f, 0., 1.));
        float ecume = smoothstep(.62, .78, a * .6 + b * .5) * (.35 + .65 * smoothstep(.7, .1, rive)); k = mix(k, vec3(.82, .92, .86), ecume * .7);
        gl_FragColor = vec4(k, 1.);
        #include <fog_fragment>
      }` })));

  // Rochers moussus et cascades
  const { add, tower, solid, build } = rockery((x, z) => ground(x, z) - 4), falls = [], sorte = [];
  for (let i = 0, s = BEGIN - 20; s < C.END + 90; s += 23, i++) {
    const d = beside(i), r = rnd(10, 16), f = frame(s), x = HALF + 10 + r * 1.35 + rnd() ** 2 * 30; place(V, s, d * x, 0); if (abs(V.x - middle(V.z)) < HALF + 6 + r) continue;
    const top = f.y + (d < 0 ? rnd(-13, 1) : rnd(-19, -8)); sorte[solid.length] = 'pres'; tower(V.x, V.z, r, top, .35); if (i % 4 === 1) falls.push([V.x, V.z, r, top, -d]);
  }
  for (let i = 0; i < 26; i++) { const z = BEGIN - 40 + i * (C.END + 260) / 26, x = middle(z) + beside(i) * rnd(105, 200), r = rnd(18, 32), top = ground(x, z) + rnd(26, 62); sorte[solid.length] = 'loin'; tower(x, z, r, top, .4, 1.1); if (i % 2) falls.push([x, z, r, top, -beside(i)]); }
  for (let i = 0; i < 120; i++) { const z = rnd(BEGIN - 60, C.END + 120), x = lit(z) + beside(i) * rnd(12, 60), s = rnd(1.5, 6); add(x, ground(x, z), z, s, .7); }
  const cliffs = build(scene, rockMat);

  // Ruines : pyramides au loin, têtes de chat, arcs et colonnes plus près
  const ruines = { pyr: [], tete: [], arc: [], col: [] }, LIBRE = (x, z, r) => abs(x - middle(z)) > HALF + r + 4 && !solid.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + r * .55);
  for (let i = 0; i < 9; i++) for (let t = 0; t < 8; t++) { const z = 60 + (C.LENGTH - 40) * (i + rnd(-.25, .25)) / 8.2, x = middle(z) + beside(i) * rnd(104, 150); if (!LIBRE(x, z, 34)) continue; ruines.pyr.push({ x, y: ground(x, z) - 4, z, r: pick([0, PI / 2]) + rnd(-.1, .1), s: rnd(.85, 1.15) }); solid.push([x, z, 32]); break; }
  const pose = (l, n, r, d0, d1, haut, tour) => { for (let i = 0; i < n; i++) for (let t = 0; t < 12; t++) { const s = (C.LENGTH + 40) * (i + rnd()) / n, d = beside(i + floor(t / 6)), z = s; const x = middle(z) + d * rnd(d0, d1); if (!LIBRE(x, z, r)) continue; const y = max(ground(x, z) - 1.5, haut === undefined ? -99 : frame(z).y + haut); l.push({ x, y, z, r: tour(d), s: rnd(.9, 1.25), d }); solid.push([x, z, r]); break; } };
  pose(ruines.tete, 9, 9, 36, 60, -21, d => d * PI / 2 + rnd(-.5, .1)); pose(ruines.arc, 10, 11, 34, 80, undefined, () => rnd(0, PI)); pose(ruines.col, 13, 10, 32, 80, undefined, () => rnd(0, PI));
  scatter(scene, [pyramide()], ruines.pyr, null, ruine); scatter(scene, [idole()], ruines.tete, null, ruine); scatter(scene, [portail()], ruines.arc, null, ruine); scatter(scene, [colonnes()], ruines.col, null, ruine);
  const socle = ruines.tete.filter(o => o.y > ground(o.x, o.z) + 1).map(o => ({ ...o, r: 0, y: o.y - 43 })), bloque = new Forge(); for (let i = 0; i < 6; i++) bloque.add(tailler(bloc(13 + i * .5, 7.6, 12 + i * .5, .7), .5), PIERRE[(i + 1) % 3], [0, 40 - i * 7.4, 0], [0, i * .05, 0]); scatter(scene, [bloque.fin()], socle, null, ruine);
  const troncs = []; pose(troncs, 15, 9, 40, 92, undefined, () => rnd(0, 6)); scatter(scene, [kapok()], troncs, null, ruine);

  // La végétation : d'abord sur les rochers, puis au sol
  const flore = [], palmes = [], met = (type, x, y, z, s, sway) => flore.push({ type, x, y, z, s, sway }), PETIT = ['anthurium', 'calathea', 'fougere', 'tige', 'fougere', 'anthurium'], TAILLE = { grand: [17, 28], fin: [15, 25], anthurium: [5, 9], calathea: [5, 9], fougere: [5, 9], tige: [6, 11], feuillage: [8, 14] };
  const plante = (type, x, y, z, k = 1) => met(type, x, y - .3, z, rnd(...TAILLE[type]) * k, type === 'grand' || type === 'fin' ? .1 : .28);
  settle(cliffs, solid.slice(0, sorte.length), r => 9 + r * .2, (h, k, i) => { if (h.y < EAU + 2) return; if (i % 5 === 0 && sorte[k] === 'loin') plante(pick(['grand', 'fin']), h.x, h.y, h.z); else if (i % 6 === 1) palmes.push({ type: 'palmier', x: h.x, y: h.y - .5, z: h.z, s: rnd(11, 18), sway: .35 }); else plante(pick(PETIT), h.x, h.y, h.z); }, .95);
  for (let i = 0; i < 330; i++) { const z = rnd(BEGIN - 60, C.END + 220), x = middle(z) + beside(i) * (HALF + 14 + rnd() ** 1.2 * 230); if (abs(x - lit(z)) < 31) continue; const t = i % 7; if (t === 3) palmes.push({ type: 'palmier', x, y: ground(x, z) - 1, z, s: rnd(22, 38), sway: .3 }); else plante(t < 3 ? 'grand' : t < 5 ? 'fin' : 'feuillage', x, ground(x, z), z, t < 5 ? 1.5 : 1.3); }
  for (let i = 0; i < 190; i++) { const z = rnd(BEGIN - 60, C.END + 120), x = lit(z) + beside(i) * rnd(28, 62); plante(pick(PETIT), x, ground(x, z), z, 1.25); }
  for (const o of ruines.pyr) for (let i = 0; i < 7; i++) { const e = 1 + i % 5, a = rnd(0, 6.3), w = (31 - e * 3.8) * o.s; plante(pick(['fougere', 'fougere', 'calathea', 'fin']), o.x + sin(a) * w, o.y + e * 5.7 * o.s, o.z + cos(a) * w, .8); }
  for (const o of troncs) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? rnd(8, 24) : 0; met('grand', o.x + sin(a) * r, o.y + rnd(66, 80) * o.s, o.z + cos(a) * r, rnd(26, 36), .08); } for (let i = 0; i < 6; i++) { const a = i * 1.05, r = rnd(6, 20); met('liane', o.x + sin(a) * r, o.y + rnd(34, 50) * o.s, o.z + cos(a) * r, rnd(22, 32), .12); } }
  for (const l of [flore, palmes]) for (let i = l.length - 1; i > 0; i--) { const j = floor(rnd(0, i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  const vert = plants(scene, flore, { map: T.junglePlantes, cells: CELLS, cols: 4, rows: 2, light: [.92, 1.06, .5] }), palmier = plants(scene, palmes, { map: T.volcanPlantes, cells: VOLCAN, cols: 3, rows: 2, light: [1.05, 1.12, .58] }), n1 = flore.length, n2 = palmes.length;

  // Cascades
  scene.add(new THREE.Mesh(flows(cliffs, falls, EAU), new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: eau.time, roche: { value: T.roche } },
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D roche; uniform float time; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ float e = 1. - abs(vUv.x * 2. - 1.), a = texture2D(roche, vec2(vUv.x * .55 + .3, vUv.y * .16 - time * .20)).r, b = texture2D(roche, vec2(vUv.x * 1.7, vUv.y * .33 - time * .36)).r; float eau = smoothstep(.30, .62, a * .6 + b * .5); if (e < .01) discard;
        gl_FragColor = vec4(mix(vec3(.30, .55, .52), vec3(1.02, 1.08, 1.05), eau), smoothstep(.0, .32 + .3 * b, e) * (.62 + .38 * eau));
        #include <fog_fragment>
      }` })));

  // Brume au fond de la vallée et au pied des cascades
  const voiles = []; for (let i = 0; i < 70; i++) { const z = BEGIN - 60 + i * (C.LENGTH + 380) / 70, x = middle(z) + beside(i) * rnd(18, 200); voiles.push([x, ground(x, z) - 5, z, rnd(28, 52), rnd(.38, .62)]); } for (const [x, z, r, , d] of falls) voiles.push([x + d * r * 1.2, EAU - 3, z, rnd(20, 28), .85]);
  const brume = mist(scene, voiles, { gain: [.60, .62, .48], plus: [.44, .52, .34], wide: 2.3, tall: .62, gris: true });

  // Des aras qui traversent la vallée
  const oiseaux = [['#e3252c', '#1f5fe0', '#ffc91f'], ['#1b78e6', '#ffb51c', '#1b78e6'], ['#28b04a', '#e3252c', '#ffd21a']].flatMap((c, n) => [0, 1].map(i => { const g = new THREE.Group(), k = new Forge(); k.add(blob, c[0], [0, 0, 0], [], [.5, .5, 1.25], 1); k.add(blob, c[0], [0, .35, 1.15], [], .5, 1); k.add(blob, '#fff6e6', [0, .32, 1.4], [], [.42, .3, .3], 1); k.add(cone(.2, .5, 6), '#2a2420', [0, .2, 1.8], [2.2, 0, 0], 1, 1); k.add(blob, c[1], [0, -.05, -2], [], [.26, .1, 1.7], 1); g.add(new THREE.Mesh(k.fin(), ruine));
    const ailes = [-1, 1].map(d => { const w = new Forge(); w.add(blob, c[2], [d * .9, 0, .1], [], [1, .09, .62], 1); w.add(blob, c[1], [d * 2.1, 0, -.15], [0, d * .3, 0], [1.1, .07, .42], 1); const m = new THREE.Mesh(w.fin(), ruine); g.add(m); return m; }); g.scale.setScalar(1.25); scene.add(g); return { g, ailes, n: n * 2 + i }; }));
  return {
    setLight(on) { vert.geometry.instanceCount = floor(n1 * (on ? .55 : 1)); palmier.geometry.instanceCount = floor(n2 * (on ? .55 : 1)); brume.geometry.instanceCount = on ? 24 : voiles.length; },
    update(t) { for (const { g, ailes, n } of oiseaux) { const s = (t * (9 + n) + n * C.LENGTH / 6) % (C.LENGTH + 60), x = (n % 2 ? 1 : -1) * (HALF + 12 + 9 * sin(t * .23 + n)), y = 13 + n % 3 * 5 + 2.5 * sin(t * .7 + n * 2); place(g.position, s, x, y); place(V, s + 3, x, y); g.lookAt(V); const a = sin(t * 9 + n * 2) * .75 * (.6 + .4 * sin(t * .5 + n)); ailes[0].rotation.z = -a; ailes[1].rotation.z = a; } },
  };
}
