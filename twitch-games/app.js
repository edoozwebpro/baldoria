'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rand = n => Math.floor(Math.random() * n);
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const COLORS = ['#8d3dff', '#ff4fa8', '#f5222d', '#ff7a00', '#ffd000', '#12b550', '#00c2c7', '#1f6bff', '#9a5426', '#8a94ad', '#dfe7ff', '#35304d']; // les couleurs des chats de la course

/* ---------- Sauvegarde ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('kermesse.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('kermesse.' + key, JSON.stringify(value)); } catch { /* stockage indisponible */ } },
};
const joueurs = creerJoueurs(store); // le registre commun à la course et au quiz : c'est lui qui retient les points, par mois et par saison
// La salle se souvient de ses joueurs si la page se ferme pendant le live ; au live suivant, elle repart vide.
const LIVE = 8 * 36e5, players = new Map(Date.now() - store.get('playersDate', 0) < LIVE ? store.get('players', []).map(p => [p.login, p]) : []);
const banned = new Set();
let isOpen = false; // ouvert dans la salle d'attente, fermé pendant une partie
let questionText = store.get('questions', DEFAULT_QUESTIONS);
let useBank = store.get('useBank', true);
let useOnline = store.get('useOnline', true);
let decor = null; try { decor = creerDecor($('decor'), $('noms')); } catch { /* sans carte graphique : le fond peint suffit */ }
const sons = window.sons || { son() {}, allumer() {} };

/* ---------- Joueurs ---------- */
// Chacun a sa bande, de sa couleur ; le texte est noir ou blanc, selon ce qui se lit le mieux.
const teinte = hex => { const [r, g, b] = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return `--c:${hex};--t:${.2126 * r + .7152 * g + .0722 * b > .2 ? '#17131a' : '#fff'}`; };
const nom = (p, avant = '', apres = '') => `<span class="bande nom" style="${teinte(p.color)}">${avant && `<em>${avant}</em>`}${esc(p.name)}${apres && `<strong>${apres}</strong>`}</span>`;
const liste = (l, max, f = p => nom(p)) => l.slice(0, max).map(f).join('') + (l.length > max ? `<span class="bande nom noire">et ${l.length - max} autres</span>` : '');
const etiquette = (p, detail) => { const e = document.createElement('p'); e.className = 'surnom'; e.innerHTML = nom(p) + (detail ? `<small class="bande noire">${detail}</small>` : ''); return e; };

