import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCharacter } from './personnage.js';
import { createAnimator, RUN_SPEED } from './mouvements.js';
import { buildTrack, place, put, frame, LENGTH, PODIUM, INK, RED, SUN} from './parcours.js';
import { Race, rnd } from './simulation.js';

const $ = id => document.getElementById(id), MAX = 100;
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('kermesse.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kermesse.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const COLORS = [['Violet', '#8f3fc2', 'mauve purple'], ['Rose', '#ec4f94', 'pink'], ['Rouge', '#dc3030', 'red'], ['Orange', '#f27421', ''], ['Jaune', '#f7c325', 'yellow'], ['Vert', '#3aa655', 'verte green'],
  ['Turquoise', '#1fb0b0', 'cyan'], ['Bleu', '#2f6fdb', 'bleue blue'], ['Marron', '#8a5a36', 'brun brown'], ['Gris', '#8d97a5', 'grise gray grey'], ['Blanc', '#f4f4f6', 'blanche white'], ['Noir', '#2c2933', 'noire black']];
const colorOf = word => { const n = +word; if (n >= 1 && n <= COLORS.length) return COLORS[n - 1][1]; return COLORS.find(([name, , more]) => word === plain(name) || word && more.split(' ').includes(word))?.[1]; };
COLORS.forEach(([name, hex], i) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = i + 1; b.style.background = hex; li.append(b, name); $('palette').append(li); });

/* ---------- Scène ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.NeutralToneMapping; $('stage').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, .5, 700);
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#4fb3d9'); l.addColorStop(.55, '#a9dcea'); l.addColorStop(1, '#fdeed3'); g.fillStyle = l; g.fillRect(0, 0, 4, 256); scene.background = new THREE.CanvasTexture(c); scene.background.colorSpace = THREE.SRGBColorSpace; }
scene.fog = new THREE.Fog('#c9e6ea', 150, 480);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
const sun = new THREE.DirectionalLight('#fff1dc', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 160 }); scene.add(sun, sun.target);
const track = buildTrack(scene), v = new THREE.Vector3(), w = new THREE.Vector3();

/* ---------- Particules : poussière, boosts, confettis ---------- */
const PN = 900, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .8 }), PN), parts = Array.from({ length: PN }, () => ({ life: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(); let pi = 0;
puffs.frustumCulled = false; scene.add(puffs); for (let i = 0; i < PN; i++) puffs.setColorAt(i, C.set('#fff'));
function puff(p, color, speed, size, life, gravity = 0, flat = false) {
  const q = parts[pi]; Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: rnd(-speed, speed), vy: rnd(speed * .2, speed), vz: rnd(-speed, speed), size, life, max: life, g: gravity, flat });
  puffs.setColorAt(pi, C.set(color)); puffs.instanceColor.needsUpdate = true; pi = (pi + 1) % PN;
}
function updateParts(dt) {
  parts.forEach((p, i) => {
    if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; if (p.flat) { p.vx *= .985; p.vy = Math.max(p.vy, -7); p.vz *= .985; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    const k = p.life > 0 ? p.size * Math.min(1, p.life / p.max * 2) : 0; if (p.flat) Q.setFromEuler(new THREE.Euler(p.life * 5 + i, p.life * 3, i)); else Q.identity();
    puffs.setMatrixAt(i, M.compose(v.set(p.x || 0, p.y || 0, p.z || 0), Q, w.set(k, p.flat ? k * .15 : k, k)));
  }); puffs.instanceMatrix.needsUpdate = true;
}
const confetti = (s, x, y, n) => { for (let i = 0; i < n; i++) { place(v, s + rnd(-3, 3), x, y); puff(v, COLORS[i % 10][1], 17, .42, rnd(2, 4), 13, true); } };

/* ---------- Pseudos ---------- */
function nameTag(name) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '800 52px Rubik,"Segoe UI",sans-serif'; g.font = font;
  const width = Math.min(620, g.measureText(name).width) + 28; c.width = width; c.height = 76; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 13; g.strokeStyle = INK; g.strokeText(name, width / 2, 40, width - 28); g.fillStyle = '#fff'; g.fillText(name, width / 2, 40, width - 28);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false, toneMapped: false })); s.userData.ratio = width / 76; s.renderOrder = 5; return s;
}
const crown = new THREE.Group(); { const gold = new THREE.MeshStandardMaterial({ color: SUN, roughness: .3, emissive: '#a86400', emissiveIntensity: .4 }), ring = new THREE.Mesh(new THREE.CylinderGeometry(.95, .85, .6, 20, 1, true), gold); gold.side = THREE.DoubleSide; crown.add(ring); for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.ConeGeometry(.36, .95, 4), gold), a = i * Math.PI * .4; q.position.set(Math.cos(a) * .85, .6, Math.sin(a) * .85); crown.add(q); } crown.visible = false; scene.add(crown); }

