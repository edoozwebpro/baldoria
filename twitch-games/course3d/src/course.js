import * as THREE from 'three';
import { createCharacter } from './personnage.js';
import { createAnimator, RUN_SPEED } from './mouvements.js';
import { C, CIRCUITS, choisir, tirer, place, frame, forkAt, cap, hauteur, gapAt } from './circuits.js';
import { buildTrack, put, INK, GOLD } from './parcours.js';
import { buildWorld } from './mondes.js';
import { mat, canvas, createInk, FONT } from './style.js';
import { Race, SPECIAL, TITRES, RECHARGE, RETARD, LIGNE_DROITE, rnd } from './simulation.js';
import { creerSoutien, boostBits, boostOffert, BOOST_SUB, JAUGE_SUB, BUTS, PRIX_CHAPEAU, PRIX_PELAGE } from './soutien.js';
import { vitrine, lignes } from './boutique.js';
import { mettreCape, creerPaillettes, FORMES, TEINTES, ORS } from './parures.js';
import { CHAPEAUX, PELAGES, TRACES, NOMS_VESTIAIRE, trouver, auHasard, mettreChapeau } from './vestiaire.js';
import { creerRecords, chrono, PASSAGES } from './records.js';
import { creerBilan, NOMS_PIEGES, CIBLES } from './bilan.js';
import { createSurprises, bombe } from './surprises.js';
import { creerRealisateur, RECULS } from './realisateur.js';
import { son, allumer, regler, mesurer, NOMS, musique, reglerMusique } from './sons.js';
import { creerTheatre } from './theatre.js';
import { creerLogo } from './logo.js';
import { creerMenu } from './menu.js';

const $ = id => document.getElementById(id), MAX = 100;
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('kermesse.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kermesse.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const COLORS = [['Violet', '#8d3dff', 'mauve purple'], ['Rose', '#ff4fa8', 'pink'], ['Rouge', '#f5222d', 'red'], ['Orange', '#ff7a00', ''], ['Jaune', '#ffd000', 'yellow'], ['Vert', '#12b550', 'verte green'],
  ['Turquoise', '#00c2c7', 'cyan'], ['Bleu', '#1f6bff', 'bleue blue'], ['Marron', '#9a5426', 'brun brown'], ['Gris', '#8a94ad', 'grise gray grey'], ['Blanc', '#dfe7ff', 'blanche white'], ['Noir', '#35304d', 'noire black']];
const colorOf = word => { const n = +word; if (n >= 1 && n <= COLORS.length) return COLORS[n - 1][1]; return COLORS.find(([name, , more]) => word === plain(name) || word && more.split(' ').includes(word))?.[1]; };
// Le texte d'une bande est noir ou blanc, selon ce qui se lit le mieux dessus.
const teinter = (el, hex) => { const [r, g, b] = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); el.style.setProperty('--c', hex); el.style.setProperty('--t', .2126 * r + .7152 * g + .0722 * b > .2 ? '#17131a' : '#fff'); return el; };
const creer = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
COLORS.forEach(([name, hex], i) => { const li = teinter(document.createElement('li'), hex); li.append(creer('b', i + 1), ' ' + name); $('palette').append(li); });
const bilan = creerBilan(store), soutien = creerSoutien(store), joueurs = creerJoueurs(store);

/* ---------- Scène ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false; $('stage').append(renderer.domElement);
const scene = new THREE.Scene(), labels = new THREE.Scene(), camera = new THREE.PerspectiveCamera(49, 1, 1, 3400), ink = createInk(renderer);
const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sun = new THREE.DirectionalLight('#fff', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .08;
Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 170 }); scene.add(hemi, sun, sun.target); scene.fog = new THREE.Fog('#fff', 100, 600);
const surprises = createSurprises(scene), traces = Object.fromEntries(Object.keys(FORMES).map(k => [k, creerPaillettes(scene, k)])), paillettes = traces.etoiles, v = new THREE.Vector3(), w = new THREE.Vector3();
let world, track, decor; // le circuit affiché
function loadCourse(id, graine) {
  if (world) { scene.remove(world); world.traverse(o => { if (!o.geometry?.userData.garder) o.geometry?.dispose(); for (const m of [o.material].flat()) if (!m?.map?.userData.garder) m?.map?.dispose(); // les matières restent : leurs calculs graphiques resservent au monde suivant
    if (o.isInstancedMesh) o.dispose(); }); }
  choisir(id, graine); profil = null; world = new THREE.Group(); scene.add(world); decor = buildWorld(world, id); const t = decor.theme; track = buildTrack(world, t); surprises.monde(world); surprises.prepare('banane'); surprises.prepare(id === 'volcan' ? 'flaque' : { defile: 'char', avalanche: 'neige', requin: 'requin', fantome: 'fantome', trounoir: 'trou', rocher: 'rocher', gommes: 'gomme', train: 'train', lait: 'lait', kaiju: 'pied' }[SPECIAL[id]]); surprises.prepare('patte'); decor.setLight(light); decor.setChannel(store.get('channel', ''));
  hemi.color.set(t.ambiance[0]); hemi.groundColor.set(t.ambiance[1]); hemi.intensity = t.ambiance[2]; sun.color.set(t.lumiere[0]); sun.intensity = t.lumiere[1]; scene.fog.color.set(t.brume[0]); scene.fog.near = t.brume[1]; scene.fog.far = t.brume[2]; ink.color.set(t.encre);
  document.documentElement.style.setProperty('--accent', C.def.couleur);
}

/* ---------- Particules : poussière, boosts, confettis ---------- */
const PN = 900, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(), PN), parts = Array.from({ length: PN }, () => ({ life: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), TINT = new THREE.Color(); let pi = 0;
puffs.frustumCulled = false; scene.add(puffs); for (let i = 0; i < PN; i++) puffs.setColorAt(i, TINT.set('#fff'));
function puff(p, color, speed, size, life, gravity = 0, flat = false, eclat = 1) {
  const q = parts[pi]; Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: rnd(-speed, speed), vy: rnd(speed * .2, speed), vz: rnd(-speed, speed), size, life, max: life, g: gravity, flat });
  puffs.setColorAt(pi, TINT.set(color).multiplyScalar(eclat)); puffs.instanceColor.needsUpdate = true; pi = (pi + 1) % PN;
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
function nameTag(name, or) { // « or » : le pseudo doré de ceux qui ont envoyé 500 bits
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = `800 54px ${FONT}`; g.font = font;
  const bord = or ? 58 : 0, width = Math.min(620, g.measureText(name).width) + 28 + bord * 2, large = width - 28 - bord * 2; c.width = width; c.height = 76; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 13; g.strokeStyle = '#17131a'; g.strokeText(name, width / 2, 43, large); g.fillStyle = '#fff';
  if (or) { const f = g.createLinearGradient(0, 12, 0, 66); f.addColorStop(0, '#fff7c2'); f.addColorStop(.45, '#ffd62e'); f.addColorStop(.55, '#ffb300'); f.addColorStop(1, '#ffe27a'); g.fillStyle = f; for (const x of [32, width - 32]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 8 : 25; g.lineTo(x + Math.sin(a) * r, 38 + Math.cos(a) * r); } g.closePath(); g.lineWidth = 11; g.stroke(); g.fill(); } }
  g.fillText(name, width / 2, 43, large);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false, toneMapped: false })); s.userData.ratio = width / 76; s.renderOrder = 5; return s;
}
// La petite patte à gauche d'un pseudo : son !grab est prêt.
const pretMat = (() => { const map = canvas(76, 76, g => { g.clearRect(0, 0, 76, 76); const p = [[38, 48, 17, 14], [17, 30, 8, 10], [31, 18, 8, 10], [46, 18, 8, 10], [60, 30, 8, 10]]; for (const [col, k] of [['#17131a', 6], ['#ffd21f', 0]]) { g.fillStyle = col; for (const [x, y, a, b] of p) { g.beginPath(); g.ellipse(x, y, a + k, b + k, 0, 0, 7); g.fill(); } } }); return new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false, toneMapped: false }); })();
const crown = new THREE.Group(); { const gold = mat({ color: GOLD }), ring = new THREE.Mesh(new THREE.CylinderGeometry(.95, .85, .6, 20, 1, true), gold); gold.side = THREE.DoubleSide; crown.add(ring); for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(new THREE.ConeGeometry(.36, .95, 4), gold), a = i * Math.PI * .4; q.position.set(Math.cos(a) * .85, .6, Math.sin(a) * .85); crown.add(q); } crown.visible = false; scene.add(crown); }

