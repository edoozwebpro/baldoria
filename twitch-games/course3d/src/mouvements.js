// Les mouvements, calculés articulation par articulation (rotations en radians).
// Convention : x > 0 penche vers l'avant ; pour une jambe ou un bras, x < 0 l'envoie vers l'avant.
import * as THREE from 'three';
import { BONES } from './personnage.js';

const { sin, cos, PI, abs, max, min } = Math;
const ease = t => t * t * (3 - 2 * t);
const zero = () => ({ y: 0, sq: 1, ground: 1 });
// Bras et jambes en miroir : z > 0 lève le bras, quel que soit le côté.
const both = (p, name, [x = 0, y = 0, z = 0], [x2 = x, y2 = y, z2 = z] = []) => { p[name + 'L'] = [x, y, z]; p[name + 'R'] = [x2, -y2, -z2]; };

export const RUN_SPEED = 9.5; // vitesse au sol, pour que les pieds ne glissent pas

const LOOPS = {
  attente(t) {
    const p = zero(), b = sin(t * 2.2);
    p.sq = 1 + b * .012; p.hips = [0, 0, sin(t * 1.1) * .03]; p.chest = [b * .015, 0, -sin(t * 1.1) * .02];
    p.head = [b * -.02, sin(t * .6) * .25, sin(t * .9) * .05];
    both(p, 'arm', [sin(t * 1.1) * .08, 0, -.28 + b * .05]);
    p.tail1 = [0, sin(t * 2.6) * .35, 0]; p.tail2 = [0, sin(t * 2.6 - .8) * .4, 0];
    return p;
  },
  course(t) {
    const w = t * 12, s = sin(w), p = zero(), A = .95;
    p.hips = [.24, s * .13, s * .06]; p.chest = [.06, -s * .24, -s * .05]; p.head = [-.24, s * .12, -s * .04];
    p.sq = 1 + cos(w * 2) * .035; p.y = .3 * s * s; // petit envol quand les jambes sont écartées
    p.legL = [-s * A, 0, 0]; p.legR = [s * A, 0, 0];
    p.footL = [max(0, cos(w + PI)) * .55 + s * .3, 0, 0]; p.footR = [max(0, cos(w)) * .55 - s * .3, 0, 0];
    both(p, 'arm', [s * 1.05, 0, -.3], [-s * 1.05]); both(p, 'hand', [-.45 + s * .2], [-.45 - s * .2]);
    p.tail1 = [.3, -s * .3, 0]; p.tail2 = [.1, -sin(w - .9) * .45, 0];
    return p;
  },
  trebuche(t) {
    const p = LOOPS.course(t * 1.15), k = sin(min(1, t / .9) * PI);
    p.hips = [.17 + k * .5, sin(t * 9) * .2 * k, sin(t * 13) * .2 * k]; p.head = [-.2 - k * .3, 0, sin(t * 11) * .15];
    both(p, 'arm', [-t * 15, 0, .25 * k], [-t * 15 + PI]); // moulinets pour garder l'équilibre
    return p;
  },
  vol(t) { // en l'air pendant un saut : la hauteur est donnée par le jeu
    const p = zero(), s = sin(t * 9) * .12; p.hips = [.12]; p.sq = 1.04;
    both(p, 'arm', [0, 0, 1.4 + s], [0, 0, 1.4 - s]); both(p, 'leg', [-.75, 0, .15], [.45]); p.tail1 = [.5]; return p;
  },
  tombe(t) { // chute dans le vide
    const p = zero(); p.ground = 0; p.hips = [.5, 0, sin(t * 7) * .3];
    both(p, 'arm', [-t * 16, 0, .4], [-t * 16 + PI]); both(p, 'leg', [sin(t * 15) * .8], [-sin(t * 15) * .8]); return p;
  },
  assis(t) { // assis au bord de quelque chose, les pattes dans le vide
    const p = zero(), b = sin(t * 2), w = t * 2.6; p.ground = 0; p.hips = [-.1, 0, sin(t * .9) * .05]; p.chest = [.1 + b * .02, 0, 0]; p.head = [.02 + b * .02, sin(t * .7) * .4, sin(t * 1.3) * .08];
    p.legL = [-1.42 + sin(w) * .2, 0, .1]; p.legR = [-1.42 - sin(w) * .2, 0, -.1]; both(p, 'arm', [.3, 0, -.22]); p.tail1 = [.5, sin(t * 2.2) * .5, 0]; p.tail2 = [0, sin(t * 2.2 - .8) * .6, 0]; return p;
  },
  salue(t) { // un grand bonjour de la patte
    const p = LOOPS.attente(t); p.armR = [0, 0, -2.35 + sin(t * 11) * .32]; p.handR = [0, 0, -.2 + sin(t * 11 - .7) * .25]; p.head = [-.06, 0, .12 + sin(t * 5.5) * .05]; p.hips = [0, 0, .06]; return p;
  },
  danse(t) {
    const w = t * 8.2, s = sin(w), b = abs(sin(w)), half = sin(w / 2), p = zero();
    p.y = b * .45; p.sq = .93 + b * .12;
    p.hips = [0, half * .35, s * .1]; p.chest = [0, half * .15, s * .1]; p.head = [-.08, 0, -s * .2];
    both(p, 'arm', [0, 0, 1.3 + s * .3], [0, 0, 1.3 - s * .3]); both(p, 'hand', [0, 0, .25]);
    p.legL = [0, 0, max(0, s) * .4]; p.legR = [0, 0, min(0, s) * .4];
    p.tail1 = [-.2, s * .5, 0]; p.tail2 = [0, sin(w - .8) * .6, 0];
    return p;
  },
};

