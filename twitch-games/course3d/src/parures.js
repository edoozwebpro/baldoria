// Les parures de ceux qui soutiennent la chaîne : une cape qui flotte derrière le chat, et des paillettes en étoiles.
import * as THREE from 'three';
import { toon, canvas } from './style.js';

const { sin, cos, PI, min, max, exp } = Math, NU = 12, NV = 9, DEMI = 1.72; // la cape fait presque le tour du cou

/* ---------- La cape ---------- */
const patte = (g, x, y, r) => { for (const [a, b, c, d] of [[0, .3, .62, .5], [-.72, -.28, .27, .35], [-.26, -.72, .27, .36], [.26, -.72, .27, .36], [.72, -.28, .27, .35]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, c * r, d * r, 0, 0, 7); g.fill(); } };
const tissu = (couleur, doublure) => {
  const map = canvas(512, 384, g => {
    g.fillStyle = couleur; g.fillRect(0, 0, 512, 384); const f = g.createLinearGradient(0, 0, 512, 0); for (let i = 0; i <= 16; i++) f.addColorStop(i / 16, i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.09)'); g.fillStyle = f; g.fillRect(0, 0, 512, 384); // les plis
    g.fillStyle = '#ffc928'; g.fillRect(0, 350, 512, 34); g.fillRect(0, 0, 15, 384); g.fillRect(497, 0, 15, 384); g.fillStyle = '#fff0a8'; g.fillRect(0, 350, 512, 7); patte(g, 256, 225, 74);
  });
  map.userData = { garder: true }; return toon({ map, side: THREE.DoubleSide }, { uniforms: { doublure: { value: new THREE.Color(doublure) } }, head: 'uniform vec3 doublure;', color: 'if (!gl_FrontFacing) diffuseColor.rgb = doublure;' });
};
let etoffes, or, bijou; const chaude = hex => { const c = new THREE.Color(hex), h = c.getHSL({}); return h.s > .35 && (h.h < .1 || h.h > .85); }; // sur un chat rouge, rose ou orange, la cape est bleue
export function mettreCape(char, couleur) {
  etoffes ||= [tissu('#e0182f', '#8d0f2c'), tissu('#1f45d6', '#14256f')]; or ||= toon({ color: '#ffc928' }); bijou ||= etoile(.36, .15, .14);
  const geo = new THREE.PlaneGeometry(1, 1, NU, NV), pos = geo.attributes.position, cape = new THREE.Mesh(geo, etoffes[+chaude(couleur)]), broche = new THREE.Mesh(bijou, or); let vol = .1, phase = Math.random() * 9;
  cape.castShadow = true; cape.frustumCulled = false; broche.position.set(0, .7, 1.2); broche.rotation.x = -.3; broche.scale.setScalar(.85); char.bones.chest.add(cape, broche);
  const poser = () => { // u fait le tour du cou depuis le dos, v descend jusqu'à l'ourlet
    for (let j = 0, i = 0; j <= NV; j++) for (let k = 0; k <= NU; k++, i++) {
      const u = k / NU * 2 - 1, q = j / NV, dos = cos(u * DEMI * (1 - q * .38)), a = u * DEMI * (1 - q * .38), souleve = vol * (.55 + .45 * max(0, dos)), angle = souleve * (.45 + .75 * q);
      const onde = sin(phase - q * 5 + u * 1.7) * q * (.05 + .17 * vol) + sin(phase * 1.7 - q * 8 - u * 2.6) * q * .06 * vol, long = 2.7 * q, sort = sin(angle) * long + onde * cos(angle), tombe = cos(angle) * long - onde * sin(angle);
      const plis = sin(u * 13) * .055 * q, r = 1.3 + min(1, q * 2.2) * .34 + q * .16 + plis; pos.setXYZ(i, -sin(a) * r * 1.04, .78 - tombe * (1 - .14 * vol), -cos(a) * r * .93 - sort * (.55 + .45 * max(0, dos)));
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  };
  poser(); return {
    bouger(dt, vitesse, chute) { const veut = chute > 0 ? 1.9 : .08 + min(1, vitesse / 15) * .84; vol += (veut - vol) * (1 - exp(-dt * 5)); phase += dt * (2.2 + vitesse * .75 + chute * 9); poser(); },
    detail(pres) { cape.castShadow = broche.visible = pres; }, // de loin, ni ombre ni broche : trop petit pour se voir
    ranger() { cape.removeFromParent(); broche.removeFromParent(); geo.dispose(); },
  };
}

/* ---------- Les paillettes ---------- */
function etoile(grand, petit, epais) { // quatre branches, un peu bombée
  const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? petit : grand; i ? s.lineTo(sin(a) * r, cos(a) * r) : s.moveTo(sin(a) * r, cos(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: epais, bevelEnabled: false }); g.translate(0, 0, -epais / 2); return g;
}
const coeur = () => { const s = new THREE.Shape(); s.moveTo(0, -.85); s.bezierCurveTo(-1.5, .1, -.95, 1.05, 0, .4); s.bezierCurveTo(.95, 1.05, 1.5, .1, 0, -.85); return new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -.11); };
const eclair = () => { const s = new THREE.Shape(); [[.25, 1.1], [-.62, -.12], [-.08, -.12], [-.3, -1.1], [.62, .22], [.08, .22]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false }).translate(0, 0, -.08); };
export const FORMES = { etoiles: () => etoile(1, .3, .12), coeurs: coeur, eclairs: eclair };
export const TEINTES = { etoiles: ['#ffd21f', '#fff6c9', '#ff8fd0', '#7fe9ff', '#ffffff', '#ffb300'], coeurs: ['#ff3d6e', '#ff86b0', '#ff1f4b', '#ffd0e0'], eclairs: ['#ffe11f', '#fff7b0', '#6fe6ff', '#ffffff'] };
export const ORS = ['#ffd21f', '#fff0a0', '#ffb300'];
export function creerPaillettes(scene, forme = 'etoiles', N = 520) {
  const mesh = new THREE.InstancedMesh(FORMES[forme](), new THREE.MeshBasicMaterial({ fog: false }), N), l = Array.from({ length: N }, () => ({ vie: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), T = new THREE.Color(); let i = 0, vivantes = 0;
  mesh.frustumCulled = false; mesh.visible = false; for (let k = 0; k < N; k++) mesh.setColorAt(k, T.set('#fff')); mesh.instanceMatrix.array.fill(0); scene.add(mesh); // sans ça, celles qui n'ont pas encore servi se voient au milieu du monde
  return {
    semer(p, couleur, { v = 1.4, taille = .3, vie = .9, monte = .6 } = {}) { const q = l[i], r = () => (Math.random() - .5) * 2 * v; Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: r(), vy: r() * .6 + monte, vz: r(), taille, vie, max: vie, tour: Math.random() * 6, vite: (Math.random() - .5) * 5 }); mesh.setColorAt(i, T.set(couleur).multiplyScalar(1.35)); mesh.instanceColor.needsUpdate = true; i = (i + 1) % N; },
    suivre(dt, camera) {
      if (!mesh.visible && !l.some(q => q.vie > 0)) return;
      vivantes = 0; for (let k = 0; k < N; k++) { const q = l[k]; if (q.vie <= 0 && !q.vu) continue; q.vie -= dt; q.vu = q.vie > 0; if (q.vu) vivantes++; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= 1.6 * dt;
        const u = max(0, q.vie / q.max), t = q.taille * min(1, (1 - u) * 6) * min(1, u * 2.4) * (.72 + .28 * sin(q.vie * 21 + q.tour)); Q.copy(camera.quaternion).multiply(R.setFromAxisAngle(Z, forme === 'etoiles' ? q.tour + q.vie * q.vite : sin(q.tour + q.vie * q.vite) * .5)); mesh.setMatrixAt(k, M.compose(P.set(q.x, q.y, q.z), Q, S.setScalar(max(0, t)))); }
      mesh.visible = vivantes > 0; mesh.instanceMatrix.needsUpdate = true;
    },
    get vivantes() { return vivantes; },
  };
}
