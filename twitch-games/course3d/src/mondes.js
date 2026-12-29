// Les six mondes : couleurs, lumière et paysage autour de la piste.
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { recif, lagon } from './recif.js';
import { volcan } from './volcan.js';
import { habitVolcan } from './habit_volcan.js';
import { habitBanquise } from './habit_banquise.js';
import { habitOcean } from './habit_ocean.js';
import { habitManoir } from './habit_manoir.js';
import { habitEspace } from './habit_espace.js';
import { habitVille } from './habit_ville.js';
import { habitJungle } from './habit_jungle.js';
import { habitFarwest } from './habit_farwest.js';
import { habitBonbons } from './habit_bonbons.js';
import { habitCuisine } from './habit_cuisine.js';
import { habitTokyo } from './habit_tokyo.js';
import { banquise } from './banquise.js';
import { manoir } from './manoir.js';
import { espace } from './espace.js';
import { jungle } from './jungle.js';
import { farwest } from './farwest.js';
import { bonbons } from './bonbons.js';
import { cuisine } from './cuisine.js';
import { tokyo } from './tokyo.js';
import { horizon } from './nature.js';
import { eau, mat, realiste, solidMat, glowMat, Kit, scatter, canvas, cyl, cone, box, ball, blob, dome, rock, rnd, pick, graine } from './style.js';
import { buildVille } from './ville.js';

const { sin, cos, PI, abs, floor, max } = Math, G = -46, V = new THREE.Vector3();
const basic = o => new THREE.MeshBasicMaterial(o);