/* ---------- Course ---------- */
let light = store.get('leger', false);
const entrants = new Map(), waiting = new Map(), shades = new Map(); let state = 'salle', countdown = 0, slow = 0, follow = null;
const reactions = {
  anim(r, move) { r.anim?.play(move, 'course'); },
  hit(r) { if (r.mode === 'down') regie.choc(r, race.cause); bruit('choc', r); place(v, r.s, r.x, r.y + 2.5); for (let i = 0; i < 7; i++) puff(v, i % 2 ? '#fff' : GOLD, 9, .55, .5, 8); },
  dust(r) { place(v, r.s, r.x, .3); for (let i = 0; i < 4; i++) puff(v, '#ffffff', 4, .55, .45); },
  fall(r, genre) { regie.chute(r, genre); bruit('tombe', r); },
  son: (name, r) => { bruit(name, r); if (name === 'boum' && r.skin) exploser(r); if (name === 'pas') pas(r); },
  warn(key, text) { son('annonce'); banner(text, 'Un événement arrive', 2.3); },
  arrive(r) { solder(r); son(r.place === 1 ? 'gagne' : 'arrive'); if (r.place <= 3) { for (const x of [-15, 15]) confetti(C.LENGTH, x, 6, r.place === 1 ? 90 : 35); } if (r.place === 1) { slow = Math.max(slow, 1.1); const rec = battre(r); if (!rec) banner(r.name + ' gagne !', 'Qui complète le podium ?', 4); else if (rec.avant) { son('or'); banner(r.name + ' gagne et bat le record !', `${chrono(r.finish)}, contre ${chrono(rec.avant.t)} pour ${rec.avant.name}`, 6); } else banner(r.name + ' gagne !', `Premier record de la piste : ${chrono(r.finish)}`, 5); } else battre(r); },
  event(key, title, text) { son(key); if (['eruption', 'avalanche', 'kaiju', 'rocher', 'train'].includes(key)) shake = 1; if (key === 'eruption') lueur = 1; banner(title, text, 4.5); },
  vote: (etape, v) => afficherVote(etape, v), choix: () => avantages() === 'complet' ? soutien.choix : null,
  geant(r) { son('geant'); banner(r.name + ' devient géant !', 'Merci pour les 1000 bits', 4); regie.vedette(r, [{ name: r.name, color: r.color }, ' prend toute la place !']); },
  end(order) { finish(order); },
};
// Derrière le menu, des chats courent pour le décor : on ne garde que ce qui se voit, ni son, ni annonce, ni record.
const DECOR = ['anim', 'hit', 'dust', 'fall', 'son'], race = new Race(Object.fromEntries(Object.entries(reactions).map(([k, f]) => [k, (...a) => state === 'menu' && !DECOR.includes(k) ? null : f(...a)])));
// Plus c'est loin de l'action filmée, moins on l'entend.
// Une bombe de lave qui s'écrase : éclats, fumée, flammes, et l'écran tremble si c'est tout près.
const explosions = []; let lueur = 0;
function exploser(m) {
  place(v, m.s, m.x, .6); for (let i = 0; i < 16; i++) puff(v, i % 3 ? '#ff8a1f' : '#ffe08a', 15, rnd(.3, .7), rnd(.6, 1.1), 26, false, i % 3 ? 2.4 : 3); for (let i = 0; i < 10; i++) puff(v, i % 2 ? '#6a5654' : '#4a3a38', 6, rnd(.4, .85), rnd(.7, 1.2), -4); for (let i = 0; i < 6; i++) puff(v, '#3a2c2a', 13, rnd(.35, .6), 1.1, 30);
  shake = Math.max(shake, .75 * Math.max(0, 1 - Math.abs(m.s - focus) / 40)); explosions.push({ s: m.s, x: m.x, t: 0 });
}
// La patte de Chat-Zilla ou la boule du temple qui retombe : le sol tremble et la poussière vole.
function pas(p) { shake = Math.max(shake, .9 * Math.max(0, 1 - Math.abs(p.s - focus) / 60)); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; place(v, p.s + Math.cos(a) * 5, p.x + Math.sin(a) * 5, .5); puff(v, i % 2 ? '#e8dfcf' : '#b9ad98', 9, rnd(.5, .95), rnd(.5, .8), -3); } }
function bruit(name, r) { if (state !== 'menu') son(name, Math.max(0, 1 - Math.abs(r.s - focus) / 70) * (manual ? .6 : 1)); }
function spawn(e) {
  const c = createCharacter(e.color), r = race.add({ login: e.login, name: e.name, color: e.color, bot: e.bot, char: c });
  r.anim = createAnimator(c); r.anim.play('tombe', 'attente'); c.setLight(light); r.pret = new THREE.Sprite(pretMat); r.pret.visible = false; labels.add(r.pret); c.group.scale.setScalar(.8); scene.add(c.group); e.runner = r; habiller(r); return r;
}
const mannequins = new THREE.Group(); mannequins.visible = false; mannequins.matrixWorldAutoUpdate = false; scene.add(mannequins); // jamais dessinés : ils servent à préparer les pelages et les chapeaux pendant le chargement
function preparerVestiaire() { if (mannequins.children.length) return; for (const nom in PELAGES) { const c = createCharacter(COLORS[0][1]); c.setPelage(nom); mannequins.add(c.group); if (nom === 'or') mettreChapeau(c, 'cowboy'); } }
function unspawn(r) { scene.remove(r.char.group); labels.remove(r.pret); decrocher(r); r.cape?.ranger(); r.chapeau?.ranger(); r.char.dispose(); race.remove(r); }
function decrocher(r) { if (!r.tag) return; labels.remove(r.tag); r.tag.material.map.dispose(); r.tag.material.dispose(); }
// Ce qui se voit : le pseudo (doré ou non), la cape, les paillettes, le chapeau, le pelage.
function habiller(r) {
  const actif = avantages() !== 'rien', l = soutien.look(r.login), dore = actif && l.dore, cape = actif && l.cape; r.brille = actif && (r.brille || soutien.avoir(r.login).paillettes > 0 && !(enCourse(r) && r.s > C.LENGTH - LIGNE_DROITE));
  if (!r.tag || r.dore !== dore) { decrocher(r); r.dore = dore; labels.add(r.tag = nameTag(r.name, dore)); bandes.get(r)?.toggleAttribute('data-or', dore); }
  if (cape !== !!r.cape) { r.cape?.ranger(); r.cape = cape ? mettreCape(r.char, r.color) : null; }
  const chapeau = actif ? l.chapeau : ''; if (chapeau !== (r.chapeau?.nom || '')) { r.chapeau?.ranger(); r.chapeau = chapeau ? mettreChapeau(r.char, chapeau) : null; }
  r.char.setPelage(actif ? l.pelage : ''); r.trace = l.trace;
}
// Sans choix, on donne une des couleurs les moins portées.
function rarest() { const n = COLORS.map(([, c]) => [[...entrants.values()].filter(e => e.color === c).length + Math.random() * .9, c]); return n.sort((x, y) => x[0] - y[0])[0][1]; }
// Un « !play » vaut pour une seule course : dans la salle d'attente, celle qui va partir ; après le départ, la suivante.
function join(p, word = '') {
  const list = state === 'salle' && !enPause ? entrants : waiting, color = colorOf(plain(word)); let e = list.get(p.login); if (color) shades.set(p.login, color);
  if (e) { if (color) { e.color = color; if (e.runner) { e.runner.color = color; e.runner.char.setColor(color); if (e.runner.cape) { e.runner.cape.ranger(); e.runner.cape = null; habiller(e.runner); } } } return; }
  if (list.size >= MAX) return;
  e = { login: p.login, name: p.name.slice(0, 25), bot: p.bot, id: p.id, color: shades.get(p.login) || gp.players[p.login]?.color || rarest() }; shades.set(p.login, e.color); list.set(p.login, e);
  if (list === entrants) spawn(e); showCount();
}
function leave(login) { if (waiting.delete(login)) showCount(); if (state !== 'salle') return; const e = entrants.get(login); if (!e) return; if (e.runner) unspawn(e.runner); entrants.delete(login); showCount(); }
function showCount() {
  $('gifts').dataset.place = state; if (state === 'menu') return; const n = entrants.size; $('count').textContent = n ? `${n} coureur${n > 1 ? 's' : ''} prêt${n > 1 ? 's' : ''}` + (n >= MAX ? ' (complet)' : '') : 'Personne pour le moment';
  $('go').disabled = !n && state === 'salle'; $('go').textContent = { salle: 'Lancer la course', survol: 'Passer la présentation', compte: 'Départ…', course: 'Arrêter la course', fin: !points ? 'Course suivante' : last() ? 'Podium du Grand Prix' : 'Course suivante', sacre: 'Nouveau Grand Prix' }[state];
  const over = state === 'fin' || state === 'sacre', m = waiting.size; $('again').hidden = !over; $('againFor').textContent = !points || (state === 'fin' && !last()) ? 'pour la prochaine course' : 'pour le prochain Grand Prix'; $('againCount').textContent = m ? `${m} inscrit${m > 1 ? 's' : ''}` : 'Personne pour le moment';
  $('clear').disabled = state !== 'salle'; $('surprise').disabled = state !== 'course';
}
/* ---------- Grand Prix : plusieurs circuits, des points à chaque arrivée ---------- */
const FORMATS = { complet: CIRCUITS.length, moyen: 6, court: 3, libre: 0 }, ids = CIRCUITS.map(c => c.id), info = id => CIRCUITS.find(c => c.id === id), records = creerRecords(store, ids);
const pointsFor = place => [25, 22, 20, 18][place - 1] || Math.max(1, 21 - place); // 25, 22, 20, 18, 16, 15… puis 1 pour tous les autres
const valide = g => g && g.format in FORMATS && g.list?.length && g.players && !g.list.some(id => !ids.includes(id)) && g.list[g.index] ? g : null; let gp = valide(store.get('grandprix', null));
let points = false; const last = () => gp.index >= gp.list.length - 1, standing = () => Object.entries(gp.players).map(([login, p]) => ({ login, ...p })).sort((x, y) => y.pts - x.pts || y.best - x.best);
// Un tirage qui fait tourner les circuits : d'abord ceux qu'on n'a pas vus depuis longtemps, puis on mélange l'ordre.
const melange = l => l.map(id => [Math.random(), id]).sort((a, b) => a[0] - b[0]).map(q => q[1]), tirage = n => { const joues = store.get('joues', []); return melange(melange(ids).sort((a, b) => joues.indexOf(a) - joues.indexOf(b)).slice(0, n)); };
function newGrandPrix(format, first) {
  const list = format === 'complet' ? ids : FORMATS[format] ? tirage(FORMATS[format]) : [first || (gp && gp.list[gp.index]) || ids[0]];
  gp = { format, list, index: 0, players: {}, winners: [], graines: [] }; saveGrandPrix();
}
function saveGrandPrix() { points = gp.format !== 'libre'; store.set('grandprix', gp); }
function showProgram() {
  const free = !points, list = free ? ids : gp.list; $('programTitle').textContent = free ? 'Choisis le circuit' : `Grand Prix, ${gp.index + 1} sur ${gp.list.length}`; const debut = free || list.length < 8 ? 0 : Math.max(0, Math.min(gp.index - 1, list.length - 6)); // un long Grand Prix : on montre six circuits autour de la course du moment
  $('programList').replaceChildren(...list.map((id, i) => i).slice(debut, free || list.length < 8 ? undefined : debut + 6).map(i => {
    const id = list[i];
    const c = info(id), li = document.createElement('li'), b = document.createElement(free ? 'button' : 'div'), n = document.createElement('b'), t = document.createElement('span'), s = document.createElement('small'), now = id === gp.list[gp.index];
    b.className = 'stage'; teinter(b, c.couleur); b.toggleAttribute('data-now', now); n.textContent = i + 1; t.textContent = c.nom; const rec = records.meilleur(id); s.textContent = !free && gp.winners[i] ? 'Gagné par ' + gp.winners[i] : rec && (now || free) ? `Record : ${chrono(rec.t)}, ${rec.name}` : now ? c.texte : ''; b.append(n, t, s); if (free) b.onclick = () => { change(() => { newGrandPrix('libre', id); room(); }); }; li.append(b); return li;
  }));
  const top = points ? standing().slice(0, 5) : []; $('general').hidden = !top.length; $('generalList').replaceChildren(...top.map((p, i) => row(i + 1, p.name, p.pts + ' pts', p.color)));
}
const pointsDe = place => pointsFor(place) * (enOr ? 2 : 1); // course en or : points doublés
const row = (n, name, right, color) => { const li = teinter(document.createElement('li'), color); li.append(creer('b', n), creer('span', name), creer('small', right)); return li; };

/* ---------- Les records de tous les temps ---------- */
let nouveau = null, fini = false, alerte = false, murTime = 0; const dernierMur = {}; // « nouveau » : le record battu pendant cette course
function battre(r) { // seuls les vrais joueurs comptent, et il faut être au moins deux
  if (r.bot || race.runners.length < 2) return null; const rec = records.essayer(C.def.id, r); if (rec) nouveau = { t: r.finish, avant: rec.avant }; return rec;
}
// Le chrono en bas à droite, et l'écart entre le premier et le record à chaque passage.
function chronometrer() {
  for (const r of race.runners) { const p = r.passages; while (!r.place && p.length < PASSAGES - 1 && r.s >= (p.length + 1) / PASSAGES * C.LENGTH) p.push(Math.round(race.time * 100) / 100); }
  if (fini) return; const tete = race.order[0], t = tete?.place === 1 && tete.finish ? tete.finish : race.time; $('chronoTemps').textContent = chrono(t).slice(0, tete?.place ? undefined : -3); if (tete?.place) { fini = true; $('chronoEcart').hidden = true; return; }
  const rec = records.meilleur(C.def.id), n = tete?.passages.length; if (!rec?.p || n < 3) return; const e = tete.passages[n - 1] - rec.p[n - 1], box = $('chronoEcart'), texte = `${Math.abs(e).toFixed(1).replace('.', ',')} s ${e <= 0 ? 'd’avance' : 'de retard'}`;
  if (box.textContent !== texte) { box.textContent = texte; box.toggleAttribute('data-avance', e <= 0); box.hidden = false; }
  if (!alerte && n >= 19 && e < 0 && !tete.bot && bannerTime <= 0) { alerte = true; banner('Record en vue !', `${tete.name} a ${texte}`, 4); }
}
// Le tableau des onze pistes : « !records » l'affiche quelques secondes, ou le bouton du streamer.
function montrerMur(genre, titre, duree, duChat, rangs) {
  const t = performance.now() / 1000; if (!['salle', 'fin', 'sacre'].includes(state) || duChat && (t - (dernierMur[genre] ?? -99) < 45 || !$('mur').hidden)) return; dernierMur[genre] = t; murTime = duree; $('mur').dataset.genre = genre; $('murTitre').textContent = titre; $('murListe').replaceChildren(...rangs()); $('mur').hidden = false;
}
// « !boutique » : les prix, à côté de la salle d'attente. La grande page, elle, s'ouvre avec le bouton du streamer.
const montrerPrix = () => avantages() !== 'rien' && montrerMur('prix', 'La boutique', 18, true, () => [...vitrine(avantages(), COLORS, soutien).map(o => { const li = creer('li'); li.append(teinter(creer('b', o.prix), OR), creer('span', o.titre)); return li; }), creer('li', 'Écris par exemple : Cheer200 pirate', 'exemple')]);
const montrerRecords = (duree, duChat) => montrerMur('records', 'Les records', duree, duChat, () => [...CIRCUITS.map(c => { const rec = records.meilleur(c.id), li = creer('li'), n = teinter(creer('b', c.nom), c.couleur), q = creer('span', rec ? rec.name : 'à prendre'); if (rec) teinter(q, rec.color); else q.className = 'libre'; li.append(n, q, creer('small', rec ? chrono(rec.t) : '')); return li; })]);

