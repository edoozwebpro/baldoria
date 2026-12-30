// Le vestiaire : les chapeaux et les pelages que l'on gagne en soutenant la chaîne. Rien ici ne change la course.
import * as THREE from 'three';
import { Forge, une, profil, plaque, peindre } from './forge.js';
import { toon, matiereChat } from './style.js';

const { sin, cos, abs, PI } = Math, TOUR = PI * 2;
// Les noms à écrire dans le chat, avec quelques façons de les dire.
export const CHAPEAUX = { cowboy: /cow ?boy|western/, pirate: /pirate/, sorcier: /sorcier|magicien|wizard|\bmage\b/, viking: /viking/, chef: /\bchef|toque|cuisinier/, helice: /helice|propeller/, casquette: /casquette|\bcap\b/, fleurs: /fleur|flower/ };
export const PELAGES = { tigre: /tigre|tiger/, leopard: /leopard|jaguar/, galaxie: /galaxi|galaxy|espace/, arcenciel: /arc ?en ?ciel|rainbow/, or: /\bor\b|\bdore\b|\bgold/ };
export const TRACES = { etoiles: /etoile|\bstars?\b/, coeurs: /coeur|heart|\blove\b|\bamour/, eclairs: /eclair|foudre/ };
export const NOMS_VESTIAIRE = { cowboy: 'chapeau de cowboy', pirate: 'chapeau de pirate', sorcier: 'chapeau de sorcier', viking: 'casque de viking', chef: 'toque de chef', casquette: 'casquette', fleurs: 'couronne de fleurs', helice: 'casquette à hélice', tigre: 'pelage tigre', leopard: 'pelage léopard', galaxie: 'pelage galaxie', arcenciel: 'pelage arc-en-ciel', or: 'pelage en or' };
export const trouver = (liste, texte) => { const t = ' ' + texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z]+/g, ' ') + ' '; return Object.keys(liste).find(k => liste[k].test(t)); };
export const auHasard = (liste, sauf) => { const l = Object.keys(liste).filter(k => k !== sauf); return l[Math.floor(Math.random() * l.length)]; };

