// Ce qui sert à tous les mondes réalistes : rochers scannés, objets découpés dans les photos, panorama.
import * as THREE from 'three';
import { eau, water, scatter, rnd, WATER_GLSL } from './style.js';
import { T } from './images.js';
import { frame } from './circuits.js';
import ROCKS from '../images/rochers.json'; import rockBytes from '../images/rochers.bin'; import FAR from '../images/rochers_loin.json'; import farBytes from '../images/rochers_loin.bin';

const { sin, cos, floor, max, sqrt } = Math, V = new THREE.Vector3();

/* ---------- Rochers scannés ---------- */
let shapes; export function rockShapes() {
  if (shapes) return shapes; const buf = rockBytes.buffer; let at = rockBytes.byteOffset;
  return shapes = ROCKS.map(([n, m]) => {
    const p = new Float32Array(new Int16Array(buf.slice(at, at + n * 6))).map(x => x / 16000); at += n * 6 + (n % 2 ? 2 : 0); const uv = new Float32Array(new Uint16Array(buf.slice(at, at + n * 4))).map(x => x / 65535); at += n * 4; const index = new Uint16Array(buf.slice(at, at + m * 2)); at += m * 2 + (m % 2 ? 2 : 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals(); g.userData.garder = true; return g;
  });
}
// Les mêmes rochers, sept fois plus légers, pour ceux qui sont loin : seule la liste des triangles change.
let distant; function farShapes() {
  if (distant) return distant; let at = farBytes.byteOffset;
  return distant = rockShapes().map((fine, i) => { const g = new THREE.BufferGeometry(), end = at + FAR[i] * 2; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, fine.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(farBytes.buffer.slice(at, end)), 1)); at = end; g.userData.garder = true; return g; });
}
const ROCK_HEAD = 'uniform sampler2D roche;', ROCK = `vec3 rp = vWater * .085, rn = abs(normalize(cross(dFdx(vWater), dFdy(vWater)))); rn = pow(rn, vec3(4.)); rn /= rn.x + rn.y + rn.z;
    float rd = texture2D(roche, rp.zy).r * rn.x + texture2D(roche, rp.xz).r * rn.y + texture2D(roche, rp.xy).r * rn.z, rv = texture2D(roche, vWater.xz * .011 + vWater.y * .017).r, rw = texture2D(roche, vWater.zy * .017 + .37).r;`;
export const rockMaterial = (color, o = {}) => water(new THREE.MeshStandardMaterial({ map: T.rochers, normalMap: T.rochersRelief, roughness: .95 }), { force: .8, uniforms: { roche: { value: T.roche } }, head: ROCK_HEAD, ...o, color: ROCK + color });