let loaded = '', busy = false, forcee = 0, theatrePret = false, enPause = false;
// Changer de monde prend un instant : on affiche l'écran de chargement, on prépare tout, puis on montre.
async function change(action) {
  if (busy) return; if (window.frozen) { action(); $('loading').hidden = true; return; }
  const limite = p => Promise.race([p, new Promise(r => setTimeout(r, 8000))]); busy = true; $('loading').hidden = false; await rideau.fermer(); await new Promise(r => setTimeout(r, 60));
  try { action(); preparerVestiaire(); render(0); await limite(ink.compile(scene, camera)); if (state === 'menu' && !theatrePret) { theatrePret = true; theatre.preparer(); await limite(ink.compile(theatre.scene, theatre.camera)); } render(0); } finally { busy = false; $('loading').hidden = true; rideau.ouvrir(); }
}
function room() {
  enPause = false;
  if (state === 'fin' || state === 'sacre') { const bots = [...entrants.values()].filter(e => e.bot); entrants.clear(); for (const e of bots) entrants.set(e.login, e); } // course terminée : il faut se réinscrire (sauf les faux joueurs)
  for (const [login, e] of waiting) if (entrants.size < MAX || entrants.has(login)) entrants.set(login, e); waiting.clear();
  while (race.runners.length) unspawn(race.runners[0]);
  const id = gp.list[gp.index], graine = $('nouvelles').checked && !window.frozen ? ((gp.graines ||= [])[gp.index] ||= tirer(id)) : forcee; if (loaded !== id + graine) { loadCourse(id, graine); loaded = id + graine; saveGrandPrix(); }
  race.interactif = $('interactif').checked; race.reset(); $('aideGrab').hidden = !race.interactif; track.refresh(); state = 'salle'; follow = null; $('regie').hidden = true; crown.visible = false; slow = 0;
  for (const e of entrants.values()) { e.runner = null; spawn(e); }
  $('room').hidden = $('program').hidden = false; for (const k of ['rank', 'progress', 'results', 'banner', 'big', 'title', 'vote', 'ordres', 'chrono', 'mur']) $(k).hidden = true; soutiens.clear(); enOr = false; offertes = []; showJauge(); showProgram(); showCount(); cut = snap = true;
}
/* ---------- Le menu : une course de démonstration tourne derrière, avec des chats qui ne comptent pas ---------- */
let demoTemps = 0, demoPiste = ''; const TENUES = ['', 'pirate', '', 'viking', 'helice', '', 'chef', 'cowboy', '', 'fleurs', '', 'sorcier', 'casquette', ''];
function demo() {
  while (race.runners.length) unspawn(race.runners[0]); race.interactif = false; race.reset(); track.refresh(); follow = null; slow = demoTemps = 0; crown.visible = false;
  TENUES.forEach((chapeau, i) => { const r = spawn({ login: '~demo' + i, name: '', bot: true, color: COLORS[(i * 5) % 12][1] }); r.chapeau = chapeau ? mettreChapeau(r.char, chapeau) : null; if (i % 5 === 1) r.cape = mettreCape(r.char, r.color); r.y = 0; });
  race.start(); for (let i = 0; i < 480; i++) race.update(1 / 60); regie.demarrer(race, !!decor.theme.piste.habit); cut = true;
}
function entrerMenu(page) {
  if (!['menu', 'fin', 'sacre'].includes(state)) for (const [login, e] of entrants) if (!e.bot && !waiting.has(login)) { e.runner = null; waiting.set(login, e); } // ceux qui attendaient gardent leur place
  if (state === 'fin' && points) { if (last()) joueurs.grandPrix(standing()[0]); else gp.index++; saveGrandPrix(); }
  enPause = false; if (manual) setManual(false); entrants.clear(); soutiens.clear(); enOr = false; offertes = []; for (const b of bandes.values()) b.remove(); bandes.clear(); state = 'menu';
  const id = demoPiste = auHasard(Object.fromEntries(ids.map(id => [id, 1])), demoPiste); loadCourse(id, 0); loaded = ''; demo(); musique(true); menu.ouvrir(page);
}
const jouer = action => change(() => { menu.fermer(); musique(false); action(); room(); }), finie = g => g.winners.filter(Boolean).length >= g.list.length;
const enCours = () => { const g = points ? gp : valide(store.get('grandprixGarde', null)); return g && Object.keys(g.players).length && !finie(g) ? g : null; }; // le Grand Prix que l'on peut reprendre

let flight = 0; const FLIGHT = 7.5;
function launch() {
  state = 'survol'; flight = 0; const rec = records.meilleur(C.def.id); $('titleRecord').textContent = rec ? `Record à battre : ${chrono(rec.t)} par ${rec.name}` : 'Aucun record ici, la place est libre'; $('mur').hidden = true; $('room').hidden = $('program').hidden = $('jauge').hidden = true; enOr = prochaineEnOr(); offertes = avantages() === 'rien' ? [] : [...soutien.offres]; $('titleOr').hidden = !enOr; $('titleOffert').hidden = !offertes.length; $('titleOffert').textContent = 'Course offerte par ' + noms(offertes); if (enOr) son('or');
  $('titleName').textContent = C.def.nom; $('titleText').textContent = C.def.graine ? `Piste numéro ${C.def.graine}, personne ne l’a encore courue` : C.def.texte; $('titleRound').textContent = points ? `Course ${gp.index + 1} sur ${gp.list.length}` : 'Course libre'; $('title').hidden = false; showCount(); cut = true;
}
function countIn() { state = 'compte'; countdown = 3.6; $('title').hidden = true; if (offertes.length) banner('Course offerte par ' + noms(offertes), avantages() === 'complet' ? `${secs(boostGeneral())} de boost pour tout le monde au départ` : 'Merci !', 7); showCount(); cut = true; }
function next() {
  if (state === 'sacre') newGrandPrix(gp.format); else if (points && last()) return crownChampion(); else if (points) { gp.index++; saveGrandPrix(); } else gp.graines = [];
  room();
}
function podium(order) { race.runners.forEach(r => { if (r.podium) { r.podium = false; Object.assign(r, { s: r.spot.s, x: r.spot.x, y: 0 }); r.anim.play('attente'); } }); order.slice(0, 3).forEach((r, i) => { Object.assign(r, { s: C.PODIUM, x: [0, 6.4, -6.4][i], y: [6, 4, 2.6][i], vs: 0, vx: 0, moving: false, podium: true }); r.anim.play('danse'); }); }
function finish(order) {
  for (const r of race.runners) solder(r); soutien.courue(offertes.length, enOr); offertes = [];
  state = 'fin'; follow = null; $('gifts').textContent = ''; const first = order[0]; bilan.ajouter(race, C.def.nom); showBilan();
  if (order.length > 1) joueurs.partie('course', order.map(r => ({ login: r.login, name: r.name, color: r.color, id: entrants.get(r.login)?.id, place: r.place, points: pointsDe(r.place) })));
  if (points && first) { for (const r of order) { const p = gp.players[r.login] ||= { pts: 0, best: 0 }; r.won = pointsDe(r.place); p.name = r.name; p.color = r.color; p.pts += r.won; p.best = Math.max(p.best, r.won); } gp.winners[gp.index] = first.name; saveGrandPrix(); }
  son('podium'); podium(order); const time = r => r.finish ? chrono(r.finish) : 'en route';
  $('resultTitle').textContent = enOr ? 'Arrivée en or' : 'Arrivée'; $('resultTitle').toggleAttribute('data-or', enOr); $('resultList').replaceChildren(...order.slice(0, points ? 8 : 12).map(r => row(r.place, r.name, points ? '+' + r.won : time(r), r.color)));
  const top = points ? standing() : []; $('resultGeneral').hidden = !top.length; $('resultGeneralList').replaceChildren(...top.slice(0, 5).map((p, i) => row(i + 1, p.name, p.pts + ' pts', p.color)));
  $('resultRecord').hidden = !first?.finish; if (first?.finish) { const rec = records.meilleur(C.def.id); $('resultRecord').toggleAttribute('data-or', !!nouveau); $('resultRecord').textContent = nouveau ? `Nouveau record : ${chrono(nouveau.t)}` : rec ? `${chrono(first.finish)} (record : ${chrono(rec.t)})` : `En ${chrono(first.finish)}`; }
  $('results').hidden = false; $('chrono').hidden = $('rank').hidden = $('progress').hidden = $('banner').hidden = $('vote').hidden = $('ordres').hidden = $('regie').hidden = true; showJauge(); showCount(); cut = true;
}
// Sur le podium sans avoir couru la dernière course : on fait venir son personnage.
function guest(p) { const r = spawn({ login: p.login, name: p.name, color: p.color }); Object.assign(r, { place: MAX + 1, mode: 'done', spot: { s: C.PODIUM, x: 0 } }); return r; }
function crownChampion() { // dernier podium, avec le total des points
  const top = standing(); joueurs.grandPrix(top[0]); state = 'sacre'; son('podium'); podium(top.slice(0, 3).map(p => race.runners.find(r => r.login === p.login) || guest(p)));
  $('resultTitle').textContent = 'Classement final'; $('resultTitle').removeAttribute('data-or'); $('resultList').replaceChildren(...top.slice(0, 12).map((p, i) => row(i + 1, p.name, p.pts + ' pts', p.color))); $('resultGeneral').hidden = $('resultRecord').hidden = $('mur').hidden = true; banner(top[0].name + ' remporte le Grand Prix !', top[0].pts + ' points', 60); showCount(); cut = true;
}

/* ---------- Bits et subs : les avantages, la course offerte, la course en or ---------- */
function note(...parts) { // du texte, ou des coureurs (leur nom s'affiche sur leur couleur)
  const p = creer('p', '', 'bande'); p.append(...parts.map(q => q.name ? teinter(creer('i', q.name), q.color) : q)); $('gifts').append(p); while ($('gifts').children.length > 5) $('gifts').firstChild.remove(); setTimeout(() => p.remove(), 5000); }
