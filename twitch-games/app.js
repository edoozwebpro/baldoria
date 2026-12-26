'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rand = n => Math.floor(Math.random() * n);
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const COLORS = ['#e4572e', '#17777a', '#ffc53d', '#7a4fb5', '#3c91e6', '#5aa845', '#e56b9f', '#8d5b36'];

/* ---------- Sauvegarde ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('kermesse.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('kermesse.' + key, JSON.stringify(value)); } catch { /* stockage indisponible */ } },
};
const players = new Map(store.get('players', []).map(p => [p.login, p]));
const banned = new Set();
let isOpen = true;
let questionText = store.get('questions', DEFAULT_QUESTIONS);
let useBank = store.get('useBank', true);
let wordText = store.get('words', DEFAULT_WORDS);

/* ---------- Joueurs ---------- */
const dot = p => `<i class="dot" style="background:${p.color}"></i>`;
const chip = p => `<span class="chip">${dot(p)}<span>${esc(p.name)}</span></span>`;

function chips(list, max) {
  return `<div class="chips">${list.slice(0, max).map(chip).join('')}${list.length > max ? `<span class="chip">+${list.length - max}</span>` : ''}</div>`;
}

function addPlayer(msg, bot = false) {
  if (!isOpen || banned.has(msg.login) || players.has(msg.login)) return;
  const color = /^#[0-9a-f]{6}$/i.test(msg.color || '') ? msg.color : COLORS[rand(COLORS.length)];
  players.set(msg.login, { login: msg.login, name: msg.name, color, score: 0, bot });
  $('feed').textContent = `${msg.name} entre dans la partie`;
  refreshPlayers();
}

let sideTimer;
function refreshPlayers() {
  clearTimeout(sideTimer);
  sideTimer = setTimeout(() => {
    store.set('players', [...players.values()].filter(p => !p.bot));
    $('count').textContent = plural(players.size, 'joueur');
    const ranked = [...players.values()].sort((a, b) => b.score - a.score);
    $('board').innerHTML = ranked.length
      ? ranked.slice(0, 100).map(p => `<li><button data-login="${esc(p.login)}" title="Retirer ce joueur">${dot(p)}<span class="n">${esc(p.name)}</span><b>${p.score}</b></button></li>`).join('')
      : '<li class="empty">Personne pour le moment.</li>';
  }, 60);
}

function award(p, points) { p.score += points; refreshPlayers(); }

/* ---------- Messages du chat ---------- */
let onAnswer = null; // défini par le jeu en cours : (joueur, texte) => void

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
let current = null;

function wait(seconds, label, { until, tick } = {}) {
  const game = current;
  return new Promise((resolve, reject) => {
    const start = performance.now();
    let skipped = false;
    $('timer').hidden = false;
    $('timerLabel').textContent = label;
    game.skip = () => { skipped = true; step(); };
    game.abort = () => { clearInterval(id); reject(new Stopped()); };
    const step = () => {
      const left = Math.max(0, seconds - (performance.now() - start) / 1000);
      $('timerFill').style.transform = `scaleX(${left / seconds})`;
      $('timerNum').textContent = Math.ceil(left);
      if (tick) tick(left);
      if (left <= 0 || skipped || (until && until())) { clearInterval(id); resolve(); }
    };
    const id = setInterval(step, 100);
    step();
  });
}

async function collect(seconds, label, handler, opts) {
  onAnswer = handler;
  const bots = [...players.values()].filter(p => p.bot).map(p =>
    setTimeout(() => onAnswer === handler && players.has(p.login) && handler(p, current.botMove()), 500 + Math.random() * seconds * 700));
  try { await wait(seconds, label, opts); }
  finally { onAnswer = null; bots.forEach(clearTimeout); }
}

async function play(key) {
  if (current) return;
  const def = GAMES[key];
  if (players.size < def.min) {
    $('notice').textContent = `Il faut au moins ${plural(def.min, 'joueur')} pour lancer ce jeu.`;
    return;
  }
  if (key === 'quiz' && !questionPool($('theme').value).some(x =>
    ['MIX', x.level].includes($('level').value))) {
    $('notice').textContent = 'Aucune question pour ce thème et ce niveau. Ajoutes-en avec « Questions et mots ».';
    return;
  }
  current = { botMove: def.botMove };
  $('skip').disabled = $('stop').disabled = false;
  $('clear').disabled = true;
  try { showResult(def.title, await def.run()); }
  catch (e) { showMenu(); if (!(e instanceof Stopped)) throw e; }
  finally {
    current = null; onAnswer = null;
    $('timer').hidden = true;
    $('skip').disabled = $('stop').disabled = true;
    $('clear').disabled = false;
  }
}