function addPlayer(msg, bot = false) {
  if (!isOpen || banned.has(msg.login) || players.has(msg.login)) return;
  const color = joueurs.qui(msg.login)?.color || (/^#[0-9a-f]{6}$/i.test(msg.color || '') ? msg.color : COLORS[rand(COLORS.length)]);
  players.set(msg.login, { login: msg.login, name: msg.name, color, id: msg.id, score: 0, bot });
  sons.son('tic'); refreshPlayers();
}

let sideTimer;
function refreshPlayers() {
  clearTimeout(sideTimer);
  sideTimer = setTimeout(() => {
    const tous = [...players.values()], derniers = [...tous].reverse(); store.set('players', tous.filter(p => !p.bot)); store.set('playersDate', Date.now());
    $('count').textContent = tous.length ? plural(tous.length, 'joueur') : 'Personne pour le moment';
    if (tous.length) $('notice').textContent = '';
    $('lobby').innerHTML = derniers.slice(0, 60).map(p => `<button class="bande nom" style="${teinte(p.color)}" data-login="${esc(p.login)}" title="Retirer ce joueur">${esc(p.name)}</button>`).join('') + (tous.length > 60 ? `<span class="bande nom noire">et ${tous.length - 60} autres</span>` : '');
    if (!$('room').hidden) { const assis = derniers.slice(0, 4); decor?.salle(assis, assis.map(p => etiquette(p))); } // les derniers arrivés s'assoient aux pupitres
    const ranked = tous.sort((a, b) => b.score - a.score);
    $('board').innerHTML = ranked.slice(0, 12).map((p, i) => `<li style="${teinte(p.color)}"><b>${i + 1}</b><span>${esc(p.name)}</span>${gagnes.has(p) ? `<em>+${gagnes.get(p)}</em>` : ''}<strong>${p.score}</strong></li>`).join('');
  }, 60);
}

let gagnes = new Map(); // les points de la dernière question, montrés à côté du total
function award(p, points) { p.score += points; }

/* ---------- Messages du chat ---------- */
let onAnswer = null; // défini par la partie en cours : (joueur, texte) => void

function handleMessage(msg) {
  const text = msg.text.trim();
  if (/^!(enter|entrer|join)\b/i.test(text)) return addPlayer(msg);
  if (/^!(quitter|leave)\b/i.test(text)) { players.delete(msg.login); return refreshPlayers(); }
  const p = players.get(msg.login);
  if (p && onAnswer) onAnswer(p, text);
}
// Accepte « b », « B », « !b », « B! »
const pick = (text, allowed) => { const m = text.match(/^!?\s*(\w)\s*[!.?]*$/); const v = m && m[1].toUpperCase(); return v && allowed.includes(v) ? v : null; };

/* ---------- Déroulement ---------- */
class Stopped extends Error {}
let current = null, suspendu = false;
// Le gros bouton jaune : il fait toujours avancer. Entrée ou Espace suffisent.
function avancer(text, action) { $('go').textContent = text; $('go').onclick = () => { sons.son('valide'); action(); }; if (document.activeElement?.tagName !== 'INPUT') $('go').focus({ preventScroll: true }); }

function wait(seconds, { until, button }) {
  return new Promise((resolve, reject) => {
    let left = seconds, avant = performance.now(), skipped = false, dit = 99; $('timer').hidden = false;
    current.abort = () => { clearInterval(id); reject(new Stopped()); };
    const step = () => {
      const t = performance.now(); if (!suspendu) left = Math.max(0, left - (t - avant) / 1000); avant = t; const n = Math.ceil(left);
      $('timerFill').style.transform = `scaleX(${left / seconds})`; $('timerNum').textContent = n; $('timer').toggleAttribute('data-fin', n <= 5); if (n <= 5 && n && n < dit) { dit = n; sons.son('bip'); }
      if (left <= 0 || skipped || (until && until())) { clearInterval(id); $('timer').hidden = true; resolve(); }
    };
    const id = setInterval(step, 100); avancer(button, () => { skipped = true; step(); }); step();
  });
}

// Attend que le streamer clique : rien n'avance tout seul.
const waitForClick = button => new Promise((resolve, reject) => { current.abort = () => reject(new Stopped()); avancer(button, resolve); });

async function collect(seconds, handler, opts) {
  onAnswer = (p, text) => { if (!suspendu) handler(p, text); }; const moi = onAnswer;
  const bots = [...players.values()].filter(p => p.bot).map(p => setTimeout(() => onAnswer === moi && players.has(p.login) && moi(p, 'ABCD'[rand(4)]), 500 + Math.random() * seconds * 700));
  try { await wait(seconds, opts); }
  finally { onAnswer = null; bots.forEach(clearTimeout); }
}

async function play() {
  if (current || !$('setup').reportValidity()) return;
  if (!players.size) { $('notice').textContent = 'Il faut au moins 1 joueur.'; return; }
  if (!questionPool($('theme').value).some(x => ['MIX', x.level].includes($('level').value))) { $('notice').textContent = 'Aucune question pour ce thème et ce niveau. Ajoutes-en avec « Mes questions ».'; return; }
  current = {}; $('notice').textContent = ''; ecran('partie'); setOpen(false);
  try { showResult(await runQuiz()); }
  catch (e) { showRoom(); if (!(e instanceof Stopped)) throw e; }
  finally { current = null; onAnswer = null; $('timer').hidden = true; }
}

const delay = () => Number($('delay').value);
const percent = (n, total) => total ? Math.round(n / total * 100) : 0;
const present = list => list.filter(p => players.has(p.login));

/* ---------- Quiz ---------- */
const LEVELS = { FACILE: { name: 'Facile', points: 20 }, MOYEN: { name: 'Moyen', points: 30 }, DIFFICILE: { name: 'Difficile', points: 40 } };
// Points selon la place parmi les bonnes réponses : 10 % de moins par place, jamais sous le quart.
const placePoints = (max, place) => Math.round(max * Math.max(.25, 1 - .1 * (place - 1)));
const ordinal = n => n === 1 ? '1er' : n + 'e';
const THEMES = { CULTURE: 'Culture générale', LOGIQUE: 'Logique' };

function parseQuestions(text) {
  let theme = 'CULTURE', level = 'FACILE', n = 0;
  const list = [];
  for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    if (line.startsWith('#')) {
      [theme, level] = line.slice(1).split('/').map(plain);
      if (!THEMES[theme] || !LEVELS[level]) throw new Error(`Titre « ${line} » : écris par exemple # Logique / Moyen`);
      continue;
    }
    n++;
    const parts = line.split('|').map(s => s.trim());
    if (parts.length < 5 || parts.length > 6 || parts.some(s => !s)) throw new Error(`Question ${n} : il faut une question et 4 réponses séparées par |`);
    list.push({ q: parts[0], good: parts[1], all: parts.slice(1, 5), why: parts[5] || '', theme, level, kind: '' });
  }
  return list;
}

