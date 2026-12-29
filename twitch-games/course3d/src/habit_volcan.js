// L'habillage du Volcan Griffu : basalte, bois brûlé et lave. Les tailles sont celles des obstacles d'origine : seule l'apparence change.
import * as THREE from 'three';
import { C, HALF, BEGIN, HAMMER, TILE, place, frame, forkAt, gapAt, tileAt } from './circuits.js';
import { water, canvas, FONT, rock, cyl, rnd } from './style.js';
import { panorama, PANO_GLSL } from './nature.js';
import { THEMES } from './mondes.js';
import { pierre, OUTILS, FORGE, LAVE, Forge, foyer, bloc, colonne, tronc, tailler, facettes } from './forge.js';

const { PI, sin, cos, abs, max, min } = Math, V = new THREE.Vector3(), O = new THREE.Object3D(), GRIS = ['#8b7d76', '#73675f', '#9a8b82'], NOIR = '#2a1d1b';

/* ---------- Matières ---------- */
const dur = pierre(), bois = pierre({ etire: [1, 1, .2], taille: .34, bosse: .9, rugueux: .95 }), rive = pierre({ taille: .3, lueur: .4 }), yeux = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const braise = pierre({ taille: .4, bosse: .2, seuil: [.2, .36] }); // bombes et rochers qui roulent
const pied = pierre({ etire: [1, .3, 1], feu: 'outgoingLight += diffuseColor.rgb * vec3(7., 1.7, .25) * smoothstep(-6., -29., vWater.y);' });
const dalle = pierre({ taille: .13, plus: `
    float patte = 0.; if (fn.y > .5) { float g = 9.; for (int i = -1; i < 2; i++) { vec2 c = vLoc.xz - vec2(float(i) * 1.05, float(i) * .25); c.x -= c.y * .32; g = min(g, abs(c.x) - .2 * (1. - c.y * c.y / 3.4)); } patte = smoothstep(.05, -.05, g); diffuseColor.rgb *= 1. - .72 * patte; }`, feu: 'outgoingLight += vec3(3., .75, .1) * patte * (.22 + smoothstep(1., 1.6, vColor.r)) * pouls;' });
// La piste : des dalles de basalte à six côtés, une rigole de lave le long des bords, des planches brûlées sur les passerelles.
const sol = water(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), { force: .5, uniforms: FORGE, vhead: 'attribute vec4 piste; varying vec4 vPiste;', vertex: 'vPiste = piste;', head: `varying vec4 vPiste;\n${OUTILS}`,
  color: `float s = vPiste.x, lat = vPiste.y, genre = vPiste.z, px = length(fwidth(vPiste.xy)), joint = 0., zone = 0., bord = 9., rigole = 0., haut = 0.; vec3 ton;
    vec2 uvs = vec2(s, lat) * .075; float n1 = texture2D(roche, uvs).r, n2 = texture2D(roche, vec2(lat, s) * .019 + .3).r;
    if (genre < 1.5) { bord = genre < .5 ? 17. - abs(lat) : min(17. - abs(lat), abs(lat) - 1.5); vec3 h = hexa(vec2(s, lat) / 3.3); float a = hache(h.yz), b = hache(h.yz + 31.), loin = 1. - smoothstep(.8, 2.1, px);
      joint = (1. - smoothstep(.012, .05 + px * .25, h.x + (n1 - .5) * .04)) * loin; zone = max(smoothstep(4.6, .8, bord), smoothstep(.9, .97, b)); zone = max(zone, smoothstep(4., .3, vPiste.w));
      ton = mix(vec3(.235, .20, .195), vec3(.43, .375, .35), mix(.5, a, .35 + .65 * loin)) * (.66 + .56 * n1) * (.8 + .4 * n2); ton *= 1. - .72 * joint; rigole = 1. - smoothstep(.5, .72, bord + (n1 - .5) * .55); ton *= mix(.32, 1., smoothstep(.6, 2., bord + (n1 - .5))); haut = smoothstep(0., .13, h.x) * .5 + a * .1; }
    else if (genre < 2.5) { float k = s / 1.55, f = fract(k), a = hache(vec2(floor(k), 3.)); joint = 1. - smoothstep(.02, .16, min(f, 1. - f)); ton = mix(vec3(.16, .13, .125), vec3(.27, .22, .205), a) * (.55 + .8 * n1) * (1. - .7 * joint); zone = smoothstep(-.6, -3.2, lat); haut = -joint * .4; }
    else if (genre < 3.5) { float k = s / 1.15, f = fract(k), a = hache(vec2(floor(k), 5.)); joint = 1. - smoothstep(.02, .1 + px, min(f, 1. - f)); ton = mix(vec3(.30, .185, .115), vec3(.50, .33, .21), a) * (.5 + .9 * texture2D(roche, vec2(s * .3, lat * .035 + a)).r) * (1. - .8 * joint); haut = -joint * .5; joint = 0.; }
    else { ton = vec3(.17, .14, .13) * (.6 + .8 * n1); }
    diffuseColor.rgb = ton;`,
  normal: `{ float g0 = texture2D(roche, uvs, 1.).r; vec2 grain = vec2(texture2D(roche, uvs + dFdx(uvs), 1.).r, texture2D(roche, uvs + dFdy(uvs), 1.).r) - g0;
    normal = creux(normal, -vViewPosition, (vec2(dFdx(haut), dFdy(haut)) + grain * .55) * clamp(1.2 - px * 1.6, 0., 1.)); }`,
  light: `float pouls = .82 + .18 * sin(time * 1.7 + s * .11 + lat * .2); outgoingLight += vec3(3.1, .85, .11) * joint * zone * pouls + diffuseColor.rgb * vec3(2.6, .62, .08) * (genre < 1.5 ? exp(-bord * .6) : genre < 2.5 ? zone * 1.6 : 0.);
    if (rigole > 0.) { float w = texture2D(reflets, vec2(lat * .09, s * .035 - time * .07)).r; vec3 chaud = texture2D(lave, vec2(lat * .13, s * .05 - time * .13)).rgb; outgoingLight = mix(outgoingLight, chaud * vec3(2., 1.55, .8) + vec3(.5, .12, 0.) + vec3(1.5, .9, .2) * smoothstep(.28, .55, w), rigole); }` });