// Mouvements uniques : une suite de poses clés [instant, pose].
const K = (o, fn) => { const p = Object.assign(zero(), o); fn?.(p); return p; };
const crouch = K({ sq: .8, hips: [.2] }, p => { both(p, 'arm', [.9, 0, -.2]); both(p, 'leg', [-.2, 0, .1]); });
const rest = LOOPS.attente(0);
const CLIPS = {
  saut: {
    length: 1.15, keys: [
      [0, rest], [.14, crouch],
      [.26, K({ sq: 1.14, y: .8, hips: [.05] }, p => { both(p, 'arm', [-.3, 0, 1.3]); both(p, 'leg', [.35], [.1]); both(p, 'foot', [.6]); })],
      [.55, K({ sq: 1.02, y: 2.1, hips: [.12], head: [-.1] }, p => { both(p, 'arm', [0, 0, 1.55]); both(p, 'leg', [-.75, 0, .15], [.45]); })],
      [.86, K({ sq: 1.06, y: .5, hips: [-.05] }, p => { both(p, 'arm', [0, 0, 1.2]); both(p, 'leg', [-.25, 0, .1]); })],
      [.95, K({ sq: .76, hips: [.15] }, p => { both(p, 'arm', [.2, 0, .3]); both(p, 'leg', [-.1, 0, .16]); })],
      [1.15, rest]],
  },
  chute: { // projeté en arrière, tombe sur le dos, voit des étoiles, puis se relève
    length: 3.1, keys: [
      [0, rest],
      [.12, K({ sq: .9, y: .3, hips: [-.5], head: [.5] }, p => { both(p, 'arm', [-1.1, 0, .3]); both(p, 'leg', [-.6]); })],
      [.34, K({ ground: 0, y: .75, hips: [-1.35], head: [.35] }, p => { both(p, 'arm', [-1.5, 0, .8]); both(p, 'leg', [-1, 0, .1], [-.6]); p.tail1 = [-1.2]; p.tail2 = [-.9]; })],
      [.5, K({ ground: 0, y: -.02, sq: .95, hips: [-1.62], head: [-.05] }, p => { both(p, 'arm', [0, 0, .9]); both(p, 'leg', [-.8, 0, .25], [-1.1]); p.tail1 = [-1.5]; p.tail2 = [-1.35]; })],
      [.66, K({ ground: 0, y: .22, hips: [-1.52], head: [.12] }, p => { both(p, 'arm', [0, 0, 1.1]); both(p, 'leg', [-.5, 0, .3], [-.7]); p.tail1 = [-1.5]; p.tail2 = [-1.35]; })],
      [.8, K({ ground: 0, y: .03, hips: [-1.57], head: [.05] }, p => { both(p, 'arm', [0, 0, .75]); both(p, 'leg', [-.15, 0, .3]); p.tail1 = [-1.5]; p.tail2 = [-1.35]; })],
      [1.7, K({ ground: 0, y: .03, hips: [-1.5], head: [.18, .1, .12] }, p => { both(p, 'arm', [0, 0, .6]); both(p, 'leg', [-.2, 0, .3]); p.tail1 = [-1.5]; p.tail2 = [-1.35]; })],
      [2.1, K({ ground: 0, y: -.35, hips: [-.35], head: [.2, 0, -.15] }, p => { both(p, 'arm', [.5, 0, -.1]); both(p, 'leg', [-1.35, 0, .25]); p.tail1 = [.7]; })],
      [2.5, K({ sq: .84, hips: [.45], head: [-.1, 0, .1] }, p => { both(p, 'arm', [-.7, 0, -.1]); both(p, 'leg', [-.35, 0, .12]); })],
      [2.75, K({ sq: 1.05, head: [0, .4] }, p => both(p, 'arm', [0, 0, .1]))], [2.9, K({ head: [0, -.4] }, p => both(p, 'arm', [0, 0, -.1]))], [3.1, rest]],
  },
};
export const MOVES = [...Object.keys(LOOPS), ...Object.keys(CLIPS)];
export const LENGTHS = { trebuche: .9, ...Object.fromEntries(Object.entries(CLIPS).map(([k, c]) => [k, c.length])) };

