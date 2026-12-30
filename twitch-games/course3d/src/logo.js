// Le nom du jeu, en vraies lettres, avec des chats perchés dessus. Pour changer de nom, il suffit de changer NOM.
import * as THREE from 'three';
import { LETTRES } from './lettres.js';
import { createCharacter } from './personnage.js';
import { createAnimator } from './mouvements.js';
import { mettreChapeau } from './vestiaire.js';

export const NOM = ['CHAT', 'PERCHÉ'];
export function formes(ch) { // les contours d'une lettre, en unités de la police (1000 = la hauteur d'une ligne)
  const p = new THREE.ShapePath(), l = LETTRES[ch]; for (const [, c, n] of (l?.[1] || '').matchAll(/([MLQCZ])([^MLQCZ]*)/g)) { const v = n.split(',').map(Number); if (c === 'M') p.moveTo(...v); else if (c === 'L') p.lineTo(...v); else if (c === 'Q') p.quadraticCurveTo(...v); else if (c === 'C') p.bezierCurveTo(...v); }
  return { formes: p.subPaths.length ? p.toShapes() : [], large: l?.[0] || 300 };
}
export const volume = (f, epais, plus = 0, bord = 14) => new THREE.ExtrudeGeometry(f, { depth: epais, curveSegments: 7, bevelEnabled: true, bevelThickness: plus ? 1 : bord, bevelSize: plus || bord, bevelOffset: plus ? 0 : -bord, bevelSegments: plus ? 1 : 4 });

const LIGNES = [{ face: '#ffd21f', cote: '#e8590c', k: 1.36 }, { face: '#ffffff', cote: '#7a5cff', k: 1 }]; // couleurs et taille de chaque ligne
const rebond = u => u >= 1 ? 1 : 1 + 2 ** (-9 * u) * Math.sin((u * 9 - .75) * 2.1) * (u ? 1 : 0) - (u ? 0 : 1); // arrive trop vite, dépasse, se cale