let glace; const obsidienne = () => glace ||= water(new THREE.MeshStandardMaterial({ color: '#4a3f56', roughness: .22 }), { force: .2, uniforms: { ...FORGE, ...panorama(THEMES.volcan.lointain) }, head: `${OUTILS}\n${PANO_GLSL}\nvarying vec2 vBande;`, vhead: 'varying vec2 vBande;', vertex: 'vBande = uv;',
  color: `float n1 = texture2D(roche, vWater.xz * .05).r, n2 = texture2D(roche, vBande * vec2(3.1, .32)).r, eclat = texture2D(reflets, vBande * vec2(1.1, 1.3)).r; diffuseColor.rgb *= .55 + .9 * smoothstep(.2, .45, eclat) + .3 * n1;`,
  light: `{ vec3 to = normalize(vWater - cameraPosition), nn = normalize(vec3((n2 - .5) * .22 + (eclat - .2) * .1, 1., (n1 - .5) * .12)), r = reflect(to, nn); r.y = abs(r.y) + .02; float f = .16 + .75 * pow(max(1. - max(dot(-to, nn), 0.), 1e-4), 2.2); outgoingLight = mix(outgoingLight, pano(normalize(r)) * 1.1, f) + vec3(1., .82, .95) * smoothstep(.72, .86, n2) * .16; }` });

/* ---------- Pièces ---------- */
const faisceau = (k, x, y, z, h, r = 1.25) => { for (const [dx, dz, dh, q] of [[0, 0, 0, 1], [1.5, .5, -2.4, .82], [-1.1, 1.2, -1.2, .74], [.3, -1.5, -3.4, .8]]) k.add(colonne(r * q, h + dh), GRIS[(q * 100 | 0) % 3], [x + dx * r * .95, y, z + dz * r * .95], [0, q * 5, 0], 1, .15); return k; }; // un faisceau de colonnes
function visage(k, d) { // le visage grognon d'une idole, taillé dans la pierre
  const z = d * 2.75, turn = [0, d > 0 ? 0 : PI, 0];
  for (const e of [-1, 1]) { k.add(tailler(bloc(3.9, 1.1, 1.5, .25), .12), GRIS[2], [e * 2.15, 1.35, z], [0, 0, e * .24]); k.add(bloc(2.5, 1.3, .5, .1), NOIR, [e * 2.15, .42, z]); k.add(tailler(bloc(1.5, 1.9, 1.1, .3), .15), GRIS[0], [e * 3.75, -.7, z - d * .1]); }
  k.add(tailler(new THREE.ConeGeometry(1.05, 2.3, 4), .12), GRIS[2], [0, .1, z + d * .25], [0, PI / 4, 0]); k.add(bloc(5.7, 1.5, .5, .15), LAVE, [0, -1.45, z], turn, 1, 2);
  for (let i = 0; i < 6; i++) k.add(tailler(bloc(.78, i % 2 ? .85 : 1.05, .7, .14), .08), '#d8cbbb', [-2.3 + i * .92, i % 2 ? -1.95 : -.95, z + d * .2]);
}

