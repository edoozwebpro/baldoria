// La forge : pierre taillée, bois brûlé, lave et flammes, pour habiller les obstacles aux couleurs d'un monde.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { eau, water, toon, canvas, FONT, rnd } from './style.js';
import { T } from './images.js';
import { panorama, PANO_GLSL } from './nature.js';

const { sin, cos, PI, max, min, abs, floor } = Math, O = new THREE.Object3D(), V = new THREE.Vector3();
export const LAVE = new THREE.Color(4, 1, 1); // cette « couleur » devient de la lave liquide

/* ---------- Petits bouts de calcul partagés ---------- */
export const OUTILS = `uniform sampler2D roche, lave;
  vec4 trois(sampler2D t, vec3 p, vec3 n){ return texture2D(t, p.zy) * n.x + texture2D(t, p.xz) * n.y + texture2D(t, p.xy) * n.z; }
  vec4 trois(sampler2D t, vec3 p, vec3 n, float flou){ return texture2D(t, p.zy, flou) * n.x + texture2D(t, p.xz, flou) * n.y + texture2D(t, p.xy, flou) * n.z; }
  vec3 creux(vec3 n, vec3 p, vec2 dh){ vec3 a = dFdx(p), b = dFdy(p), c = cross(b, n), d = cross(n, a); float k = dot(a, c); return normalize(abs(k) * n - sign(k) * (dh.x * c + dh.y * d) + vec3(1e-6)); }
  float hache(vec2 p){ return fract(sin(dot(floor(p * 2. + .5), vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 hexa(vec2 p){ const vec2 r = vec2(1., 1.7320508), h = r * .5; vec2 a = mod(p, r) - h, b = mod(p - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b, q = abs(g); return vec3(.5 - max(dot(q, vec2(.5, .8660254)), q.x), p - g); }`;
export const FORGE = { roche: { value: T.roche }, lave: { value: T.lave } };

// Une matière taillée. « braise » (dans la forme) : 0 pierre froide, jusqu'à 1 fissures de lave, 2 lave liquide.
export function pierre({ etire = [1, 1, 1], taille = .16, bosse = .5, rugueux = .85, lueur = 0, seuil = [.33, .5], plus = '', feu = '' } = {}) {
  return water(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugueux }), { force: .4, uniforms: FORGE, head: `varying float vBraise; varying vec3 vLoc, vNor;\n${OUTILS}`,
    vhead: 'attribute float braise; varying float vBraise; varying vec3 vLoc, vNor;', vertex: 'vBraise = braise; vLoc = position; vNor = normal;',
    color: `vec3 fn = abs(normalize(vNor + vec3(1e-5))); fn *= fn * fn; fn /= fn.x + fn.y + fn.z; vec3 fp = vLoc * vec3(${etire.map(x => x.toFixed(3))}) * ${taille.toFixed(3)};
      float rd = trois(roche, fp, fn).r, rv = trois(roche, fp * .23 + .3, fn).r, toile = trois(reflets, fp * 1.3 + .07 * rd, fn).r;
      float fondu = max(step(1.5, vBraise), smoothstep(1.15, 2.6, vColor.r)), fente = smoothstep(${seuil[0].toFixed(2)}, ${seuil[1].toFixed(2)}, toile) * min(vBraise, 1.);
      diffuseColor.rgb *= (.4 + 1.05 * rd) * (.72 + .55 * rv) * (1. - .8 * smoothstep(.16, .34, toile) * min(vBraise, 1.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .03, .02), fondu); ${plus}`,
    // le creux est lu à côté (un pixel, ou deux points de la photo si elle est agrandie), et non déduit par blocs de 2 × 2 : pas de petits carrés de près
    normal: `{ float pas = length(fwidth(vLoc)); bool px = fn.x >= fn.y && fn.x >= fn.z, py = !px && fn.y >= fn.z; vec3 ex = dFdx(fp), ey = dFdy(fp);
      vec2 q = px ? fp.zy : py ? fp.xz : fp.xy, qx = px ? ex.zy : py ? ex.xz : ex.xy, qy = px ? ey.zy : py ? ey.xz : ey.xy; float cote = float(textureSize(roche, 0).x), kx = max(1., 2.5 / (length(qx) * cote + 1e-6)), ky = max(1., 2.5 / (length(qy) * cote + 1e-6)); vec2 gx = qx * max(kx, 1.6), gy = qy * max(ky, 1.6); float g0 = textureGrad(roche, q, gx, gy).r;
      vec2 dh = (vec2(textureGrad(roche, q + qx * kx, gx, gy).r, textureGrad(roche, q + qy * ky, gx, gy).r) - g0) / vec2(kx, ky) + .5 * vec2(dFdx(rv), dFdy(rv)); normal = creux(normal, -vViewPosition, dh * ${(bosse * .45).toFixed(3)} * clamp(1.3 - pas * 3., 0., 1.)); }`,
    light: `float pouls = .84 + .16 * sin(time * 1.9 + vWater.x * .4 + vWater.z * .23);
      outgoingLight += vec3(3.3, .92, .12) * fente * pouls;${lueur ? ` outgoingLight += diffuseColor.rgb * vec3(5., 1.35, .22) * ${lueur.toFixed(2)} * exp(-max(vLoc.y, 0.) * 1.5);` : ''}
      if (fondu > 0.) { vec3 chaud = trois(lave, fp * .8 + time * vec3(.012, -.03, .02), fn).rgb; outgoingLight = mix(outgoingLight, (chaud * vec3(2.1, 1.6, .8) + vec3(.55, .13, 0.) + vec3(1.2, .7, .15) * smoothstep(.3, .6, toile)) * pouls, fondu); } ${feu}` });
}