/* ---------- Les chapeaux : modelés à la taille de la tête, les oreilles passent à travers ---------- */
const boule = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), dome = (r, n = 22) => new THREE.SphereGeometry(r, n, 9, 0, TOUR, 0, PI / 2);
const plier = (geo, f) => { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { f(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; };
const corne = (points, rayon, n = 14) => { // un tube qui s'affine jusqu'à la pointe
  const c = new THREE.CatmullRomCurve3(points.map(q => new THREE.Vector3(...q))), g = new THREE.TubeGeometry(c, n, 1, 10), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n); for (let j = 0; j <= 10; j++) { const k = i * 11 + j; v.fromBufferAttribute(p, k).sub(o).multiplyScalar(rayon * (1 - (i / n) ** 1.4 * .96)).add(o); p.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); return g;
};
const etoile5 = r => { const l = []; for (let i = 0; i < 10; i++) { const a = i * PI / 5, k = i % 2 ? r * .45 : r; l.push([sin(a) * k, cos(a) * k]); } return plaque(l, .08, .02); };
const patte = (f, z, y, k, couleur) => { for (const [x, h, a, b] of [[0, -.12, .3, .24], [-.33, .16, .13, .17], [-.12, .36, .13, .17], [.12, .36, .13, .17], [.33, .16, .13, .17]]) f.add(boule(1, 10), couleur, [x * k, y + h * k, z], [], [a * k, b * k, .06]); };
const MODELES = {
  cowboy(f) { // bords relevés sur les côtés, calotte pincée, étoile de shérif
    const cuir = '#8f4d22'; f.add(plier(profil([[.6, 0], [1.2, -.03], [1.72, 0], [1.8, .06], [1.7, .1], [1.2, .08], [.6, .1]], 36), v => { v.y += .26 * (v.x / 1.8) ** 2 * abs(v.x / 1.8) * 2 - .12 * (v.z / 1.8) ** 2; v.x *= .94; }), cuir, [0, 4.72, 0]);
    f.add(plier(profil([[.98, 0], [.96, .5], [.86, .95], [.6, 1.12], [0, 1.02]], 28), v => { if (v.y > .5) { const k = (v.y - .5) / .6; v.x *= 1 - .3 * k; if (abs(v.x) < .3) v.y -= .2 * k; } }), cuir, [0, 4.74, 0]); f.add(new THREE.CylinderGeometry(.995, 1.01, .22, 28, 1, true), '#3a1a0c', [0, 4.92, 0]); f.add(etoile5(.27), '#ffc928', [0, 4.95, .98]);
  },
  pirate(f) { // le bicorne, galon doré et patte de chat à la place du crâne
    const forme = k => { const l = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * PI; l.push([-cos(a) * 1.75 * k, sin(a) ** .8 * 1.12 * k + (abs(cos(a)) ** 3) * .32]); } for (let i = 1; i < 10; i++) { const u = i / 10 * 2 - 1; l.push([-u * 1.75 * k, .32 * abs(u) ** 3 - .06]); } return l; };
    for (const d of [1, -1]) { f.add(plaque(forme(1.06), .16, .03), '#ffc928', [0, 4.62, d * .5 - .08], [d * -.2, 0, 0]); f.add(plaque(forme(.98), .26, .05), '#25212e', [0, 4.65, d * .53 - .13], [d * -.2, 0, 0]); } f.add(dome(.92), '#25212e', [0, 4.62, 0], [], [1, .8, .7]); patte(f, .62, 5.12, 1.05, '#f6f0e2');
  },
  sorcier(f) { // un cône tordu, semé d'étoiles
    const tissu = '#4a2fc0', tordre = v => { const k = Math.max(0, v.y) / 2.5; v.x += k * k * .75; v.z -= k * k * .35; v.y -= k ** 3 * .35; }; f.add(plier(profil([[.6, 0], [1.3, -.05], [1.74, -.02], [1.72, .06], [1.2, .08], [.6, .1]], 34), v => { v.y += sin(Math.atan2(v.z, v.x) * 3) * .09 * Math.hypot(v.x, v.z); }), tissu, [0, 4.74, 0]);
    f.add(plier(profil([[1.02, 0], [.9, .4], [.72, .95], [.5, 1.5], [.26, 2.05], [.07, 2.5], [0, 2.55]], 26), tordre), tissu, [0, 4.76, 0]); f.add(new THREE.CylinderGeometry(.99, 1.04, .24, 26, 1, true), '#ffc928', [0, 4.9, 0]);
    for (const [a, h, r] of [[.3, .62, .2], [1.7, .85, .17], [-1.1, .75, .19], [2.9, .6, .21], [-2.4, 1.1, .15], [.7, 1.25, .14], [-.3, 1.2, .12]]) { const v = new THREE.Vector3(sin(a), 0, cos(a)).multiplyScalar(.99 - h * .33); v.y = h; tordre(v); f.add(etoile5(r), '#ffe27a', [v.x, 4.76 + v.y, v.z], [-.3, a, 0]); } f.add(boule(.13), '#ffc928', [.76, 6.96, -.36]);
  },
  viking(f) { // casque en fer, deux cornes
    f.add(dome(1.14), '#aeb9c9', [0, 4.52, 0], [], [1.04, .92, .94]); f.add(new THREE.TorusGeometry(1.14, .13, 8, 30), '#c9862f', [0, 4.6, 0], [PI / 2, 0, 0], [1.04, .94, 1]); for (const r of [0, PI / 2]) f.add(new THREE.TorusGeometry(1.13, .085, 6, 16, PI), '#c9862f', [0, 4.52, 0], [0, r, 0], [r ? .94 : 1.04, .94, 1]); f.add(boule(.17), '#ffc928', [0, 5.6, 0]);
    for (const d of [1, -1]) { const q = [[.95, 4.92, .1], [1.5, 4.98, .12], [1.98, 5.32, .14], [2.08, 5.98, .1]].map(([x, y, z]) => [x * d, y, z]); f.add(corne(q, .34), (x, y) => y > 5.72 ? '#5b3d26' : '#f6ead0'); f.add(new THREE.TorusGeometry(.33, .1, 7, 16), '#c9862f', [d * 1.16, 4.93, .1], [0, PI / 2, 0]); }
  },
  chef(f) { // la toque, bien gonflée
    f.add(profil([[.86, 0], [.9, .06], [.86, .62], [.8, .7]], 28), '#ffffff', [0, 4.68, 0]); f.add(new THREE.TorusGeometry(.88, .07, 6, 28), '#dfe6f2', [0, 4.72, 0], [PI / 2, 0, 0]); for (let i = 0; i < 7; i++) { const a = i / 7 * TOUR; f.add(boule(.52), '#ffffff', [sin(a) * .66, 5.58, cos(a) * .66], [], [1, .92, 1]); } f.add(boule(.78), '#ffffff', [0, 5.74, 0], [], [1, .72, 1]);
  },
  casquette(f) { // portée à l'envers : on voit son visage de face, et la visière de dos
    const nuit = '#262238', jaune = '#ffd21f', cotes = (x, y, z) => Math.floor((Math.atan2(x, z) / TOUR + 1 + 1 / 12) * 6) % 2 ? nuit : jaune; f.add(...peindre(dome(1.14, 24), cotes), [0, 4.5, 0], [], [1.05, .88, .98]); f.add(boule(.14), jaune, [0, 5.51, 0]); f.add(plier(new THREE.CylinderGeometry(1.08, 1.08, .12, 28, 1, false, PI / 2, PI), v => { v.z *= 1.15; v.y -= (v.x / 1.1) ** 2 * .2; }), jaune, [0, 4.6, -.86], [-.2, 0, 0]);
    f.add(new THREE.TorusGeometry(1.14, .07, 6, 28), nuit, [0, 4.55, 0], [PI / 2, 0, 0], [1.05, .98, 1]);
  },
  fleurs(f) { // une couronne de marguerites et de feuilles
    const c = ['#ff6fae', '#ffffff', '#ffd23c', '#ff9a3c', '#c48bff']; for (let i = 0; i < 10; i++) { const a = i / 10 * TOUR, x = sin(a) * 1.16, z = cos(a) * .98, y = 4.74 + (i % 2) * .08, t = [PI / 2 - .75, a, 0], q = new THREE.Euler(PI / 2 - .75, a, 0, 'YXZ'); for (let p = 0; p < 5; p++) { const b = p / 5 * TOUR, v = new THREE.Vector3(cos(b) * .2, .02, sin(b) * .2).applyEuler(q); f.add(boule(.17, 8), c[i % 5], [x + v.x, y + v.y, z + v.z], t, [1, .5, 1]); } const m = new THREE.Vector3(0, .08, 0).applyEuler(q); f.add(boule(.13, 8), i % 5 === 2 ? '#ff7a1f' : '#ffc928', [x + m.x, y + m.y, z + m.z]); const g = a + PI / 10; f.add(boule(.2, 8), '#3fae4c', [sin(g) * 1.17, 4.68, cos(g) * .99], [0, g, .5], [1, .5, .35]); }
  },
  helice(f) { // les couleurs d'un ballon de plage ; l'hélice tourne à part
    const c = ['#ff4b3e', '#ffd21f', '#22b8ff', '#35c759']; f.add(...peindre(dome(1.1, 24), (x, y, z) => c[Math.floor((Math.atan2(x, z) / TOUR + 1) * 8) % 4]), [0, 4.52, 0], [], [1.04, .9, .96]); f.add(new THREE.TorusGeometry(1.1, .1, 7, 28), '#2f6bff', [0, 4.58, 0], [PI / 2, 0, 0], [1.05, .96, 1]); f.add(new THREE.CylinderGeometry(.06, .08, .5, 8), '#8f98a8', [0, 5.68, 0]); f.add(boule(.13), '#ff4b3e', [0, 5.98, 0]);
  },
};
export const HAUT = { cowboy: .25, pirate: .4, sorcier: 1.35, viking: .55, chef: .8, casquette: 0, fleurs: 0, helice: .45 }; // de combien il faut remonter le pseudo
const peinte = une(() => toon({ vertexColors: true })), formes = {}, modele = nom => formes[nom] ||= (() => { const f = new Forge(); MODELES[nom](f); return f.fin().translate(0, -2.85, 0); })();
const pales = une(() => { const f = new Forge(); for (const d of [0, PI]) f.add(boule(1, 12), d ? '#ffd21f' : '#ff4b3e', [cos(d) * .52, 0, 0], [d ? .5 : -.5, 0, 0], [.5, .045, .17]); return f.fin(); });
export function mettreChapeau(char, nom) {
  const m = new THREE.Mesh(modele(nom), peinte()); m.castShadow = true; m.frustumCulled = false; char.bones.head.add(m); let tour = null; if (nom === 'helice') { tour = new THREE.Mesh(pales(), peinte()); tour.position.y = 5.92 - 2.85; m.add(tour); }
  return { nom, haut: HAUT[nom], bouger(dt, vitesse) { if (tour) tour.rotation.y += dt * (3 + vitesse * 1.6); }, detail(pres) { m.castShadow = pres; if (tour) tour.visible = pres; }, ranger() { m.removeFromParent(); } };
}

