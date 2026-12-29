// Minou-Ville, sous la piste : immeubles à dômes, rivière, ponts, arbres, voitures, mer et nuages.
import * as THREE from 'three';
import { C, place, frame } from './circuits.js';
import { mat, solidMat, glowMat, Kit, scatter, canvas, cyl, box, ball, blob, dome, rnd, pick, FONT } from './style.js';

const G = -46, { sin, cos, PI, abs, max } = Math, O = new THREE.Object3D(); // G = niveau du sol
const CREAM = '#ffffff', STONE = '#c3d2f2', ROSE = '#ff5c8a', NAVY = '#1c49d6', PLUM = '#8a2be2', RED = '#f5282b', LEAF = '#22b04a', PINK = '#ff6fb8', WOOD = '#7a4326', GLOW = '#2f7fe0', BULB = '#ffe14d';
export const river = z => 88 * cos(z / 230) + 16 * sin(z / 58);
const archShape = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI); return new THREE.ShapeGeometry(s, 5); };
const pane = archShape(1.3, 2.7), trim = archShape(1.9, 3.2);
const windowAt = (k, x, y, z, ry, s = 1) => { const nx = sin(ry), nz = cos(ry); k.add(trim, '#ffffff', x + nx * .04, y - .22 * s, z + nz * .04, ry, 0, 0, s); k.light(pane, rnd() < .8 ? GLOW : '#66b5ff', x + nx * .1, y, z + nz * .1, ry, s); };
const ring = (k, r, y, n, s = 1, skip = 0) => { for (let i = 0; i < n; i++) { if (rnd() < skip) continue; const a = i / n * PI * 2; windowAt(k, sin(a) * r, y, cos(a) * r, a, s); } };
const bulbs = (k, r, y, n, s = .28) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; k.light(ball, BULB, sin(a) * r, y, cos(a) * r, 0, s); } };
const ribs = (k, r, y, colors, h = 1) => { const n = colors.length === 1 ? 1 : 12; for (let i = 0; i < n; i++) k.add(n === 1 ? dome : new THREE.SphereGeometry(1, 3, 7, i / n * PI * 2, PI * 2 / n, 0, PI / 2), colors[i % colors.length], 0, y, 0, 0, 0, 0, r, r * h, r); };
const finial = (k, y, s = 1) => { k.add(cyl(.14, .3, 2.4, 6), '#ffc400', 0, y + 1.1 * s, 0, 0, 0, 0, s); k.add(ball, '#ffe14d', 0, y + 2.5 * s, 0, 0, 0, 0, .55 * s); };

