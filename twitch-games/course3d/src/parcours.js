// Le parcours : une piste décrite par (s = distance, x = côté, y = hauteur au-dessus du sol).
import * as THREE from 'three';

export const LENGTH = 620, HALF = 17, END = LENGTH + 96, BEGIN = -58, PODIUM = LENGTH + 62;
export const INK = '#17324d', RED = '#d8372b', SUN = '#ffc53d', SEA = '#17777a', CREAM = '#fff3d6';

const step = (s, a, b) => { const t = Math.max(0, Math.min(1, (s - a) / (b - a))); return t * t * (3 - 2 * t); };
const height = s => 14 - 5 * step(s, 8, 55) - 5 * step(s, 232, 250) + 13 * step(s, 318, 402) - 9 * step(s, 404, 428);
const bend = s => 26 * Math.sin(s / 92) * step(s, 0, 90) * (1 - step(s, LENGTH - 70, LENGTH));
export function frame(s) {
  const th = Math.atan((bend(s + .5) - bend(s - .5)));
  return { cx: bend(s), y: height(s), th };
}
export function place(out, s, x, y) {
  const f = frame(s); return out.set(f.cx + x * Math.cos(f.th), f.y + y, s - x * Math.sin(f.th));
}
export function put(object, s, x = 0, y = 0) { place(object.position, s, x, y); object.rotation.y = frame(s).th; return object; }

export const GAPS = [{ a: 125, b: 132 }, { a: 149, b: 157 }, { a: 304, b: 312 }, { a: 505, b: 540, bridges: [[-14, 2.7], [0, 5], [14, 2.7]] }];
export const gapAt = s => GAPS.find(g => s > g.a && s < g.b);
export function supported(s, x) {
  if (Math.abs(x) > HALF + .5) return false;
  const g = gapAt(s); return !g || !!g.bridges?.some(([c, w]) => Math.abs(x - c) < w);
}
export const PADS = [[52, -13], [52, 13], [112, 0], [170, -14], [170, 14], [288, 14], [326, -14], [326, 14], [415, 0], [492, -14], [492, 14], [522, -14], [522, 14], [560, 13], [575, -13]].map(([s, x]) => ({ s, x, w: 2.1, l: 4 }));
export const SPINNERS = [{ s: 74, x: -8.5, r: 7.8, w: 1.5 }, { s: 74, x: 8.5, r: 7.8, w: -1.5 }, { s: 98, x: 0, r: 16, w: 1.05 }, { s: 566, x: 0, r: 16, w: -1.3 }, { s: 594, x: -8.5, r: 7.8, w: 2 }, { s: 594, x: 8.5, r: 7.8, w: -2 }];
export const DOORS = [186, 206, 226], DOOR_COUNT = 6, DOOR_W = HALF * 2 / DOOR_COUNT;
export const doorX = i => -HALF + DOOR_W * (i + .5);
export const BELT = { a: 254, b: 298, lanes: 4 };
export const HILL = { a: 314, b: 408 };
export const HAMMERS = [434, 449, 464, 479].map((s, i) => ({ s, w: 1.45 + i * .12, phase: i * 1.7 }));
export const HAMMER = { pivot: 19, rope: 16, radius: 3 };
export function hammerAt(h, t) { const a = Math.sin(t * h.w + h.phase); return { angle: a, x: Math.sin(a) * HAMMER.rope, y: HAMMER.pivot - Math.cos(a) * HAMMER.rope }; }

/* ---------- Construction ---------- */
const mat = o => new THREE.MeshStandardMaterial({ roughness: .55, ...o });
const canvasTexture = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
const stripes = (a, b, n = 8) => canvasTexture(256, 32, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n + 1, h); } });
const chevrons = (bg, fg) => canvasTexture(128, 128, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.strokeStyle = fg; g.lineWidth = 26; g.beginPath(); g.moveTo(10, 100); g.lineTo(64, 46); g.lineTo(118, 100); g.stroke(); });

