// Les menus : écran titre, accueil, une page par onglet, options et pause. Tout se fait à la souris, au clavier ou à la manette.
import { AFFICHES } from './affiches.js';
import { chrono } from './records.js';
import { vitrine } from './boutique.js';

const el = (tag, cls = '', ...dedans) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...dedans.flat().filter(x => x || x === 0)); return e; };
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), nb = n => n.toLocaleString('fr-FR'), pluriel = (n, mot) => `${nb(n)} ${n > 1 ? mot.split(' ').map(m => m + 's').join(' ') : mot}`, majuscule = s => s[0].toUpperCase() + s.slice(1);
const jour = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }), nomMois = m => majuscule(new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));

const ROUGE = '#ff3d2e', BLEU = '#1f4fe0', VIOLET = '#7a5cff', JAUNE = '#ffd21f';
const MODES = {
  course: { nom: 'La course', couleur: ROUGE, onglets: [['coupes', 'Grand Prix'], ['libre', 'Course libre'], ['participants', 'Participants'], ['records', 'Records'], ['boutique', 'Boutique']] },
  boutique: { nom: 'La boutique', couleur: ROUGE, onglets: [] },
  quiz: { nom: 'Le quiz', couleur: BLEU, onglets: [['jouer', 'Nouvelle partie'], ['participants', 'Participants']] },
  options: { nom: 'Options', couleur: JAUNE, onglets: [['twitch', 'Twitch'], ['jeu', 'Course'], ['image', 'Image'], ['son', 'Son'], ['chiffres', 'Statistiques'], ['sauvegarde', 'Sauvegarde']] },
};
export const COUPES = [['court', 'Coupe Croquette', '3 circuits au hasard'], ['moyen', 'Coupe Pâtée', '6 circuits au hasard'], ['complet', 'Coupe Caviar', 'Les 11 circuits']];

