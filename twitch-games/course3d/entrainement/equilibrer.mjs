// Mesure le taux de chute de chaque piège sur beaucoup de pistes nouvelles, et propose l'attention de départ qui atteint les cibles de bilan.js.
// node entrainement/equilibrer.mjs [tours] : affiche les réglages à recopier dans cerveau.js (ATTENTION).
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { courir, CIRCUITS, attention, ATTENTION } from './banc.mjs';
import { CIBLES } from '../src/bilan.js';
if (!isMainThread) parentPort.on('message', ({ att, pistes }) => { Object.assign(attention, att); parentPort.postMessage(pistes.map(p => { const r = courir({ ...p, coureurs: 24 }); return { id: p.id, fini: r.fini, premier: r.premier, moyen: r.moyen, chutes: r.chutes, mesures: r.mesures, fin: r.race.time }; })); });
else {
  const TOURS = +process.argv[2] || 4, W = Array.from({ length: 4 }, () => new Worker(new URL(import.meta.url))), att = { ...ATTENTION }; let dernier;
  for (let t = 0; t < TOURS; t++) {
    const res = (await Promise.all(W.map((w, i) => new Promise(ok => { w.once('message', ok); w.postMessage({ att, pistes: CIRCUITS.map((c, k) => ({ id: c.id, graine: 50000 + t * 100 + i * 10 + k, des: t * 40 + i * 7 + k })) }); })))).flat(), m = {}; dernier = res;
    for (const r of res) for (const [k, v] of Object.entries(r.mesures)) { const q = m[k] ||= { n: 0, f: 0 }; q.n += v.n; q.f += v.f; }
    const moy = k => (res.reduce((a, r) => a + r[k], 0) / res.length).toFixed(1); console.log('tour', t + 1, 'courses', res.length, 'bloquées', res.filter(r => !r.fini).length, '1er', moy('premier'), 'moyen', moy('moyen'), 'fin', moy('fin'), 'chutes', moy('chutes'));
    console.log('  ', Object.entries(m).map(([k, v]) => `${k} ${(v.f / Math.max(1, v.n)).toFixed(2)}${CIBLES[k] ? '/' + CIBLES[k] : ''} (att ${att[k]?.toFixed(2) ?? '-'})`).join('  '));
    for (const k in CIBLES) if (m[k]?.n) att[k] = Math.max(.35, Math.min(.98, att[k] + (m[k].f / m[k].n - CIBLES[k]) * .7));
  }
  for (const c of CIRCUITS) { const l = dernier.filter(r => r.id === c.id), q = k => (l.reduce((a, r) => a + r[k], 0) / l.length).toFixed(1); console.log(c.id, '1er', q('premier'), 'fin', q('fin'), 'chutes', q('chutes')); }
  console.log('ATTENTION =', JSON.stringify(Object.fromEntries(Object.entries(att).map(([k, v]) => [k, +v.toFixed(2)])))); W.forEach(w => w.terminate());
}