// Limite les rendus quand beaucoup de messages arrivent d'un coup.
function throttled(fn) { let t; return () => { if (!t) t = setTimeout(() => { t = null; if (onAnswer) fn(); }, 120); }; }
const delay = () => Number($('delay').value);
const present = list => list.filter(p => players.has(p.login));

/* ---------- Jeu 1 : Plancher piégé ---------- */
async function runFloor() {
  const zones = [...'ABCDEF'];
  let alive = [...players.values()];
  const where = new Map(alive.map(p => [p, zones[rand(6)]]));

  const draw = (title, fallen = null) => {
    stage.innerHTML = `<h2>${title}</h2><p class="lead">Écris une lettre de A à F pour changer de dalle. Sans réponse, tu restes où tu es. ${plural(alive.length, 'joueur')} encore en jeu.</p>
      <div class="floor">${zones.map(z => {
        const here = alive.filter(p => where.get(p) === z);
        return `<div class="zone ${fallen ? (fallen.includes(z) ? 'fall' : 'safe') : ''}"><b>${z}</b>${chips(here, 12)}</div>`;
      }).join('')}</div>`;
  };

  for (let round = 1; round <= 15 && alive.length > 1; round++) {
    const title = `Manche ${round} : choisis ta dalle`;
    draw(title);
    const redraw = throttled(() => draw(title));
    await collect(delay(), 'Déplacements', (p, text) => {
      const z = pick(text, 'ABCDEF');
      if (z && alive.includes(p)) { where.set(p, z); redraw(); }
    });
    alive = present(alive);
    const fallen = shuffle(zones).slice(0, alive.length > 30 || alive.length <= 3 || round > 5 ? 3 : 2);
    const survivors = alive.filter(p => !fallen.includes(where.get(p)));
    const names = [...fallen].sort().join(', ');
    draw(survivors.length ? `Les dalles ${names} s'effondrent !` : `${names} : tout le monde tombe, on rejoue !`, fallen);
    if (survivors.length) alive = survivors;
    await wait(5, 'Manche suivante');
    alive = present(alive);
  }
  return alive.map(p => ({ p, points: 50 }));
}

/* ---------- Jeu 2 : La course ---------- */
async function runRace() {
  const GOAL = 10;
  let racers = [...players.values()].map(p => ({ p, pos: 0, choice: '1', move: '' }));
  const byPlayer = new Map(racers.map(r => [r.p, r]));

  stage.innerHTML = `<h2 id="raceTitle"></h2>
    <div class="options">
      <div class="option"><b>1</b>Marcher<br>+1 case, à coup sûr</div>
      <div class="option"><b>2</b>Courir<br>+2 cases, 7 chances sur 10</div>
      <div class="option"><b>3</b>Sauter<br>+4 cases ou −1, 45 % de réussite</div>
    </div>
    <p class="lead">Écris 1, 2 ou 3. Sans réponse, ton dernier choix est rejoué. <span id="raceCount"></span></p><div class="lanes" id="lanes"></div>`;

  const draw = title => {
    $('raceTitle').textContent = title;
    $('raceCount').textContent = racers.length > 10 ? `Les 10 premiers sur ${racers.length} :` : '';
    const top = [...racers].sort((a, b) => b.pos - a.pos).slice(0, 10);
    // On garde les couloirs existants pour que les pions glissent.
    const old = new Map([...$('lanes').children].map(el => [el.dataset.login, el]));
    $('lanes').replaceChildren(...top.map(r => {
      let el = old.get(r.p.login);
      if (!el) {
        el = document.createElement('div');
        el.className = 'lane'; el.dataset.login = r.p.login;
        el.innerHTML = `${chip(r.p)}<div class="road"><i style="background:${r.p.color};left:0"></i></div><span class="move"></span>`;
      }
      return el;
    }));
    void $('lanes').offsetWidth;
    top.forEach((r, i) => {
      const el = $('lanes').children[i];
      el.classList.toggle('lead1', r.pos > 0 && r.pos === top[0].pos);
      el.querySelector('.road i').style.left = Math.min(100, r.pos / GOAL * 100) + '%';
      el.querySelector('.move').textContent = r.move;
    });
  };

  for (let turn = 1; ; turn++) {
    racers.forEach(r => { r.move = ''; });
    draw(`Tour ${turn} : à toi de jouer`);
    await collect(delay(), 'Choix', (p, text) => {
      const c = pick(text, '123'); const r = byPlayer.get(p);
      if (c && r) r.choice = c;
    });
    racers = racers.filter(r => players.has(r.p.login));
    if (!racers.length) return [];
    for (const r of racers) {
      const luck = Math.random();
      const step = r.choice === '1' ? 1 : r.choice === '2' ? (luck < .7 ? 2 : 0) : (luck < .45 ? 4 : -1);
      r.pos = Math.max(0, r.pos + step);
      r.move = step > 0 ? `avance de ${step}` : step < 0 ? 'tombe !' : 'trébuche';
    }
    const best = Math.max(...racers.map(r => r.pos));
    draw(best >= GOAL ? "Ligne d'arrivée franchie !" : `Tour ${turn} : résultat`);
    await wait(5, best >= GOAL ? 'Résultats' : 'Tour suivant');
    if (best >= GOAL) {
      const places = [...new Set(racers.map(r => r.pos))].sort((a, b) => b - a);
      return racers.map(r => ({ p: r.p, points: [50, 30, 15][places.indexOf(r.pos)] || 0 }))
        .filter(r => r.points).sort((a, b) => b.points - a.points);
    }
  }
}