/* ---------- La matière des autres mondes ---------- */
// Une seule matière habille tous les obstacles d'un monde. « braise » (dans la forme) dit laquelle : 0 le grain du monde, .5 pareil sans ce que « plus » dépose dessus (neige, mousse…), 1 laqué, 1.25 métal, 2 lumineux.
const GENRES = `float vif = step(1.5, vGenre), lisse = step(.75, vGenre) * (1. - vif), metal = step(1.1, vGenre) * (1. - vif), brut = 1. - step(.25, vGenre);`;
const ENTETE = { vhead: 'attribute float braise; varying float vGenre; varying vec3 vLoc, vNor;', vertex: 'vGenre = braise; vLoc = position; vNor = normal;' };
export function matiere({ etire = [1, 1, 1], taille = .16, bosse = .4, flou = 0, rugueux = .85, ciel = ['#20304a', '#9fc0e0'], lointain, reflet = .7, eclat = 1.5, force = .5, contraste = 1, plus = '', lumiere = '', head = '', options = {} } = {}) {
  return water(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugueux, ...options }), { force, uniforms: { ...FORGE, cielBas: { value: new THREE.Color(ciel[0]) }, cielHaut: { value: new THREE.Color(ciel[1]) }, ...lointain && panorama(lointain) }, ...ENTETE,
    head: `varying float vGenre; varying vec3 vLoc, vNor; uniform vec3 cielBas, cielHaut;\n${OUTILS}\n${lointain ? PANO_GLSL : ''}\n${head}`,
    color: `${GENRES} vec3 fn = abs(normalize(vNor + vec3(1e-5))); fn *= fn * fn; fn /= fn.x + fn.y + fn.z; vec3 fp = vLoc * vec3(${etire.map(x => x.toFixed(3))}) * ${taille.toFixed(3)};
      float rd = trois(roche, fp, fn, ${flou.toFixed(1)}).r, rv = trois(roche, fp * .23 + .3, fn).r; diffuseColor.rgb *= mix(mix(1., (.45 + .95 * rd) * (.74 + .5 * rv), ${contraste.toFixed(2)}), .88 + .24 * rv, max(lisse, vif)); ${plus}`,
    normal: `{ float pas = length(fwidth(vLoc)); vec2 dh = vec2(dFdx(rd), dFdy(rd)) + .5 * vec2(dFdx(rv), dFdy(rv)); normal = creux(normal, -vViewPosition, dh * ${(bosse * .45).toFixed(3)} * (1. - lisse) * (1. - vif) * clamp(1.3 - pas * 3., 0., 1.)); roughnessFactor = mix(roughnessFactor, .26, lisse); }`,
    light: `{ vec3 vers = normalize(vWater - cameraPosition), nm = inverseTransformDirection(normal, viewMatrix), rf = reflect(vers, nm); float rasant = pow(1. - clamp(dot(-vers, nm), 0., 1.), 4.);
      vec3 autour = ${lointain ? 'pano(normalize(vec3(rf.x, abs(rf.y) + .03, rf.z)))' : 'mix(cielBas, cielHaut, smoothstep(-.35, .75, rf.y))'}; outgoingLight = mix(outgoingLight, mix(autour, autour * diffuseColor.rgb * 2.6 + diffuseColor.rgb * .25, metal), lisse * mix(.05 + .75 * rasant, .62, metal) * ${reflet.toFixed(2)});
      ${lumiere} outgoingLight = mix(outgoingLight, vColor.rgb * ${eclat.toFixed(2)}, vif); }` });
}
// La même idée en bande dessinée : aplats, et ce qui brille reste brillant.
export const matiereBD = (plus = '') => toon({ vertexColors: true }, { ...ENTETE, head: `varying float vGenre; varying vec3 vLoc, vNor;\n${OUTILS}`, uniforms: FORGE, color: plus, light: 'outgoingLight = mix(outgoingLight, vColor.rgb * 1.08, step(1.5, vGenre));' });