const quizLength = () => Math.min(100, Math.max(1, Math.round(Number($('length').value)) || 8));

// Tout ce qui peut sortir pour le thème choisi : tes questions, puis la réserve de bank.js.
function questionPool(theme) {
  const all = [...parseQuestions(questionText), ...(useBank ? [...bankQuestions(), ...logicQuestions(), ...OPENQUIZZDB] : []), ...(useOnline ? onlineQuestions : [])];
  const unique = [...new Map(all.reverse().map(x => [plain(x.q).replace(/[^A-Z0-9+×−-]+/g, ' ').trim(), x])).values()]; // en cas de doublon, ta version gagne
  return unique.filter(x => theme === 'MIX' || x.theme === theme);
}

// Les questions déjà posées sont retenues d'un live à l'autre.
let asked = new Set(store.get('asked', []));

function draftQuestions() {
  const level = $('level').value, total = quizLength();
  const pool = questionPool($('theme').value);
  const used = {}; // pour varier les sujets dans une même partie
  const take = (lv, n) => {
    const mine = pool.filter(x => x.level === lv);
    let left = mine.filter(x => !asked.has(x.q));
    const chosen = [];
    while (chosen.length < Math.min(n, mine.length)) {
      if (!left.length) { // tout est passé : on repart à zéro pour ce niveau
        mine.forEach(x => asked.delete(x.q));
        left = mine.filter(x => !chosen.includes(x));
      }
      const kinds = [...new Set(left.map(x => x.kind))];
      const weights = kinds.map(k => (!k ? 6 : k.startsWith('oqdb ') ? .25 : 1) / (1 + (k ? 4 : 1) * (used[k] || 0)));
      let dice = Math.random() * weights.reduce((a, b) => a + b, 0), k = 0;
      while (k < kinds.length - 1 && (dice -= weights[k]) > 0) k++;
      const options = left.filter(x => x.kind === kinds[k]);
      const item = options[rand(options.length)];
      used[item.kind] = (used[item.kind] || 0) + 1;
      chosen.push(item);
      left = left.filter(x => x !== item);
    }
    chosen.forEach(x => asked.add(x.q));
    return chosen;
  };
  const third = Math.min(Math.ceil(total * 3 / 8), Math.floor(total / 2));
  const first = total === 1 ? 1 : third;
  const list = level === 'MIX' ? [...take('FACILE', first), ...take('MOYEN', third), ...take('DIFFICILE', total - first - third)] : take(level, total);
  asked = new Set([...asked].slice(-5000));
  store.set('asked', [...asked]);
  return list;
}

