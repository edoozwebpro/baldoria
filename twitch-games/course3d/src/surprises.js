// Ce qu'on voit pendant les événements surprises : chars, bombes de lave, boules de neige, requins, fantôme, trou noir, peaux de banane.
import * as THREE from 'three';
import { place } from './circuits.js';
import { put, INK } from './parcours.js';
import { animal } from './recif.js';
import { esprit } from './manoir.js';
import { FAIRE as FAIRE2, BOUGER as BOUGER2 } from './evenements.js';
import { mat, Kit, cyl, cone, box, blob, rock, eau, canvas, rnd } from './style.js';

const { sin, cos, PI, min, max, abs } = Math, V = new THREE.Vector3();
const FAIRE = {
  banane() { const k = new Kit(); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; k.add(blob, '#ffd21a', sin(a) * .85, .32, cos(a) * .85, a, .35, 0, .36, .16, 1.05); k.add(blob, '#fff3b8', sin(a) * .8, .42, cos(a) * .8, a, .35, 0, .22, .1, .8); } k.add(cyl(.24, .5, 1.1, 8), '#ffd21a', 0, .85); k.add(cyl(.14, .2, .35, 6), '#6b4a12', 0, 1.5); return k.group(true); },
  char(p) { // un char de carnaval qui flotte juste au-dessus du sol
    const k = new Kit(), [a, b] = [['#ff2f6e', '#ffd400'], ['#1f7bff', '#ffffff'], ['#8d3dff', '#5dffb0']][p.n % 3]; k.add(box, a, 0, 1.7, 0, 0, 0, 0, 9, 2.2, 7.4); k.add(box, b, 0, 2.95, 0, 0, 0, 0, 9.6, .5, 8);
    for (let i = 0; i < 9; i++) for (const d of [-1, 1]) k.add(blob, i % 2 ? b : '#ffffff', -4.2 + i * 1.05, .75, d * 3.75, 0, 0, 0, .62); for (const x of [-3, 3]) for (const z of [-3.8, 3.8]) k.add(cyl(1, 1, .6, 16), INK, x, .95, z, 0, PI / 2);
    k.add(blob, b, 0, 5.4, 0, 0, 0, 0, 2.5, 2.3, 2.3); for (const d of [-1, 1]) { k.add(cone(.95, 1.9, 4), b, d * 1.35, 7.6, 0, 0, 0, -d * .3); k.add(blob, INK, d * .85, 5.8, 2.05, 0, 0, 0, .34, .5, .3); k.add(blob, INK, d * .85, 5.8, -2.05, 0, 0, 0, .34, .5, .3); k.add(cyl(.12, .12, 5, 6), '#ffffff', d * 4, 5.4, 0); k.add(cone(.8, 1.4, 6), a, d * 4, 8.4, 0); }
    k.add(blob, a, 0, 5.05, 2.3, 0, 0, 0, .35, .26, .3); k.add(blob, a, 0, 5.05, -2.3, 0, 0, 0, .35, .26, .3); return k.group(true);
  },
  patte() { // la patte élastique du !grab : un bras étiré et une grosse patte
    const m = mat({ color: '#ffffff', roughness: .45 }), rose = mat({ color: '#ffb3c9' }), g = new THREE.Group(), bras = new THREE.Mesh(new THREE.CylinderGeometry(.42, .6, 1, 12, 1).rotateX(PI / 2).translate(0, 0, .5), m), main = new THREE.Group(), add = (mm, x, y, z, s, k = 1) => { const q = new THREE.Mesh(blob, mm); q.position.set(x, y, z); q.scale.set(s, s * k, s); q.castShadow = true; main.add(q); };
    add(m, 0, 0, 0, 1.15, .85); for (const x of [-.8, 0, .8]) add(m, x, .1, 1 - abs(x) * .3, .52); add(rose, 0, -.55, .1, .6, .7); for (const x of [-.75, 0, .75]) add(rose, x, -.28, 1.05 - abs(x) * .3, .26); bras.castShadow = true; g.add(bras, main); g.userData = { m, bras, main }; return g;
  },
  neige() { const g = rock(.07, 3), m = new THREE.Mesh(g, mat({ color: '#f4f9ff', roughness: .8 })); m.castShadow = true; return m; },
  requin() { const m = animal('requin', 1), g = new THREE.Group(); m.setMatrixAt(0, new THREE.Matrix4().makeScale(15, 15, 15).multiply(new THREE.Matrix4().makeRotationY(PI / 2))); m.castShadow = true; g.add(m); return g; },
  fantome: (p, scene) => esprit(scene),
  flaque() { const g = new THREE.Mesh(new THREE.CircleGeometry(2.7, 22).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a10' })), onde = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, depthWrite: false, side: THREE.DoubleSide })); onde.position.y = .1; g.add(onde); g.userData = { onde }; return g; }, // et l'onde de choc
  trou() {
    const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(3.6, 32, 20), new THREE.MeshBasicMaterial({ color: '#050009' }));
    const disc = new THREE.Mesh(new THREE.RingGeometry(3.7, 12, 64, 1), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { time: eau.time }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float time; varying vec2 q; void main(){ float r = length(q), a = atan(q.y, q.x), s = .5 + .5 * sin(a * 3. + 30. / r + time * 9.), u = smoothstep(12., 4., r); vec3 c = mix(vec3(.55, .12, 1.), vec3(1., .72, .35), smoothstep(8., 4., r)); c = mix(c, vec3(1.), smoothstep(4.7, 3.8, r)); gl_FragColor = vec4(c * 1.3, u * (.35 + .65 * s)); 
        #include <colorspace_fragment>
      }` })); const halo = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.3, 48), new THREE.MeshBasicMaterial({ color: '#ffd9a0', side: THREE.DoubleSide })); g.add(core, disc, halo); g.userData = { disc, halo }; return g;
  },
};
const W = new THREE.Vector3();
const BOUGER = {
  patte(m, p) {
    const { a, b } = p, { m: poil, bras, main } = m.userData; place(V, a.s + .8, a.x, a.y + 2.2 * a.scale); place(W, b.s, b.x, b.y + 2 * b.scale); poil.color.set(a.color);
    const u = p.t / .3, k = p.rate ? max(0, u < 1 ? u : 1 - (u - 1) * 1.3) : min(1, 1 - (1 - min(1, u)) ** 2); W.sub(V).multiplyScalar(k); const L = max(.3, W.length()); m.position.copy(V); m.lookAt(W.add(V)); bras.scale.set(1.25 - min(.7, L * .03), 1.25 - min(.7, L * .03), L); main.position.z = L; main.rotation.x = p.pris ? .5 : sin(p.t * 20) * .2;
  },
  banane(m, p) { put(m, p.s, p.x, .05); m.rotation.y += p.s; const k = min(1, p.t * 5); m.scale.setScalar(k * 1.25); },
  char(m, p) { put(m, p.s, p.x, .3 + abs(sin(p.t * 5)) * .5); m.rotation.z = sin(p.t * 5) * .05; },
  neige(m, p) { put(m, p.s, p.x, p.y + p.r); m.rotateX(-p.s / p.r); m.scale.setScalar(p.r * min(1, p.t * 4)); },
  requin(m, p) { put(m, p.s, p.x, 3.4 + sin(p.t * 3) * .5); m.rotation.y += cos(p.t * 1.9) * .35; },
  fantome(m, p) { place(V, p.s + 1.5, p.x, p.y - 1); const a = m.geometry.attributes.at; a.array.set([V.x, V.y, V.z]); a.needsUpdate = true; },
  flaque(m, p) { put(m, p.s, p.x, .12); m.scale.setScalar(max(.01, min(1, p.t * 6) * min(1, (3.2 - p.t) * 2))); m.material.color.setRGB(2.2, .4 + .45 * abs(sin(p.t * 7)), .04); const o = m.userData.onde, u = min(1, p.t / .55); o.visible = u < 1; o.scale.setScalar((1 + 11 * (1 - (1 - u) ** 2)) / m.scale.x); o.material.opacity = (1 - u) * .9; },
  trou(m, p, camera) { put(m, p.s, 0, p.y); m.scale.setScalar(max(.01, p.size)); m.userData.halo.lookAt(camera.position); m.userData.disc.lookAt(camera.position); m.userData.disc.rotateX(-1.05); m.userData.disc.rotateY(.25); },
};
// Bombe de lave : une croûte noire fendue de lave, calculée sur la sphère pour n'avoir aucune couture.
export function bombe() {
  const W = 256, H = 128, pts = Array.from({ length: 34 }, () => { const u = rnd(-1, 1), a = rnd(0, 6.283), r = Math.sqrt(1 - u * u); return [r * cos(a), u, r * sin(a)]; });
  return new THREE.MeshBasicMaterial({ map: canvas(W, H, g => { const img = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const t = (j + .5) / H * PI, f = (i + .5) / W * 2 * PI, x = -cos(f) * sin(t), y = cos(t), z = sin(f) * sin(t); let a = 9, b = 9; for (const [p, q, r] of pts) { const d = Math.hypot(x - p, y - q, z - r); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const k = max(0, 1 - (b - a) / .13), s = 34 + 26 * sin(x * 19 + z * 13) * sin(y * 23); img.data.set([s + 230 * k, s * .6 + 150 * k * k, s * .55 + 40 * k ** 4, 255], (j * W + i) * 4); } g.putImageData(img, 0, 0); }) });
}
Object.assign(FAIRE, FAIRE2); Object.assign(BOUGER, BOUGER2);
const modele = p => (p.kind === 'train' ? 'train' + p.n : p.kind); // chaque wagon garde sa forme
// Les objets sont fabriqués à la première apparition puis resservent.
export function createSurprises(scene) {
  let pool = {}, world;
  return {
    monde(group) { world = group; pool = {}; }, // un nouveau circuit : les anciens objets partent avec l'ancien
    dessine(props, camera) {
      const used = {}; for (const p of props) { const c = modele(p), l = pool[c] ||= [], i = used[c] = (used[c] ?? -1) + 1; if (!l[i]) { l[i] = FAIRE[p.kind](p, world); if (!l[i].parent) world.add(l[i]); } l[i].visible = true; BOUGER[p.kind](l[i], p, camera); }
      for (const [k, l] of Object.entries(pool)) for (let i = (used[k] ?? -1) + 1; i < l.length; i++) l[i].visible = false;
    },
    prepare(kind) { if (kind === 'train') { this.prepare('rails'); for (let n = 0; n < 5; n++) if (!pool['train' + n]) { const m = FAIRE.train({ n }); m.visible = false; world.add(m); pool['train' + n] = [m]; } return; }
      const n = { banane: 9, char: 3, neige: 10, requin: 2, flaque: 17, patte: 6, gomme: 4 }[kind] || 1, l = pool[kind] ||= []; while (l.length < n) { const m = FAIRE[kind]({ n: l.length }, world); if (!m.parent) world.add(m); m.visible = false; l.push(m); } }, // d'avance, pour que rien ne saccade
  };
}
