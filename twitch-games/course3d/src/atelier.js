// Page d'essai du personnage : regarder, tourner autour, lancer chaque mouvement.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCharacter, FACES } from './personnage.js';
import { createAnimator, MOVES, LENGTHS, RUN_SPEED } from './mouvements.js';

const COLORS = ['#8f3fc2', '#e0407b', '#ef6a2b', '#f2b51d', '#3aa655', '#1e9fa8', '#2f6fdb', '#3a3550'];
const $ = id => document.getElementById(id), stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.NeutralToneMapping;
stage.append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#dcdde2');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .6;
const sun = new THREE.DirectionalLight('#fff4e6', 2); sun.position.set(6, 14, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = .04;
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 60 });
scene.add(sun);

const fill = new THREE.DirectionalLight('#e8e4ff', .9); fill.position.set(-8, 7, -10); scene.add(fill);
const tile = document.createElement('canvas'); tile.width = tile.height = 128;
const g = tile.getContext('2d'); g.fillStyle = '#b9bbc6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#a9abba'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
const floorMap = new THREE.CanvasTexture(tile); floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping; floorMap.repeat.set(50, 50); floorMap.anisotropy = 8; floorMap.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: floorMap, roughness: .9 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); scene.fog = new THREE.Fog('#dcdde2', 35, 90);

const camera = new THREE.PerspectiveCamera(32, 1, .1, 200), controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = 1.6; controls.minDistance = 5; controls.maxDistance = 60;
function view(crowd) { camera.position.set(crowd ? 12 : 5, crowd ? 15 : 5, crowd ? 34 : 15); controls.target.set(0, crowd ? 0 : 2.6, 0); }

let runners = [], base = 'attente', color = COLORS[0], ground = 0;
function populate(n) {
  runners.forEach(r => scene.remove(r.c.group)); runners = [];
  const cols = Math.ceil(Math.sqrt(n * 1.6));
  for (let i = 0; i < n; i++) {
    const c = createCharacter(n === 1 ? color : COLORS[i % COLORS.length]), a = createAnimator(c);
    if (n > 1) c.group.position.set((i % cols - (cols - 1) / 2) * 4, 0, ((i / cols | 0) - n / cols / 2) * 4.5);
    scene.add(c.group); a.play(base); a.update(n > 1 ? Math.random() * .05 : 0); runners.push({ c, a, d: n > 1 ? Math.random() * .5 : 0, s: n > 1 ? .9 + Math.random() * .2 : 1 });
  }
  view(n > 1);
}
const LABELS = { attente: 'Attendre', course: 'Courir', trebuche: 'Trébucher', danse: 'Danser', saut: 'Sauter', chute: 'Tomber' };
for (const m of ['attente', 'course', 'saut', 'trebuche', 'chute', 'danse']) {
  const b = document.createElement('button'); b.textContent = LABELS[m]; b.dataset.move = m;
  b.onclick = () => { if (!LENGTHS[m]) base = m; runners.forEach(r => setTimeout(() => r.a.play(m, base), r.d * 1000)); mark(); };
  $('moves').append(b);
}
const mark = () => document.querySelectorAll('[data-move]').forEach(b => b.setAttribute('aria-pressed', b.dataset.move === base));
for (const c of COLORS) {
  const b = document.createElement('button'); b.className = 'swatch'; b.style.background = c; b.setAttribute('aria-label', 'Couleur ' + c);
  b.onclick = () => { color = c; if (runners.length === 1) runners[0].c.setColor(c); }; $('colors').append(b);
}
$('crowd').onclick = () => { const many = runners.length === 1; populate(many ? 50 : 1); $('crowd').textContent = many ? 'Revenir à un seul' : 'Voir 50 personnages'; };

const timer = new THREE.Timer(); let frames = 0, since = 0;
function step(dt) {
  runners.forEach(r => r.a.update(dt, r.s));
  const lead = runners[0]?.a.move, target = lead === 'course' || lead === 'trebuche' || lead === 'saut' && base === 'course' ? RUN_SPEED : 0;
  ground += (target - ground) * Math.min(1, dt * 9); floorMap.offset.y += ground * dt / 4;
}
function frame() {
  timer.update(); const dt = timer.getDelta(), w = stage.clientWidth, h = stage.clientHeight;
  if (renderer.domElement.clientWidth !== w || renderer.domElement.clientHeight !== h) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  if (!window.frozen) step(dt);
  controls.update(); renderer.render(scene, camera);
  frames++; since += dt; if (since > 1) { $('fps').textContent = Math.round(frames / since) + ' images par seconde'; frames = since = 0; }
}
populate(1); mark(); renderer.setAnimationLoop(frame);
window.atelier = { runners: () => runners, step, camera, controls, scene, FACES, MOVES };