const REPONSES = ['#ff3d2e', '#ffc400', '#12b550', '#ff4fa8'], NIVEAUX = { FACILE: '#12b550', MOYEN: '#ffd21f', DIFFICILE: '#f5222d' }; // A, B, C, D ont la couleur de leur pupitre
async function runQuiz() {
  const list = draftQuestions(), totals = new Map(), venus = new Set(); // « venus » : ceux qui ont répondu au moins une fois
  for (const [i, item] of list.entries()) {
    const { name: levelName, points } = LEVELS[item.level];
    const options = shuffle(item.all.map((text, k) => ({ text, good: k === 0 })));
    const answers = new Map(); // dans l'ordre d'arrivée
    const seconds = Math.max(item.theme === 'LOGIQUE' ? 35 : 25, delay());
    const head = `<div class="tags"><p class="bande" style="${teinte(NIVEAUX[item.level])}">${levelName}</p><p class="bande">${THEMES[item.theme]}</p><p class="bande noire">Question ${i + 1} sur ${list.length}</p></div>`;
    const reponse = (o, k, cls = '', plus = '') => `<div class="answer ${cls} ${o.text.length > 42 ? 'longue' : ''}" style="${teinte(cls === 'good' ? '#12b550' : REPONSES[k])}${plus === '' ? '' : `;--p:${plus}%`}"><b>${'ABCD'[k]}</b><span>${esc(o.text)}</span>${plus === '' ? '' : `<em>${plus} %</em>`}</div>`;
    gagnes = new Map(); refreshPlayers(); sons.son('vote');
    stage.innerHTML = `${head}<h2 class="bande question ${item.q.length > 95 ? 'longue' : ''}">${esc(item.q)}</h2><div class="answers">${options.map((o, k) => reponse(o, k)).join('')}</div>
      <div class="pied"><p class="bande noire" id="answered"></p><p class="bande worth">${ordinal(1)} : <b>${placePoints(points, 1)} points</b>, ${ordinal(2)} : ${placePoints(points, 2)}, ${ordinal(3)} : ${placePoints(points, 3)}, puis de moins en moins</p></div>`;
    const showCount = () => { $('answered').textContent = `${answers.size} sur ${players.size} ${answers.size > 1 ? 'ont' : 'a'} répondu (${percent(answers.size, players.size)} %)`; };
    showCount();
    // 25 s minimum : Twitch bloque un message identique renvoyé en moins de 30 s.
    await collect(seconds, (p, text) => {
      const v = pick(text, 'ABCD');
      if (v && !answers.has(p)) { answers.set(p, v); venus.add(p); sons.son('tic'); showCount(); }
    }, { until: () => players.size > 0 && answers.size >= players.size, button: 'Voir la réponse' });

    const right = 'ABCD'[options.findIndex(o => o.good)];
    const voters = present([...answers.keys()]);
    const winners = voters.filter(p => answers.get(p) === right);
    const losers = voters.filter(p => answers.get(p) !== right);
    const silent = [...players.values()].filter(p => !answers.has(p));
    gagnes = new Map(winners.map((p, k) => [p, placePoints(points, k + 1)]));
    gagnes.forEach((n, p) => { award(p, n); totals.set(p, (totals.get(p) || 0) + n); }); refreshPlayers(); sons.son(winners.length ? 'gagne' : 'refus');

    const group = (cls, title, people, f) => `<section class="group ${cls}"><h3 class="bande">${title} : ${people.length}</h3><div>${liste(people, 14, f)}</div></section>`;
    stage.innerHTML = `${head}<h2 class="bande question petite">${esc(item.q)}</h2>
      <div class="answers reveal">${options.map((o, k) => reponse(o, k, o.good ? 'good' : 'bad', percent(voters.filter(p => answers.get(p) === 'ABCD'[k]).length, voters.length))).join('')}</div>
      ${item.why ? `<p class="bande why">${esc(item.why)}</p>` : ''}
      <div class="review">${group('right', winners.length ? 'Ont trouvé' : 'Personne n’a trouvé', winners, (p, k) => nom(p, ordinal(k + 1), '+' + gagnes.get(p))).replace('trouvé : 0', 'trouvé')}<div>${group('wrong', 'Se sont trompés', losers)}${silent.length ? group('silent', 'Sans réponse', silent) : ''}</div></div>`;
    await waitForClick(i + 1 === list.length ? 'Voir le podium' : 'Question suivante');
  }
  const results = [...totals].map(([p, points]) => ({ p, points })).sort((a, b) => b.points - a.points), place = n => 1 + results.filter(r => r.points > n).length;
  joueurs.partie('quiz', [...venus].map(p => ({ login: p.login, name: p.name, color: p.color, id: p.id, points: totals.get(p) || 0, place: totals.has(p) ? place(totals.get(p)) : 99 }))); // seules les parties finies comptent
  return results;
}