/* ---------- Jeu 3 : Quiz ---------- */
const LEVELS = { FACILE: { name: 'Facile', points: 10 }, MOYEN: { name: 'Moyen', points: 15 }, DIFFICILE: { name: 'Difficile', points: 20 } };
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

// Tout ce qui peut sortir pour le thème choisi : tes questions, puis la réserve de bank.js.
function questionPool(theme) {
  const all = [...parseQuestions(questionText), ...(useBank ? [...bankQuestions(), ...logicQuestions()] : [])];
  const unique = [...new Map(all.reverse().map(x => [x.q, x])).values()]; // en cas de doublon, ta version gagne
  return unique.filter(x => theme === 'MIX' || x.theme === theme);
}

// Les questions déjà posées sont retenues d'un live à l'autre.
let asked = new Set(store.get('asked', []));

function draftQuestions() {
  const level = $('level').value, total = Number($('length').value);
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
      const weights = kinds.map(k => (k ? 1 : 6) / (1 + (k ? 4 : 1) * (used[k] || 0)));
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
  const third = Math.ceil(total * 3 / 8);
  const list = level === 'MIX' ? [...take('FACILE', third), ...take('MOYEN', third), ...take('DIFFICILE', total - 2 * third)] : take(level, total);
  asked = new Set([...asked].slice(-5000));
  store.set('asked', [...asked]);
  return list;
}

