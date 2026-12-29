// Les règles de la course : qui court, saute, tombe, et les événements surprises.
// Chacun court tout seul ; les réflexes sont tirés au sort à chaque obstacle, les chances sont égales.
import { LENGTH, HALF, GAPS, gapAt, supported, PADS, DOORS, DOOR_COUNT, doorX, BELT, HILL, HAMMER, hammerAt } from './parcours.js';

const { min, max, abs, sin, cos, hypot, sign } = Math;
export const rnd = (a, b) => a + Math.random() * (b - a);
const chance = p => Math.random() < p, clamp = (v, a, b) => max(a, min(b, v)), pick = l => l[Math.floor(Math.random() * l.length)];
const G = 38, JUMP = 15, EDGE = HALF - 1.4, BALL = 2.8;
export const MAX_BOOST = 10; // secondes de boost offertes par joueur et par course

export class Race {
  constructor(track, hooks) { this.track = track; this.hooks = hooks; this.runners = []; this.reset(); }

  reset() {
    this.time = 0; this.running = false; this.finished = 0; this.closing = null; this.nextEvent = rnd(9, 13); this.lastEvent = '';
    this.fx = { wind: 0, dir: 1, moon: 0 }; this.balls = []; this.meteors = []; this.ballTimer = 0; this.track.reset();
    this.features = [
      ...PADS.map(p => ({ s: p.s - p.l, end: p.s, from: 24, plan: r => { if (chance(.3)) r.tx = p.x + rnd(-1, 1); } })),
      ...GAPS.map(g => this.gap(g)), ...this.track.spinners.map(s => this.spinner(s)), ...this.track.hammers.map(h => this.hammer(h)),
      ...this.track.walls.map(w => this.wall(w)),
      { s: BELT.a, end: BELT.b - 6, from: 20, plan: r => this.lane(r) }, this.hill(),
    ].sort((a, b) => a.s - b.s);
  }

  add(info) {
    const i = this.runners.length, r = { ...info, s: -5 - Math.floor(i / 10) * 4, x: ((i % 10) - 4.5) * 3 + rnd(-.4, .4), y: rnd(14, 20), vs: 0, vx: 0, vy: 0, mode: 'air', scale: 1, giant: 0, boost: 0, used: 0, pending: 0, help: 0, falls: 0, plans: new Map(), wobble: rnd(0, 99), immune: 0, place: 0, lastHit: 0 };
    r.tx = r.x; r.base = rnd(12.2, 12.8); this.runners.push(r); this.hooks.anim(r, 'tombe'); return r;
  }
  remove(r) { this.runners.splice(this.runners.indexOf(r), 1); }

  start() {
    this.running = true;
    for (const r of this.runners) { r.mode = 'run'; r.y = 0; r.delay = rnd(0, .45); this.hooks.anim(r, 'course'); if (r.pending) { this.boost(r, r.pending); r.pending = 0; } }
  }
  get order() { return [...this.runners].sort((a, b) => (a.place || 1e9) - (b.place || 1e9) || b.s - a.s); }

  // Boost offert (sub, bits), limité pour que tout le monde garde ses chances. Renvoie les secondes accordées.
  gift(r, seconds) {
    const given = clamp(seconds, 0, MAX_BOOST - r.used); r.used += given;
    if (given > 0) this.running && !r.place ? this.boost(r, given) : r.pending += given;
    return given;
  }
  boost(r, seconds) { r.boost = max(0, r.boost) + seconds; }

  jump(r) { if (r.mode !== 'run') return; r.mode = 'air'; r.vy = JUMP * (this.fx.moon > 0 ? .85 : 1); r.y = .01; this.hooks.anim(r, 'vol'); }
  hit(r, vx, vs, vy = 9) {
    if (r.immune > 0 || r.giant > 0 || r.place || !['run', 'air'].includes(r.mode)) return false;
    Object.assign(r, { mode: 'down', down: 2.3, y: max(r.y, .01), vx, vs, vy, boost: 0 }); r.falls++;
    this.hooks.anim(r, 'chute'); this.hooks.hit(r); return true;
  }

