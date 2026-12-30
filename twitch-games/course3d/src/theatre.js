// Le petit théâtre du menu : des décors en carton peint, comme à la kermesse de l'école, avec les vrais chats du jeu dedans.
import * as THREE from 'three';
import { createCharacter } from './personnage.js';
import { createAnimator } from './mouvements.js';
import { mettreChapeau } from './vestiaire.js';
import { mettreCape, creerPaillettes, TEINTES } from './parures.js';
import { formes } from './logo.js';

const { sin, cos, PI, min, max, abs, exp } = Math, une = f => { let v; return () => v ??= f(); }, hasard = l => l[Math.floor(Math.random() * l.length)];
const peinture = (color, plus) => new THREE.MeshStandardMaterial({ color, roughness: .72, ...plus }), CARTON = une(() => peinture('#c08d55', { roughness: 1 })), BLANC = une(() => peinture('#fffaf0', { roughness: .9 }));
const maille = (geo, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
// Une forme découpée dans du carton : le dessin peint devant, un bord blanc, et la tranche marron.
function decoupe(f, couleur, { epais = .22, bord = .22, k = 1 } = {}) {
  const g = new THREE.Group(), o = plus => ({ depth: epais, curveSegments: 10, bevelEnabled: !!plus, bevelThickness: .01, bevelSize: .001, bevelOffset: plus / k, bevelSegments: 1 }), fond = maille(new THREE.ExtrudeGeometry(f, o(bord)), [BLANC(), CARTON()]), devant = maille(new THREE.ExtrudeGeometry(f, { ...o(0), depth: .06 }), peinture(couleur, { roughness: .9 })); devant.position.z = epais + .012; devant.castShadow = false;
  g.add(fond, devant); g.scale.set(k, k, 1); return g;
}
const trace = (...p) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s; };
const nuage = l => { const s = new THREE.Shape(); let x = -l.reduce((t, r) => t + r, 0); s.moveTo(x, 0); for (const r of l) { s.absarc(x + r, r * .15, r, PI, 0, true); x += r * 2; } s.lineTo(x, -.55); s.lineTo(-x, -.55); s.closePath(); return s; };
const lettre = (ch, k, couleur) => { const { formes: f, large } = formes(ch), g = decoupe(f, couleur, { k, bord: .16, epais: .25 }), a = new THREE.Group(); g.position.set(-large * k / 2, -350 * k, 0); a.add(g); return a; };
const chute = u => u >= 1 ? 1 : 1 - (1 - u) ** 3 * cos(u * 9); // descend du plafond et se balance un peu

/* ---------- Un chat du théâtre ---------- */
function acteur({ color = '#ff7a00', x = 0, y = 0, z = 0, tourne = 0, k = 1, move = 'attente', chapeau = '', pelage = '', cape = false } = {}) {
  const c = createCharacter(color), a = createAnimator(c); c.group.position.set(x, y, z); c.group.rotation.y = tourne; c.group.scale.setScalar(k); a.play(move); let h = null, p = null, vu = '';
  const q = { groupe: c.group, a, c, x, y, z, move, vitesse: 0,
    habiller(l) { const cle = JSON.stringify([l.color, l.chapeau, l.pelage, l.cape]); if (cle === vu) return false; vu = cle; if (l.color) c.setColor(l.color); c.setPelage(l.pelage || ''); if ((h?.nom || '') !== (l.chapeau || '')) { h?.ranger(); h = l.chapeau ? mettreChapeau(c, l.chapeau) : null; } p?.ranger(); p = l.cape ? mettreCape(c, l.color || color) : null; return true; },
    joue(m, puis) { a.play(m, puis); }, bouger(dt) { a.update(dt, 1); h?.bouger(dt, q.vitesse); p?.bouger(dt, q.vitesse, 0); } };
  q.habiller({ color, chapeau, pelage, cape }); return q;
}
/* ---------- Le fond : un grand papier peint qui descend et devient le sol ---------- */
function papier(couleur, motif) {
  const g = new THREE.PlaneGeometry(150, 110, 1, 80), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = 55 + p.getY(i), a = 46, r = 9, c = r * PI / 2; let y, z; if (s < a) { y = 0; z = 34 - s; } else if (s < a + c) { const t = (s - a) / r; y = r - r * cos(t); z = 34 - a - r * sin(t); } else { y = r + s - a - c; z = 34 - a - r; } p.setXYZ(i, p.getX(i), y, z); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, peinture(couleur, { roughness: .95, side: THREE.DoubleSide })); m.receiveShadow = true; const tout = new THREE.Group(); tout.add(m); if (motif) tout.add(motif); return tout;
}
const FOND = -20.7;
function rayons(couleur, x = 0, y = 9, n = 14) { const f = Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, b = a + PI / n; return trace([0, 0], [cos(a) * 70, sin(a) * 70], [cos(b) * 70, sin(b) * 70]); }), m = new THREE.Mesh(new THREE.ShapeGeometry(f), peinture(couleur, { roughness: .95 })); m.position.set(x, y, FOND); m.receiveShadow = true; return m; }
function guirlande(x0, y0, x1, y1, couleurs, creux = 2.2) { // des fanions sur une ficelle
  const g = new THREE.Group(), n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.5), pt = u => new THREE.Vector3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 4 * creux * u * (1 - u), 0), fil = maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => pt(i / 19))), 40, .045, 5), peinture('#17131a')); g.add(fil); g.fanions = [];
  for (let i = 0; i < n; i++) { const f = maille(new THREE.ExtrudeGeometry(trace([-.55, 0], [.55, 0], [0, -1.35]), { depth: .05, bevelEnabled: false }), peinture(couleurs[i % couleurs.length], { roughness: .9 })); f.position.copy(pt((i + .5) / n)); g.add(f); g.fanions.push(f); } return g;
}
const flotter = (g, t) => g.fanions.forEach((f, i) => { f.rotation.x = sin(t * 1.7 + i * .7) * .22; });
const ampoules = (n, pos) => { const g = new THREE.Group(), l = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); m.position.set(...pos(i / n, i)); g.add(m); return m; }); g.clignoter = t => l.forEach((m, i) => m.material.color.set((i + Math.floor(t * 3)) % 3 ? '#ffb52e' : '#fffbe6')); return g; };