export function creerMenu({ $, teinter, store, joueurs, records, soutien, circuits, palette, theatre, logo, son, version, faire, etat }) {
  const menu = $('menu'), volet = el('div'), onglets = el('nav'), ecran = el('div'), noms = el('div'), question = el('div'), aide = el('p', 'bande'), touches = el('p'), attente = el('p', 'bande'), statut = el('p', 'bande'), bas = el('div', '', el('div', '', aide), el('div', '', attente, statut, touches));
  volet.id = 'volet'; onglets.id = 'onglets'; ecran.id = 'ecran'; noms.id = 'noms'; question.id = 'question'; question.hidden = true; bas.id = 'bas'; touches.id = 'touches'; statut.id = 'statut'; attente.id = 'attente'; onglets.setAttribute('aria-label', 'Onglets'); aide.setAttribute('aria-live', 'polite'); menu.append(volet, noms, onglets, ecran, bas, question);
  let page = '', mode = '', fond = '', vise = '', minuteur = 0, pile = [], bruyant = false, manette = false, souris = { x: 0, y: 0 }, surnoms = [], decalage = 0, echappe = null; const memoire = {}, vite = () => window.frozen || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rendre = n => { if (n) $('reglages').append(n); }, adoptes = [], adopter = id => { adoptes.push($(id)); return $(id); };

  /* ---------- Le fond : un vrai décor, qui change derrière une bande de couleur ---------- */
  function planter(nom, couleur, prepare) {
    if (nom === vise) { if (fond === nom) prepare?.(); return; } vise = nom; clearTimeout(minuteur);
    const poser = () => { fond = nom; menu.dataset.fond = nom; surnoms = []; noms.replaceChildren(); theatre.montrer(nom === 'course' || nom === 'aplat' ? '' : nom); prepare?.(); };
    if (vite() || !fond) return poser();
    minuteur = setTimeout(() => { volet.style.setProperty('--c', couleur); volet.getAnimations().forEach(a => a.cancel()); volet.animate([{ transform: 'translateX(-118%)' }, { transform: 'translateX(-6%)', offset: .42, easing: 'linear' }, { transform: 'translateX(6%)', offset: .58, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'translateX(118%)' }], { duration: 520, easing: 'cubic-bezier(.2,.6,.4,1)' }); minuteur = setTimeout(poser, 250); }, 70);
  }
  const teindre = c => menu.style.setProperty('--fond', c);
  function nommer(l) { surnoms = l.map(([nom, detail, couleur], i) => { const p = el('p', 'surnom', teinter(el('b', 'bande', nom), couleur), detail && el('small', 'bande', detail)); p.hidden = true; return [p, i]; }); noms.replaceChildren(...surnoms.map(q => q[0])); }

  /* ---------- Les pièces des menus ---------- */
  function bouton(cls, dedans, { aide = '', action, survol, bruit = 'valide' } = {}) { const b = el('button', cls, dedans); b.type = 'button'; b.dataset.aide = aide; b.survol = survol; b.onclick = e => { if (bruit) son(bruit); action?.(e); }; return b; }
  // Une ligne de réglage : gauche et droite changent la valeur, comme sur une console.
  function ligne(nom, lire, bouger, aide) {
    const v = el('b'), b = bouton('ligne', [el('span', 'nom', nom), el('i', 'gauche'), v, el('i', 'droite')], { aide, bruit: '', action: e => b.bouger(e.target.closest('.gauche') ? -1 : 1) }), montrer = () => { v.textContent = lire(); };
    b.bouger = d => { bouger(d); montrer(); son('tic', 1); }; b.montrer = montrer; montrer(); return b;
  }
  function reglage(id, nom, aide, textes) { // branché sur le vrai réglage du jeu, rangé dans #reglages
    const c = $(id), prevenir = (...l) => l.forEach(t => c.dispatchEvent(new Event(t, { bubbles: true })));
    return ligne(nom, () => c.type === 'checkbox' ? c.checked ? 'Oui' : 'Non' : c.tagName === 'SELECT' ? textes?.[c.value] ?? c.selectedOptions[0]?.textContent : c.value + ' %', d => {
      if (c.type === 'checkbox') { c.checked = !c.checked; prevenir('change'); } else if (c.tagName === 'SELECT') { const n = c.options.length; c.selectedIndex = (c.selectedIndex + d + n) % n; prevenir('change'); } else { c.value = Math.max(0, Math.min(100, +c.value + d * 10)); prevenir('input', 'change'); }
    }, aide);
  }
  const choix = (cle, defaut, nom, valeurs, aide, enregistrer = v => store.set(cle, v)) => { const i = () => Math.max(0, valeurs.findIndex(([v]) => String(v) === String(store.get(cle, defaut)))); return ligne(nom, () => valeurs[i()][1], d => enregistrer(valeurs[(i() + d + valeurs.length) % valeurs.length][0]), aide); };
  function demander(titre, texte, oui, champ) { // une question au milieu de l'écran ; Échap ou « Annuler » pour renoncer
    return new Promise(ok => {
      const avant = document.activeElement, saisie = champ && el('input'), finir = v => { question.hidden = true; echappe = null; avant?.focus?.({ preventScroll: true }); ok(v); }; if (saisie) { saisie.placeholder = champ; saisie.maxLength = 30; saisie.setAttribute('aria-label', champ); saisie.valider = () => { son('valide'); finir({ texte: saisie.value }); }; }
      const non = bouton('gros', 'Annuler', { bruit: 'retour', action: () => finir(null) }), b = el('div', '', el('h2', 'bande', titre), texte && el('p', 'bande', texte), saisie, el('div', 'cote-a-cote', non, bouton('gros oui', oui, { action: () => finir({ texte: saisie?.value || '' }) })));
      b.setAttribute('role', 'alertdialog'); b.setAttribute('aria-label', titre); question.replaceChildren(b); question.hidden = false; echappe = () => { son('retour'); finir(null); }; viser(saisie || non);
    });
  }

  /* ---------- Les pages ---------- */
  const lancerCoupe = async format => { const g = faire.enCours(); if (g && !await demander('Abandonner le Grand Prix ?', `Un Grand Prix est en cours (course ${g.index + 1} sur ${g.list.length}). Ses points seront perdus, mais pas ceux de la saison.`, 'Nouveau Grand Prix')) return; faire.grandPrix(format); };
  const PAGES = {
    titre() { planter('course', ROUGE); const b = bouton('appuie bande', 'Appuie sur une touche', { bruit: '', action: entrer }); return [b, el('p', 'version', version)]; },
    accueil() {
      const l = [['La course', ROUGE, 'course', 'Jusqu’à 100 chats sur 11 circuits. Ton chat entre avec !play', () => aller('course.coupes')], ['Le quiz', BLEU, 'quiz', 'Culture générale et logique. Ton chat répond A, B, C ou D', () => aller('quiz.jouer')],
        ['Moi contre le chat', VIOLET, 'arene', 'Seul sur une plateforme au-dessus du vide, avec tout ton chat qui veut te faire tomber', null], ['La boutique', '#ff4fa8', 'loge', 'Chapeaux, pelages, capes : les prix, et comment les avoir', () => aller('course.boutique')], ['Options', JAUNE, '', 'Twitch, image, son, statistiques et sauvegarde', () => aller('options.twitch')], ...window.appli ? [['Quitter', '#17131a', '', 'Tout est déjà enregistré', () => faire.quitter()]] : []];
      return [el('div', 'liste', l.map(([nom, c, decor, texte, action]) => { const b = teinter(bouton('choix', [nom, !action && el('em', '', 'Bientôt')], { aide: texte, survol: () => decor && planter(decor, c, decor === 'loge' ? () => { const d = theatre.decor('loge'); d.cadrer(); d.montrer({ color: '#ff4fa8', chapeau: 'pirate', cape: true }); } : undefined), bruit: action ? 'valide' : 'refus', action: () => { if (action) action(); else b.animate([{ translate: 0 }, { translate: '-10px' }, { translate: '9px' }, { translate: '-6px' }, { translate: 0 }], 260); } }), c); b.toggleAttribute('data-bientot', !action); return b; }))];
    },
    'course.coupes'() {
      const g = faire.enCours(), d = theatre.decor('coupes'); planter('coupes', '#ffab2e');
      const l = COUPES.map(([format, nom, texte], i) => bouton('coupe', [el('b', 'bande', nom), el('span', 'bande', texte)], { aide: '25 points au premier, et au moins 1 pour tout le monde', survol: () => d.choisir(i), action: () => lancerCoupe(format) }));
      const reprise = g && bouton('gros reprendre', `Reprendre le Grand Prix : course ${g.index + 1} sur ${g.list.length}`, { aide: 'Les points déjà gagnés sont gardés', action: faire.reprendre }); return [reprise, el('div', 'coupes', l)];
    },
    'course.libre'() {
      planter('aplat', ROUGE); const tuile = (c, i) => { const rec = c && records.meilleur(c.id), im = c ? el('img') : el('b', 'hasard', '?'); if (c) { im.src = AFFICHES[c.id]; im.alt = ''; } return teinter(bouton('affiche', [im, el('span', 'bande', c ? c.nom : 'Au hasard'), el('small', 'bande', c ? rec ? `${chrono(rec.t)} par ${rec.name}` : 'Aucun record' : 'Surprise !')], { aide: c ? c.texte : 'Un circuit que vous n’avez pas vu depuis longtemps', survol: () => teindre(c ? c.couleur : JAUNE), action: () => faire.libre(c?.id) }), c ? c.couleur : JAUNE); };
      return [el('div', 'affiches', [...circuits, null].map(tuile))];
    },
    'course.participants': () => participants('course'), 'quiz.participants': () => participants('quiz'),
    'course.records'() {
      planter('aplat', '#0f9d58'); teindre('#0f9d58'); const place = (r, i) => r ? teinter(el('p', 'tenant bande', el('b', '', i + 1), el('span', '', r.name), el('small', '', chrono(r.t))), r.color) : el('p', 'tenant bande libre', el('b', '', i + 1), el('span', '', 'à prendre'));
      return [el('ol', 'records', circuits.map(c => { const t = records.trio(c.id), im = el('img'); im.src = AFFICHES[c.id]; im.alt = ''; return el('li', '', im, teinter(el('p', 'piste bande', c.nom), c.couleur), [0, 1, 2].map(i => place(t[i], i)), t.length ? bouton('petit', 'Effacer', { aide: `Record battu le ${jour(t[0].date)}`, action: async () => { if (await demander(`Effacer les records de ${c.nom} ?`, 'Les trois meilleurs temps de ce circuit seront perdus.', 'Effacer')) { records.effacer(c.id); aller(page, { meme: true }); } } }) : el('i')); }))];
    },
    'course.boutique': () => boutique(), boutique: () => boutique(), // la même page, depuis le menu ou par-dessus la salle d'attente
    'quiz.jouer'() {
      planter('quiz', BLEU); return [el('div', 'lignes etroites',
        choix('length', 8, 'Questions', [5, 8, 10, 15, 20, 30, 50].map(n => [n, n]), 'Compte à peu près une minute par question'),
        choix('theme', 'MIX', 'Thème', [['MIX', 'Tout'], ['CULTURE', 'Culture générale'], ['LOGIQUE', 'Logique']], 'Ce qui sera demandé au chat'),
        choix('level', 'MIX', 'Niveau', [['MIX', 'De plus en plus dur'], ['FACILE', 'Facile'], ['MOYEN', 'Moyen'], ['DIFFICILE', 'Difficile']], 'Une question difficile rapporte jusqu’à 40 points'),
        choix('delay', 20, 'Temps', [[15, '15 secondes'], [20, '20 secondes'], [30, '30 secondes']], 'Pour répondre à chaque question, 25 secondes au moins'),
        bouton('gros oui', 'Ouvrir la salle d’attente', { aide: 'Ton chat pourra entrer avec !entrer', action: () => faire.quiz('salle') }), bouton('gros', 'Mes questions', { aide: 'Ajouter ou changer tes propres questions', action: () => faire.quiz('questions') }))];
    },
    'options.twitch': () => [el('div', 'lignes', adopter('connect'), reglage('avantages', 'Bits et subs', 'Choisis « Visuel seulement » quand il y a un lot à gagner', { complet: 'Tous les avantages', visuel: 'Visuel seulement', rien: 'Aucun avantage' }), reglage('butJauge', 'Course en or', 'Les bits de tout le monde remplissent la jauge. Un sub compte pour 250 bits', Object.fromEntries([...$('butJauge').options].map(o => [o.value, `à ${nb(+o.value)} bits`]))), bouton('gros', 'Vider la jauge', { aide: `Elle contient ${nb(soutien.jauge)} bits`, action: () => $('jaugeZero').click() }))],
    'options.jeu': () => [el('div', 'lignes', reglage('interactif', 'Commandes pendant la course', '!grab, !bouclier, !allez et les votes'), reglage('nouvelles', 'Piste nouvelle à chaque course', 'Le tracé et les pièges changent à chaque fois'), choix('recul', 'normale', 'Caméra automatique', [['proche', 'Proche'], ['normale', 'Normale'], ['large', 'Large']], 'Large montre plus de chats, proche les montre en plus gros', v => { store.set('recul', v); faire.reculer(); }), reglage('commentaires', 'Commentaires de la caméra', 'Les phrases en bas de l’écran pendant la course'), reglage('equilibrage', 'Difficulté automatique', 'Le jeu règle ses pièges après chaque course de 5 chats ou plus'))],
    'options.image': () => [el('div', 'lignes', ligne('Plein écran', () => faire.pleinEcran() ? 'Oui' : 'Non', () => { faire.basculerEcran(); setTimeout(() => ecran.querySelector('.ligne')?.montrer(), 350); }, 'La touche F11 fait la même chose'), reglage('auto', 'Qualité automatique', 'Si l’ordinateur peine, l’image baisse un peu puis remonte'), reglage('light', 'Mode léger', 'Sans ombres ni contours, pour un petit ordinateur'))],
    'options.son': () => [el('div', 'lignes', reglage('volume', 'Bruitages', 'Les sons des courses et des menus'), reglage('musique', 'Musique du menu', 'Elle s’arrête quand une partie commence'))],
    'options.chiffres': () => [el('div', 'papier', adopter('bilan'))], 'options.sauvegarde': () => [el('div', 'papier', adopter('sauvegarde'))],
    pause() {
      const e = etat(), course = ['survol', 'compte', 'course'].includes(e), b = (nom, c, texte, action, bruit) => teinter(bouton('choix', nom, { aide: texte, action, bruit }), c);
      return [el('h1', 'bande', 'Pause'), el('div', 'liste', b('Reprendre', JAUNE, course ? 'La course repart où elle en était' : 'Retour à la salle d’attente', retour, 'retour'), b('Options', '#ffffff', 'Twitch, image, son', () => aller('options.twitch')), course && b('Arrêter la course', ROUGE, 'Tout le monde revient sur la ligne de départ', () => { fermer(); faire.salle(); }), b('Retour au menu', '#17131a', course ? 'La course en cours sera perdue' : 'Le Grand Prix est gardé, tu pourras le reprendre', faire.menu))];
    },
  };

  /* ---------- La boutique : ce qu'on peut avoir, à quel prix, et ce qu'il faut écrire. Elle défile seule ; dès que le streamer touche aux flèches, elle l'attend. ---------- */
  let vendeur = null;
  function boutique() {
    const d = theatre.decor('loge'), l = vitrine($('avantages').value, palette, soutien), quoi = el('p', 'bande'), quoiEcrire = el('h2', 'bande'), choix = el('ul'), mot = el('p', 'bande'), panneau = el('div', 'comment', quoi, quoiEcrire, choix, mot), titre = 'Ton pseudo';
    let i = -1, j = 0, reste = 0, tour = 0, seul = true, fixe = false, client = 0; const o = () => l[i], varie = () => o().choix?.length || 1, vers = n => { montrer(n); if (!seul) reste = 25; };
    function habiller() { if (fond !== 'loge') return; const t = { color: '#ff7a00', ...o().tenue, ...o().choix?.[j].tenue }; d.montrer(t, !o().choix); nommer([[o().etiquette || titre, '', t.dore || o().etiquette ? JAUNE : t.color]]); }
    function lire() { quoi.textContent = o().quoi; quoiEcrire.textContent = o().ecrire?.(o().choix?.[j]) ?? ''; [...choix.children].forEach((c, n) => c.toggleAttribute('data-vu', !!o().choix && n === j)); }
    function montrer(n) {
      if (n === i) return; i = n; j = 0; reste = Math.min(11, Math.max(7, varie() * 1.4)); tour = reste / varie(); rangs.forEach((b, q) => b.toggleAttribute('data-vu', q === i)); if (fixe) { fixe = false; dire(); }
      choix.replaceChildren(...(o().choix || o().exemples || []).map((c, q) => { const li = el('li', '', c.nom || c); if (c.color) teinter(li, c.color); if (c.nom) li.onclick = () => varier(q - j); return li; })); mot.textContent = o().note; lire(); habiller();
    }
    function varier(pas) { j = (j + pas + varie()) % varie(); reste = 25; tour = 1e9; lire(); habiller(); son('tic', 1); }
    const dire = () => { rangs.forEach(b => { b.dataset.aide = fixe ? 'Ça reste ici. Entrée pour que ça défile' : 'Ça défile tout seul. Entrée pour rester ici'; }); expliquer(); };
    const rangs = l.map((q, n) => { const b = bouton('offre', [el('b', '', q.prix), el('span', '', q.titre)], { bruit: 'tic', survol: () => vers(n), action: () => { fixe = !fixe; dire(); } }); if (q.choix) b.bouger = varier; return b; }); dire(); planter('loge', '#d6123f', () => { d.cadrer('boutique'); if (i >= 0) habiller(); });
    vendeur = { avancer(dt) {
      if (i < 0) return; if (client > 0) { if ((client -= dt) <= 0) { panneau.removeAttribute('data-merci'); choix.hidden = false; mot.textContent = o().note; lire(); habiller(); } return; }
      if ((tour -= dt) <= 0 && o().choix) { tour = Math.max(1.2, Math.min(11, varie() * 1.4) / varie()); j = (j + 1) % varie(); lire(); habiller(); }
      if ((reste -= dt) > 0 || fixe || !question.hidden) return; const n = (i + 1) % l.length; seul = true; if (rangs.includes(document.activeElement)) { bruyant = false; rangs[n].focus({ preventScroll: true }); } montrer(n); seul = false;
    }, pret() { seul = false; },
    servir(p, achat, bits) { if (fond !== 'loge') return; const n = bits ? l.findLastIndex(q => q.bits <= bits) : l.findIndex(q => q.prix === (p.tenue.cape && !p.offre ? 'Un sub' : 'Subs offerts')); if (n >= 0) { seul = true; if (rangs.includes(document.activeElement)) { bruyant = false; rangs[n].focus({ preventScroll: true }); } montrer(n); seul = false; } client = 6; panneau.dataset.merci = ''; quoi.textContent = 'Merci !'; quoiEcrire.textContent = p.name; choix.hidden = true; mot.textContent = achat; d.montrer(p.tenue, true); nommer([[p.name, '', p.tenue.dore ? JAUNE : p.tenue.color]]); } };
    const cumul = l.some(q => q.bits === 750) && el('p', 'bande cumul', '750 bits donnent aussi le pseudo en or, un chapeau et des paillettes'); return [el('div', 'offres', rangs, cumul || el('p', 'bande cumul', 'Les bits et les subs ne donnent rien aujourd’hui')), panneau];
  }

  /* ---------- Les participants : le tableau, le podium, et la fiche de chacun ---------- */
  const vues = {};
  function participants(jeu) {
    const v = vues[jeu] ||= { periode: 'mois', tri: 'points', envers: false, mois: 0, saison: 0, cherche: '' }, course = jeu === 'course', COL = [['name', 'Pseudo'], ['points', 'Points'], ['parties', course ? 'Courses' : 'Parties'], ['victoires', 'Victoires'], ['podiums', 'Podiums'], ...course ? [['gp', 'Grands Prix']] : []];
    const liste = el('ol', 'joueurs'), tete = el('div', 'tete'), fiche = el('div', 'fiche'), saisie = el('input', 'cherche'), vide = el('div', 'vide'), nouvelle = bouton('petit', 'Nouvelle saison', { aide: 'Les points repartent de zéro, et l’ancienne saison reste consultable', action: commencer });
    let choisi = null, l = [], montres = 0; saisie.placeholder = 'Chercher un pseudo'; saisie.setAttribute('aria-label', 'Chercher un pseudo'); saisie.value = v.cherche; saisie.oninput = () => { v.cherche = saisie.value; remplir(); }; liste.classList.toggle('cinq', !course); tete.classList.toggle('cinq', !course);
    const mois = () => joueurs.mois(jeu), quand = ligne('', () => { if (v.periode === 'mois') return nomMois(mois().at(-1 - v.mois)); const s = joueurs.saisons.at(-1 - v.saison); return s.nom; }, d => { const k = v.periode, n = k === 'mois' ? mois().length : joueurs.saisons.length; v[k] = Math.max(0, Math.min(n - 1, v[k] - d)); remplir(); }, 'Gauche et droite pour remonter dans le temps'); quand.classList.add('quand');
    const periodes = el('div', 'periodes', [['mois', 'Par mois'], ['saison', 'Par saison'], ['toujours', 'Depuis toujours']].map(([k, nom]) => { const b = bouton('petit', nom, { action: () => { v.periode = k; remplir(); }, bruit: 'tic' }); b.dataset.periode = k; return b; }), quand, nouvelle, saisie);
    tete.append(el('i'), ...COL.map(([k, nom]) => { const b = bouton('tri', nom, { bruit: 'tic', action: () => { v.envers = v.tri === k && !v.envers; v.tri = k; remplir(); }, aide: 'Trier' }); b.dataset.tri = k; return b; }));
    const look = p => { const s = soutien.look(p.login); return { color: p.color, chapeau: s.chapeau, pelage: s.pelage, cape: s.cape, trace: s.dore ? s.trace : '' }; };
    const rangee = (p, i) => { const b = bouton('joueur', [el('b', '', v.tri === 'name' ? '' : i + 1), teinter(el('span', 'bande', p.name), p.color), ...COL.slice(1).map(([k]) => el('i', p[k] ? '' : 'zero', nb(p[k])))], { bruit: 'tic', aide: choisi ? '' : 'Entrée pour voir sa fiche', action: () => ouvrir(p), survol: () => choisi && ouvrir(p) }); b.dataset.login = p.login; return el('li', '', b); };
    const suite = () => { const rang = v.envers ? i => l.length - 1 - i : i => i; liste.append(...l.slice(montres, montres += 60).map((p, i) => rangee(p, rang(montres - 60 + i)))); }; liste.onscroll = () => { if (montres < l.length && liste.scrollTop + liste.clientHeight > liste.scrollHeight - 400) suite(); };
    function podium() { choisi = null; echappe = null; fiche.replaceChildren(); const top = joueurs.classement(jeu, periode(), v.tri === 'name' ? 'points' : v.tri).slice(0, 3), k = v.tri === 'name' ? 'points' : v.tri, nom = COL.find(c => c[0] === k)[1].toLowerCase(); planter('podium', '#12b550', () => { theatre.decor('podium').montrer(top.map(look)); nommer(top.map(p => [p.name, `${nb(p[k])} ${p[k] > 1 ? nom : nom.split(' ').map(m => m.replace(/s$/, '')).join(' ')}`, p.color])); }); }
    function ouvrir(p) { // la fiche d'une personne : son chat et ses chiffres
      if (choisi === p.login) return; choisi = p.login; echappe = () => { son('retour'); podium(); }; const toujours = joueurs.classement(jeu, {}).find(q => q.login === p.login), tenus = course ? circuits.filter(c => records.meilleur(c.id)?.login === p.login) : [];
      planter('loge', '#d6123f', () => { theatre.decor('loge').cadrer(); theatre.decor('loge').montrer(look(p), true); nommer([[p.name, p.vu ? `Vu le ${jour(p.vu)}` : '', p.color]]); });
      fiche.replaceChildren(...[...COL.slice(1).map(([k, nom]) => el('p', 'bande', el('b', '', nb(p[k])), ' ' + (p[k] > 1 ? nom : nom.split(' ').map(m => m.replace(/s$/, '')).join(' ')).toLowerCase())), v.periode !== 'toujours' && toujours && el('p', 'bande noire', `${nb(toujours.points)} points depuis toujours`), ...tenus.slice(0, 4).map(c => teinter(el('p', 'bande', 'Record : ' + c.nom), c.couleur)), tenus.length > 4 && el('p', 'bande', `et ${tenus.length - 4} autres records`)].filter(Boolean));
    }
    const periode = () => v.periode === 'mois' ? { mois: mois().at(-1 - v.mois) } : v.periode === 'saison' ? { saison: joueurs.saisons.at(-1 - v.saison).n } : {};
    function remplir() {
      l = joueurs.classement(jeu, periode(), v.tri); if (v.envers) l.reverse(); const tous = l.length, q = plain(v.cherche); if (q) l = l.filter(p => plain(p.name).includes(q) || p.login.includes(q)); montres = 0; liste.replaceChildren(); suite(); liste.scrollTop = 0;
      quand.hidden = v.periode === 'toujours'; quand.montrer(); quand.toggleAttribute('data-debut', v[v.periode] >= (v.periode === 'mois' ? mois().length : joueurs.saisons.length) - 1); quand.toggleAttribute('data-fin', !v[v.periode]); nouvelle.hidden = v.periode !== 'saison'; for (const b of periodes.querySelectorAll('[data-periode]')) b.setAttribute('aria-pressed', b.dataset.periode === v.periode);
      for (const b of tete.querySelectorAll('.tri')) { b.toggleAttribute('data-actif', b.dataset.tri === v.tri); b.toggleAttribute('data-envers', b.dataset.tri === v.tri && v.envers); } tete.hidden = liste.hidden = !l.length; vide.hidden = !!l.length;
      if (!l.length) vide.replaceChildren(...[el('h2', 'bande', q ? 'Personne avec ce pseudo' : tous ? '' : v.periode === 'toujours' ? 'Personne n’a encore joué' : v.periode === 'mois' ? 'Personne ce mois-là' : 'Personne pour cette saison'), !q && el('p', 'bande', course ? 'Après chaque course, tous ceux qui ont couru s’inscrivent ici tout seuls.' : 'Après chaque quiz, tous ceux qui ont marqué s’inscrivent ici tout seuls.')].filter(Boolean)); podium();
    }
    async function commencer() { const n = joueurs.saisons.length, r = await demander(`Commencer la saison ${n + 1} ?`, `Les points repartent de zéro pour la course et le quiz. ${joueurs.saisons.at(-1).nom} reste consultable ici.`, 'Commencer', 'Un nom, si tu veux'); if (r) { joueurs.nouvelleSaison(r.texte); v.saison = 0; v.periode = 'saison'; son('podium'); remplir(); quand.focus(); } }
    remplir(); return [el('div', 'tableau', periodes, tete, liste, vide), fiche];
  }

  /* ---------- Passer d'une page à l'autre ---------- */
  const actifs = () => { const zone = question.hidden ? menu : question; return [...zone.querySelectorAll('button,input')].filter(b => !b.disabled && b.offsetParent && b.type !== 'file'); };
  function viser(b) { if (!b) return; bruyant = false; b.focus({ preventScroll: true }); b.scrollIntoView?.({ block: 'nearest' }); }
  function aller(id, { meme = false, dos = false } = {}) {
    if (page && !meme) memoire[page] = actifs().indexOf(document.activeElement); if (!meme && !dos && page && id.split('.')[0] !== mode && page !== 'titre') pile.push(page); while (adoptes.length) rendre(adoptes.pop());
    vendeur = null; page = id; const nouveau = id.split('.')[0], change = nouveau !== mode; mode = nouveau; echappe = null; menu.dataset.page = id; menu.dataset.mode = mode; const m = MODES[mode]; onglets.hidden = !m;
    if (m) onglets.replaceChildren(bouton('fleche', '‹', { bruit: 'retour', action: retour, aide: 'Retour' }), el('h1', 'bande', m.nom), m.onglets.length ? el('kbd', '', manette ? 'LB' : 'A') : '', ...m.onglets.map(([k, nom]) => { const b = bouton('onglet', nom, { bruit: 'tic', action: () => page !== `${mode}.${k}` && aller(`${mode}.${k}`) }); b.setAttribute('aria-current', `${mode}.${k}` === id ? 'page' : 'false'); return b; }), m.onglets.length ? el('kbd', '', manette ? 'RB' : 'E') : '');
    if (mode === 'options') { if (pile.includes('pause')) { vise = fond = 'pause'; menu.dataset.fond = 'pause'; } else { planter('aplat', JAUNE); teindre('#ffbe0a'); } } if (id === 'pause') { vise = fond = 'pause'; menu.dataset.fond = 'pause'; }
    ecran.replaceChildren(...PAGES[id]().filter(Boolean)); if (!vite()) ecran.animate([{ transform: `translateY(${change ? 26 : 0}px) translateX(${change ? 0 : 26}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' });
    const l = actifs(), dedans = l.filter(b => ecran.contains(b)); viser((dos || meme) && l[memoire[id]] || (id === 'accueil' && l[memoire.accueil]) || dedans.find(b => b.matches('.joueur')) || dedans.find(b => !b.matches('.petit,.tri,.quand,input')) || l.find(b => b.matches('[aria-current=page]')) || dedans[0] || l[0]); expliquer(); touchesDe(); informer(); vendeur?.pret();
  }
  function retour() {
    if (page === 'titre' || page === 'accueil') return; if (page === 'boutique') return fermer(); if (page === 'pause') { fermer(); faire.repartir(); return; } const p = pile.pop() || 'accueil'; aller(p, { dos: true });
  }
  const onglet = d => { const l = MODES[mode]?.onglets; if (!l?.length || !question.hidden) return; const i = l.findIndex(([k]) => `${mode}.${k}` === page); son('tic', 1); aller(`${mode}.${l[(i + d + l.length) % l.length][0]}`); };
  function entrer() { if (page !== 'titre') return; son('entre'); logo.sauter(); logo.ranger(true); aller('accueil'); }
  function expliquer() { const b = document.activeElement, t = menu.contains(b) ? b.dataset.aide : ''; aide.hidden = !t; if (t && aide.textContent !== t) aide.textContent = t; }
  function touchesDe() { const k = (t, x) => [el('kbd', '', t), x], m = manette; touches.replaceChildren(...(page === 'titre' ? [] : [...k(m ? 'A' : 'Entrée', 'choisir'), ...page === 'accueil' ? [] : k(m ? 'B' : 'Échap', page === 'pause' ? 'reprendre' : 'retour')])); }
  function informer() { const { kind, text } = faire.twitch(), n = faire.attendent(); statut.hidden = page === 'options.twitch'; statut.textContent = text; statut.dataset.kind = kind || ''; const ici = page === 'boutique'; attente.hidden = !ici && (!n || page === 'pause' || mode === 'quiz'); attente.textContent = ici ? 'Pour courir : !play' + (faire.prets() ? ` (${pluriel(faire.prets(), 'chat prêt')})` : '') : `${n} chat${n > 1 ? 's attendent' : ' attend'} la prochaine course`; statut.hidden ||= ici; }

  /* ---------- Clavier, souris, manette ---------- */
  function bouger(dx, dy) {
    const b = document.activeElement, l = actifs(); if (!l.length) return; if (!l.includes(b)) return viser(l.find(q => ecran.contains(q)) || l[0]); if (dx && b.bouger && !b.hasAttribute(dx > 0 ? 'data-fin' : 'data-debut')) return b.bouger(dx);
    const r = b.getBoundingClientRect(); let mieux = null, bas = 1e9; for (const q of l) { if (q === b) continue; const s = q.getBoundingClientRect(), long = dx ? dx > 0 ? s.left - r.right : r.left - s.right : dy > 0 ? s.top - r.bottom : r.top - s.bottom, c = dx ? (s.left + s.right - r.left - r.right) * dx : (s.top + s.bottom - r.top - r.bottom) * dy; if (c <= 6 || long < -Math.min(dx ? s.width : s.height, dx ? r.width : r.height) * .5) continue;
      const ecart = dx ? Math.max(0, s.top - r.bottom, r.top - s.bottom) : Math.max(0, s.left - r.right, r.left - s.right), axe = dx ? Math.abs(s.top + s.bottom - r.top - r.bottom) : Math.abs(s.left - r.left); if (dx && ecart > 0) continue; const n = Math.max(0, long) + ecart * 2.5 + axe * .06; if (n < bas) { bas = n; mieux = q; } }
    if (!mieux && dy && b.closest('.liste')) { const f = [...b.closest('.liste').children]; mieux = dy > 0 ? f[0] : f.at(-1); } if (mieux) { bruyant = true; mieux.focus({ preventScroll: true }); mieux.scrollIntoView({ block: 'nearest' }); }
  }
  const FLECHES = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => {
    if (menu.hidden) { if (e.key === 'Escape' && !e.repeat && !e.defaultPrevented) { e.stopImmediatePropagation(); pause(); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return; e.stopImmediatePropagation(); if (faire.occupe()) { e.preventDefault(); return; } if (manette) { manette = false; touchesDe(); }
    if (page === 'titre') { if (!['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'Escape'].includes(e.key)) { e.preventDefault(); entrer(); } return; }
    const saisie = e.target.tagName === 'INPUT'; if (e.key === 'Escape') { e.preventDefault(); return annuler(); }
    if (FLECHES[e.key] && !(saisie && FLECHES[e.key][0])) { e.preventDefault(); return bouger(...FLECHES[e.key]); } if (e.key === 'Tab') { bruyant = true; return; } if (saisie) { if (e.key === 'Enter' && e.target.valider) { e.preventDefault(); e.target.valider(); } return; }
    if (e.code === 'KeyQ' || e.code === 'PageUp') { e.preventDefault(); onglet(-1); } else if (e.code === 'KeyE' || e.code === 'PageDown') { e.preventDefault(); onglet(1); } else if (page === 'boutique' && e.code === 'KeyB' && !e.repeat) retour(); else if (e.key === 'Enter' && e.repeat) e.preventDefault();
  }, true);
  const annuler = () => { if (echappe) echappe(); else if (!['titre', 'accueil'].includes(page)) { son('retour'); retour(); } };
  menu.addEventListener('focusin', e => { if (bruyant && e.target.matches('button')) son('tic'); bruyant = false; e.target.survol?.(); expliquer(); });
  menu.addEventListener('pointermove', e => { souris = { x: e.clientX / innerWidth * 2 - 1, y: e.clientY / innerHeight * 2 - 1 }; if (!e.movementX && !e.movementY) return; const b = e.target.closest('button'); if (b && b !== document.activeElement && document.activeElement?.tagName !== 'INPUT' && !b.disabled) { bruyant = true; b.focus({ preventScroll: true }); } });
  menu.addEventListener('click', e => { if (page === 'titre' && !e.target.closest('button')) entrer(); });
  const tenus = {}; let dernier = 0; function lireManette(t) {
    const p = navigator.getGamepads?.().find(q => q?.connected && q.mapping === 'standard'); if (!p) return; const x = p.axes[0], y = p.axes[1], on = { haut: p.buttons[12]?.pressed || y < -.6, bas: p.buttons[13]?.pressed || y > .6, gauche: p.buttons[14]?.pressed || x < -.6, droite: p.buttons[15]?.pressed || x > .6, A: p.buttons[0]?.pressed, B: p.buttons[1]?.pressed, LB: p.buttons[4]?.pressed, RB: p.buttons[5]?.pressed, start: p.buttons[9]?.pressed };
    const D = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] }; for (const k in on) { if (!on[k]) { tenus[k] = 0; continue; } const neuf = !tenus[k]; if (!neuf && !(D[k] && t > tenus[k])) continue; tenus[k] = t + (neuf ? .38 : .13); dernier = t; if (faire.occupe()) continue;
      if (!menu.hidden && !manette) { manette = true; if (page !== 'titre') aller(page, { meme: true }); } if (menu.hidden) { if (k === 'start') pause(); } else if (page === 'titre') { if (neuf) entrer(); } else if (D[k]) bouger(...D[k]); else if (k === 'A') document.activeElement?.click(); else if (k === 'B') annuler(); else if (k === 'LB') onglet(-1); else if (k === 'RB') onglet(1); else if (k === 'start' && page === 'pause') retour(); }
  }

  /* ---------- Ouvrir, fermer, avancer ---------- */
  function mesurer() { const h = document.body.classList.contains('menu') ? innerHeight : $('game').clientHeight || innerHeight; document.documentElement.style.setProperty('--u', Math.min(innerWidth / 1600, h / 900) + 'px'); } addEventListener('resize', mesurer);
  function ouvrir(id) { pile = []; page = ''; fond = vise = ''; mode = ''; menu.hidden = false; document.body.classList.add('menu'); $('game').dataset.menu = 'plein'; mesurer(); logo.ranger(id !== 'titre', true); if (id === 'titre') logo.entrer(); else logo.montrer(); aller(id); informer(); }
  function pause() { if (!menu.hidden || !faire.pauser()) return; son('retour'); pile = []; page = ''; menu.hidden = false; $('game').dataset.menu = 'pause'; mesurer(); aller('pause'); informer(); }
  function ouvrirBoutique() { if (!menu.hidden) { if (page === 'boutique') retour(); return; } if (!faire.salon()) return; son('valide'); pile = []; page = ''; menu.hidden = false; document.body.classList.add('menu'); $('game').dataset.menu = 'plein'; mesurer(); aller('boutique'); }
  function fermer() { vendeur = null; clearTimeout(minuteur); while (adoptes.length) rendre(adoptes.pop()); question.hidden = true; echappe = null; menu.hidden = true; page = mode = fond = vise = ''; theatre.montrer(''); ecran.replaceChildren(); noms.replaceChildren(); surnoms = []; document.body.classList.remove('menu'); delete $('game').dataset.menu; document.activeElement?.blur(); }
  let horloge = 0; return {
    ouvrir, fermer, pause, aller, boutique: ouvrirBoutique, servir: (...a) => vendeur?.servir(...a), get plein() { return !menu.hidden && fond && fond !== 'pause' && fond !== 'course'; }, informer, entrer, retour, get ouvert() { return !menu.hidden; }, get page() { return page; }, get fond() { return fond; }, get souris() { return souris; }, get logo() { return !menu.hidden && (page === 'titre' || page === 'accueil'); }, get decalage() { return decalage; },
    manette: lireManette, // à appeler à chaque image, menu ouvert ou non
    avancer(dt, W, H) { // après le dessin du décor : les pseudos suivent leurs chats
      decalage += ((page === 'accueil' ? .16 : 0) - decalage) * (1 - Math.exp(-dt * 5)); if ((horloge -= dt) <= 0) { horloge = .5; informer(); } vendeur?.avancer(dt);
      for (const [p, i] of surnoms) { const q = theatre.ecran(i, fond === 'loge' ? -.55 : 6.1); p.hidden = !q; if (q) p.style.transform = `translate(${(q.x * W).toFixed(1)}px,${(q.y * H).toFixed(1)}px) translate(-50%,${fond === 'loge' ? '-50%' : '-100%'})`; }
    },
  };
}