export function habitVolcan({ scene, put, strip, ombre }) {
  const feu = foyer(scene, 320), mesh = (geo, m = dur) => ombre(new THREE.Mesh(geo, m)), fixe = (g, x, y, z, t) => { g.updateMatrixWorld(true); V.set(x, y, z).applyMatrix4(g.matrixWorld); return feu.ajoute(null, V.x, V.y, V.z, t); };
  let idole, chaines, oeil, maillon;
  const eclair = Array.from({ length: 14 }, () => feu.ajoute(null, 0, -99, 0, 0)); // flammes libres : bombes et explosions
  return {
    sol, feu, eclair, boule: { geo: new Forge().add(rock(.1, 3), '#6d5e58', [], [], 1, 1).fin(), mat: braise },
    // Colonnes de basalte le long de la piste, et un brasero de loin en loin
    bord(parts) {
      const list = new Map(), bowls = []; let n = 0;
      for (const [a, b, x] of parts) { const d = Math.sign(x), inner = abs(x) < 3; for (let s = a + .5; s < b; s += 1.42) { const big = !inner && ++n % 24 === 0 && !gapAt(s - 4) && !gapAt(s + 4), key = Math.floor(s / 110); (list.get(key) || list.set(key, []).get(key)).push([s, x, inner ? rnd(.6, 1.25) : big ? 2.6 : rnd(.75, 1.75), rnd() < .5 ? 0 : 1, big]); if (big) bowls.push([s, x + d * .1]); } }
      const geo = colonne(.9, 1, .15), tint = new THREE.Color();
      for (const l of list.values()) { const m = new THREE.InstancedMesh(geo, rive, l.length); l.forEach(([s, x, h, t, big], i) => { put(O, s, x, 0); O.rotation.y += t * PI / 3 + PI / 6; O.scale.set(big ? 1.5 : 1, h, big ? 1.5 : 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, tint.set(GRIS[(i * 7) % 3]).multiplyScalar(rnd(.75, 1.05))); }); m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } O.scale.setScalar(1);
      const k = new Forge(); k.add(facettes(new THREE.LatheGeometry([[.5, 0], [.75, .35], [1.35, 1], [1.2, 1.15], [.9, .8], [0, .7]].map(([x, y]) => new THREE.Vector2(x, y)), 9)), '#4a4048'); k.add(new THREE.CircleGeometry(1, 9).rotateX(-PI / 2), LAVE, [0, .95, 0], [0, 0, 0], 1, 2);
      const g = k.fin(), m = new THREE.InstancedMesh(g, dur, bowls.length); bowls.forEach(([s, x], i) => { put(O, s, x, 2.55); O.updateMatrix(); m.setMatrixAt(i, O.matrix); feu.ajoute(null, O.position.x, O.position.y + .9, O.position.z, rnd(3, 3.8)); }); m.computeBoundingSphere(); scene.add(m);
    },
    pilier: () => { const k = new Forge(); for (const [x, z, h, r] of [[0, 0, 90, 2.1], [2.6, 1, 86, 1.7], [-2.2, 1.6, 87, 1.6], [.4, -2.5, 85, 1.8]]) k.add(colonne(r, h, .05).translate(0, -45, 0), GRIS[(h | 0) % 3], [x, 0, z]); return [k.fin(), pied]; },
    // Troncs en feu qui tournent sur un pieu de basalte
    moulin(o) {
      const arm = new THREE.Group(), L = o.r - .5, k = new Forge(), base = new Forge(); for (const d of [-1, 1]) { k.add(tronc(L, d > 0 ? .98 : .68, d > 0 ? .68 : .98), '#7a5137', [0, 0, d * (L / 2 + .3)]); for (let i = 0; i < L / 3.4; i++) k.add(cyl(.12, .3, 1.3, 5), '#6a4630', [i % 2 ? .75 : -.6, .55, d * (2.4 + i * 3.1)], [d * .5, 0, i % 2 ? -.8 : .7]); }
      for (const z of [-1.5, 1.5]) k.add(new THREE.TorusGeometry(1.06, .17, 6, 14), '#3a363d', [0, 0, z]); const geo = k.fin(), p = geo.attributes.position, c = geo.attributes.color, b = geo.attributes.braise; // plus on va vers le bout, plus le bois est brûlé
      for (let i = 0; i < p.count; i++) { const u = min(1, max(0, (abs(p.getZ(i)) / o.r - .3) / .6)); b.setX(i, u); c.setXYZ(i, c.getX(i) * (1 - u * .7), c.getY(i) * (1 - u * .74), c.getZ(i) * (1 - u * .7)); }
      const bar = mesh(geo, bois); bar.position.y = 1.3; arm.add(bar); faisceau(base, 0, -.2, 0, 2.5, .95); base.add(new THREE.ConeGeometry(.75, 1.5, 6), GRIS[2], [0, 2.9, 0]); const g = put(new THREE.Group(), o.s, o.x); g.add(mesh(base.fin()), arm); scene.add(g);
      for (const d of [-1, 1]) { feu.ajoute(arm, 0, 1.55, d * (o.r - .5), 3.5); feu.ajoute(arm, 0, 1.6, d * (o.r - 2), 2.6); if (o.r > 9) feu.ajoute(arm, 0, 1.6, d * o.r * .62, 2); } return arm;
    },
    rouleau: (() => { let geo; return () => mesh(geo ||= new Forge().add(tronc(HALF * 2 - .8, .92, .92, .06).rotateY(PI / 2), '#7d6e68', [], [], 1, 1).fin()); })(),
    // Presses : des idoles de pierre dont les yeux s'allument juste avant de tomber
    presse(p) {
      if (!idole) { const k = new Forge(); k.add(tailler(bloc(9.3, 4.9, 5.2, .55), .16), GRIS[0], [], [], 1, .35); for (const d of [-1, 1]) visage(k, d); for (let i = 0; i < 5; i++) k.add(tailler(bloc(1.5, i % 2 ? .9 : 1.5, 4.4, .25), .12), GRIS[i % 3], [-3.7 + i * 1.85, 2.7, 0]); idole = k.fin(); const c = new Forge(); for (const d of [-3, 3]) for (let i = 0; i < 24; i++) c.add(new THREE.TorusGeometry(.42, .13, 5, 8), '#474249', [d, 3.2 + i * .92, 0], [0, i % 2 * PI / 2, 0], [1, 1.4, 1]); chaines = c.fin(); }
      if (!oeil) { const k = new Forge(); for (const d of [-1, 1]) for (const e of [-1, 1]) k.add(bloc(1.7, .62, .2, .08), '#ffffff', [e * 2.15, .36, d * 3.02], [0, 0, e * .14]); oeil = k.fin(); }
      const m = mesh(idole), eyes = new THREE.Mesh(oeil, yeux.clone()), chain = new THREE.Mesh(chaines, dur); m.add(eyes, chain); m.userData.chaine = chain; m.userData.alerte = u => eyes.material.color.setRGB(.5 + u * 4.5, .1 + u * 1.9, .02 + u * .35); return m;
    },
    portique(s, x, w, posts) { // assez haut pour que la caméra passe dessous
      const k = new Forge(); k.add(tailler(bloc(w, 2.4, 2.6, .5), .2), GRIS[1], [0, 31, 0], [], 1, .3); for (const d of posts) faisceau(k, d, -7, 0, 38, 1.3); scene.add(put(mesh(k.fin()), s, x)); },
    // Marteaux : un rocher en fusion au bout d'une chaîne
    marteau(h) {
      const g = put(new THREE.Group(), h.s), swing = new THREE.Group(), k = new Forge(); swing.position.y = HAMMER.pivot; for (const d of [-1, 1]) faisceau(k, d * (HALF + 3.2), -5, 0, 26, 1.25); g.add(mesh(k.fin())); g.add(mesh(new Forge().add(tronc(HALF * 2 + 9, 1.05, .85).rotateY(PI / 2), '#6b4630', [0, HAMMER.pivot + .4, 0]).fin(), bois));
      if (!maillon) { const c = new Forge(); for (let i = 0; i < 13; i++) c.add(new THREE.TorusGeometry(.5, .15, 5, 9), '#474249', [0, -.6 - i * 1.02, 0], [0, i % 2 * PI / 2, 0], [1, 1.45, 1]); c.add(rock(.07, 3), '#6d5e58', [0, -HAMMER.rope, 0], [], 3, 1); c.add(new THREE.TorusGeometry(2.95, .3, 6, 22), '#474249', [0, -HAMMER.rope, 0], [0, PI / 2, 0]); maillon = c.fin(); }
      swing.add(mesh(maillon)); g.add(swing); scene.add(g); feu.ajoute(swing, 0, -HAMMER.rope + 1.6, 0, 5.4); return swing;
    },
    // Champignons : de petits cratères coiffés d'une bulle de lave
    bulle: (() => { let geo; return () => { if (!geo) { const k = new Forge(); k.add(tailler(new THREE.LatheGeometry([[2.9, 0], [2.45, .8], [1.95, 1.7], [1.75, 2.2], [1.3, 2.1]].map(([x, y]) => new THREE.Vector2(x, y)), 11), .3), GRIS[1], [], [], 1, .9); k.add(new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI / 2), LAVE, [0, 1.85, 0], [], [1.6, 1.75, 1.6], 2); for (let i = 0; i < 5; i++) k.add(rock(.12, 1), GRIS[i % 3], [sin(i * 1.3) * 2.7, .2, cos(i * 1.3) * 2.7], [], rnd(.3, .6)); geo = k.fin(); } return mesh(geo); }; })(),
    dalle: w => ({ geo: new Forge().add(tailler(bloc(w - .3, 1.6, TILE.size - .3, .24), .1), '#ffffff').fin(), mat: dalle, teinte(color, c, k) { const u = min(1, c.t * 2.6); return c.t ? color.setRGB(1 + u * 3, .6 - u * .1, .4) : k ? color.setRGB(.72, .50, .34) : color.setRGB(.56, .385, .27); } }),
    glace: obsidienne,
    // Trampolines : des geysers
    geyser(z, x) {
      const k = new Forge(); k.add(cyl(4, 4.5, .45, 20), NOIR, [0, .22, 0]); k.add(new THREE.CircleGeometry(3.7, 22).rotateX(-PI / 2), LAVE, [0, .5, 0], [], 1, 2); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; k.add(rock(.12, 1), GRIS[i % 3], [sin(a) * 4.2, .3, cos(a) * 4.2], [0, i, 0], [rnd(.9, 1.4), rnd(.55, 1), rnd(.9, 1.3)], .6); }
      const g = put(new THREE.Group(), z.a - 2.8, x); g.add(mesh(k.fin())); scene.add(g); const f = fixe(g, 0, .3, 0, 3.6), f2 = fixe(g, 1.6, .3, .8, 2.4), f3 = fixe(g, -1.7, .3, -.6, 2.6); g.userData.souffle = v => { f.taille = 3.6 + v * 10; f2.taille = 2.4 + v * 5; f3.taille = 2.6 + v * 5; }; return g;
    },
    arche(s, text) {
      const k = new Forge(), g = put(new THREE.Group(), s); for (const d of [-1, 1]) faisceau(k, d * (HALF + 2.8), -4, 0, 27.5, 1.45); k.add(tailler(bloc(HALF * 2 + 8, 6.2, 3, .7), .28), GRIS[0], [0, 21.4, 0], [], 1, .4); g.add(mesh(k.fin())); scene.add(g);
      const map = canvas(1024, 180, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = `italic 800 158px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = '#1b0f0d'; c.strokeText(text, w / 2, 98); const f = c.createLinearGradient(0, 30, 0, 160); f.addColorStop(0, '#fff3c4'); f.addColorStop(.5, '#ffb52b'); f.addColorStop(1, '#ff4d0a'); c.fillStyle = f; c.fillText(text, w / 2, 98); });
      const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }); m.color.setScalar(1.35); for (const d of [0, PI]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(31, 5.45), m); q.position.set(0, 21.4, d ? -1.72 : 1.72); q.rotation.y = d; g.add(q); } for (const d of [-1, 1]) fixe(g, d * (HALF + 2.8), 23.2, 0, 7.5);
    },
    poteau(k) { return k; },
    update() { feu.update(); },
  };
}