/* ---------- Écrans ---------- */
function ecran(nom) { document.body.dataset.ecran = nom; $('room').hidden = nom !== 'salle'; stage.hidden = nom === 'salle'; $('cote').hidden = nom !== 'partie'; if (nom === 'partie') decor?.montrer(''); }
function setOpen(open) {
  isOpen = open;
  $('toggle').textContent = open ? 'Fermer les inscriptions' : 'Ouvrir les inscriptions';
  $('ticketTop').textContent = open ? 'Pour jouer, écris dans le chat' : 'Inscriptions fermées';
  $('ticket').classList.toggle('closed', !open);
}
function showRoom() { gagnes = new Map(); ecran('salle'); decor?.montrer('quiz'); setOpen(true); refreshPlayers(); avancer('Lancer la partie', play); if (useOnline) loadOnline(); }

function showResult(results) {
  results = results.filter(r => players.has(r.p.login)); const premiers = results.filter(r => r.points === results[0].points), trio = results.slice(0, 3); ecran('podium');
  stage.innerHTML = `<div class="final"><h2 class="bande">${!results.length ? 'Personne ne marque' : premiers.length > 1 ? `${premiers.length} gagnants à égalité` : `${esc(results[0].p.name)} gagne !`}</h2>
    <ol class="rows">${results.slice(0, 8).map(r => `<li style="${teinte(r.p.color)}"><b>${1 + results.filter(q => q.points > r.points).length}</b><span>${esc(r.p.name)}</span><strong>+${r.points}</strong></li>`).join('')}</ol>
    ${results.length > 8 ? `<p class="bande noire">et ${plural(results.length - 8, 'autre')} dans les points</p>` : ''}</div>`;
  decor?.podium(trio.map(r => ({ color: r.p.color })), trio.map(r => etiquette(r.p, `${r.points} points`))); sons.son('podium'); avancer('Retour à la salle d’attente', showRoom);
}

/* ---------- Commandes du streamer ---------- */
const chat = new TwitchChat({
  onMessage: handleMessage,
  onStatus: (kind, text) => { $('status').dataset.kind = kind; $('status').textContent = text; },
});

