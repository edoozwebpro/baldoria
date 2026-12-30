// Le style du jeu : couleurs en aplats, ombres nettes et contours à l'encre, comme une bande dessinée.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { T } from './images.js';
import { creerAgrandisseur } from './agrandir.js';

const { sin, cos, PI, floor } = Math;
const steps = new THREE.DataTexture(new Uint8Array(64), 64, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;

/* ---------- Sous l'eau : reflets de lumière qui dansent sur les matières ---------- */
export const eau = { time: { value: 0 }, reflets: { value: T.reflets }, force: { value: 0 }, teinte: { value: new THREE.Color('#fff') } };
export const WATER_GLSL = `uniform vec3 teinte; uniform float time, force; uniform sampler2D reflets;
  float caustic(vec3 w){ vec2 p = w.xz * .019 + w.y * vec2(.009, -.006), q = vec2(texture2D(reflets, p * .6 + time * vec2(.013, .009)).r, texture2D(reflets, p.yx * .6 - time * vec2(.011, .014)).r);
    float c = texture2D(reflets, p + (q - .2) * .16 + time * vec2(.006, -.004)).r, d = texture2D(reflets, p.yx * 1.3 + (q.yx - .2) * .14 - time * vec2(.005, .008)).r; return force * (smoothstep(.17, .5, c) * 1.5 + smoothstep(.22, .62, d) * .6); }`;
export function water(m, { force = 1, uniforms = {}, head = '', color = '', vertex = '', vhead = '', normal = '', light = '' } = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, eau, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWater; uniform float time;\n' + vhead).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex).replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vWater = (modelMatrix * wp).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWater;\n${WATER_GLSL}\n${head}`).replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * teinte * caustic(vWater) * ${force.toFixed(2)} * smoothstep(-.1, .8, dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz));\n${light}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => vhead + vertex + head + color + normal + force + light; return m;
}

/* ---------- Matières : bande dessinée, ou réalistes selon le monde ---------- */
export const toon = (o, plus) => water(new THREE.MeshToonMaterial({ gradientMap: steps, ...o }), { force: .55, ...plus }); const GRAIN = { uniforms: { sable: { value: T.sable } }, head: 'uniform sampler2D sable;', color: `vec3 gn = abs(normalize(cross(dFdx(vWater), dFdy(vWater)))); vec2 gp = gn.y > .6 ? vWater.xz : gn.x > gn.z ? vWater.zy : vWater.xy; diffuseColor.rgb *= .42 + .72 * texture2D(sable, gp * .09).g * (.6 + .55 * texture2D(sable, gp * .023).g);` };
let real = false; const toonSolid = toon({ vertexColors: true }), realSolid = water(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 }), { force: .7 }), realFloor = water(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), { force: 1, ...GRAIN });
export const mat = ({ roughness = .42, ...o } = {}) => real ? water(new THREE.MeshStandardMaterial({ roughness, ...o }), { force: .7 }) : toon(o);
export const matiereChat = ({ roughness = .42, ...o }, plus) => real ? water(new THREE.MeshStandardMaterial({ roughness, ...o }), { force: .7, ...plus }) : toon(o, plus); // la même matière que les chats, avec un dessin en plus
export let solidMat = toonSolid, floorMat = toonSolid;
export function realiste(on, [tint, force] = ['#fff', 1]) { // les chats gardent leur matière : seules leurs ombres deviennent douces
  real = on; solidMat = on ? realSolid : toonSolid; floorMat = on ? realFloor : toonSolid; eau.force.value = on ? force : 0; eau.teinte.value.set(tint); steps.image.data.forEach((_, i, d) => { d[i] = on ? 84 + 171 * (i / 63) ** 1.7 : i < 32 ? 140 : i < 48 ? 205 : 255; }); steps.needsUpdate = true;
}
realiste(false);
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export const FONT = 'Grandstander,"Trebuchet MS",sans-serif';
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