  /* ---------- Obstacles : plan() = décision en arrivant, act() = à chaque instant ---------- */
  gap(g) {
    return {
      s: g.a, end: g.b, from: g.bridges ? 44 : 26,
      plan: (r, p) => {
        const luck = .84 + r.help * .06;
        if (g.bridges) { const [c, w] = chance(.62) ? g.bridges[1] : pick([g.bridges[0], g.bridges[2]]); p.c = c; p.w = w; p.ok = chance(luck + .04); r.tx = c + rnd(-.5, .5) * w; }
        else { p.ok = chance(luck); p.d = p.ok ? rnd(.5, 1.8) : chance(.5) ? -1 : rnd(4.5, 6); r.tx = clamp(r.x + rnd(-4, 4), -EDGE, EDGE); }
      },
      act: (r, p) => {
        const d = g.a - r.s;
        if (g.bridges) { r.tx = clamp(r.tx, p.c - p.w * .5, p.c + p.w * .5); if (p.ok && d > 0 && d < 7 && abs(r.x - p.c) > p.w * .7) r.limit = d < 2 ? 0 : 5; }
        else if (d > 0 && d < p.d) { if (p.ok) r.vs = max(r.vs, 13.5); this.jump(r); }
      },
    };
  }
  spinner(o) {
    const near = (x, s, angle) => { const dx = x - o.x, ds = s - o.s; return hypot(dx, ds) < o.r + .9 ? abs(dx * cos(angle) - ds * sin(angle)) : 99; };
    return {
      s: o.s - o.r - 1, end: o.s + o.r + 1, from: 14, plan: (r, p) => { p.sharp = .86; r.tx = rnd(-EDGE, EDGE); },
      act: (r, p) => {
        const w = o.w * o.dir, d = near(r.x, r.s, o.angle);
        if (d < 1.35 && r.y < 1.9) { const dx = r.x - o.x, ds = r.s - o.s; this.hit(r, clamp(ds * w * .9, -13, 13), clamp(-dx * w * .9, -13, 6) - 2, 10); return; }
        if (r.y === 0 && near(r.x + r.vx * .22, r.s + r.vs * .22, o.angle + w * .22) < 1.6 && !p.wait) { p.wait = .5; if (chance(p.sharp)) this.jump(r); }
        if (p.wait) p.wait = max(0, p.wait - this.dt);
      },
    };
  }
  hammer(h) {
    return {
      s: h.s - 2, end: h.s + 2.5, from: 13, plan: (r, p) => { p.sharp = chance(.88 + r.help * .04); if (chance(.5)) r.tx = rnd(-EDGE, EDGE); },
      act: (r, p) => {
        const now = hammerAt(h, this.time), d = h.s - r.s;
        if (abs(d) < 2.7 && hypot(r.x - now.x, r.y + 2.6 - now.y) < HAMMER.radius + 1.5) return this.hit(r, sign(hammerAt(h, this.time + .05).x - now.x) * 15, -3, 9);
        if (p.sharp && d > 3 && d < 7) { const t = (d + 1) / 12, a = hammerAt(h, this.time + t), b = hammerAt(h, this.time + t * .5); if (min(abs(a.x - r.x), abs(b.x - r.x)) < 5.4) r.limit = 1; }
      },
    };
  }
  wall(w) {
    const choose = (r, p) => {
      const open = w.doors.map((d, i) => i).filter(i => w.doors[i].opening), left = w.doors.map((d, i) => i).filter(i => !w.doors[i].known);
      const list = open.length && chance(.75) ? open : left, near = list.sort((a, b) => abs(doorX(a) - r.x) - abs(doorX(b) - r.x)).slice(0, 3);
      p.door = pick(near); r.tx = doorX(p.door) + rnd(-.8, .8);
    };
    return {
      s: w.s, end: w.s + 1.5, from: 17, plan: choose,
      act: (r, p) => {
        r.tx = clamp(r.tx, doorX(p.door) - 1, doorX(p.door) + 1);
        const d = w.s - r.s; if (d < 0) return;
        const aligned = abs(r.x - doorX(p.door)) < 1.5; if (d < 4 && !aligned) r.limit = d < 2.2 ? 0 : 4;
        if (d > 1.5) return;
        const i = clamp(Math.floor((r.x + HALF) / (HALF * 2 / DOOR_COUNT)), 0, DOOR_COUNT - 1), door = w.doors[i];
        if (door.real || r.giant > 0) { door.opening = true; return; }
        door.shake = 1; door.known = true; r.s = w.s - 1.6; choose(r, p);
        if (!this.hit(r, rnd(-3, 3), -8, 7)) r.vs = -5;
      },
    };
  }
  lane(r) { const n = BELT.lanes, i = Math.floor(rnd(0, n)), good = [0, 1, 2, 3].filter(k => this.track.lanes[k].speed > 0); r.tx = -HALF + (chance(.4) ? pick(good) + .5 : i + .5) * HALF * 2 / n + rnd(-2, 2); }
  hill() {
    return {
      s: HILL.a, end: HILL.b, from: 4, plan: (r, p) => { p.sharp = .82 + r.help * .05; p.seen = new Map(); },
      act: (r, p) => {
        for (const b of this.balls) {
          const d = b.s - r.s; if (d < -2 || d > 20) continue;
          if (!p.seen.has(b)) p.seen.set(b, chance(p.sharp));
          if (p.seen.get(b) && abs(b.x - r.x) < BALL + 2.2) { const side = abs(b.x) > HALF - 6 ? -sign(b.x) : sign(r.x - b.x) || 1; r.tx = clamp(b.x + side * (BALL + 3), -EDGE, EDGE); }
        }
      },
    };
  }