const avantages = () => $('avantages').value; // complet, visuel (pour une course avec un lot à gagner) ou rien
const secs = n => n.toFixed(1).replace('.0', '').replace('.', ',') + ' s', OR = '#ffd21f';
let enOr = false, offertes = []; // figés au départ : ce qui arrive ensuite est pour la course suivante
const prochaineEnOr = () => avantages() === 'complet' && points && soutien.or > 0, boostGeneral = () => boostOffert(offertes.reduce((t, o) => t + o.n, 0));
const noms = l => { const n = [...new Set(l.map(o => o.name))]; return n.length > 3 ? n.slice(0, 2).join(', ') + ` et ${n.length - 2} autres` : n.join(', ').replace(/, ([^,]*)$/, ' et $1'); };
const coureur = login => entrants.get(login)?.runner, enCourse = r => r && state === 'course' && !r.place;
const personne = m => { const r = coureur(m.login); return { name: m.name, color: r?.color || shades.get(m.login) || OR }; };
const nommer = m => /^ananonymous/i.test(m.login) ? { ...m, name: 'Un anonyme' } : m;
// Au départ, chacun reçoit ce qui l'attendait ; à l'arrivée, on retire ce qui a servi.
function distribuer() {
  if (avantages() !== 'complet') return; const g = boostGeneral();
  for (const r of race.runners) { const a = soutien.avoir(r.login); if (a.boost) race.gift(r, a.boost); if (a.geant) r.geantDu = rnd(60, 260); if (g) race.boost(r, g); }
}
function solder(r) { if (r.solde) return; r.solde = true; soutien.solder(r.login, { boost: r.consomme, geant: r.geantPris, paillettes: +!!r.brille }); }
// Donne un avantage, tout de suite si la personne court encore, sinon à sa prochaine course. Renvoie vrai si ça part maintenant.
function donner(login, { boost = 0, geant = 0, paillettes: brille = 0 }) {
  const r = coureur(login), vite = enCourse(r) && r.s < C.LENGTH - LIGNE_DROITE; soutien.crediter(login, { boost, geant, ...brille && { paillettes: 1 } }); if (r && !r.place) habiller(r);
  if (!vite) return false; let part = !boost && !geant; if (boost) part = race.gift(r, boost) > 0; if (geant && !r.geantPris && !r.geantDu) { r.geantDu = 1; part = true; } return part;
}
const quand = (m, part) => part ? '' : coureur(m.login) && ['salle', 'survol', 'compte'].includes(state) ? ' au départ' : ' à sa prochaine course';
function remplir(m, n) {
  if (avantages() !== 'complet') return; const pleins = soutien.remplir(m.login, n); showJauge(); if (!pleins) return;
  son('or'); banner('Jauge pleine !', points ? state === 'salle' ? 'Cette course vaut double pour tout le monde' : 'La prochaine course vaut double pour tout le monde' : 'Points doublés à la première course du prochain Grand Prix', 6);
}
// Le vestiaire : 200 bits donnent un chapeau, 750 un pelage. On écrit lequel dans son message, sinon le hasard choisit.
function habits(m) {
  const l = soutien.look(m.login), gains = [], prendre = (k, liste, prix, palier) => {
    if (m.bits < prix) return; const voulu = trouver(liste, m.text || ''), nom = voulu || (l[k] && m.bits >= palier ? l[k] : auHasard(liste, l[k])); soutien.porter(m.login, k, nom); if (nom !== l[k]) gains.push(NOMS_VESTIAIRE[nom]);
  };
  prendre('chapeau', CHAPEAUX, PRIX_CHAPEAU, 300); prendre('pelage', PELAGES, PRIX_PELAGE, 1000); const trace = trouver(TRACES, m.text || ''); if (trace && m.bits >= 100) soutien.porter(m.login, 'trace', trace); return gains;
}
function pouf(r) { if (!r?.char.group.visible) return; for (let i = 0; i < 16; i++) { place(v, r.s + rnd(-1.6, 1.6), r.x + rnd(-1.6, 1.6), r.y + rnd(.5, 5)); puff(v, i % 3 ? '#ffffff' : r.color, 5, rnd(.35, .7), rnd(.4, .7), -3); } } // un petit nuage quand le look change
// !chapeau pirate, !pelage tigre, !trace coeurs : en changer autant qu'on veut, tant qu'on l'a gagné pendant ce live. « !chapeau non » l'enlève.
const RAYONS = { chapeau: [CHAPEAUX, `un chapeau, c’est à partir de ${PRIX_CHAPEAU} bits`], pelage: [PELAGES, `un pelage, c’est à partir de ${PRIX_PELAGE} bits`], trace: [TRACES, 'les paillettes, c’est à partir de 100 bits'] }; let dernierRappel = -99;
function changerHabit(m, k, texte) {
  if (avantages() === 'rien') return; const [liste, rappel] = RAYONS[k], r = coureur(m.login), l = soutien.look(m.login), nom = /^\s*(non|aucune?|rien|off|sans|enleve)/i.test(plain(texte)) && k !== 'trace' ? '' : trouver(liste, texte);
  if (k === 'trace' ? !(r?.brille || soutien.avoir(m.login).paillettes > 0 || l.dore) : !soutien.possede(m.login, k)) { const t = performance.now() / 1000; if (t - dernierRappel > 12) { dernierRappel = t; note(personne(m), ' : ' + rappel); } return; }
  if (nom === undefined || nom === l[k]) return; if (k === 'trace') soutien.porter(m.login, k, nom); else soutien.changer(m.login, k, nom); if (r) { habiller(r); if (k !== 'trace') pouf(r); }
}
const servir = (m, achat, bits, geant) => { const l = soutien.look(m.login), color = personne(m).color; menu.servir({ name: m.name, offre: !!m.gifts, tenue: { color, chapeau: l.chapeau, pelage: l.pelage, cape: l.cape, dore: l.dore, trace: bits ? l.trace : '', geant } }, achat, bits); }; // la boutique est ouverte : on y voit tout de suite son chat, habillé
function onBits(m) {
  if (avantages() === 'rien') return; m = nommer(m); soutien.marquer(m.login, m.essai); const b = m.bits, complet = avantages() === 'complet', qui = personne(m), dore = b >= 500; son('merci');
  if (b < 100) note('Merci ', qui, ` pour ${b > 1 ? `les ${b} bits` : 'le bit'} !`);
  else {
    if (dore) soutien.porter(m.login, 'dore'); const gains = habits(m); if (gains.length) pouf(coureur(m.login)); const boost = complet ? boostBits(b) : 0, geant = complet ? Math.floor(b / 1000) : 0, part = donner(m.login, { boost, geant, paillettes: 1 });
    if (complet && b >= 300 && b < 500) { note(qui, soutien.choix ? ' choisira l’événement d’après' : ' choisit le prochain événement'); soutien.choisir(m.login, m.name); }
    else note(qui, ` : ${b} bits, `, geant ? 'chat géant' + quand(m, part) : boost ? `${secs(boost)} de boost` + quand(m, part) : dore ? 'pseudo en or' : 'des paillettes', ' !');
    servir(m, `${b.toLocaleString('fr-FR')} bits` + (gains.length ? ' : ' + gains.join(' et ') : ''), b, geant); if (gains.length) note(qui, ' s’habille : ' + gains.join(' et ')); if (part && !geant || gains.length && !geant) aLImage(m, part && boost, gains.length);
  }
  remplir(m, b);
}
function onSub(m) {
  if (avantages() === 'rien') return; m = nommer(m); soutien.marquer(m.login, m.essai); const qui = personne(m), complet = avantages() === 'complet'; son('merci');
  if (m.gifts) {
    servir(m, `offre ${m.gifts} sub${m.gifts > 1 ? 's' : ''} : ${state === 'salle' ? 'cette course' : 'la prochaine course'} est à son nom`); soutien.offrir(m.login, m.name, m.gifts); const cette = state === 'salle';
    banner(`${m.name} offre ${m.gifts} sub${m.gifts > 1 ? 's' : ''} !`, `${cette ? 'Cette course' : 'La prochaine course'} est à son nom` + (complet ? ', avec un boost pour tout le monde' : ''), 5);
  } else { soutien.porter(m.login, 'cape'); servir(m, 'S’abonne et gagne une cape'); const part = donner(m.login, { boost: complet ? BOOST_SUB : 0 }); note(qui, ' s’abonne : une cape' + (complet ? ` et ${secs(BOOST_SUB)} de boost` + quand(m, part) : ''), ' !'); if (part) aLImage(m, complet); }
  remplir(m, JAUGE_SUB * (m.gifts || 1));
}
const aLImage = (m, boost, habit) => { const r = coureur(m.login); if (enCourse(r)) regie.vedette(r, [{ name: r.name, color: r.color }, boost ? ' met le turbo !' : habit ? ' change de look en pleine course !' : ' brille de mille feux !']); }; // merci : son chat passe à l'écran
// La jauge et ce que donne chaque palier, entre deux courses.
let offreVue = 0, offreTemps = 0;
function showJauge() {
  const mode = avantages(), pret = soutien.or > 0; $('jauge').hidden = mode === 'rien' || !['salle', 'fin', 'sacre'].includes(state); $('jauge').dataset.place = state === 'salle' ? 'salle' : 'fin';
  $('jaugeBarre').hidden = mode !== 'complet'; $('jaugeBarre').toggleAttribute('data-pleine', pret); $('jaugeBarre').style.setProperty('--p', (pret ? 100 : soutien.jauge / soutien.but * 100) + '%');
  $('jaugeNom').textContent = !pret ? 'Course en or' : prochaineEnOr() && state === 'salle' ? 'Course en or, points doublés' : points ? 'Prochaine course en or' : 'Course en or au Grand Prix'; $('jaugeCompte').textContent = pret ? '' : `${soutien.jauge} / ${soutien.but}`; tournerOffres(0);
}
function tournerOffres(dt) { // une seule ligne à la fois, pour rester lisible sur un téléphone
  const l = lignes(avantages()); if (!l.length || $('jauge').hidden) return; if ((offreTemps -= dt) > 0 && dt) return; if (dt) { offreTemps = 4; offreVue++; } const [prix, gain] = l[offreVue % l.length]; if ($('offre').dataset.vue === prix + gain) return; $('offre').dataset.vue = prix + gain;
  const p = creer('p', '', 'bande'); p.append(creer('b', prix), ' : ' + gain); $('offre').replaceChildren(p);
}
/* ---------- Le chat joue pendant la course ---------- */
const soutiens = new Map(); let dernierGrab = 0; // qui a encouragé, et quand
function parNom(word, sauf) { const q = plain(word || '').replace(/^@/, ''), l = race.runners.filter(r => r.login !== sauf && !r.place); return q.length > 1 && (l.find(r => r.login === q || plain(r.name) === q) || l.find(r => r.login.startsWith(q) || plain(r.name).startsWith(q))); }
function attraper(r) {
  const { etat, cible } = race.grab(r); if (!cible || performance.now() - dernierGrab < 600) return etat; dernierGrab = performance.now(); // sinon la liste défile trop vite pour être lue
  if (etat === 'ok') note(r, ' attrape ', cible); else note(cible, ' échappe à ', r); return etat;
}
const ORDRES = {
  grab: m => { const r = entrants.get(m.login)?.runner; if (r) attraper(r); },
  bouclier: m => { const r = entrants.get(m.login)?.runner; if (r) race.proteger(r); },
  allez(m, word) { // tout le monde peut encourager, même sans courir
    const r = parNom(word, m.login), t = race.time; if (!r || t - (soutiens.get(m.login) ?? -99) < RECHARGE || !race.soutenir(r)) return; soutiens.set(m.login, t);
    place(v, r.s, r.x, r.y + 4); for (let i = 0; i < 8; i++) puff(v, i % 2 ? '#ff5f8f' : '#ffd21f', 5, .4, .8, -4); if (r.soutien <= .5) note(m, ' encourage ', r);
  },
};
Object.assign(ORDRES, { attrape: ORDRES.grab, shield: ORDRES.bouclier, go: ORDRES.allez });
function onMessage(m) {
  if (enPause && state === 'course' && !m.bits && !/^[!.]play/i.test(m.text.trim())) return; const text = m.text.trim(), [cmd, word] = text.split(/\s+/), ordre = /^[!.]/.test(cmd) ? plain(cmd.slice(1)) : ''; // « !play », « .play », « !play 5 », « !play rouge »
  if (ordre === 'play') join(m, word); else if (ordre === 'quitter') leave(m.login); else if (Object.hasOwn(RAYONS, ordre)) changerHabit(m, ordre, text.slice(cmd.length)); else if (/^records?$/.test(ordre)) montrerRecords(12, true); else if (/^(boutique|shop|bits|avantages?|cosmetiques?|skins?)$/.test(ordre)) montrerPrix();
  else if (state === 'course') { const n = text.match(/^[!.]?([123])[!.]*$/); if (n) race.voter(m.login, n[1] - 1); else if (race.interactif && Object.hasOwn(ORDRES, ordre)) ORDRES[ordre](m, word); }
  if (m.bits) onBits(m);
}
// Le vote : trois propositions, les barres se remplissent en direct.
let voteTime = 0; const VOTE_COULEURS = ['#ff9cc8', '#86d9ff', '#b9ea62'];
function afficherVote(etape, vote) {
  const box = $('vote'), [h, list] = box.children; if (etape === 'annule') { box.hidden = true; return; }
  if (etape === 'ouvert') { son('vote'); voteTime = 0; box.removeAttribute('data-fini'); list.replaceChildren(...vote.choix.map((k, i) => { const li = creer('li'); li.style.setProperty('--c', VOTE_COULEURS[i]); li.append(creer('b', i + 1), creer('span', TITRES[k]), creer('small')); return li; })); box.hidden = false; }
  box.toggleAttribute('data-pour', !!vote.pour);
  if (etape === 'fini') { voteTime = 4; box.setAttribute('data-fini', ''); list.children[vote.gagnant].setAttribute('data-gagne', ''); h.textContent = !vote.pour ? 'Le chat a choisi' : vote.voix.size ? vote.pour.name + ' a choisi' : 'Le hasard a choisi'; if (vote.pour) soutien.choisi(vote.pour.login, vote.voix.size > 0); }
  suivreVote();
}
function suivreVote() {
  const vote = race.vote; if (!vote || vote.fini) return; const box = $('vote'), [h, list] = box.children, n = Math.max(1, vote.total[0] + vote.total[1] + vote.total[2]);
  if (vote.pour) { if (vote.voix.size) h.textContent = vote.pour.name + ' a choisi'; else h.replaceChildren(creer('span', vote.pour.name + ' choisit'), creer('br'), 'Écris 1, 2 ou 3 ', creer('b', Math.max(0, Math.ceil(vote.t)))); vote.total.forEach((k, i) => list.children[i].style.setProperty('--p', k ? '100%' : '0%')); return; } // 300 bits : une seule personne décide
  if (vote.t > 0) h.replaceChildren('Votez 1, 2 ou 3 ', creer('b', Math.ceil(vote.t))); else h.textContent = 'On compte les voix'; // les derniers votes arrivent avec le retard du live
  vote.total.forEach((k, i) => { const li = list.children[i]; li.style.setProperty('--p', k / n * 100 + '%'); li.lastChild.textContent = k || ''; });
}
// Les faux joueurs se servent aussi du chat, pour essayer sans être en live.
function fauxChat(dt) {
  if (race.interactif) for (const r of race.runners) if (r.bot && r.recharge <= 0 && Math.random() < dt * .16) { if (Math.random() < .2) race.proteger(r); else attraper(r); }
  const pour = race.vote?.pour; if (pour && !race.vote.fini && pour.login.startsWith('~') && Math.random() < dt * .4) race.voter(pour.login, Math.floor(Math.random() * 3));
  if (race.interactif && race.vote && !race.vote.fini && !pour) for (const e of entrants.values()) if (e.bot && Math.random() < dt * .09) race.voter(e.login, Math.random() < .5 ? 0 : Math.random() < .5 ? 1 : 2);
}
const chat = new TwitchChat({ onMessage, onSub, onStatus(kind, text) { for (const k of ['status', 'statutPied']) { $(k).dataset.kind = kind; $(k).textContent = text; } } });

