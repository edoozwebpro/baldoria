// Les règles de la course : qui court, saute, tombe, et les événements surprises.
// Chacun court tout seul et cherche son chemin (cerveau.js) ; ses réflexes sont tirés au sort à chaque obstacle, les chances sont égales.
import { C, HALF, LANES, DOOR_COUNT, TILE, doorX, gapAt, iceAt, windAt, tileAt, openAt, cellOf, supported, HAMMER, hammerAt, gloveAt, pressAt, gustAt, forkAt, pente, WALL, WAY, melanger, animer } from './circuits.js';
import { savoir, attentif, voit, chemin } from './cerveau.js';

const { min, max, abs, sin, cos, hypot, sign, floor, ceil } = Math;
export const rnd = (a, b) => a + Math.random() * (b - a);
const chance = p => Math.random() < p, clamp = (v, a, b) => max(a, min(b, v)), pick = l => l[Math.floor(Math.random() * l.length)];
const G = 38, JUMP = 15, EDGE = HALF - 1.4, BALL = 2.8;
// Les surprises communes à tous les circuits, celle de chaque circuit, et ce qu'on annonce deux secondes avant.
const COMMON = ['turbo', 'ballons', 'geant', 'lune', 'vent', 'cadeaux', 'echange', 'bananes'];
export const SPECIAL = { ville: 'defile', volcan: 'eruption', banquise: 'avalanche', ocean: 'requin', manoir: 'fantome', espace: 'trounoir', jungle: 'rocher', bonbons: 'gommes', farwest: 'train', cuisine: 'lait', tokyo: 'kaiju' };
const ANNONCES = { turbo: 'Les derniers s’énervent…', ballons: 'Levez la tête…', geant: 'Quelqu’un grandit…', lune: 'Vous vous sentez légers ?', vent: 'Le vent se lève…', cadeaux: 'Un colis arrive…', echange: 'Ça va changer de place…', bananes: 'Quelqu’un a mangé des bananes…', defile: 'Une fanfare approche…', eruption: 'Le volcan gronde…', avalanche: 'La montagne craque…', requin: 'Un aileron au loin…', fantome: 'Quelqu’un vous regarde…', trounoir: 'L’espace se déforme…', rocher: 'Le temple se réveille…', gommes: 'La machine à bulles chauffe…', train: 'Tchou tchou…', lait: 'Quelqu’un a renversé la bouteille…', kaiju: 'Le sol tremble…' };
export const TITRES = { turbo: 'Turbo des derniers', ballons: 'Pluie de ballons', geant: 'Un chat géant', lune: 'Gravité lunaire', vent: 'Bourrasque', cadeaux: 'Boosts gratuits', echange: 'Échange de places', bananes: 'Peaux de banane', defile: 'Défilé de chars', eruption: 'Éruption', avalanche: 'Avalanche', requin: 'Requins', fantome: 'Fantôme', trounoir: 'Trou noir', rocher: 'La boule du temple', gommes: 'Bulles de chewing-gum', train: 'Le train', lait: 'Raz de marée de lait', kaiju: 'Chat-Zilla' };
// Le chat : chacun a une action toutes les 30 secondes. Un vote dure 18 secondes à l'écran, plus 5 pour ceux qui voient le live en retard.
export const RECHARGE = 30, VOTE = 18, CHOIX = 12, RETARD = 5, PORTEE = 24, SOUTIEN = .5, MAX_SOUTIEN = 4;
export const MAX_BOOST = 10, LIGNE_DROITE = 130, ENTRE_CHOIX = 60; // secondes de boost payées par joueur et par course ; aucun avantage payé dans la dernière ligne droite ; un événement choisi par minute

export class Race {
  constructor(hooks) { this.hooks = hooks; this.runners = []; this.running = false; }

  reset() {
    this.time = 0; this.running = false; this.finished = 0; this.closing = null; this.nextEvent = rnd(9, 13); this.lastEvent = '';
    this.fx = { wind: 0, dir: 1, moon: 0 }; this.meteors = []; this.props = []; this.coming = null; this.vote = null; this.dernierChoix = -99; this.auTour = 'vote'; this.mesures = {}; this.cause = ''; this.actions = { grab: 0, attrapes: 0, bouclier: 0, soutiens: 0, votes: 0 }; if (this.interactif) this.nextEvent = 5; for (const r of this.runners) this.neuf(r); melanger();
    this.features = [
      ...C.forks.map(g => this.fork(g)),
      
      ...C.gaps.map(g => g.jump ? this.trampoline(g) : this.gap(g)), ...C.spinners.map(s => this.spinner(s)), ...C.hammers.map(h => this.hammer(h)), ...C.walls.map(w => this.wall(w)),
      ...C.hills.map(h => this.hill(h)), ...C.bumpers.map(b => this.bumper(b)), ...C.rollers.map(z => this.roller(z)),
      ...C.gloves.map(g => this.glove(g)), ...C.tiles.map(z => this.tile(z)), ...C.presses.map(p => this.press(p)),
      ...C.winds.map(z => ({ genre: 'vent', s: z.a, end: z.b, from: 12, plan: (r, p) => { p.x = attentif(r, 'vent') ? 0 : rnd(12, 15) * (chance(.5) ? 1 : -1); r.ligne = p.x || rnd(-6, 6); }, act: (r, p) => { if (p.x) { r.tx = p.x; r.guide = 1; } } })),
    ].sort((a, b) => a.s - b.s);
    for (const f of this.features) f.way ||= 0;
  }

  add(info) {
    const i = this.runners.length, r = { ...info, s: -5 - Math.floor(i / 10) * 4, x: ((i % 10) - 4.5) * 3 + rnd(-.4, .4), y: rnd(14, 20), vs: 0, vx: 0, vy: 0, mode: 'air', scale: 1, giant: 0, boost: 0, help: 0, falls: 0, plans: new Map(), wobble: rnd(0, 99), immune: 0, place: 0, lastHit: 0 }; this.neuf(r);
    r.tx = r.x; r.base = rnd(12.2, 12.8); this.runners.push(r); this.hooks.anim(r, 'tombe'); return r;
  }
  neuf(r) { // chacun a son caractère : les mêmes réglages appris, un peu plus prudent ou un peu plus fonceur
    Object.assign(r, { vu: new Map(), envie: new Map(), savoir: Object.fromEntries(Object.entries(savoir).map(([k, v]) => [k, v * rnd(.94, 1.06)])), ligne: r.x, changer: rnd(3, 8), nav: rnd(0, .2), jalon: null, recharge: rnd(8, 10), prise: 0, tire: 0, bouclier: 0, soutien: 0, offert: 0, consomme: 0, geantDu: 0, geantPris: 0, turbo: false });
  }
  remove(r) { this.runners.splice(this.runners.indexOf(r), 1); }

  start() {
    this.running = true;
    for (const r of this.runners) { r.mode = 'run'; r.y = 0; r.delay = rnd(0, .45); this.hooks.anim(r, 'course'); }
  }
  get order() { return [...this.runners].sort((a, b) => (a.place || 1e9) - (b.place || 1e9) || b.s - a.s); }

