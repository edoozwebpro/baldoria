// Les six mondes : couleurs, lumière et paysage autour de la piste.
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { mat, solidMat, glowMat, Kit, scatter, canvas, cyl, cone, box, ball, blob, dome, rock, rnd, pick, graine } from './style.js';
import { buildVille } from './ville.js';

const { sin, cos, PI, abs, floor, max } = Math, G = -46, V = new THREE.Vector3();
const basic = o => new THREE.MeshBasicMaterial(o);

export const THEMES = {
  ville: {
    ciel: ['#0a5fe0', '#1f8cff', '#6cc4ff', '#d6f2ff'], soleil: [.5, .5, 1, '#fff6b0', 1], lumiere: ['#ffffff', 2.5], ambiance: ['#cfe4ff', '#7f9be0', 1.5], brume: ['#bfe6ff', 200, 620], encre: '#141040',
    piste: { sol: ['#9aa2e6', '#8a92dc', '#ffffff'], motif: 'route', bord: ['#ff2430', '#ffffff'], cote: '#4a3fc4', pilier: '#e8ecff', obstacles: ['#ff2430', '#ffc400'], cadre: '#2a1f9e', dalles: ['#ffc400', '#ffe14d'] }, build: buildVille, nuages: '#ffffff',
  },
  volcan: {
    ciel: ['#2a0a5e', '#6a1280', '#d01f6a', '#ff8a2e'], soleil: [-.5, .16, 1, '#fff2a0', 1.5], lumiere: ['#fff4e4', 2.5], ambiance: ['#d9b8ff', '#ff7a5a', 1.4], brume: ['#8f1f6a', 190, 1300], encre: '#1d0620',
    piste: { sol: ['#c3a7e0', '#af90d2'], motif: 'chevrons', bord: ['#ffcf00', '#241033'], cote: '#4d2470', pilier: '#3a1c4f', obstacles: ['#00c2a8', '#ffcf00'], cadre: '#241033', dalles: ['#ff9d00', '#ffbf1f'] }, build: volcan, nuages: '#7a1f4d',
  },
  banquise: {
    ciel: ['#0b0f4f', '#1a2f9c', '#1f7fd6', '#6df0e0'], soleil: [.35, .42, 1, '#f4f7ff', 1.6], etoiles: 1, aurore: 1, lumiere: ['#e6f2ff', 2.2], ambiance: ['#8fb8ff', '#3f6fd6', 1.6], brume: ['#3fa6dc', 170, 820], encre: '#0a1550',
    piste: { sol: ['#f2fbff', '#cfeaff'], motif: 'diagonales', bord: ['#1f5fff', '#ffffff'], cote: '#3f9ff0', pilier: '#a8dcff', obstacles: ['#ff3b2f', '#ffd400'], cadre: '#16288f', dalles: ['#7fd8ff', '#b5ecff'] }, build: banquise, flocons: ['#ffffff', -5, 1.1],
  },
  ocean: {
    ciel: ['#5ff0ff', '#12b4e8', '#0a6fd0', '#0a4fb5'], lumiere: ['#e0fbff', 2.3], ambiance: ['#7fe4ff', '#2f6fe0', 1.5], brume: ['#0f62c4', 70, 420], encre: '#04163f',
    piste: { sol: ['#7df0cf', '#5fdcbc'], motif: 'damier', bord: ['#ffd000', '#ff5a36'], cote: '#0a8f9e', pilier: '#0f7f8f', obstacles: ['#ff4f36', '#ffd000'], cadre: '#0b2f8a', dalles: ['#ffd000', '#ffe65c'] }, build: ocean, flocons: ['#d9fbff', 5, .8],
  },
  manoir: {
    ciel: ['#0d0626', '#2a0f5c', '#5a1f9c', '#7bd63a'], soleil: [.3, .3, 1, '#fffbd6', 4.5], etoiles: .6, lumiere: ['#e4dcff', 2.1], ambiance: ['#a68bff', '#4a7f3a', 1.5], brume: ['#4d2a94', 110, 560], encre: '#0b0420',
    piste: { sol: ['#b9a4ee', '#a48bdf'], motif: 'planches', bord: ['#8dff2f', '#2a1060'], cote: '#3c1a80', pilier: '#2a1060', obstacles: ['#ff7a00', '#8dff2f'], cadre: '#210b52', dalles: ['#8dff2f', '#6fe014'] }, build: manoir, flocons: ['#b8ff6a', .8, .5],
  },
  espace: {
    ciel: ['#05020f', '#0d0730', '#2a0f66', '#0d0730'], etoiles: 2, soleil: [-.7, .45, 1, '#ffffff', 1.1], lumiere: ['#ffffff', 2.6], ambiance: ['#8fa0ff', '#ff4fc3', 1.35], brume: ['#0d0730', 400, 1600], encre: '#070214',
    piste: { sol: ['#d3dcff', '#bcc8fa', '#ff2fa0'], motif: 'panneaux', bord: ['#00e5ff', '#1a1060'], cote: '#5b3df0', obstacles: ['#ff2fa0', '#00e5ff'], cadre: '#3a1fd0', dalles: ['#00e5ff', '#7df3ff'] }, build: espace,
  },
};

