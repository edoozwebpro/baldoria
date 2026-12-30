// Le personnage : sculpté par calcul d'après la planche de référence (4 vues), puis relié à un squelette.
// Unités : 1 = 100 pixels de la planche. Pieds au sol (y = 0), visage vers +z.
import * as THREE from 'three';
import { mat } from './style.js';
import { pelage } from './vestiaire.js';

/* ---------- Formes de base (distances signées) ---------- */
const { min, max, abs, sqrt, hypot, exp } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ellipsoid = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = hypot(x / rx, y / ry, z / rz), k1 = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-6 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
// Capsule dont le rayon change d'un bout à l'autre (cône arrondi exact)
const limb = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = ra - rb, a2 = l2 - rr * rr, t = px * bx + py * by + pz * bz, u = t - l2;
  const x2 = (px * l2 - bx * t) ** 2 + (py * l2 - by * t) ** 2 + (pz * l2 - bz * t) ** 2, t2 = t * t * l2, u2 = u * u * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(u) * a2 * u2 > k) return sqrt(x2 + u2) / l2 - rb;
  if (Math.sign(t) * a2 * t2 < k) return sqrt(x2 + t2) / l2 - ra;
  return (sqrt(x2 * a2 / l2) + t * rr) / l2 - ra;
};
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
const smax = (a, b, k) => -smin(-a, -b, k);

/* ---------- Squelette : position de chaque articulation au repos ---------- */
const SIDES = [['L', 1], ['R', -1]];
const JOINTS = { hips: [null, 0, 1.15, 0], chest: ['hips', 0, 1.9, 0], head: ['chest', 0, 2.85, 0], tail1: ['hips', 0, 1.25, -.95], tail2: ['tail1', 0, 1.32, -1.3] };
for (const [s, d] of SIDES) Object.assign(JOINTS, {
  ['ear' + s]: ['head', d * .95, 4.55, 0],
  ['arm' + s]: ['chest', d * 1.12, 2.62, .08], ['hand' + s]: ['arm' + s, d * 1.55, 2.3, .1],
  ['leg' + s]: ['hips', d * .66, 1.2, 0], ['foot' + s]: ['leg' + s, d * .74, .62, 0],
});
export const BONES = Object.keys(JOINTS);

/* ---------- Le corps, morceau par morceau (un morceau = une articulation) ---------- */
const PARTS = {
  hips: (x, y, z) => ellipsoid(x, y, z, 0, 1.78, 0, 1.28, .87, 1.13),
  chest: (x, y, z) => ellipsoid(x, y, z, 0, 2.1, 0, 1.27, 1.02, 1.1),
  head: (x, y, z) => ellipsoid(x, y, z, 0, 3.63, 0, 1.555, 1.47, 1.3),
  tail1: (x, y, z) => limb(x, y, z, [0, 1.3, -.75], [0, 1.27, -1.3], .25, .27),
  tail2: (x, y, z) => limb(x, y, z, [0, 1.27, -1.3], [0, 1.68, -1.5], .27, .25),
};
for (const [s, d] of SIDES) {
  // oreille : cône arrondi, large à la base, un peu aplati d'avant en arrière
  PARTS['ear' + s] = (x, y, z) => limb(x * d, y, (z - .02) * 1.2, [.76, 4.4, 0], [1.12, 5.29, 0], .66, .27) * .8;
  PARTS['arm' + s] = (x, y, z) => limb(x * d, y, z, [1.05, 2.68, .08], [1.6, 2.28, .12], .22, .29);
  PARTS['hand' + s] = (x, y, z) => limb(x * d, y, z, [1.6, 2.28, .12], [1.86, 2.08, .14], .3, .405);
  PARTS['leg' + s] = (x, y, z) => limb(x * d, y, z, [.62, 1.3, 0], [.74, .55, 0], .4, .36);
  PARTS['foot' + s] = (x, y, z) => smax(ellipsoid(x * d, y, z, .85, .36, .17, .69, .47, .84), -y, .22);
}
const LIST = BONES.map(n => PARTS[n]);
const BLEND = { hips: .5, chest: .5, head: .55, tail1: .25, tail2: .2, earL: .13, earR: .13, armL: .16, armR: .16, handL: .15, handR: .15, legL: .16, legR: .16, footL: .16, footR: .16 };
const ORDER = ['hips', 'chest', 'head', 'earL', 'earR', 'tail1', 'tail2'].map(n => [PARTS[n], BLEND[n]]);
const arm = s => ['arm' + s, 'hand' + s].map(n => [PARTS[n], BLEND[n]]);
const leg = s => ['leg' + s, 'foot' + s].map(n => [PARTS[n], BLEND[n]]);
ORDER.push(...arm('L'), ...arm('R'), ...leg('L'), ...leg('R'));
const body = (x, y, z) => { let d = 1e3; for (const [f, k] of ORDER) d = smin(d, f(x, y, z), k); return d; };
const gradient = (x, y, z, e = .004) => {
  const g = [body(x + e, y, z) - body(x - e, y, z), body(x, y + e, z) - body(x, y - e, z), body(x, y, z + e) - body(x, y, z - e)];
  const l = hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l];
};

