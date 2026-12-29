// Agrandissement de l'image : le jeu est calculé en plus petit, puis agrandi en suivant les contours et rendu net.
// Méthode FidelityFX Super Resolution 1.0 d'AMD (licence MIT), réécrite ici en deux passes : EASU (agrandir) et RCAS (netteté).
/*! D'après FidelityFX FSR 1.0, Copyright (c) 2021 Advanced Micro Devices, Inc., licence MIT : https://github.com/GPUOpen-Effects/FidelityFX-FSR/blob/master/license.txt */
import * as THREE from 'three';

const VERTEX = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
const passe = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERTEX, fragmentShader });
export function creerAgrandisseur() {
  const petit = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), grand = petit.clone();
  const easu = passe({ image: { value: petit.texture }, petit: { value: new THREE.Vector2() }, grand: { value: new THREE.Vector2() } }, `uniform highp sampler2D image; uniform vec2 petit, grand;
    vec3 lire(ivec2 p){ return texelFetch(image, clamp(p, ivec2(0), ivec2(petit) - 1), 0).rgb; }
    float clair(vec3 c){ return c.g + .5 * (c.r + c.b); }
    void sens(inout vec2 dir, inout float net, float w, float a, float b, float c, float d, float e){ // a en haut, b à gauche, c au centre, d à droite, e en bas
      float x = d - b, y = e - a, lx = clamp(abs(x) / max(max(abs(d - c), abs(c - b)), 1e-5), 0., 1.), ly = clamp(abs(y) / max(max(abs(e - c), abs(c - a)), 1e-5), 0., 1.); dir += vec2(x, y) * w; net += (lx * lx + ly * ly) * w; }
    void point(inout vec3 somme, inout float poids, vec2 off, vec2 dir, vec2 len, float lob, float clp, vec3 c){
      vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len; float d = min(dot(v, v), clp), wb = .4 * d - 1., wa = lob * d - 1.; wb = 1.5625 * wb * wb - .5625; float w = wb * wa * wa; somme += c * w; poids += w; }
    void main(){
      vec2 p = gl_FragCoord.xy * petit / grand - .5, fp = floor(p); p -= fp; ivec2 o = ivec2(fp);
      vec3 b = lire(o + ivec2(0, -1)), c = lire(o + ivec2(1, -1)), e = lire(o + ivec2(-1, 0)), f = lire(o), g = lire(o + ivec2(1, 0)), h = lire(o + ivec2(2, 0)), i = lire(o + ivec2(-1, 1)), j = lire(o + ivec2(0, 1)), k = lire(o + ivec2(1, 1)), l = lire(o + ivec2(2, 1)), n = lire(o + ivec2(0, 2)), q = lire(o + ivec2(1, 2));
      float bl = clair(b), cl = clair(c), el = clair(e), fl = clair(f), gl = clair(g), hl = clair(h), il = clair(i), jl = clair(j), kl = clair(k), ll = clair(l), nl = clair(n), ql = clair(q);
      vec2 dir = vec2(0.); float net = 0.; sens(dir, net, (1. - p.x) * (1. - p.y), bl, el, fl, gl, jl); sens(dir, net, p.x * (1. - p.y), cl, fl, gl, hl, kl); sens(dir, net, (1. - p.x) * p.y, fl, il, jl, kl, nl); sens(dir, net, p.x * p.y, gl, jl, kl, ll, ql);
      float r = dot(dir, dir); dir = r < 3.05e-5 ? vec2(1., 0.) : dir * inversesqrt(r); net *= .5; net *= net;
      float etire = dot(dir, dir) / max(abs(dir.x), abs(dir.y)); vec2 len = vec2(1. + (etire - 1.) * net, 1. - .5 * net); float lob = .5 - .29 * net, clp = 1. / lob;
      vec3 s = vec3(0.); float w = 0.;
      point(s, w, vec2(0., -1.) - p, dir, len, lob, clp, b); point(s, w, vec2(1., -1.) - p, dir, len, lob, clp, c); point(s, w, vec2(-1., 1.) - p, dir, len, lob, clp, i); point(s, w, vec2(0., 1.) - p, dir, len, lob, clp, j); point(s, w, -p, dir, len, lob, clp, f); point(s, w, vec2(-1., 0.) - p, dir, len, lob, clp, e);
      point(s, w, vec2(1., 1.) - p, dir, len, lob, clp, k); point(s, w, vec2(2., 1.) - p, dir, len, lob, clp, l); point(s, w, vec2(2., 0.) - p, dir, len, lob, clp, h); point(s, w, vec2(1., 0.) - p, dir, len, lob, clp, g); point(s, w, vec2(1., 2.) - p, dir, len, lob, clp, q); point(s, w, vec2(0., 2.) - p, dir, len, lob, clp, n);
      gl_FragColor = vec4(clamp(s / w, min(min(f, g), min(j, k)), max(max(f, g), max(j, k))), 1.); }`);
  const rcas = passe({ image: { value: grand.texture }, force: { value: .87 } }, `uniform highp sampler2D image; uniform float force;
    void main(){ ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(image, 0) - 1; vec3 e = texelFetch(image, p, 0).rgb, b = texelFetch(image, max(p - ivec2(0, 1), ivec2(0)), 0).rgb, d = texelFetch(image, max(p - ivec2(1, 0), ivec2(0)), 0).rgb, f = texelFetch(image, min(p + ivec2(1, 0), m), 0).rgb, h = texelFetch(image, min(p + ivec2(0, 1), m), 0).rgb;
      vec3 mn = min(min(b, d), min(f, h)), mx = max(max(b, d), max(f, h)), lo = min(mn, e) / (4. * mx + 1e-4), hi = (1. - max(mx, e)) / min(4. * mn - 4., -1e-4), l = max(-lo, hi); float lobe = max(-.1875, min(max(l.r, max(l.g, l.b)), 0.)) * force;
      gl_FragColor = vec4(clamp((lobe * (b + d + f + h) + e) / (4. * lobe + 1.), 0., 1.), 1.); }`);
  return {
    petit, matieres: [easu, rcas],
    taille(w, h, W, H) { if (petit.width !== w || petit.height !== h) petit.setSize(w, h); if (grand.width !== W || grand.height !== H) grand.setSize(W, H); easu.uniforms.petit.value.set(w, h); easu.uniforms.grand.value.set(W, H); },
    passer(dessine) { dessine(easu, grand); dessine(rcas, null); },
  };
}