/* ---------- Ciel en bandes nettes ---------- */
function sky(scene, t) {
  const color = h => ({ value: new THREE.Color(h) }), [sx, sy, sz, sc, size] = t.soleil || [0, 1, 0, '#fff', 0];
  const m = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 28), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: color(t.ciel[0]), b: color(t.ciel[1]), c: color(t.ciel[2]), d: color(t.ciel[3]), sc: color(sc), sun: { value: new THREE.Vector3(sx, sy, sz).normalize() }, size: { value: size }, stars: { value: t.etoiles || 0 }, aurora: { value: t.aurore || 0 }, time: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 a, b, c, d, sc, sun; uniform float size, stars, aurora, time; varying vec3 p;
      float hash(vec3 q){ return fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5); }
      void main(){ vec3 n = normalize(p); float h = clamp(n.y + .02 * sin(n.x * 9.) + .012 * sin(n.z * 17.), 0., 1.);
        h = pow(h, .7) * 11.; float q = (floor(h) + smoothstep(.82, 1., fract(h))) / 11.;
        vec3 k = mix(d, c, smoothstep(.0, .3, q)); k = mix(k, b, smoothstep(.25, .6, q)); k = mix(k, a, smoothstep(.55, .95, q));
        if (stars > 0.) { vec3 g = n * 90., i = floor(g); float s = hash(i); vec3 o = i + .5 + (vec3(hash(i + 1.), hash(i + 2.), hash(i + 3.)) - .5) * .5; float r = .05 + .16 * hash(i + 4.); if (s > 1. - .022 * stars) k = mix(vec3(1.), k, smoothstep(r * .7, r, length(g - o))); }
        if (aurora > 0.) { for (int j = 0; j < 3; j++) { float f = float(j), y = .3 + f * .13 + .06 * sin(n.x * (4. + f) + time * .15 + f * 2.) + .03 * sin(n.x * 11. - time * .2); float w = (n.y - y) / .14; if (w > 0. && w < 1.) k = mix(k, mix(vec3(.05, .95, .55), vec3(.45, .2, 1.), floor(w * 4.) / 3.), .55 * (1. - floor(w * 4.) / 4.)); } }
        float ang = acos(clamp(dot(n, sun), -1., 1.)); if (size > 0.) { k = mix(k, sc, .18 * step(ang, size * .085)); k = mix(k, sc, .3 * step(ang, size * .062)); k = mix(k, sc, step(ang, size * .044)); }
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }` })); m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m;
}
function clouds(scene, color) { // gros nuages en aplats, à l'horizon
  const g = new THREE.SphereGeometry(1, 16, 10), list = [], O = new THREE.Object3D(), mid = C.LENGTH / 2;
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + rnd(-.08, .08), d = rnd(1150, 1450), w = rnd(90, 190), y = rnd(90, 330); for (let j = 0; j < 7; j++) { const t = j / 3 - 1, r = w * .36 * (1 - t * t * .55) * rnd(.8, 1.15); list.push([sin(a) * d + cos(a) * t * w, y + r * .5, mid + cos(a) * d - sin(a) * t * w, r]); } }
  const m = new THREE.InstancedMesh(g, mat({ color, fog: false }), list.length); list.forEach(([x, y, z, r], i) => { O.position.set(x, y, z); O.scale.set(r, r * .7, r); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.frustumCulled = false; scene.add(m);
}
function drift(scene, [color, speed, size]) { // neige, bulles ou lucioles autour de la caméra
  const n = 420, R = 70, p = new Float32Array(n * 3), v = Array.from({ length: n }, () => [rnd(-1, 1), speed * rnd(.6, 1.3), rnd(-1, 1)]); for (let i = 0; i < n * 3; i++) p[i] = rnd(-R, R);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const dot = canvas(32, 32, k => { k.fillStyle = '#fff'; k.beginPath(); k.arc(16, 16, 14, 0, 7); k.fill(); });
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: dot, alphaTest: .5, fog: false })); m.frustumCulled = false; scene.add(m);
  return (dt, eye) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { let q = p[i * 3 + k] + v[i][k] * dt; const e = eye.getComponent(k); q = ((q - e + R) % (2 * R) + 2 * R) % (2 * R) - R + e; p[i * 3 + k] = q; } g.attributes.position.needsUpdate = true; };
}

/* ---------- Outils de paysage ---------- */
const middle = z => frame(z).cx, clear = (x, z, d) => abs(x - middle(z)) > HALF + d; // jamais sur la piste
function sprinkle(n, d0, d1, make, z0 = BEGIN - 60, z1 = C.END + 120) { const l = []; for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + rnd()) / n, x = middle(z) + (i % 2 ? 1 : -1) * (HALF + d0 + rnd() ** 1.5 * (d1 - d0)); l.push({ x, z, r: rnd(0, 6.3), y: G, ...make(x, z, i) }); } return l; }
const plain = (scene, material, y = G) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-PI / 2), material); m.position.set(0, y, C.LENGTH / 2); scene.add(m); return m; };
const mover = (scene, n, make) => Array.from({ length: n }, (_, i) => { const g = make(i); scene.add(g); return g; });
const beside = i => (i % 2 ? 1 : -1);

/* ---------- Volcan ---------- */
function volcan(scene) {
  const lava = canvas(512, 512, (g, w) => { g.fillStyle = '#ff5a00'; g.fillRect(0, 0, w, w); for (let i = 0; i < 74; i++) { const x = rnd(0, w), y = rnd(0, w), r = rnd(26, 60); for (const [c, k] of [['#ffc400', 1.2], ['#5a1a5e', 1.08], ['#3f1050', .94]]) { g.fillStyle = c; for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { g.beginPath(); for (let a = 0; a < 7; a++) g.lineTo(x + ox + cos(a * .9 + i) * r * k * (1 + .22 * sin(a * 5 + i)), y + oy + sin(a * .9 + i) * r * k * (1 + .22 * cos(a * 3 + i))); g.fill(); } } } }); lava.repeat.set(17, 17); plain(scene, basic({ map: lava }));
  const spire = () => { const k = new Kit(); k.add(cyl(6, 11, 44, 7), '#5b2a6e', 0, 22); k.add(rock(.12), '#7a3f8f', 0, 44, 0, 0, 0, 0, 9, 5, 9); k.add(cyl(8.6, 7.4, 2.4, 9), '#2fd06a', 0, 48); for (let i = 0; i < 5; i++) { const a = i * 1.26, b = i % 2 ? '#1fae5a' : '#7ae03c'; k.add(blob, b, sin(a) * 6, 49.5, cos(a) * 6, 0, 0, 0, rnd(1.8, 3)); } for (const [x, z, h] of [[0, 0, 15], [3.4, 2, 11]]) { k.add(cyl(.5, .9, h, 7), '#9a4a1f', x, 48 + h / 2, z, 0, 0, .06); for (let i = 0; i < 7; i++) { const a = i * .9; k.add(cone(1.1, 6.5, 4), i % 2 ? '#1fae5a' : '#46d15f', x + sin(a) * 2.8, 48.6 + h, z + cos(a) * 2.8, a, 1.95, 0, 1, 1, .35); } } return k.bake(); };
  scatter(scene, spire(), sprinkle(46, 22, 120, () => ({ s: rnd(.8, 1.25), h: rnd(.7, 1.15) })));
  const rocks = new Kit(); rocks.add(rock(.3), '#4a1f5c', 0, 0, 0, 0, 0, 0, 1, 1.5, 1); scatter(scene, rocks.bake(), sprinkle(150, 14, 220, () => ({ s: rnd(4, 14) })), ['#ffffff', '#ffd0f0', '#d0b0ff']);
  const big = (x, z, s) => { const k = new Kit(); k.add(new THREE.CylinderGeometry(34, 150, 190, 11, 1, true), '#4a1240', 0, 95); k.light(cyl(31, 31, 3, 11), '#ffcc00', 0, 187); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; k.light(new THREE.CylinderGeometry(35, 98, 104, 3, 1, true, a, .16 + i % 2 * .12), i % 2 ? '#ff8a00' : '#ff4a00', 0, 139, 0, 0); } for (let i = 0; i < 9; i++) k.add(blob, i % 2 ? '#8f2a5a' : '#6a1a4a', sin(i * 2) * 24, 215 + i * 17, cos(i * 3) * 20, 0, 0, 0, 24 + i * 5); const g = k.group(); g.position.set(x, G, z); g.scale.setScalar(s); scene.add(g); };
  big(-380, C.LENGTH * .35, 1.1); big(420, C.LENGTH * .75, 1.3); big(120, C.END + 520, 1.9); big(-420, C.END + 300, 1.2);
  const n = 70, geo = new THREE.IcosahedronGeometry(1, 0), bombs = new THREE.InstancedMesh(geo, basic({ color: '#ffb000' }), n), O = new THREE.Object3D(), seeds = Array.from({ length: n }, () => [rnd(0, 9), rnd(-1, 1), rnd(-1, 1), rnd(.8, 1.3)]); bombs.frustumCulled = false; scene.add(bombs);
  return { update(t) { lava.offset.y = -t * .02; lava.offset.x = sin(t * .1) * .05; seeds.forEach(([o, x, z, v], i) => { const u = (t * .22 * v + o) % 1, side = i % 3, c = [[-380, C.LENGTH * .35, 1.1], [420, C.LENGTH * .75, 1.3], [120, C.END + 520, 1.9]][side]; O.position.set(c[0] + x * 260 * u, G + (190 + 560 * u * (1 - u) * 1.2 - 200 * u * u) * c[2], c[1] + z * 260 * u); O.rotation.set(t + i, t, 0); O.scale.setScalar((1 - u * .6) * 5.5); O.updateMatrix(); bombs.setMatrixAt(i, O.matrix); }); bombs.instanceMatrix.needsUpdate = true; } };
}

/* ---------- Banquise ---------- */
function banquise(scene) {
  const sea = canvas(256, 256, (g, w) => { g.fillStyle = '#0c46b8'; g.fillRect(0, 0, w, w); g.strokeStyle = '#2f86f0'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = rnd(20, 200), y = rnd(10, 246); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 9, x + 30, y); g.stroke(); } }); sea.repeat.set(70, 70); plain(scene, mat({ map: sea }));
  const floe = new Kit(); floe.add(cyl(1, 1.06, .16, 7), '#ffffff', 0, .06); floe.add(cyl(1.08, 1.02, .1, 7), '#7fd0ff', 0, -.04); scatter(scene, floe.bake(), sprinkle(170, 4, 230, () => ({ s: rnd(9, 30), h: .8 })));
  const berg = new Kit(); berg.add(rock(.22), '#ffffff', 0, .5, 0, 0, 0, 0, 1, 1.7, 1); berg.add(rock(.22), '#9fdcff', .8, .1, .3, 1, 0, 0, .7, 1, .7); berg.add(rock(.2), '#d6f1ff', -.7, .2, -.4, 2, 0, 0, .6, 1.2, .6); scatter(scene, berg.bake(), sprinkle(64, 26, 260, () => ({ s: rnd(13, 34), h: rnd(.8, 1.5) })));
  const pine = new Kit(); pine.add(cyl(.5, .7, 3, 6), '#6b3a1f', 0, 1.5); for (let i = 0; i < 3; i++) { pine.add(cone(3.6 - i, 4.4, 8), '#0f9f7a', 0, 4.4 + i * 2.4); pine.add(cone(2.5 - i * .7, 2.4, 8), '#ffffff', 0, 5.6 + i * 2.4); }
  const igloo = new Kit(); igloo.add(dome, '#ffffff', 0, 0, 0, 0, 0, 0, 5); igloo.add(cyl(2, 2, 4, 12), '#bfe8ff', 0, .6, 4.6, 0, PI / 2); igloo.light(cyl(1.4, 1.4, .2, 12), '#ffc400', 0, .7, 6.7, 0);
  const isles = sprinkle(34, 40, 170, () => ({ s: rnd(20, 32) })), base = new Kit(); base.add(blob, '#ffffff', 0, 0, 0, 0, 0, 0, 1, .28, 1); base.add(cyl(1.02, 1.05, .1, 16), '#7fd0ff', 0, .02); scatter(scene, base.bake(), isles);
  const trees = scatter(scene, pine.bake(), isles.flatMap(o => Array.from({ length: 7 }, (_, i) => { const a = i * .9 + o.r, d = o.s * rnd(.3, .75); return { x: o.x + sin(a) * d, z: o.z + cos(a) * d, y: G + o.s * .28 * Math.sqrt(1 - (d / o.s) ** 2) - .6, s: rnd(.9, 1.9) }; }))); scatter(scene, igloo.bake(), isles.filter((_, i) => i % 2).map(o => ({ ...o, y: G + o.s * .26, s: 1.2 })));
  const pen = new Kit(); pen.add(blob, '#1b1f4a', 0, 1.7, 0, 0, 0, 0, 1.15, 1.7, 1); pen.add(blob, '#ffffff', 0, 1.5, .3, 0, 0, 0, .85, 1.35, .85); pen.add(blob, '#1b1f4a', 0, 3.3, 0, 0, 0, 0, .85); pen.add(cone(.3, .8, 6), '#ff8a00', 0, 3.2, 1, 0, PI / 2); for (const d of [-1, 1]) { pen.add(blob, '#1b1f4a', d * 1.15, 1.8, 0, 0, 0, d * .4, .22, .95, .5); pen.add(blob, '#ff8a00', d * .5, .1, .5, 0, 0, 0, .45, .16, .7); pen.add(blob, '#ffffff', d * .33, 3.5, .68, 0, 0, 0, .2); pen.add(blob, '#000', d * .33, 3.5, .84, 0, 0, 0, .1); }
  const [pg] = pen.bake(), crowd = []; for (let s = 10; s < C.END; s += 22) for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { place(V, s + i * 3.2, d * (HALF + 13 + i % 2 * 3), 0); crowd.push({ x: V.x, z: V.z, y: V.y - 6, d, i }); } // le public, sur des plateaux de glace
  const stand = new Kit(); stand.add(box, '#e8f8ff', 0, -1, 0, 0, 0, 0, 9, 2, 17); stand.add(cone(5.5, 44, 7), '#8fd4ff', 0, -23, 0, 0, PI); scatter(scene, stand.bake(), crowd.filter(o => o.i === 1).map(o => ({ ...o, z: o.z + 1.6 })));
  const birds = new THREE.InstancedMesh(pg, solidMat, crowd.length), O = new THREE.Object3D(); birds.frustumCulled = false; scene.add(birds);
  const far = new Kit(); for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, d = 1000 + i % 3 * 90, h = rnd(150, 330); far.add(cone(130, h, 5), '#7fb8f0', sin(a) * d, G + h / 2 - 20, C.LENGTH / 2 + cos(a) * d * 1.1, i); far.add(cone(52, h * .4, 5), '#ffffff', sin(a) * d, G + h * .8 - 19, C.LENGTH / 2 + cos(a) * d * 1.1, i); } scene.add(far.group());
  return { setLight(on) { trees.forEach(t => { t.count = on ? 0 : t.instanceMatrix.count; }); }, update(t) { sea.offset.x = t * .01; crowd.forEach((o, i) => { O.position.set(o.x, o.y + max(0, sin(t * 7 + i * 1.7)) * 1.2, o.z); O.rotation.set(0, -o.d * PI / 2, sin(t * 5 + i) * .12); O.scale.setScalar(1.15); O.updateMatrix(); birds.setMatrixAt(i, O.matrix); }); birds.instanceMatrix.needsUpdate = true; } };
}

/* ---------- Fond de l'océan ---------- */
function ocean(scene) {
  const sand = canvas(256, 256, (g, w) => { g.fillStyle = '#3f6fe0'; g.fillRect(0, 0, w, w); g.strokeStyle = '#5f92f5'; g.lineWidth = 7; for (let y = 8; y < w; y += 32) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + sin(x / w * PI * 4) * 7); g.stroke(); } }); sand.repeat.set(60, 60); plain(scene, mat({ map: sand }));
  const colors = ['#ff3d7f', '#ff8a00', '#ffd000', '#b14dff', '#ff5a36', '#2fe0c0'];
  const branch = c => { const k = new Kit(), grow = (x, y, z, a, b, l, r, n) => { const ex = x + sin(a) * sin(b) * l, ey = y + cos(b) * l, ez = z + cos(a) * sin(b) * l; k.add(new THREE.CapsuleGeometry(r, l, 3, 7), c, (x + ex) / 2, (y + ey) / 2, (z + ez) / 2, a, b); if (n) for (let i = 0; i < 3; i++) grow(ex, ey, ez, a + i * 2.1 + rnd(-.4, .4), rnd(.25, .8), l * .72, r * .72, n - 1); }; grow(0, 0, 0, 0, 0, 4, 1, 2); return k.bake(); };
  const brain = c => { const k = new Kit(); k.add(blob, c, 0, 1.5, 0, 0, 0, 0, 4, 3, 4); for (let i = 0; i < 9; i++) { const a = i * .7; k.add(blob, '#ffffff', sin(a) * 2.6, 3.3 + cos(i) * .5, cos(a) * 2.6, 0, 0, 0, .5); } return k.bake(); };
  const fan = c => { const k = new Kit(); for (let i = -4; i <= 4; i++) k.add(new THREE.CapsuleGeometry(.45, 8, 3, 6), c, i * .95, 4.6 - abs(i) * .22, 0, 0, 0, -i * .16); return k.bake(); };
  colors.forEach((c, i) => scatter(scene, [branch, brain, fan][i % 3](c), sprinkle(62, 6, 120, () => ({ s: rnd(1.6, 4.6) }))));
  const pillar = new Kit(); pillar.add(cyl(7, 12, 46, 8), '#2a4fc0', 0, 23); pillar.add(rock(.15), '#3f6fe0', 0, 46, 0, 0, 0, 0, 11, 5, 11); for (let i = 0; i < 12; i++) { const a = i * 2.4; pillar.add(new THREE.CapsuleGeometry(.8, 5, 3, 7), colors[i % 6], sin(a) * (4 + i % 3 * 2), 52, cos(a) * (4 + i % 3 * 2), a, .3); } scatter(scene, pillar.bake(), sprinkle(40, 24, 110, () => ({ s: rnd(.8, 1.3), h: rnd(.7, 1.1) })));
  const weed = new Kit(); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) weed.add(box, j % 2 ? '#0fae6a' : '#19cc7a', i * 2.4 - 2.4 + sin(j * .9 + i) * 1.1, j * 5 + 2.5, i % 2 * 2, i, 0, cos(j * .9 + i) * -.2, 1.6 - j * .1, 5.4, .3); const kelp = scatter(scene, weed.bake(), sprinkle(110, 12, 160, () => ({ s: rnd(.9, 1.5) })));
  const O = new THREE.Object3D(), fish = new Kit(); fish.add(blob, '#ffffff', 0, 0, 0, 0, 0, 0, .7, 1.1, 2); fish.add(cone(1.1, 1.8, 4), '#ffffff', 0, 0, -2.4, 0, PI / 2, 0, .4, 1, 1); fish.add(cone(.8, 1.4, 4), '#ffffff', 0, 1.1, -.2, 0, -.6, 0, .3, 1, 1); for (const d of [-1, 1]) { fish.add(blob, '#fff', d * .55, .3, 1.15, 0, 0, 0, .3); fish.add(blob, '#000', d * .72, .3, 1.25, 0, 0, 0, .16); }
  const n = 260, schools = new THREE.InstancedMesh(fish.bake()[0], solidMat, n), info = Array.from({ length: n }, (_, i) => { const k = floor(i / 13); return { k, s: k * 61 % C.LENGTH, x: beside(k) * (HALF + 16 + k % 4 * 7) + rnd(-5, 5), y: rnd(-7, 7) + k % 5 * 5, o: rnd(-9, 9), v: 7 + k % 3 * 4 }; }); info.forEach((o, i) => schools.setColorAt(i, new THREE.Color(['#ff8a00', '#ffd000', '#ff4f9a', '#3fe0ff', '#c46bff'][o.k % 5]))); schools.frustumCulled = false; scene.add(schools);
  const jelly = i => { const k = new Kit(), c = ['#ff6fd0', '#8f7bff', '#5ff5e6'][i % 3]; k.add(dome, c, 0, 0, 0, 0, 0, 0, 6, 5, 6); k.add(cyl(6, 5.4, 1, 20), '#ffffff', 0, -.4); for (let j = 0; j < 7; j++) for (let q = 0; q < 4; q++) k.light(blob, c, sin(j * .9) * 3.6 + sin(q + j) * .7, -2.5 - q * 3, cos(j * .9) * 3.6, 0, .7 - q * .1); return k.group(); };
  const jellies = mover(scene, 18, jelly), whale = (() => { const k = new Kit(); k.add(blob, '#1f45c9', 0, 0, 0, 0, 0, 0, 15, 13, 34); k.add(blob, '#e8f4ff', 0, -4, 4, 0, 0, 0, 13, 10, 28); for (const d of [-1, 1]) { k.add(blob, '#1f45c9', d * 17, -6, 6, 0, 0, d * -.5, 10, 1.6, 5); k.add(blob, '#1f45c9', d * 9, 3, -42, d * .5, 0, 0, 11, 1.6, 6); k.add(blob, '#fff', d * 13, 1, 19, 0, 0, 0, 2.4); k.add(blob, '#000', d * 14.4, 1, 20, 0, 0, 0, 1.4); } k.add(blob, '#1f45c9', 0, 2, -34, 0, 0, 0, 5, 5, 12); return k.group(); })(); scene.add(whale);
  const ray = canvas(8, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#fff'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, w, h); }), rays = new THREE.Group(); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(9, 26), 190), basic({ map: ray, color: '#4fd0ff', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); const z = i * C.LENGTH / 24; m.position.set(middle(z) + beside(i) * rnd(40, 110), 45, z); m.rotation.set(0, 0, .22); rays.add(m); } scene.add(rays);
  return {
    setLight(on) { kelp.forEach(k => { k.count = on ? 0 : k.instanceMatrix.count; }); rays.visible = !on; },
    update(t) {
      info.forEach((o, i) => { const s = ((o.s + o.o + t * o.v) % C.LENGTH + C.LENGTH) % C.LENGTH; place(O.position, s, o.x + sin(t * .8 + o.k) * 4, o.y + sin(t * 2 + i) * .5); O.rotation.set(0, frame(s).th + cos(t * .8 + o.k) * .25 + sin(t * 9 + i) * .12, 0); O.scale.setScalar(1.15); O.updateMatrix(); schools.setMatrixAt(i, O.matrix); }); schools.instanceMatrix.needsUpdate = true;
      jellies.forEach((j, i) => { const p = sin(t * 2 + i); place(j.position, 20 + i * C.LENGTH / 18, beside(i) * (HALF + 20 + i % 3 * 9), 7 + i % 4 * 5 + sin(t * .6 + i) * 5); j.scale.set(1 + p * .1, 1 - p * .14, 1 + p * .1); });
      const w = (t * 14) % (C.LENGTH + 500) - 250; place(whale.position, w, -95, 24 + sin(t * .3) * 8); whale.rotation.set(cos(t * .3) * .06, frame(w).th, sin(t * .5) * .06);
    },
  };
}

/* ---------- Manoir hanté ---------- */
function manoir(scene) {
  plain(scene, mat({ color: '#2f7a3f' }));
  const hill = new Kit(); for (let i = 0; i < 54; i++) hill.add(blob, pick(['#2a6b3a', '#1f5a3a', '#37873f']), beside(i) * rnd(110, 420), G - 6, i * (C.END + 400) / 54 - 150, 0, 0, 0, rnd(50, 110), rnd(16, 46), rnd(45, 90)); scene.add(hill.group());
  const tree = new Kit(), grow = (x, y, a, l, r, n) => { const ex = x + sin(a) * l, ey = y + cos(a) * l; tree.add(cyl(r * .6, r, l * 1.08, 6), '#3a1a5e', (x + ex) / 2, (y + ey) / 2, n * .4, 0, 0, -a); if (n) for (const d of [-1, 1]) grow(ex, ey, a + d * rnd(.4, .95), l * .68, r * .6, n - 1); }; grow(0, 0, .08, 11, 1.7, 4); scatter(scene, tree.bake(), sprinkle(150, 10, 170, () => ({ s: rnd(1, 2.4) })));
  const tomb = new Kit(); tomb.add(box, '#9fb0d8', 0, 1.6, 0, 0, 0, 0, 2.6, 3.2, .7); tomb.add(cyl(1.3, 1.3, .7, 16), '#9fb0d8', 0, 3.2, 0, 0, PI / 2); tomb.add(box, '#5a6ba0', 0, 2.8, .4, 0, 0, 0, .4, 1.7, .1); tomb.add(box, '#5a6ba0', 0, 3.1, .4, 0, 0, 0, 1.2, .4, .1); tomb.add(box, '#4f9a4a', 0, .2, 2, 0, 0, 0, 3, .6, 4); scatter(scene, tomb.bake(), sprinkle(240, 5, 120, () => ({ s: rnd(1.2, 2), roll: rnd(-.14, .14) })));
  const pumpkin = new Kit(); for (let i = 0; i < 7; i++) pumpkin.add(blob, i % 2 ? '#ff7a00' : '#ff9a1f', sin(i * .9) * 1.1, 1.5, cos(i * .9) * 1.1, 0, 0, 0, 1.3, 1.6, 1.3); pumpkin.add(cyl(.25, .4, 1.2, 6), '#2f9a3f', 0, 3.3, 0, 0, 0, .2); for (const d of [-1, 1]) pumpkin.add(cone(.55, .8, 3), '#fff25c', d * .85, 1.9, 2.2, 0, 0, 0, 1, 1, .5, true); pumpkin.add(box, '#fff25c', 0, .95, 2.35, 0, 0, 0, 2, .4, .4, true); const [ps, pg] = pumpkin.bake();
  scatter(scene, [ps, pg], sprinkle(120, 5, 90, () => ({ s: rnd(1.4, 3.2), r: rnd(-.7, .7) + PI }))); const edge = []; for (let s = -30; s < C.END; s += 26) for (const d of [-1, 1]) if (!C.winds.some(z => s > z.a - 4 && s < z.b + 4) && !C.gloves.some(g => abs(g.s - s) < 6)) { place(V, s, d * (HALF + 4.4), -1.4); edge.push({ x: V.x, y: V.y, z: V.z, r: frame(s).th + PI + d * .5, s: 1.15 }); }
  scatter(scene, [ps, pg], edge); const shelf = new Kit(); shelf.add(box, '#3c1a80', 0, -.4, 0, 0, 0, 0, 6, .8, 5); shelf.add(box, '#2a1060', 0, -3, 0, 0, 0, 0, 1, 5, 1); scatter(scene, shelf.bake(), edge.map(o => ({ ...o, s: 1 })));
  const tower = i => { const k = new Kit(), w = ['#6a4fb0', '#7f62c9', '#54409c'][i % 3], roof = ['#ff2e93', '#1fb5a0', '#3a14a0'][i % 3]; let y = 0, x = 0; for (let j = 0; j < 4; j++) { const h = 20, s = 15 - j * 2.2; k.add(box, w, x, y + h / 2, 0, 0, 0, (j % 2 ? -1 : 1) * .05, s, h, s); k.add(box, '#2a1060', x, y + h, 0, 0, 0, 0, s + 2.4, 1.6, s + 2.4); for (const d of [-1, 1]) for (const q of [-1, 1]) { k.add(box, '#2a1060', x + q * s * .24, y + 11, d * s * .5, 0, 0, 0, 3.6, 7.6, .6); k.add(box, '#c8ff3d', x + q * s * .24, y + 11, d * (s * .5 + .3), 0, 0, 0, 2.5, 6.4, .5, true); k.add(box, '#2a1060', d * (s * .5) + x, y + 11, q * s * .24, 0, 0, 0, .6, 7.6, 3.6); k.add(box, '#c8ff3d', d * (s * .5 + .3) + x, y + 11, q * s * .24, 0, 0, 0, .5, 6.4, 2.5, true); } y += h; x += (j % 2 ? -1 : 1) * 1.4; } k.add(cone(10.5, 24, 4), roof, x, y + 12, 0, PI / 4, 0, .07); k.add(cone(3.6, 11, 4), roof, x + 6, y - 10, 0, PI / 4, 0, -.15); return k.bake(); };
  for (let i = 0; i < 3; i++) scatter(scene, tower(i), sprinkle(9, 30, 62, () => ({ s: rnd(.8, 1.15), r: rnd(-.3, .3) }), 20 + i * 40, C.END));
  const ghost = () => { const k = new Kit(); k.add(new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI / 2), '#f4f0ff', 0, 2, 0, 0, 0, 0, 2.6, 3, 2.6); k.add(cyl(2.6, 3.1, 4, 16), '#f4f0ff', 0, 0); for (let i = 0; i < 7; i++) k.add(cone(1.25, 2.2, 6), '#f4f0ff', sin(i * .9) * 2.1, -2.8, cos(i * .9) * 2.1, 0, PI); for (const d of [-1, 1]) { k.add(blob, '#170b33', d * .95, 2.6, 2.3, 0, 0, 0, .5, .8, .4); k.add(blob, '#f4f0ff', d * 3, .8, .8, 0, 0, d * .6, 1, .6, .6); } k.add(blob, '#170b33', 0, .9, 2.7, 0, 0, 0, .55, .8, .4); return k.group(); };
  const ghosts = mover(scene, 22, ghost), bat = new THREE.BufferGeometry(); bat.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .8, 3, .7, 0, 0, 0, -.6, 0, 0, .8, 0, 0, -.6, -3, .7, 0], 3)); bat.computeVertexNormals(); const nb = 60, bats = new THREE.InstancedMesh(bat, basic({ color: '#12062e', side: THREE.DoubleSide }), nb), O = new THREE.Object3D(); bats.frustumCulled = false; scene.add(bats);
  return { update(t) {
    ghosts.forEach((g, i) => { const s = 20 + i * C.LENGTH / 22 + sin(t * .3 + i) * 10; place(g.position, s, beside(i) * (HALF + 13 + i % 3 * 6), 6 + i % 4 * 2 + sin(t * 1.3 + i) * 2); g.rotation.set(.1, PI + frame(s).th + beside(i) * .5 + sin(t * .7 + i) * .3, sin(t + i) * .1); g.scale.setScalar(1.25); });
    for (let i = 0; i < nb; i++) { const s = floor(i / 6) * C.LENGTH / 10 + 40, a = t * .7 + i * 1.05, r = 26 + i % 6 * 7; place(O.position, s, sin(a) * r, 26 + i % 5 * 4 + sin(t * 3 + i) * 2); O.position.z += cos(a) * r; O.rotation.set(0, a + PI / 2, 0); O.scale.set(1, .4 + sin(t * 14 + i) * 2.4, 1); O.updateMatrix(); bats.setMatrixAt(i, O.matrix); } bats.instanceMatrix.needsUpdate = true;
  } };
}

/* ---------- Espace ---------- */
function espace(scene) {
  const planet = (x, y, z, r, colors, ring) => { const map = canvas(256, 256, (g, w, h) => { let q = 0; while (q < h) { const s = rnd(10, 34); g.fillStyle = pick(colors); g.beginPath(); g.moveTo(0, q); for (let i = 0; i <= w; i += 8) g.lineTo(i, q + sin(i / w * PI * 4 + q) * 5); g.lineTo(w, h); g.lineTo(0, h); g.fill(); q += s; } }), m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), mat({ map, fog: false })); m.position.set(x, y, z); m.rotation.z = .4; scene.add(m); if (ring) for (const [a, b, c] of [[1.35, 1.6, ring], [1.66, 1.95, '#ffffff'], [2, 2.1, ring]]) { const q = new THREE.Mesh(new THREE.RingGeometry(r * a, r * b, 72), basic({ color: c, side: THREE.DoubleSide, fog: false })); q.rotation.set(PI / 2 - .35, .35, 0); m.add(q); q.rotation.z = 0; } return m; };
  const all = [planet(420, 170, C.END + 900, 260, ['#ff7a1f', '#ffb52e', '#ff4f6a', '#ffd76a'], '#ff2fa0'), planet(-700, 60, C.LENGTH * .6, 190, ['#00c2d6', '#00e5ff', '#1f7fff', '#7df3ff']), planet(760, -40, C.LENGTH * .2, 170, ['#8d3dff', '#b14dff', '#5b1fd0'], '#00e5ff'), planet(-420, 300, C.END + 700, 70, ['#d3dcff', '#a8b4e8']), planet(60, -520, C.LENGTH * .5, 330, ['#ff2fa0', '#c41f8f', '#ff6fc0', '#7a1fb0'])];
  const stone = new Kit(); stone.add(rock(.25), '#8a78d6'); stone.add(blob, '#5b49a8', .5, .55, .5, 0, 0, 0, .28); stone.add(blob, '#5b49a8', -.6, .2, .6, 0, 0, 0, .2); const rocks = scatter(scene, stone.bake(), sprinkle(230, 16, 260, () => ({ s: rnd(2, 15), y: rnd(-90, 70), tilt: rnd(0, 6) })), ['#ffffff', '#ffc9ec', '#bfeaff']);
  const module = i => { const k = new Kit(), c = ['#ffffff', '#e4eaff', '#ffd400'][i % 3], a = ['#ff2fa0', '#00c8ff', '#5b3df0'][i % 3]; k.add(cyl(7, 7, 26, 18), c, 0, 0); for (const y of [-13, -4, 5, 13]) k.add(cyl(7.7, 7.7, 1.4, 18), a, 0, y); k.add(dome, a, 0, 13.6, 0, 0, 0, 0, 7); k.add(cyl(4, 7, 5, 18), '#5a63b0', 0, -16); k.light(cyl(3.4, 1, 6, 12), '#00e5ff', 0, -21, 0); for (let j = 0; j < 8; j++) for (const y of [0, 9]) k.light(blob, '#ffe14d', sin(j * PI / 4) * 6.8, y, cos(j * PI / 4) * 6.8, 0, 1.25); for (const d of [-1, 1]) { k.add(cyl(.6, .6, 10, 6), '#5a63b0', d * 11, 2, 0, 0, 0, PI / 2); for (let q = 0; q < 3; q++) { k.add(box, '#1f3fd0', d * (20 + q * 8), 2, 0, 0, .5, 0, 7.4, .5, 13); k.add(box, '#7df3ff', d * (20 + q * 8), 2.3, 0, 0, .5, 0, 6, .3, .7); } } k.add(cyl(.25, .25, 12, 5), '#ffffff', 0, 25); k.light(blob, '#ff2430', 0, 31, 0, 0, 1); return k.bake(); };
  for (let i = 0; i < 3; i++) scatter(scene, module(i), sprinkle(10, 42, 90, (x, z, j) => ({ y: rnd(-24, 12), s: rnd(.8, 1.2), r: rnd(-.5, .5) }), 30 + i * 38, C.END));
  const jet = new Kit(); for (const x of [-10, 10]) { jet.add(cyl(3, 4, 5, 14), '#5b3df0', x, 0); jet.add(cyl(4.3, 4.3, 1, 14), '#ffffff', x, -2.4); jet.light(cone(3.2, 11, 10), '#00e5ff', x, -8, 0); jet.light(cone(1.7, 7, 8), '#ffffff', x, -6, 0); } const jets = []; for (let s = BEGIN + 14; s < C.END; s += 34) { if (C.gaps.some(g => s > g.a - 5 && s < g.b + 5)) continue; place(V, s, 0, -5.6); jets.push({ x: V.x, y: V.y, z: V.z, r: frame(s).th }); }
  scatter(scene, jet.bake(), jets);
  const rocket = i => { const k = new Kit(), c = ['#ff2fa0', '#ffd400', '#00c8ff'][i % 3]; k.add(cyl(2.4, 2.8, 12, 14), '#ffffff', 0, 0); k.add(cone(2.4, 6, 14), c, 0, 9); k.add(blob, '#00c8ff', 0, 2.5, 2.2, 0, 0, 0, 1.3); for (let j = 0; j < 3; j++) k.add(box, c, sin(j * 2.1) * 3.4, -5, cos(j * 2.1) * 3.4, j * 2.1, .35, 0, .6, 6, 3.4); k.light(cone(2, 9, 10), '#ffd400', 0, -11, 0); const g = k.group(), h = new THREE.Group(); g.rotation.x = PI / 2; h.add(g); return h; };
  const rockets = mover(scene, 9, rocket);
  return { setLight(on) { rocks.forEach(m => { m.count = on ? Math.ceil(m.instanceMatrix.count / 2) : m.instanceMatrix.count; }); }, update(t, dt) { all.forEach((p, i) => { p.rotation.y = t * .02 * (i + 1); }); rockets.forEach((r, i) => { const s = (i * 170 + t * (32 + i * 3)) % (C.LENGTH + 300) - 150; place(r.position, s, beside(i) * (46 + i % 3 * 16), 14 + i % 4 * 9 + sin(t + i) * 4); r.rotation.set(-cos(t + i) * .08, frame(s).th, sin(t * .7 + i) * .3); }); } };
}

export function buildWorld(scene, id) {
  graine(7 + id.length * 13); const t = THEMES[id], dome = sky(scene, t), decor = t.build(scene), flakes = t.flocons && drift(scene, t.flocons); if (t.nuages) clouds(scene, t.nuages);
  const chunks = []; scene.traverse(o => { if (o.userData.chunk) chunks.push(o); }); let reach = 1; // ce que la brume cache n'est pas dessiné
  return { theme: t, setLight(on) { reach = on ? .55 : 1; decor.setLight?.(on); }, setChannel: n => decor.setChannel?.(n), update(time, dt, eye) { dome.position.copy(eye); dome.material.uniforms.time.value = time; decor.update(time, dt); flakes?.(dt, eye); const far = Math.min(t.brume[2], 900) * reach; for (const c of chunks) { const s = c.boundingSphere; c.visible = s.center.distanceTo(eye) - s.radius < far; } } };
}
