// La forge : pierre taillée, bois brûlé, lave et flammes, pour habiller les obstacles aux couleurs d'un monde.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { eau, water, rnd } from './style.js';
import { T } from './images.js';

const { sin, cos, PI, max, min, abs, floor } = Math, O = new THREE.Object3D(), V = new THREE.Vector3();
export const LAVE = new THREE.Color(4, 1, 1); // cette « couleur » devient de la lave liquide

/* ---------- Petits bouts de calcul partagés ---------- */
export const OUTILS = `uniform sampler2D roche, lave;
  vec4 trois(sampler2D t, vec3 p, vec3 n){ return texture2D(t, p.zy) * n.x + texture2D(t, p.xz) * n.y + texture2D(t, p.xy) * n.z; }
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

/* ---------- Formes ---------- */
const nu = geo => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.morphAttributes = {}; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
export const facettes = geo => { const g = nu(geo); g.computeVertexNormals(); return g; };
// Déforme légèrement chaque coin, pour un air taillé à la main (deux coins au même endroit bougent ensemble).
export function tailler(geo, k = .12) {
  const g = nu(geo), p = g.attributes.position, h = (x, y, z, n) => { const s = sin(x * 12.98 + y * 78.23 + z * 37.72 + n * 9.1) * 43758.5; return s - floor(s) - .5; };
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map(q => Math.round(q * 50) / 50); p.setXYZ(i, x + h(x, y, z, 1) * k, y + h(x, y, z, 2) * k, z + h(x, y, z, 3) * k); } g.computeVertexNormals(); return g;
}
export function bloc(w, h, d, c = .3) { // un pavé aux arêtes cassées, centré
  const s = new THREE.Shape(), x = w / 2 - c, y = h / 2 - c, k = c * .8; s.moveTo(-x + k, -y); for (const [a, b] of [[x - k, -y], [x, -y + k], [x, y - k], [x - k, y], [-x + k, y], [-x, y - k], [-x, -y + k]]) s.lineTo(a, b);
  return facettes(new THREE.ExtrudeGeometry(s, { depth: d - c * 2, bevelEnabled: true, bevelSize: c, bevelThickness: c, bevelSegments: 1 }).translate(0, 0, -d / 2 + c));
}
export const colonne = (r, h, c = .12) => facettes(new THREE.LatheGeometry([[r, 0], [r, h - c * r], [r - c * r, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 6)); // une colonne de basalte
export function tronc(L, r0, r1, bosse = .13) { // un tronc couché le long de z, de r0 à r1
  const g = new THREE.CylinderGeometry(r1, r0, L, 11, max(3, floor(L / 1.6))).rotateX(PI / 2), p = g.attributes.position, k = rnd(0, 9);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), n = 1 + bosse * (sin(a * 3 + z * .5 + k) * .6 + sin(z * 1.3 + k * 2) * .5 + sin(a * 5 + k) * .35), end = abs(z) > L / 2 - .01 ? sin(a * 4 + k) * .35 * Math.sign(z) : 0; p.setXYZ(i, x * n, y * n, z + end); }
  g.computeVertexNormals(); return g;
}
// Assemble des morceaux en une seule forme : couleur, place, rotation, taille et chaleur de chacun.
export class Forge {
  constructor() { this.l = []; }
  add(geo, color, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], s = 1, braise = 0) {
    const g = nu(geo), n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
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
