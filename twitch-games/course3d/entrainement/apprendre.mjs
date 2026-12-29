// Apprentissage par renforcement (recherche de politique, méthode de l'entropie croisée) :
// on essaie des centaines de « cerveaux » un peu différents sur des pistes nouvelles, on garde les plus rapides, on recommence autour d'eux.
// node entrainement/apprendre.mjs [générations] : réécrit src/savoir.js seulement si le résultat est meilleur sur des pistes jamais vues.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { writeFile } from 'node:fs/promises';
import { cpus } from 'node:os';
import { courir, CIRCUITS, savoir, attention } from './banc.mjs';

const BORNES = { marge: [.2, 2], virer: [.02, 1], ligne: [.006, .05], foule: [0, 2], bord: [0, 2], elan: [0, 8], regard: [1, 4], barre: [.08, .4], rouleau: [.06, .4], appel: [.2, 2], presse: [3.4, 6.5], marteau: [3.5, 7], recul: [4.5, 9] }, CLES = Object.keys(BORNES);
if (!isMainThread) {
  for (const k in attention) attention[k] = 1; // on apprend les gestes avec une attention parfaite ; le jeu la règle ensuite
  parentPort.on('message', ({ n, x, pistes }) => { CLES.forEach((k, i) => { savoir[k] = x[i]; }); const toutes = pistes.map(p => courir({ ...p, coureurs: 12 }).vitesse); parentPort.postMessage({ n, note: toutes.reduce((a, b) => a + b) / toutes.length, toutes }); });
} else {
  const GEN = +process.argv[2] || 14, POP = 28, ELITE = 7, W = Array.from({ length: Math.min(4, cpus().length) }, () => new Worker(new URL(import.meta.url)));
  let courses = 0; const noter = (liste, pistes) => new Promise(fin => { const notes = []; notes.toutes = []; let next = 0, left = liste.length; courses += liste.length * pistes.length; for (const w of W) { const donne = () => { if (next < liste.length) w.postMessage({ n: next, x: liste[next++], pistes }); }; w.removeAllListeners('message'); w.on('message', m => { notes[m.n] = m.note; notes.toutes[m.n] = m.toutes; if (!--left) fin(notes); else donne(); }); donne(); } });
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random()), borne = (v, i) => Math.max(BORNES[CLES[i]][0], Math.min(BORNES[CLES[i]][1], v)), pistes = (g, n) => Array.from({ length: n }, (_, i) => ({ id: CIRCUITS[(g * n + i) % CIRCUITS.length].id, graine: 1000 + g * 50 + i, des: g * 9 + i }));
  const depart = CLES.map(k => savoir[k]); let m = [...depart], s = CLES.map(k => (BORNES[k][1] - BORNES[k][0]) / 5); const journal = [];
  for (let g = 0; g < GEN; g++) {
    const liste = [m, ...Array.from({ length: POP - 1 }, () => m.map((v, i) => borne(v + gauss() * s[i], i)))], notes = await noter(liste, pistes(g, 3)), best = notes.map((n, i) => [n, i]).sort((a, b) => b[0] - a[0]).slice(0, ELITE).map(([, i]) => liste[i]);
    const nm = m.map((_, i) => best.reduce((a, x) => a + x[i], 0) / ELITE); s = s.map((v, i) => v * .3 + .7 * Math.sqrt(best.reduce((a, x) => a + (x[i] - nm[i]) ** 2, 0) / ELITE) + .004 * (BORNES[CLES[i]][1] - BORNES[CLES[i]][0])); m = m.map((v, i) => v * .25 + nm[i] * .75); journal.push(+Math.max(...notes).toFixed(3)); console.log('génération', g + 1, 'meilleure vitesse', Math.max(...notes).toFixed(2), 'moyenne', (notes.reduce((a, b) => a + b) / POP).toFixed(2));
  }
  // jugement final : mêmes pistes neuves et même hasard pour les deux, et le gain doit dépasser la marge d'erreur
  const N = 96, lots = Array.from({ length: 8 }, (_, k) => pistes(400 + k * 7, N / 8)), ecarts = []; for (const lot of lots) { const { toutes: [a, b] } = await noter([depart, m], lot); a.forEach((v, i) => ecarts.push((b[i] / v - 1) * 100)); }
  const gain = ecarts.reduce((a, b) => a + b) / N, marge = 1.96 * Math.sqrt(ecarts.reduce((a, x) => a + (x - gain) ** 2, 0) / N / (N - 1));
  console.log(`sur ${N} pistes jamais vues : ${gain.toFixed(1)} % (± ${marge.toFixed(1)}) en ${courses} courses`, gain > marge ? 'gardé' : 'pas gardé'); console.log(Object.fromEntries(CLES.map((k, i) => [k, +m[i].toFixed(3)])));
  if (gain > marge) await writeFile(new URL('../src/savoir.js', import.meta.url), `// Ce que les chats ont appris en s'entraînant (écrit par entrainement/apprendre.mjs, ne pas modifier à la main).\nexport default ${JSON.stringify(Object.fromEntries(CLES.map((k, i) => [k, +m[i].toFixed(3)])))};\n`);
  for (const w of W) w.terminate();
}
