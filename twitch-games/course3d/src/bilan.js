// Télémétrie et équilibrage : ce que chaque course a donné, piège par piège, et le petit réglage qui en découle.
// Tout reste dans le navigateur : rien n'est envoyé nulle part.
import { attention, ATTENTION } from './cerveau.js';

// Part des passages qui doivent finir par une chute. Un piège trop facile ennuie, un piège trop dur agace.
export const CIBLES = { trous: .13, passerelles: .08, moulins: .2, marteaux: .11, montee: .5, barres: .5, gants: .13, dalles: .32, presses: .12, tremplin: .12, vent: .05 };
export const NOMS_PIEGES = { trous: 'Les trous', passerelles: 'Les passerelles', moulins: 'Les barres qui tournent', marteaux: 'Les marteaux', montee: 'La montée et ses boules', barres: 'Les rouleaux', gants: 'Les gants', dalles: 'Les dalles qui tombent', presses: 'Les presses', tremplin: 'Le grand saut', vent: 'Le vent', portes: 'Les portes', evenement: 'Les événements', autre: 'Les bousculades' };
const VIDE = () => ({ courses: 0, coureurs: 0, duree: 0, chutes: 0, actions: { grab: 0, attrapes: 0, bouclier: 0, soutiens: 0, votes: 0 }, pieges: {}, reglage: {} });

export function creerBilan(store) {
  let b = { ...VIDE(), ...store.get('bilan', {}) }, auto = store.get('equilibrage', true), derniere = null;
  const appliquer = () => { for (const k in ATTENTION) attention[k] = Math.max(.35, Math.min(.98, ATTENTION[k] + (auto && b.reglage[k] || 0))); };
  appliquer();
  return {
    get donnees() { return b; }, get derniere() { return derniere; }, get auto() { return auto; },
    setAuto(on) { auto = on; store.set('equilibrage', on); appliquer(); },
    vider() { b = VIDE(); derniere = null; store.set('bilan', b); appliquer(); },
    ajouter(race, piste) { // à la fin d'une course ; à moins de 5 coureurs, les chiffres ne veulent rien dire
      const n = race.runners.length, chutes = race.runners.reduce((a, r) => a + r.falls, 0) / Math.max(1, n); derniere = { piste, coureurs: n, duree: race.time, chutes, actions: race.actions, pieges: race.mesures }; if (n < 5) return;
      b.courses++; b.coureurs += n; b.duree += race.time; b.chutes += chutes; for (const k in b.actions) b.actions[k] += race.actions[k];
      for (const [k, m] of Object.entries(race.mesures)) {
        const p = b.pieges[k] ||= { n: 0, f: 0, taux: null }; p.n += m.n; p.f += m.f; if (!(k in CIBLES) || m.n < 8) continue;
        const taux = m.f / m.n, poids = Math.min(.5, m.n / 120); p.taux = p.taux === null ? taux : p.taux + (taux - p.taux) * poids; // moyenne qui suit les dernières courses
        b.reglage[k] = Math.max(-.3, Math.min(.12, (b.reglage[k] || 0) + (p.taux - CIBLES[k]) * .3 * poids)); // trop de chutes : les chats font plus attention, et inversement
      }
      store.set('bilan', b); appliquer();
    },
  };
}