/* ---------- Les décors ---------- */
const COUPES = [['#d98a4e', '#8a4a1c', 1], ['#dfe6f2', '#7f8ba3', 1.22], ['#ffc928', '#c77800', 1.5]]; // bronze, argent, or
const DECORS = {
  coupes(g) { // trois trophées, avec un chat au fond de la plus grande
    const soleil = rayons('#ff8f1f', 0, 8); g.add(papier('#ffab2e', soleil)); const l = COUPES.map(([clair, fonce, k], i) => {
      const x = (i - 1) * 8.4, h = [2.2, 3.1, 4.2][i], socle = maille(new THREE.CylinderGeometry(2.5, 2.8, h, 40), peinture('#ff3d2e'), x, h / 2), bande = maille(new THREE.CylinderGeometry(2.62, 2.66, .5, 40), peinture('#fffaf0'), x, h - .35), c = new THREE.Group(), or = new THREE.MeshStandardMaterial({ color: clair, roughness: .22, metalness: .35, emissive: fonce, emissiveIntensity: .32, side: THREE.DoubleSide });
      const profil = [[0, 0], [1.25, 0], [1.3, .28], [.95, .42], [.36, .75], [.3, 1.35], [.5, 1.62], [1.15, 2], [1.62, 2.75], [1.78, 3.9], [1.92, 4.05], [1.74, 4.05], [1.5, 2.9], [.9, 2.2], [0, 2]]; c.add(maille(new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), 44), or)); for (const d of [-1, 1]) { const a = maille(new THREE.TorusGeometry(.78, .17, 12, 30, PI * 1.25), or, d * 1.75, 3.05); a.rotation.z = d > 0 ? -PI * .62 : PI * .37; c.add(a); }
      const etoile = maille(new THREE.ExtrudeGeometry(trace(...Array.from({ length: 10 }, (_, j) => { const a = j * PI / 5, r = j % 2 ? .28 : .62; return [sin(a) * r, cos(a) * r]; })), { depth: .12, bevelEnabled: false }), peinture('#fffaf0'), 0, 3.05, 1.62); etoile.rotation.x = -.12; c.add(etoile); c.scale.setScalar(k); c.position.set(x, h, 0); g.add(socle, bande, c); return { c, h, saut: 0, k };
    }); const passager = acteur({ color: '#8d3dff', x: 8.4, k: .56, move: 'salue' }); g.add(passager.groupe); let choix = 1;
    return { vue: { oeil: [0, 7.4, 31], regard: [0, 5.6, 0], fov: 33, x: 0 }, choisir(n) { choix = n; }, bouger(dt, t) { soleil.rotation.z = t * .05; l.forEach((q, i) => { q.saut += (+(i === choix) - q.saut) * (1 - exp(-dt * 9)); q.c.rotation.y = i === choix ? q.c.rotation.y + dt * 1.6 * q.saut : q.c.rotation.y * exp(-dt * 6); q.c.position.y = q.h + q.saut * (.55 + sin(t * 4) * .18); if (q.c.rotation.y > PI * 2) q.c.rotation.y -= PI * 2; }); passager.groupe.position.y = l[2].c.position.y + 3.05 * l[2].k; passager.bouger(dt); } };
  },
  quiz(g) { // un plateau de jeu télé : A, B, C, D, et la bonne réponse qui s'allume
    g.add(papier('#1f4fe0')); const C = [['A', '#ff3d2e'], ['B', '#ffc400'], ['C', '#12b550'], ['D', '#ff4fa8']], chats = ['#ffd000', '#ff7a00', '#dfe7ff', '#8d3dff'], pancartes = [['?', 7.2, -13.5, 15.4, -12, '#ffd21f'], ['?', 5, 1.5, 17.2, -14, '#ff4fa8'], ['!', 6.4, 13.5, 15, -11, '#ffffff']].map(([ch, h, x, y, z, c]) => { const p = lettre(ch, h / 1000 * 1.25, c), a = new THREE.Group(); p.position.y = -h * .62; a.position.set(x, y + h * .4, z); a.add(p, maille(new THREE.CylinderGeometry(.05, .05, 14, 5), peinture('#17131a'), 0, 7 - h * .15)); g.add(a); return a; });
    const l = C.map(([ch, couleur], i) => { const x = (i - 1.5) * 5.7, z = abs(i - 1.5) * .7, p = new THREE.Group(), bois = peinture(couleur), face = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: .6, emissive: '#fff2b0', emissiveIntensity: 0 }), corps = maille(new THREE.CylinderGeometry(2.45, 1.9, 3.5, 6, 1), bois, 0, 1.75); corps.rotation.y = PI / 6; const haut = maille(new THREE.CylinderGeometry(2.75, 2.75, .4, 6), peinture('#fffaf0'), 0, 3.6); haut.rotation.y = PI / 6;
      const rond = maille(new THREE.CylinderGeometry(1.32, 1.32, .2, 40), face, 0, 1.85, 2.02); rond.rotation.x = PI / 2 - .13; const lt = lettre(ch, .0021, couleur); lt.position.set(0, 1.82, 2.02); lt.rotation.x = .13; const buzzer = maille(new THREE.SphereGeometry(.62, 24, 12, 0, 7, 0, PI / 2), peinture('#ff2430', { roughness: .3 }), 0, 3.8, .9); const chat = acteur({ color: chats[i], y: 1.35, z: -2.1, chapeau: ['', 'helice', 'fleurs', ''][i] }); const caisse = maille(new THREE.BoxGeometry(3.6, 1.35, 2.6), CARTON(), 0, .67, -2.1); p.add(corps, haut, rond, lt, buzzer, caisse, chat.groupe); p.position.set(x, 0, z); p.rotation.y = -(i - 1.5) * .09; g.add(p); return { p, face, chat, buzzer, allume: 0 }; });
    let temps = 1.2, bon = -1; return { asseoir(gens) { l.forEach((q, i) => { if (gens[i] && q.chat.habiller(gens[i])) q.chat.joue('saut', 'attente'); }); }, tetes: () => l.map(q => q.chat.groupe), vue: { oeil: [0, 8.4, 38], regard: [0, 6.3, 0], fov: 33, x: .168 }, bouger(dt, t) {
      if ((temps -= dt) < 0) { if (bon < 0) { bon = Math.floor(Math.random() * 4); temps = 2.8; l.forEach((q, i) => q.chat.joue(i === bon ? 'danse' : 'attente')); } else { l[bon].chat.joue('attente'); bon = -1; temps = 1.7; } }
      l.forEach((q, i) => { q.allume += (+(i === bon) - q.allume) * (1 - exp(-dt * 10)); q.face.emissiveIntensity = q.allume * .75; q.p.position.y = q.allume * .5; q.buzzer.scale.y = 1 - q.allume * .6; q.chat.bouger(dt); }); pancartes.forEach((p, i) => { p.rotation.z = sin(t * (.8 + i * .13) + i * 2) * .06; });
    } };
  },
  arene(g) { // toi, couronné, sur une plateforme ronde au-dessus du vide ; le chat veut ta place
    const ciel = new THREE.Mesh(new THREE.PlaneGeometry(220, 130), peinture('#7a5cff', { roughness: 1 })); ciel.position.set(0, 0, -44); const astre = new THREE.Mesh(new THREE.CircleGeometry(15, 64), peinture('#ff9d5c', { roughness: 1 })); astre.position.set(9, 13, -43); g.add(ciel, astre);
    const nuages = [[[2, 3.2, 2.4], -17, -5.5, -14, 1.5], [[2.4, 3.6, 2], 17, -9, -10, 1.7], [[1.4, 2.4, 1.7], -13, 11, -26, 1.5], [[1.8, 2.8, 1.8], 25, 9, -30, 1.7], [[2.4, 3.8, 3, 1.6], 1, -13.5, 3, 1.5], [[1.6, 2.2], -22, 2, -30, 1.4]].map(([r, x, y, z, k]) => { const n = decoupe(nuage(r), '#ffffff', { k, bord: .3 }); n.traverse(q => { if (q.isMesh) q.receiveShadow = false; }); n.children[1].material.emissive.set('#8f86c9'); n.position.set(x, y, z); g.add(n); return { n, x }; });
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const p = c.getContext('2d'), rond = (r, q) => { p.fillStyle = q; p.beginPath(); p.arc(S / 2, S / 2, r * S / 2, 0, 7); p.fill(); }; rond(1.1, '#ff3d2e'); rond(.93, '#fffaf0'); rond(.87, '#ffd21f'); for (let i = 0; i < 12; i++) { p.fillStyle = i % 2 ? '#ffd21f' : '#ffbe0a'; p.beginPath(); p.moveTo(S / 2, S / 2); p.arc(S / 2, S / 2, .87 * S / 2, i * PI / 6, (i + 1) * PI / 6); p.fill(); } rond(.36, '#fffaf0'); rond(.31, '#ff3d2e'); const dessus = new THREE.CanvasTexture(c); dessus.colorSpace = THREE.SRGBColorSpace; dessus.anisotropy = 8;
    const ile = new THREE.Group(), plateau = maille(new THREE.CylinderGeometry(9.6, 9.6, 1.1, 72), [peinture('#ff3d2e'), peinture('#fff', { map: dessus }), CARTON()], 0, -.55), dessous = maille(new THREE.ConeGeometry(8.6, 9, 11, 1), CARTON(), 0, -5.6); dessous.rotation.x = PI; ile.add(plateau, dessous); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, q = maille(new THREE.BoxGeometry(1.34, .7, .16), BLANC(), sin(a) * 9.6, -.55, cos(a) * 9.6); q.rotation.y = a; ile.add(q); } g.add(ile);
    const roi = acteur({ color: '#ff3d2e', k: 1.5, cape: true }), or = new THREE.MeshStandardMaterial({ color: '#ffc928', roughness: .25, metalness: .3, emissive: '#c77800', emissiveIntensity: .3, side: THREE.DoubleSide }), couronne = new THREE.Group(); couronne.add(maille(new THREE.CylinderGeometry(.95, .85, .55, 24, 1, true), or)); for (let i = 0; i < 6; i++) couronne.add(maille(new THREE.ConeGeometry(.33, .95, 4), or, cos(i * PI / 3) * .87, .6, sin(i * PI / 3) * .87)); couronne.position.set(0, 2.55, 0); couronne.rotation.z = .12; roi.c.bones.head.add(couronne); roi.vitesse = 4; ile.add(roi.groupe);
    const N = 7, l = ['#1f6bff', '#12b550', '#ffd000', '#ff4fa8', '#00c2c7', '#dfe7ff', '#8d3dff'].map((color, i) => { const q = acteur({ color, k: .74, move: 'course', chapeau: i === 1 ? 'viking' : i === 4 ? 'pirate' : '' }); q.angle = i / N * PI * 2 + .3; q.r = 7.3; q.etat = 'tourne'; q.temps = 2 + i * 1.6; ile.add(q.groupe); return q; });
    return { vue: { oeil: [0, 13.5, 32], regard: [0, 2.6, 0], fov: 36, x: .15 }, bouger(dt, t) {
      nuages.forEach(({ n, x }, i) => { n.position.x = x + sin(t * .13 + i * 2) * 2.4; }); ile.position.y = sin(t * .9) * .3; ile.rotation.z = sin(t * .7) * .018; roi.groupe.rotation.y = sin(t * .8) * .7; roi.bouger(dt);
      for (const q of l) { // chacun tourne autour du roi, fonce… et rebondit dans le vide
        q.temps -= dt; if (q.etat === 'tourne') { q.angle += dt * .42; if (q.temps < 0) { q.etat = 'fonce'; } q.groupe.rotation.y = q.angle + PI / 2; q.r += (7.3 - q.r) * dt * 3; }
        else if (q.etat === 'fonce') { q.r -= dt * 9; q.groupe.rotation.y = q.angle + PI; if (q.r < 2.5) { q.etat = 'vole'; q.v = 9; q.h = 0; q.joue('tombe'); roi.joue('saut', 'attente'); } } else { q.r += dt * 11; q.v -= dt * 21; q.h += q.v * dt; q.groupe.rotation.y = q.angle; if (q.h < -26) { q.etat = 'tourne'; q.r = 7.3; q.h = 0; q.temps = 6 + Math.random() * 8; q.joue('course'); } }
        q.groupe.position.set(sin(q.angle) * q.r, q.etat === 'vole' ? q.h : 0, cos(q.angle) * q.r); q.bouger(dt);
      }
    } };
  },
  podium(g) { // les trois premiers, avec leur couleur et leur tenue
    const soleil = rayons('#1fc866', 0, 11, 16); g.add(papier('#12b550', soleil)); const F = ['#ff3d2e', '#fffaf0', '#ffd21f', '#1f6bff'], gu = [guirlande(-46, 24, -8, 21.5, F), guirlande(-8, 21.5, 24, 25, F)]; gu.forEach((q, i) => { q.position.z = -13 + i * .4; g.add(q); });
    const H = [5, 3.4, 2.3], X = [0, -6, 6], l = H.map((h, i) => { g.add(maille(new THREE.BoxGeometry(5.9, h, 5), peinture(['#ffd21f', '#e7ebf5', '#e0965a'][i]), X[i], h / 2)); const n = lettre(String(i + 1), .0024 + (2 - i) * .0003, '#17131a'); n.position.set(X[i], h / 2, 2.5); g.add(n); const q = acteur({ x: X[i], y: h, k: 1.12, color: ['#ff7a00', '#8d3dff', '#00c2c7'][i], move: 'danse' }); g.add(q.groupe); return q; });
    return { vue: { oeil: [0, 11.5, 45], regard: [0, 8, 0], fov: 33, x: .285 }, montrer(gens) { l.forEach((q, i) => { const p = gens[i]; q.groupe.visible = !!p || !gens.length; q.habiller(p || { color: ['#ff7a00', '#8d3dff', '#00c2c7'][i] }); }); }, tetes: () => l.map(q => q.groupe), bouger(dt, t) { soleil.rotation.z = -t * .04; gu.forEach(q => flotter(q, t)); l.forEach(q => q.bouger(dt)); } };
  },
  loge(g) { // devant le rideau : un chat sur un plateau qui tourne
    const plis = new THREE.PlaneGeometry(70, 40, 260, 1), p = plis.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, sin(p.getX(i) * 2.1) * .62 + sin(p.getX(i) * .9 + 1) * .5); plis.computeVertexNormals(); const rideau = maille(plis, peinture('#d6123f', { roughness: .85 }), 0, 20, -9); rideau.castShadow = false; const sol = maille(new THREE.PlaneGeometry(90, 50), peinture('#7c2f1e', { roughness: .8 }), 0, 0, 5); sol.rotation.x = -PI / 2;
    const plateau = new THREE.Group(); plateau.add(maille(new THREE.CylinderGeometry(4.4, 4.7, 1, 56), peinture('#ffd21f'), 0, .5), maille(new THREE.CylinderGeometry(3.9, 3.9, .12, 56), peinture('#fffaf0'), 0, 1.03)); const amp = ampoules(26, u => [sin(u * PI * 2) * 4.58, .52, cos(u * PI * 2) * 4.58]); plateau.add(amp); g.add(rideau, sol, plateau);
    const frise = decoupe(trace([-26, 0], ...Array.from({ length: 53 }, (_, i) => [-26 + i, i % 4 === 0 ? 0 : i % 4 === 2 ? -1.9 : -1.45]), [26, 0], [26, 6], [-26, 6]), '#b30d33', { bord: .16 }); frise.position.set(0, 15.2, -5.5); g.add(frise);
    const chat = acteur({ color: '#ff7a00', y: 1.1, k: 1.3 }); g.add(chat.groupe); const pailles = Object.fromEntries(Object.keys(TEINTES).map(k => [k, creerPaillettes(g, k, 160)])), v = new THREE.Vector3(); let trace_ = '', tour = 0, ralenti = 1, k = 1.3, vise = 1.3, elan = 0; const VUES = { loge: { oeil: [0, 7.6, 25], regard: [0, 6, 0], fov: 34, x: .235 }, boutique: { oeil: [0, 4.9, 29], regard: [0, 2.35, 0], fov: 36, x: .235 } }, vue = { ...VUES.loge };
    return { vue, cadrer(nom = 'loge') { Object.assign(vue, VUES[nom]); }, montrer(l, danse) { vise = l.geant ? 1.62 : vue.regard[1] < 5 ? 1.2 : 1.3; if (chat.habiller(l)) { chat.joue(danse ? 'danse' : 'saut', danse ? 'danse' : 'attente'); tour = 0; ralenti = 0; } trace_ = l.trace || ''; }, tetes: () => [chat.groupe],
      bouger(dt, t, camera) { amp.clignoter(t); ralenti = min(1, ralenti + dt * .5); tour += dt * .55 * ralenti; chat.groupe.rotation.y = .1 + sin(tour) * 1.25; { const d = min(dt, .03); elan += ((vise - k) * 130 - elan * 11) * d; k += elan * d; chat.groupe.scale.setScalar(k); } chat.vitesse = 3; chat.bouger(dt); if (trace_ && Math.random() < dt * 26) { v.set((Math.random() - .5) * 7, 1.5 + Math.random() * 7.5, (Math.random() - .5) * 5); pailles[trace_].semer(v, hasard(TEINTES[trace_]), { taille: .3 + Math.random() * .3, vie: 1.2 }); } for (const k in pailles) pailles[k].suivre(dt, camera); } };
  },
};