/* ---------- Les pelages : peints par calcul, d'après la forme du chat au repos (pieds à 0, oreilles à 5,5) ---------- */
const BRUIT = `varying vec3 vPeau; float hp(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float np(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hp(i), hp(i + vec3(1, 0, 0)), f.x), mix(hp(i + vec3(0, 1, 0)), hp(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hp(i + vec3(0, 0, 1)), hp(i + vec3(1, 0, 1)), f.x), mix(hp(i + vec3(0, 1, 1)), hp(i + vec3(1)), f.x), f.y), f.z); }
  vec2 cel(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., n = 0.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z), o = vec3(hp(i + g), hp(i + g + 31.), hp(i + g + 57.)), r = g + o * .8 + .1 - f; float d = dot(r, r); if (d < a) { a = d; n = hp(i + g + 11.); } } return vec2(sqrt(a), n); }`;
const COULEURS = {
  tigre: { teinte: true, color: `vec3 p = vPeau; float o = sin(p.y * 5.4 - abs(p.x) * 2.1 + (np(p * 1.6) - .5) * 4.6), l = .28 + .3 * np(p * 2.3 + 7.); float t = smoothstep(l, l + .12, o) * smoothstep(1.15, .5, p.z - abs(p.x) * .5); diffuseColor.rgb = mix(diffuseColor.rgb * 1.05, diffuseColor.rgb * .1 + vec3(.012, .008, .012), t);` },
  leopard: { teinte: true, color: `vec3 p = vPeau * vec3(2.1, 1.9, 2.1); vec2 c = cel(p + (np(vPeau * 4.) - .5) * .35); float r = .3 + c.y * .1, d = smoothstep(r + .07, r, c.x), i = smoothstep(r - .1, r - .17, c.x) * step(.28, c.y); vec3 b = diffuseColor.rgb; diffuseColor.rgb = mix(b * 1.08, b * .12 + vec3(.012, .006, .004), d); diffuseColor.rgb = mix(diffuseColor.rgb, b * .55, i);` },
  galaxie: { teinte: true, color: `vec3 p = vPeau; float n = np(p * 1.1 + vec3(time * .05, 0., 3.)) * .6 + np(p * 2.7 - time * .04) * .4, m = np(p * 1.5 + 9.); vec3 b = diffuseColor.rgb, nuit = mix(vec3(.012, .01, .06), vec3(.1, .03, .28), smoothstep(.25, .7, n)); nuit = mix(nuit, b * .75 + vec3(.05, .0, .1), smoothstep(.52, .8, n) * .85); nuit = mix(nuit, vec3(.02, .3, .5), smoothstep(.62, .85, m) * .5); diffuseColor.rgb = nuit;`,
    light: `{ vec2 c = cel(vPeau * 4.6); float e = smoothstep(.2, .03, c.x) * step(.45, c.y), s = .55 + .45 * sin(time * (2. + c.y * 5.) + c.y * 40.); outgoingLight += mix(vec3(1., .92, .75), vec3(.6, .85, 1.), fract(c.y * 7.)) * e * s * 1.5; vec2 k = cel(vPeau * 9. + 5.); outgoingLight += vec3(.8, .85, 1.) * smoothstep(.17, .04, k.x) * step(.55, k.y) * .7; }` },
  arcenciel: { color: `float h = fract(vPeau.y * .21 + vPeau.z * .06 - time * .13); vec3 c = clamp(abs(fract(h + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.); c = c * c * (3. - 2. * c); diffuseColor.rgb = mix(c, vec3(1.), .06) * vec3(1., .82, 1.);` },
  or: { color: `diffuseColor.rgb = vec3(1., .5, .03);`, light: `{ vec3 r = reflect(normalize(vViewPosition) * -1., normal); float h = r.y * .5 + .5 + .06 * sin(r.x * 5. + vPeau.y); vec3 o = mix(vec3(.16, .045, .0), vec3(.62, .25, .01), smoothstep(.05, .34, h)); o = mix(o, vec3(1., .55, .05), smoothstep(.34, .5, h)); o = mix(o, vec3(.42, .16, .0), smoothstep(.5, .54, h) * (1. - smoothstep(.54, .72, h)) * .85); o = mix(o, vec3(1.3, .95, .3), smoothstep(.7, .86, h)); o = mix(o, vec3(1.7, 1.5, .95), smoothstep(.9, .97, h)); float b = fract(vPeau.y * .13 + vPeau.x * .07 - time * .3); o += vec3(1.1, .9, .45) * smoothstep(.045, .0, abs(b - .5)); outgoingLight = mix(outgoingLight, o * (.62 + .38 * clamp(dot(outgoingLight, vec3(.6)), 0., 1.4)), .94); }` },
};
const poils = new Map();
export function pelage(nom, couleur) {
  const { teinte, color, light = '' } = COULEURS[nom], cle = nom + (teinte ? couleur : ''); if (!poils.has(cle)) poils.set(cle, matiereChat({ color: teinte ? couleur : '#ffffff' }, { vhead: 'varying vec3 vPeau;', vertex: 'vPeau = position;', head: BRUIT, color, light })); return poils.get(cle);
}
