// L'habillage de la Banquise Polaire : plaques de glace, neige, poissons congelés, bonshommes de neige et manchots. Les tailles sont celles des obstacles d'origine.
import * as THREE from 'three';
import { HALF, HAMMER, TILE, DOOR_W, DOOR_COUNT, gapAt } from './circuits.js';
import { cyl, cone, rock, rnd } from './style.js';
import { THEMES } from './mondes.js';
import { matiere, solDe, miroir, courants, Forge, foyer, bloc, tronc, tailler, facettes, profil, plaque, torsade, rayures, chaine, une, enseigne, rangee, semis } from './forge.js';

const { PI, sin, cos, abs, max, min } = Math, GLACE = ['#8fd3ee', '#6fbfe2', '#a9e0f3'], NEIGE = '#f3f8ff', BOIS = '#8a5c3b', ROUGE = '#dc2430', NOIR = '#14181f', ORANGE = '#ff7a1a', FER = '#59636f';

const M = une(() => {
  const lointain = THEMES.banquise.lointain;
  return {
    // Tout ce qui est tourné vers le haut est couvert de neige ; ce qui est bleu est de la glace, éclairée de l'intérieur.
    tout: matiere({ lointain, taille: .11, bosse: .5, flou: 2.4, plus: `
        float gel = smoothstep(.12, .4, vColor.b - vColor.r) * (1. - lisse) * (1. - vif), neige = brut * smoothstep(.42, .7, vNor.y + (rd - .5) * .55); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .79, .90) * (.72 + .5 * rd), neige);`,
      lumiere: 'outgoingLight += vec3(.02, .20, .29) * gel * (1. - neige) * (.35 + .75 * rd); outgoingLight = mix(outgoingLight, autour, gel * (1. - neige) * (.08 + .6 * rasant));' }),
    dalle: matiere({ lointain, taille: .1, bosse: .5, flou: 1.8, plus: `
        float peur = smoothstep(1.02, 2.4, vColor.r), toile = trois(reflets, fp * 2.2 + .07 * rd, fn).r, fente = smoothstep(.3 - peur * .12, .42, toile); diffuseColor.rgb = mix(vec3(.17, .50, .66), vec3(.42, .74, .86), rd) * mix(1., .72, step(.5, vColor.g)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .78, .88), smoothstep(.62, .8, rd + rv * .35) * .8);
        float patte = 0.; if (fn.y > .5) { vec2 c = vLoc.xz; float g = length(c * vec2(1., 1.25) - vec2(0., -.45)) - .8; for (int i = 0; i < 4; i++) { float a = -1.05 + float(i) * .7; g = min(g, length(c - vec2(sin(a) * 1.45, .35 + cos(a) * 1.05)) - .36); } patte = smoothstep(.06, -.06, g); } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.04, .22, .38), patte * .75 + fente * .7);`,
      lumiere: 'outgoingLight += vec3(.01, .12, .18) * rd + peur * (vec3(2.4, .25, .2) * fente + vec3(.9, .08, .1) * patte); outgoingLight = mix(outgoingLight, autour, .06 + .5 * rasant);' }),
    sol: solDe({ rugueux: .7, flou: 1.6, relief: .45, ton: `
        if (genre < 1.5) { vec3 v = cellules(vec2(s, lat) / 6.2); float a = hache(v.yz), b = hache(v.yz + 31.), d = v.x * 6.2, joint = 1. - smoothstep(.05, .13 + px * .6, d + (n1 - .5) * .12), glace = smoothstep(.70, .74, b) * net;
          float raie = .5 + .5 * sin(lat * 8.5 + n2 * 3.), damee = (1. - smoothstep(.12, .5, px)) * (1. - glace); ton = vec3(.52, .60, .72) * (.80 + .34 * n1) * (.93 + .14 * a) * (1. - .13 * raie * damee); ton = mix(ton, mix(vec3(.10, .40, .56), vec3(.36, .70, .84), n1 * 1.25), glace * .88);
          ton = mix(ton, vec3(.03, .22, .36), joint * net); float tas = smoothstep(1.7, .2, bord + (n1 - .5) * 1.6); ton = mix(ton, vec3(.70, .77, .88) * (.8 + .4 * n1), tas); haut = -raie * .06 * damee + smoothstep(0., .4, d) * .22 * net + tas * .3; lueur = vec3(.0, .10, .16) * joint * net; if (vide < 9.) { float r = smoothstep(2.4, .4, vide + (n1 - .5) * 1.5); ton = mix(ton, vec3(.16, .52, .70), r * .8); } }
        else if (genre < 2.5) { float c = texture2D(roche, vec2(s * .11, lat * .02)).r, m = smoothstep(-.35, -.75, lat + (n1 - .5) * .8); ton = mix(vec3(.70, .77, .88), mix(vec3(.05, .27, .42), vec3(.34, .70, .84), c) * (1. + lat * .12), m); lueur = vec3(.0, .07, .11) * m * c; }
        else if (genre < 3.5) { float k = s / 1.2, f = fract(k), a = hache(vec2(floor(k), 5.)), j = 1. - smoothstep(.02, .1 + px, min(f, 1. - f)); ton = mix(vec3(.22, .12, .07), vec3(.38, .23, .13), a) * (.5 + .9 * texture2D(roche, vec2(s * .3, lat * .035 + a)).r) * (1. - .8 * j); ton = mix(ton, vec3(.70, .77, .88), smoothstep(.56, .7, n1 + abs(lat) * .05)); haut = -j * .5; }
        else ton = vec3(.62, .70, .82) * (.75 + .5 * n1);` }),
    patinoire: miroir({ couleur: '#7cc8e6', lointain, force: .8, plus: 'float raye = smoothstep(.62, .74, texture2D(roche, vBande * vec2(5., .5) + .2).r) + smoothstep(.64, .76, texture2D(roche, vBande.yx * vec2(.6, 3.7)).r); diffuseColor.rgb *= .55 + .7 * smoothstep(.2, .45, eclat) + .25 * n1;', lumiere: 'outgoingLight += vec3(.35, .48, .55) * raye * .35;' }),
  };
});

