// Ce que gagnent ceux qui soutiennent la chaîne (bits, subs, subs offerts), et la jauge commune.
// Règle d'or : un paiement n'est jamais perdu. Ce qui n'a pas servi est retenu ici, et attend la prochaine course de la personne.
export const BOOST_SUB = 4, JAUGE_SUB = 250, BUTS = [1000, 2000, 5000, 10000]; // un sub remplit la jauge comme 250 bits
export const PRIX_CHAPEAU = 200, PRIX_PELAGE = 750; // et chaque palier donne aussi le look de ceux d’en dessous
export const boostBits = b => b >= 1000 ? 0 : b >= 500 ? 4 : b >= 300 ? 0 : b >= 100 ? 3 : 0;
export const boostOffert = n => n >= 50 ? 6 : n >= 20 ? 5 : n >= 10 ? 3.5 : n >= 5 ? 2.5 : n ? 1.5 : 0; // pour tout le monde, au départ de la course offerte
const LIVE = 12 * 36e5; // la cape et le pseudo en or durent le temps d'un live

export function creerSoutien(store, maintenant = Date.now) {
  const essais = new Set(), faux = login => login.startsWith('~') || essais.has(login); // un essai du streamer n'est jamais enregistré
  const vide = () => ({ jauge: 0, or: 0, offres: [], choix: [], avoirs: {}, looks: {} }), lu = { ...vide(), ...store.get('soutiens', {}) };
  const d = structuredClone(lu), vrai = { jauge: lu.jauge, or: lu.or }; let but = store.get('butJauge', 2000);
  for (const [login, l] of Object.entries(d.looks)) if (maintenant() - Math.max(...Object.values(l).filter(Number.isFinite), 0) > LIVE) delete d.looks[login];
  const trier = o => Object.fromEntries(Object.entries(o).filter(([login]) => !faux(login))), garder = () => store.set('soutiens', { ...vrai, offres: d.offres.filter(o => !faux(o.login)), choix: d.choix.filter(c => !faux(c.login)), avoirs: trier(d.avoirs), looks: trier(d.looks) });
  const avoir = login => d.avoirs[login] || { boost: 0, geant: 0, paillettes: 0 };
  const crediter = (login, plus) => { const a = d.avoirs[login] = { ...avoir(login) }; for (const k in plus) a[k] += plus[k]; garder(); };
  const frais = (login, k) => maintenant() - (d.looks[login]?.[k] || 0) < LIVE;
  const porter = (login, k, nom) => { const l = d.looks[login] ||= {}; l[k] = maintenant(); if (nom !== undefined) (l.noms ||= {})[k] = nom; garder(); }; // « nom » : quel chapeau, quel pelage
  const changer = (login, k, nom) => { (d.looks[login].noms ||= {})[k] = nom; garder(); }; // en changer ne rallonge pas la durée
  const verser = (j, n) => { let pleins = 0; for (j.jauge += n; j.jauge >= but; j.jauge -= but) { j.or++; pleins++; } return pleins; };
  return {
    avoir, crediter, porter, changer, marquer: (login, essai) => essai ? essais.add(login) : essais.delete(login), get jauge() { return d.jauge; }, get or() { return d.or; }, get but() { return but; }, get offres() { return d.offres; },
    look: login => { const n = d.looks[login]?.noms || {}, c = k => frais(login, k) && n[k] || ''; return { cape: frais(login, 'cape'), dore: frais(login, 'dore'), chapeau: c('chapeau'), pelage: c('pelage'), trace: c('trace') || 'etoiles' }; }, possede: frais,
    remplir(login, n) { const pleins = verser(d, n); if (!faux(login)) { verser(vrai, n); garder(); } return pleins; }, // combien de courses en or viennent d'être gagnées
    viser(n) { but = n; store.set('butJauge', n); verser(d, 0); verser(vrai, 0); garder(); }, vider() { d.jauge = vrai.jauge = d.or = vrai.or = 0; garder(); },
    offrir(login, name, n) { d.offres.push({ login, name, n }); garder(); },
    choisir(login, name) { d.choix.push({ login, name }); garder(); }, get choix() { return d.choix[0]; }, choisi(login, repondu) { const i = d.choix.findIndex(c => c.login === login); if (i < 0) return; const [c] = d.choix.splice(i, 1); if (!repondu && !c.rate) d.choix.push({ ...c, rate: true }); garder(); }, // pas de réponse : la personne a droit à une deuxième chance
    // À l'arrivée : on retire seulement ce qui a vraiment servi pendant la course.
    solder(login, { boost = 0, geant = 0, paillettes = 0 }) { const a = d.avoirs[login]; if (!a) return; a.boost = Math.max(0, a.boost - boost); if (a.boost < .3) a.boost = 0; a.geant = Math.max(0, a.geant - geant); a.paillettes = Math.max(0, a.paillettes - paillettes); if (!a.boost && !a.geant && !a.paillettes) delete d.avoirs[login]; garder(); },
    courue(offertes, enOr) { d.offres.splice(0, offertes); if (enOr) { d.or = Math.max(0, d.or - 1); vrai.or = Math.max(0, vrai.or - 1); } garder(); },
  };
}