  // Boost payé (sub, bits), limité pour que tout le monde garde ses chances. Il se met en pause pendant une chute et s'arrête avant la dernière ligne droite :
  // ce qui n'a pas servi reste à la personne pour la course suivante (soutien.js). Renvoie les secondes acceptées.
  gift(r, seconds) { const given = clamp(seconds, 0, MAX_BOOST - r.consomme - r.offert); r.offert += given; return given; }
  boost(r, seconds) { r.boost = max(0, r.boost) + seconds; }

  jump(r) { if (r.mode !== 'run') return; r.mode = 'air'; r.vy = JUMP * (this.fx.moon > 0 ? .85 : C.gravite < 1 ? .8 : 1); r.y = .01; this.hooks.anim(r, 'vol'); }
  hit(r, vx, vs, vy = 9) {
    if (r.immune > 0 || r.giant > 0 || r.place || !['run', 'air'].includes(r.mode)) return false;
    if (r.bouclier > 0) { r.bouclier = 0; r.immune = 1.2; this.hooks.son('bulle', r); this.hooks.dust(r); return false; } // le bouclier encaisse un choc, puis il éclate
    this.compte(this.cause, 'f');
    Object.assign(r, { mode: 'down', down: 2.3, y: max(r.y, .01), vx, vs, vy, boost: 0 }); r.falls++;
    this.hooks.anim(r, 'chute'); this.hooks.hit(r); return true;
  }

  // Les mesures : combien de coureurs passent chaque piège (n), et combien y tombent (f)
  compte(genre, k) { const m = this.mesures[genre || 'autre'] ||= { n: 0, f: 0 }; m[k]++; }
  proches(r) { const l = this.voisins || [], i = l.indexOf(r); return i < 0 ? [] : l.slice(i + 1, i + 9); }

  /* ---------- Obstacles : plan() = décision en arrivant, act() = à chaque instant ---------- */
  gap(g) {
    const genre = g.bridges ? 'passerelles' : 'trous'; return {
      genre, objet: g, s: g.a, end: g.b, from: g.bridges ? 44 : 26,
      plan: (r, p) => {
        if (g.bridges) { const [c, w] = chance(.62) ? g.bridges[1] : pick([g.bridges[0], g.bridges[2]]); p.c = c; p.w = w; p.ok = attentif(r, genre); p.x = c + rnd(-.5, .5) * w; }
        else { p.ok = attentif(r, genre); p.d = p.ok ? r.savoir.appel + rnd(0, 1.2) : chance(.5) ? -1 : rnd(4.5, 6); }
      },
      act: (r, p) => {
        const d = g.a - r.s;
        if (g.bridges) { if (r.guide && d > 8) return; r.tx = p.x; r.guide = 1; if (p.ok && d > 0 && d < 7 && abs(r.x - p.c) > p.w * .7) r.limit = d < 2 ? 0 : 5; }
        else if (d > 0 && d < p.d) { if (p.ok) r.vs = max(r.vs, 13.5); this.jump(r); }
      },
    };
  }
  spinner(o) {
    const near = (x, s, angle) => { const dx = x - o.x, ds = s - o.s; return hypot(dx, ds) < o.r + .9 ? abs(dx * cos(angle) - ds * sin(angle)) : 99; };
    return {
      genre: 'moulins', objet: o, way: o.way, s: o.s - o.r - 1, end: o.s + o.r + 1, from: 14, plan: r => { r.ligne = rnd(-EDGE, EDGE); },
      act: (r, p) => {
        const w = o.w * o.dir, d = near(r.x, r.s, o.angle);
        if (d < 1.35 && r.y < 1.9) { const dx = r.x - o.x, ds = r.s - o.s; this.hit(r, clamp(ds * w * .9, -13, 13), clamp(-dx * w * .9, -13, 6) - 2, 10); return; }
        if (r.y === 0 && near(r.x + r.vx * r.savoir.barre, r.s + r.vs * r.savoir.barre, o.angle + w * r.savoir.barre) < 1.6 && !p.wait) { p.wait = .5; if (attentif(r, 'moulins')) this.jump(r); }
        if (p.wait) p.wait = max(0, p.wait - this.dt);
      },
    };
  }
  hammer(h) {
    return {
      genre: 'marteaux', objet: h, s: h.s - 2, end: h.s + 2.5, from: 13, plan: (r, p) => { p.sharp = voit(r, h, 'marteaux'); if (chance(.5)) r.ligne = rnd(-EDGE, EDGE); },
      act: (r, p) => {
        const now = hammerAt(h, this.time), d = h.s - r.s;
        if (abs(d) < 2.7 && hypot(r.x - now.x, r.y + 2.6 - now.y) < HAMMER.radius + 1.5) return this.hit(r, sign(hammerAt(h, this.time + .05).x - now.x) * 15, -3, 9);
        if (p.sharp && d > 3 && d < r.savoir.recul) { const t = (d + 1) / 12, a = hammerAt(h, this.time + t), b = hammerAt(h, this.time + t * .5); if (min(abs(a.x - r.x), abs(b.x - r.x)) < r.savoir.marteau) r.limit = 1; }
      },
    };
  }
  wall(w) {
    const choose = (r, p) => {
      const open = w.doors.map((d, i) => i).filter(i => w.doors[i].opening), left = w.doors.map((d, i) => i).filter(i => !w.doors[i].known);
      const list = open.length && chance(.75) ? open : left, near = list.sort((a, b) => abs(doorX(a) - r.x) - abs(doorX(b) - r.x)).slice(0, 3);
      p.door = pick(near); p.x = doorX(p.door) + rnd(-.8, .8);
    };
    return {
      genre: 'portes', objet: w, s: w.s, end: w.s + 1.5, from: 17, plan: choose,
      act: (r, p) => {
        const d = w.s - r.s; if (d > 8 && (r.guide || gapAt(r.s))) return; r.tx = p.x; r.guide = 1; // chaque obstacle son tour : on finit celui d'avant
        if (d < 0) return;
        const aligned = abs(r.x - doorX(p.door)) < 1.5; if (d < 4 && !aligned) r.limit = d < 2.2 ? 0 : 4;
        if (d > 1.5) return;
        const i = clamp(Math.floor((r.x + HALF) / (HALF * 2 / DOOR_COUNT)), 0, DOOR_COUNT - 1), door = w.doors[i];
        if (door.real || r.giant > 0) { door.opening = true; return; }
        this.hooks.son('porte', r); door.shake = 1; door.known = true; r.s = w.s - 1.6; choose(r, p);
        if (!this.hit(r, rnd(-3, 3), -8, 7)) r.vs = -5;
      },
    };
  }
  hill(h) { return { genre: 'montee', s: h.a, end: h.b, from: 4, plan() {} }; }