// Le sol d'un monde. « ton » reçoit s (distance), lat (côté, ou hauteur sur les flancs), genre (0 piste, 1 fourche, 2 flancs, 3 passerelle, 4 bordure), bord et remplit ton, haut (relief) et lueur.
const CARREAUX = `
  vec3 cellules(vec2 p){ vec2 n = floor(p), f = fract(p), mg, mr; float md = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = .5 + .36 * sin(6.2831 * vec2(hache(n + g), hache(n + g + 17.))), r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
    md = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = mg + vec2(float(i), float(j)), o = .5 + .36 * sin(6.2831 * vec2(hache(n + g), hache(n + g + 17.))), r = g + o - f; if (dot(mr - r, mr - r) > 1e-4) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); } return vec3(md, n + mg); }
  vec4 briques(vec2 p, vec2 t){ p /= t; p.x += .5 * mod(floor(p.y), 2.); vec2 f = fract(p), e = min(f, 1. - f) * t; return vec4(min(e.x, e.y), floor(p), 0.); }`; // distance au joint, puis numéro du carreau
export function solDe({ ton, lumiere = '', rugueux = .8, force = .5, relief = .55, flou = 0, uniforms = {}, head = '', bd = false }) {
  const o = { force, uniforms: { ...FORGE, ...uniforms }, vhead: 'attribute vec4 piste; varying vec4 vPiste;', vertex: 'vPiste = piste;', head: `varying vec4 vPiste;\n${OUTILS}\n${CARREAUX}\n${head}`,
    color: `float s = vPiste.x, lat = vPiste.y, genre = vPiste.z, px = length(fwidth(vPiste.xy)), haut = 0., net = 1. - smoothstep(.5, 1.9, px), bord = genre < .5 ? 17. - abs(lat) : genre < 1.5 ? min(17. - abs(lat), abs(lat) - 1.5) : 9., vide = vPiste.w; vec3 ton = vec3(.4), lueur = vec3(0.);
      vec2 uvs = vec2(s, lat) * .075; float n1 = texture2D(roche, uvs, ${flou.toFixed(1)}).r, n2 = texture2D(roche, vec2(lat, s) * .019 + .3).r; ${ton} diffuseColor.rgb = ton;`,
    normal: bd ? '' : `{ float g0 = texture2D(roche, uvs, ${(flou + 1).toFixed(1)}).r; vec2 grain = vec2(texture2D(roche, uvs + dFdx(uvs), ${(flou + 1).toFixed(1)}).r, texture2D(roche, uvs + dFdy(uvs), ${(flou + 1).toFixed(1)}).r) - g0; normal = creux(normal, -vViewPosition, (vec2(dFdx(haut), dFdy(haut)) + grain * ${relief.toFixed(2)}) * clamp(1.2 - px * 1.6, 0., 1.)); }`,
    light: `outgoingLight += lueur; ${lumiere}` };
  return bd ? toon({ vertexColors: true }, o) : water(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugueux }), o);
}
// Un sol glissant, qui reflète le paysage (ou un ciel de deux couleurs).
export function miroir({ couleur, lointain, ciel = ['#20304a', '#9fc0e0'], force = .75, plus = '', lumiere = '' }) {
  return water(new THREE.MeshStandardMaterial({ color: couleur, roughness: .2 }), { force: .4, uniforms: { ...FORGE, cielBas: { value: new THREE.Color(ciel[0]) }, cielHaut: { value: new THREE.Color(ciel[1]) }, ...lointain && panorama(lointain) }, head: `${OUTILS}\n${lointain ? PANO_GLSL : ''}\nuniform vec3 cielBas, cielHaut; varying vec2 vBande;`, vhead: 'varying vec2 vBande;', vertex: 'vBande = uv;',
    color: `float n1 = texture2D(roche, vWater.xz * .05).r, n2 = texture2D(roche, vBande * vec2(3.1, .32)).r, eclat = texture2D(reflets, vBande * vec2(1.1, 1.3)).r; ${plus}`,
    light: `{ vec3 vers = normalize(vWater - cameraPosition), nn = normalize(vec3((n2 - .5) * .2 + (eclat - .2) * .1, 1., (n1 - .5) * .12)), r = reflect(vers, nn); r.y = abs(r.y) + .02; float f = .14 + ${force.toFixed(2)} * pow(max(1. - max(dot(-vers, nn), 0.), 1e-4), 2.2); vec3 autour = ${lointain ? 'pano(normalize(r)) * 1.1' : 'mix(cielBas, cielHaut, smoothstep(0., .7, r.y))'}; outgoingLight = mix(outgoingLight, autour, f); ${lumiere} }` });
}