/* ---------- Pièces ---------- */
const alea = une(() => rock(.12, 1));
function poisson(k, L, z, d) { // un poisson congelé de longueur L, la tête vers le bout de la barre
  const at = t => sin(PI * min(1, t * .93 + .07) ** .62) ** .8 * 1.02 + .13, g = new THREE.CylinderGeometry(1, 1, 1, 14, 18, false).rotateX(PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getZ(i), r = p.getX(i) || p.getY(i) ? at(t) : 0; p.setXYZ(i, p.getX(i) * r * .72, p.getY(i) * r, (.5 - t) * L * .84 + L * .08); } g.computeVertexNormals();
  const tour = [0, d > 0 ? 0 : PI, 0], c = [0, 0, z]; k.add(g, (x, y) => (y > .3 ? '#f0431f' : y > -.15 ? '#ff7d3a' : '#ffe6d2'), c, tour, 1, .5);
  const fin = (pts, y, zz, rx = 0) => k.add(plaque(pts, .2, .05).rotateY(-PI / 2), '#d8331a', [0, y, z + d * zz], tour, 1, .5);
  fin([[-L * .5, 1.55], [-L * .36, 0], [-L * .5, -1.35], [-L * .4, 0], [-L * .3, .2], [-L * .3, -.2], [-L * .4, 0]].slice(0, 3).concat([[-L * .28, -.25], [-L * .28, .25]]), 0, 0); fin([[-L * .12, .6], [-L * .02, 1.65], [L * .16, .75]], .1, 0);
  for (const e of [-1, 1]) { const x = e * .56 * d, zz = z + d * L * .37; k.add(new THREE.SphereGeometry(.3, 10, 8), '#ffffff', [e * .5, .32, zz], [], 1, 1); k.add(new THREE.SphereGeometry(.15, 8, 6), NOIR, [e * .72, .32, zz + d * .03], [], 1, 1); }
  k.add(new THREE.TorusGeometry(.32, .11, 6, 12), '#e58b8b', [0, -.05, z + d * (L * .49)], [], [1, 1.2, 1], .5);
}
const blocs = (k, x, y, z, n, l = 2.6) => { let h = y; for (let i = 0; i < n; i++) { const t = 1.9 + (i * 7 % 3) * .45, w = l * (1 - i * .035); k.add(tailler(bloc(w, t, w, .22), .14), GLACE[i % 3], [x + (i % 2 ? .12 : -.1), h + t / 2, z], [0, i * .22, 0]); h += t - .04; } return h; };
const stalactites = (k, w, y, z, n) => { for (let i = 0; i < n; i++) { const h = .8 + (i * 37 % 11) / 11 * 1.7; k.add(facettes(new THREE.ConeGeometry(.24, h, 5)), '#b9e6f6', [-w / 2 + (i + .5) * w / n, y - h / 2, z + (i % 2 ? .5 : -.5)], [PI, i, 0], 1, .5); } };
const lanterne = (k, y) => { k.add(cyl(.5, .62, .25, 8), NOIR, [0, y, 0], [], 1, 1.25); for (let i = 0; i < 4; i++) k.add(cyl(.07, .07, 1.1, 5), NOIR, [cos(i * PI / 2 + .78) * .46, y + .65, sin(i * PI / 2 + .78) * .46], [], 1, 1); k.add(cone(.72, .6, 8), NOIR, [0, y + 1.5, 0], [], 1, 1.25); k.add(new THREE.SphereGeometry(.34, 10, 8), '#ffc05a', [0, y + .62, 0], [], [1, 1.35, 1], 2); };

