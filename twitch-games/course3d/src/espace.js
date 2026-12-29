// La Station Croquette en version réaliste : nébuleuse, planètes, astéroïdes scannés, modules habités et vaisseaux en volume d'après photo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { eau, water, rnd, Kit, scatter, cyl, cone, box, dome, blob } from './style.js';
import { rockShapes, rockMaterial, plants, bodies } from './nature.js';
import { T } from './images.js';
import CELLS from '../images/espace.json'; import LEAVES from '../images/volcan.json'; import shipBytes from '../images/vaisseaux.bin';

const { sin, cos, PI, ceil, abs, atan2 } = Math, V = new THREE.Vector3(), O = new THREE.Object3D(), middle = z => frame(z).cx, TILT = -.95, beside = i => (i % 2 ? 1 : -1);
const rockMat = rockMaterial('diffuseColor.rgb = (diffuseColor.rgb * .8 + .1) * mix(vec3(.36, .33, .38), vec3(.52, .46, .44), smoothstep(.45, .75, rv)) * (rd * 2.1);', { force: 0 });
// Tôle : panneaux boulonnés, chacun d'un ton un peu différent
const hullMat = water(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .15 }), { force: 0, uniforms: { sable: { value: T.sable } }, head: 'uniform sampler2D sable;', color: `
    { vec3 hn = abs(normalize(cross(dFdx(vWater), dFdy(vWater)))); vec2 hp = (hn.y > .6 ? vWater.xz : hn.x > hn.z ? vWater.zy : vWater.xy) * vec2(.22, .34), hc = floor(hp), hf = abs(fract(hp) - .5), hw = fwidth(hp); float seam = max(smoothstep(.5 - .03 - hw.x, .5 - .01, hf.x), smoothstep(.5 - .04 - hw.y, .5 - .01, hf.y)) * clamp(1.2 - 3. * max(hw.x, hw.y), 0., 1.);
      diffuseColor.rgb *= (.82 + .3 * fract(sin(dot(hc, vec2(12.9, 78.2))) * 43758.5)) * (1. - .55 * seam) * (.7 + .5 * texture2D(sable, hp * .35).g); }` });
const shipMat = water(new THREE.MeshStandardMaterial({ map: T.espaceElements, roughness: .5 }), { force: 0, light: 'outgoingLight += diffuseColor.rgb * 2.2 * max(smoothstep(.12, .4, diffuseColor.g - diffuseColor.b) * smoothstep(.45, .8, diffuseColor.r), smoothstep(.15, .4, diffuseColor.g - diffuseColor.r) * smoothstep(.4, .7, diffuseColor.b));' });
const glassMat = new THREE.MeshStandardMaterial({ color: '#8fe0e8', roughness: .08, transparent: true, opacity: .24, depthWrite: false }); [rockMat, hullMat, shipMat, glassMat].forEach(m => { m.userData.garder = true; });