// Des piles de rochers. « ground » donne la hauteur du sol.
export function rockery(ground) {
  const rocks = rockShapes().map(() => []), solid = [], add = (x, y, z, s, h = 1) => { const o = { x, y, z, s, h, r: rnd(0, 6.3), tilt: rnd(-.25, .25), roll: rnd(-.25, .25) }; rocks[floor(rnd(0, 4))].push(o); return o; };
  return {
    solid, add, mark: (x, z, r) => solid.push([x, z, r]),
    tower(x, z, r, top, thin = .45, tall = 1) { const bottom = ground(x, z); for (let y = bottom, i = 0; y < top; i++) { const u = (y - bottom) / max(1, top - bottom), q = r * (1.05 - u * thin), a = rnd(0, 6.3), off = i ? r * .26 * (1 - u * thin) : 0; add(x + sin(a) * off, y, z + cos(a) * off, q, rnd(.7, 1) * tall); if (i % 3 === 0) add(x + sin(a + 2.6) * r * .6, y - q * .25, z + cos(a + 2.6) * r * .6, q * .75, tall); y += q * .44 * tall; } solid.push([x, z, r]); },
    build(scene, material) { // près de la piste : détaillés tant qu'on est à côté ; plus loin : toujours légers
      for (const o of rocks.flat()) { const side = o.x > 0 ? 1 : 0, away = Math.abs(o.x - frame(o.z).cx) > 78; o.paquet = away ? `loin${floor(o.z / 300)}${side}` : `pres${floor(o.z / 130)}${side}`; }
      const m = rockShapes().flatMap((geo, i) => scatter(scene, [geo], rocks[i], null, material).map(q => { q.userData.formes = [geo, farShapes()[i]]; q.userData.pres = q.userData.paquet.startsWith('pres') ? 45 : -1e9; return q; })); scene.updateMatrixWorld(true); return m; },
  };
}
// Cherche où poser les plantes : là où un rayon vertical touche la roche.
export function settle(meshes, solid, count, found, spread = 0) {
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0); solid.forEach(([x, z, r], k) => { const near = meshes.filter(m => m.boundingSphere.center.distanceTo(V.set(x, m.boundingSphere.center.y, z)) < m.boundingSphere.radius + r);
    for (let i = 0; i < count(r); i++) { const a = i * 2.4, d = spread ? (i ? r * spread * (.5 + .5 * sqrt(rnd())) : 0) : r * 1.35 * sqrt(rnd()); // « spread » : le premier au centre, les autres autour
      ray.set(V.set(x + sin(a) * d, 90, z + cos(a) * d), down); const hit = ray.intersectObjects(near, false)[0]; if (hit) found(hit.point, k, i); } });
}

// Coulées qui épousent les falaises : lave ou cascades de glace.
export function flows(cliffs, falls, level) {
  const pos = [], uv = [], idx = [], steps = 18, ray = new THREE.Raycaster(); falls.forEach(([x, z, r, top, d], n) => {
    const width = r * rnd(.28, .42), turn = rnd(-.5, .5), dx = d * cos(turn), dz = sin(turn), base = pos.length / 3;
    // la coulée suit la falaise : à chaque hauteur, on cherche la roche depuis l'extérieur
    const near = cliffs.filter(m => m.boundingSphere.center.distanceTo(V.set(x, m.boundingSphere.center.y, z)) < m.boundingSphere.radius + r * 2), high = top + r * .1, ledge = []; let last = 0;
    for (let i = 0; i <= steps; i++) { const y = high + (level - 1 - high) * i / steps; ray.set(new THREE.Vector3(x + dx * r * 2.4, y, z + dz * r * 2.4), new THREE.Vector3(-dx, 0, -dz)); ray.far = r * 2.4; const hit = ray.intersectObjects(near, false)[0]; ledge.push(last = max(last, hit ? r * 2.4 - hit.distance : 0)); }
    for (let i = 0; i <= steps; i++) { const u = i / steps, out = ledge[i] + .1, y = high + (level - 1 - high) * u; for (const [e, bulge] of [[-1, 0], [0, 1], [1, 0]]) { const w = width * (1 + u * .5) * e; pos.push(x + dx * (out + bulge * 1.2) - dz * w, y, z + dz * (out + bulge * 1.2) + dx * w); uv.push(e * .5 + .5, u * (top - level) / 20 + n * .37); }
      if (i) { const b = base + i * 3; for (const k of [0, 1]) idx.push(b + k - 3, b + k, b + k - 2, b + k - 2, b + k, b + k + 1); } } });
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx);
  return fg;
}

/* ---------- Le lointain : ton panorama, tout autour ---------- */
export const panorama = L => ({ far: { value: T[L.image] }, high: { value: new THREE.Color(L.haut) }, box: { value: new THREE.Vector4(L.fois, L.decale, L.bas, L.taille) }, melt: { value: L.fondu || .6 } });
export const PANO_GLSL = `uniform sampler2D far; uniform vec3 high; uniform vec4 box; uniform float melt;
  vec3 pano(vec3 n){ float v = (degrees(asin(clamp(n.y, -1., 1.))) - box.z) / box.w, w = v < 1. ? v : 2. - v; return mix(textureLod(far, vec2(box.y - atan(n.x, n.z) / 6.28318 * box.x, clamp(w, 0., 1.)), 0.).rgb, high, smoothstep(1., 1. + melt, v)); }`;