/* ---------- Course ---------- */
const entrants = new Map(); let state = 'salle', countdown = 0, slow = 0, light = store.get('leger', false), follow = null, wins = store.get('victoires', {});
const race = new Race(track, {
  anim(r, move) { r.anim?.play(move, 'course'); },
  hit(r) { place(v, r.s, r.x, r.y + 2.5); for (let i = 0; i < 7; i++) puff(v, i % 2 ? '#fff' : SUN, 9, .55, .5, 8); },
  dust(r) { place(v, r.s, r.x, .3); for (let i = 0; i < 4; i++) puff(v, '#fff6e2', 4, .55, .45); },
  fall() {},
  arrive(r) { if (r.place <= 3) { for (const x of [-15, 15]) confetti(LENGTH, x, 6, r.place === 1 ? 90 : 35); } if (r.place === 1) { slow = 1.1; shot('avant', 6); banner(r.name + ' gagne !', 'Qui complète le podium ?', 4); } },
  event(key, title, text) { banner(title, text, 4.5); },
  end(order) { finish(order); },
});
function spawn(e) {
  const c = createCharacter(e.color), r = race.add({ login: e.login, name: e.name, color: e.color, bot: e.bot, char: c });
  r.anim = createAnimator(c); r.anim.play('tombe', 'attente'); c.setLight(light); r.tag = nameTag(e.name); c.group.scale.setScalar(.8); r.pending = e.pending || 0; scene.add(c.group, r.tag); e.runner = r; return r;
}
function unspawn(r) { scene.remove(r.char.group, r.tag); r.tag.material.map.dispose(); r.tag.material.dispose(); race.remove(r); }
// Sans choix, on donne une des couleurs les moins portées.
function rarest() { const n = COLORS.map(([, c]) => [[...entrants.values()].filter(e => e.color === c).length + Math.random() * .9, c]); return n.sort((x, y) => x[0] - y[0])[0][1]; }
function join(p, word = '') {
  let e = entrants.get(p.login); const color = colorOf(plain(word));
  if (e) { if (color) { e.color = color; if (e.runner) { e.runner.color = color; e.runner.char.setColor(color); } } return; }
  if (entrants.size >= MAX) return;
  e = { login: p.login, name: p.name.slice(0, 25), bot: p.bot, color: color || rarest() }; entrants.set(p.login, e);
  if (state === 'salle') spawn(e); showCount(); // pendant une course, l'inscription vaut pour la suivante
}
function leave(login) { const e = entrants.get(login); if (!e) return; if (state === 'salle' && e.runner) unspawn(e.runner); entrants.delete(login); showCount(); }
function showCount() {
  const n = entrants.size; $('count').textContent = n ? `${n} coureur${n > 1 ? 's' : ''} prêt${n > 1 ? 's' : ''}` + (n >= MAX ? ' (complet)' : '') : 'Personne pour le moment';
  $('go').disabled = state !== 'salle' ? !['course', 'fin'].includes(state) : !n; $('go').textContent = state === 'salle' ? 'Lancer la course' : state === 'fin' ? 'Course suivante' : 'Arrêter la course';
  $('clear').disabled = state !== 'salle'; $('surprise').disabled = state !== 'course';
}
function room() {
  while (race.runners.length) unspawn(race.runners[0]);
  race.reset(); state = 'salle'; follow = null; crown.visible = false; slow = 0;
  for (const e of entrants.values()) { e.runner = null; spawn(e); e.pending = 0; }
  $('room').hidden = false; $('rank').hidden = $('progress').hidden = $('results').hidden = $('banner').hidden = $('big').hidden = true; showCount(); cut = true;
}
function launch() { state = 'compte'; countdown = 3.6; $('room').hidden = true; showCount(); cut = true; }
function finish(order) {
  state = 'fin'; follow = null; const first = order[0];
  if (first && !first.bot && order.length > 1) { wins[first.login] = { name: first.name, n: (wins[first.login]?.n || 0) + 1 }; store.set('victoires', wins); }
  order.slice(0, 3).forEach((r, i) => { Object.assign(r, { s: PODIUM, x: [0, 6.4, -6.4][i], y: [6, 4, 2.6][i], vs: 0, vx: 0, moving: false, podium: true }); r.anim.play('danse'); });
  $('resultList').replaceChildren(...order.slice(0, 12).map(r => { const li = document.createElement('li'), t = r.finish ? r.finish.toFixed(1).replace('.', ',') + ' s' : 'en route', n = wins[r.login]?.n; li.append(...[r.place, r.name].map(x => { const s = document.createElement('span'); s.textContent = x; return s; })); const s = document.createElement('small'); s.textContent = r.place === 1 && n > 1 ? `${n} victoires` : t; li.append(s); return li; }));
  $('results').hidden = false; $('rank').hidden = $('progress').hidden = $('banner').hidden = true; showCount(); cut = true;
}

