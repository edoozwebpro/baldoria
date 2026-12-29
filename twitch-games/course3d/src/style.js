// Le style du jeu : couleurs en aplats, ombres nettes et contours à l'encre, comme une bande dessinée.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI, floor } = Math;
const steps = new THREE.DataTexture(new Uint8Array([140, 140, 205, 255]), 4, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
export const mat = ({ roughness, ...o } = {}) => new THREE.MeshToonMaterial({ gradientMap: steps, ...o });
export const solidMat = mat({ vertexColors: true }), glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export const FONT = '"Barlow Condensed","Arial Narrow",Impact,sans-serif';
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
export function scatter(scene, [solid, glow], items, tints) {
  const chunks = new Map(), out = []; for (const o of items) { const k = floor(o.z / 130) * 2 + (o.x > 0); (chunks.get(k) || chunks.set(k, []).get(k)).push(o); }
  for (const l of chunks.values()) {
    const parts = [[solid, solidMat], [glow, glowMat]].filter(([g]) => g).map(([g, m]) => new THREE.InstancedMesh(g, m, l.length));
    l.forEach((o, i) => { O.position.set(o.x, o.y ?? 0, o.z); O.rotation.set(o.tilt || 0, o.r || 0, o.roll || 0, 'YXZ'); const s = o.s || 1; O.scale.set(s, s * (o.h || 1), s); O.updateMatrix(); parts.forEach((p, j) => { p.setMatrixAt(i, O.matrix); if (!j && tints) p.setColorAt(i, new THREE.Color(tints[i % tints.length])); }); });
    parts.forEach(p => { p.computeBoundingSphere(); p.matrixAutoUpdate = false; p.userData.chunk = true; scene.add(p); out.push(p); });
  }
  return out;
}

/* ---------- Contours à l'encre : repérés dans l'image grâce à la profondeur ---------- */
export function createInk(renderer) {
  const target = new THREE.WebGLRenderTarget(8, 8, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(8, 8, THREE.UnsignedIntType) });
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { image: { value: target.texture }, depth: { value: target.depthTexture }, px: { value: new THREE.Vector2() }, range: { value: new THREE.Vector2() }, force: { value: 1 }, ink: { value: new THREE.Color() } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D image, depth; uniform vec2 px, range; uniform float force; uniform vec3 ink;
      float inv(vec2 p){ return mix(1. / range.x, 1. / range.y, texture2D(depth, p).x); }
      void main(){
        float c = inv(u), l = inv(u - vec2(px.x, 0.)), r = inv(u + vec2(px.x, 0.)), d = inv(u - vec2(0., px.y)), t = inv(u + vec2(0., px.y));
        float near = max(c, max(max(l, r), max(d, t))), edge = max(abs(l + r - 2. * c), abs(d + t - 2. * c)) / near;
        float a = force * smoothstep(.006, .02, edge) * mix(.12, .92, smoothstep(1. / 420., 1. / 70., near));
        gl_FragColor = vec4(mix(texture2D(image, u).rgb, ink, a), 1.);
        #include <colorspace_fragment>
      }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), stage = new THREE.Scene(), eye = new THREE.Camera(), size = new THREE.Vector2(); quad.frustumCulled = false; stage.add(quad);
  return {
    color: material.uniforms.ink.value,
    async compile(scene, camera) { renderer.setRenderTarget(target); const done = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await done; },
    render(scene, camera, lines = true) {
      material.uniforms.force.value = lines ? 1 : 0;
      renderer.getDrawingBufferSize(size); if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      const w = Math.max(1, size.y / 820); material.uniforms.px.value.set(w / size.x, w / size.y); material.uniforms.range.value.set(camera.near, camera.far);
      renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(stage, eye);
    },
  };
}