// Un tapis roulant qui coule : le flot file vers l'avant, ou revient en arrière. Une couleur et une écume pour chaque sens.
export const courants = ({ avant, arriere, ...o }) => { const f = une(() => [avant, arriere].map(([couleur, ecume], i) => { const c = new THREE.Color(ecume); return miroir({ couleur, force: .4, ...o,
  lumiere: `float t = time * ${i ? '-1.5' : '1.5'}, cote = abs(vBande.x - .5) * 2., pli = vBande.y ${i ? '-' : '+'} cote * .42 - t * .45 + (n1 - .5) * .16, va = fract(pli), pp = fwidth(pli) + .02, fleche = smoothstep(0., pp, va) * smoothstep(.34, .34 - pp, va) * smoothstep(.9, .8, cote); float ecume = smoothstep(.30, .55, texture2D(reflets, vec2(vBande.x * 1.7, vBande.y * .22 - t * .3)).r);
    outgoingLight = mix(outgoingLight, vec3(${[c.r, c.g, c.b].map(x => x.toFixed(3)).join(', ')}), clamp(fleche * .85 + ecume * .3, 0., 1.)); outgoingLight *= 1. - .55 * smoothstep(.93, 1., cote);` }); })); return sens => f()[sens > 0 ? 0 : 1]; };