// Bande posée sur la piste, qui suit ses virages (tapis roulants, plaques de boost).
function strip(s0, s1, x0, x1, y) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 2)), pos = [], uv = [], idx = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * i / n;
    for (const [x, u] of [[x0, 1], [x1, 0]]) { place(v, s, x, y); pos.push(...v); uv.push(u, (s - s0) / (x1 - x0)); }
    if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buildTrack(scene) {
  const pos = [], col = [], c = new THREE.Color();
  const quad = (a, b, d, e, color) => { pos.push(...a, ...b, ...d, ...a, ...d, ...e); c.set(color); for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b); };
  const P = (s, x, y) => place(new THREE.Vector3(), s, x, y);
  // Un bloc plein : dessus rayé, côtés et dessous unis
  const slab = (s0, s1, x0, x1, top, bottom, paint, side) => {
    const n = Math.max(1, Math.round((s1 - s0) / 2));
    for (let i = 0; i < n; i++) {
      const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n;
      quad(P(a, x0, top), P(b, x0, top), P(b, x1, top), P(a, x1, top), paint((a + b) / 2));
      quad(P(a, x1, top), P(b, x1, top), P(b, x1, bottom), P(a, x1, bottom), side);
      quad(P(b, x0, top), P(a, x0, top), P(a, x0, bottom), P(b, x0, bottom), side);
      quad(P(a, x0, bottom), P(a, x1, bottom), P(b, x1, bottom), P(b, x0, bottom), side);
    }
    quad(P(s0, x1, top), P(s0, x1, bottom), P(s0, x0, bottom), P(s0, x0, top), side);
    quad(P(s1, x0, top), P(s1, x0, bottom), P(s1, x1, bottom), P(s1, x1, top), side);
  };
  const floor = s => {
    const alt = Math.floor(s / 6) % 2;
    if (s < 0) return alt ? '#8fd3cf' : '#a9dfdb';
    if (s > LENGTH) return alt ? '#ffd772' : '#ffe39b';
    return s > HILL.a && s < HILL.b ? (alt ? '#f7a8b8' : '#fbbcc8') : s > 160 && s < 250 ? (alt ? '#a9c9f2' : '#bdd6f7') : (alt ? '#ffe2b0' : CREAM);
  };
  const cuts = [BEGIN, ...GAPS.flatMap(g => [g.a, g.b]), END];
  for (let i = 0; i < cuts.length; i += 2) {
    slab(cuts[i], cuts[i + 1], -HALF, HALF, 0, -3, floor, '#e98b5b');
    for (const d of [-1, 1]) slab(cuts[i], cuts[i + 1], d > 0 ? HALF : -HALF - 1.2, d > 0 ? HALF + 1.2 : -HALF, .9, -3.2, s => Math.floor(s / 4) % 2 ? RED : '#ffffff', '#c23127');
  }
  for (const g of GAPS) for (const [x, w] of g.bridges || []) slab(g.a, g.b, x - w, x + w, 0, -1.4, floor, x ? SEA : '#e98b5b');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const track = new THREE.Mesh(g, mat({ vertexColors: true, roughness: .75 })); track.receiveShadow = true; scene.add(track);

  // Piliers
  const pillar = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.2, 3, 70, 12), mat({ color: '#f3c9a5' }), 32), m = new THREE.Matrix4(); let count = 0;
  for (let s = BEGIN + 12; s < END && count < 32; s += 26) if (!gapAt(s)) { const p = P(s, 0, -38); pillar.setMatrixAt(count++, m.makeTranslation(p.x, p.y, p.z)); }
  pillar.count = count; pillar.frustumCulled = false; scene.add(pillar);

  // Plaques de boost et tapis roulants
  const padMap = chevrons('#ff9d1c', '#fff7c9'), padMat = mat({ map: padMap, emissive: '#ff8a00', emissiveIntensity: .35 });
  for (const p of PADS) { const q = new THREE.Mesh(strip(p.s - p.l, p.s + p.l, p.x - p.w, p.x + p.w, .07), padMat); q.receiveShadow = true; scene.add(q); }
  const lanes = [], lw = HALF * 2 / BELT.lanes;
  for (let i = 0; i < BELT.lanes; i++) {
    const good = chevrons('#2fa67a', '#c8f5df'), bad = chevrons('#c94b6d', '#ffd7e1');
    bad.repeat.y = -1;
    const mesh = new THREE.Mesh(strip(BELT.a, BELT.b, -HALF + i * lw + .15, -HALF + (i + 1) * lw - .15, .05), mat({})); mesh.receiveShadow = true; scene.add(mesh);
    lanes.push({ speed: 0, good, bad, mesh });
  }

  // Marteaux tournants
  const barMap = stripes(INK, SUN, 10), barMat = mat({ map: barMap }), post = mat({ color: SEA });
  const spinners = SPINNERS.map(o => {
    const g = put(new THREE.Group(), o.s, o.x), arm = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 3, 20), post); base.position.y = 1.5; g.add(base);
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(.65, o.r * 2 - 1.3, 8, 16), barMat); bar.geometry.rotateX(Math.PI / 2); bar.position.y = 1.25; arm.add(bar); g.add(arm);
    // les rayures suivent la longueur de la barre
    const uv = bar.geometry.attributes.uv, ps = bar.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getZ(i) / o.r / 2 + .5, 0);
    base.castShadow = bar.castShadow = true; scene.add(g); return { ...o, arm, angle: 0 };
  });

  // Portes
  const doorColors = ['#ef6a2b', '#8f3fc2', '#3aa655', '#e0407b', '#2f6fdb', '#f2b51d'], frameMat = mat({ color: INK });
  const walls = DOORS.map(s => {
    const g = put(new THREE.Group(), s), box = (w, h, d, x, y, material) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); q.position.set(x, y, 0); q.castShadow = true; g.add(q); return q; };
    box(HALF * 2 + 2.4, 1.6, 1.6, 0, 8.2, frameMat);
    for (let i = 0; i <= DOOR_COUNT; i++) box(.9, 7.6, 1.4, -HALF + i * DOOR_W, 3.8, frameMat);
    const doors = doorColors.map((color, i) => {
      const hinge = new THREE.Group(); hinge.position.set(doorX(i), 0, 0); g.add(hinge);
      const q = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W - .9, 7.3, .5), mat({ color })); q.position.y = 3.65; q.castShadow = true; hinge.add(q);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 8), mat({ color: SUN })); knob.position.set(-1.5, 3.4, -.4); hinge.add(knob);
      return { hinge, real: false, open: 0, shake: 0, known: false };
    });
    scene.add(g); return { s, doors };
  });

  // Marteaux qui se balancent
  const hammers = HAMMERS.map(h => {
    const g = put(new THREE.Group(), h.s), swing = new THREE.Group(); swing.position.y = HAMMER.pivot;
    for (const d of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.7, .9, 24, 12), frameMat); q.position.set(d * (HALF + 2.6), 8, 0); q.castShadow = true; g.add(q); }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, HALF * 2 + 6, 12).rotateZ(Math.PI / 2), frameMat); beam.position.y = HAMMER.pivot + .4; g.add(beam);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, HAMMER.rope, 8), mat({ color: '#c98b52' })); rope.position.y = -HAMMER.rope / 2; swing.add(rope);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 6.4, 28).rotateZ(Math.PI / 2), [mat({ color: RED }), mat({ color: SUN }), mat({ color: SUN })]); head.position.y = -HAMMER.rope; head.castShadow = true; swing.add(head);
    g.add(swing); scene.add(g); return { ...h, swing };
  });

  // Arches de départ et d'arrivée, façon auvent de fête foraine
  const arch = (s, text) => {
    const g = put(new THREE.Group(), s), pole = stripes(RED, '#fff', 2); pole.repeat.set(6, 1);
    const pm = mat({ map: canvasTexture(8, 128, (k) => { for (let i = 0; i < 8; i++) { k.fillStyle = i % 2 ? RED : '#fff'; k.fillRect(0, i * 16, 8, 16); } }) });
    for (const d of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 17, 16), pm); q.position.set(d * (HALF + .6), 8.5, 0); q.castShadow = true; g.add(q); const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), mat({ color: SUN })); b.position.set(d * (HALF + .6), 17.8, 0); g.add(b); }
    const map = canvasTexture(1024, 160, (k, w, h) => {
      k.fillStyle = INK; k.fillRect(0, 0, w, 116); for (let i = 0; i < 16; i++) { k.fillStyle = i % 2 ? '#fff' : RED; k.beginPath(); k.arc(i * 64 + 32, 116, 32, 0, 7); k.fill(); k.fillRect(i * 64, 100, 64, 16); }
      k.fillStyle = SUN; k.font = '74px "Bowlby One","Arial Black",Impact,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, w / 2, 62);
    });
    for (const back of [0, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 2, 5.6), mat({ map, transparent: true, alphaTest: .5 })); q.position.set(0, 14.4, back ? .05 : -.05); if (!back) q.rotation.y = Math.PI; g.add(q); }
    scene.add(g);
  };
  arch(0, 'DÉPART'); arch(LENGTH, 'ARRIVÉE');
  const check = canvasTexture(64, 64, k => { k.fillStyle = '#fff'; k.fillRect(0, 0, 64, 64); k.fillStyle = INK; k.fillRect(0, 0, 32, 32); k.fillRect(32, 32, 32, 32); });
  check.repeat.set(9, 9); scene.add(new THREE.Mesh(strip(LENGTH - 2, LENGTH + 2, -HALF, HALF, .06), mat({ map: check })));

  // Podium
  const podium = put(new THREE.Group(), PODIUM);
  for (const [x, h, color, label] of [[0, 6, SUN, '1'], [6.4, 4, '#cfd8e3', '2'], [-6.4, 2.6, '#d99058', '3']]) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(6.2, h, 6), mat({ color })); q.position.set(x, h / 2, 0); q.castShadow = q.receiveShadow = true; podium.add(q);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(128, 128, k => { k.fillStyle = INK; k.font = '110px "Bowlby One","Arial Black",Impact,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(label, 64, 70); }) }));
    n.position.set(x, h / 2, 3.02); podium.add(n);
  }
  scene.add(podium);

  // Décor : nuages, montgolfières, grande roue
  const cloud = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#cfe4ee', emissiveIntensity: .35 }), 330), q = new THREE.Quaternion(); let k = 0;
  for (let i = 0; i < 66; i++) { const side = i % 2 ? 1 : -1, s = -80 + i * 13, x = side * (55 + (i * 37 % 90)), y = -28 - (i * 13 % 22); for (let j = 0; j < 5; j++) { const r = 7 + (i * 7 + j * 5) % 8; cloud.setMatrixAt(k++, m.compose(new THREE.Vector3(x + (j - 2) * 8, y + (j % 2) * 3, s + (j * 11 % 9)), q, new THREE.Vector3(r * 1.3, r * .7, r))); } }
  cloud.frustumCulled = false; scene.add(cloud);
  const balloons = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(), map = stripes([RED, SEA, '#8f3fc2'][i % 3], i % 2 ? '#fff' : SUN, 12), ball = new THREE.Mesh(new THREE.SphereGeometry(8, 28, 20), mat({ map })); ball.scale.y = 1.15;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 3), mat({ color: '#a86a3b' })); basket.position.y = -13; g.add(ball, basket);
    for (const a of [-1.2, 1.2]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 6), mat({ color: INK })); r.position.set(a, -9.5, 0); g.add(r); }
    g.position.set((i % 2 ? 1 : -1) * (62 + i * 6), 24 + i * 7 % 20, 20 + i * 78); g.userData.y = g.position.y; scene.add(g); balloons.push(g);
  }
  const wheel = new THREE.Group(), rim = new THREE.Mesh(new THREE.TorusGeometry(30, .9, 10, 60), mat({ color: RED })); wheel.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, spoke = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 30), mat({ color: '#fff' })); spoke.position.set(Math.cos(a) * 15, Math.sin(a) * 15, 0); spoke.rotation.z = a - Math.PI / 2; wheel.add(spoke);
    const cab = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), mat({ color: doorColors[i % 6] })); cab.position.set(Math.cos(a) * 30, Math.sin(a) * 30, 0); wheel.add(cab);
  }
  wheel.position.set(0, 22, END + 60); scene.add(wheel);

  return {
    spinners, walls, hammers, lanes,
    reset() { // tout ce qui change d'une course à l'autre
      const flip = Math.random() < .5; lanes.forEach((l, i) => { l.speed = (i % 2 === 0) === flip ? 6 : -5; l.mesh.material.map = l.speed > 0 ? l.good : l.bad; l.mesh.material.needsUpdate = true; });
      for (const w of walls) { const real = new Set(); while (real.size < 4) real.add(Math.floor(Math.random() * DOOR_COUNT)); w.doors.forEach((d, i) => { d.real = real.has(i); d.open = d.shake = 0; d.opening = d.known = false; }); }
      const dir = Math.random() < .5 ? -1 : 1; spinners.forEach(s => { s.angle = Math.random() * 6; s.dir = dir; });
    },
    update(t, dt) {
      padMap.offset.y -= dt * 2.4; for (const l of lanes) { l.good.offset.y -= dt * .8; l.bad.offset.y -= dt * .7; }
      for (const s of spinners) { s.angle += s.w * (s.dir || 1) * dt; s.arm.rotation.y = s.angle; }
      for (const h of hammers) h.swing.rotation.z = hammerAt(h, t).angle;
      for (const w of walls) for (const d of w.doors) {
        if (d.opening) d.open = Math.min(1, d.open + dt * 4); d.hinge.rotation.x = d.open * d.open * 1.53;
        d.shake = Math.max(0, d.shake - dt * 2.5); d.hinge.position.z = Math.sin(d.shake * 40) * .25 * d.shake;
      }
      balloons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * .5 + i) * 3; }); wheel.rotation.z = t * .12;
    },
  };
}