  bumper(b) { // champignon : on rebondit dessus sans tomber
    return {
      way: b.way, s: b.s - 3, end: b.s + 3, from: 0, plan() {},
      act: (r, p) => {
        const dx = r.x - b.x, ds = r.s - b.s, d = hypot(dx, ds) || .01;
        if (d < b.r + 1.4 && r.y < 3.2) { b.flash = 1; if (r.giant > 0) return; Object.assign(r, { mode: 'air', vy: 9, y: max(r.y, .01), vs: ds / d * 11, vx: dx / d * 13 }); this.hooks.son('boing', r); r.vu.set(b, true); this.hooks.anim(r, 'vol'); this.hooks.dust(r); return; }
      },
    };
  }
  roller(z) { // barres qui roulent vers les coureurs : il faut sauter au bon moment
    return {
      genre: 'barres', objet: z, s: z.a, end: z.b, from: 3, plan: (r, p) => { p.seen = new Map(); r.ligne = rnd(-EDGE, EDGE); },
      act: (r, p) => {
        for (const b of z.bars) {
          const d = b.s - r.s; if (d < -1.5 || d > 9) continue;
          if (abs(d) < 1.2 && r.y < 1.5) { this.hit(r, rnd(-3, 3), -9, 9); return; }
          if (!p.seen.has(b)) p.seen.set(b, attentif(r, 'barres') ? r.savoir.rouleau : .05);
          if (d > 0 && r.mode === 'run' && (d - 1.2) / (r.vs + b.v) < p.seen.get(b)) this.jump(r);
        }
      },
    };
  }
  glove(g) {
    return {
      genre: 'gants', objet: g, way: g.way, s: g.s - 2, end: g.s + 3, from: 11, plan() {},
      act: r => {
        const x = gloveAt(g, this.time); if (abs(r.s - g.s) > 2.9 || r.y > 5.5 || g.side * x > HALF - 1 || g.side * r.x < g.side * x - 3.4) return;
        if (gloveAt(g, this.time + .03) * g.side < x * g.side - .01) this.hit(r, -g.side * 17, -2, 10); else r.limit = min(r.limit, 5);
      },
    };
  }
  tile(z) { // dalles qui tombent peu après qu'on a marché dessus : le chemin contourne les trous, un saut rattrape les erreurs
    const width = HALF * 2 / TILE.cols, solid = (s, x) => { const c = cellOf(z, s, x); return !c || c.t < .3; };
    return {
      genre: 'dalles', objet: z, s: z.a, end: z.b, from: 8, plan: r => { r.ligne = -HALF + (Math.floor(rnd(0, TILE.cols)) + .5) * width; },
      act: r => {
        const row = Math.floor((r.s + 5 - z.a) / TILE.size); if (r.mode !== 'run' || !r.vu.get(z) || row < 0 || row >= TILE.rows) return;
        const ahead = z.a + (row + .5) * TILE.size; if (ahead > r.s && ahead - TILE.size / 2 - r.s < 1.2 && !solid(ahead, r.x + r.vx * .15)) this.jump(r);
      },
    };
  }
  press(q) {
    return {
      genre: 'presses', objet: q, way: q.way, s: q.s - 4, end: q.s + 4, from: 9, plan: (r, p) => { p.sharp = voit(r, q, 'presses'); },
      act: (r, p) => {
        const d = q.s - r.s; if (abs(r.x - q.x) > 5.4) return;
        const now = pressAt(q, this.time);
        if (abs(d) < 3.9) { if (now < 3.4 && r.y < 4 && this.hit(r, 0, -1, 0)) r.flat = 1.7; return; }
        if (p.sharp && d > 3.9 && d < 8) { for (let t = (d - 3.9) / 12; t < (d + 4.5) / 11; t += .12) if (pressAt(q, this.time + t) < r.savoir.presse) { r.limit = d < 5 ? 0 : 3; break; } }
      },
    };
  }
  trampoline(g) {
    return {
      genre: 'tremplin', objet: g, s: g.a - 1, end: g.a + 3, from: 13, plan: (r, p) => { p.ok = attentif(r, 'tremplin'); p.x = [-11, 0, 11][clamp(Math.round(r.x / 11) + 1, 0, 2)] + rnd(-1.5, 1.5); },
      act: (r, p) => {
        r.tx = p.x; r.guide = 1; if (r.s < g.a - 3.4 || r.mode !== 'run') return;
        const end = p.ok ? g.b + rnd(3, 9) : g.b - rnd(4, 9), time = (end - r.s) / 25; Object.assign(r, { mode: 'fly', fly: { t: 0, time, from: r.s, to: end, h: 17 }, vs: 25, vx: 0 });
        this.hooks.son('ressort', r); g.bounce = 1; this.hooks.anim(r, 'vol'); this.hooks.dust(r);
      },
    };
  }

  /* ---------- La fourche : chacun part d'un côté au hasard ---------- */
  fork(g) {
    return {
      s: g.a, end: g.a + 1, from: 42, plan: (r, p) => { p.way = chance(.5) ? 1 : -1; p.x = p.way * rnd(5, 14); },
      act: (r, p) => { const d = g.a - r.s; if (r.guide && d > 8 || gapAt(r.s)) return; r.tx = r.ligne = p.x; r.guide = 1; // d'abord finir la passerelle
        if (d > 0 && d < 8 && r.x * p.way < WALL) r.limit = d < 2 ? 1 : 6; },
    };
  }

  /* ---------- Événements surprises : une annonce, puis l'événement deux secondes après ---------- */
  event(name) {
    if (this.coming || this.vote?.fini) return; const alive = this.alive(), lead = alive[0]; if (!lead) return;
    const near = (r, m) => C.forks.some(g => r.s > g.a - m && r.s < g.b + 10), special = SPECIAL[C.def.id], keys = COMMON.filter(k => k !== this.lastEvent && !this.vote?.choix.includes(k) && this.possible(k, alive));
    if (special !== this.lastEvent && !this.vote && !near(lead, 70) && lead.s < C.LENGTH - 90) keys.push(special, special, special); // l'événement du circuit revient plus souvent
    const key = COMMON.includes(name) || name === special ? name : pick(keys); if (!key) return;
    this.annonce(key);
  }
  annonce(key) { this.lastEvent = key; this.coming = { key, t: 2 }; this.hooks.warn(key, ANNONCES[key]); }

  /* ---------- Le chat vote pour le prochain événement ---------- */
  ouvrirVote(alive, pour) { // « pour » : une seule personne choisit
    const special = SPECIAL[C.def.id], autres = COMMON.filter(k => k !== this.lastEvent && k !== 'echange' && this.possible(k, alive)).sort(() => Math.random() - .5), choix = [special, ...autres.slice(0, 2)].sort(() => Math.random() - .5);
    this.vote = { choix, t: pour ? CHOIX : VOTE, voix: new Map(), total: [0, 0, 0], pour }; if (pour) this.dernierChoix = this.time; this.hooks.vote('ouvert', this.vote);
  }
  voter(login, i) { // on peut changer d'avis
    const v = this.vote; if (!v || v.fini || !v.choix[i] || v.pour && v.pour.login !== login) return false; if (v.pour) v.t = min(v.t, 2 - RETARD); const avant = v.voix.get(login); if (avant === i) return false;
    if (avant !== undefined) v.total[avant]--; else this.actions.votes++; v.voix.set(login, i); v.total[i]++; return true;
  }
  suivreVote(dt, lead) {
    const v = this.vote; v.t -= dt; if (v.t > -RETARD) return;
    if (!v.fini) { const top = max(...v.total); v.gagnant = pick([0, 1, 2].filter(i => v.total[i] === top)); v.fini = true; this.hooks.vote('fini', v); }
    const key = v.choix[v.gagnant], loin = v.t < -RETARD - 7, gene = key === SPECIAL[C.def.id] && C.forks.some(g => lead.s > g.a - 70 && lead.s < g.b + 10); if (this.coming || gene && !loin) return; // on attend la sortie de la fourche
    this.vote = null; this.annonce(gene ? 'ballons' : key); this.nextEvent = this.time + rnd(6, 8);
  }