/* ---------- Formes ---------- */
const nu = geo => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.morphAttributes = {}; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
export const facettes = geo => { const g = nu(geo); g.computeVertexNormals(); return g; };
// Déforme légèrement chaque coin, pour un air taillé à la main (deux coins au même endroit bougent ensemble).
export function tailler(geo, k = .12) {
  const g = nu(geo), p = g.attributes.position, h = (x, y, z, n) => { const s = sin(x * 12.98 + y * 78.23 + z * 37.72 + n * 9.1) * 43758.5; return s - floor(s) - .5; };
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map(q => Math.round(q * 50) / 50); p.setXYZ(i, x + h(x, y, z, 1) * k, y + h(x, y, z, 2) * k, z + h(x, y, z, 3) * k); } g.computeVertexNormals(); return g;
}
export function bloc(w, h, d, c = .3) { // un pavé aux arêtes cassées, centré (trop fines pour se voir : un simple pavé, cinq fois plus léger)
  if (c <= .06) return facettes(new THREE.BoxGeometry(w, h, d));
  const s = new THREE.Shape(), x = w / 2 - c, y = h / 2 - c, k = c * .8; s.moveTo(-x + k, -y); for (const [a, b] of [[x - k, -y], [x, -y + k], [x, y - k], [x - k, y], [-x + k, y], [-x, y - k], [-x, -y + k]]) s.lineTo(a, b);
  return facettes(new THREE.ExtrudeGeometry(s, { depth: d - c * 2, bevelEnabled: true, bevelSize: c, bevelThickness: c, bevelSegments: 1 }).translate(0, 0, -d / 2 + c));
}
export const colonne = (r, h, c = .12) => facettes(new THREE.LatheGeometry([[r, 0], [r, h - c * r], [r - c * r, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 6)); // une colonne de basalte
export function tronc(L, r0, r1, bosse = .13) { // un tronc couché le long de z, de r0 à r1
  const g = new THREE.CylinderGeometry(r1, r0, L, 11, max(3, floor(L / 1.6))).rotateX(PI / 2), p = g.attributes.position, k = rnd(0, 9);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), n = 1 + bosse * (sin(a * 3 + z * .5 + k) * .6 + sin(z * 1.3 + k * 2) * .5 + sin(a * 5 + k) * .35), end = abs(z) > L / 2 - .01 ? sin(a * 4 + k) * .35 * Math.sign(z) : 0; p.setXYZ(i, x * n, y * n, z + end); }
  g.computeVertexNormals(); return g;
}
export const profil = (l, n = 20) => new THREE.LatheGeometry(l.map(([x, y]) => new THREE.Vector2(x, y)), n); // une forme tournée, comme au tour de potier
export const plaque = (points, e, c = .08) => { const s = new THREE.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, { depth: e - c * 2, bevelEnabled: c > 0, bevelSize: c, bevelThickness: c, bevelSegments: 1 }).translate(0, 0, -e / 2 + c); }; // un contour découpé dans l'épaisseur
export function torsade(L, r, tours, bandes, n = 24) { // un bâton le long de z, à rayures en spirale (à peindre avec « rayures »)
  const g = new THREE.CylinderGeometry(r, r, L, n, max(4, Math.ceil(abs(tours) * PI * 2 / .55))).rotateX(PI / 2).toNonIndexed(), p = g.attributes.position; g.userData.rang = []; for (let t = 0; t < p.count; t += 3) { let a = 0, b = 0; for (let i = 0; i < 3; i++) { a += p.getX(t + i); b += p.getY(t + i); } g.userData.rang[t / 3] = floor(((Math.atan2(b, a) / (PI * 2) + 1) % 1) * bandes * 2); }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = -z / L * tours * PI * 2; p.setXY(i, x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)); } g.computeVertexNormals(); lisser(g, r, tours, L); return g;
}
function lisser(g, r) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) if (abs(n.getZ(i)) < .5) { const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y) || 1; n.setXYZ(i, x / d, y / d, 0); } }
export const rayures = (g, ...couleurs) => (x, y, z, i) => couleurs[g.userData.rang[floor(i / 3)] % couleurs.length];
// Peint face par face (les bords des couleurs restent nets) ; « vriller » découpe en quartiers autour de y, puis tord la forme.
const centre = (p, t) => [0, 1, 2].map(c => (p.array[t * 3 + c] + p.array[t * 3 + 3 + c] + p.array[t * 3 + 6 + c]) / 3);
export const peindre = (geo, couleur) => { const g = geo.toNonIndexed(), p = g.attributes.position, l = []; for (let t = 0; t < p.count; t += 3) l.push(couleur(...centre(p, t))); return [g, (x, y, z, i) => l[floor(i / 3)]]; };
export function vriller(geo, bandes, tour) { const g = geo.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, l = []; for (let t = 0; t < p.count; t += 3) { const [x, , z] = centre(p, t); l.push(floor(((Math.atan2(z, x) / (PI * 2) + 1) % 1) * bandes * 2)); } for (let i = 0; i < p.count; i++) { const a = tour(p.getY(i)) * PI * 2, c = cos(a), s = sin(a); for (const q of [p, n]) { const x = q.getX(i), z = q.getZ(i); q.setX(i, x * c - z * s); q.setZ(i, x * s + z * c); } } g.userData.rang = l; return g; }
export function torsadeCourbe(points, r, tours, bandes = 2, n = 16, pas = 60) { // la même torsade, le long d'une courbe
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), f = c.computeFrenetFrames(pas, false), g = new THREE.TubeGeometry(c, pas, r, n, false), p = g.attributes.position, m = g.attributes.normal, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let j = 0; j <= pas; j++) { c.getPointAt(j / pas, o); for (let i = 0; i <= n; i++) { const a = (i / n + j / pas * tours) * PI * 2; v.copy(f.normals[j]).multiplyScalar(-cos(a)).addScaledVector(f.binormals[j], sin(a)); const t = j * (n + 1) + i; m.setXYZ(t, v.x, v.y, v.z); p.setXYZ(t, o.x + v.x * r, o.y + v.y * r, o.z + v.z * r); } }
  const q = g.toNonIndexed(), k = n / bandes / 2; q.userData.rang = Array.from({ length: q.attributes.position.count / 3 }, (_, t) => floor(floor(t / 2) % n / k)); return q;
}
export const doux = (w, h, d, r, n = 3) => new RoundedBoxGeometry(w, h, d, n, r); // une boîte aux bords bien ronds
export const chaine = (k, x, haut, bas, couleur, genre = 1.25, r = .5) => { const n = max(1, Math.round((haut - bas) / (r * 2.3))); for (let i = 0; i < n; i++) k.add(new THREE.TorusGeometry(r, r * .3, 4, 8), couleur, [x, haut - (i + .5) * (haut - bas) / n, 0], [0, i % 2 * PI / 2, 0], [1, 1.6, 1], genre); return k; };
export const tuyau = (points, r, n = 7, pas = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), pas, r, n, false); // un tube qui passe par ces points
export const une = f => { let v; return (...a) => v ||= f(...a); }; // fabriqué une seule fois, puis réutilisé
// Une enseigne : le texte seul, sur fond transparent, visible des deux côtés.
export function enseigne(texte, { couleurs, contour, police = 'italic 800', taille = 158, w = 31, h = 5.45, y, z, eclat = 1.1 }) {
  const map = canvas(1024, 180, (c, W, H) => { c.clearRect(0, 0, W, H); c.font = `${police} ${taille}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = contour; c.strokeText(texte, W / 2, 98); const f = c.createLinearGradient(0, 30, 0, 160); couleurs.forEach((q, i) => f.addColorStop(i / max(1, couleurs.length - 1), q)); c.fillStyle = f; c.fillText(texte, W / 2, 98); });
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), g = new THREE.Group(); m.color.setScalar(eclat); for (const d of [0, PI]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(0, y, d ? -z : z); q.rotation.y = d; g.add(q); } return g;
}
// La bordure : une forme répétée tous les « pas » mètres, par paquets de 110 m. « faire(n, dedans) » donne [hauteur, tour, teinte] ; les places spéciales (une sur « grand ») sont rendues.
export function rangee({ scene, put, parts, geo, mat, pas, grand = 0, faire, libre = () => true }) {
  const paquets = new Map(), places = [], teinte = new THREE.Color(); let n = 0, m = 0;
  for (const [a, b, x] of parts) { const d = Math.sign(x), dedans = abs(x) < 3; for (let s = a + pas / 2; s < b; s += pas) { if (!dedans && grand && ++n % grand === 0 && libre(s)) { places.push([s, x, d]); continue; } const key = floor(s / 110); (paquets.get(key) || paquets.set(key, []).get(key)).push([s, x, d, ...faire(m++, dedans)]); } }
  for (const l of paquets.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([s, x, d, h, tour, c], i) => { put(O, s, x, 0); O.rotation.y += tour + (d < 0 ? PI : 0); O.scale.set(1, h, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, teinte.set(c)); }); m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } O.scale.setScalar(1); return places;
}
export function semis({ scene, put, places, geo, mat, x = 0, y = 0 }) { // la même forme à chaque place, tournée vers la piste
  const paquets = new Map(); for (const q of places) { const k = floor(q[0] / 260); (paquets.get(k) || paquets.set(k, []).get(k)).push(q); }
  for (const l of paquets.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([s, bx, d], i) => { put(O, s, bx + d * x, y); O.rotation.y += d < 0 ? PI : 0; O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.computeBoundingSphere(); scene.add(m); }
}
// Assemble des morceaux en une seule forme : couleur, place, rotation, taille et chaleur de chacun.
export class Forge {
  constructor() { this.l = []; }
  add(geo, color, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], s = 1, braise = 0) {
    const g = nu(geo), q = g.attributes.position, n = q.count, c = new THREE.Color(), a = new Float32Array(n * 3), peint = typeof color === 'function'; if (!peint) c.set(color); for (let i = 0; i < n; i++) { if (peint) c.set(color(q.getX(i), q.getY(i), q.getZ(i), i)); c.toArray(a, i * 3); } // une couleur, ou un pinceau qui la choisit point par point
    O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); g.applyMatrix4(O.matrix);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('braise', new THREE.BufferAttribute(new Float32Array(n).fill(braise), 1)); this.l.push(g); return this;
  }
  fin() { return mergeGeometries(this.l); }
}

/* ---------- Les flammes : une seule passe pour toutes ---------- */
export function foyer(scene, places) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), at = new THREE.InstancedBufferAttribute(new Float32Array(places * 4), 4), feux = []; at.setUsage(THREE.DynamicDrawUsage);
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('at', at); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: eau.time, reflets: eau.reflets },
    vertexShader: `attribute vec4 at; varying vec2 q; varying float graine;
      #include <fog_pars_vertex>
      void main(){ vec3 to = cameraPosition - at.xyz, side = normalize(cross(vec3(0., 1., 0.), to) + vec3(1e-5)), up = normalize(mix(vec3(0., 1., 0.), cross(normalize(to), side), .5)); q = vec2(position.x * 2., position.y); graine = fract(at.x * .173 + at.z * .091 + float(gl_InstanceID) * .37);
        vec4 mvPosition = viewMatrix * vec4(at.xyz + (side * position.x * 1.15 + up * (position.y - .16) * 1.35) * at.w + normalize(to) * .4, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D reflets; uniform float time; varying vec2 q; varying float graine;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ float y = clamp((q.y - .12) / .88, 0., 1.); vec2 p = vec2(q.x * .2 + graine * 7., q.y * .23 - time * .34);
        float a = texture2D(reflets, p, 2.).r, b = texture2D(reflets, p * vec2(2.1, 1.9) + vec2(graine, -time * .3), 1.).r, x = q.x + (a - .22) * 2.2 * y + sin(time * 5. + graine * 40. + y * 5.) * .08 * y;
        float large = .62 * sqrt(clamp(q.y / .16, 0., 1.)) * (1. - y * .78), corps = 1. - abs(x) / max(large, .02), feu = corps - y * .75 + (b - .2) * 1.5 * (.25 + y); feu *= smoothstep(1., .82, q.y);
        float k = smoothstep(.0, .32, feu), h = clamp(feu * 1.25, 0., 1.); vec3 c = mix(vec3(1.1, .12, .01), vec3(2.1, .72, .06), smoothstep(.12, .5, h)); c = mix(c, vec3(2.6, 1.9, .75), smoothstep(.5, .95, h));
        float lueur = max(0., 1. - length(vec2(q.x, (q.y - .36) * 1.7))); lueur *= lueur * .32; float brume = 1. - .75 * smoothstep(fogNear, fogFar, vFogDepth);
        gl_FragColor = vec4((c * k + vec3(1., .3, .05) * lueur) * brume, k * .55);
      }` })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  return {
    maille: m,
    // « support » : l'objet qui porte la flamme (ou rien si elle ne bouge pas)
    ajoute(support, x, y, z, taille) { const f = { support, x, y, z, taille }; if (feux.length >= places) return f; feux.push(f); g.instanceCount = feux.length; return f; },
    update() { feux.forEach((f, i) => { V.set(f.x, f.y, f.z); if (f.support) V.applyMatrix4(f.support.matrixWorld); at.setXYZW(i, V.x, V.y, V.z, f.support?.parent && !f.support.parent.visible ? 0 : f.taille); }); at.needsUpdate = true; },
  };
}