const glissade = une(() => courants({ lointain: THEMES.banquise.lointain, avant: ['#129a78', '#e2fff4'], arriere: ['#d42a40', '#ffe0e2'] })); // la neige file sur la glace, dans un sens ou dans l'autre

export function habitBanquise({ scene, put, ombre }) {
  const mat = M(), mesh = (geo, m = mat.tout) => ombre(new THREE.Mesh(geo, m)), feu = foyer(scene, 60);
  const flamme = (g, x, y, z, t) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld); feu.ajoute(null, v.x, v.y, v.z, t); };
  const glacon = une(() => { const k = new Forge(); k.add(tailler(bloc(9.3, 4.9, 6, .7), .1), GLACE[1]); for (const d of [-1, 1]) { const z = d * 3.02;
    for (const e of [-1, 1]) { k.add(tailler(bloc(3.3, .9, 1, .2), .1), '#dff3fb', [e * 2.05, 1.62, z], [0, 0, e * .3], 1, .5); k.add(new THREE.SphereGeometry(1, 14, 10), '#ffffff', [e * 2.05, .45, z], [], [1.15, .95, .28], 1); }
    k.add(bloc(5.2, 1.5, .5, .15), '#0c3247', [0, -1.45, z], [], 1, .5); for (let i = 0; i < 6; i++) k.add(facettes(new THREE.ConeGeometry(.42, i % 2 ? .8 : 1.05, 4)), '#eafaff', [-2.2 + i * .88, i % 2 ? -1.85 : -1.15, z + d * .22], [i % 2 ? 0 : PI, .78, 0], 1, 1); }
    for (let i = 0; i < 6; i++) k.add(alea(), NEIGE, [-3.6 + i * 1.45, 2.45, (i % 2 ? 1 : -1) * 1.1], [0, i, 0], [1.5, .6, 1.9]); return k.fin(); });
  const pupilles = une(() => { const k = new Forge(); for (const d of [-1, 1]) for (const e of [-1, 1]) k.add(new THREE.SphereGeometry(.42, 10, 8), '#ffffff', [e * 1.8, .4, d * 3.26], [], [1, 1, .35]); return k.fin(); }), chaines = une(() => { const k = new Forge(); for (const d of [-3, 3]) chaine(k, d, 25, 2.6, FER); return k.fin(); });
  const bonhomme = une(() => { const k = new Forge(), y = -HAMMER.rope; k.add(new THREE.SphereGeometry(2.95, 22, 16), NEIGE, [0, y, 0], [], 1, .5); for (const d of [-1, 1]) { k.add(cone(.55, 2.3, 9), ORANGE, [0, y + .1, d * 3.7], [d * PI / 2, 0, 0], 1, .5);
    for (const e of [-1, 1]) { k.add(new THREE.SphereGeometry(.42, 10, 8), NOIR, [e * 1.05, y + .95, d * 2.6], [], 1, 1); k.add(bloc(1.25, .3, .3, .08), NOIR, [e * 1.1, y + 1.62, d * 2.4], [0, 0, e * .35], 1, 1); } for (let i = 0; i < 6; i++) { const a = -.75 + i * .3; k.add(new THREE.SphereGeometry(.22, 8, 6), NOIR, [sin(a) * 1.75, y - 1.75 + abs(a) * abs(a) * .9, d * 2.45], [], 1, 1); } }
    k.add(cyl(2.7, 2.7, .3, 20), NOIR, [0, y + 2.35, 0], [], 1, 1); k.add(cyl(1.75, 1.85, 2.5, 20), NOIR, [0, y + 3.6, 0], [], 1, 1); k.add(cyl(1.92, 1.92, .65, 20), ROUGE, [0, y + 2.85, 0], [], 1, 1); k.add(cyl(.2, .2, HAMMER.rope - 4.8, 6), '#c49a5e', [0, -(HAMMER.rope - 4.8) / 2, 0], [], 1, .5); return k.fin(); });
  const manchot = une(() => { const k = new Forge(), corps = new THREE.SphereGeometry(1, 40, 30), noir = '#1d2533'; k.add(corps, (x, y, z) => (z < 0 && ((x / .7) ** 2 + ((y + .3) / .62) ** 2 < 1 || ((abs(x) - .27) / .3) ** 2 + ((y - .46) / .27) ** 2 < 1) ? '#f6f9ff' : noir), [0, 2.2, 0], [], [2.35, 2.45, 2.25], 1);
    for (const e of [-1, 1]) { k.add(new THREE.SphereGeometry(1, 10, 8), noir, [e * 2.25, 2.1, .1], [0, 0, e * .5], [.35, 1.35, .75], 1); k.add(new THREE.SphereGeometry(.27, 10, 8), NOIR, [e * .72, 3.35, -1.78], [], 1, 1); k.add(new THREE.SphereGeometry(.09, 6, 5), '#ffffff', [e * .72 - .08, 3.46, -2.02], [], 1, 1); k.add(new THREE.SphereGeometry(1, 10, 6), ORANGE, [e * .95, .16, -1.5], [], [.75, .2, .95], 1); }
    k.add(cone(.42, .95, 8), ORANGE, [0, 2.95, -2.45], [-PI / 2, 0, 0], [1.25, 1, .8], 1); k.add(new THREE.TorusGeometry(2.24, .3, 8, 28), ROUGE, [0, 2.42, 0], [PI / 2 - .12, 0, 0], [1.03, .98, 1], 1); k.add(bloc(.62, 1.35, .26, .1), ROUGE, [1.25, 1.65, -2.02], [.2, .55, .2], 1, 1); return k.fin(); });
  return {
    sol: mat.sol, feu,
    boule: { geo: une(() => new Forge().add(new THREE.SphereGeometry(1, 20, 14), NEIGE, [], [], 1, .5).fin())(), mat: mat.tout },
    bord(parts) { // un muret de blocs de glace, avec une torche de loin en loin
      const geo = new Forge().add(tailler(bloc(1.35, 1.25, 1.5, .18), .1).translate(0, .3, 0), '#ffffff').fin(); const l = rangee({ scene, put, parts, geo, mat: mat.tout, pas: 1.62, grand: 26, libre: s => !gapAt(s - 4) && !gapAt(s + 4), faire: (n, d) => [d ? rnd(.6, .85) : rnd(.75, 1.35), rnd(-.12, .12), GLACE[n % 3]] });
      const k = new Forge(); blocs(k, 0, -.4, 0, 2, 1.7); lanterne(k, 3.05); semis({ scene, put, places: l, y: -.3, geo: k.fin(), mat: mat.tout });
    },
    pilier: () => { const k = new Forge(); for (const [x, z, h, r] of [[0, 0, 90, 2.6], [2.4, 1, 80, 1.9], [-2.2, 1.4, 84, 1.8], [.3, -2.4, 78, 1.9]]) k.add(facettes(new THREE.CylinderGeometry(r, r * 1.5, h, 7, 6)), GLACE[(h | 0) % 3], [x, 45 - h / 2 - 45, z]); return [k.fin(), mat.tout]; },
    moulin(o) { // de gros poissons congelés
      const arm = new THREE.Group(), n = max(1, Math.round(o.r / 8)), L = (o.r - .5) / n, k = new Forge(), base = new Forge(); for (const d of [-1, 1]) for (let i = 0; i < n; i++) poisson(k, L, d * (.45 + L * (i + .5)), d); const bar = mesh(k.fin()); bar.position.y = 1.35; arm.add(bar);
      base.add(tailler(cyl(1.35, 1.9, 2.4, 9), .15), GLACE[1], [0, 1.1, 0]); base.add(new THREE.SphereGeometry(1.45, 14, 8, 0, PI * 2, 0, PI / 2), NEIGE, [0, 2.2, 0], [], [1, .8, 1]); const g = put(new THREE.Group(), o.s, o.x); g.add(mesh(base.fin()), arm); scene.add(g); return arm;
    },
    rouleau: (() => { const geo = une(() => { const g = torsade(HALF * 2 - 1.6, .86, 5, 2), k = new Forge(); k.add(g, rayures(g, ROUGE, '#ffffff'), [], [], 1, 1); for (const d of [-1, 1]) k.add(cyl(1, 1, .8, 20).rotateX(PI / 2), FER, [0, 0, d * (HALF - .8)], [], 1, 1.25); return k.fin().rotateY(PI / 2); }); return () => mesh(geo()); })(),
    presse(p) { const m = mesh(glacon()), yeux = new THREE.Mesh(pupilles(), new THREE.MeshBasicMaterial()), ch = new THREE.Mesh(chaines(), mat.tout); m.add(yeux, ch); m.userData.chaine = ch; m.userData.alerte = u => yeux.material.color.setRGB(.02 + u * 2.4, .1 - u * .05, .2 - u * .15); return m; },
    portique(s, x, w, posts) { const k = new Forge(); k.add(tronc(w, 1.15, 1).rotateY(PI / 2), BOIS, [0, 31, 0]); stalactites(k, w - 3, 30.1, 0, max(6, w / 2.4 | 0)); for (const d of posts) { k.add(tronc(38, 1.05, .9).rotateX(PI / 2), BOIS, [d, 12, 0]); blocs(k, d, -1, 0, 2, 3); } scene.add(put(mesh(k.fin()), s, x)); },
    marteau(h) { // une tête de bonhomme de neige au bout d'une corde
      const g = put(new THREE.Group(), h.s), swing = new THREE.Group(), k = new Forge(); swing.position.y = HAMMER.pivot; for (const d of [-1, 1]) { k.add(tronc(27, 1, .85).rotateX(PI / 2), BOIS, [d * (HALF + 3.2), 8, 0]); blocs(k, d * (HALF + 3.2), -2.5, 0, 2, 3.2); } k.add(tronc(HALF * 2 + 9, 1, .85).rotateY(PI / 2), BOIS, [0, HAMMER.pivot + .4, 0]); stalactites(k, HALF * 2 + 4, HAMMER.pivot - .3, 0, 16); g.add(mesh(k.fin())); swing.add(mesh(bonhomme())); g.add(swing); scene.add(g); return swing;
    },
    bulle: () => mesh(manchot()),
    dalle: w => ({ geo: new Forge().add(tailler(bloc(w - .3, 1.6, TILE.size - .3, .22), .1), '#ffffff').fin(), mat: mat.dalle, teinte(c, q, k) { const u = min(1, q.t * 2.6); return q.t ? c.setRGB(1 + u * 1.6, .4, .4) : c.setRGB(.9, k ? .9 : .3, .9); } }),
    glace: () => mat.patinoire, tapis: sens => glissade()(sens),
    geyser(z, x) { // un trou de pêche d'où jaillit l'eau
      const g = put(new THREE.Group(), z.a - 2.8, x), k = new Forge(); k.add(cyl(3.7, 3.7, .12, 24), '#0b4a70', [0, .14, 0], [], 1, 1); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.add(alea(), GLACE[i % 3], [sin(a) * 4.1, .25, cos(a) * 4.1], [0, i, 0], [rnd(.9, 1.35), rnd(.6, 1), rnd(.9, 1.3)]); } g.add(mesh(k.fin()));
      const jet = new THREE.Mesh(new Forge().add(profil([[1.5, 0], [1, .12], [.85, .5], [1.15, .78], [2.2, .93], [2.5, .97], [1.6, 1], [0, .98]], 18), (px, py) => (py > .8 ? '#f4fcff' : '#8fdcf6'), [], [], 1, .5).fin(), mat.tout); jet.position.y = .1; g.add(jet); scene.add(g); g.userData.souffle = v => { const t = performance.now() / 1000; jet.scale.set(.62 + v * .5 + sin(t * 7 + x) * .04, 1.1 + v * 9 + sin(t * 9 + x) * .16, .62 + v * .5 + cos(t * 8 + x) * .04); }; g.userData.souffle(0); return g;
    },
    arche(s, texte) {
      const g = put(new THREE.Group(), s), k = new Forge(); for (const d of [-1, 1]) blocs(k, d * (HALF + 2.8), -3, 0, 12, 3.7); k.add(tailler(bloc(HALF * 2 + 8, 6, 3, .55), .16), GLACE[1], [0, 21.4, 0]); for (let i = 0; i < 12; i++) k.add(alea(), NEIGE, [-19 + i * 3.45, 24.4, 0], [0, i, 0], [2.3, .75, 1.6]); stalactites(k, HALF * 2 + 6, 18.4, 0, 20); g.add(mesh(k.fin()), enseigne(texte, { couleurs: ['#ffffff', '#e8f8ff', '#ffd9d9'], contour: '#0a2f52', y: 21.4, z: 1.66 })); scene.add(g); for (const d of [-1, 1]) flamme(g, d * (HALF + 2.8), 21.5, 2.3, 4.5); return g;
    },
    porte: {
      cadre: () => mesh(cadreGlace()),
      battant: c => { const k = new Forge(); for (let i = 0; i < 4; i++) k.add(bloc(1.12, 7.2, .42, .07), c, [-1.75 + i * 1.165, 3.65, 0], [], 1, .5); for (const y of [1.3, 6]) k.add(bloc(4.6, .55, .62, .08), '#ffffff', [0, y, 0], [], 1, 1); k.add(new THREE.SphereGeometry(.36, 12, 8), '#ffd76a', [-1.45, 3.5, -.45], [], 1, 1.25); return mesh(k.fin()); },
    },
    gant: { // une grosse moufle qui sort d'un tas de neige
      poing: () => mesh(moufle()), bras: () => mesh(manche()), boite: () => mesh(tas()),
    },
    ventilo() { // un canon à neige
      const g = new THREE.Group(), k = new Forge(), b = new Forge(); k.add(profil([[4.5, -1.5], [5.2, -1.2], [5.5, .4], [5.1, 1.5], [4.7, 1.4], [4.9, .3], [4.5, -1.5]], 26).rotateZ(PI / 2), '#ffb81c', [0, 5, 0], [], 1, 1); k.add(new THREE.TorusGeometry(5.1, .22, 6, 28), '#ffffff', [-1.5, 5, 0], [0, PI / 2, 0], 1, 1); for (const e of [-1, 1]) k.add(cyl(.35, .45, 9, 8), FER, [0, -3.4, e * 3.4], [e * .16, 0, 0], 1, 1.25); k.add(tailler(cyl(4.6, 6, 5, 9), .4), GLACE[0], [0, -7, 0]);
      for (let i = 0; i < 4; i++) b.add(bloc(.24, 1.8, 4, .06), '#2f6fb0', [0, sin(i * PI / 2) * 2.4, cos(i * PI / 2) * 2.4], [-i * PI / 2, .35, 0], 1, 1); b.add(new THREE.SphereGeometry(1, 12, 8), ROUGE, [], [], 1, 1); g.add(mesh(k.fin())); const pales = mesh(b.fin()); pales.position.y = 5; g.add(pales); return [g, pales];
    },
    update() { feu.update(); },
  };
}
const cadreGlace = une(() => { const k = new Forge(); k.add(tailler(bloc(HALF * 2 + 2.4, 1.9, 1.9, .25), .1), GLACE[1], [0, 8.4, 0]); for (let i = 0; i <= DOOR_COUNT; i++) for (let j = 0; j < 4; j++) k.add(tailler(bloc(1.05, 1.95, 1.6, .16), .08), GLACE[(i + j) % 3], [-HALF + i * DOOR_W, .95 + j * 1.88, 0]); for (let i = 0; i < 13; i++) k.add(alea(), NEIGE, [-17 + i * 2.85, 9.25, 0], [0, i, 0], [1.9, .45, 1.1]); return k.fin(); });
const moufle = une(() => { const k = new Forge(); k.add(new THREE.SphereGeometry(1, 20, 14), (x, y) => (abs((y * 3) % 1) < .22 ? '#ffffff' : ROUGE), [-1.4, 3, 0], [], [3, 2.5, 2.6], .5); k.add(new THREE.SphereGeometry(1, 14, 10), ROUGE, [-1.1, 4.2, -2], [.5, 0, .5], [1.75, 1.1, 1], .5); k.add(new THREE.TorusGeometry(1.85, .75, 10, 20), NEIGE, [1.7, 3, 0], [0, PI / 2, 0], 1, .5); return k.fin(); });
const manche = une(() => { const k = new Forge(); for (let i = 0; i < 10; i++) k.add(cyl(.95, .95, .1, 14).rotateZ(PI / 2), i % 2 ? '#ffffff' : ROUGE, [-.45 + i * .1, 0, 0], [], 1, 1); return k.fin(); });
const tas = une(() => { const k = new Forge(); k.add(tailler(new THREE.SphereGeometry(1, 14, 9, 0, PI * 2, 0, PI / 2), .06), NEIGE, [0, -.5, 0], [], [4.2, 7.2, 5]); k.add(new THREE.TorusGeometry(1.9, .55, 8, 18), GLACE[0], [-3, 3, 0], [0, PI / 2, 0], [1, 1, 1.4], .5); k.add(cyl(1.7, 1.7, .4, 18).rotateZ(PI / 2), '#0a2233', [-3.3, 3, 0], [], 1, .5); return k.fin(); });