export function espace(scene) {
  // Planètes, très loin
  const E = C.END, planets = [['saturne', 760, -260, E + 1500, 980, 1], ['terre', -1250, -160, E + 900, 560, 1], ['lune', -820, 330, E + 1100, 150, 1], ['saturne', -1500, -500, -900, 1000, -1], ['terre', 1300, 100, -1200, 600, 1], ['lune', 1700, -350, C.LENGTH * .45, 520, 1], ['lune', -1700, 300, C.LENGTH * .35, 300, -1]].map(([type, x, y, z, s, dir]) => ({ type, x, y, z, s, dir }));
  plants(scene, planets, { map: T.espaceElements, cells: CELLS, cols: 3, rows: 2, cell: 768, plat: true, haze: false, light: [1, 1, 1] });

  // Astéroïdes : un champ immobile, et de gros blocs qui tournent
  const fields = rockShapes().map(() => []); for (let i = 0; i < 300; i++) { const z = rnd(BEGIN - 120, E + 320), d = beside(i), y = rnd(-95, 60), x = middle(z) + d * (HALF + 24 + rnd() ** 1.5 * 260); fields[i % 4].push({ x, y, z, s: rnd() < .2 ? rnd(9, 20) : rnd(1.2, 7), r: rnd(0, 6.3), tilt: rnd(0, 6.3), roll: rnd(0, 6.3) }); }
  const rocks = rockShapes().flatMap((g, i) => scatter(scene, [g], fields[i], null, rockMat));
  const tumble = rockShapes().map((g, k) => { const m = new THREE.InstancedMesh(g, rockMat, 8); m.frustumCulled = false; scene.add(m); return { m, l: Array.from({ length: 8 }, (_, i) => { const z = 20 + (i * 4 + k) * (E + 60) / 32, d = beside(i + k); return { x: middle(z) + d * rnd(HALF + 26, HALF + 70), y: frame(z).y + rnd(-26, 16), z, s: rnd(5, 12), a: rnd(0, 6), w: rnd(.08, .3) }; }) }; });

  // Modules habités le long de la piste
  const steel = '#c9ccd6', dark = '#5d6270', warm = '#ffd08a', cyan = '#58d8ff', tube = new Kit(), garden = new Kit(), wing = new Kit(), turn = PI / 2;
  tube.add(cyl(5, 5, 46, 20), steel, 0, 0, 0, 0, turn); for (const z of [-23, -9, 9, 23]) tube.add(cyl(5.9, 5.9, 1.6, 20), dark, 0, 0, z, 0, turn); tube.add(new THREE.TorusGeometry(9.5, 1.7, 10, 28), steel, 0, 0, 0); for (let i = 0; i < 4; i++) tube.add(box, dark, cos(i * turn + .8) * 6.6, sin(i * turn + .8) * 6.6, 0, 0, 0, i * turn + .8, 5, 1, 1);
  for (let i = 0; i < 14; i++) tube.light(box, i % 4 === 3 ? cyan : warm, cos(i * PI / 7) * 11.1, sin(i * PI / 7) * 11.1, 0, 0, .75); for (const d of [-1, 1]) for (const [a, l] of [[0, 1], [.62, .8]]) for (let i = 0; i < 6; i++) { const z = (i < 3 ? -20.6 + i * 3.6 : 13.4 + (i - 3) * 3.6); tube.add(box, i % 5 === 4 ? cyan : warm, d * cos(a) * 4.95, sin(a) * 4.95, z, 0, 0, d * a, .3, 1.5 * l, 2.7, true); } tube.add(cyl(3, 4.6, 4, 16), dark, 0, 0, 25.5, 0, turn); tube.add(cyl(4.6, 3, 4, 16), dark, 0, 0, -25.5, 0, turn);
  for (const x of [-3, 2]) { tube.add(cyl(.18, .25, 6, 5), dark, x, 7.4, -14); tube.light(blob, '#ff4a3a', x, 10.6, -14, 0, .4); }
  garden.add(cyl(10.5, 9, 4, 28), steel, 0, -2); garden.add(cyl(11.1, 11.1, .9, 28), dark, 0, -.2); garden.add(cyl(9, 3.5, 5, 24), dark, 0, -6.4); garden.add(cyl(9.8, 9.8, .5, 24), '#3d2a1c', 0, .3); for (let i = 0; i < 20; i++) garden.light(box, i % 5 ? warm : cyan, sin(i * PI / 10) * 10.1, -1.9, cos(i * PI / 10) * 10.1, i * PI / 10, 1); garden.light(cyl(1.6, 1, 1, 12), cyan, 0, -9.3, 0);
  for (let i = 0; i < 6; i++) garden.add(new THREE.TorusGeometry(10, .16, 5, 26, PI), steel, 0, .2, 0, i * PI / 6); for (const h of [.35, .75]) garden.add(new THREE.TorusGeometry(10 * cos(h), .14, 5, 32), steel, 0, .2 + 10 * sin(h), 0, 0, turn);
  wing.add(cyl(.5, .7, 14, 8), dark, 0, 0); for (const d of [-1, 1]) { wing.add(box, steel, d * 9.5, 7, 0, 0, TILT, 0, 16.6, .35, 10.6); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) for (const u of [-.25, .25]) { const v = (j - 2) * 2.05; wing.add(box, (i + j) % 2 ? '#1d3f9e' : '#2a55c8', d * (2.5 + i * 2), 7 + u * cos(TILT) - v * sin(TILT), v * cos(TILT) + u * sin(TILT), 0, TILT, 0, 1.85, .12, 1.9); } }
  const tubes = [], domes = [], wings = [], green = []; for (let i = 0, s = -30; s < E + 40; s += 47, i++) {
    const d = i % 4 < 2 ? 1 : -1, f = frame(s), off = HALF + 40 + (i % 3) * 9, y = f.y + (d > 0 ? rnd(-14, 0) : rnd(-22, -10)); place(V, s, d * off, 0); if (abs(V.x - middle(V.z)) < HALF + 22) continue;
    if (i % 3 !== 2) { tubes.push({ x: V.x, y, z: V.z, r: f.th, s: 1 }); if (i % 3 === 0) wings.push({ x: V.x, y: y + 11, z: V.z + 14, r: f.th, s: 1 }); } else { const s1 = 1.25, gy = y + 2; domes.push({ x: V.x, y: gy, z: V.z, r: rnd(0, 6), s: s1 }); for (let k = 0; k < 9; k++) { const a = k * 2.4, q = k ? 3 + k * .5 : 0; green.push({ type: k % 3 ? 'fougere' : 'palmier', x: V.x + sin(a) * q * s1, y: gy + .8, z: V.z + cos(a) * q * s1, s: k % 3 ? rnd(4, 6) : k ? 6.5 : 9, sway: .1 }); } }
  }
  scatter(scene, tube.bake(), tubes, null, hullMat); scatter(scene, garden.bake(), domes, null, hullMat); scatter(scene, wing.bake(), wings, null, hullMat); plants(scene, green, { map: T.volcanPlantes, cells: LEAVES, cols: 3, rows: 2, light: [1.1, 1.15, 1] }); scatter(scene, [dome.clone().scale(10, 10, 10).translate(0, .3, 0)], domes, null, glassMat);

  // Propulseurs qui portent la piste
  const jet = new Kit(), jets = []; for (const x of [-10, 10]) { jet.add(cyl(3, 4, 5, 18), steel, x, 0); jet.add(cyl(4.3, 4.3, 1, 18), dark, x, -2.4); jet.light(cyl(2.9, 2.9, .3, 18), '#bfeaff', x, -2.9, 0, 0, 1); } for (let s = BEGIN + 14; s < E; s += 34) { if (C.gaps.some(g => s > g.a - 5 && s < g.b + 5)) continue; place(V, s, 0, -5.6); jets.push({ x: V.x, y: V.y, z: V.z, r: frame(s).th }); }
  scatter(scene, jet.bake(), jets, null, hullMat);
  const plumes = new THREE.InstancedMesh(mergeGeometries([-10, 10].map(x => cone(3.1, 15, 18).rotateX(PI).translate(x, -10.4, 0))), flame('#2f8dff', '#dff6ff'), jets.length); jets.forEach((o, i) => { O.position.set(o.x, o.y, o.z); O.rotation.set(0, o.r, 0); O.scale.setScalar(1); O.updateMatrix(); plumes.setMatrixAt(i, O.matrix); }); plumes.frustumCulled = false; plumes.renderOrder = 3; scene.add(plumes);

  // Vaisseaux en volume : satellites, fusées et grandes stations
  const [satellite, fusee, station] = bodies(shipBytes, SIZES, 3, 2), ROLL = 1.2, fleet = (g, n) => { const m = new THREE.InstancedMesh(g, shipMat, n); m.frustumCulled = false; scene.add(m); return m; }, NS = 9, NF = 8, NB = 7, sats = fleet(satellite, NS), ships = fleet(fusee.rotateY(ROLL), NF), bases = fleet(station, NB);
  const fire = new THREE.InstancedMesh(mergeGeometries([-.075, .075].map(x => cone(.052, .5, 12).rotateX(PI).translate(x, -.71, 0).rotateY(ROLL))), flame('#ff6a10', '#fff0b0'), NF); fire.frustumCulled = false; fire.renderOrder = 3; scene.add(fire);
  const homes = Array.from({ length: NB }, (_, i) => { const z = 110 + i * (E + 100) / NB, d = beside(i); return { x: middle(z) + d * rnd(105, 150), y: rnd(-20, 22), z, r: PI + d * -.5 + rnd(-.2, .2), s: rnd(85, 120) }; });
  const orbit = Array.from({ length: NS }, (_, i) => { const z = 60 + i * (E + 40) / NS; return { x: middle(z) - beside(i) * rnd(52, 84), y: frame(z).y + rnd(6, 26), z, s: rnd(24, 34), a: rnd(0, 6) }; });
  return {
    setLight(on) { rocks.forEach(m => { m.count = on ? ceil(m.instanceMatrix.count / 2) : m.instanceMatrix.count; }); },
    update(t, dt, eye) {
      homes.forEach((o, i) => { const look = atan2(eye.x - o.x, eye.z - o.z); O.position.set(o.x, o.y, o.z); O.rotation.set(0, look + .45 * sin(o.r * 9 + t * .06), 0); O.scale.setScalar(o.s); O.updateMatrix(); bases.setMatrixAt(i, O.matrix); }); bases.instanceMatrix.needsUpdate = true; // elles montrent toujours leur flanc
      tumble.forEach(({ m, l }) => { l.forEach((o, i) => { O.position.set(o.x, o.y + sin(t * .4 + o.a) * 1.5, o.z); O.rotation.set(o.a + t * o.w, t * o.w * .7, o.a); O.scale.setScalar(o.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; });
      orbit.forEach((o, i) => { O.position.set(o.x, o.y + sin(t * .5 + o.a) * 2, o.z); O.rotation.set(sin(t * .3 + o.a) * .15, PI + sin(t * .22 + o.a) * .7, sin(t * .17 + o.a) * .25); O.scale.setScalar(o.s); O.updateMatrix(); sats.setMatrixAt(i, O.matrix); }); sats.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NF; i++) { const s = (i * 173 + t * (30 + i * 3)) % (C.LENGTH + 300) - 150; place(O.position, s, beside(i) * (48 + i % 3 * 17), 12 + i % 4 * 9 + sin(t + i) * 4); O.rotation.set(PI / 2 - cos(t + i) * .08, 0, -frame(s).th + sin(t * .7 + i) * .1); O.rotation.order = 'XYZ'; O.scale.setScalar(30); O.updateMatrix(); ships.setMatrixAt(i, O.matrix); O.scale.y = 30 * (1 + .12 * sin(t * 31 + i * 2)); O.updateMatrix(); fire.setMatrixAt(i, O.matrix); } ships.instanceMatrix.needsUpdate = fire.instanceMatrix.needsUpdate = true;
    },
  };
}
const SIZES = [[3, 754, 4500], [4, 752, 4500], [5, 1994, 12000]];
// Flamme : blanche à la tuyère, colorée puis transparente vers la pointe
const flame = (edge, heart) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: eau.time, edge: { value: new THREE.Color(edge) }, heart: { value: new THREE.Color(heart) } },
  vertexShader: 'varying float v, f; uniform float time; void main(){ v = uv.y; vec4 p = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); vec3 n = normalize(mat3(viewMatrix) * mat3(instanceMatrix) * normal); f = pow(abs(dot(n, normalize(-p.xyz))), 1.6) * (.88 + .12 * sin(time * 37. + instanceMatrix[3].z)); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying float v, f; uniform vec3 edge, heart; void main(){ float a = pow(1. - v, 1.7) * f; gl_FragColor = vec4(mix(edge, heart, pow(1. - v, 5.)) * 1.3, a); }' });