/* ---------- Boosts offerts ---------- */
function note(text) { const p = document.createElement('p'); p.textContent = text; $('gifts').append(p); while ($('gifts').children.length > 4) $('gifts').firstChild.remove(); setTimeout(() => p.remove(), 6000); }
function reward(login, seconds) { // renvoie vrai si le joueur en profite
  const e = entrants.get(login), r = e?.runner; if (!r || r.place) return 0;
  const given = race.gift(r, seconds);
  return given;
}
const secs = n => n.toFixed(1).replace('.0', '').replace('.', ',') + ' s';
function thanks(name, why, given) { note(given ? `${name} : ${why}, boost de ${secs(given)}${state === 'course' ? '' : ' au départ'} !` : `Merci ${name} : ${why} !`); }
const bitSeconds = b => b >= 5000 ? 5 : b >= 1000 ? 4 : b >= 500 ? 3 : b >= 100 ? 2 : 1;
function onBits(m) { if ($('paid').checked) thanks(m.name, m.bits + ' bits', reward(m.login, bitSeconds(m.bits))); }
function onSub(m) {
  if (!$('paid').checked) return;
  thanks(m.name, m.gifts ? `${m.gifts} sub${m.gifts > 1 ? 's' : ''} offert${m.gifts > 1 ? 's' : ''}` : 'sub', reward(m.login, m.gifts ? 5 : 4));
  if (m.gifts) { let n = 0; for (const e of entrants.values()) if (e.login !== m.login && reward(e.login, 1.5)) n++; if (n) note('Petit boost pour tout le monde !'); }
}
function onMessage(m) {
  const [cmd, word] = m.text.trim().split(/\s+/); // « !play », « .play », « !play 5 », « !play rouge »
  if (/^[!.]play$/i.test(cmd)) join(m, word); else if (/^[!.]quitter$/i.test(cmd)) leave(m.login);
  if (m.bits) onBits(m);
}
const chat = new TwitchChat({ onMessage, onSub, onStatus(kind, text) { $('status').dataset.kind = kind; $('status').textContent = text; } });

