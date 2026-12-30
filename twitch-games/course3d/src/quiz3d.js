// Le décor du quiz : les pupitres A, B, C, D dans la salle d'attente, et le podium à la fin.
import * as THREE from 'three';
import { createInk, realiste } from './style.js';
import { creerTheatre } from './theatre.js';
import { son, allumer, regler } from './sons.js';

try { regler(JSON.parse(localStorage.getItem('kermesse.volume') ?? '60') / 100); } catch { /* réglage illisible : volume normal */ }
window.sons = { son, allumer };

window.creerDecor = (boite, noms) => {
  realiste(true, ['#fff', 0]); const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); boite.append(renderer.domElement);
  const ink = createInk(renderer), theatre = creerTheatre(), timer = new THREE.Timer(), souris = { x: 0, y: 0 }; let etiquettes = [], haut = 6.1, W = 0, H = 0; addEventListener('pointermove', e => { souris.x = e.clientX / innerWidth * 2 - 1; souris.y = e.clientY / innerHeight * 2 - 1; });
  function image(dt) {
    if (!theatre.nom) return; if (W !== boite.clientWidth || H !== boite.clientHeight) { W = boite.clientWidth; H = boite.clientHeight; renderer.setSize(W, H); } theatre.avancer(dt, W, H, souris); ink.render(theatre.scene, theatre.camera, false, 0, 1);
    etiquettes.forEach((e, i) => { const q = e && theatre.ecran(i, haut); if (e) { e.hidden = !q; if (q) e.style.transform = `translate(${(q.x * W).toFixed(1)}px,${(q.y * H).toFixed(1)}px) translate(-50%,-100%)`; } });
  }
  renderer.setAnimationLoop(() => { timer.update(); if (!window.frozen) image(Math.min(timer.getDelta(), .1)); });
  function nommer(l) { noms.replaceChildren(...l.filter(Boolean)); etiquettes = l; }
  return {
    image, montrer(nom) { if (nom === theatre.nom) return; theatre.montrer(nom); nommer([]); boite.hidden = !nom; },
    salle(gens, l) { this.montrer('quiz'); haut = 7.9; theatre.decor('quiz').asseoir(gens); nommer(l); }, podium(gens, l) { this.montrer('podium'); haut = 6.1; theatre.decor('podium').montrer(gens); nommer(l); },
  };
};