  /* ---------- Événements surprises ---------- */
  event(name) {
    const alive = this.order.filter(r => !r.place && r.mode !== 'void'); if (!alive.length) return;
    const lead = alive[0], names = l => l.map(r => r.name).join(', ');
    const all = {
      turbo: () => { const l = alive.slice(-Math.ceil(alive.length / 3)); l.forEach(r => this.boost(r, 3)); return ['Turbo des derniers !', 'Le dernier tiers accélère']; },
      ballons: () => { for (let i = 0; i < 12; i++) { const r = pick(alive); this.meteors.push({ s: r.s + rnd(6, 34), x: rnd(-EDGE, EDGE), t: 1.5 + i * .28, r: 3 }); } return ['Pluie de ballons !', 'Attention à la tête']; },
      geant: () => { const r = pick(alive); r.giant = 7; return [r.name + ' devient géant !', 'Impossible à faire tomber']; },
      lune: () => { this.fx.moon = 7; return ['Gravité lunaire !', 'Tout le monde flotte']; },
      echange: () => { const r = pick(alive.slice(1)); [lead.s, r.s, lead.x, r.x] = [r.s, lead.s, r.x, lead.x]; for (const q of [lead, r]) { q.plans.clear(); q.y = max(q.y, 5); q.vy = 6; q.mode = 'air'; q.immune = 2.5; this.hooks.anim(q, 'vol'); this.hooks.hit(q); } return ['Échange de places !', `${lead.name} ⇄ ${r.name}`]; },
      banane: () => { lead.immune = 0; lead.giant = 0; this.hit(lead, 0, 8, 8); return ['Peau de banane !', lead.name + ' était en tête…']; },
      vent: () => { this.fx.wind = 4; this.fx.dir = chance(.5) ? 1 : -1; for (const r of alive) if (chance(.2)) this.hit(r, this.fx.dir * 10, 4, 9); return ['Bourrasque !', 'Accrochez-vous']; },
      cadeaux: () => { const l = [...alive].sort(() => Math.random() - .5).slice(0, max(1, Math.round(alive.length / 5))); l.forEach(r => this.boost(r, 3.5)); return ['Boosts gratuits !', names(l.slice(0, 4)) + (l.length > 4 ? '…' : '')]; },
    };
    let keys = Object.keys(all).filter(k => k !== this.lastEvent && (alive.length > 2 || !['turbo', 'echange'].includes(k)));
    const key = all[name] ? name : pick(keys); this.lastEvent = key;
    if (key === 'echange' && alive.length < 2) return;
    this.hooks.event(key, ...all[key]());
  }

  /* ---------- Un pas de temps ---------- */
  update(dt) {
    this.dt = dt; const list = this.runners, order = this.order, lead = order.find(r => !r.place);
    if (this.running) {
      this.time += dt; this.track.update(this.time, dt);
      this.fx.wind = max(0, this.fx.wind - dt); this.fx.moon = max(0, this.fx.moon - dt);
      if (lead && !this.finished && lead.s < LENGTH - 45 && this.time > this.nextEvent) { this.nextEvent = this.time + rnd(8, 11); this.event(); }
      this.updateBalls(dt);
      if (this.closing !== null && (this.closing -= dt) <= 0) this.close();
    } else this.track.update(performance.now() / 1000, dt);
    for (const r of list) this.move(r, dt, lead);
    this.separate(dt);
    if (this.running && list.length && list.every(r => r.place)) this.close();
  }