let seed = 7; export const graine = n => { seed = n; }; // hasard toujours identique : un monde ne change pas d'une fois à l'autre
export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); }, pick = l => l[floor(rnd(0, l.length))];

/* ---------- Assemblage de formes simples ---------- */
const O = new THREE.Object3D();
export class Kit { // deux blocs : la matière, et ce qui brille
  constructor() { this.solid = []; this.glow = []; }
  add(geo, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx, bright = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); g.morphAttributes = {};
    O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.set(sx, sy, sz); O.updateMatrix(); g.applyMatrix4(O.matrix);
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (bright ? this.glow : this.solid).push(g); return this;
  }
  light(geo, color, x, y, z, ry = 0, s = 1) { return this.add(geo, color, x, y, z, ry, 0, 0, s, s, s, true); }
  bake() { return [this.solid, this.glow].map(l => l.length ? mergeGeometries(l) : null); }
  group(shadow = false) { const g = new THREE.Group(); this.bake().forEach((b, i) => { if (b) { const m = new THREE.Mesh(b, i ? glowMat : solidMat); m.castShadow = shadow && !i; g.add(m); } }); return g; }
}
export const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n), box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(1, 0), blob = new THREE.SphereGeometry(1, 12, 8), dome = new THREE.SphereGeometry(1, 20, 7, 0, PI * 2, 0, PI / 2);
export function rock(rough = .25, detail = 1) { // caillou à facettes
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, k = rnd(1, 50); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + rough * sin(x * 7 + k) * cos(y * 6 + k * 2) + rough * sin(z * 8 - k); p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals(); return g;
}

// Un groupe d'objets identiques, réparti par tronçons pour ne dessiner que ce qui est visible.
export function scatter(scene, [solid, glow], items, tints, material = solidMat) {
  const chunks = new Map(), out = []; for (const o of items) { const k = o.paquet ?? floor(o.z / 130) * 2 + (o.x > 0); (chunks.get(k) || chunks.set(k, []).get(k)).push(o); }
  for (const [k, l] of chunks) {
    const parts = [[solid, material], [glow, glowMat]].filter(([g]) => g).map(([g, m]) => new THREE.InstancedMesh(g, m, l.length));
    l.forEach((o, i) => { O.position.set(o.x, o.y ?? 0, o.z); O.rotation.set(o.tilt || 0, o.r || 0, o.roll || 0, 'YXZ'); const s = o.s || 1; O.scale.set(s, s * (o.h || 1), s); O.updateMatrix(); parts.forEach((p, j) => { p.setMatrixAt(i, O.matrix); if (!j && tints) p.setColorAt(i, new THREE.Color(tints[i % tints.length])); }); });
    parts.forEach(p => { p.computeBoundingSphere(); p.matrixAutoUpdate = false; p.userData.chunk = true; p.userData.paquet = k; scene.add(p); out.push(p); });
  }
  return out;
}

