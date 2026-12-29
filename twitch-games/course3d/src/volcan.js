// Le Volcan Griffu en version réaliste : lac de lave, falaises de roche noire, coulées, fumée et végétation d'après photo.
import * as THREE from 'three';
import { C, HALF, BEGIN, place, frame } from './circuits.js';
import { eau, rnd, pick } from './style.js';
import { rockery, rockMaterial, settle, plants } from './nature.js';
import { T } from './images.js';
import CELLS from '../images/volcan.json';

const { sin, cos, PI, abs, max } = Math, V = new THREE.Vector3(), LAVA = -30, middle = z => frame(z).cx, beside = i => (i % 2 ? 1 : -1);
const rockMat = rockMaterial(`
    diffuseColor.rgb = (diffuseColor.rgb * .8 + .1) * mix(vec3(.21, .19, .23), vec3(.36, .25, .24), smoothstep(.5, .8, rv)) * (rd * 2.1) * 1.1;`, { force: .3, light: `
    { float low = smoothstep(20., -2., vWater.y - (${LAVA}.)); vec2 cp = (rn.x > rn.z ? vWater.zy : vWater.xy) * .032; float web = texture2D(reflets, cp + .06 * rd).r; float crack = smoothstep(.42, .66, web) * smoothstep(26., 2., vWater.y - (${LAVA}.));
      outgoingLight += diffuseColor.rgb * vec3(9., 2.6, .5) * low * low * (.85 + .15 * sin(time * 1.7 + vWater.x * .1)) + vec3(2.2, .75, .1) * crack * (.8 + .3 * sin(time * 1.3 + vWater.z * .2)); }` });
const uniforms = () => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: eau.time, reflets: eau.reflets, lave: { value: T.lave }, roche: { value: T.roche } });