/* ---------- Immeubles types ---------- */
function houses() {
  const list = [], make = f => { const k = new Kit(); f(k); list.push(k.bake()); };
  const rotunda = (r, h, colors, wall) => make(k => { k.add(cyl(r, r * 1.03, h), wall, 0, h / 2); k.add(cyl(r + .7, r + .5, 1), CREAM, 0, h); k.add(cyl(r + .5, r + .6, .9), STONE, 0, .45); ring(k, r, h * .5, 10, 1.05); bulbs(k, r + .75, h, 16); ribs(k, r * .93, h + .4, colors, .85); finial(k, h + r * .8); });
  rotunda(7, 9, [NAVY], CREAM); rotunda(6, 8, [PLUM, '#ff9be0'], '#ffb300'); rotunda(5.2, 7, [RED, '#ffffff'], CREAM);
  make(k => { k.add(cyl(9, 9.2, 9), '#ffb300', 0, 4.5); k.add(cyl(9.8, 9.6, 1), CREAM, 0, 9); ring(k, 9, 4, 12, 1.1); bulbs(k, 9.8, 9, 20); k.add(cyl(6, 6, 6), CREAM, 0, 12.5); ring(k, 6, 11, 9); k.add(cyl(6.6, 6.4, .8), STONE, 0, 15.6); ribs(k, 5.8, 15.9, [NAVY], .8); finial(k, 20.3); for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.add(blob, LEAF, sin(a) * 7.9, 10, cos(a) * 7.9, 0, 0, 0, 1.1); } });
  for (const [roof, wall, w, h, d] of [['#1c49d6', CREAM, 14, 12, 10], ['#00a08a', '#ff7a45', 11, 15, 11], ['#1c49d6', ROSE, 18, 9, 10]]) make(k => {
    k.add(box, wall, 0, h / 2, 0, 0, 0, 0, w, h, d); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(cyl(.9, .9, h, 8), CREAM, x * w / 2, h / 2, z * d / 2);
    k.add(box, CREAM, 0, h, 0, 0, 0, 0, w + 1.4, .9, d + 1.4); k.add(cyl(.58, .74, 1, 4).rotateY(PI / 4), roof, 0, h + 2, 0, 0, 0, 0, w, 3.4, d); k.add(box, CREAM, 0, h + 3.8, 0, 0, 0, 0, w * .84, .4, d * .84);
    for (let y = 2; y < h - 2.5; y += 4.6) { for (let x = -w / 2 + 2.2; x < w / 2 - 1; x += 3.2) { windowAt(k, x, y, d / 2, 0); windowAt(k, x, y, -d / 2, PI); } for (let z = -d / 2 + 2.2; z < d / 2 - 1; z += 3.2) { windowAt(k, w / 2, y, z, PI / 2); windowAt(k, -w / 2, y, z, -PI / 2); } }
  });
  make(k => { const s = 14; k.add(cyl(4.2, 4.4, 5), CREAM, 0, 2.5); ring(k, 4.4, 1, 6); for (let i = 0; i < s; i++) k.add(new THREE.ConeGeometry(1, 1, 2, 1, false, i / s * PI * 2, PI * 2 / s), i % 2 ? '#ffffff' : RED, 0, 7, 0, 0, 0, 0, 6, 4.4, 6); bulbs(k, 5.8, 4.8, 14); finial(k, 8.8, .8); });
  make(k => { k.add(cyl(3.4, 4.2, 22), CREAM, 0, 11); for (const y of [5, 10, 15]) ring(k, 3.95 - y * .02, y, 6, .95); k.add(cyl(4.6, 4, 1.2), STONE, 0, 22); bulbs(k, 4.5, 22.6, 12); k.add(cyl(2.8, 2.8, 4), '#ffb300', 0, 24.5); ring(k, 2.8, 23.2, 5, .8); k.add(new THREE.ConeGeometry(3.6, 7, 16), NAVY, 0, 29.8); finial(k, 33); });
  return list;
}
function tree(colors) { const k = new Kit(); k.add(cyl(.35, .55, 3, 6), WOOD, 0, 1.5); [[0, 4.6, 0, 2.3], [1.5, 3.8, .5, 1.6], [-1.4, 3.9, -.4, 1.7], [.2, 4, 1.5, 1.5], [-.2, 6, -.3, 1.5]].forEach(([x, y, z, s], i) => k.add(blob, colors[i % colors.length], x, y, z, i, 0, 0, s)); return k.bake()[0]; }

/* ---------- Écrans géants ---------- */
const star = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * .48 : r; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.lineJoin = 'round'; g.lineWidth = r * .22; g.strokeStyle = color; g.stroke(); g.fill(); };
function screen(kind, channel) {
  return canvas(512, 384, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#3a14c9'); l.addColorStop(1, '#3a14c9'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    if (kind === 'chat') {
      const c = '#ff4fa8'; g.fillStyle = c; g.beginPath(); g.moveTo(130, 190); g.lineTo(140, 50); g.lineTo(235, 110); g.lineTo(277, 110); g.lineTo(372, 50); g.lineTo(382, 190); g.fill(); g.beginPath(); g.ellipse(256, 210, 142, 128, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(256, 222, 114, 82, 0, 0, 7); g.fill(); g.strokeStyle = '#2b1b3d'; g.lineWidth = 13; g.lineCap = 'round'; for (const x of [206, 306]) { g.beginPath(); g.arc(x, 222, 21, PI + .15, -.15); g.stroke(); }
    } else if (kind === 'nom' && channel) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe14d'; let s = 150; do g.font = `italic 800 ${s -= 4}px ${FONT}`; while (g.measureText(channel).width > w - 60 && s > 20); g.fillText(channel, w / 2, h / 2 + 4); star(g, 80, 70, 26, '#ff4fa8'); star(g, 432, 316, 26, '#ff4fa8'); }
    else { star(g, 190, 215, 92, '#ffe14d'); star(g, 360, 140, 66, '#ff4fa8'); }
  });
}