/* ---------- Contours à l'encre : repérés dans l'image grâce à la profondeur ---------- */
export function createInk(renderer) {
  const target = new THREE.WebGLRenderTarget(8, 8, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(8, 8, THREE.UnsignedIntType) });
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { image: { value: target.texture }, depth: { value: target.depthTexture }, px: { value: new THREE.Vector2() }, range: { value: new THREE.Vector2() }, force: { value: 1 }, ink: { value: new THREE.Color() }, halo: { value: null }, lueur: { value: 0 }, coder: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D image, depth; uniform vec2 px, range; uniform float force, lueur, coder; uniform vec3 ink; uniform sampler2D halo;
      float inv(vec2 p){ return mix(1. / range.x, 1. / range.y, texture2D(depth, p).x); }
      void main(){
        float c = inv(u), l = inv(u - vec2(px.x, 0.)), r = inv(u + vec2(px.x, 0.)), d = inv(u - vec2(0., px.y)), t = inv(u + vec2(0., px.y));
        float near = max(c, max(max(l, r), max(d, t))), edge = max(abs(l + r - 2. * c), abs(d + t - 2. * c)) / near;
        float a = force * smoothstep(.006, .02, edge) * mix(.12, .92, smoothstep(1. / 420., 1. / 70., near));
        gl_FragColor = vec4(mix(texture2D(image, u).rgb, ink, a), 1.); if (lueur > 0.) gl_FragColor.rgb += texture2D(halo, u).rgb * lueur;
        if (coder > 0.) { vec3 c = max(gl_FragColor.rgb, 0.); gl_FragColor.rgb = mix(1.055 * pow(c + 1e-7, vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308))); }
        #include <colorspace_fragment>
      }` });
  const zoom = creerAgrandisseur(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), stage = new THREE.Scene(), eye = new THREE.Camera(), size = new THREE.Vector2(); quad.frustumCulled = false; stage.add(quad);
  // Le halo : ce qui brille très fort (lave, flammes) déborde un peu. Calculé en tout petit, donc presque gratuit.
  const small = [0, 1].map(() => new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false })), pass = code => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { image: { value: null }, pas: { value: new THREE.Vector2() } }, vertexShader: material.vertexShader, fragmentShader: `varying vec2 u; uniform sampler2D image; uniform vec2 pas; ${code}` });
  const bright = pass('void main(){ vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { vec3 c = clamp(texture2D(image, u + pas * (vec2(i % 2, i / 2) - .5)).rgb, 0., 6.); float m = max(c.r, max(c.g, c.b)); s += c * smoothstep(1.15, 2., m); } gl_FragColor = vec4(s * .25, 1.); }');
  const blur = pass('void main(){ vec3 s = texture2D(image, u).rgb * .16; for (int i = 1; i < 7; i++) { float f = float(i), w = exp(-f * f * .07) * .148; s += (texture2D(image, u + pas * f * 1.5).rgb + texture2D(image, u - pas * f * 1.5).rgb) * w; } gl_FragColor = vec4(s, 1.); }');
  const step = (m, from, x, y, to) => { m.uniforms.image.value = from; m.uniforms.pas.value.set(x, y); quad.material = m; renderer.setRenderTarget(to); renderer.render(stage, eye); };
  return {
    color: material.uniforms.ink.value,
    async compile(scene, camera) { for (const m of [material, ...zoom.matieres]) { quad.material = m; renderer.compile(stage, eye); } quad.material = material; renderer.setRenderTarget(target); const done = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await done; },
    render(scene, camera, lines = true, halo = 0, echelle = 1) {
      material.uniforms.force.value = lines ? 1 : 0;
      renderer.getDrawingBufferSize(size); const W0 = size.x, H0 = size.y; if (echelle < 1) size.set(Math.round(W0 * echelle), Math.round(H0 * echelle)); if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      const w = Math.max(1, size.y / 820); material.uniforms.px.value.set(w / size.x, w / size.y); material.uniforms.range.value.set(camera.near, camera.far);
      renderer.setRenderTarget(target); renderer.render(scene, camera); material.uniforms.lueur.value = halo;
      if (halo) { const W = Math.ceil(size.x / 5), H = Math.ceil(size.y / 5), [a, b] = small; if (a.width !== W || a.height !== H) small.forEach(t => t.setSize(W, H)); step(bright, target.texture, 2.5 / size.x, 2.5 / size.y, a); step(blur, a.texture, 1 / W, 0, b); step(blur, b.texture, 0, 1 / H, a); material.uniforms.halo.value = a.texture; quad.material = material; }
      const dessine = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(stage, eye); }; material.uniforms.coder.value = echelle < 1 ? 1 : 0;
      if (echelle < 1) { zoom.taille(size.x, size.y, W0, H0); dessine(material, zoom.petit); zoom.passer(dessine); quad.material = material; renderer.setRenderTarget(null); } else dessine(material, null);
    },
  };
}
