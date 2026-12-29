// Le Grand Bleu en version réaliste : sable photographié, rochers scannés, coraux et animaux d'après photo.
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { eau, water, rnd, pick } from './style.js';
import { rockery, rockMaterial, settle, plants } from './nature.js';
import { T } from './images.js';
import INFO from '../images/images.json'; import bodyBytes from '../images/animaux.bin';

const { sin, cos, PI, abs, floor, max, min, exp } = Math, V = new THREE.Vector3(), O = new THREE.Object3D(), FLOOR = -30;
const middle = z => frame(z).cx;
const dune = (x, z) => FLOOR + 2.6 * sin(x * .021 + 1.3 * sin(z * .011)) + 2 * sin(z * .027 + x * .012) + 1.1 * sin(x * .06 - z * .045) + 14 * min(1, max(0, abs(x - middle(z)) - 70) / 160) ** 2;

/* ---------- Fond lointain et surface de l'eau ---------- */
export function lagon(scene, t) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...eau, far: { value: T.lointain }, mist: { value: new THREE.Color(t.brume[0]) } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D far, reflets; uniform vec3 mist; uniform float time; varying vec3 p;
      void main(){ vec3 n = normalize(p); float el = degrees(asin(n.y)), v = (el + 9.) / 43.;
        vec3 k = texture2D(far, vec2(atan(n.x, n.z) / 6.28318 * 4. + .5 + .0012 * sin(time * .8 + v * 30.), clamp(v, 0., 1.))).rgb;
        k = pow(k, vec3(.82)) * vec3(1., 1.12, 1.06) + vec3(0., .035, .03); k = mix(mist, k, smoothstep(.02, .34, v));
        if (n.y > .2) { vec2 q = n.xz / n.y * .34; float a = texture2D(reflets, q + time * vec2(.012, .007)).r, b = texture2D(reflets, q.yx * 1.7 - time * vec2(.009, .013)).r; vec3 top = mix(vec3(.05, .55, .68), vec3(.42, .95, .96), smoothstep(.0, .55, a + b)) + pow(a * b, .8) * 1.6; k = mix(k, top, smoothstep(.72, 1., v)); }
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }` })); m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m;
}

/* ---------- Animaux : la photo, gonflée en volume, avec une queue qui ondule ---------- */
let bodies; function body(name) { // un seul bloc fermé : les deux flancs partagent les points du contour
  if (!bodies) { const buf = bodyBytes.buffer; let at = bodyBytes.byteOffset; bodies = {}; for (const [k, [, n, m]] of Object.entries(INFO.poissons)) { bodies[k] = [new Float32Array(new Int16Array(buf.slice(at, at += n * 6))).map(x => x / 60000), new Uint16Array(buf.slice(at, at += m * 2))]; } }
  return bodies[name];
}
export function animal(name, n) {
  const [cell] = INFO.poissons[name], [pos, index] = body(name), uv = new Float32Array(pos.length / 3 * 2), g = new THREE.BufferGeometry();
  for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = (cell % 2 + pos[i * 3] + .5) / 2; uv[i * 2 + 1] = 1 - (floor(cell / 2) + .5 - pos[i * 3 + 1] * 1.6) / 3; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, fishMats[name === 'tortue' || name === 'manta' ? 1 : 0], n); m.frustumCulled = false; return m;
}
const fishMats = [0, 1].map(flap => water(new THREE.MeshStandardMaterial({ map: T.poissons, roughness: .5 }), { force: .7, vertex: flap
  ? 'float ph = time * 1.6 + float(gl_InstanceID) * 1.9; transformed.y += sin(ph + position.x * 3.) * .035 * smoothstep(.0, .3, abs(position.y)); transformed.z += sin(ph) * .1 * smoothstep(.02, -.3, position.y);'
  : 'float ph = time * 7. + float(gl_InstanceID) * 1.7; transformed.z += sin(ph + position.x * 5.) * .075 * smoothstep(.3, -.5, position.x);' }));

const rockMat = rockMaterial(`
    vec3 crust = mix(vec3(.62, .60, .58), vec3(.66, .40, .58), smoothstep(.5, .75, rv)); crust = mix(crust, vec3(.52, .62, .38), smoothstep(.55, .8, rw)); crust = mix(crust, vec3(.85, .52, .38), smoothstep(.72, .9, rd) * .5);
    diffuseColor.rgb = (diffuseColor.rgb * .75 + .12) * crust * (rd * 2.1) * 1.25;`);

export function recif(scene) {
  const beside = i => (i % 2 ? 1 : -1);
  // Sable
  const W = 1100, L = C.LENGTH + 1000, g = new THREE.PlaneGeometry(W, L, 100, 190).rotateX(-PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + C.LENGTH / 2; p.setXYZ(i, x, dune(x, z), z); uv.setXY(i, x / 34, z / 34); } g.computeVertexNormals();
  const sand = new THREE.Mesh(g, water(new THREE.MeshStandardMaterial({ map: T.sable, normalMap: T.sableRelief, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 1 }), { force: 1.5, uniforms: { roche: { value: T.roche } }, head: 'uniform sampler2D roche;', color: 'diffuseColor.rgb *= .78 + .42 * texture2D(roche, vWater.xz * .0045).r;' })); scene.add(sand);

  // Récifs : des piles de rochers, plus hautes à droite qu'à gauche pour laisser passer la caméra de côté
  const { add, tower, mark, solid, build } = rockery(dune), flora = [];
  for (let i = 0, s = BEGIN - 20; s < C.END + 90; s += 17, i++) { const d = beside(i), r = rnd(9, 17), f = frame(s), x = HALF + 9 + r * 1.35 + rnd() ** 2 * 26; place(V, s, d * x, 0); if (abs(V.x - middle(V.z)) < HALF + 6 + r) continue; tower(V.x, V.z, r, f.y + (d < 0 ? rnd(-13, 5) : rnd(-18, -7))); }
  for (let i = 0; i < 46; i++) { const z = BEGIN - 60 + i * (C.END + 260) / 46, x = middle(z) + beside(i) * rnd(85, 210), r = rnd(16, 32); tower(x, z, r, rnd(-8, 30)); }
  for (let i = 0; i < 130; i++) { const z = rnd(BEGIN - 60, C.END + 120), x = middle(z) + beside(i) * rnd(4, 90), s = rnd(1.5, 6); add(x, dune(x, z) + s * .1, z, s, .8); }
  for (const [u, d, R] of [[.12, -1, 34], [.34, 1, 30], [.55, -1, 38], [.76, 1, 34], [.97, -1, 40]]) { const z = C.LENGTH * u, x = middle(z) + d * (HALF + 78), b = dune(x, z); for (let i = 0; i <= 12; i++) { const a = PI * i / 12; add(x + cos(a) * R, b + sin(a) * R * 1.25, z + rnd(-3, 3), rnd(9, 13)); } mark(x, z, R); } // arches

  // Coraux : on les pose là où un rayon vertical touche la roche
  const hard = ['branche', 'cerveau', 'eventail', 'table', 'tubes', 'mou', 'branche2', 'eventail2', 'tubes2', 'mou2', 'anemone', 'eponge', 'rouge'], mine = solid.map(() => [pick(hard), pick(hard), pick(hard), pick(hard)]);
  settle(build(scene, rockMat), solid, r => 17 + r * .5, (p, k) => { const type = pick(mine[k]); flora.push({ type, x: p.x, y: p.y, z: p.z, s: rnd(4, 9.5) * (type === 'cerveau' ? .8 : 1), sway: { anemone: .5, mou: .35, eventail: .3, eventail2: .3, rouge: .7 }[type] }); });
  const ground = (n, d0, d1, types, s0, s1, sway) => { for (let i = 0; i < n; i++) { const z = BEGIN - 60 + (C.END + 200) * rnd(), x = middle(z) + beside(i) * rnd(d0, d1); for (let j = 0; j < 4; j++) { const a = x + rnd(-6, 6), b = z + rnd(-6, 6); flora.push({ type: pick(types), x: a, y: dune(a, b), z: b, s: rnd(s0, s1), sway }); } } };
  ground(70, 4, 110, ['herbe'], 4, 8, .9); ground(42, 26, 110, ['kelp'], 13, 23, 1); ground(60, 4, 90, hard, 4, 9, .1); ground(8, 5, 40, ['etoile'], 1.6, 2.4, 0);
  for (let i = flora.length - 1; i > 0; i--) { const j = floor(rnd(0, i + 1)); [flora[i], flora[j]] = [flora[j], flora[i]]; } const corals = plants(scene, flora, { map: T.coraux, cells: INFO.coraux }); // mélangés : le mode léger n'en garde qu'une partie

  // Animaux
  const swim = [['clown', 48, 2.6, 8, 1.1], ['bleu', 44, 3.4, 8, 1], ['papillon', 48, 3.2, 8, 1], ['tortue', 7, 11, 1, .14], ['manta', 6, 24, 1, .13], ['requin', 5, 20, 1, .17]].map(([name, n, size, group, speed], k) => {
    const mesh = animal(name, n); scene.add(mesh); const one = group === 1; return { mesh, list: Array.from({ length: n }, (_, i) => { const c = floor(i / group), d = beside(c + k); return { s: 25 + (c + k / 6) / Math.ceil(n / group) * C.LENGTH, x: d * (HALF + (one ? 30 + c % 3 * 9 : 15 + c % 3 * 7)), y: one ? rnd(4, 16) : rnd(-3, 10) + (d < 0 ? 5 : 0), rx: one ? 11 : rnd(5, 8), rz: one ? 62 : rnd(9, 15), a: one ? rnd(0, 6.3) : c * 2 + i % group * .22 + rnd(-.06, .06), h: one ? 0 : rnd(-2.4, 2.4), v: speed * (one ? 1 : .42) * (c % 2 ? 1 : -1), size: size * rnd(.85, 1.15) }; }) }; });

  // Rayons de soleil
  const soft = document.createElement('canvas'); soft.width = 64; soft.height = 128; const k = soft.getContext('2d'), img = k.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const a = exp(-(((x - 31.5) / 13) ** 2)) * sin(PI * min(1, y / 30) / 2) * (1 - y / 127) ** 1.3; img.data.set([255, 255, 255, a * 255], (y * 64 + x) * 4); } k.putImageData(img, 0, 0);
  const rayMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(soft), color: '#bff6ff', transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), rays = Array.from({ length: 30 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(10, 30), 150), rayMat), z = -40 + i * (C.LENGTH + 140) / 30; m.position.set(middle(z) + beside(i) * rnd(30, 95), 38, z); m.rotation.order = 'YXZ'; scene.add(m); return m; });
  return {
    setLight(on) { corals.geometry.instanceCount = floor(corals.userData.all * (on ? .55 : 1)); rays.forEach(r => { r.visible = !on; }); },
    update(t, dt, eye) {
      rays.forEach((r, i) => { r.rotation.y = Math.atan2(eye.x - r.position.x, eye.z - r.position.z); r.rotation.z = .3 + sin(t * .2 + i) * .04; });
      for (const { mesh, list } of swim) { list.forEach((o, i) => { const a = o.a + t * o.v, w = Math.sign(o.v), vx = cos(a) * o.rx * w, vz = -sin(a) * o.rz * w; place(O.position, o.s + cos(a) * o.rz, o.x + sin(a) * o.rx, o.y + o.h + sin(t * .7 + o.s + i) * .6); O.rotation.set(0, Math.atan2(-vz, vx) , sin(t * .5 + i) * .08); O.scale.setScalar(o.size); O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); }); mesh.instanceMatrix.needsUpdate = true; }
    },
  };
}
