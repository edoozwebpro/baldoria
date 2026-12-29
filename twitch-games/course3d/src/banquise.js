// La Banquise Polaire en version réaliste : mer qui reflète l'aurore, icebergs, falaises enneigées et animaux d'après photo.
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { eau, water, rnd, pick } from './style.js';
import { rockery, rockMaterial, settle, plants, flows, panorama, PANO_GLSL } from './nature.js';
import { THEMES } from './mondes.js';
import { T } from './images.js';
import CELLS from '../images/banquise.json'; import bearBytes from '../images/ours.bin';

const { sin, cos, PI, abs, floor } = Math, V = new THREE.Vector3(), O = new THREE.Object3D(), SEA = -30, middle = z => frame(z).cx, beside = i => (i % 2 ? 1 : -1);
const UP = 'float upw = inverseTransformDirection(normalize(vNormal), viewMatrix).y;';
const rockMat = rockMaterial(`
    ${UP} float snow = smoothstep(.18, .5, upw + (rd - .55) * .55 + (rv - .5) * .3); vec3 stone = (diffuseColor.rgb * .8 + .1) * mix(vec3(.42, .45, .52), vec3(.56, .53, .52), smoothstep(.5, .8, rv)) * (rd * 2.1);
    diffuseColor.rgb = mix(stone, vec3(.60, .68, .80) * (.72 + .5 * rd), snow);`, { force: 0 });
const iceMat = rockMaterial(`
    ${UP} float snow = smoothstep(.3, .62, upw + (rd - .55) * .35); float deep = clamp((rd - .3) * 1.5, 0., 1.);
    diffuseColor.rgb = mix(mix(vec3(.10, .46, .62), vec3(.56, .86, .95), deep), vec3(.60, .69, .82) * (.72 + .5 * rd), snow);`, { force: 0, light: `
    outgoingLight += vec3(.02, .16, .22) * (1. - snow) * (.5 + .5 * deep) + vec3(.0, .12, .14) * smoothstep(5., -1., vWater.y - (${SEA}.));` });