/* ---------- Grandes tours au bord de la piste ---------- */
function towers(scene, spots, screens) {
  spots.forEach((o, n) => {
    const k = new Kit(), r = o.r, base = place(new THREE.Vector3(), o.s, o.x, 0), top = base.y + o.h, wall = ['#ffb300', '#ff5c8a', '#19b5c9'][n % 3], v = y => y - G; o.top = new THREE.Vector3(base.x, top + 1, base.z);
    k.add(cyl(r, r * 1.08, top - G, 28), wall, 0, (top - G) / 2);
    for (let y = v(top) - 10, i = 0; y > 6; y -= 11, i++) {
      ring(k, r * 1.01 + (v(top) - y) * .0012 * r, y, 9, 1.75, .12);
      if (i % 2 === 0) { k.add(cyl(r + 1.6, r + .4, 1.5, 28), CREAM, 0, y - 2.6); bulbs(k, r + 1.65, y - 2.3, 26, .38); for (let j = 0; j < 7; j++) { const a = rnd(0, 6.3); k.add(blob, pick([LEAF, '#5fd04a', PINK]), sin(a) * (r + .9), y - 1.4, cos(a) * (r + .9), 0, 0, 0, rnd(.7, 1.15)); } }
      else for (let j = 0; j < 20; j++) k.add(new THREE.CylinderGeometry(r + .3, r + 2.4, 1.9, 2, 1, true, j / 20 * PI * 2, PI / 10), j % 2 ? '#ffffff' : pick([RED]), 0, y + 5.4);
    }
    const h = v(top); k.add(cyl(r + 1.5, r + .5, 2.2, 28), CREAM, 0, h - .6); bulbs(k, r + 1.6, h - .4, 28, .42);
    if (n % 2) { ribs(k, r * .92, h + .5, n % 4 === 1 ? [NAVY] : [PLUM, '#ff9be0'], .85); finial(k, h + r * .8, 1.8); }
    else { // toit-jardin et drapeaux
      k.add(cyl(r + 1.4, r + 1.4, 1.2, 28), STONE, 0, h + 1); for (let j = 0; j < 9; j++) { const a = j * .7, q = rnd(1, r - 1.5); k.add(blob, pick([LEAF, '#5fd04a', '#128a3a', PINK]), sin(a) * q, h + 2.6, cos(a) * q, 0, 0, 0, rnd(1.5, 2.6)); }
      for (let j = 0; j < 3; j++) { const a = j * 2.1 + n, x = sin(a) * r * .8, z = cos(a) * r * .8; k.add(cyl(.12, .12, 9, 6), '#ffc400', x, h + 5.5, z); const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 2.2, 0, 3.4, 1.1, .4, 0, 0, 0, 3.4, 1.1, .4, 0, 2.2, 0], 3)); f.computeVertexNormals(); k.add(f, ['#e2476b', '#ffc53d', PLUM][j], x, h + 7.6, z, j); }
    }
    const [solid, glow] = k.bake(), g = new THREE.Group(); g.position.set(base.x, G, base.z); g.add(new THREE.Mesh(solid, solidMat), new THREE.Mesh(glow, glowMat));
    if (o.screen) { // tourné vers les coureurs qui arrivent
      const p = new THREE.Group(), side = o.x > 0 ? 1 : -1; p.rotation.y = PI + frame(o.s).th + side * .55; const q = new THREE.Group(); q.position.set(0, h - 9, r + 3.4); p.add(q);
      const f = new Kit(); f.add(box, '#140f2e', 0, 0, -.4, 0, 0, 0, 12.6, 9.8, .8); for (let i = 0; i < 40; i++) { const t = i / 40 * 4, e = t % 1 * 2 - 1, [x, y] = t < 1 ? [e, 1] : t < 2 ? [1, -e] : t < 3 ? [-e, -1] : [-1, e]; f.light(ball, BULB, x * 5.9, y * 4.5, .2, 0, .36); }
      const [fs, fg] = f.bake(), face = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 8.1), new THREE.MeshBasicMaterial({ map: screen(o.screen, '') })); face.position.z = .1; q.add(new THREE.Mesh(fs, solidMat), new THREE.Mesh(fg, glowMat), face); g.add(p); if (o.screen === 'nom') screens.push(face);
    }
    scene.add(g);
  });
}
function garland(kit, a, b, sag) {
  const n = Math.round(a.distanceTo(b) / 2.6), at = t => a.clone().lerp(b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0)), ry = Math.atan2(-(b.z - a.z), b.x - a.x), colors = ['#ffc53d', PLUM, '#2fa7a0', '#e2476b', '#5b7fdc'];
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -2.3, 0, 1, 0, 0, -1, 0, .02, 1, 0, .02, 0, -2.3, .02], 3)); f.computeVertexNormals();
  for (let i = 0; i < n; i++) { const p = at((i + .5) / n), q = at((i + 1.5) / n), d = p.distanceTo(q), slope = Math.asin((q.y - p.y) / d); kit.add(f, colors[i % 5], p.x, p.y, p.z, ry); kit.add(box, '#6b4a5e', (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, ry, 0, slope, d, .1, .1); if (i % 2) kit.light(ball, BULB, p.x, p.y + .15, p.z, 0, .3); }
}
function ferris(scene, x, z, R, ry) {
  const g = new THREE.Group(), spin = new THREE.Group(), k = new Kit(), s = new Kit(), cabs = ['#e2476b', '#ffc53d', '#2fa7a0', '#8f3fc2', '#ef7a3a', '#5b7fdc'];
  for (const d of [-1, 1]) { s.add(new THREE.TorusGeometry(R, .7, 6, 48), '#ff2e63', 0, 0, d * 2); for (let i = 0; i < 48; i++) s.light(ball, BULB, cos(i * PI / 24) * R, sin(i * PI / 24) * R, d * 2.9, 0, .55 * R / 30); }
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; s.add(cyl(.3, .3, R, 6), '#ffffff', cos(a) * R / 2, sin(a) * R / 2, 0, 0, 0, a - PI / 2); s.add(blob, cabs[i % 6], cos(a) * R, sin(a) * R, 0, 0, 0, 0, R * .085); }
  s.add(cyl(2.2, 2.2, 7, 16), '#ffc400', 0, 0, 0, 0, PI / 2); for (const d of [-1, 1]) for (const e of [-1, 1]) k.add(cyl(.8, 1.1, R * 1.22, 8), CREAM, e * R * .26, -R * .56, d * 4, 0, 0, e * .45);
  for (const [kit, t] of [[s, spin], [k, g]]) kit.bake().forEach((b, i) => b && t.add(new THREE.Mesh(b, i ? glowMat : solidMat))); g.add(spin); g.position.set(x, G + R * 1.1, z); g.rotation.y = ry; scene.add(g); return spin;
}

