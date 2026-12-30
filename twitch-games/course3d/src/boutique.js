// La boutique : tout ce qu'un spectateur peut avoir, à quel prix, et ce qu'il doit écrire.
// Une seule liste pour la page de la boutique, le panneau « !boutique » et la ligne de la salle d'attente : elles ne peuvent pas se contredire.
import { CHAPEAUX, PELAGES, TRACES } from './vestiaire.js';
import { PRIX_CHAPEAU, PRIX_PELAGE, BOOST_SUB, JAUGE_SUB, boostBits } from './soutien.js';

const MOTS = { helice: 'hélice', leopard: 'léopard', arcenciel: 'arc-en-ciel', etoiles: 'étoiles', eclairs: 'éclairs' }, mot = k => MOTS[k] || k, CHAT = 'Écris dans le chat';
const sansAccent = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), nb = n => n.toLocaleString('fr-FR');

// « mode » : complet, visuel (course avec un lot à gagner) ou rien. Chaque offre a ses « choix », avec le mot à écrire et la tenue qui va avec.
export function vitrine(mode, palette = [], { jauge = 0, but = 0, or = 0 } = {}) {
  const complet = mode === 'complet', s = b => `${boostBits(b)} s de boost`, et = (t, plus) => complet ? `${t} et ${plus}` : t, choix = (liste, k) => Object.keys(liste).map(q => ({ nom: mot(q), tenue: { [k]: q } }));
  const couleurs = { prix: 'Gratuit', titre: 'Ta couleur', quoi: CHAT, ecrire: c => `!play ${c.n}`, choix: palette.map(([nom, color], i) => ({ n: i + 1, nom: String(i + 1), color, tenue: { color } })), note: `Le numéro ou le nom de la couleur, par exemple !play ${sansAccent(palette[4]?.[0] || 'jaune')}`, gratuit: true };
  if (mode === 'rien') return [couleurs];
  return [couleurs,
    { bits: 100, titre: et('Des paillettes', s(100)), choix: choix(TRACES, 'trace'), note: 'Pendant toute une course' },
    { bits: PRIX_CHAPEAU, titre: et('Un chapeau', s(PRIX_CHAPEAU)), lequel: 'Chapeaux', choix: choix(CHAPEAUX, 'chapeau'), note: 'À toi pour tout le live. Pour en changer : !chapeau viking' },
    complet && { bits: 300, titre: 'Tu choisis le prochain événement', exemples: ['1  Bourrasque', '2  Peaux de banane', '3  Boosts gratuits'], note: 'Pendant la course, tu réponds 1, 2 ou 3, et toi seul décides', tenue: { color: '#1f6bff', chapeau: 'sorcier' } },
    { bits: 500, titre: et('Ton pseudo en or', s(500)), note: 'En or pour tout le live, avec un chapeau en plus', tenue: { color: '#8d3dff', chapeau: 'pirate', trace: 'etoiles', dore: true } },
    { bits: PRIX_PELAGE, titre: et('Un pelage', s(PRIX_PELAGE)), lequel: 'Pelages', choix: choix(PELAGES, 'pelage'), note: 'À toi pour tout le live. Pour en changer : !pelage galaxie' },
    complet && { bits: 1000, titre: 'Un chat géant', note: 'Géant pendant 7 s, avec un pelage, un chapeau et ton pseudo en or', tenue: { color: '#12b550', chapeau: 'viking', pelage: 'tigre', dore: true, geant: true } },
    { prix: 'Un sub', titre: et('Une cape', `${BOOST_SUB} s de boost`), quoi: 'Sous la vidéo', ecrire: () => 'Abonne-toi', note: 'La cape reste tout le live. Un réabonnement marche aussi', tenue: { color: '#ff4fa8', cape: true } },
    { prix: 'Subs offerts', titre: et('La course à ton nom', 'un boost pour tous'), quoi: 'Sous la vidéo', ecrire: () => 'Offre un abonnement', note: complet ? 'Plus tu en offres, plus le boost de tout le monde est long' : 'Ton nom s’affiche en grand au départ', tenue: { color: '#00c2c7' }, etiquette: 'Course offerte par Ton pseudo' },
    complet && { prix: 'La jauge', titre: 'Une course en or, points doublés', quoi: 'Chaque bit remplit la jauge', ecrire: () => or ? 'Elle est pleine !' : `${nb(jauge)} / ${nb(but)}`, note: `Tout le monde la remplit ensemble. Un sub compte pour ${JAUGE_SUB} bits`, tenue: { color: '#ffd000', trace: 'etoiles' }, etiquette: 'Points doublés' },
  ].filter(Boolean).map(o => o.bits ? { prix: `${nb(o.bits)} bits`, quoi: CHAT, ecrire: c => `Cheer${o.bits}` + (c ? ' ' + c.nom : ''), ...o } : o);
}
// La même liste en une ligne par offre, pour la salle d'attente.
export function lignes(mode) {
  const l = vitrine(mode).filter(o => !o.gratuit), court = o => o.titre[0].toLowerCase() + (o.lequel ? o.titre.slice(1).replace(/ (\S+)/, ' $1 au choix') : o.titre.slice(1)), quatre = (t, n = 4) => t.length > n + 1 ? [t.slice(0, n), ...quatre(t.slice(n), n)] : [t];
  return l.length ? [...l.flatMap(o => [[o.prix, court(o)], ...o.lequel ? quatre(o.choix.map(c => c.nom)).map(q => [o.lequel, q.join(', ')]) : []]), ['Tous les prix', 'écris !boutique']] : [];
}