async function runQuiz() {
  const list = draftQuestions();
  const totals = new Map();
  for (const [i, item] of list.entries()) {
    const { name: levelName, points } = LEVELS[item.level];
    const options = shuffle(item.all.map((text, k) => ({ text, good: k === 0 })));
    const answers = new Map();
    const draw = reveal => {
      const counts = [0, 0, 0, 0];
      answers.forEach(v => counts['ABCD'.indexOf(v)]++);
      stage.innerHTML = `<p class="tags"><span class="tag ${item.level.toLowerCase()}">${levelName}, ${points} points</span><span class="tag">${THEMES[item.theme]}</span><span>Question ${i + 1} sur ${list.length}</span></p>
        <p class="lead">Écris A, B, C ou D : ta première réponse compte. ${answers.size} sur ${players.size} ont répondu.</p>
        <h2>${esc(item.q)}</h2><div class="answers">${options.map((o, k) =>
          `<div class="answer ${reveal ? (o.good ? 'good' : 'bad') : ''}"><b>${'ABCD'[k]}</b><span>${esc(o.text)}</span>${reveal ? `<em>${counts[k]} vote${counts[k] > 1 ? 's' : ''}</em>` : ''}</div>`).join('')}</div>
        <p class="lead" id="quizFirst"></p>`;
    };
    draw(false);
    const redraw = throttled(() => draw(false));
    // 25 s minimum : Twitch bloque un message identique renvoyé en moins de 30 s.
    await collect(Math.max(item.theme === 'LOGIQUE' ? 35 : 25, delay()), 'Réponses', (p, text) => {
      const v = pick(text, 'ABCD');
      if (v && !answers.has(p)) { answers.set(p, v); redraw(); }
    }, { until: () => players.size > 0 && answers.size >= players.size });
    draw(true);
    const right = 'ABCD'[options.findIndex(o => o.good)];
    const winners = present([...answers].filter(([, v]) => v === right).map(([p]) => p));
    winners.forEach((p, k) => totals.set(p, (totals.get(p) || 0) + points + (k === 0 ? 5 : 0)));
    $('quizFirst').textContent = winners.length
      ? `${plural(winners.length, 'bonne')} réponse${winners.length > 1 ? 's' : ''}. Bonus de rapidité pour ${winners[0].name}.`
      : 'Personne n\'a trouvé.';
    if (item.why) $('quizFirst').textContent += ' ' + item.why;
    await wait(item.why ? 10 : 7, i + 1 < list.length ? 'Question suivante' : 'Résultats');
  }
  return [...totals].map(([p, points]) => ({ p, points })).sort((a, b) => b.points - a.points);
}

/* ---------- Jeu 4 : Mot mélangé ---------- */
function parseWords(text) {
  return text.split('\n').map(plain).filter(Boolean).map(w => {
    if (!/^[A-Z]{4,14}$/.test(w) || new Set(w).size < 2) throw new Error(`Mot « ${w} » : 4 à 14 lettres, sans espace ni tiret`);
    return w;
  });
}

async function runWords() {
  const list = shuffle(parseWords(wordText)).slice(0, 6);
  const totals = new Map();
  for (const [i, word] of list.entries()) {
    let mixed; do mixed = shuffle(word).join(''); while (mixed === word);
    current.word = word;
    let winner = null, shown = -1;
    const seconds = delay() * 2;
    stage.innerHTML = `<p class="lead">Mot ${i + 1} sur ${list.length}. Le premier qui l'écrit dans le chat gagne 20 points.</p><h2 id="wordTitle">Quel est ce mot ?</h2>
      <div class="letters">${[...mixed].map(l => `<span>${l}</span>`).join('')}</div><div class="letters" id="hints"></div>`;
    const hints = n => { $('hints').innerHTML = [...word].map((l, k) => k < n ? `<span class="hint">${l}</span>` : '<span class="blank">?</span>').join(''); };
    await collect(seconds, 'Cherchez', (p, text) => {
      if (!winner && plain(text).replace(/^!/, '') === word) winner = p;
    }, {
      until: () => winner,
      tick: left => {
        const n = Math.floor((1 - left / seconds) * Math.ceil(word.length * .7));
        if (n !== shown) { shown = n; hints(n); }
      },
    });
    hints(word.length);
    $('wordTitle').textContent = winner ? `${winner.name} a trouvé !` : 'Personne n\'a trouvé…';
    if (winner) totals.set(winner, (totals.get(winner) || 0) + 20);
    await wait(6, i + 1 < list.length ? 'Mot suivant' : 'Résultats');
  }
  return [...totals].map(([p, points]) => ({ p, points })).sort((a, b) => b.points - a.points);
}

/* ---------- Écrans ---------- */
const GAMES = {
  floor: { title: 'Plancher piégé', min: 2, run: runFloor, botMove: () => 'ABCDEF'[rand(6)], text: 'Choisis une dalle et prie. À chaque manche, certaines s\'effondrent. Le dernier debout gagne.', cmd: 'A à F' },
  race: { title: 'La course', min: 2, run: runRace, botMove: () => '123'[rand(3)], text: 'Marcher, courir ou sauter : plus tu prends de risques, plus tu avances… ou tu tombes.', cmd: '1, 2 ou 3' },
  quiz: { title: 'Le quiz', min: 1, run: runQuiz, botMove: () => 'ABCD'[rand(4)], text: 'Culture générale et logique, en facile, moyen ou difficile. Règle le thème et le niveau en bas de l\'écran.', cmd: 'A, B, C ou D' },
  words: { title: 'Mot mélangé', min: 1, run: runWords, botMove: () => rand(12) ? 'euh' : current.word, text: 'Les lettres sont dans le désordre. Le premier à écrire le bon mot gagne.', cmd: 'le mot' },
};