$('connect').onsubmit = e => {
  e.preventDefault();
  // Accepte aussi une adresse complète : https://twitch.tv/ma_chaine
  const name = $('channel').value.trim().toLowerCase().replace(/^.*twitch\.tv\//, '').replace(/^[@#]/, '').replace(/[/?].*$/, '');
  if (!/^\w{2,25}$/.test(name)) { $('status').dataset.kind = 'bad'; $('status').textContent = 'Nom de chaîne invalide'; return; }
  $('channel').value = name;
  store.set('channel', name);
  chat.connect(name);
};
$('setup').onsubmit = e => { e.preventDefault(); play(); };
$('toggle').onclick = () => setOpen(!isOpen);
let botCount = 0;
$('bots').onclick = () => {
  for (let i = 0; i < 10; i++) {
    const n = ++botCount;
    // « ~ » est interdit dans un pseudo Twitch : aucun conflit possible.
    players.set('~bot' + n, { login: '~bot' + n, name: 'Robot ' + n, color: COLORS[n % COLORS.length], score: 0, bot: true });
  }
  refreshPlayers();
};
// Une question au milieu de l'écran. Échap prend le premier choix, qui ne casse jamais rien. Le chrono attend.
function demander(titre, texte, ...choix) {
  return new Promise(ok => {
    const boite = $('question'), avant = document.activeElement, finir = i => { suspendu = false; boite.hidden = true; avant?.focus?.(); ok(i); }; suspendu = true; boite.innerHTML = `<div role="alertdialog"><h2 class="bande">${esc(titre)}</h2>${texte ? `<p class="bande">${esc(texte)}</p>` : ''}<div class="choix">${choix.map(c => `<button>${esc(c)}</button>`).join('')}</div></div>`; boite.hidden = false;
    const l = [...boite.querySelectorAll('button')]; l.forEach((b, i) => { b.onclick = () => { sons.son(i ? 'valide' : 'retour'); finir(i); }; b.onpointermove = () => b.focus(); }); l[0].focus();
    boite.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { sons.son('retour'); finir(0); } else if (/^Arrow(Left|Right|Up|Down)$/.test(e.key)) { sons.son('tic'); l[(l.indexOf(document.activeElement) + (/Left|Up/.test(e.key) ? l.length - 1 : 1)) % l.length].focus(); } };
  });
}
async function versLeMenu() { suspendu = true; await rideau.fermer(); location.href = 'course.html#quiz'; }
async function pause() {
  if (!$('question').hidden || $('editor').open) return; sons.son('retour'); const n = await demander('Pause', current ? 'Le chrono attend. Une partie arrêtée ne compte pas dans les participants.' : 'Les joueurs déjà inscrits gardent leur place.', 'Reprendre', ...current ? ['Arrêter la partie'] : [], 'Retour au menu');
  if (current && n === 1) current.abort?.(); else if (n) versLeMenu();
}
$('menu').onclick = pause; const cacher = () => { const f = document.querySelector('footer'); f.hidden = !f.hidden; }; $('hide').onclick = cacher;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('editor').open || !$('question').hidden) return; const saisie = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  if (e.key === 'Escape') { e.preventDefault(); pause(); } else if (e.key.toLowerCase() === 'h' && !saisie) cacher(); else if ((e.key === 'Enter' || e.key === ' ') && e.target === document.body && !e.repeat) { e.preventDefault(); $('go').click(); }
});
$('lobby').onclick = async e => {
  const login = e.target.closest('[data-login]')?.dataset.login, p = players.get(login);
  if (p && await demander(`Retirer ${p.name} ?`, 'Ce joueur ne pourra plus entrer tant que la salle n’est pas vidée.', 'Annuler', 'Retirer') === 1) { players.delete(login); banned.add(login); refreshPlayers(); }
};
$('clear').onclick = async () => { if (!players.size || await demander('Vider la salle ?', 'Tout le monde devra écrire !entrer de nouveau. Les points de la saison sont gardés.', 'Annuler', 'Vider') === 1) { players.clear(); banned.clear(); refreshPlayers(); } };

$('edit').onclick = () => { $('qText').value = questionText; $('useBank').checked = useBank; $('useOnline').checked = useOnline; $('editError').textContent = ''; $('editor').showModal(); };
$('defaults').onclick = () => { $('qText').value = DEFAULT_QUESTIONS; };
$('save').onclick = () => {
  try {
    if (!parseQuestions($('qText').value).length) throw new Error('Il faut au moins une question.');
  } catch (e) { $('editError').textContent = e.message; return; }
  questionText = $('qText').value;
  store.set('questions', questionText);
  useBank = $('useBank').checked; store.set('useBank', useBank);
  useOnline = $('useOnline').checked; store.set('useOnline', useOnline);
  if (useOnline) loadOnline(); else $('onlineStatus').textContent = '';
  $('editor').close();
};

for (const [id, fallback] of [['theme', 'MIX'], ['level', 'MIX'], ['length', 8], ['delay', 20]]) {
  $(id).value = store.get(id, fallback);
  $(id).onchange = () => store.set(id, $(id).value);
}
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => sons.allumer()); if (window.appli) sons.allumer();
addEventListener('pageshow', e => { if (e.persisted) { suspendu = false; rideau.ouvrir(); } });
showRoom();
if (location.hash === '#questions') { $('edit').click(); $('editor').addEventListener('close', versLeMenu, { once: true }); } // ouvert depuis le menu : on y retourne
$('channel').value = store.get('channel', '');
if ($('channel').value) $('connect').requestSubmit();
if (!window.frozen) document.fonts.load('800 20px Grandstander').finally(() => setTimeout(() => rideau.ouvrir(), 350));