/* ---------- Affichage ---------- */
let bannerTime = 0; function banner(title, text, time) { const b = $('banner'); b.hidden = true; void b.offsetWidth; b.children[1].hidden = !text; b.children[0].textContent = title.replace(/ ([!?])/g, '\u00a0$1'); b.children[1].textContent = text; b.hidden = false; bannerTime = time; }
const bandes = new Map(); // coureur -> sa bande ; elles glissent quand on se double
function showRank() {
  const order = race.order, list = $('rankList'), top = order.slice(0, 10);
  for (const [r, b] of bandes) if (!top.includes(r)) { if (!race.runners.includes(r)) { b.remove(); bandes.delete(r); } else { b.setAttribute('data-out', ''); b.style.setProperty('--i', 10); } }
  top.forEach((r, i) => {
    let b = bandes.get(r); if (!b) { b = teinter(creer('button'), r.color); b.title = 'Suivre ce coureur'; b.style.setProperty('--r', ((bandes.size * 7) % 5 - 2) * .22 + 'deg'); b.style.setProperty('--i', 10); b.toggleAttribute('data-or', r.dore); b.append(creer('b'), creer('span', r.name)); b.onclick = () => { follow = follow === r ? null : r; cut = true; showRank(); }; bandes.set(r, b); list.append(b); void b.offsetWidth; }
    b.removeAttribute('data-out'); b.style.setProperty('--i', i); if (b.firstChild.textContent !== String(i + 1)) b.firstChild.textContent = i + 1; b.setAttribute('aria-pressed', follow === r);
  });
  dessinerProfil(order); suivreVote();
}
// Le profil de l'étape, vu de côté : les montées, les trous, les deux chemins, et où en est chacun.
let profil = null; const TETE = new Path2D('M-9 1C-9.5-3-9-9-8-11.5C-6-10.5-4-8.5-3-7.6C-1-8 1-8 3-7.6C4-8.5 6-10.5 8-11.5C9-9 9.5-3 9 1C9 6 5 9 0 9S-9 6-9 1Z');
function dessinerProfil(order) {
  const c = $('progress'), g = c.getContext('2d'), W = c.clientWidth, H = c.clientHeight, d = Math.min(2, devicePixelRatio); if (!W) return; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); profil = null; }
  const X = s => 16 + Math.max(0, Math.min(1, s / C.LENGTH)) * (W - 40);
  if (!profil) {
    const N = Math.round(W / 3), h = [-1, 1].map(k => Array.from({ length: N + 1 }, (_, i) => hauteur(i / N * C.LENGTH, k * 8))), all = h.flat(), lo = Math.min(...all), hi = Math.max(...all), Y = y => H - 14 - (y - lo) / (hi - lo) * (H - 58), im = document.createElement('canvas'); im.width = c.width; im.height = c.height; const p = im.getContext('2d'); p.scale(d, d);
    const ligne = l => { const q = new Path2D(); l.forEach((y, i) => q.lineTo(X(i / N * C.LENGTH), Y(y))); return q; }, bas = h[0].map((y, i) => Math.min(y, h[1][i])), haut = h[0].map((y, i) => Math.max(y, h[1][i])), plein = ligne(bas); plein.lineTo(X(C.LENGTH), H - 5); plein.lineTo(X(0), H - 5); plein.closePath(); p.lineJoin = p.lineCap = 'round';
    p.lineWidth = 11; p.strokeStyle = '#17131a'; p.stroke(ligne(haut)); p.stroke(plein); p.lineWidth = 5; p.strokeStyle = '#fff'; p.stroke(ligne(haut)); p.stroke(plein); p.fillStyle = C.def.couleur; p.fill(plein);
    p.fillStyle = '#17131a'; for (const z of [...C.gaps, ...C.tiles]) { const a = X(z.a), b = Math.max(a + 2.5, X(z.b)), y = Y(hauteur((z.a + z.b) / 2, 0)); p.fillRect(a, y - 2.5, b - a, H - y - 2.5); } // les vides
    const x = X(C.LENGTH), y = Y(h[0][N]); p.fillStyle = '#17131a'; p.fillRect(x - 1.5, y - 34, 3, 36); for (let i = 0; i < 12; i++) { p.fillStyle = (i + Math.floor(i / 4)) % 2 ? '#17131a' : '#fff'; p.fillRect(x + 1 + i % 4 * 4.6, y - 34 + Math.floor(i / 4) * 4.6, 4.6, 4.6); }
    profil = { im, Y };
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(profil.im, 0, 0); g.font = `800 14px ${FONT}`;
  const f = race.running ? records.fantome(C.def.id, race.time) : null; if (f !== null) { const s = f * C.LENGTH, x = X(s), y = profil.Y(hauteur(s, .1)); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#17131a'; g.fillRect(x - 2.5, y - 35, 5, 36); g.fillStyle = '#ffd21f'; g.fillRect(x - 1, y - 34, 2, 34); const w = g.measureText('Record').width + 12, a = Math.min(x - 1, W - w - 2); g.fillStyle = '#17131a'; g.fillRect(a - 1.5, y - 38, w + 3, 20); g.fillStyle = '#ffd21f'; g.fillRect(a, y - 36.5, w, 17); g.fillStyle = '#17131a'; g.fillText('Record', a + 6, y - 23); }
  for (let i = order.length - 1; i >= 0; i--) { const r = order[i], k = i ? r === follow ? 1.15 : .74 : 1.3, s = Math.min(C.LENGTH, Math.max(0, r.s)); g.setTransform(d * k, 0, 0, d * k, X(s) * d, (profil.Y(hauteur(s, r.x || .1)) - 8 * k) * d); g.fillStyle = r.color; g.fill(TETE); g.lineWidth = 2.4 / Math.sqrt(k); g.strokeStyle = '#17131a'; g.stroke(TETE); }
}

/* ---------- Caméra : pendant la course, le réalisateur choisit les plans (realisateur.js) ---------- */
let focus = 0, cut = true, visee = 49; const eye = new THREE.Vector3(), look = new THREE.Vector3(), eyeTo = new THREE.Vector3(), lookTo = new THREE.Vector3();
const regie = creerRealisateur({ camera, commente: mots => { if (state === 'menu') return; if (!mots) $('regie').hidden = true; else if (!manual && $('commentaires').checked) commenter(mots); }, ralenti: t => { if (!manual) slow = Math.max(slow, t); } });
const reculer = () => { regie.recul = RECULS[store.get('recul', 'normale')] || RECULS.normale; }; reculer(); // « Caméra automatique » dans les options : proche, normale ou large
const shot = (name, time) => regie.forcer(name, time); // pour les essais : un plan imposé
let motTime = 0; function commenter(mots) { const p = creer('p', '', 'bande'); p.append(...mots.map(m => m.name ? teinter(creer('i', m.name), m.color) : m)); $('regie').replaceChildren(p); $('regie').hidden = false; motTime = 3.2; }
function moveCamera(dt) {
  if (state === 'survol') { const u = Math.min(1, flight / FLIGHT), s = C.LENGTH * u * u * (3 - 2 * u); place(eyeTo, s - 34, Math.sin(u * 9) * 20, 25, true); place(lookTo, s + 34, 0, 2, true); cut = true; }
  else if (state === 'salle' || state === 'compte') {
    const rows = Math.ceil(race.runners.length / 10), back = Math.min(16, rows * 1.6), sway = Math.sin(performance.now() / 4000) * 3;
    if (state === 'salle') { place(eyeTo, 31 + back * .6, sway * .5, 11 + back * .7); place(lookTo, -9 - back, 0, 3.5); } else { place(eyeTo, -34 - rows * 3.4, 0, 17); place(lookTo, 8, 0, 2); }
  } else if (state === 'fin' || state === 'sacre') { const t = Math.sin(performance.now() / 5000) * 8; place(eyeTo, C.PODIUM + 24, t - 3, 11); place(lookTo, C.PODIUM, -4, 6.5); }
  else {
    regie.filmer(dt, follow && !follow.place ? follow : null); if (regie.coupe) cut = true; eyeTo.copy(regie.oeil); lookTo.copy(regie.regard); focus = regie.s;
  }
  aimCamera(dt);
}
let shake = 0, coupee = true; const filmee = () => state === 'course' || state === 'menu';
function zoomer(a) { if (Math.abs(camera.fov - a) > .01) { camera.fov = a; camera.updateProjectionMatrix(); } }
function aimCamera(dt) {
  if (manual && !snap) { zoomer(49); return freeCamera(dt); }
  const k = cut ? 1 : 1 - Math.exp(-dt * (filmee() ? 7 : 2.5)); eye.lerp(eyeTo, k); look.lerp(lookTo, k); coupee ||= cut; cut = false;
  zoomer(filmee() && !manual ? regie.angle : 49);
  if (manual) return freeCamera(dt);
  camera.position.copy(eye); if (shake > 0) { shake = Math.max(0, shake - dt * .6); const t = performance.now() / 1000; camera.position.x += Math.sin(t * 47) * shake * .45; camera.position.y += Math.sin(t * 61) * shake * .35; } camera.lookAt(look); camera.updateMatrixWorld();
}

/* ---------- Caméra libre : ZQSD et clic droit ---------- */
// « code » désigne la place de la touche : ZQSD sur un clavier français, WASD sur un clavier américain.
let manual = false, snap = true, yaw = 0, pitch = 0; const keys = new Set(), free = new THREE.Vector3(), drive = new THREE.Vector3(), before = new THREE.Vector3(), aim = new THREE.Euler(0, 0, 0, 'YXZ');
const MOVES = { KeyW: [0, 0, -1], ArrowUp: [0, 0, -1], KeyS: [0, 0, 1], ArrowDown: [0, 0, 1], KeyA: [-1, 0, 0], ArrowLeft: [-1, 0, 0], KeyD: [1, 0, 0], ArrowRight: [1, 0, 0], KeyE: [0, 1, 0], KeyQ: [0, -1, 0] };
function freeCamera(dt) {
  if (snap) { free.copy(eye); v.copy(look).sub(eye); yaw = Math.atan2(-v.x, -v.z); pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)); snap = false; }
  if (follow && state === 'course') { place(v, follow.s, follow.x, 0); if (before.lengthSq()) { free.add(w.copy(v).sub(before)); } before.copy(v); } else before.set(0, 0, 0); // un coureur choisi emporte la caméra avec lui
  aim.set(pitch, yaw, 0); w.set(0, 0, 0); for (const k of keys) if (MOVES[k]) w.add(v.fromArray(MOVES[k])); if (w.lengthSq()) w.normalize().multiplyScalar(keys.has('ShiftLeft') || keys.has('ShiftRight') ? 110 : 38);
  const up = w.y; w.y = 0; w.applyEuler(aim).y += up; drive.lerp(w, 1 - Math.exp(-dt * 9)); free.addScaledVector(drive, dt);
  free.x = Math.max(-420, Math.min(420, free.x)); free.y = Math.max(-40, Math.min(260, free.y)); free.z = Math.max(-300, Math.min(C.END + 300, free.z));
  camera.position.copy(free); camera.rotation.copy(aim); look.copy(free).add(v.set(0, 0, -34).applyEuler(aim)); eye.copy(free);
}
function setManual(on) { manual = on; snap = true; cut = !on; keys.clear(); before.set(0, 0, 0); $('camera').textContent = on ? 'Caméra libre (C)' : 'Caméra auto (C)'; $('camera').setAttribute('aria-pressed', on); $('help').hidden = !on; }
{
  const el = $('game'), typing = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox'; let turning = null;
  el.addEventListener('contextmenu', e => { if (manual) e.preventDefault(); });
  el.addEventListener('pointerdown', e => { if (manual && e.button === 2) { turning = e.pointerId; el.setPointerCapture(turning); document.activeElement?.blur(); } });
  el.addEventListener('pointermove', e => { if (turning !== e.pointerId) return; yaw -= e.movementX * .0032; pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * .0032)); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => { if (t !== 'pointerup' || e.button === 2) turning = null; });
  el.addEventListener('wheel', e => { if (manual) free.addScaledVector(v.set(0, 0, -1).applyEuler(aim), -e.deltaY * .05); }, { passive: true });
  addEventListener('keydown', e => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyC' && !e.repeat) return setManual(!manual); if (!manual) return;
    if (e.code === 'KeyR') { follow = null; manual = false; cut = true; moveCamera(0); manual = snap = true; return; }
    if (MOVES[e.code] || e.code.startsWith('Shift')) { keys.add(e.code); if (MOVES[e.code]) e.preventDefault(); }
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); $('camera').onclick = () => { setManual(!manual); $('camera').blur(); };
}