function showMenu() {
  stage.innerHTML = `<h2>À quoi on joue ?</h2><p id="notice" class="lead" role="status">Attends que le chat soit entré, puis lance un jeu.</p>
    <div class="games">${Object.entries(GAMES).map(([key, g]) =>
      `<button class="game" data-game="${key}"><h3>${g.title}</h3><span>${g.text}</span><kbd>Le chat écrit ${g.cmd}</kbd></button>`).join('')}</div>`;
}

function showResult(title, results) {
  results = results.filter(r => players.has(r.p.login));
  results.forEach(r => award(r.p, r.points));
  const n = results.filter(r => r.points === results[0].points).length;
  stage.innerHTML = `<h2>${title} : ${!results.length ? 'personne ne marque' : n > 1 ? `${n} gagnants à égalité` : `victoire de ${esc(results[0].p.name)}`}</h2>
    <ol class="podium">${results.slice(0, 5).map(r => `<li>${dot(r.p)}<span>${esc(r.p.name)}</span><b>+${r.points}</b></li>`).join('')}</ol>
    ${results.length > 5 ? `<p class="lead">Et ${plural(results.length - 5, 'autre')} dans les points.</p>` : ''}
    <div class="row"><button id="back">Choisir un autre jeu</button></div>`;
  $('back').onclick = showMenu;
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
stage.addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (b) play(b.dataset.game); });
$('skip').onclick = () => current?.skip?.();
$('stop').onclick = () => current?.abort?.();
$('toggle').onclick = () => {
  isOpen = !isOpen;
  $('toggle').textContent = isOpen ? 'Fermer les inscriptions' : 'Ouvrir les inscriptions';
  $('ticketTop').textContent = isOpen ? 'Pour jouer, écris dans le chat' : 'Inscriptions fermées';
  $('ticket').classList.toggle('closed', !isOpen);
};
let botCount = 0;
$('bots').onclick = () => {
  for (let i = 0; i < 10; i++) {
    const n = ++botCount;
    // « ~ » est interdit dans un pseudo Twitch : aucun conflit possible.
    players.set('~bot' + n, { login: '~bot' + n, name: 'Robot ' + n, color: COLORS[n % COLORS.length], score: 0, bot: true });
  }
  refreshPlayers();
};
$('board').onclick = e => {
  const login = e.target.closest('[data-login]')?.dataset.login;
  const p = players.get(login);
  if (p && confirm(`Retirer ${p.name} ? Ce joueur ne pourra plus entrer tant que la liste n'est pas vidée.`)) {
    players.delete(login); banned.add(login); refreshPlayers();
  }
};
$('zero').onclick = () => { if (confirm('Remettre tous les scores à zéro ?')) { players.forEach(p => { p.score = 0; }); refreshPlayers(); } };
$('clear').onclick = () => { if (confirm('Retirer tous les joueurs et leurs scores ?')) { players.clear(); banned.clear(); refreshPlayers(); } };

$('edit').onclick = () => { $('qText').value = questionText; $('wText').value = wordText; $('useBank').checked = useBank; $('editError').textContent = ''; $('editor').showModal(); };
$('defaults').onclick = () => { $('qText').value = DEFAULT_QUESTIONS; $('wText').value = DEFAULT_WORDS; };
$('save').onclick = () => {
  try {
    if (!parseQuestions($('qText').value).length || !parseWords($('wText').value).length) throw new Error('Il faut au moins une question et un mot.');
  } catch (e) { $('editError').textContent = e.message; return; }
  questionText = $('qText').value; wordText = $('wText').value;
  store.set('questions', questionText); store.set('words', wordText);
  useBank = $('useBank').checked; store.set('useBank', useBank);
  $('editor').close();
};

for (const [id, fallback] of [['theme', 'MIX'], ['level', 'MIX'], ['length', '8']]) {
  $(id).value = store.get(id, fallback);
  $(id).onchange = () => store.set(id, $(id).value);
}
showMenu();
refreshPlayers();
$('channel').value = store.get('channel', '');
if ($('channel').value) $('connect').requestSubmit();