const NONE = [0, 0, 0];
function mix(a, b, t) {
  const p = { y: a.y + (b.y - a.y) * t, sq: a.sq + (b.sq - a.sq) * t, ground: a.ground + (b.ground - a.ground) * t };
  for (const n of BONES) { const u = a[n] || NONE, v = b[n] || NONE; p[n] = [0, 1, 2].map(i => (u[i] || 0) + ((v[i] || 0) - (u[i] || 0)) * t); }
  return p;
}
function sample(move, t) {
  if (LOOPS[move]) return LOOPS[move](t);
  const { keys } = CLIPS[move]; let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const [t0, a] = keys[i - 1], [t1, b] = keys[i];
  return mix(a, b, ease(min(1, max(0, (t - t0) / (t1 - t0)))));
}

function faceFor(move, t, blink) {
  if (move === 'chute') return t < .5 ? 'surpris' : t < 2.75 ? 'etourdi' : 'neutre';
  if (move === 'trebuche' || move === 'tombe') return 'surpris';
  if (move === 'danse' || move === 'saut' && t > .2 && t < .95) return 'content';
  return blink ? 'ferme' : move === 'course' || move === 'vol' ? 'concentre' : 'neutre';
}

let starGeometry, starMaterial;
function makeStars() {
  if (!starGeometry) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? .13 : .28, a = i * PI / 5 + PI / 2; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); }
    starGeometry = new THREE.ExtrudeGeometry(s, { depth: .06, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }).center();
    starMaterial = new THREE.MeshStandardMaterial({ color: '#ffd21c', roughness: .35, emissive: '#7a5200', emissiveIntensity: .5 });
  }
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(starGeometry, starMaterial));
  return g;
}

const SOLES = [[.1, -.62, -.6], [.1, -.62, .95]].map(p => new THREE.Vector3(...p)), v = new THREE.Vector3();