/* ---------- Affichage ---------- */
let bannerTime = 0; function banner(title, text, time) { const b = $('banner'); b.hidden = true; void b.offsetWidth; b.children[0].textContent = title; b.children[1].textContent = text; b.hidden = false; bannerTime = time; }
function showRank() {
  const order = race.order, list = $('rankList'), n = Math.min(10, order.length); while (list.children.length > n) list.lastChild.remove();
  while (list.children.length < n) { const li = document.createElement('li'), b = document.createElement('button'); b.title = 'Suivre ce coureur'; b.append(...['n', 'name'].map(c => { const s = document.createElement('span'); s.className = c; return s; })); b.insertBefore(document.createElement('i'), b.children[1]); b.onclick = () => { follow = follow === b.runner ? null : b.runner; cut = true; showRank(); }; li.append(b); list.append(li); }
  for (let i = 0; i < n; i++) { const b = list.children[i].firstChild, r = order[i]; b.runner = r; b.children[0].textContent = i + 1; b.children[1].style.background = r.color; b.children[2].textContent = r.name; b.setAttribute('aria-pressed', follow === r); }
  const c = $('progress'), g = c.getContext('2d'), W = c.clientWidth, H = 34, d = Math.min(2, devicePixelRatio); if (c.width !== W * d) { c.width = W * d; c.height = H * d; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  g.lineCap = 'round'; for (const [lw, col] of [[16, INK], [10, '#fffdf6']]) { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(14, 17); g.lineTo(W - 14, 17); g.stroke(); }
  for (const r of order.reverse()) { const x = 14 + Math.max(0, Math.min(1, r.s / LENGTH)) * (W - 28); g.beginPath(); g.arc(x, 17, r === order.at(-1) ? 12 : 8, 0, 7); g.fillStyle = r.color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
}

/* ---------- Caméra : un petit réalisateur automatique ---------- */
let angle = 'arriere', angleTime = 9, focus = 0, focusX = 0, cut = true; const eye = new THREE.Vector3(), look = new THREE.Vector3(), eyeTo = new THREE.Vector3(), lookTo = new THREE.Vector3();
const PLAN = ['arriere', 'avant', 'arriere', 'cote']; let planIndex = 0;
function shot(name, time) { angle = name; angleTime = time; cut = true; }
function moveCamera(dt) {
  if (state === 'salle' || state === 'compte') {
    const rows = Math.ceil(race.runners.length / 10), back = Math.min(16, rows * 1.6), sway = Math.sin(performance.now() / 4000) * 3;
    if (state === 'salle') { place(eyeTo, 24 + back * .6, -8 + sway * .5, 10 + back * .7); place(lookTo, -9 - back, -6.5, 2.5); } else { place(eyeTo, -34 - rows * 3.4, 0, 17); place(lookTo, 8, 0, 2); }
  } else if (state === 'fin') { const t = Math.sin(performance.now() / 5000) * 8; place(eyeTo, PODIUM + 24, t - 3, 11); place(lookTo, PODIUM, -4, 6.5); }
  else {
    const order = race.order, first = order.find(r => !r.place && r.mode !== 'void') || order.find(r => !r.place) || order[0], f = follow && !follow.place ? follow : first; if (!f) return;
    const k = cut ? 1 : 1 - Math.exp(-dt * 3.2), chase = order.filter(r => !r.place)[4], s = Math.min(f === first && chase ? f.s - Math.min(9, (f.s - chase.s) * .5) : f.s, LENGTH + 6); focus += (s - focus) * k; focusX += (f.x * .55 - focusX) * k;
    if ((angleTime -= dt) <= 0) { planIndex = (planIndex + 1) % PLAN.length; const a = PLAN[planIndex]; shot(a, a === 'arriere' ? rnd(9, 13) : 5); }
    const g = angle === 'avant' ? [focus + 27, focusX * .5 - 5, 10, focus - 5, focusX, 2.5] : angle === 'cote' ? [focus + 7, 40, 15, focus - 2, 0, 1] : [focus - 29, focusX * .8, 18, focus + 9, focusX * .7, 0];
    place(eyeTo, g[0], g[1], g[2]); place(lookTo, g[3], g[4], g[5]);
  }
  const k = cut ? 1 : 1 - Math.exp(-dt * (state === 'course' ? 7 : 2.5)); eye.lerp(eyeTo, k); look.lerp(lookTo, k); cut = false;
  camera.position.copy(eye); camera.lookAt(look);
}

/* ---------- Dessin des coureurs ---------- */
const ballMeshes = [], frustum = new THREE.Frustum(), sphere = new THREE.Sphere(), PM = new THREE.Matrix4();
const ballMap = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = [RED, '#fff', SUN, '#fff'][i % 4]; g.fillRect(i * 32, 0, 33, 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const ballGeo = new THREE.SphereGeometry(1, 32, 20).rotateZ(Math.PI / 2), ballMat = new THREE.MeshStandardMaterial({ map: ballMap, roughness: .35 }), ringGeo = new THREE.RingGeometry(.72, 1, 40).rotateX(-Math.PI / 2), ringMat = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: .85 });
// Les pseudos ne se recouvrent pas : les plus proches d'abord, les autres montent un peu ou s'effacent.
function declutter(lead) {
  const up = 1 / Math.tan(camera.fov * Math.PI / 360), used = [], tries = state === 'salle' ? 7 : 3;
  const tags = race.runners.filter(r => r.tag.visible).map(r => ({ r, d: r.tag.position.distanceTo(camera.position) - (r === lead || r === follow ? 999 : 0) })).sort((a, b) => a.d - b.d);
  for (const { r } of tags) {
    v.copy(r.tag.position).project(camera); w.copy(r.tag.position).applyMatrix4(camera.matrixWorldInverse);
    const hh = r.tag.scale.y * up / -w.z / 2, hw = r.tag.scale.x * up / -w.z / 2 / camera.aspect, x = v.x; let y = v.y, k = 0;
    while (k < tries && used.some(q => Math.abs(q.x - x) < (q.hw + hw) * .92 && Math.abs(q.y - y) < (q.hh + hh) * .8)) { k++; y += hh * 1.65; }
    if (k === tries) { r.tag.visible = false; continue; }
    used.push({ x, y, hw, hh }); r.tag.position.y += k * r.tag.scale.y * .825;
  }
}
function draw(dt) {
  camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const lead = race.order[0];
  for (const r of race.runners) {
    const g = r.char.group; place(g.position, r.s, r.x, r.y); const size = .8 * r.scale; g.scale.setScalar(size);
    const turn = r.mode === 'down' || !r.vs && !r.vx ? 0 : Math.atan2(r.vx, Math.max(4, Math.abs(r.vs))) * .8; r.turn = (r.turn || 0) + (turn - (r.turn || 0)) * Math.min(1, dt * 8);
    g.rotation.y = frame(r.s).th + r.turn; sphere.center.copy(g.position).y += 2.5; sphere.radius = 5 * r.scale;
    const seen = frustum.intersectsSphere(sphere) && g.position.distanceTo(camera.position) < 190; g.visible = seen;
    r.anim.update(r.mode === 'down' ? dt * 1.3 : dt, Math.max(.25, Math.hypot(r.vs, r.vx) / RUN_SPEED / .8 * .72 / r.scale));
    if (seen && r.boost > 0 && r.mode !== 'void') { place(v, r.s - 1.5, r.x + rnd(-.8, .8), r.y + rnd(.6, 3.4)); puff(v, Math.random() < .5 ? SUN : r.color, 2, .55, .55); }
    const d = g.position.distanceTo(camera.position), h = Math.min(2.6, Math.max(1, d * .034)) * (d > 75 ? .75 : 1); r.tag.visible = seen && d < 130; r.tag.scale.set(h * r.tag.userData.ratio, h, 1); r.tag.position.copy(g.position).y += (r.mode === 'down' ? 4 : 5.1) * r.scale + h * .5; r.tag.renderOrder = 1000 - d;
  }
  declutter(lead);
  crown.visible = !!lead && state !== 'salle' && state !== 'compte' && lead.char.group.visible && lead.mode !== 'void'; if (crown.visible) { crown.position.copy(lead.tag.position).y += lead.tag.scale.y * .5 + .5 + Math.sin(performance.now() / 250) * .15; crown.rotation.y += dt * 2; }
  // Ballons : ceux de la montée et ceux qui tombent du ciel
  const list = [...race.balls.map(b => ({ s: b.s, x: b.x, y: b.y + b.r, r: b.r, roll: -b.s / b.r })), ...race.meteors.map(m => ({ s: m.s, x: m.x, y: m.t > 0 ? m.r + m.t * 42 : m.r + Math.sin(Math.min(1, -m.t / .7) * Math.PI) * 3, r: m.r * Math.min(1, (1.2 + m.t) * 3), roll: m.t * 4, mark: m.t > 0 && m.t < 1.6 ? m.r + 1 : 0 }))];
  while (ballMeshes.length < list.length) { const b = new THREE.Mesh(ballGeo, ballMat), ring = new THREE.Mesh(ringGeo, ringMat); b.castShadow = true; scene.add(b, ring); ballMeshes.push([b, ring]); }
  ballMeshes.forEach(([b, ring], i) => { const o = list[i]; b.visible = !!o; ring.visible = !!o?.mark; if (!o) return; put(b, o.s, o.x, o.y); b.rotateX(o.roll); b.scale.setScalar(Math.max(.01, o.r)); if (o.mark) { put(ring, o.s, o.x, .15); ring.scale.setScalar(o.mark); } });
}

/* ---------- Boucle ---------- */
let rankTime = 0, party = 0;
function tick(dt) { // une avancée du jeu, sans dessin
  if (slow > 0) { slow -= dt; dt *= .3; }
  if (state === 'compte') {
    const before = Math.ceil(countdown - .6); countdown -= dt; const n = Math.ceil(countdown - .6); $('big').hidden = false; if (n !== before || !$('big').textContent) $('big').textContent = n > 0 ? n : 'GO !';
    if (countdown <= .6) { state = 'course'; race.start(); $('rank').hidden = $('progress').hidden = false; planIndex = 0; angle = 'arriere'; angleTime = 14; focus = 0; focusX = 0; showCount(); setTimeout(() => { $('big').hidden = true; $('big').textContent = ''; }, 700); }
  }
  for (let left = Math.min(dt, .1); left > 0; left -= 1 / 60) race.update(Math.min(left, 1 / 60));
  if (bannerTime > 0 && (bannerTime -= dt) <= 0) $('banner').hidden = true;
  if (state === 'course' && (rankTime -= dt) <= 0) { rankTime = .2; showRank(); }
  if (state === 'fin' && (party -= dt) <= 0) { party = .8; confetti(PODIUM, rnd(-14, 14), 14, 22); }
  return dt;
}
function setLight(on, save = true) { light = on; $('light').checked = on; if (save) store.set('leger', on); renderer.setPixelRatio(on ? 1 : Math.min(devicePixelRatio, 1.5)); sun.castShadow = !on; race.runners.forEach(r => r.char.setLight(on)); }
function render(dt) {
  const box = $('game'), W = box.clientWidth, H = box.clientHeight, size = renderer.getSize(new THREE.Vector2()); if (size.x !== W || size.y !== H) { renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  moveCamera(dt); draw(dt); updateParts(dt);
  sun.target.position.copy(look); sun.position.copy(look).add(v.set(26, 62, -22)); renderer.render(scene, camera);
}
const timer = new THREE.Timer(); let frames = 0, since = 0, poor = 0;
renderer.setAnimationLoop(() => {
  timer.update(); const real = timer.getDelta(); if (window.frozen) return; const dt = tick(Math.min(real, .1)); render(dt);
  frames++; since += real; if (since > 1) { const fps = Math.round(frames / since); $('fps').textContent = fps + ' images/s'; frames = since = 0; poor = fps < 32 && document.hasFocus() ? poor + 1 : 0; if (poor >= 5 && !light) { setLight(true); note('Mode léger activé pour garder un jeu fluide'); } }
});

/* ---------- Boutons ---------- */
$('go').onclick = () => state === 'salle' ? launch() : state === 'course' ? race.closing === null && !race.finished ? room() : race.close() : room();
$('clear').onclick = () => { entrants.clear(); room(); };
$('surprise').onclick = () => race.event();
let bot = 0; const NAMES = ['Biscotte', 'Zorblax', 'MamieGamer', 'PixelPanda', 'Croustibat', 'NoobMaster', 'LaPatate', 'Tartiflette', 'KevinDu38', 'Moustache', 'Ficelle', 'Raclette', 'TurboLoutre', 'Pépito', 'ChaussetteSale', 'DragonMou', 'Gribouille', 'Chips', 'SirPouet', 'Nougatine'];
$('bots').onclick = () => { for (let i = 0; i < 10; i++) { const n = bot++; join({ login: '~bot' + n, name: NAMES[n % NAMES.length] + (n >= NAMES.length ? Math.floor(n / NAMES.length) + 1 : ''), bot: true }); } };
const someone = () => { const l = [...entrants.values()].filter(e => e.runner && !e.runner.place); return l[Math.floor(Math.random() * l.length)] || { login: '?', name: 'Quelqu’un' }; };
$('fakeSub').onclick = () => onSub({ ...someone(), gifts: 0 }); $('fakeGift').onclick = () => onSub({ ...someone(), gifts: 5 }); $('fakeBits').onclick = () => onBits({ ...someone(), bits: 500 });
$('paid').checked = store.get('boostsPayants', true); $('paid').onchange = () => store.set('boostsPayants', $('paid').checked);
$('light').onchange = () => setLight($('light').checked);
const toggle = () => { const f = document.querySelector('footer'); f.hidden = !f.hidden; }; $('hide').onclick = toggle;
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && e.target.id !== 'channel') toggle(); });
$('connect').onsubmit = e => { e.preventDefault(); const name = $('channel').value.trim().toLowerCase().replace(/^.*twitch\.tv\//, '').replace(/^[@#]/, '').replace(/[/?].*$/, ''); if (!/^\w{2,25}$/.test(name)) { $('status').dataset.kind = 'bad'; $('status').textContent = 'Nom de chaîne invalide'; return; } $('channel').value = name; store.set('channel', name); chat.connect(name); };
$('channel').value = store.get('channel', ''); if ($('channel').value) $('connect').requestSubmit();
setLight(light, false); room();
window.course = { race, entrants, onMessage, onSub, chat, tick, render, shot, get state() { return state; }, COLORS };
