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
let isOpen = false; // ouvert par « Lancer ma salle d'attente », fermé au lancement d'un jeu
let questionText = store.get('questions', DEFAULT_QUESTIONS);
let useBank = store.get('useBank', true);
let useOnline = store.get('useOnline', true);
let wordText = store.get('words', DEFAULT_WORDS);

/* ---------- Joueurs ---------- */
const dot = p => `<i class="dot" style="background:${p.color}"></i>`;
const chip = (p, before = '') => `<span class="chip">${dot(p)}<span>${before}${esc(p.name)}</span></span>`;

function chips(list, max, label = () => '') {
  return `<div class="chips">${list.slice(0, max).map((p, k) => chip(p, label(p, k))).join('')}${list.length > max ? `<span class="chip">+${list.length - max}</span>` : ''}</div>`;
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
    if (players.size) $('notice').textContent = '';
    $('lobby').innerHTML = players.size ? chips([...players.values()].reverse(), 120) : '<p class="lead">Personne pour le moment. Les pseudos apparaîtront ici.</p>';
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

function wait(seconds, label, { until, tick, button = "Passer l'attente" } = {}) {
  const game = current;
  $('timer').classList.remove('manual');
  $('skip').textContent = button;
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

// Attend que le streamer clique : rien n'avance tout seul.
function waitForClick(label, button) {
  return new Promise((resolve, reject) => {
    $('timer').hidden = false;
    $('timer').classList.add('manual');
    $('timerLabel').textContent = label;
    $('skip').textContent = button;
    current.skip = resolve;
    current.abort = () => reject(new Stopped());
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
  $('notice').textContent = '';
  $('stop').disabled = false;
  $('room').hidden = true;
  stage.hidden = false;
  setOpen(false);
  try { showResult(def.title, await def.run()); }
  catch (e) { showRoom(); if (!(e instanceof Stopped)) throw e; }
  finally {
    current = null; onAnswer = null;
    $('timer').hidden = true;
    $('stop').disabled = true;
  }
}

// Limite les rendus quand beaucoup de messages arrivent d'un coup.
function throttled(fn) { let t; return () => { if (!t) t = setTimeout(() => { t = null; if (onAnswer) fn(); }, 120); }; }
const delay = () => Number($('delay').value);
const percent = (n, total) => total ? Math.round(n / total * 100) : 0;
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

async function runQuiz() {
  const list = draftQuestions();
  const totals = new Map();
  for (const [i, item] of list.entries()) {
    const { name: levelName, points } = LEVELS[item.level];
    const options = shuffle(item.all.map((text, k) => ({ text, good: k === 0 })));
    const answers = new Map(); // dans l'ordre d'arrivée
    const seconds = Math.max(item.theme === 'LOGIQUE' ? 35 : 25, delay());
    const head = `<p class="tags"><span class="tag ${item.level.toLowerCase()}">${levelName}, jusqu'à ${points} points</span><span class="tag">${THEMES[item.theme]}</span><span>Question ${i + 1} sur ${list.length}</span></p>`;
    stage.innerHTML = `${head}<p class="lead">Écris A, B, C ou D : seule ta première réponse compte. <b id="answered"></b></p>
      <p class="worth">${[1, 2, 3].map(n => `${ordinal(n)} à trouver : <b>${placePoints(points, n)}</b>`).join(' ')} <span>puis de moins en moins, minimum ${placePoints(points, 99)}</span></p>
      <h2>${esc(item.q)}</h2><div class="answers">${options.map((o, k) =>
        `<div class="answer"><b>${'ABCD'[k]}</b><span>${esc(o.text)}</span></div>`).join('')}</div>`;
    const showCount = () => { $('answered').textContent = `${answers.size} sur ${players.size} ont répondu (${percent(answers.size, players.size)} %).`; };
    showCount();
    // 25 s minimum : Twitch bloque un message identique renvoyé en moins de 30 s.
    await collect(seconds, 'Réponses', (p, text) => {
      const v = pick(text, 'ABCD');
      if (v && !answers.has(p)) { answers.set(p, v); showCount(); }
    }, { until: () => players.size > 0 && answers.size >= players.size, button: 'Voir la réponse' });

    const right = 'ABCD'[options.findIndex(o => o.good)];
    const voters = present([...answers.keys()]);
    const winners = voters.filter(p => answers.get(p) === right);
    const losers = voters.filter(p => answers.get(p) !== right);
    const silent = [...players.values()].filter(p => !answers.has(p));
    const gains = new Map(winners.map((p, k) => [p, placePoints(points, k + 1)]));
    gains.forEach((n, p) => { award(p, n); totals.set(p, (totals.get(p) || 0) + n); });

    const group = (cls, title, people, label) => `<section class="group ${cls}"><h3>${title} : ${people.length}</h3>${chips(people, 18, label)}</section>`;
    const ranked = [...players.values()].sort((x, y) => y.score - x.score).slice(0, 6);
    stage.innerHTML = `${head}<h2 class="small">${esc(item.q)}</h2>
      <div class="answers reveal">${options.map((o, k) => {
        const n = voters.filter(p => answers.get(p) === 'ABCD'[k]).length, pc = percent(n, voters.length);
        return `<div class="answer ${o.good ? 'good' : 'bad'}"><i class="fill" style="width:${pc}%"></i><b>${'ABCD'[k]}</b><span>${esc(o.text)}</span><em>${pc} %</em></div>`;
      }).join('')}</div>
      ${item.why ? `<p class="lead">${esc(item.why)}</p>` : ''}
      <div class="review">
        <div>${group('right', 'Ont juste', winners, (p, k) => `${ordinal(k + 1)} `)}${group('wrong', 'Ont faux', losers)}${silent.length ? group('silent', 'Sans réponse', silent) : ''}</div>
        <section class="group"><h3>Classement</h3><ol class="live">${ranked.map((p, k) =>
          `<li><b>${k + 1}</b>${dot(p)}<span>${esc(p.name)}</span>${gains.has(p) ? `<em>+${gains.get(p)}</em>` : ''}<strong>${p.score}</strong></li>`).join('')}</ol></section>
      </div>`;
    const last = i + 1 === list.length;
    await waitForClick(winners.length ? `Premier à trouver : ${winners[0].name}` : "Personne n'a trouvé", last ? 'Voir le podium' : 'Question suivante');
  }
  const results = [...totals].map(([p, points]) => ({ p, points })).sort((a, b) => b.points - a.points);
  results.paid = true; // les points ont déjà été donnés après chaque question
  return results;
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
  quiz: { title: 'Le quiz', min: 1, run: runQuiz, botMove: () => 'ABCD'[rand(4)], text: 'Culture générale et logique, en facile, moyen ou difficile.', cmd: 'A, B, C ou D' },
  words: { title: 'Mot mélangé', min: 1, run: runWords, botMove: () => rand(12) ? 'euh' : current.word, text: 'Les lettres sont dans le désordre. Le premier à écrire le bon mot gagne.', cmd: 'le mot' },
};

function setOpen(open) {
  isOpen = open;
  $('toggle').textContent = open ? 'Fermer les inscriptions' : 'Ouvrir les inscriptions';
  $('ticketTop').textContent = open ? 'Pour jouer, écris dans le chat' : 'Inscriptions fermées';
  $('ticket').classList.toggle('closed', !open);
  $('roomText').textContent = open ? 'Écris !entrer dans le chat pour participer.' : 'Les inscriptions sont fermées.';
}

function showHome() {
  $('room').hidden = true;
  stage.hidden = false;
  stage.innerHTML = `<div class="home"><h2>Prêts à jouer ?</h2>
    <p class="lead">Ouvre la salle d'attente : le chat pourra alors écrire !entrer pour participer.</p>
    <button id="openRoom" class="primary big">Lancer ma salle d'attente</button></div>`;
  $('openRoom').onclick = showRoom;
}

function showRoom() {
  stage.hidden = true;
  $('room').hidden = false;
  setOpen(true);
  if (useOnline) loadOnline();
}

function showResult(title, results) {
  const { paid } = results;
  results = results.filter(r => players.has(r.p.login));
  if (!paid) results.forEach(r => award(r.p, r.points));
  const n = results.filter(r => r.points === results[0].points).length;
  stage.innerHTML = `<h2>${title} : ${!results.length ? 'personne ne marque' : n > 1 ? `${n} gagnants à égalité` : `victoire de ${esc(results[0].p.name)}`}</h2>
    <ol class="podium">${results.slice(0, 5).map(r => `<li>${dot(r.p)}<span>${esc(r.p.name)}</span><b>+${r.points}</b></li>`).join('')}</ol>
    ${results.length > 5 ? `<p class="lead">Et ${plural(results.length - 5, 'autre')} dans les points.</p>` : ''}
    <div class="row"><button id="back" class="primary">Retour à la salle d'attente</button></div>`;
  $('back').onclick = showRoom;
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
$('gameChoice').insertAdjacentHTML('beforeend', ['quiz', 'floor', 'race', 'words'].map((key, i) =>
  `<label class="pickGame"><input type="radio" name="game" value="${key}" ${i ? '' : 'checked'}><span><b>${GAMES[key].title}</b><span class="about">${GAMES[key].text}</span></span></label>`).join(''));
$('gameChoice').onchange = () => { $('quizSetup').hidden = $('setup').elements.game.value !== 'quiz'; $('notice').textContent = ''; };
$('setup').onsubmit = e => { e.preventDefault(); play($('setup').elements.game.value); };
$('skip').onclick = () => current?.skip?.();
$('stop').onclick = () => current?.abort?.();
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
$('board').onclick = e => {
  const login = e.target.closest('[data-login]')?.dataset.login;
  const p = players.get(login);
  if (p && confirm(`Retirer ${p.name} ? Ce joueur ne pourra plus entrer tant que la liste n'est pas vidée.`)) {
    players.delete(login); banned.add(login); refreshPlayers();
  }
};
$('zero').onclick = () => { if (confirm('Remettre tous les scores à zéro ?')) { players.forEach(p => { p.score = 0; }); refreshPlayers(); } };
$('clear').onclick = () => { if (confirm('Vider la salle d\'attente ? Tous les joueurs et leurs scores seront retirés.')) { players.clear(); banned.clear(); refreshPlayers(); } };

$('edit').onclick = () => { $('qText').value = questionText; $('wText').value = wordText; $('useBank').checked = useBank; $('useOnline').checked = useOnline; $('editError').textContent = ''; $('editor').showModal(); };
$('defaults').onclick = () => { $('qText').value = DEFAULT_QUESTIONS; $('wText').value = DEFAULT_WORDS; };
$('save').onclick = () => {
  try {
    if (!parseQuestions($('qText').value).length || !parseWords($('wText').value).length) throw new Error('Il faut au moins une question et un mot.');
  } catch (e) { $('editError').textContent = e.message; return; }
  questionText = $('qText').value; wordText = $('wText').value;
  store.set('questions', questionText); store.set('words', wordText);
  useBank = $('useBank').checked; store.set('useBank', useBank);
  useOnline = $('useOnline').checked; store.set('useOnline', useOnline);
  if (useOnline) loadOnline(); else $('onlineStatus').textContent = '';
  $('editor').close();
};

for (const [id, fallback] of [['theme', 'MIX'], ['level', 'MIX'], ['length', '8']]) {
  $(id).value = store.get(id, fallback);
  $(id).onchange = () => store.set(id, $(id).value);
}
setOpen(false);
showHome();
refreshPlayers();
$('channel').value = store.get('channel', '');
if ($('channel').value) $('connect').requestSubmit();