export function creerLogo(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 1, 200), tout = new THREE.Group(), lettres = [], chats = []; scene.add(tout);
  const cle = new THREE.DirectionalLight('#fff', 2.4); cle.position.set(-7, 11, 14); cle.castShadow = true; cle.shadow.mapSize.set(1024, 1024); cle.shadow.normalBias = .04; Object.assign(cle.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 50 }); scene.add(cle, new THREE.HemisphereLight('#ffffff', '#ffc9a0', 1.9));
  const noir = new THREE.MeshBasicMaterial({ color: '#17131a' }), E = .0062; let haut = 0;
  NOM.forEach((mot, n) => {
    const { face, cote, k } = LIGNES[n % 2], mats = [new THREE.MeshStandardMaterial({ color: face, roughness: .34 }), new THREE.MeshStandardMaterial({ color: cote, roughness: .5 })], l = [...mot].map(ch => ({ ch, ...formes(ch) })), total = l.reduce((t, q) => t + q.large + 6, -6); let x = -total / 2;
    l.forEach((q, i) => {
      const g = new THREE.Group(), milieu = x + q.large / 2, u = milieu / (total / 2), corps = new THREE.Mesh(volume(q.formes, 150), mats), contour = new THREE.Mesh(volume(q.formes, 130, 34), noir); corps.castShadow = corps.receiveShadow = true; for (const m of [corps, contour]) m.position.x = -q.large / 2; contour.position.z = -44; corps.position.z = 0;
      const axe = new THREE.Group(); axe.add(corps, contour); g.add(axe); g.scale.setScalar(E * k); g.userData = { x: milieu * E * k, y: haut - (n ? 0 : u * u * .5) + (i % 2 ? .1 : -.06), r: -u * (n ? .02 : .1) + (i % 2 ? .035 : -.03), t0: .12 + n * .3 + i * .07, axe }; g.position.set(g.userData.x, g.userData.y, n * .6); g.rotation.z = g.userData.r; tout.add(g); lettres.push(g); x += q.large + 6;
    }); haut -= 4.55;
  });
  function percher(ligne, i, { couleur, taille, move, tourne = 0, dx = 0, haut = 0, chapeau, retard }) {
    const g = lettres[(ligne ? NOM[0].length : 0) + i], { x, y } = g.userData, b = new THREE.Box3().setFromObject(g.userData.axe.children[0]), c = createCharacter(couleur), a = createAnimator(c); c.group.scale.setScalar(taille); c.group.rotation.y = tourne; a.play(move); if (chapeau) mettreChapeau(c, chapeau); tout.add(c.group);
    chats.push({ c, a, move, x: x + dx, y: haut ? b.min.y + haut : b.max.y - .06, z: ligne * .6 + .45, retard, saute: 0 });
  }
  tout.updateMatrixWorld(true);
  percher(0, 1, { couleur: '#ff7a00', taille: .62, move: 'assis', tourne: .25, retard: .9 }); percher(0, 3, { couleur: '#8d3dff', taille: .5, move: 'salue', tourne: -.3, dx: .1, retard: 1.15 }); percher(0, 0, { couleur: '#00c2c7', taille: .4, move: 'assis', tourne: .35, dx: 1.35, haut: 1.62, retard: 1.35, chapeau: 'fleurs' });
  const cible = new THREE.WebGLRenderTarget(8, 8, { samples: 4, type: THREE.HalfFloatType }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { image: { value: cible.texture }, voile: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D image; uniform float voile; void main(){ vec4 c = texture2D(image, u); c.rgb = c.a > 0. ? c.rgb / c.a : c.rgb; gl_FragColor = vec4(c.rgb, 1.);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * c.a, c.a) * voile; }' }));
  quad.frustumCulled = false; const plan = new THREE.Scene(), oeil = new THREE.Camera(), taille = new THREE.Vector2(), fond = new THREE.Color(); plan.add(quad);
  let t = 0, petit = 0, vers = 0;
  return {
    scene, camera, chats, get coin() { return petit; },
    entrer() { t = 0; petit = vers = 0; }, montrer() { t = 9; }, ranger(on, vite) { vers = +on; if (vite) petit = vers; }, // rangé : en petit, dans le coin en haut à gauche
    sauter() { for (const q of chats) if (!q.saute) { q.saute = 1; q.a.play('saut', q.move); } },
    dessiner(dt, W, H, { x = 0, y = 0 } = {}) {
      t += dt; petit += (vers - petit) * (1 - Math.exp(-dt * 9)); if (Math.abs(vers - petit) < .001) petit = vers;
      for (const g of lettres) { const u = Math.max(0, (t - g.userData.t0) / .75), k = rebond(u); g.visible = u > 0; g.position.y = g.userData.y + (1 - k) * 9; g.userData.axe.rotation.x = (1 - Math.min(1, u)) * -.7 + Math.sin(t * 1.3 + g.userData.x) * .025; }
      for (const q of chats) { const u = t - q.retard; q.c.group.visible = u > 0; const v = Math.min(1, u / .45); q.c.group.position.set(q.x, q.y + (1 - v * v) * 8, q.z); if (q.saute && q.a.move === q.move) q.saute = 0; q.a.update(dt); }
      // la caméra recule et se décale pour le ranger dans le coin : les lettres, elles, ne bougent pas
      const ratio = W / H, h0 = Math.max(21.5, 31 / ratio), h1 = 58, h = 1 / (1 / h0 + (1 / h1 - 1 / h0) * petit), loin = h / (2 * Math.tan(camera.fov * Math.PI / 360)), lat = h * .034; // h : la hauteur visible, en unités du logo
      const cx = petit * (h * ratio / 2 - 10.4 - lat), cy = .3 * (1 - petit) + petit * (8.6 + lat - h / 2); camera.aspect = ratio; camera.position.set(cx + x * 1.8 * (1 - petit), cy + 1.4 * (1 - petit) - y * (1 - petit), loin); camera.lookAt(cx, cy, 0); camera.updateProjectionMatrix();
      renderer.getDrawingBufferSize(taille); if (cible.width !== taille.x || cible.height !== taille.y) cible.setSize(taille.x, taille.y);
      renderer.getClearColor(fond); const alpha = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(cible); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setClearColor(fond, alpha);
      const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(plan, oeil); renderer.autoClear = auto;
    },
  };
}