/* ---------- Dessin des coureurs ---------- */
const ballMeshes = [], frustum = new THREE.Frustum(), sphere = new THREE.Sphere(), PM = new THREE.Matrix4();
const ballMap = canvas(256, 8, g => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#ff2430', '#ffffff', '#1f6bff', '#ffffff'][i % 4]; g.fillRect(i * 32, 0, 33, 8); } });
const lavaMat = bombe(); const ballGeo = new THREE.SphereGeometry(1, 28, 18).rotateZ(Math.PI / 2), ballMat = mat({ map: ballMap }), ringGeo = new THREE.RingGeometry(.72, 1, 40).rotateX(-Math.PI / 2), ringMat = new THREE.MeshBasicMaterial({ color: '#ff2430' });
const bulles = [], bulleGeo = new THREE.SphereGeometry(1, 28, 18), bulleMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n, e; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, e; void main(){ float f = 1. - max(dot(normalize(n), normalize(e)), 0.), r = smoothstep(.45, 1., f), h = smoothstep(.93, .97, dot(normalize(n), normalize(vec3(-.45, .6, .65)))); gl_FragColor = vec4(mix(vec3(.25, .75, 1.), vec3(1.), max(r * r, h)), .1 + .75 * r + .8 * h); }' });
// Les pseudos ne se recouvrent pas : les plus proches d'abord, les autres montent un peu ou s'effacent.
let caches = [], cacheTime = 0;
function zones() { const g = $('game').getBoundingClientRect(); caches = ['rank', 'vote', 'progress', 'ordres', 'chrono', 'banner', 'gifts', 'regie', 'room', 'program', 'results'].filter(k => !$(k).hidden).map(k => $(k).getBoundingClientRect()).filter(b => b.width).map(b => ({ x: ((b.left + b.right) / 2 - g.left) / g.width * 2 - 1, y: 1 - ((b.top + b.bottom) / 2 - g.top) / g.height * 2, hw: b.width / g.width, hh: b.height / g.height })); }
function declutter(lead) {
  const up = 1 / Math.tan(camera.fov * Math.PI / 360), used = [...caches], tries = state === 'salle' ? 7 : 3;
  for (const r of race.runners) r.pret.visible = false; const tags = race.runners.filter(r => r.tag.visible).map(r => ({ r, d: r.tag.position.distanceTo(camera.position) - (r === lead || r === follow ? 999 : 0) })).sort((a, b) => a.d - b.d);
  for (const { r } of tags) {
    v.copy(r.tag.position).project(camera); w.copy(r.tag.position).applyMatrix4(camera.matrixWorldInverse);
    const hh = r.tag.scale.y * up / -w.z / 2, hw = r.tag.scale.x * up / -w.z / 2 / camera.aspect, x = v.x; let y = v.y, k = 0;
    while (k < tries && used.some(q => Math.abs(q.x - x) < (q.hw + hw) * .92 && Math.abs(q.y - y) < (q.hh + hh) * .8)) { k++; y += hh * 1.65; }
    if (k === tries) { r.tag.visible = false; continue; }
    used.push({ x, y, hw, hh }); r.tag.position.y += k * r.tag.scale.y * .825;
    if (state === 'course' && race.interactif && r.recharge <= 0 && !r.place) { r.pret.visible = true; const h = r.tag.scale.y; r.pret.scale.setScalar(h * .82); r.pret.position.copy(r.tag.position).addScaledVector(w.setFromMatrixColumn(camera.matrixWorld, 0), -r.tag.scale.x / 2 - h * .22); r.pret.renderOrder = r.tag.renderOrder; }
  }
}
function draw(dt) {
  camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const lead = state === 'sacre' ? race.runners.find(r => r.podium && r.x === 0) : race.order[0];
  const turbos = race.runners.reduce((n, r) => n + (r.turbo ? 1 : 0), 0); // tout un peloton lancé : moins de traces chacun, sinon on ne voit plus les chats
  for (const r of race.runners) {
    const g = r.char.group; place(g.position, r.s, r.x, r.y); const size = .8 * r.scale, flat = Math.min(1, (r.flat || 0) * 3); g.scale.set(size * (1 + flat * .5), size * (1 - flat * .82), size * (1 + flat * .5));
    const turn = r.mode === 'down' || !r.vs && !r.vx ? 0 : Math.atan2(r.vx, Math.max(4, Math.abs(r.vs))) * .8; r.turn = (r.turn || 0) + (turn - (r.turn || 0)) * Math.min(1, dt * 8);
    g.rotation.y = frame(r.s).th + (r.vs ? cap(r.s, r.x) : 0) + r.turn; sphere.center.copy(g.position).y += 2.5; sphere.radius = 5 * r.scale;
    const seen = frustum.intersectsSphere(sphere) && g.position.distanceTo(camera.position) < 230; g.visible = seen;
    r.anim.update(r.mode === 'down' ? dt * 1.3 : dt, Math.max(.25, Math.hypot(r.vs, r.vx) / RUN_SPEED / .8 * .72 / r.scale));
    if (seen && r.turbo && Math.random() < dt * Math.min(48, 420 / turbos)) { place(v, r.s - 1.5, r.x + rnd(-.8, .8), r.y + rnd(.6, 3.4)); puff(v, Math.random() < .5 ? GOLD : r.color, 2, .55, .55); }
    if (seen && r.cape && ((r.capeDt = (r.capeDt || 0) + dt) > .045 || g.position.distanceToSquared(camera.position) < 1600)) { const dt = r.capeDt; r.capeDt = 0; r.cape.bouger(dt, r.mode === 'wait' || r.podium ? 0 : Math.hypot(r.vs, r.vx), ['void', 'air', 'fly'].includes(r.mode) && r.vy < -6 ? 1 : 0); } // de loin, la cape bouge moins souvent : ça ne se voit pas
    if (seen && (r.cape || r.chapeau)) { const pres = g.position.distanceToSquared(camera.position) < 2500 * r.scale; r.cape?.detail(pres); r.chapeau?.detail(pres); }
    if (seen && r.chapeau) r.chapeau.bouger(dt, r.mode === 'wait' || r.podium ? 0 : Math.hypot(r.vs, r.vx));
    if (seen && r.brille && !r.podium && Math.random() < dt * 34) { place(v, r.s - 1.2 * r.scale, r.x + rnd(-1.5, 1.5) * r.scale, r.y + rnd(.5, 4.6) * r.scale); const l = TEINTES[r.trace]; traces[r.trace].semer(v, l[Math.floor(Math.random() * l.length)], { taille: rnd(.24, .46) * (r.trace === 'etoiles' ? 1 : 1.15), vie: rnd(.7, 1.3) }); }
    const d = g.position.distanceTo(camera.position) * Math.tan(camera.fov * Math.PI / 360) / .4557, h = Math.min(2.6, Math.max(Math.min(1, d * .046), d * .034)) * (d > 75 ? .75 : 1); r.tag.visible = seen && d < 140; r.tag.scale.set(h * r.tag.userData.ratio, h, 1); r.tag.position.copy(g.position).y += (r.mode === 'down' ? 4 : 5.1 + (r.chapeau?.haut || 0) * .8) * r.scale + h * .5; r.tag.renderOrder = 1000 - d;
  }
  declutter(lead); if (enOr && state !== 'fin' && Math.random() < dt * 40) { place(v, focus + rnd(-14, 34), rnd(-17, 17), rnd(7, 16)); paillettes.semer(v, ORS[Math.floor(Math.random() * 3)], { v: .8, taille: rnd(.35, .75), vie: rnd(2, 3.2), monte: -1.2 }); } for (const k in traces) traces[k].suivre(dt, camera); // il pleut de l'or
  crown.visible = !!lead && state !== 'salle' && state !== 'compte' && lead.char.group.visible && lead.mode !== 'void'; if (crown.visible) { const k = Math.min(1, lead.tag.scale.y); crown.scale.setScalar(k); crown.position.copy(lead.tag.position).y += lead.tag.scale.y * .5 + .5 * k + Math.sin(performance.now() / 250) * .15; crown.rotation.y += dt * 2; }
  // Boucliers
  let nb = 0; for (const r of race.runners) if (r.bouclier > 0 && !r.place && r.char.group.visible) { let b = bulles[nb]; if (!b) scene.add(b = bulles[nb] = new THREE.Mesh(bulleGeo, bulleMat)); nb++; b.visible = true; b.position.copy(r.char.group.position).y += 2.1 * r.scale; const k = 3 * r.scale * Math.min(1, r.bouclier * 4); b.scale.setScalar(k * (1 + Math.sin(performance.now() / 160 + nb) * .025)); } for (let i = nb; i < bulles.length; i++) bulles[i].visible = false;
  // Flammes des bombes de lave
  if (track.feu) { let i = 0; const flamme = (s, x, y, t) => { const f = track.feu[i++]; if (f) { place(v, s, x, y); f.x = v.x; f.y = v.y; f.z = v.z; f.taille = t; } }; for (const m of race.meteors) if (m.skin && m.t > 0 && m.t < 1.4) flamme(m.s, m.x, m.r + m.t * 42 + 1, 6.5); for (const e of explosions) { e.t += dt; const k = Math.max(0, 1 - e.t / .9); flamme(e.s, e.x, 0, 9 * k * Math.min(1, e.t * 12)); flamme(e.s + 1.5, e.x - 1.8, 0, 5 * k); } while (explosions[0]?.t > 1) explosions.shift(); for (; i < track.feu.length; i++) track.feu[i].taille = 0; }
  // Ballons : ceux de la montée et ceux qui tombent du ciel
  const list = [...C.hills.flatMap(h => h.balls).map(b => ({ s: b.s, x: b.x, y: b.y + b.r, r: b.r, roll: -b.s / b.r, skin: decor.theme.boules })), ...race.meteors.map(m => ({ s: m.s, x: m.x, y: m.t > 0 ? m.r + m.t * 42 : m.r + Math.sin(Math.min(1, -m.t / .7) * Math.PI) * 3, r: m.r * Math.min(1, (1.2 + m.t) * 3), roll: m.t * 4, mark: m.t > 0 && m.t < 1.6 ? m.r + 1 : 0, skin: m.skin }))];
  for (const p of race.props) { const pres = Math.max(0, 1 - Math.abs(p.s - focus) / 60); if (!pres) continue; // ce qui roule, fume ou éclabousse
    if (p.kind === 'rocher' && !p.y) { shake = Math.max(shake, .3 * pres); place(v, p.s - 3, p.x + rnd(-3.5, 3.5), .4); puff(v, '#cdbf9c', 4, rnd(.5, 1), .7, -4); }
    else if (p.kind === 'train') { if (Math.abs(p.x) < 60) shake = Math.max(shake, .16 * pres); if (!p.n) for (let i = 0; i < 2; i++) { place(v, p.s + rnd(-.3, .3), p.x + Math.sign(p.v) * 3.1, 9); puff(v, i ? '#ffffff' : '#d9d4d2', 3, rnd(.7, 1.3), rnd(1, 1.6), -7); } }
    else if (p.kind === 'lait') { place(v, p.s - 2.4, rnd(-16, 16), 2.8); puff(v, '#fffaf0', 6, rnd(.2, .5), .6, 16); } }
  surprises.dessine(race.props, camera); for (const m of race.meteors) if (m.skin && m.t > 0 && m.t < 1.4) { place(v, m.s + rnd(-1, 1), m.x + rnd(-1, 1), m.r + m.t * 42 + 3); puff(v, '#ffb03a', 2, rnd(.12, .3), .7, 0, false, 2.6); }
  while (ballMeshes.length < list.length) { const b = new THREE.Mesh(ballGeo, ballMat), ring = new THREE.Mesh(ringGeo, ringMat); b.castShadow = true; scene.add(b, ring); ballMeshes.push([b, ring]); }
  ballMeshes.forEach(([b, ring], i) => { const o = list[i]; b.visible = !!o; ring.visible = !!o?.mark; if (!o) return; put(b, o.s, o.x, o.y); b.geometry = o.skin && track.boule ? track.boule.geo : ballGeo; b.material = o.skin ? track.boule?.mat || lavaMat : ballMat; b.rotateX(o.roll); b.scale.setScalar(Math.max(.01, o.r)); if (o.mark) { put(ring, o.s, o.x, .15); ring.scale.setScalar(o.mark); } });
}

/* ---------- Boucle ---------- */
let rankTime = 0, party = 0;
function tick(dt) { // une avancée du jeu, sans dessin
  if (enPause) return 0;
  if (state === 'menu') { if (menu.fond !== 'course') return dt; if (slow > 0) { slow -= dt; dt *= .3; } for (let left = Math.min(dt, .1); left > 0; left -= 1 / 60) race.update(Math.min(left, 1 / 60)); if (race.order[0]?.place && (demoTemps += dt) > 5) demo(); return dt; }
  if (slow > 0) { slow -= dt; dt *= .3; }
  if (state === 'survol' && (flight += dt) > FLIGHT) countIn();
  if (state === 'compte') {
    countdown -= dt; const n = Math.ceil(countdown - .6); $('big').hidden = false; const said = n > 0 ? String(n) : 'GO !'; if ($('big').textContent !== said) { $('big').textContent = said; son(n > 0 ? 'bip' : 'go'); }
    if (countdown <= .6) { state = 'course'; race.start(); distribuer(); nouveau = null; fini = alerte = false; for (const r of race.runners) r.passages = []; $('chrono').hidden = false; $('chronoEcart').hidden = true; { const rec = records.meilleur(C.def.id); $('chronoRecord').textContent = rec ? `Record : ${chrono(rec.t)}` : 'Pas encore de record'; } $('rankTitle').textContent = enOr ? 'Points doublés' : 'En tête'; $('rankTitle').toggleAttribute('data-or', enOr); store.set('joues', [...store.get('joues', []).filter(id => id !== C.def.id), C.def.id]); $('rank').hidden = $('progress').hidden = false; $('ordres').hidden = !race.interactif; for (const b of bandes.values()) b.remove(); bandes.clear(); regie.demarrer(race, !!decor.theme.piste.habit); cut = true; showCount(); setTimeout(() => { $('big').hidden = true; $('big').textContent = ''; }, 700); }
  }
  if (state === 'course') fauxChat(dt); tournerOffres(dt); if (voteTime > 0 && (voteTime -= dt) <= 0) $('vote').hidden = true; if ((cacheTime -= dt) <= 0) { cacheTime = .3; zones(); }
  for (let left = Math.min(dt, .1); left > 0; left -= 1 / 60) race.update(Math.min(left, 1 / 60));
  if (bannerTime > 0 && (bannerTime -= dt) <= 0) $('banner').hidden = true; if (motTime > 0 && (motTime -= dt) <= 0) $('regie').hidden = true;
  if (state === 'course') { chronometrer(); if ((rankTime -= dt) <= 0) { rankTime = .2; showRank(); } } if (murTime > 0 && (murTime -= dt) <= 0) $('mur').hidden = true;
  if ((state === 'fin' || state === 'sacre') && (party -= dt) <= 0) { party = .8; confetti(C.PODIUM, rnd(-14, 14), 14, 22); }
  return dt;
}
function setLight(on, save = true) { light = on; $('light').checked = on; if (save) store.set('leger', on); renderer.setPixelRatio(on ? 1 : Math.min(devicePixelRatio, 1.5)); sun.castShadow = !on; decor?.setLight(on); race.runners.forEach(r => r.char.setLight(on)); }
let lit = -1;
function render(dt) {
  const box = $('game'), W = box.clientWidth, H = box.clientHeight, size = renderer.getSize(new THREE.Vector2()); if (size.x !== W || size.y !== H) { renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  if (menu.ouvert && menu.fond !== 'pause') { if (menu.fond && !['course', 'aplat'].includes(menu.fond)) { renderer.info.reset(); theatre.avancer(dt, W, H, menu.souris); ink.render(theatre.scene, theatre.camera, false, 0, echelle); } if (menu.fond === 'course') camera.setViewOffset(W, H, -W * menu.decalage, 0, W, H); } else if (camera.view?.enabled) camera.clearViewOffset();
  if (state === 'menu' ? menu.fond === 'course' : !menu.plein) filmer(dt); if (menu.logo) logo.dessiner(dt, W, H, menu.souris); if (menu.ouvert) menu.avancer(dt, W, H);
}
function filmer(dt) {
  const now = performance.now() / 1000; renderer.info.reset(); moveCamera(dt); track.update(filmee() ? race.time : now, dt, camera.position, Math.min(decor.theme.brume[2], 900) * (light ? .5 : .8)); draw(dt); updateParts(dt); decor.update(now, dt, camera.position);
  if (!manual && (coupee || !filmee())) lit = camera.position.z > look.z ? 1 : -1; coupee = false; // (elle ne change de côté qu'au changement de plan)
  sun.target.position.copy(look); sun.position.copy(look).add(v.set(-48, 62, 26 * lit)); // la lumière vient du côté de la caméra : ce qu'on regarde n'est jamais dans l'ombre
  if (lueur > 0) lueur = Math.max(0, lueur - dt * .35); hemi.intensity = decor.theme.ambiance[2] * (1 + lueur * (.35 + .25 * Math.sin(now * 17)));
  ink.render(scene, camera, !light && !decor.theme.reel, light ? 0 : decor.theme.halo || 0, echelle);
  if (state === 'menu') return; renderer.autoClear = false; renderer.render(labels, camera); renderer.autoClear = true;
}
// Qualité automatique : si l'ordinateur peine, le jeu calcule une image plus petite puis l'agrandit (agrandir.js) ; il remonte dès que ça va mieux.
const CRANS = [1, .87, .77, .67, .59]; let cran = 0, echelle = 1, plafond = 0, calme = 0, essai = 0, peine = 0;
const regle = n => { cran = Math.max(0, Math.min(CRANS.length - 1, n)); echelle = CRANS[cran]; calme = peine = 0; };
function piloter(fps) { // appelé chaque seconde
  if (!$('auto').checked) return; if (essai > 0) essai--; if (plafond > 0 && --plafondTemps <= 0) plafond = 0;
  if (fps < 53) { calme = 0; if (++peine >= 2) { if (cran < CRANS.length - 1) { if (essai > 0) { plafond = cran + 1; plafondTemps = 120; } regle(cran + (fps < 40 ? 2 : 1)); } else if (peine >= 5 && fps < 36 && !light) { setLight(true); note('Mode léger activé pour garder un jeu fluide'); } } }
  else { peine = 0; if (++calme >= 8 && cran > plafond) { regle(cran - 1); essai = 6; } }
}
let plafondTemps = 0; const timer = new THREE.Timer(); let frames = 0, since = 0;
renderer.setAnimationLoop(() => {
  timer.update(); const real = timer.getDelta(); if (window.frozen) return; menu.manette(performance.now() / 1000); if (busy) return; const dt = tick(Math.min(real, .1)); render(dt);
  frames++; since += real; if (since > 1) { if (real > .9) { frames = since = 0; return; } const fps = Math.round(frames / since); $('fps').textContent = fps + ' images/s' + (cran ? `, image à ${Math.round(echelle * 100)} %` : ''); frames = since = 0; piloter(fps); }
});

/* ---------- Statistiques ---------- */
function showBilan() {
  const { donnees: b, derniere: d } = bilan, f = (x, n = 0) => x.toFixed(n).replace('.', ',');
  $('bilanTexte').textContent = (d ? `Dernière course, ${d.piste} : ${d.coureurs} coureurs, ${f(d.duree)} s, ${f(d.chutes, 1)} chutes par chat, ${d.actions.attrapes} !grab réussis sur ${d.actions.grab}, ${d.actions.votes} votes. ` : '') + (b.courses ? `Depuis le début : ${b.courses} courses, ${f(b.coureurs / b.courses)} coureurs et ${f(b.chutes / b.courses, 1)} chutes par chat en moyenne.` : 'Les chiffres arrivent après une course d’au moins 5 coureurs.');
  const ligne = (tag, l) => { const tr = creer('tr'); tr.append(...l.map(x => creer(tag, x))); return tr; }, l = Object.entries(b.pieges).filter(([k, p]) => CIBLES[k] && p.n).sort((x, y) => y[1].f / y[1].n - x[1].f / x[1].n);
  $('bilanTable').replaceChildren(...(l.length ? [ligne('th', ['Piège', 'Passages', 'Chutes', 'Visé', 'Réglage']), ...l.map(([k, p]) => { const q = b.reglage[k] || 0; return ligne('td', [NOMS_PIEGES[k] || k, p.n, Math.round((p.taux ?? p.f / p.n) * 100) + ' %', Math.round(CIBLES[k] * 100) + ' %', Math.abs(q) < .01 ? 'normal' : q > 0 ? 'plus facile' : 'plus dur']); })] : []));
}
$('recordsMontrer').onclick = () => { if ($('mur').hidden) montrerRecords(1e9); else $('mur').hidden = true; $('recordsMontrer').blur(); };
$('recordsGarder').onclick = () => { const a = creer('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ kermesse: 'copie', records: records.exporter(), registre: joueurs.exporter() }, null, 1)], { type: 'application/json' })); a.download = `chat-perche-${new Date().toLocaleDateString('sv')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $('recordsEtat').textContent = 'Copie faite. Range ce fichier dans un endroit sûr.'; };
if (window.appli) { $('recordsDossier').hidden = false; $('recordsDossier').onclick = () => { window.appli.sauver(); window.appli.dossier(); }; $('sauvegardeTexte').textContent = 'Tout est enregistré tout seul dans ton dossier Documents : participants, saisons, records et réglages. Il y a aussi une copie par jour.'; } // dans l'application Windows seulement
$('recordsReprendre').onclick = () => $('recordsFichier').click(); $('recordsFichier').onchange = async () => { const f = $('recordsFichier').files[0]; $('recordsFichier').value = ''; if (!f) return; let n = 0, p = 0; try { const o = JSON.parse(await f.text()); n = records.reprendre(o.records); p = joueurs.reprendre(o.registre); } catch { /* ce n'est pas une sauvegarde */ } $('recordsEtat').textContent = n || p ? `Copie reprise : ${p ? `${p} participant${p > 1 ? 's' : ''}, et ` : ''}le meilleur temps est gardé sur chaque piste.` : 'Ce fichier ne contient ni participants ni records.'; showProgram(); };
$('equilibrage').checked = bilan.auto; $('equilibrage').onchange = () => bilan.setAuto($('equilibrage').checked); $('bilanVider').onclick = () => { bilan.vider(); showBilan(); }; showBilan();

/* ---------- Boutons ---------- */
$('go').onclick = () => ({ salle: launch, survol: countIn, course: () => race.closing === null && !race.finished ? room() : race.close(), fin: () => change(next), sacre: () => change(next) })[state]?.();
$('clear').onclick = () => { entrants.clear(); waiting.clear(); room(); };
$('surprise').onclick = () => race.event();
let bot = 0; const NAMES = ['Biscotte', 'Zorblax', 'MamieGamer', 'PixelPanda', 'Croustibat', 'NoobMaster', 'LaPatate', 'Tartiflette', 'KevinDu38', 'Moustache', 'Ficelle', 'Raclette', 'TurboLoutre', 'Pépito', 'ChaussetteSale', 'DragonMou', 'Gribouille', 'Chips', 'SirPouet', 'Nougatine'];
$('bots').onclick = () => { for (let i = 0; i < 10; i++) { const n = bot++; join({ login: '~bot' + n, name: NAMES[n % NAMES.length] + (n >= NAMES.length ? Math.floor(n / NAMES.length) + 1 : ''), bot: true }); } };
const someone = () => { const l = [...entrants.values()].filter(e => e.runner && !e.runner.place); return l[Math.floor(Math.random() * l.length)] || { login: '~?', name: 'Quelqu’un' }; };
$('fakeSub').onclick = () => onSub({ ...someone(), gifts: 0, essai: true }); $('fakeGift').onclick = () => onSub({ ...someone(), gifts: 5, essai: true }); for (const b of document.querySelectorAll('[data-bits]')) b.onclick = () => onBits({ ...someone(), bits: +b.dataset.bits, essai: true });
$('butJauge').replaceChildren(...BUTS.map(n => new Option(`Jauge : course en or à ${n} bits`, n))); $('butJauge').value = soutien.but; $('butJauge').onchange = () => { soutien.viser(+$('butJauge').value); $('butJauge').blur(); showJauge(); }; $('jaugeZero').onclick = () => { soutien.vider(); showJauge(); };
for (const [k, d] of [['interactif', true], ['nouvelles', true], ['commentaires', true], ['auto', true]]) { $(k).checked = store.get(k, d); $(k).addEventListener('change', () => { store.set(k, $(k).checked); $(k).blur(); if (k === 'auto') regle(0); else if (k === 'commentaires') $('regie').hidden = true; else if (state === 'salle') change(room); }); }
$('avantages').value = store.get('avantages', store.get('boostsPayants', true) ? 'complet' : 'rien'); $('avantages').onchange = () => { store.set('avantages', $('avantages').value); $('avantages').blur(); for (const r of race.runners) { if (avantages() !== 'complet') r.offert = r.geantDu = 0; habiller(r); } showJauge(); };
$('volume').value = store.get('volume', 60); regler($('volume').value / 100); $('volume').oninput = () => { allumer(); regler($('volume').value / 100); store.set('volume', +$('volume').value); }; $('volume').onchange = () => son('boost'); $('musique').value = store.get('musique', 50); reglerMusique($('musique').value / 100); $('musique').oninput = () => { allumer(); reglerMusique($('musique').value / 100); store.set('musique', +$('musique').value); };
for (const t of ['pointerdown', 'keydown']) addEventListener(t, allumer);
$('light').onchange = () => setLight($('light').checked);
const toggle = () => { const f = document.querySelector('footer'); f.hidden = !f.hidden; $('help').hidden = f.hidden || !manual; }; $('hide').onclick = toggle;

const theatre = creerTheatre(), logo = creerLogo(renderer), menu = creerMenu({ $, teinter, store, joueurs, records, soutien, circuits: CIRCUITS, palette: COLORS, theatre, logo, son, version: 'Version ' + VERSION, etat: () => state, faire: {
  enCours, reculer, prets: () => state === 'salle' ? entrants.size : waiting.size, salon: () => ['salle', 'fin', 'sacre'].includes(state) && !busy, twitch: () => ({ kind: $('status').dataset.kind, text: $('status').textContent }), attendent: () => waiting.size, occupe: () => busy,
  grandPrix: format => jouer(() => { newGrandPrix(format); store.set('grandprixGarde', null); }),
  libre: id => jouer(() => { if (points && enCours()) store.set('grandprixGarde', gp); newGrandPrix('libre', id || tirage(1)[0]); }), // le Grand Prix en cours attend qu'on le reprenne
  reprendre: () => jouer(() => { if (!points) { gp = enCours(); store.set('grandprixGarde', null); } while (gp.winners[gp.index] && !last()) gp.index++; saveGrandPrix(); }),
  menu: () => change(() => entrerMenu('accueil')), salle: () => change(room), pauser: () => state !== 'menu' && !busy && (enPause = true), repartir: () => { enPause = false; },
  async quiz(ou) { if (busy) return; busy = true; musique(false); await rideau.fermer(); location.href = 'index.html#' + ou; }, quitter: () => window.close(),
  pleinEcran: () => window.appli ? window.appli.ecran(false) : !!document.fullscreenElement, basculerEcran() { if (window.appli) window.appli.ecran(true); else if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); },
} }); $('ouvrirMenu').onclick = () => menu.pause(); addEventListener('pageshow', e => { if (e.persisted) { busy = false; musique(menu.ouvert); rideau.ouvrir(); } });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !/^(INPUT|SELECT)$/.test(e.target.tagName)) toggle(); else if (e.key.toLowerCase() === 'b' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|SELECT)$/.test(e.target.tagName)) menu.boutique(); });
$('boutique').onclick = () => { $('boutique').blur(); menu.boutique(); };
$('connect').onsubmit = e => { e.preventDefault(); const name = $('channel').value.trim().toLowerCase().replace(/^.*twitch\.tv\//, '').replace(/^[@#]/, '').replace(/[/?].*$/, ''); if (!/^\w{2,25}$/.test(name)) { $('status').dataset.kind = 'bad'; $('status').textContent = 'Nom de chaîne invalide'; return; } $('channel').value = name; store.set('channel', name); decor?.setChannel(name); chat.connect(name); };
$('channel').value = store.get('channel', ''); if ($('channel').value) $('connect').requestSubmit();
setLight(light, false); if (gp) saveGrandPrix(); else newGrandPrix('moyen'); if (window.appli) allumer(); // dans l'application, le son n'a pas besoin d'un premier clic
document.fonts.load(`800 20px ${FONT}`).finally(() => change(window.frozen ? room : () => entrerMenu({ '#menu': 'accueil', '#quiz': 'quiz.jouer' }[location.hash] || 'titre')));
renderer.domElement.addEventListener('webglcontextrestored', () => note('La carte graphique a eu un raté, le jeu a repris'));
window.course = { menu, joueurs, theatre, logo, nouveau: (format, id) => change(() => { newGrandPrix(format, id); room(); }), entrerMenu, get pause() { return enPause; }, scene, place, sons: { NOMS, mesurer }, info: () => ({ ...renderer.info.render, ...renderer.info.memory, programmes: renderer.info.programs?.length }), race, soutien, records, paillettes, traces, entrants, waiting, onMessage, onSub, chat, tick, render, viser: moveCamera, regie, shot, get state() { return state; }, get C() { return C; }, get gp() { return gp; }, camera, load(id, graine = 0) { newGrandPrix('libre', id); forcee = graine; room(); }, regle, bilan, COLORS };