export function creerTheatre() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33, 1, 1, 160), faits = {}, oeil = new THREE.Vector3(), regard = new THREE.Vector3(); let nom = '', t = 0, px = 0, py = 0, elan = 0;
  const cle = new THREE.DirectionalLight('#fff4e0', 2.5); cle.position.set(-13, 24, 20); cle.castShadow = true; cle.shadow.mapSize.set(2048, 2048); cle.shadow.normalBias = .06; cle.shadow.radius = 5; Object.assign(cle.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 1, far: 80 }); const bord = new THREE.DirectionalLight('#bcd4ff', .8); bord.position.set(16, 10, -8); scene.add(cle, cle.target, bord, new THREE.HemisphereLight('#ffffff', '#ffd9b8', 1.35));
  const faire = n => faits[n] ||= (() => { const g = new THREE.Group(), d = DECORS[n](g); g.visible = false; scene.add(g); return { g, ...d }; })();
  return {
    scene, camera, get nom() { return nom; }, preparer: () => { for (const n in DECORS) faire(n); }, decor: faire,
    montrer(n) { if (n === nom) return; if (nom) faits[nom].g.visible = false; nom = n; if (!n) return; faire(n).g.visible = true; elan = 1; },
    // « x », « y » : la souris, de -1 à 1 ; le décor bouge un peu avec elle.
    avancer(dt, W, H, { x = 0, y = 0 } = {}) {
      if (!nom) return; t += dt; const d = faits[nom], f = d.vue, k = 1 - exp(-dt * 4); px += (x - px) * k; py += (y - py) * k; elan *= exp(-dt * 5); d.bouger(dt, t, camera); const etroit = max(1, 1.62 / (W / H));
      regard.set(...f.regard); oeil.set(...f.oeil).sub(regard).multiplyScalar(etroit * (1 + elan * .16)).add(regard); oeil.x += px * 1.7 + sin(t * .35) * .5; oeil.y += -py * .9 + elan * 1.4; camera.fov = f.fov; camera.aspect = W / H; camera.position.copy(oeil); camera.lookAt(regard); camera.setViewOffset(W, H, -W * f.x, 0, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
    // où se trouve la tête d'un chat à l'écran, pour y accrocher un pseudo
    ecran(i, haut = 6.4) { const g = faits[nom]?.tetes?.()[i]; if (!g?.visible) return null; const v = new THREE.Vector3(0, haut, 0).applyMatrix4(g.matrixWorld).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; },
  };
}