const semer = (scene, geo, items, tints) => scatter(scene, geo, items.map(o => ({ y: G, ...o })), tints);
export function buildVille(scene) {
  const END = C.END, screens = [];
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3600, 1800).rotateX(-PI / 2), mat({ color: '#1273d6', fog: false })); sea.position.set(0, G - 1, END + 1080); scene.add(sea);

  /* ---------- Sol peint : pelouses, rues, places ---------- */
  const X0 = -270, X1 = 270, Z0 = -230, Z1 = END + 172, streets = []; for (let z = -150; z < Z1 - 25; z += 78) streets.push(z);
  const groundMap = canvas(1536, 4096, (g, w, h) => {
    g.setTransform(w / (X1 - X0), 0, 0, h / (Z1 - Z0), -X0 * w / (X1 - X0), -Z0 * h / (Z1 - Z0)); g.fillStyle = '#35c24d'; g.fillRect(X0, Z0, X1 - X0, Z1 - Z0);
    for (let i = 0; i < 700; i++) { g.fillStyle = pick(['#4fd45c', '#27ad43', '#6be06a']); g.beginPath(); g.ellipse(rnd(X0, X1), rnd(Z0, Z1), rnd(4, 16), rnd(4, 14), 0, 0, 7); g.fill(); }
    const path = off => { g.beginPath(); for (let z = Z0; z <= Z1; z += 6) g.lineTo(river(z) + off, z); }; g.lineCap = 'round';
    for (const [lw, col] of [[13, '#ffffff'], [8.6, '#6b74b8']]) { g.strokeStyle = col; g.lineWidth = lw; for (const z of streets) { g.beginPath(); g.moveTo(X0, z); g.lineTo(X1, z); g.stroke(); } for (const x of [-165, 0, 165]) { g.beginPath(); g.moveTo(x, Z0); g.lineTo(x, Z1); g.stroke(); } }
    g.strokeStyle = '#ffe14d'; g.lineWidth = .7; g.setLineDash([4, 4]); for (const z of streets) { g.beginPath(); g.moveTo(X0, z); g.lineTo(X1, z); g.stroke(); } g.setLineDash([]);
    g.strokeStyle = '#ffffff'; g.lineWidth = 44; path(0); g.stroke();
  });
  groundMap.flipY = false; const ground = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-PI / 2), mat({ map: groundMap })); ground.position.set((X0 + X1) / 2, G, (Z0 + Z1) / 2);
  { const u = ground.geometry.attributes.uv, p = ground.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + (X1 - X0) / 2) / (X1 - X0), (p.getZ(i) + (Z1 - Z0) / 2) / (Z1 - Z0)); } scene.add(ground);
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(3600, 2100).rotateX(-PI / 2), mat({ color: '#35c24d' })); plain.position.set(0, G - .4, Z1 - 1050); scene.add(plain);

  /* ---------- Rivière, ponts, bateaux ---------- */
  const ribbon = (w, y) => { const pos = [], uv = [], idx = []; let i = 0; for (let z = Z0; z <= Z1 + 8; z += 6, i++) { pos.push(river(z) - w, y, z, river(z) + w, y, z); uv.push(0, z / 40, 1, z / 40); if (i) idx.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const waterMap = canvas(256, 512, (g, w, h) => { g.fillStyle = '#0f9bf0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = pick(['#4cc0ff', '#a5e6ff', '#ffffff', '#0a7fd1']); g.globalAlpha = .7; g.beginPath(); g.ellipse(rnd(0, w), rnd(12, h - 12), rnd(8, 34), rnd(1.5, 4), 0, 0, 7); g.fill(); } }); waterMap.wrapS = waterMap.wrapT = THREE.RepeatWrapping;
  scene.add(new THREE.Mesh(ribbon(15.5, G + .5), mat({ color: STONE })), new THREE.Mesh(ribbon(13.5, G + .8), mat({ map: waterMap })));
  const bridge = (() => { const k = new Kit(), s = new THREE.Shape(); s.moveTo(-23, 0); s.quadraticCurveTo(0, 11.4, 23, 0); s.lineTo(23, -1); s.lineTo(13, -1); s.absellipse(6.8, -1, 5.6, 4.4, 0, PI, false); s.lineTo(-1.2, -1); s.absellipse(-6.8, -1, 5.6, 4.4, 0, PI, false); s.lineTo(-23, -1); k.add(new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: false, curveSegments: 10 }), '#dfe6fa', 0, 0, -5.5);
    for (const z of [-5.6, 5.6]) for (let i = 0; i < 14; i++) { const x = -21 + i * 42 / 13, y = 5.7 * (1 - (x / 23) ** 2); k.add(cyl(.3, .4, 2.2, 6), CREAM, x, y + 1, z); k.add(box, CREAM, x, y + 2.1, z, 0, 0, -x * .0215, 3.6, .4, .7); if (i % 4 === 1) k.light(ball, BULB, x, y + 3, z, 0, .6); } return k.bake(); })();
  semer(scene, bridge, streets.map(z => ({ x: river(z), z })));
  const boats = Array.from({ length: 10 }, (_, i) => { const k = new Kit(); k.add(blob, i % 2 ? '#ffffff' : RED, 0, .3, 0, 0, 0, 0, 1.3, .8, 3); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, -1.6, 0, 7, .2, 0, 1, 2.4, 0, 1, -1.6, 0, 1, 2.4, 0, 7, .2], 3)); s.computeVertexNormals(); k.add(s, '#fff'); const m = new THREE.Mesh(k.bake()[0], solidMat); m.userData.z = -120 + i * 135; scene.add(m); return m; });

  /* ---------- Les grandes tours, puis la ville autour ---------- */
  const kinds = ['etoiles', 'nom', '', 'chat', 'nom', ''], spots = []; for (let i = 0; i < Math.floor((C.LENGTH + 20) / 41); i++) { const left = i % 2 === 0, s = 26 + i * 41; spots.push({ s, x: left ? 58 + i % 3 * 3 : -38 - i % 3 * 4, r: left ? 9.5 : 7.5, h: [7, 14, 3, 19][i % 4], screen: kinds[i % 6] }); }
  towers(scene, spots, screens);
  const strings = new Kit(); for (let i = 0; i + 1 < spots.length; i += 2) { const a = spots[i].top.clone(), b = spots[i + 1].top.clone(); a.y = b.y = max(a.y, b.y, place(new THREE.Vector3(), spots[i].s, 0, 0).y + (C.forks.some(g => spots[i].s > g.a - 90 && spots[i].s < g.b + 60) ? 60 : 33)); for (const [p, o] of [[a, spots[i]], [b, spots[i + 1]]]) strings.add(cyl(.25, .35, p.y - o.top.y + 6, 6), '#ffc400', p.x, (p.y + o.top.y - 6) / 2, p.z); garland(strings, a, b, 6); }
  strings.bake().forEach((g, i) => scene.add(new THREE.Mesh(g, i ? glowMat : solidMat)));

  const types = houses(), lots = types.map(() => []), green = [], pink = [], lamps = [], free = (x, z, d) => abs(x - river(z)) > 21 + d && !spots.some(o => Math.hypot(o.top.x - x, o.top.z - z) < 13 + d) && ![-165, 0, 165].some(q => abs(x - q) < 6 + d * .5);
  for (let i = 0; i < streets.length; i++) for (const row of [20, 45, 60]) for (let x = -250 + row % 7; x < 255; x += 23) {
    const X = x + rnd(-3, 3), Z = streets[i] + (row === 60 ? 61 : row) + rnd(-2, 2), park = row === 45 && rnd() < .5 || rnd() < .14; if (row === 60) { if (rnd() < .45 && free(X, Z, 2)) (rnd() < .3 ? pink : green).push({ x: X, z: Z, s: rnd(1, 1.6), r: rnd(0, 6) }); continue; }
    if (!park && free(X, Z, 9)) { const t = rnd() < .08 ? 8 : Math.floor(rnd(0, 8)); lots[t].push({ x: X, z: Z, s: rnd(.95, 1.3), r: t > 3 && t < 7 ? pick([0, PI]) : rnd(0, 6) }); }
    for (let j = 0; j < (park ? 6 : 2); j++) { const a = rnd(0, 6.3), q = park ? rnd(1, 10) : rnd(11, 13), tx = X + sin(a) * q, tz = Z + cos(a) * q; if (free(tx, tz, 1) && abs(((tz + 150) % 78 + 78) % 78) > 8) (rnd() < .28 ? pink : green).push({ x: tx, z: tz, s: rnd(.8, 1.5), r: a }); }
  }
  for (let z = Z0 + 60; z < Z1 - 20; z += 17) for (const d of [-1, 1]) { const x = river(z) + d * 19; if (!streets.some(s => abs(s - z) < 8)) lamps.push({ x, z }); if (rnd() < .7 && free(river(z) + d * 25, z + 7, -1)) (rnd() < .5 ? pink : green).push({ x: river(z) + d * 25, z: z + 7, s: rnd(1, 1.5), r: z }); }
  for (const z of streets) for (let x = -240; x < 245; x += 24) if (abs(x - river(z)) > 26) lamps.push({ x, z: z + 7.5 });
  types.forEach((t, i) => semer(scene, t, lots[i], ['#ffffff', '#fff1a8', '#ffd1e6', '#c9f0ff']));
  const trees = [...semer(scene, [tree([LEAF, '#5fd04a', '#128a3a'])], green), ...semer(scene, [tree([PINK, '#ffa3d4', '#f0459c'])], pink)];
  const lamp = new Kit(); lamp.add(cyl(.18, .3, 5, 6), '#2b2f6b', 0, 2.5); lamp.light(ball, '#ffffff', 0, 5.5, 0, 0, .8); semer(scene, lamp.bake(), lamps);
  // Fontaines
  const f = new Kit(); f.add(cyl(7, 7.4, 1.2, 24), CREAM, 0, .6); f.add(cyl(6.2, 6.2, .3, 24), '#2fb8ff', 0, 1.2); f.add(cyl(.8, 1.2, 4, 10), CREAM, 0, 2.5); f.add(cyl(2.8, 1, .9, 16), CREAM, 0, 4.4); f.add(new THREE.ConeGeometry(1.2, 3.4, 8), '#e6f6ff', 0, 6);
  semer(scene, f.bake(), [[-60, 60], [56, 330], [-70, 250], [60, 560], [-46, 480], [60, 800], [-60, 960]].map(([x, z]) => ({ x, z: streets.reduce((a, b) => abs(b - z) < abs(a - z) ? b : a) + 45 })).filter(o => abs(o.x - river(o.z)) > 26));
  const wheels = [ferris(scene, -120, 210, 34, .35), ferris(scene, 125, 620, 34, -.3), ferris(scene, -90, END + 96, 58, .1)];

  /* ---------- Lointain : collines, îles, nuages ---------- */
  const far = new Kit(); for (let i = 0; i < 46; i++) { const d = i % 2 ? 1 : -1; far.add(blob, pick(['#27ad43', '#4fd45c', '#1b9a55']), d * rnd(330, 620), G - 8, -260 + i * 34, rnd(0, 6), 0, 0, rnd(70, 140), rnd(28, 72), rnd(60, 120)); }
  for (let i = 0; i < 16; i++) far.add(blob, '#27ad43', -430 + i * 58, G - 8, -330 - i % 3 * 50, 0, 0, 0, 70, rnd(24, 46), 50); scene.add(new THREE.Mesh(far.bake()[0], solidMat));
  /* ---------- Petites voitures ---------- */
  const car = new Kit(); car.add(box, '#ffffff', 0, 1, 0, 0, 0, 0, 5, 1.5, 2.5); car.add(blob, '#ffffff', -.2, 1.9, 0, 0, 0, 0, 1.9, 1.3, 1.2); for (const x of [-1.6, 1.6]) for (const z of [-1.2, 1.2]) car.add(cyl(.65, .65, .5, 8), '#3a2f45', x, .6, z, 0, PI / 2); for (const z of [-.8, .8]) car.light(ball, '#fff3c4', 2.6, 1.1, z, 0, .35);
  const cars = streets.flatMap((z, i) => Array.from({ length: 6 }, (_, j) => ({ z: z + (j % 2 ? 2 : -2), d: j % 2 ? 1 : -1, v: rnd(9, 16), x: -240 + j * 82 + i * 9 }))), carMesh = car.bake().map((g, i) => { const m = new THREE.InstancedMesh(g, i ? glowMat : solidMat, cars.length); m.frustumCulled = false; if (!i) cars.forEach((_, j) => m.setColorAt(j, new THREE.Color(pick(['#e2476b', '#ffc53d', '#2fa7a0', '#5b7fdc', '#ffffff', '#ef7a3a'])))); scene.add(m); return m; });

  return {
    setChannel(name) { for (const s of screens) { s.material.map.dispose(); s.material.map = screen('nom', name); } },
    setLight(on) { carMesh.forEach(m => { m.visible = !on; }); trees.forEach((t, i) => { t.count = on ? Math.ceil(t.instanceMatrix.count / 2) : t.instanceMatrix.count; }); },
    update(t, dt) {
      wheels.forEach((w, i) => { w.rotation.z = t * (.1 - i * .02); }); waterMap.offset.y = -t * .035;
      boats.forEach((b, i) => { const z = Z0 + 40 + (b.userData.z + t * (2.5 + i * .3) + 400) % (Z1 - Z0 - 60); b.position.set(river(z) + sin(i * 2.4) * 6, G + 1.1 + sin(t * 1.4 + i) * .12, z); b.rotation.set(0, Math.atan((river(z + 1) - river(z - 1)) / 2), sin(t + i) * .05); });
      if (carMesh[0].visible) { cars.forEach((o, i) => { o.x += o.d * o.v * dt; if (abs(o.x) > 262) o.x = -o.d * 262; const u = o.x - river(o.z), hump = abs(u) < 23 ? 5.7 * (1 - (u / 23) ** 2) : 0; O.position.set(o.x, G + .1 + hump, o.z); O.rotation.set(0, o.d > 0 ? 0 : PI, hump ? -o.d * u * .0215 : 0, 'YXZ'); O.scale.setScalar(1); O.updateMatrix(); carMesh.forEach(m => m.setMatrixAt(i, O.matrix)); }); carMesh.forEach(m => { m.instanceMatrix.needsUpdate = true; }); }
    },
  };
}