export function volcan(scene) {
  // Lac de lave : plaques refroidies qui dérivent, séparées par la lave à vif
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(2600, C.LENGTH + 2400).rotateX(-PI / 2), new THREE.ShaderMaterial({ fog: true, uniforms: uniforms(),
    vertexShader: `varying vec3 w; varying float r;
      #include <fog_pars_vertex>
      void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D reflets, lave, roche; uniform float time; varying vec3 w;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec2 p = w.xz * .0062 + time * vec2(.0012, -.0031); vec2 q = vec2(texture2D(roche, p * .35).r, texture2D(roche, p.yx * .31 + .4).r) - .5;
        float web = texture2D(reflets, p + q * .16).r, fine = texture2D(reflets, p.yx * 2.7 + q * .3).r, crust = texture2D(roche, w.xz * .04 + time * vec2(.0077, -.02)).r;
        vec3 hot = texture2D(lave, p * 2.2 + q * .2 + time * .004).rgb; float river = smoothstep(.40, .55, texture2D(roche, w.xz * .0021 + vec2(time * .0006, 0.)).r + q.x * .2);
        float heat = smoothstep(.2, .5, web) + smoothstep(.36, .62, fine) * .34 + river * .85; heat *= .88 + .12 * sin(time * 1.4 + w.x * .05 + w.z * .04);
        vec3 cold = vec3(.10, .03, .03) * (crust * 1.9) + hot * vec3(.34, .10, .05);
        vec3 k = mix(cold, hot * vec3(1.7, 1.5, .9) + vec3(.12, .04, 0.), clamp(heat, 0., 1.)); k += vec3(1.1, .72, .16) * smoothstep(.75, 1.7, heat) * 1.15;
        gl_FragColor = vec4(mix(k, fogColor, .8 * smoothstep(120., 1300., vFogDepth)), 1.);
      }` })); lake.position.set(0, LAVA, C.LENGTH / 2); scene.add(lake);

  // Falaises et aiguilles de roche
  const { add, tower, mark, solid, build } = rockery(() => LAVA - 3), falls = [], sides = [];
  for (let i = 0, s = BEGIN - 20; s < C.END + 90; s += 19, i++) {
    const d = beside(i), r = rnd(9, 16), f = frame(s), x = HALF + 9 + r * 1.35 + rnd() ** 2 * 30; place(V, s, d * x, 0); if (abs(V.x - middle(V.z)) < HALF + 6 + r) continue;
    const spire = i % 5 === 3, top = f.y + (d < 0 ? (spire ? rnd(6, 16) : rnd(-13, 3)) : rnd(-19, -8)), X = V.x, Z = V.z; sides[solid.length] = spire ? 'aiguille' : pick(['vert', 'brule', 'cristal', 'brule', 'vert']); tower(X, Z, r, top, spire ? .82 : .4, spire ? 1.5 : 1);
    if (!spire && i % 3 === 0) falls.push([X, Z, r, top, -d]);
  }
  for (let i = 0; i < 44; i++) { const z = BEGIN - 60 + i * (C.END + 320) / 44, d = beside(i), x = middle(z) + d * rnd(95, 230), r = rnd(18, 36), top = rnd(-6, 34); sides[solid.length] = pick(['brule', 'vert', 'basalte']); tower(x, z, r, top, .5, 1.1); if (i % 4 < 2) falls.push([x, z, r, top, -d]); }
  for (let i = 0; i < 120; i++) { const z = rnd(BEGIN - 60, C.END + 120), x = middle(z) + beside(i) * rnd(5, 110), s = rnd(2, 8); add(x, LAVA + s * .05, z, s, .6); }
  for (const [u, d, R] of [[.2, -1, 34], [.47, 1, 36], [.7, -1, 38], [.95, 1, 40]]) { const z = C.LENGTH * u, x = middle(z) + d * (HALF + 80); for (let i = 0; i <= 12; i++) { const a = PI * i / 12; add(x + cos(a) * R, LAVA + sin(a) * R * 1.3, z + rnd(-3, 3), rnd(10, 14)); } sides[solid.length] = 'brule'; mark(x, z, R); }

  // Végétation, cristaux et colonnes de basalte
  const flora = [], KIND = { vert: [['fougere', 4, 8], ['palmier', 12, 19], ['fougere', 4, 8], ['fougere', 5, 9]], brule: [['arbre', 9, 16], ['cristaux', 3, 5.5], ['fougere', 3, 5]], cristal: [['cristaux', 5, 10], ['cristaux', 3, 6], ['arbre', 9, 13]], basalte: [['basalte', 14, 24], ['arbre', 12, 18]], aiguille: [['cristaux', 3, 5]] };
  const cliffs = build(scene, rockMat); settle(cliffs, solid, r => 6 + r * .3, (p, k) => { if (p.y < LAVA + 5) return; const [type, a, b] = pick(KIND[sides[k]] || KIND.brule); flora.push({ type, x: p.x, y: p.y, z: p.z, s: rnd(a, b), sway: { palmier: .35, fougere: .3 }[type] }); });
  for (let i = 0; i < 40; i++) { const z = BEGIN + (C.END + 60) * i / 40, x = middle(z) + beside(i) * rnd(HALF + 12, 100); flora.push({ type: 'basalte', x, y: LAVA - 1, z, s: rnd(14, 30) }); }
  for (let i = flora.length - 1; i > 0; i--) { const j = Math.floor(rnd(0, i + 1)); [flora[i], flora[j]] = [flora[j], flora[i]]; } const all = flora.length, green = plants(scene, flora, { map: T.volcanPlantes, cells: CELLS, cols: 3, rows: 2, light: [1.08, .84, .76] });

  // Cascades de lave
  const pos = [], uv = [], idx = [], steps = 18, ray = new THREE.Raycaster(); falls.forEach(([x, z, r, top, d], n) => {
    const width = r * rnd(.28, .42), turn = rnd(-.5, .5), dx = d * cos(turn), dz = sin(turn), base = pos.length / 3;
    // la coulée suit la falaise : à chaque hauteur, on cherche la roche depuis l'extérieur
    const near = cliffs.filter(m => m.boundingSphere.center.distanceTo(V.set(x, m.boundingSphere.center.y, z)) < m.boundingSphere.radius + r * 2), high = top + r * .1, ledge = []; let last = 0;
    for (let i = 0; i <= steps; i++) { const y = high + (LAVA - 1 - high) * i / steps; ray.set(new THREE.Vector3(x + dx * r * 2.4, y, z + dz * r * 2.4), new THREE.Vector3(-dx, 0, -dz)); ray.far = r * 2.4; const hit = ray.intersectObjects(near, false)[0]; ledge.push(last = max(last, hit ? r * 2.4 - hit.distance : 0)); }
    for (let i = 0; i <= steps; i++) { const u = i / steps, out = ledge[i] + .1, y = high + (LAVA - 1 - high) * u; for (const [e, bulge] of [[-1, 0], [0, 1], [1, 0]]) { const w = width * (1 + u * .5) * e; pos.push(x + dx * (out + bulge * 1.2) - dz * w, y, z + dz * (out + bulge * 1.2) + dx * w); uv.push(e * .5 + .5, u * (top - LAVA) / 20 + n * .37); }
      if (i) { const b = base + i * 3; for (const k of [0, 1]) idx.push(b + k - 3, b + k, b + k - 2, b + k - 2, b + k, b + k + 1); } } });
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx);
  scene.add(new THREE.Mesh(fg, new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, uniforms: uniforms(),
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D lave, roche; uniform float time; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ float e = abs(vUv.x - .5) * 2., n = texture2D(roche, vec2(vUv.x * .35, vUv.y * .22 - time * .11)).r; if (e > .55 + n * .6) discard;
        vec3 hot = texture2D(lave, vec2(vUv.x * .4, vUv.y * .3 - time * .16)).rgb; float core = 1. - smoothstep(.1, .95, e);
        gl_FragColor = vec4(hot * vec3(1.6, 1.3, .8) + vec3(1.1, .7, .18) * core * smoothstep(.25, .65, n) * 1.4, 1.);
        #include <fog_fragment>
      }` })));

  // Fumées
  const smokes = []; falls.forEach(([x, z, r, , d], i) => { if (i % 2 === 0) smokes.push([x + d * r * 1.7, LAVA - 1, z, rnd(16, 26), .55]); }); for (let i = 0; i < 24; i++) { const z = -40 + i * (C.LENGTH + 260) / 24; smokes.push([middle(z) + beside(i) * rnd(95, 260), LAVA - 2, z, rnd(55, 105), .85]); }
  const sg = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, .5, 0); sg.index = quad.index; sg.setAttribute('position', quad.attributes.position); sg.setAttribute('uv', quad.attributes.uv); sg.instanceCount = smokes.length;
  sg.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(smokes.flatMap(s => s.slice(0, 4))), 4)); sg.setAttribute('force', new THREE.InstancedBufferAttribute(new Float32Array(smokes.map(s => s[4])), 1));
  const smoke = new THREE.Mesh(sg, new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms(), map: { value: T.fumee } },
    vertexShader: `attribute vec4 at; attribute float force; uniform float time; varying vec2 vUv; varying float a, seed;
      #include <fog_pars_vertex>
      void main(){ vec3 to = normalize(cameraPosition - at.xyz), side = normalize(cross(vec3(0., 1., 0.), to)); float h = uv.y; seed = at.x * .37 + at.z * .13; vec3 p = at.xyz + side * at.w * (position.x * (mod(floor(at.z), 2.) * 2. - 1.) + h * h * .12 * sin(time * .35 + seed)) + vec3(0., h * at.w * (1.15 + .04 * sin(time * .5 + seed)), 0.);
        vUv = uv; a = force * smoothstep(8., 40., distance(cameraPosition, at.xyz)); vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map, roche; uniform float time; varying vec2 vUv; varying float a, seed;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec2 n = vec2(texture2D(roche, vUv * .12 + vec2(seed, -time * .012)).r, texture2D(roche, vUv.yx * .13 + vec2(-time * .014, seed)).r) - .5; vec4 k = texture2D(map, vUv + n * .07 * vUv.y); if (k.a < .01) discard;
        gl_FragColor = vec4(k.rgb * vec3(1.15, .95, .95) + vec3(.12, .03, .03), k.a * a);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, .45 * smoothstep(fogNear, fogFar, vFogDepth));
      }` })); smoke.frustumCulled = false; smoke.renderOrder = 2; scene.add(smoke);
  return { setLight(on) { green.geometry.instanceCount = Math.floor(all * (on ? .6 : 1)); smoke.visible = !on; }, update() {} };
}
