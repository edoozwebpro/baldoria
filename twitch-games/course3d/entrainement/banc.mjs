// Banc d'essai : fait courir des chats sans affichage, sur une piste donnée, avec un hasard répétable.
import { C, CIRCUITS, choisir, hasard } from '../src/circuits.js';
import { Race } from '../src/simulation.js';
import { savoir, attention, ATTENTION } from '../src/cerveau.js';

export { CIRCUITS, savoir, attention, ATTENTION };
const RIEN = Object.fromEntries(['anim', 'hit', 'dust', 'fall', 'arrive', 'son', 'star', 'warn', 'event', 'vote'].map(k => [k, () => {}])), vraiHasard = Math.random;
export function courir({ id, graine = 0, coureurs = 14, pas = 1 / 30, des = 1, surveille }) {
  Math.random = hasard(des * 104729 + graine); let fini = false; const race = new Race({ ...RIEN, end() { fini = true; } });
  try {
    choisir(id, graine); race.reset(); for (let i = 0; i < coureurs; i++) race.add({ login: 'j' + i, name: 'J' + i }); for (let i = 0; i < 90; i++) race.update(1 / 30); race.start();
    let n = 0; while (!fini && n++ < 400 / pas) { race.update(pas); surveille?.(race); }
  } finally { Math.random = vraiHasard; }
  const o = race.order, temps = o.map(r => r.finish || race.time * 1.05 * C.LENGTH / Math.max(1, Math.min(C.LENGTH, r.s || 1))), moyenne = l => l.reduce((a, b) => a + b, 0) / l.length;
  return { fini, race, longueur: C.LENGTH, premier: temps[0], moyen: moyenne(temps), vitesse: C.LENGTH / moyenne(temps), chutes: moyenne(o.map(r => r.falls)), mesures: race.mesures };
}