  /* ---------- Les commandes du chat : une action toutes les 30 secondes ---------- */
  devant(r) { // le coureur le plus proche devant soi
    let best = null, d = PORTEE; for (const o of this.runners) { const ds = o.s - r.s; if (o === r || o.place || !['run', 'air', 'down'].includes(o.mode) || ds < 1 || ds > PORTEE || o.way * r.way < 0) continue; const k = ds + abs(o.x - r.x) * .5; if (k < d + 8 && ds < d) { best = o; d = ds; } } return best;
  }
  action(r) { return this.running && !r.place && ['run', 'air', 'down'].includes(r.mode) ? r.recharge <= 0 ? 'ok' : 'recharge' : 'non'; }
  grab(r) {
    const etat = this.action(r); if (etat !== 'ok') return { etat }; const o = this.devant(r); if (!o) return { etat: 'personne' }; // on garde son action
    r.recharge = RECHARGE; this.actions.grab++; const rate = o.giant > 0 || o.prise > 0 || o.bouclier > 0; if (o.bouclier > 0) o.bouclier = 0; if (!rate) { o.prise = 12; this.actions.attrapes++; }
    this.props.push({ kind: 'patte', t: 0, a: r, b: o, s: r.s, x: r.x, rate }); this.hooks.son(rate ? 'bulle' : 'patte', r); return { etat: rate ? 'rate' : 'ok', cible: o };
  }
  proteger(r) { const etat = this.action(r); if (etat !== 'ok') return { etat }; r.recharge = RECHARGE; r.bouclier = 10; this.actions.bouclier++; this.hooks.son('bulle', r); return { etat }; }
  soutenir(r) { if (!this.running || r.place || r.soutien >= MAX_SOUTIEN) return false; r.soutien += SOUTIEN; this.actions.soutiens++; this.boost(r, SOUTIEN); return true; }
  alive() { return this.order.filter(r => !r.place && ['run', 'air', 'down'].includes(r.mode)); }
  possible(key, alive) { return !alive.length ? false : key === 'echange' ? !!this.pair(alive) : key === 'turbo' ? alive.length > 2 : key !== 'bananes' || alive[0].s < C.LENGTH - 80; }
  // Échange : deux coureurs qui se suivent de près, jamais dans le dernier tiers.
  pair(alive) { const l = []; if (alive[0].s < C.LENGTH * .67) for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) { const d = alive[i].s - alive[j].s; if (d > 8 && d < 40) l.push([alive[i], alive[j]]); } return l.length ? pick(l) : null; }
  clear(s, m = 7) { return ![...C.gaps, ...C.tiles, ...C.forks].some(g => s > g.a - m && s < g.b + m) && ![...C.walls, ...C.presses, ...C.spinners].some(o => abs(o.s - s) < m); }
  spot(s, step = 1) { for (let i = 0; i < 80; i++) if (this.clear(s + i * step)) return s + i * step; return s; } // l'endroit dégagé le plus proche
  strike(key) {
    const alive = this.alive(); if (!alive.length || this.finished) return;
    const lead = alive[0], last = alive.at(-1), names = l => l.map(r => r.name).join(', '), add = (kind, o) => this.props.push({ kind, t: 0, ...o });
    const rain = (n, skin) => { for (let i = 0; i < n; i++) { const r = pick(alive), s = r.s + rnd(6, 34); let x = rnd(-EDGE, EDGE); if (forkAt(s) && abs(x) < 5) x = 9 * (sign(x) || 1); this.meteors.push({ s, x, t: 1.5 + i * .24, r: skin ? 2.6 : 3, skin }); } };
    const all = {
      turbo: () => { const l = alive.slice(-Math.ceil(alive.length / 3)); l.forEach(r => this.boost(r, 3)); return ['Turbo des derniers !', 'Le dernier tiers accélère']; },
      ballons: () => { rain(12); return ['Pluie de ballons !', 'Attention à la tête']; },
      geant: () => { const r = pick(alive); r.giant = 7; return [r.name + ' devient géant !', 'Impossible à faire tomber']; },
      lune: () => { this.fx.moon = 7; return ['Gravité lunaire !', 'Tout le monde flotte']; },
      vent: () => { this.fx.wind = 4; this.fx.dir = chance(.5) ? 1 : -1; for (const r of alive) if (chance(.2)) this.hit(r, this.fx.dir * 10, 4, 9); return ['Bourrasque !', 'Accrochez-vous']; },
      cadeaux: () => { const l = [...alive].sort(() => Math.random() - .5).slice(0, max(1, Math.round(alive.length / 5))); l.forEach(r => this.boost(r, 3.5)); return ['Boosts gratuits !', names(l.slice(0, 4)) + (l.length > 4 ? '…' : '')]; },
      echange: () => {
        const two = this.pair(alive); if (!two) return; const [a, b] = two; [a.s, b.s, a.x, b.x] = [b.s, a.s, b.x, a.x];
        for (const q of two) { q.plans.clear(); Object.assign(q, { y: max(q.y, 5), vy: 6, mode: 'air', immune: 2.5, way: 0 }); this.hooks.anim(q, 'vol'); this.hooks.hit(q); } return ['Échange de places !', `${a.name} ⇄ ${b.name}`];
      },
      bananes: () => { for (let i = 0; i < 9; i++) { const s = lead.s + rnd(13, 48), x = rnd(-EDGE, EDGE); if (supported(s, x) && !tileAt(s)) add('banane', { s, x: forkAt(s) && abs(x) < 4 ? 6 : x }); } return ['Peaux de banane !', 'La piste en est couverte']; },
      defile: () => { const d = chance(.5) ? 1 : -1, s = this.spot(lead.s + 24); for (let i = 0; i < 3; i++) add('char', { s: s + i * 10, x: -d * (33 + i * 11), v: d * 9, n: i }); return ['Le défilé traverse !', 'Laissez passer les chars']; },
      eruption: () => { rain(17, 'lave'); return ['Éruption !', 'Des bombes de lave tombent du ciel']; },
      avalanche: () => { for (let i = 0; i < 10; i++) add('neige', { s: lead.s + 42 + i * 5.5, x: rnd(-EDGE + 2, EDGE - 2), y: 0, vy: 0, v: rnd(13, 17), r: rnd(1.9, 3.2) }); return ['Avalanche !', 'Des boules de neige dévalent la piste']; },
      requin: () => { for (const i of [0, 1]) add('requin', { s: lead.s + 48 + i * 26, x: 0, x0: (i ? -1 : 1) * rnd(3, 9), v: 23 }); return ['Alerte requins !', 'Ils foncent dans le peloton']; },
      fantome: () => { const l = alive.slice(0, Math.ceil(alive.length / 2)).filter(r => r.giant <= 0 && r.mode !== 'air' && !forkAt(r.s) && r.s > 40); if (!l.length) return; const r = pick(l); add('fantome', { r, s: r.s, x: r.x, y: 16 }); return ['Le fantôme a choisi…', r.name + ' est emporté en arrière']; },
      trounoir: () => { add('trou', { s: this.spot(alive[floor(alive.length / 2)].s + 24), x: 0, y: 8 }); return ['Trou noir !', 'Il aspire, puis il recrache']; },
      rocher: () => { add('rocher', { s: max(last.s, lead.s - 90) - 27, x: 0, y: 0, vy: 0, v: 21, a: rnd(0, 6), c: chance(.5) ? 1 : -1 }); return ['La boule du temple !', 'Courez, elle arrive par derrière']; },
      gommes: () => { const l = alive.slice(1).filter(r => r.giant <= 0 && r.s > 20 && r.s < C.LENGTH - 90 && !forkAt(r.s)).sort(() => Math.random() - .5).slice(0, max(1, min(4, Math.round(alive.length / 6)))); if (!l.length) return; l.forEach((r, i) => add('gomme', { r, s: r.s, x: r.x, y: 0, n: i })); return ['Bulles de chewing-gum !', names(l) + (l.length > 1 ? ' s’envolent' : ' s’envole')]; },
      train: () => { const d = chance(.5) ? 1 : -1, mur = s => C.walls.some(w => w.s > s - 24 && w.s < s + 9) || [...C.hammers, ...C.gloves].some(o => abs(o.s - s) < 6); let s = this.spot(lead.s + 27); for (let i = 0; i < 40 && mur(s); i++) s = this.spot(s + 2); add('rails', { s, x: 0 }); for (let i = 0; i < 5; i++) add('train', { s, x: -d * (42 + i * 10.4), v: d * 25, n: i }); return ['Attention au train !', 'Il traverse la piste sans freiner']; },
      lait: () => { add('lait', { s: min(lead.s + 58, C.LENGTH + 20), x: 0, v: 15 }); return ['Raz de marée de lait !', 'Il faut sauter par-dessus']; },
      kaiju: () => { add('pied', { n: 0, t1: .2, s: lead.s + 14, x: 0, y: 60 }); return ['Chat-Zilla !', 'Il ne regarde pas où il met les pattes']; },
    };
    let said = all[key](); if (!said) said = all[key = 'cadeaux'](); this.hooks.event(key, ...said); // annoncé, donc il se passe toujours quelque chose
  }
  safe(s) { let k = clamp(s, 5, C.LENGTH - 30); for (let i = 0; i < 90 && !this.clear(k, 3); i++) k--; return k; }
  carry(r, to, time, h, y0 = 0) { to = this.safe(to); r.fly = { t: 0, time, from: r.s, to, h, y0 }; Object.assign(r, { mode: 'fly', vx: 0, vs: 1, way: 0, boost: 0 }); for (const f of r.plans.keys()) if (f.end > to) r.plans.delete(f); this.hooks.anim(r, 'vol'); }
  updateProps(dt) {
    const free = this.runners.filter(r => !r.place && (r.mode === 'run' || r.mode === 'air')), last = this.alive().at(-1); this.cause = 'evenement';
    for (const p of this.props) {
      p.t += dt;
      if (p.kind === 'patte') { // la patte part, attrape, tire ; celui qui l'a lancée passe devant
        const { a, b } = p; p.s = a.s; p.x = a.x; if (p.rate || a.place || b.place || a.mode === 'void' || b.mode === 'void') { p.gone = p.t > .55; continue; }
        if (p.t > .3 && !p.pris) { p.pris = true; this.hooks.anim(b, b.mode === 'run' ? 'course' : b.mode === 'down' ? 'chute' : 'vol'); this.hooks.dust(b); }
        if (p.pris) { b.tire = .1; a.boost = max(a.boost, .15); } p.gone = p.t > 2 || a.s > b.s + 1.5; if (p.gone && p.pris) { b.tire = .5; this.boost(a, .8); }
      } else if (p.kind === 'char') { p.x += p.v * dt; p.gone = abs(p.x) > 62 && p.x * p.v > 0; for (const r of free) if (abs(r.s - p.s) < 4.4 && abs(r.x - p.x) < 4.6 && r.y < 6) this.hit(r, sign(p.v) * 13, -3, 10); }
      else if (p.kind === 'neige') {
        p.s -= p.v * dt; if (supported(p.s, p.x)) { p.y = max(0, p.y); if (!p.y) p.vy = 0; } if (p.y || !supported(p.s, p.x)) { p.vy -= G * dt; p.y += p.vy * dt; if (p.y < 0 && p.y > -1 && supported(p.s, p.x)) p.y = p.vy = 0; }
        p.gone = p.t > 10 || p.y < -40 || !last || p.s < last.s - 25 || p.s < 0; for (const r of free) if (hypot(r.s - p.s, r.x - p.x) < p.r + 1 && r.y < p.r * 2 && abs(p.y) < 3) this.hit(r, sign(r.x - p.x || 1) * 6, -10, 10);
      } else if (p.kind === 'requin') { p.s -= p.v * dt; p.x = p.x0 + sin(p.t * 1.9) * 5; if (forkAt(p.s) && abs(p.x) < 5) p.x = 5 * sign(p.x0); p.gone = !last || p.s < last.s - 45 || p.s < -40; for (const r of free) if (abs(r.s - p.s) < 4.5 && abs(r.x - p.x) < 3.4 && r.y < 6) this.hit(r, sign(r.x - p.x || 1) * 12, -6, 12); }
      else if (p.kind === 'banane') { p.gone = p.t > 14; for (const r of free) if (!p.gone && r.y < .6 && hypot(r.s - p.s, r.x - p.x) < 1.7 && this.hit(r, rnd(-4, 4), 9, 9)) p.gone = true; }
      else if (p.kind === 'flaque') { p.gone = p.t > 3.2; for (const r of free) if (r.y < .5 && hypot(r.s - p.s, r.x - p.x) < 2.7) this.hit(r, rnd(-5, 5), 5, 11); }
      else if (p.kind === 'fantome') {
        const r = p.r; if (!p.held) { if (r.place || r.mode === 'void' || p.t > 5) { p.gone = true; continue; } p.s = r.s; p.x = r.x; p.y = max(1, 16 - p.t * 14); if (p.t > 1.05 && r.mode === 'run') { p.held = true; r.immune = 4; this.carry(r, r.s - 26, 2.3, 7); } }
        else { p.s = r.s; p.x = r.x; if (r.mode === 'fly') { p.y = r.y + 1; p.end = p.t; } else { p.y += dt * 14; p.gone = p.t > p.end + 1.2; } }
      } else if (p.kind === 'rocher') { // elle rattrape tout le peloton, et rebondit par-dessus les trous et les portes
        p.x += ((forkAt(p.s + 8) ? p.c * WAY : 7.5 * sin(p.t * .8 + p.a)) - p.x) * min(1, dt * 3); p.s += p.v * dt; const sol = supported(p.s, p.x);
        if (!p.y) { let d = 0; if (!supported(p.s + 2, p.x)) while (d < 60 && !supported(p.s + 2 + d, p.x)) d++; const w = C.walls.find(w => w.s > p.s && w.s - p.s < 17); if (d || w) { p.vy = max(w ? 31 : 0, d ? (d + 6) / p.v * G / 2 : 0); p.y = .01; } }
        if (p.y) { p.vy -= G * dt; p.y += p.vy * dt; if (p.y <= 0 && p.y > -2 && sol) { p.y = p.vy = 0; this.hooks.son('pas', p); } }
        p.gone = p.t > 16 || p.y < -40 || !last || p.s > this.alive()[0].s + 45 || p.s > C.LENGTH + 30; for (const r of free) if (p.y < 4 && hypot(r.s - p.s, r.x - p.x) < 5.2 && r.y < 8) this.hit(r, sign(r.x - p.x || 1) * 11, 5, 10);
      } else if (p.kind === 'gomme') { // elle gonfle, elle emporte le chat vers l'avant, puis elle éclate
        const r = p.r; p.s = r.s; p.x = r.x; p.y = r.y; if (r.place || r.mode === 'void' || p.t > 6) p.gone = true;
        else if (!p.held) { if (p.t > .9 && r.mode === 'run') { p.held = true; r.immune = 4.5; this.carry(r, r.s + 50, 3, 9); } } else if (r.mode !== 'fly') { p.gone = true; this.hooks.son('bulle', r); this.hooks.dust(r); }
      } else if (p.kind === 'rails') p.gone = p.t > 7;
      else if (p.kind === 'train') { p.x += p.v * dt; p.gone = p.x * p.v > 0 && abs(p.x) > 70; for (const r of free) if (abs(r.s - p.s) < 3.6 && abs(r.x - p.x) < 5.6 && r.y < 7) this.hit(r, sign(p.v) * 14, -4, 12); }
      else if (p.kind === 'lait') { // une vague sur toute la largeur : les attentifs sautent
        p.s -= p.v * dt; p.gone = !last || p.s < last.s - 25 || p.s < -30;
        for (const r of free) { const d = r.s - p.s; if (abs(d) < 1.5 && r.y < 1.6) this.hit(r, rnd(-5, 5), -12, 8); else if (d < 0 && d > -12 && r.mode === 'run' && voit(r, p, 'evenement') && (-d - 1.4) / (r.vs + p.v) < r.savoir.rouleau) this.jump(r); }
      } else if (p.kind === 'pied') { // six pas de géant, chacun près d'un coureur différent
        if (p.t > p.t1) {
          if (p.n === 6) { p.gone = true; continue; } const l = this.alive(); if (!l.length) { p.gone = true; continue; } const r = pick(l.slice(0, max(2, ceil(l.length * .7))));
          let s = r.s + max(6, r.vs) * 1.05 + rnd(-2, 3), x = clamp(r.x + rnd(-4, 4), -11, 11); for (let i = 0; i < 40 && !(supported(s, x) && !tileAt(s)); i++) s++; if (forkAt(s)) x = (x > 0 ? 1 : -1) * WAY; Object.assign(p, { n: p.n + 1, s, x, t0: p.t, t1: p.t + 1.6, pose: false, cle: {} });
        }
        const u = p.t - (p.t0 ?? p.t); p.y = p.n ? u < 1 ? 46 * (1 - u ** 3) : u < 1.25 ? 0 : (u - 1.25) * 130 : 60;
        if (u >= 1 && !p.pose && p.n) { p.pose = true; this.hooks.son('pas', p); for (const r of free) { const d = hypot(r.s - p.s, r.x - p.x); if (d < 5.4 && r.y < 6 && this.hit(r, sign(r.x - p.x || 1) * 6, -2, 3)) { if (d < 3.6) r.flat = 1.7; } } }
      } else if (p.kind === 'trou') {
        const on = p.t < 4.2; p.size = min(1, p.t * 1.6) * (on ? 1 : max(0, 1 - (p.t - 4.2) * 2.5)); p.gone = p.t > 4.7; p.in ||= [];
        if (on) for (const r of free) { const ds = p.s - r.s, d = hypot(ds, r.x); if (abs(ds) > 19 || r.giant > 0 || r.immune > 0) continue; r.s += sign(ds) * dt * (ds > 0 ? 3 : 7); r.x += (r.x > 0 ? -1 : 1) * dt * 7; if (d < 5.5) { p.in.push(r); Object.assign(r, { mode: 'held', a: rnd(0, 6), vs: 0, vx: 0, boost: 0 }); this.hooks.anim(r, 'tombe'); } }
        for (const r of p.in) { r.a += dt * 7; r.s = p.s + cos(r.a) * 3.4; r.x = sin(r.a) * 3.4; r.y = p.y - 2 + sin(r.a * .7); }
        if (!on && p.in.length) { for (const r of p.in) { r.immune = 3; r.tx = rnd(-EDGE, EDGE); this.carry(r, p.s + rnd(-20, 26), rnd(1, 1.5), 6, r.y); } p.in = []; }
      }
    }
    this.props = this.props.filter(p => !p.gone);
  }
  dodge(r) { // devant un char qui passe, les plus attentifs freinent
    for (const p of this.props) if (p.kind === 'char' || p.kind === 'train') { const d = p.s - r.s; if (d > 4.6 && d < 9 && voit(r, p, 'evenement') && abs(p.x + p.v * .6 - r.x) < 9) r.limit = min(r.limit, 1); }
  }

  /* ---------- Un pas de temps ---------- */
  update(dt) {
    this.dt = dt; const list = this.runners, order = this.order, lead = order.find(r => !r.place);
    if (this.running) {
      this.time += dt; animer(dt);
      this.fx.wind = max(0, this.fx.wind - dt); this.fx.moon = max(0, this.fx.moon - dt);
      if (this.vote && lead) { if (lead.s > C.LENGTH - 45 || this.finished) { this.vote = null; this.hooks.vote('annule'); } else this.suivreVote(dt, lead); }
      if (lead && !this.finished && lead.s < C.LENGTH - 45 && this.time > this.nextEvent && this.alive().length) { // (tous en l'air ou dans le vide : on attend)
        const reste = (C.LENGTH - 45 - lead.s) / 14 - RETARD - 3, attend = !this.vote && this.hooks.choix?.(), depuis = this.time - this.dernierChoix, pour = attend && reste > CHOIX && depuis > ENTRE_CHOIX ? attend : null, place = !this.vote && reste > VOTE && !(attend && depuis > ENTRE_CHOIX - VOTE - RETARD); // pas de vote général juste avant le tour de quelqu'un qui attend
        if (pour || place && this.interactif && this.auTour === 'vote') { this.ouvrirVote(this.alive(), pour); this.auTour = 'hasard'; this.nextEvent = this.time + rnd(9, 11); }
        else if (this.vote) { if (this.auTour === 'hasard') { this.event(); this.auTour = 'vote'; } this.nextEvent = this.time + 2; } // une surprise pendant le vote, puis on attend le résultat
        else { this.nextEvent = this.time + rnd(10, 13); this.event(); this.auTour = 'vote'; }
      }
      if (this.coming && (this.coming.t -= dt) <= 0) { const { key } = this.coming; this.coming = null; this.strike(key); }
      this.updateProps(dt);
      this.updateBalls(dt);
      if (this.closing !== null && (this.closing -= dt) <= 0) this.close();
    } else animer(dt);
    this.voisins = [...list].filter(r => !r.place).sort((a, b) => a.s - b.s); for (const r of list) this.move(r, dt, lead);
    this.separate(dt);
    if (this.running && list.length && list.every(r => r.place)) this.close();
  }

  move(r, dt, lead) {
    if (r.geantDu && this.running && r.mode === 'run' && r.giant <= 0 && !r.place && r.s > r.geantDu && r.s < C.LENGTH - LIGNE_DROITE) { r.geantDu = 0; r.geantPris = 1; r.giant = 7; this.hooks.geant?.(r); }
    r.turbo = false; r.immune -= dt; r.giant = max(0, r.giant - dt); r.scale += ((r.giant ? 1.9 : 1) - r.scale) * min(1, dt * 5); r.limit = 99;
    r.flat = max(0, (r.flat || 0) - dt); if (this.running) { r.recharge -= dt; r.prise -= dt; r.bouclier -= dt; r.tire -= dt; } const g = G * (this.fx.moon > 0 ? .4 : C.gravite);
    if (!this.running && !r.place) { // salle d'attente : le personnage tombe du ciel et patiente
      if (r.mode === 'air') { r.vy -= G * .6 * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.mode = 'wait'; this.hooks.anim(r, 'attente'); this.hooks.dust(r); } }
      return;
    }
    if (r.place) return this.celebrate(r, dt);
    if (r.delay > 0) { r.delay -= dt; return; }
    if (r.mode === 'held') return;
    if (r.mode === 'void') {
      r.vy -= G * dt; r.y += r.vy * dt; r.vs *= .97; r.s = clamp(r.s + r.vs * dt, r.gap ? r.gap.a + 1.4 : -99, r.gap ? r.gap.b - 1.4 : 9999); r.x += r.vx * dt;
      if (r.y < -34) {
        const s = (r.gap ? r.gap.a : r.s) - 13; Object.assign(r, { s, x: forkAt(s) ? (sign(r.x) || 1) * rnd(6, 12) : rnd(-8, 8), way: 0, y: 12, vs: 0, vx: 0, vy: 0, mode: 'air', immune: 1.5, help: r.help + 1, nav: 0 }); r.vu.clear();
        for (const f of r.plans.keys()) if (f.end > s) r.plans.delete(f);
      }
      return;
    }
    if (r.mode === 'fly') {
      const f = r.fly, u = min(1, (f.t += dt) / f.time); r.s = f.from + (f.to - f.from) * u; r.y = f.h * 4 * u * (1 - u) + (f.y0 || 0) * (1 - u); r.way = 0; r.x += (clamp(r.tx, -EDGE, EDGE) - r.x) * min(1, dt);
      if (u < 1) return; Object.assign(r, { mode: 'air', y: 0, vy: 0, vs: 14 });
    }
    // Personne ne reste coincé en direct : après 15 s sans avancer, une envolée le dépose un peu plus loin.
    if (!r.jalon || Math.abs(r.s - r.jalon.s) > 14) r.jalon = { s: r.s, t: this.time }; else if (this.time - r.jalon.t > 15) { r.jalon = null; return this.carry(r, r.s + 34, 1.6, 9, r.y); }
    const before = r.s;
    if (r.mode === 'down') {
      if (r.y > 0) { r.vy -= g * dt; } else { r.vs *= 1 - min(1, 5 * dt); r.vx *= 1 - min(1, 5 * dt); }
      r.s += r.vs * dt; r.x += r.vx * dt; r.y += r.vy * dt;
      if (r.y === 0) r.vy = 0;
      if ((r.down -= dt) <= 0 && r.y <= 0) { r.mode = 'run'; r.immune = 1.2; this.hooks.anim(r, 'course'); }
    } else {
      r.guide = 0; for (const f of this.features) {
        if (r.s < f.s - f.from || r.s > f.end || f.way && f.way !== r.way) continue;
        let p = r.plans.get(f); if (!p) { r.plans.set(f, p = {}); f.plan(r, p); if (f.genre) this.compte(f.genre, 'n'); }
        this.cause = f.genre; f.act?.(r, p); if (r.mode === 'down') return;
      }
      if ((r.changer -= dt) < 0) { r.changer = rnd(5, 10); r.ligne = rnd(-EDGE, EDGE); } // chacun change de trajectoire de temps en temps
      if (!r.guide && r.mode === 'run' && (r.nav -= dt) <= 0) { r.nav = rnd(.14, .22); r.tx = chemin(this, r); }
      if (this.props.length) this.dodge(r);
      if (r.way && r.tx * r.way < 4) r.tx = r.way * clamp(abs(r.tx), 4, EDGE); // on reste sur son chemin
      const paye = r.boost <= 0 && r.offert > 0 && r.s < C.LENGTH - LIGNE_DROITE, boosting = r.turbo = r.boost > 0 || paye; if (paye) { const k = min(dt, r.offert); r.offert -= k; r.consomme += k; } else if (boosting) r.boost -= dt;
      r.wobble += dt;
      let v = (r.base + sin(r.wobble * .7) * .8 + sin(r.wobble * .23) * .8) * (boosting ? 1.55 : 1);
      if (lead && lead !== r) v *= 1 + clamp((lead.s - r.s) / 130, 0, 1) * .13; // les derniers restent dans la course
      const ice = r.y === 0 && iceAt(r.s); if (ice) v *= 1.3;
      const slope = r.y === 0 ? pente(r.s, r.x) : 0; v *= 1 - clamp(slope, -.5, .5) * .4; const fk = r.way && forkAt(r.s); if (fk && r.way !== fk.haut) v *= fk.vite; // on peine en montée, on file en descente ; le chemin du bas est plus court
      if (r.mode === 'run') { r.climb = slope > .22 ? .5 : max(0, (r.climb || 0) - dt); if (slope < .02 && r.climb > 0 && r.vs > 9) { r.climb = 0; if (chance(.45) && !gapAt(r.s + 9)) this.jump(r); } } // un petit saut en haut d'une bosse
      v = min(v, r.limit); if (r.tire > 0) v = min(v, 2.5);
      const grip = r.mode === 'air' ? .35 : ice ? .22 : 1;
      if (!(r.mode === 'air' && v < r.vs)) r.vs += clamp(v - r.vs, -45 * dt, 24 * dt) * grip;
      if (r.limit === 0 && r.mode === 'run' && r.vs > 0) r.vs = 0;
      const want = clamp((clamp(r.tx, -EDGE, EDGE) - r.x) * 2.2, -8, 8); r.vx += (want - r.vx) * min(1, dt * 7 * grip);
      const zone = r.y === 0 && C.belts.find(b => r.s > b.a && r.s < b.b), belt = zone ? zone.lanes[clamp(Math.floor((r.x + HALF) / (HALF * 2 / LANES)), 0, LANES - 1)] : 0, gust = windAt(r.s);
      r.s += (r.vs + belt) * dt; r.x += (r.vx + (this.fx.wind > 0 ? this.fx.dir * 5 : 0) + (gust && r.giant <= 0 ? gustAt(gust, this.time) : 0)) * dt;
      if (r.mode === 'air') { r.vy -= g * dt; r.y += r.vy * dt; }
      else if (this.fx.moon > 0 && chance(dt * 1.6) && !gapAt(r.s + 14) && !gapAt(r.s + 7) && !gapAt(r.s)) this.jump(r);
      if (r.y === 0) for (const p of C.pads) if (abs(r.s - p.s) < p.l && abs(r.x - p.x) < p.w + .6 && r.boost < 1.2) { this.boost(r, 1.6); this.hooks.son('boost', r); }
    }
    // Un mur ne se traverse que par une porte ouverte
    for (const w of C.walls) if (before <= w.s && r.s > w.s - .4) { const d = w.doors[clamp(Math.floor((r.x + HALF) / (HALF * 2 / DOOR_COUNT)), 0, DOOR_COUNT - 1)]; if (!d.opening && r.y < 8) { r.s = w.s - 1.6; r.vs = min(0, r.vs); } }
    const g2 = forkAt(r.s); if (g2) { r.way ||= sign(r.x) || 1; const m = WALL * min(1, (r.s - g2.a) / 5); if (r.x * r.way < m) { r.x = r.way * m; r.vx = r.mode === 'down' ? r.way * abs(r.vx) * .4 : 0; } } else r.way = 0;
    // Les bordures retiennent, sauf si l'on passe par-dessus
    if (r.y < 1 && abs(r.x) > EDGE && abs(r.x) < HALF + 1.5 && !openAt(r.s)) { r.x = sign(r.x) * EDGE; if (r.mode === 'down') r.vx *= -.4; }
    if (r.y <= 0) {
      const tiles = tileAt(r.s), cell = tiles && cellOf(tiles, r.s, r.x); if (cell && cell !== r.cell) { r.cell = cell; cell.load = (cell.load || 0) + 1; if (!cell.t && cell.load >= this.runners.length / 9) { cell.t = .001; cell.load = 0; } } // plus il y a de monde, plus les dalles sont solides
      if (!supported(r.s, r.x)) { r.gap = gapAt(r.s) || tileAt(r.s); const genre = !r.gap ? windAt(r.s) ? 'vent' : 'autre' : r.gap.cells ? 'dalles' : r.gap.jump ? 'tremplin' : r.gap.bridges ? 'passerelles' : 'trous'; this.compte(genre, 'f'); r.mode = 'void'; r.vy = min(r.vy, 0); r.boost = 0; r.falls++; this.hooks.anim(r, 'tombe'); this.hooks.fall(r, genre); return; }
      if (r.y < 0 || r.mode === 'air') { r.y = 0; r.vy = 0; this.hooks.dust(r); if (r.mode === 'air') { r.mode = 'run'; this.hooks.anim(r, 'course'); } }
    }
    if (r.s >= C.LENGTH) this.arrive(r);
  }

  arrive(r) {
    r.place = ++this.finished; r.finish = this.time; r.boost = 0; r.giant = 0; r.mode = 'done'; r.moving = true;
    this.hooks.anim(r, 'course');
    r.spot = { s: C.LENGTH + 12 + Math.floor((r.place - 1) / 12) * 3.6, x: (((r.place - 1) % 12) - 5.5) * 2.6 };
    if (this.finished === min(3, this.runners.length)) this.closing = 30;
    this.hooks.arrive(r);
  }
  celebrate(r, dt) {
    if (r.podium) return;
    if (r.y > 0) { r.vy -= G * dt; r.y = max(0, r.y + r.vy * dt); }
    if (!r.moving) return;
    const ds = r.spot.s - r.s, dx = r.spot.x - r.x, d = hypot(ds, dx), v = min(13, d * 4 + 1.5);
    if (d < .25) { r.moving = false; r.vs = r.vx = 0; this.hooks.anim(r, r.place <= 3 ? 'danse' : 'attente'); return; }
    r.vs = ds / d * v; r.vx = dx / d * v; r.s += r.vs * dt; r.x += r.vx * dt;
  }
  close() { // fin de course : ceux qui courent encore sont classés selon leur position
    if (!this.running) return;
    for (const r of this.order) if (!r.place) { r.place = ++this.finished; r.finish = null; r.mode = 'done'; r.y = 0; r.spot = { s: C.LENGTH + 12 + Math.floor((r.place - 1) / 12) * 3.6, x: (((r.place - 1) % 12) - 5.5) * 2.6 }; r.s = r.spot.s; r.x = r.spot.x; r.vs = r.vx = 0; r.moving = false; r.giant = 0; this.hooks.anim(r, 'attente'); }
    this.running = false; this.closing = null; this.hooks.end(this.order);
  }

  updateBalls(dt) {
    this.cause = 'montee';
    const near = (a, b) => this.runners.some(r => !r.place && r.s > a && r.s < b);
    for (const h of C.hills) {
      if (near(h.a - 45, h.b - 8) && (h.timer -= dt) <= 0) { h.timer = rnd(1.2, 1.9); h.balls.push({ s: h.b, x: rnd(-EDGE + 1, EDGE - 1), y: 0, vy: 0, v: rnd(13, 18), r: BALL }); }
      for (const b of h.balls) { b.s -= b.v * dt; if (b.s < h.a) b.r -= dt * 6; }
      h.balls = h.balls.filter(b => b.r > .3);
      for (const r of this.runners) if (!r.place) for (const b of h.balls) if (r.y < 4.5 && hypot(r.s - b.s, r.x - b.x) < b.r + 1.1) this.hit(r, sign(r.x - b.x || 1) * 6, -11, 10);
    }
    for (const z of C.rollers) {
      if (near(z.a - 40, z.b) && (z.timer -= dt) <= 0) { z.timer = rnd(2.3, 3) / (C.gravite < 1 ? .65 : 1); z.bars.push({ s: z.b, v: 9.5 }); }
      for (const b of z.bars) b.s -= b.v * dt; z.bars = z.bars.filter(b => b.s > z.a - 1);
    }
    this.cause = 'evenement'; for (const m of this.meteors) { m.t -= dt; if (m.t < 0 && !m.landed) { m.landed = true; for (const r of this.runners) { const d = hypot(r.s - m.s, r.x - m.x); if (d < m.r + 1.3 && r.y < 5) this.hit(r, (r.x - m.x) / (d || 1) * 9, (r.s - m.s) / (d || 1) * 9, 10); } this.hooks.son('boum', m); if (m.skin && supported(m.s, m.x)) this.props.push({ kind: 'flaque', t: 0, s: m.s, x: m.x }); } }
    this.meteors = this.meteors.filter(m => m.t > -1.2);
  }
  separate() { // les coureurs se poussent au lieu de se traverser
    this.cause = 'autre';
    const l = this.runners.filter(r => ['run', 'air', 'wait'].includes(r.mode)).sort((a, b) => a.s - b.s);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length && l[j].s - l[i].s < 5; j++) {
      const a = l[i], b = l[j], reach = 1.3 * (a.scale + b.scale), dx = b.x - a.x, ds = b.s - a.s, d = hypot(dx, ds) || .01;
      if (d > reach || abs(a.y - b.y) > 3.5 || a.way * b.way < 0) continue;
      if (this.running) { if (a.giant > 0 && b.giant <= 0) this.hit(b, sign(dx || 1) * 10, 5, 9); else if (b.giant > 0 && a.giant <= 0) this.hit(a, sign(-dx || 1) * 10, 0, 9); }
      const push = (reach - d) * .25, ux = dx / d, us = ds / d * .4; a.x -= ux * push; b.x += ux * push; a.s -= us * push; b.s += us * push;
      for (const r of [a, b]) if (!openAt(r.s)) r.x = clamp(r.x, -EDGE, EDGE);
    }
  }
}