// Quelques points du dos, de la tête et de la queue, pour ne jamais traverser le sol en tombant.
const TOUCH = Object.entries({
  hips: [[0, .4, -1.12], [0, -.1, -.95], [.6, .5, -.95], [-.6, .5, -.95], [0, .4, 1.1]], tail1: [[0, 0, -.27], [0, -.25, -.2]], tail2: [[0, .4, -.45], [0, .55, -.1], [0, 0, -.27], [0, .3, .1]],
  head: [[0, .78, -1.3], [0, 1.5, -1], [0, .2, -1.2], [.7, .8, -1.1], [-.7, .8, -1.1], [0, .8, 1.35]],
}).map(([n, p]) => [n, p.map(q => new THREE.Vector3(...q))]);

export function createAnimator(character) {
  const { bones, group } = character;
  let move = 'attente', t = Math.random() * 5, from = null, fade = 1, pose = sample(move, t), next = 'attente';
  let lastY = 0, lastVy = 0, ear = 0, earV = 0, nextBlink = 1 + Math.random() * 3, clock = 0, stars = null;
  return {
    get move() { return move; },
    play(name, then) { from = pose; fade = 0; move = name; t = 0; next = then ?? (LENGTHS[name] ? next : name); if (!LENGTHS[name]) next = name; },
    update(dt, speed = 1) {
      dt = min(dt, .05); t += move === 'course' ? dt * speed : dt; clock += dt;
      if (LENGTHS[move] && t >= LENGTHS[move]) { from = pose; fade = 0; move = next; t = 0; }
      pose = sample(move, t);
      if (fade < 1) { fade = min(1, fade + dt / .12); pose = mix(from, pose, ease(fade)); }

      for (const n of BONES) { const r = pose[n] || NONE; bones[n].rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); }
      const h = bones.hips, wide = 1 / Math.sqrt(pose.sq);
      h.scale.set(wide, pose.sq, wide); h.position.y = h.userData.rest.y;
      // Pose le pied le plus bas sur le sol, puis ajoute la hauteur du saut.
      h.updateMatrix(); h.matrixWorld.copy(h.matrix);
      let low = 9;
      for (const s of ['L', 'R']) {
        const leg = bones['leg' + s], foot = bones['foot' + s];
        leg.updateMatrix(); foot.updateMatrix();
        for (const p of SOLES) low = min(low, v.copy(p).applyMatrix4(foot.matrix).applyMatrix4(leg.matrix).applyMatrix4(h.matrix).y);
      }
      h.position.y += pose.y - low * pose.ground;
      if (pose.ground < 1) {
        let floor = 0;
        for (const [n, points] of TOUCH) for (const p of points) {
          v.copy(p); for (let b = bones[n]; b.isBone; b = b.parent) { b.updateMatrix(); v.applyMatrix4(b.matrix); }
          floor = min(floor, v.y);
        }
        h.position.y -= floor;
      }

      // Oreilles souples : elles suivent la tête avec un temps de retard.
      const vy = (h.position.y - lastY) / max(dt, .001), acc = max(-60, min(60, vy - lastVy));
      lastY = h.position.y; lastVy = vy;
      earV += (-ear * 260 - earV * 14) * dt - acc * .11; ear = max(-.35, min(.35, ear + earV * dt));
      bones.earL.rotation.z += ear; bones.earR.rotation.z -= ear;

      if (clock > nextBlink + .13) nextBlink = clock + 1.5 + Math.random() * 3.5;
      character.setFace(faceFor(move, t, clock > nextBlink));

      const dizzy = move === 'chute' && t > .55 && t < 2.7;
      if (dizzy && !stars) group.add(stars = makeStars());
      if (stars && (stars.visible = dizzy)) {
        bones.head.updateWorldMatrix(true, false);
        group.worldToLocal(stars.position.set(0, 2.75, 0).applyMatrix4(bones.head.matrixWorld));
        stars.children.forEach((s, i) => { const a = clock * 4 + i * PI * 2 / 3; s.position.set(cos(a) * 1.25, sin(a * 2) * .12, sin(a) * 1.25); s.rotation.y = clock * 3 + i; });
      }
    },
  };
}