export function banquise(scene) {
  // Mer : elle reflète ton ciel, soleil et aurore compris
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3600, C.LENGTH + 3000).rotateX(-PI / 2), new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: eau.time, ...panorama(THEMES.banquise.lointain), vagues: { value: T.sableRelief }, roche: { value: T.roche } },
    vertexShader: `varying vec3 w;
      #include <fog_pars_vertex>
      void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D vagues, roche; uniform float time; varying vec3 w;
      #include <common>
      #include <fog_pars_fragment>
      ${PANO_GLSL}
      void main(){ vec3 to = w - cameraPosition; float d = length(to); to /= d;
        vec2 a = texture2D(vagues, w.xz * .0075 + time * vec2(.004, .006)).xy, b = texture2D(vagues, w.zx * .017 - time * vec2(.007, .005)).xy, s = (a + b - 1.) * .42 / (1. + d * .007);
        vec3 n = normalize(vec3(s.x, 1., s.y)), r = reflect(to, n); r.y = abs(r.y) + .02; float f = .06 + .94 * pow(1. - max(dot(-to, n), 0.), 3.2);
        vec3 deep = mix(vec3(.004, .035, .085), vec3(.01, .09, .15), texture2D(roche, w.xz * .004).r), k = mix(deep, pano(normalize(r)) * 1.1, clamp(f, 0., .9)); k += vec3(.8, .95, 1.) * smoothstep(.17, .3, s.x + s.y) * .12;
        gl_FragColor = vec4(mix(k, fogColor, .75 * smoothstep(220., 1700., vFogDepth)), 1.);
      }` })); sea.position.set(0, SEA, C.LENGTH / 2); scene.add(sea);

  // Falaises enneigées, icebergs et plaques de glace
  const cliffs = rockery(() => SEA - 3), bergs = rockery(() => SEA - 4), floes = rockery(() => SEA), falls = [];
  for (let i = 0, s = BEGIN - 20; s < C.END + 90; s += 20, i++) {
    const d = beside(i), r = rnd(10, 16), f = frame(s), x = HALF + 9 + r * 1.35 + rnd() ** 2 * 30; place(V, s, d * x, 0); if (abs(V.x - middle(V.z)) < HALF + 6 + r) continue; const top = f.y + (d < 0 ? rnd(-13, 2) : rnd(-18, -8));
    if (i % 4 === 2) bergs.tower(V.x, V.z, r, top - 3, .75, 1.35); else { cliffs.tower(V.x, V.z, r, top, .3); if (i % 4 === 1) falls.push([V.x, V.z, r, top, -d]); }
  }
  for (let i = 0; i < 40; i++) { const z = BEGIN - 60 + i * (C.END + 360) / 40, d = beside(i), x = middle(z) + d * rnd(100, 250), r = rnd(16, 34); if (i % 5 < 3) bergs.tower(x, z, r, rnd(-18, 18), .7, 1.3); else { const top = rnd(-8, 16); cliffs.tower(x, z, r, top, .4); falls.push([x, z, r, top, -d]); } }
  for (let i = 0; i < 230; i++) { const z = rnd(BEGIN - 80, C.END + 160), x = middle(z) + beside(i) * (3 + rnd() ** 1.4 * 230), s = i < 46 ? rnd(13, 20) : rnd(2, 9); Object.assign(floes.add(x, SEA + .3, z, s, s > 12 ? .2 : .26), { tilt: 0, roll: 0 }); if (i < 46) floes.mark(x, z, s * .62); }

  // Forêts, colonies de manchots, phoques et igloos
  const flora = [], rocky = cliffs.build(scene, rockMat), icy = bergs.build(scene, iceMat), flat = floes.build(scene, iceMat), at = (type, p, s, sway) => flora.push({ type, x: p.x, y: p.y, z: p.z, s, sway }), bird = () => pick(['manchot', 'manchot2']);
  const kind = cliffs.solid.map((_, i) => (i % 3 === 1 ? 'colonie' : 'foret'));
  settle(rocky, cliffs.solid, r => 9 + r * .35, (p, k) => { if (p.y < SEA + 4) return; if (kind[k] === 'colonie') { at(bird(), p, rnd(4.2, 5.4), -rnd(.5, 1.3)); if (rnd() < .5) at(bird(), { x: p.x + rnd(-2, 2), y: p.y - .4, z: p.z + 2 }, rnd(3, 4), -1); } else at('sapin', p, rnd(9, 19), .12); });
  settle(icy, bergs.solid, () => 4, (p, k, i) => { if (i < 3 && p.y > SEA + 4) at(bird(), p, rnd(4, 5), -1); });
  const homes = floes.solid.map((_, i) => ['phoque', 'igloo', 'colonie', 'phoque', 'ours'][i % 5]), bears = [];
  settle(flat, floes.solid, () => 7, (p, k, i) => { const h = homes[k]; if (h === 'phoque' && i % 3 === 0) at('phoque', p, rnd(6, 8.5)); else if (h === 'igloo') { if (!i) at('igloo', p, 14); else if (i > 4) at(bird(), p, rnd(4, 5), -.8); } else if (h === 'colonie') at(bird(), p, rnd(4, 5.4), -rnd(.4, 1.2)); else if (h === 'ours' && !i) bears.push([p.x, p.y, p.z, rnd(-.8, .8) + (k % 2 ? PI : 0)]); }, 1);
  for (let i = flora.length - 1; i > 0; i--) { const j = floor(rnd(0, i + 1)); [flora[i], flora[j]] = [flora[j], flora[i]]; } const life = plants(scene, flora, { map: T.banquiseElements, cells: CELLS, cols: 3, rows: 2, light: [.94, .95, 1.03] }), all = flora.length;

  // Ours polaires, en volume
  const buf = bearBytes.buffer, o = bearBytes.byteOffset, N = 1302, pos = new Float32Array(new Int16Array(buf.slice(o, o + N * 6))).map(x => x / 60000), uv = new Float32Array(N * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) { uv[i * 2] = (2 + pos[i * 3] + .5) / 3; uv[i * 2 + 1] = (pos[i * 3 + 1] + 1.5) / 2; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(o + N * 6, o + N * 6 + 15600)), 1)); g.computeVertexNormals();
  const herd = new THREE.InstancedMesh(g, bearMat, bears.length); herd.frustumCulled = false; scene.add(herd);

  // Cascades de glace
  scene.add(new THREE.Mesh(flows(rocky, falls, SEA), new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), roche: { value: T.roche } },
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D roche; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ float e = abs(vUv.x - .5) * 2., n = texture2D(roche, vec2(vUv.x * 1.3, vUv.y * .07)).r, m = texture2D(roche, vec2(vUv.x * .5 + .3, vUv.y * .04)).r; if (e > .5 + n * .7) discard;
        vec3 k = mix(vec3(.10, .48, .66), vec3(.72, .94, 1.), clamp(n * 1.5 - .35, 0., 1.)); k = mix(k, vec3(.92, .97, 1.), smoothstep(.62, .8, m)); gl_FragColor = vec4(k * (1.05 - e * .3), 1.);
        #include <fog_fragment>
      }` })));
  return {
    setLight(on) { life.geometry.instanceCount = floor(all * (on ? .6 : 1)); },
    update(t) { bears.forEach(([x, y, z, r], i) => { const a = sin(t * .22 + i * 2); O.position.set(x + cos(r) * a * 3, y + 5.9 + abs(sin(t * 2 + i)) * .12, z - sin(r) * a * 3); O.rotation.set(0, r + (cos(t * .22 + i * 2) < 0 ? PI : 0), sin(t * 2 + i) * .02); O.scale.setScalar(13); O.updateMatrix(); herd.setMatrixAt(i, O.matrix); }); herd.instanceMatrix.needsUpdate = true; },
  };
}
const bearMat = water(new THREE.MeshStandardMaterial({ map: T.banquiseElements, roughness: .9 }), { force: 0 });