// Influence de chaque articulation sur un point de la peau (4 au maximum).
function weights(x, y, z) {
  const d = LIST.map(f => f(x, y, z)), m = min(...d);
  const w = d.map((v, i) => [exp(-(v - m) * 6.5), i]).sort((a, b) => b[0] - a[0]).slice(0, 4);
  const total = w.reduce((s, [v]) => s + v, 0);
  return [w.map(([, i]) => i), w.map(([v]) => v / total)];
}

function toGeometry(pos, nor, idx, uv) {
  const g = new THREE.BufferGeometry(), si = [], sw = [];
  for (let i = 0; i < pos.length; i += 3) { const [a, b] = weights(pos[i], pos[i + 1], pos[i + 2]); si.push(...a); sw.push(...b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* ---------- Peau : « surface nets », puis chaque point est recalé sur la surface exacte ---------- */
function skinGeometry(cell) {
  const lo = [-2.5, -.15, -2], hi = [2.5, 5.75, 1.6];
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const f = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) f[at(i, j, k)] = body(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(f.length).fill(-1), pos = [], nor = [], idx = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1, c >> 1 & 1, c >> 2 & 1]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = corners.map(c => f[at(i + c[0], j + c[1], k + c[2])]);
    if (v.every(a => a < 0) || v.every(a => a >= 0)) continue;
    let p = [0, 0, 0], count = 0;
    for (let a = 0; a < 8; a++) for (const b of [a | 1, a | 2, a | 4]) if (b !== a && v[a] < 0 !== v[b] < 0) {
      const t = v[a] / (v[a] - v[b]);
      for (let q = 0; q < 3; q++) p[q] += corners[a][q] + (corners[b][q] - corners[a][q]) * t;
      count++;
    }
    p = p.map((c, q) => lo[q] + ([i, j, k][q] + c / count) * cell);
    let g;
    for (let r = 0; r < 3; r++) { g = gradient(...p); const d = body(...p); p = p.map((c, q) => c - g[q] * d); }
    id[at(i, j, k)] = pos.length / 3; pos.push(...p); nor.push(...gradient(...p));
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s = f[at(i, j, k)] < 0;
    if (s !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const g = toGeometry(pos, nor, idx);
  smoothWeights(g, 12);
  return g;
}
// Adoucit les influences entre voisins : la peau plie sans se froisser aux épaules.
function smoothWeights(g, times) {
  const n = g.attributes.position.count, B = BONES.length, I = g.attributes.skinIndex, W = g.attributes.skinWeight, near = Array.from({ length: n }, () => new Set());
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { near[ix[i + a]].add(ix[i + b]); near[ix[i + b]].add(ix[i + a]); }
  let w = new Float32Array(n * B);
  for (let i = 0; i < n; i++) for (let q = 0; q < 4; q++) w[i * B + I.array[i * 4 + q]] += W.array[i * 4 + q];
  while (times--) {
    const next = new Float32Array(n * B);
    for (let i = 0; i < n; i++) for (let b = 0; b < B; b++) { let s = 0; for (const j of near[i]) s += w[j * B + b]; next[i * B + b] = (w[i * B + b] + s / near[i].size) / 2; }
    w = next;
  }
  for (let i = 0; i < n; i++) {
    const top = BONES.map((_, b) => [w[i * B + b], b]).sort((a, b) => b[0] - a[0]).slice(0, 4), total = top.reduce((s, [v]) => s + v, 0);
    top.forEach(([v, b], q) => { I.array[i * 4 + q] = b; W.array[i * 4 + q] = v / total; });
  }
}

/* ---------- Visage et ventre : pastilles ovales bombées, posées sur le corps ---------- */
function patchGeometry(cy, rx, ry, bulge, rings, segs) {
  const surface = (x, y) => { let z = 2; for (let i = 0; i < 60; i++) { const d = body(x, y, z); if (d < .0005) break; z -= d * .8; } return z; };
  const point = (r, a) => {
    const x = Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r, z = surface(x, y), g = gradient(x, y, z);
    const h = bulge * sqrt(max(0, 1 - r ** 4)) - .04;
    return [x + g[0] * h, y + g[1] * h, z + g[2] * h];
  };
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
    const r = 1 - (1 - i / rings) ** 1.6, a = j / segs * Math.PI * 2;
    pos.push(...point(r, a)); uv.push(.5 + Math.cos(a) * r * .5, .5 + Math.sin(a) * r * .5);
    if (i && j) { const q = i * (segs + 1) + j, p = q - segs - 1; idx.push(p - 1, q - 1, q, p - 1, q, p); }
  }
  const g = toGeometry(pos, pos.map(() => 0), idx, uv);
  g.computeVertexNormals();
  // Referme proprement la couture du cercle et le centre
  const nn = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 1; i <= rings; i++) { const a = i * (segs + 1), b = a + segs; v.fromBufferAttribute(nn, a).add(new THREE.Vector3().fromBufferAttribute(nn, b)).normalize(); nn.setXYZ(a, ...v); nn.setXYZ(b, ...v); }
  for (let j = 0; j <= segs; j++) nn.setXYZ(j, ...gradient(0, cy, surface(0, cy)));
  return g;
}
const FACE = { cy: 3.71, rx: 1.26, ry: .9 };

/* ---------- Expressions, dessinées d'après la 2e planche ---------- */
export const FACES = ['neutre', 'content', 'concentre', 'surpris', 'etourdi', 'ferme'];
function faceTexture(name) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), X = x => S / 2 + x / FACE.rx * S / 2, Y = y => S / 2 - (y - FACE.cy) / FACE.ry * S / 2;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#17151a';
  // On dessine en unités du personnage pour que les traits gardent la même épaisseur partout.
  g.setTransform(S / 2 / FACE.rx, 0, 0, -S / 2 / FACE.ry, X(0), Y(0));
  const oval = (x, y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const line = (w, draw) => { g.lineWidth = w; g.beginPath(); draw(); g.stroke(); };
  for (const d of [-1, 1]) {
    const x = d * .51;
    if (['neutre', 'concentre', 'surpris'].includes(name)) {
      oval(x, 3.8, .2, .365, '#17151a'); oval(x, 4.0, .075, .085, '#fff');
      if (name === 'concentre') {
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(d * .2, 3.98); g.lineTo(d * .86, 4.24); g.lineTo(d * .86, 4.5); g.lineTo(d * .2, 4.5); g.fill();
        line(.09, () => { g.moveTo(d * .24, 3.97); g.lineTo(d * .8, 4.2); });
      }
    } else if (name === 'content') line(.11, () => g.arc(x, 3.7, .24, .12, Math.PI - .12));
    else if (name === 'ferme') line(.11, () => { g.moveTo(x - .22, 3.8); g.lineTo(x + .22, 3.8); });
    else line(.065, () => { for (let a = 0; a < 15.5; a += .2) g.lineTo(x + Math.cos(a) * a * .0195, 3.85 + d * Math.sin(a) * a * .0195); });
  }
  if (name === 'surpris') oval(0, 3.2, .13, .17, '#17151a');
  if (name === 'etourdi') line(.08, () => { for (let x = -.33; x <= .331; x += .03) g.lineTo(x, 3.22 + Math.sin(x * 19) * .05); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* ---------- Fabrique : tout est partagé, seule la couleur change d'un joueur à l'autre ---------- */
let shared;
function getShared() {
  if (shared) return shared;
  const plastic = mat;
  shared = {
    skin: skinGeometry(.125),
    face: patchGeometry(FACE.cy, FACE.rx, FACE.ry, .1, 9, 56),
    belly: patchGeometry(1.82, .89, .77, .075, 8, 48),
    cream: plastic({ color: '#ffffff' }),
    faces: Object.fromEntries(FACES.map(n => [n, plastic({ map: faceTexture(n) })])),
    colors: new Map(), plastic,
  };
  return shared;
}
const skinColor = color => { const s = getShared(); if (!s.colors.has(color)) s.colors.set(color, s.plastic({ color })); return s.colors.get(color); };

export function createCharacter(color = '#8f3fc2') {
  const s = getShared(), group = new THREE.Group(), bones = {};
  for (const [name, [parent, ...p]] of Object.entries(JOINTS)) {
    const b = bones[name] = new THREE.Bone(); b.name = name;
    const o = parent ? JOINTS[parent].slice(1) : [0, 0, 0];
    b.position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
    b.userData.rest = b.position.clone();
    (parent ? bones[parent] : group).add(b);
  }
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(BONES.map(n => bones[n]));
  const mesh = (geometry, material) => {
    const m = new THREE.SkinnedMesh(geometry, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    group.add(m); m.bind(skeleton, new THREE.Matrix4()); return m;
  };
  const skin = mesh(s.skin, skinColor(color)), face = mesh(s.face, s.faces.neutre);
  mesh(s.belly, s.cream);
  face.castShadow = false;
  let current = 'neutre', poil = ''; const peau = () => { skin.material = poil ? pelage(poil, color) : skinColor(color); };
  return {
    group, bones, dispose() { skeleton.dispose(); },
    setColor(c) { color = c; peau(); }, setPelage(nom) { if (nom !== poil) { poil = nom; peau(); } },
    setLight(on) { skin.geometry = on ? s.skinLight ??= skinGeometry(.2) : s.skin; }, // version allégée
    setFace(name) { if (name !== current) { current = name; face.material = s.faces[name]; } },
    triangles: (s.skin.index.count + s.face.index.count + s.belly.index.count) / 3,
  };
}
