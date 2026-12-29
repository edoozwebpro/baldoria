// Essaie des pistes nouvelles en simulation et garde les bonnes : aucune ne bloque, la durée est correcte, et les deux chemins de la fourche se valent.
// node entrainement/pistes.mjs [nombre par circuit] [circuits, séparés par des virgules] : réécrit src/pistes.js (seulement ces circuits), une liste [numéro, vitesse du chemin du bas en %, …] par circuit.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { writeFile } from 'node:fs/promises';
import { courir, CIRCUITS } from './banc.mjs';
import { C, choisir, hasard } from '../src/circuits.js';
import { Race } from '../src/simulation.js';
import PISTES from '../src/pistes.js';

function fourche(id, graine, vite) { // 40 coureurs, seulement de l'entrée à la sortie de la fourche ; renvoie temps du bas / temps du haut
  const vrai = Math.random, rien = () => {}; Math.random = hasard(graine * 31 + 7); try {
    choisir(id, graine); const g = C.forks[0]; if (vite) g.vite = vite; const race = new Race({ anim: rien, hit: rien, dust: rien, fall: rien, arrive: rien, son: rien, star: rien, warn: rien, event: rien, vote: rien, end: rien }); race.reset(); race.nextEvent = 1e9;
    for (let i = 0; i < 40; i++) race.add({ login: 'j' + i, name: 'J' + i }); race.start(); for (const r of race.runners) { r.s = g.a - 46 - Math.random() * 16; r.delay = 0; }
    const t = { 1: [0, 0], [-1]: [0, 0] }; for (let n = 0; n < 30 * 70 && race.runners.some(r => !r.out); n++) { race.update(1 / 30); for (const r of race.runners) { if (r.s > g.a - 40) r.in ??= race.time; if (r.way && r.s < g.b) r.cote = r.way; if (r.s > g.b + 6 && !r.out) { r.out = race.time - r.in; if (r.cote) { t[r.cote][0] += r.out; t[r.cote][1]++; } } } }
    return { vite: g.vite, rapport: t[-g.haut][0] / t[-g.haut][1] / (t[g.haut][0] / t[g.haut][1]), reste: race.runners.filter(r => !r.out).length };
  } finally { Math.random = vrai; }
}
function essayer(id, graine) {
  let v, f; for (let k = 0; k < 4; k++) { f = fourche(id, graine, v); if (f.reste > 2 || !Number.isFinite(f.rapport)) return null; if (Math.abs(f.rapport - 1) < .05) break; v = Math.max(.9, Math.min(1.45, f.vite * (1 + (f.rapport - 1) * 1.1))); if (k === 3) return null; }
  v = Math.round(f.vite * 100); for (const des of [graine, graine + 70001]) { // deux courses avec un hasard différent
    const r = courir({ id, graine, des, coureurs: 20 }); if (!(r.fini && r.premier > 85 && r.premier < 140 && r.race.time < 180 && r.chutes < 9.5 && r.race.runners.every(q => Number.isFinite(q.s + q.x + q.y)))) return null; }
  return [graine, v];
}
if (!isMainThread) parentPort.on('message', ({ id, graine }) => parentPort.postMessage({ id, graine, ok: essayer(id, graine) }));
else {
  const BUT = +process.argv[2] || 150, ids = process.argv[3]?.split(',') || CIRCUITS.map(c => c.id), listes = Object.fromEntries(ids.map(id => [id, []])), next = Object.fromEntries(ids.map(id => [id, 1])); let essais = 0;
  await Promise.all(Array.from({ length: 4 }, () => new Promise(fin => { const w = new Worker(new URL(import.meta.url)), donne = () => { const id = Object.keys(listes).filter(k => listes[k].length < BUT).sort((a, b) => listes[a].length - listes[b].length)[0]; if (!id) { w.terminate(); return fin(); } essais++; w.postMessage({ id, graine: next[id]++ }); }; w.on('message', m => { if (m.ok && listes[m.id].length < BUT) listes[m.id].push(m.ok); donne(); }); donne(); })));
  await writeFile(new URL('../src/pistes.js', import.meta.url), `// Pistes nouvelles déjà essayées en simulation (écrit par entrainement/pistes.mjs) : [numéro, vitesse du chemin du bas en %, …].\nexport default {\n${CIRCUITS.map(({ id }) => `  ${id}: [${(listes[id]?.sort((a, b) => a[0] - b[0]) || PISTES[id] || []).flat()}],`).join('\n')}\n};\n`);
  console.log(Object.entries(listes).map(([k, l]) => k + ' ' + l.length).join(', '), '| essayées', essais);
}