// Le vide de l'espace : la nébuleuse se replie en miroir vers le haut et le bas, avec des étoiles nettes par-dessus
const NIGHT = `float e = degrees(asin(n.y)), v = abs(mod((e - box.z) / box.w + 1., 2.) - 1.), far1 = smoothstep(48., 78., abs(e)); vec3 k = mix(textureLod(far, vec2(box.y - atan(n.x, n.z) / 6.28318 * box.x, v), 0.).rgb, high, far1);
        vec3 c = floor(n * 95.), f = fract(n * 95.) - .5; float h = fract(sin(dot(c, vec3(12.9, 78.2, 37.7))) * 43758.5); k += step(.985, h) * smoothstep(.16, .0, length(f)) * (.6 + .4 * sin(time * 2. + h * 900.)) * vec3(.9, .92, 1.);`;
export function horizon(scene, t) {
  const L = t.lointain, m = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { time: { value: 0 }, mist: { value: new THREE.Color(t.brume[0]) }, ...panorama(L) },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 mist; uniform float time; varying vec3 p;
      ${PANO_GLSL}
      void main(){ vec3 n = normalize(p); ${L.vide ? '' : 'float v = (degrees(asin(n.y)) - box.z) / box.w;'}
        ${L.vide ? NIGHT : 'vec3 k = mix(mist, pano(n), smoothstep(.0, .22, v));'} gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }` })); m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m;
}

/* ---------- Plantes et objets découpés dans les photos : toujours tournés vers la caméra ---------- */
export function plants(scene, items, { map, cells, cols = 4, rows = 4, light = [1, 1, 1], glow = 0, flap = false, cell = 512, plat = false, haze = true }) { // « glow » : ce qui est jaune brille ; « flap » : les ailes battent
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, flap ? 8 : 1, 6).translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const a = new Float32Array(items.length * 4), b = new Float32Array(items.length * 4); items.forEach((o, i) => { const [cell] = cells[o.type]; a.set([o.x, o.y, o.z, o.s], i * 4); b.set([cell, o.dir || (i % 2 ? 1 : -1), o.sway || 0, rnd(.82, 1.12)], i * 4); });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = items.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    alphaToCoverage: true, fog: haze, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...eau, map: { value: map }, light: { value: new THREE.Vector3(...light) }, glow: { value: glow } },
    vertexShader: `attribute vec4 at, kind; uniform float time; varying vec2 vUv; varying vec3 vWater; varying float shade;
      #include <fog_pars_vertex>
      void main(){
        vec3 to = normalize(cameraPosition - at.xyz), side = normalize(cross(vec3(0., 1., 0.), to)), up = normalize(mix(vec3(0., 1., 0.), cross(to, side), .4)); float h = uv.y, w = h * h * max(kind.z, 0.);
        vec3 p = at.xyz + side * (position.x * kind.y * at.w + w * at.w * .13 * sin(time * 1.1 + at.x * .3 + at.z * .2 + h * 2.)) + up * ((h - .06) * at.w) + vec3(0., max(0., sin(time * 5.5 + at.x * 2.3 + at.z)) * max(-kind.z, 0.), 0.);${flap ? `
        float beat = sin(time * 9. + kind.w * 90.); p += up * (abs(position.x) * at.w * .75 * beat) - side * (position.x * kind.y * at.w * .22 * abs(beat));` : ''}
        vUv = (vec2(mod(kind.x, ${cols}.), ${rows - 1}. - floor(kind.x / ${cols}.)) + uv) / vec2(${cols}., ${rows}.); vWater = p; shade = ${plat ? '1.' : 'kind.w * mix(.62, 1.08, smoothstep(0., .6, h))'};
        vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 light; uniform float glow; varying vec2 vUv; varying vec3 vWater; varying float shade;
      ${WATER_GLSL}
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec4 k = texture2D(map, vUv); float d = max(length(dFdx(vUv)), length(dFdy(vUv))) * ${cols * cell}., a = k.a * (1. + .3 * max(0., log2(max(d, 1.)))); a = clamp((a - .5) / max(fwidth(a), .02) + .5, 0., 1.); if (a < .02) discard;
        gl_FragColor = vec4(k.rgb * shade * (light * 1.12 + .7 * teinte * caustic(vWater)), a); gl_FragColor.rgb = mix(gl_FragColor.rgb, k.rgb * 1.9, glow * smoothstep(.16, .42, k.g - k.b));
        #include <fog_fragment>
      }` })); m.frustumCulled = false; scene.add(m); m.userData.all = items.length; return m;
}

/* ---------- Fumées et nappes de brume : [x, y, z, taille, force] ---------- */
export function mist(scene, smokes, { gain = [1.15, .95, .95], plus = [.12, .03, .03], wide = 1, tall = 1.15, gris = false } = {}) {
  const sg = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, .5, 0); sg.index = quad.index; sg.setAttribute('position', quad.attributes.position); sg.setAttribute('uv', quad.attributes.uv); sg.instanceCount = smokes.length;
  sg.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(smokes.flatMap(s => s.slice(0, 4))), 4)); sg.setAttribute('force', new THREE.InstancedBufferAttribute(new Float32Array(smokes.map(s => s[4])), 1));
  const smoke = new THREE.Mesh(sg, new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: eau.time, roche: { value: T.roche }, map: { value: T.fumee }, gain: { value: new THREE.Vector3(...gain) }, plus: { value: new THREE.Vector3(...plus) } },
    vertexShader: `attribute vec4 at; attribute float force; uniform float time; varying vec2 vUv; varying float a, seed;
      #include <fog_pars_vertex>
      void main(){ vec3 to = normalize(cameraPosition - at.xyz), side = normalize(cross(vec3(0., 1., 0.), to)); float h = uv.y; seed = at.x * .37 + at.z * .13; vec3 p = at.xyz + side * at.w * ${wide.toFixed(2)} * (position.x * (mod(floor(at.z), 2.) * 2. - 1.) + h * h * .12 * sin(time * .35 + seed)) + vec3(0., h * at.w * (${tall.toFixed(2)} + .04 * sin(time * .5 + seed)), 0.);
        vUv = uv; a = force * smoothstep(8., 40., distance(cameraPosition, at.xyz)); vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map, roche; uniform vec3 gain, plus; uniform float time; varying vec2 vUv; varying float a, seed;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec2 n = vec2(texture2D(roche, vUv * .12 + vec2(seed, -time * .012)).r, texture2D(roche, vUv.yx * .13 + vec2(-time * .014, seed)).r) - .5; vec4 k = texture2D(map, vUv + n * .07 * vUv.y); if (k.a < .01) discard;
        gl_FragColor = vec4(${gris ? 'vec3(dot(k.rgb, vec3(.33)))' : 'k.rgb'} * gain + plus, k.a * a);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, .45 * smoothstep(fogNear, fogFar, vFogDepth));
      }` })); smoke.frustumCulled = false; smoke.renderOrder = 2; scene.add(smoke); return smoke;
}

/* ---------- Corps en volume tirés des photos : un seul bloc fermé, l'image projetée dessus ---------- */
// « list » : [case dans la planche, nombre de points, nombre d'indices]
export function bodies(bytes, list, cols, rows) {
  let at = bytes.byteOffset; return list.map(([cell, n, m]) => {
    const pos = new Float32Array(new Int16Array(bytes.buffer.slice(at, at + n * 6))).map(x => x / 60000); at += n * 6; const index = new Uint16Array(bytes.buffer.slice(at, at + m * 2)); at += m * 2;
    const uv = new Float32Array(n * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { uv[i * 2] = (cell % cols + pos[i * 3] + .5) / cols; uv[i * 2 + 1] = (rows - 1 - floor(cell / cols) + pos[i * 3 + 1] + .5) / rows; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals(); return g;
  });
}