export const THEMES = {
  ville: {
    ciel: ['#0a5fe0', '#1f8cff', '#6cc4ff', '#d6f2ff'], soleil: [.5, .5, 1, '#fff6b0', 1], lumiere: ['#ffffff', 2.5], ambiance: ['#cfe4ff', '#7f9be0', 1.5], brume: ['#bfe6ff', 200, 620], encre: '#141040',
    boules: 'plage',
    piste: { habit: o => habitVille(o), sol: ['#ffffff', '#ffffff'], motif: 'route', bord: ['#ffffff', '#ffffff'], cote: '#4a3fc4', pilier: '#e8ecff', obstacles: ['#ff2430', '#ffc400'], cadre: '#2a1f9e', dalles: ['#ffc400', '#ffe14d'] }, build: buildVille, nuages: '#ffffff',
  },
  volcan: {
    reel: true, reflets: ['#ff7a2a', .5], lointain: { image: 'volcanLointain', fois: 3, decale: 1.03, bas: -19, taille: 45, haut: '#2b1436' }, lumiere: ['#fff0da', 3.2], ambiance: ['#ffe9ee', '#e08a68', 2], brume: ['#5e2a40', 80, 720], encre: '#1d0620',
    halo: .55, boules: 'lave',
    piste: { habit: o => habitVolcan(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#8a6a5c', obstacles: ['#ffb02e', '#6e2a1c'], cadre: '#4a3b38', dalles: ['#ff9d2e', '#ffbf52'], boost: ['#3d130c', '#ffb43a'] }, build: volcan, flocons: ['#ffa040', 5, .42],
  },
  banquise: {
    reel: true, reflets: ['#ffffff', 0], lointain: { image: 'banquiseLointain', fois: 3, decale: .47, bas: -14, taille: 34, haut: '#0b1d4d' }, lumiere: ['#fff0e0', 3.1], ambiance: ['#eef3ff', '#a3b8d6', 2.4], brume: ['#46699f', 130, 900], encre: '#0a1550',
    halo: .35, boules: 'neige',
    piste: { habit: o => habitBanquise(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#c4c2c4', obstacles: ['#dc2430', '#1f6fb0'], cadre: '#7a5238', dalles: ['#7fd8ff', '#b5ecff'], boost: ['#ff5a1f', '#fff0d8'] }, build: banquise, flocons: ['#ffffff', -4, .4],
  },
  ocean: {
    reel: true, lumiere: ['#fff3da', 3.1], ambiance: ['#f0fbff', '#93c9c2', 2.6], brume: ['#18a3bd', 25, 400], encre: '#04303f',
    boules: 'perle',
    piste: { habit: o => habitOcean(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#7fb9b6', obstacles: ['#ff8a2e', '#0f7f8a'], cadre: '#7d5233', dalles: ['#ff8a2e', '#ffa14f'], boost: ['#ff6a1f', '#ffffff'] }, build: recif, flocons: ['#e9fbff', .35, .16],
  },
  manoir: {
    reel: true, reflets: ['#ff9a4a', .28], lointain: { image: 'manoirLointain', fois: 5, decale: .7, bas: -22, taille: 31, fondu: .22, haut: '#1a0b33' }, lumiere: ['#fff1e2', 2.7], ambiance: ['#e9dff2', '#6fa088', 2.1], brume: ['#214f45', 50, 520], encre: '#0b0420',
    halo: .5, boules: 'oeil',
    piste: { habit: o => habitManoir(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#6d7274', obstacles: ['#8dff4a', '#6d2fc0'], cadre: '#3a2320', dalles: ['#8a5be0', '#a67cf0'], boost: ['#ff5a1f', '#fff0d8'] }, build: manoir, flocons: ['#c8ff7a', .8, .4],
  },
  espace: {
    reel: true, reflets: ['#ffe2c0', .22], lointain: { image: 'espaceLointain', vide: true, fois: 3, decale: .5, bas: -20, taille: 42, haut: '#0a0520' }, lumiere: ['#fff3e4', 3], ambiance: ['#d3ccff', '#8a4fb8', 2], brume: ['#1c0f3c', 350, 1700], encre: '#070214',
    halo: .5, boules: 'lune',
    piste: { habit: o => habitEspace(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', obstacles: ['#ff8a1f', '#5b3fd6'], cadre: '#2a2d3f', dalles: ['#4fb8ff', '#86d3ff'], boost: ['#ff5a1f', '#fff0d8'] }, build: espace,
  },
  jungle: {
    reel: true, reflets: ['#fff3c0', .35], lointain: { image: 'jungleLointain', fois: 3, decale: .5, bas: -12, taille: 44.6, haut: '#8fb2b4' }, lumiere: ['#ffe9b8', 3.7], ambiance: ['#eaf6e0', '#7d8f3c', 2], brume: ['#b5cf9c', 90, 720], encre: '#0c1f10',
    halo: .35, boules: 'coco',
    piste: { habit: o => habitJungle(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#7a7a62', obstacles: ['#ffb52e', '#1f6b34'], cadre: '#5a4630', dalles: ['#e9b23a', '#ffd66b'], boost: ['#ff5a1f', '#fff0d8'] }, build: jungle, flocons: ['#f6ffb0', .5, .3],
  },
  bonbons: {
    reel: true, reflets: ['#fff', 0], lointain: { image: 'bonbonsLointain', fois: 3, decale: .4, bas: -12, taille: 44.6, haut: '#7fc4ea' }, lumiere: ['#fff3d8', 3.3], ambiance: ['#ffe9f4', '#d98aa8', 2], brume: ['#ffc9de', 150, 900], encre: '#3a1020',
    halo: .3, boules: 'calot',
    piste: { habit: o => habitBonbons(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#fff0f0', obstacles: ['#ff7fb0', '#7a2348'], cadre: '#5a2a18', dalles: ['#5a2a18', '#ff7aa8'], boost: ['#e0244f', '#fff6ea'] }, build: bonbons, flocons: ['#ffffff', .4, .22],
  },
  cuisine: {
    reel: true, reflets: ['#fff', 0], lointain: { image: 'cuisineLointain', fois: 1, decale: .25, bas: -27.8, taille: 77.3, haut: '#efe4d0' }, lumiere: ['#ffe9c4', 3.5], ambiance: ['#fff3e0', '#b98350', 1.9], brume: ['#ead6b6', 240, 1300], encre: '#2a1508',
    halo: .3, boules: 'orange',
    piste: { habit: o => habitCuisine(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#c9ccd4', obstacles: ['#ffc42e', '#b3261e'], cadre: '#6a4426', dalles: ['#d99a4a', '#ff8a5a'], boost: ['#e0341f', '#fff6e4'] }, build: cuisine, flocons: ['#fff6df', .25, .1],
  },
  tokyo: {
    reel: true, reflets: ['#ff4fb0', .3], lointain: { image: 'tokyoLointain', fois: 3, decale: .5, bas: -12, taille: 44.6, haut: '#0b0828' }, lumiere: ['#dcd6ff', 2.5], ambiance: ['#dcd4ff', '#e884bd', 2], brume: ['#4a1d63', 160, 1500], encre: '#0a0418',
    halo: .5, boules: 'chrome',
    piste: { habit: o => habitTokyo(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#3b3654', obstacles: ['#25e0ff', '#a3125a'], cadre: '#17122b', dalles: ['#ff4fb0', '#25e0ff'], boost: ['#ff2f7d', '#e8faff'] }, build: tokyo, flocons: ['#ffb8dc', .32, .35],
  },
  farwest: {
    reel: true, reflets: ['#fff', 0], lointain: { image: 'farwestLointain', fois: 3, decale: .2, bas: -12, taille: 44.6, haut: '#4f7f9c' }, lumiere: ['#ffe0b0', 3.9], ambiance: ['#dfe9ff', '#c4693a', 1.9], brume: ['#e2a478', 160, 1150], encre: '#2a0f08',
    halo: .3, boules: 'virevoltant',
    piste: { habit: o => habitFarwest(o), sol: ['#ffffff', '#ffffff'], motif: 'chapes', bord: ['#ffffff', '#ffffff'], cote: '#ffffff', pilier: '#7a4a2a', obstacles: ['#ffc23a', '#a8321e'], cadre: '#5a3520', dalles: ['#e9b23a', '#ffd66b'], boost: ['#c8281e', '#fff0c8'] }, build: farwest, flocons: ['#ffe6b8', .5, .16],
  },
};

/* ---------- Ciel en bandes nettes ---------- */
function sky(scene, t) {
  const color = h => ({ value: new THREE.Color(h) }), [sx, sy, sz, sc, size] = t.soleil || [0, 1, 0, '#fff', 0];
  const m = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 28), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: color(t.ciel[0]), b: color(t.ciel[1]), c: color(t.ciel[2]), d: color(t.ciel[3]), sc: color(sc), sun: { value: new THREE.Vector3(sx, sy, sz).normalize() }, size: { value: size }, stars: { value: t.etoiles || 0 }, aurora: { value: t.aurore || 0 }, time: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 a, b, c, d, sc, sun; uniform float size, stars, aurora, time; varying vec3 p;
      float hash(vec3 q){ return fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5); }
      void main(){ vec3 n = normalize(p); float h = clamp(n.y + .02 * sin(n.x * 9.) + .012 * sin(n.z * 17.), 0., 1.);
        h = pow(h, .7) * 11.; float q = (floor(h) + smoothstep(.82, 1., fract(h))) / 11.;
        vec3 k = mix(d, c, smoothstep(.0, .3, q)); k = mix(k, b, smoothstep(.25, .6, q)); k = mix(k, a, smoothstep(.55, .95, q));
        if (stars > 0.) { vec3 g = n * 90., i = floor(g); float s = hash(i); vec3 o = i + .5 + (vec3(hash(i + 1.), hash(i + 2.), hash(i + 3.)) - .5) * .5; float r = .05 + .16 * hash(i + 4.); if (s > 1. - .022 * stars) k = mix(vec3(1.), k, smoothstep(r * .7, r, length(g - o))); }
        if (aurora > 0.) { for (int j = 0; j < 3; j++) { float f = float(j), y = .3 + f * .13 + .06 * sin(n.x * (4. + f) + time * .15 + f * 2.) + .03 * sin(n.x * 11. - time * .2); float w = (n.y - y) / .14; if (w > 0. && w < 1.) k = mix(k, mix(vec3(.05, .95, .55), vec3(.45, .2, 1.), floor(w * 4.) / 3.), .55 * (1. - floor(w * 4.) / 4.)); } }
        float ang = acos(clamp(dot(n, sun), -1., 1.)); if (size > 0.) { k = mix(k, sc, .18 * step(ang, size * .085)); k = mix(k, sc, .3 * step(ang, size * .062)); k = mix(k, sc, step(ang, size * .044)); }
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }` })); m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m;
}
function clouds(scene, color) { // gros nuages en aplats, à l'horizon
  const g = new THREE.SphereGeometry(1, 16, 10), list = [], O = new THREE.Object3D(), mid = C.LENGTH / 2;
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + rnd(-.08, .08), d = rnd(1150, 1450), w = rnd(90, 190), y = rnd(90, 330); for (let j = 0; j < 7; j++) { const t = j / 3 - 1, r = w * .36 * (1 - t * t * .55) * rnd(.8, 1.15); list.push([sin(a) * d + cos(a) * t * w, y + r * .5, mid + cos(a) * d - sin(a) * t * w, r]); } }
  const m = new THREE.InstancedMesh(g, mat({ color, fog: false }), list.length); list.forEach(([x, y, z, r], i) => { O.position.set(x, y, z); O.scale.set(r, r * .7, r); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.frustumCulled = false; scene.add(m);
}
function drift(scene, [color, speed, size]) { // neige, bulles ou lucioles autour de la caméra
  const n = 420, R = 70, p = new Float32Array(n * 3), v = Array.from({ length: n }, () => [rnd(-1, 1), speed * rnd(.6, 1.3), rnd(-1, 1)]); for (let i = 0; i < n * 3; i++) p[i] = rnd(-R, R);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const dot = canvas(32, 32, k => { k.fillStyle = '#fff'; k.beginPath(); k.arc(16, 16, 14, 0, 7); k.fill(); });
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: dot, alphaTest: .5, fog: false })); m.frustumCulled = false; scene.add(m);
  return (dt, eye) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { let q = p[i * 3 + k] + v[i][k] * dt; const e = eye.getComponent(k); q = ((q - e + R) % (2 * R) + 2 * R) % (2 * R) - R + e; p[i * 3 + k] = q; } g.attributes.position.needsUpdate = true; };
}

/* ---------- Outils de paysage ---------- */
const middle = z => frame(z).cx, clear = (x, z, d) => abs(x - middle(z)) > HALF + d; // jamais sur la piste
function sprinkle(n, d0, d1, make, z0 = BEGIN - 60, z1 = C.END + 120) { const l = []; for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + rnd()) / n, x = middle(z) + (i % 2 ? 1 : -1) * (HALF + d0 + rnd() ** 1.5 * (d1 - d0)); l.push({ x, z, r: rnd(0, 6.3), y: G, ...make(x, z, i) }); } return l; }
const plain = (scene, material, y = G) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200).rotateX(-PI / 2), material); m.position.set(0, y, C.LENGTH / 2); scene.add(m); return m; };
const mover = (scene, n, make) => Array.from({ length: n }, (_, i) => { const g = make(i); scene.add(g); return g; });
const beside = i => (i % 2 ? 1 : -1);

export function buildWorld(scene, id) {
  graine(7 + id.length * 13); const t = THEMES[id]; realiste(!!t.reel, t.reflets); const dome = (t.lointain ? horizon : t.reel ? lagon : sky)(scene, t), decor = t.build(scene), flakes = t.flocons && drift(scene, t.flocons); if (t.nuages) clouds(scene, t.nuages);
  const chunks = []; scene.traverse(o => { if (o.userData.chunk) chunks.push(o); }); let reach = 1; // ce que la brume cache n'est pas dessiné
  return { theme: t, setLight(on) { reach = on ? .55 : 1; decor.setLight?.(on); }, setChannel: n => decor.setChannel?.(n), update(time, dt, eye) { dome.position.copy(eye); dome.material.uniforms.time.value = eau.time.value = time; decor.update(time, dt, eye); flakes?.(dt, eye); const far = Math.min(t.brume[2], 900) * reach; for (const c of chunks) { const s = c.boundingSphere; const d = s.center.distanceTo(eye) - s.radius, f = c.userData.formes; c.visible = d < far; if (f) c.geometry = f[d < c.userData.pres * reach ? 0 : 1]; } } };
}