  move(r, dt, lead) {
    r.immune -= dt; r.giant = max(0, r.giant - dt); r.scale += ((r.giant ? 1.9 : 1) - r.scale) * min(1, dt * 5); r.limit = 99;
    const g = G * (this.fx.moon > 0 ? .4 : 1);
    if (!this.running && !r.place) { // salle d'attente : le personnage tombe du ciel et patiente
      if (r.mode === 'air') { r.vy -= G * .6 * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.mode = 'wait'; this.hooks.anim(r, 'attente'); this.hooks.dust(r); } }
      return;
    }
    if (r.place) return this.celebrate(r, dt);
    if (r.delay > 0) { r.delay -= dt; return; }
    if (r.mode === 'void') {
      r.vy -= G * dt; r.y += r.vy * dt; r.vs *= .97; r.s = clamp(r.s + r.vs * dt, r.gap ? r.gap.a + 1.4 : -99, r.gap ? r.gap.b - 1.4 : 9999); r.x += r.vx * dt;
      if (r.y < -34) {
        const s = (r.gap ? r.gap.a : r.s) - 13; Object.assign(r, { s, x: rnd(-8, 8), y: 12, vs: 0, vx: 0, vy: 0, mode: 'air', immune: 1.5, help: r.help + 1 });
        for (const f of r.plans.keys()) if (f.end > s) r.plans.delete(f);
      }
      return;
    }
    const before = r.s;
    if (r.mode === 'down') {
      if (r.y > 0) { r.vy -= g * dt; } else { r.vs *= 1 - min(1, 5 * dt); r.vx *= 1 - min(1, 5 * dt); }
      r.s += r.vs * dt; r.x += r.vx * dt; r.y += r.vy * dt;
      if (r.y === 0) r.vy = 0;
      if ((r.down -= dt) <= 0 && r.y <= 0) { r.mode = 'run'; r.immune = 1.2; this.hooks.anim(r, 'course'); }
    } else {
      for (const f of this.features) {
        if (r.s < f.s - f.from || r.s > f.end) continue;
        let p = r.plans.get(f); if (!p) { r.plans.set(f, p = {}); f.plan(r, p); }
        f.act?.(r, p); if (r.mode === 'down') return;
      }
      const boosting = r.boost > 0; if (boosting) r.boost -= dt;
      r.wobble += dt;
      let v = (r.base + sin(r.wobble * .7) * .8 + sin(r.wobble * .23) * .8) * (boosting ? 1.55 : 1);
      if (lead && lead !== r) v *= 1 + clamp((lead.s - r.s) / 130, 0, 1) * .13; // les derniers restent dans la course
      v = min(v, r.limit);
      const grip = r.mode === 'air' ? .35 : 1;
      if (!(r.mode === 'air' && v < r.vs)) r.vs += clamp(v - r.vs, -45 * dt, 24 * dt) * grip;
      if (r.limit === 0 && r.mode === 'run' && r.vs > 0) r.vs = 0;
      const want = clamp((clamp(r.tx, -EDGE, EDGE) - r.x) * 2.2, -8, 8); r.vx += (want - r.vx) * min(1, dt * 7 * grip);
      const belt = r.y === 0 && r.s > BELT.a && r.s < BELT.b ? this.track.lanes[clamp(Math.floor((r.x + HALF) / (HALF * 2 / BELT.lanes)), 0, BELT.lanes - 1)].speed : 0;
      r.s += (r.vs + belt) * dt; r.x += (r.vx + (this.fx.wind > 0 ? this.fx.dir * 5 : 0)) * dt;
      if (r.mode === 'air') { r.vy -= g * dt; r.y += r.vy * dt; }
      else if (this.fx.moon > 0 && chance(dt * 1.6) && !gapAt(r.s + 14) && !gapAt(r.s + 7)) this.jump(r);
      if (r.y === 0) for (const p of PADS) if (abs(r.s - p.s) < p.l && abs(r.x - p.x) < p.w + .6 && r.boost < 1.2) this.boost(r, 1.6);
    }
    // Un mur ne se traverse que par une porte ouverte
    for (const w of this.track.walls) if (before <= w.s && r.s > w.s - .4) { const d = w.doors[clamp(Math.floor((r.x + HALF) / (HALF * 2 / DOOR_COUNT)), 0, DOOR_COUNT - 1)]; if (!d.opening && r.y < 8) { r.s = w.s - 1.6; r.vs = min(0, r.vs); } }
    // Les bordures retiennent, sauf si l'on passe par-dessus
    if (r.y < 1 && abs(r.x) > EDGE && abs(r.x) < HALF + .4 && !gapAt(r.s)) { r.x = sign(r.x) * EDGE; if (r.mode === 'down') r.vx *= -.4; }
    if (r.y <= 0) {
      if (!supported(r.s, r.x)) { r.gap = gapAt(r.s); r.mode = 'void'; r.vy = min(r.vy, 0); r.boost = 0; r.falls++; this.hooks.anim(r, 'tombe'); this.hooks.fall(r); return; }
      if (r.y < 0 || r.mode === 'air') { r.y = 0; r.vy = 0; this.hooks.dust(r); if (r.mode === 'air') { r.mode = 'run'; this.hooks.anim(r, 'course'); } }
    }
    if (r.s >= LENGTH) this.arrive(r);
  }

  arrive(r) {
    r.place = ++this.finished; r.finish = this.time; r.boost = 0; r.giant = 0; r.mode = 'done'; r.moving = true;
    this.hooks.anim(r, 'course');
    r.spot = { s: LENGTH + 12 + Math.floor((r.place - 1) / 12) * 3.6, x: (((r.place - 1) % 12) - 5.5) * 2.6 };
    if (this.finished === min(3, this.runners.length)) this.closing = 25;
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
    for (const r of this.order) if (!r.place) { r.place = ++this.finished; r.finish = null; r.mode = 'done'; r.y = 0; r.spot = { s: LENGTH + 12 + Math.floor((r.place - 1) / 12) * 3.6, x: (((r.place - 1) % 12) - 5.5) * 2.6 }; r.s = r.spot.s; r.x = r.spot.x; r.vs = r.vx = 0; r.moving = false; r.giant = 0; this.hooks.anim(r, 'attente'); }
    this.running = false; this.closing = null; this.hooks.end(this.order);
  }

  updateBalls(dt) {
    const busy = this.runners.some(r => !r.place && r.s > HILL.a - 45 && r.s < HILL.b - 8);
    if (busy && (this.ballTimer -= dt) <= 0) { this.ballTimer = rnd(1.2, 1.9); this.balls.push({ s: HILL.b, x: rnd(-EDGE + 1, EDGE - 1), y: 0, vy: 0, v: rnd(13, 18), r: BALL }); }
    for (const b of this.balls) { b.s -= b.v * dt; if (b.s < 311 || b.y < 0) { b.vy -= G * dt; b.y += b.vy * dt; } }
    this.balls = this.balls.filter(b => b.y > -40);
    for (const m of this.meteors) { m.t -= dt; if (m.t < 0 && !m.landed) { m.landed = true; for (const r of this.runners) { const d = hypot(r.s - m.s, r.x - m.x); if (d < m.r + 1.3 && r.y < 5) this.hit(r, (r.x - m.x) / (d || 1) * 9, (r.s - m.s) / (d || 1) * 9, 10); } } }
    this.meteors = this.meteors.filter(m => m.t > -1.2);
    for (const r of this.runners) if (!r.place) for (const b of this.balls) if (b.y >= 0 && r.y < 4.5 && hypot(r.s - b.s, r.x - b.x) < b.r + 1.1) this.hit(r, sign(r.x - b.x || 1) * 6, -11, 10);
  }
  separate() { // les coureurs se poussent au lieu de se traverser
    const l = this.runners.filter(r => ['run', 'air', 'wait'].includes(r.mode)).sort((a, b) => a.s - b.s);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length && l[j].s - l[i].s < 5; j++) {
      const a = l[i], b = l[j], reach = 1.3 * (a.scale + b.scale), dx = b.x - a.x, ds = b.s - a.s, d = hypot(dx, ds) || .01;
      if (d > reach || abs(a.y - b.y) > 3.5) continue;
      if (this.running) { if (a.giant > 0 && b.giant <= 0) this.hit(b, sign(dx || 1) * 10, 5, 9); else if (b.giant > 0 && a.giant <= 0) this.hit(a, sign(-dx || 1) * 10, 0, 9); }
      const push = (reach - d) * .25, ux = dx / d, us = ds / d * .4; a.x -= ux * push; b.x += ux * push; a.s -= us * push; b.s += us * push;
      for (const r of [a, b]) if (!gapAt(r.s)) r.x = clamp(r.x, -EDGE, EDGE);
    }
  }
}
