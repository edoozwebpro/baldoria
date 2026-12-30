// Tous les bruitages, fabriqués par le navigateur : aucun fichier, aucun droit d'auteur.
import { fabriquer } from './musique.js';
let ctx, out, noise, volume = .6; const last = {}, now = () => ctx.currentTime;
export function allumer() { // un navigateur n'autorise le son qu'après un clic
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = volume ** 2; const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 8; out.connect(soft).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume(); if (voulue) musique(true);
}
// La musique du menu : elle a son propre réglage, et s'efface doucement quand une partie commence.
let voulue = false, disque, platine, piste, forte = .5; const niveau = () => forte ** 2 * .8;
export async function musique(on) {
  voulue = on; if (!ctx) return; if (!on) { if (platine) { piste.gain.setTargetAtTime(0, now(), .22); platine.stop(now() + 1.4); platine = null; } return; }
  const b = await (disque ||= fabriquer()); if (!voulue || platine) return; piste = ctx.createGain(); piste.gain.setValueAtTime(0, now()); piste.gain.setTargetAtTime(niveau(), now(), .3); piste.connect(ctx.destination); platine = ctx.createBufferSource(); platine.buffer = b; platine.loop = true; platine.connect(piste); platine.start();
}
export function reglerMusique(v) { forte = v; if (platine) piste.gain.setTargetAtTime(niveau(), now(), .05); }
export const joueMusique = () => !!platine;
export function regler(v) { volume = v; if (ctx) out.gain.setTargetAtTime(v ** 2, now(), .02); }

/* ---------- Briques : une note, un souffle ---------- */
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function note(f0, f1, dur, { v = .3, type = 'sine', at = 0, attack = .006, wobble = 0, rate = 8, low = 0 } = {}) {
  const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, attack, dur, v * loud);
  if (wobble) { const l = ctx.createOscillator(), k = ctx.createGain(); l.frequency.value = rate; k.gain.value = wobble; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + .1); }
  let end = o; if (low) { const q = ctx.createBiquadFilter(); q.frequency.value = low; o.connect(q); end = q; } end.connect(g).connect(out); o.start(t); o.stop(t + attack + dur + .05);
}
function air(f0, f1, dur, { v = .3, type = 'bandpass', q = 1, at = 0, attack = .01 } = {}) {
  const t = now() + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, attack, dur, v * loud);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + attack + dur + .05);
}
let loud = 1; const tune = (l, step, o = {}, len = 1) => l.forEach((n, i) => { if (n) { const f = 440 * 2 ** ((n - 69) / 12); note(f, f, step * len * 1.6, { type: 'triangle', v: .28, at: i * step, ...o }); note(f * 2, f * 2, step * len, { type: 'square', v: .04, at: i * step, ...o, low: 2600 }); } });
const drum = (at = 0, v = .8) => { note(150, 42, .32, { v, at }); air(900, 200, .1, { v: v * .4, at }); };
const cheer = (dur, v = .3) => { for (const [f, k] of [[700, 1], [1300, .8], [2300, .4]]) air(f * .8, f * 1.15, dur, { v: v * k, q: .9, attack: .35 }); for (let i = 0; i < 7; i++) note(900 + Math.random() * 900, 1500 + Math.random() * 900, .25, { v: .025, at: .2 + Math.random() * dur * .6, attack: .06 }); };

/* ---------- Les sons du jeu : [écart minimal en secondes, fabrication] ---------- */
const SONS = {
  // Les menus
  tic: [.03, () => { note(980, 1240, .045, { type: 'triangle', v: .13 }); }],
  valide: [0, () => { note(523, 523, .07, { type: 'triangle', v: .26 }); note(784, 1046, .16, { type: 'triangle', v: .26, at: .06 }); air(2400, 5200, .1, { v: .06, at: .05 }); }],
  retour: [0, () => { note(660, 440, .09, { type: 'triangle', v: .22 }); note(392, 330, .12, { type: 'triangle', v: .18, at: .06 }); }],
  refus: [.2, () => { note(196, 185, .1, { type: 'square', v: .11, low: 900 }); note(165, 155, .16, { type: 'square', v: .11, at: .11, low: 900 }); }],
  entre: [0, () => { tune([60, 67, 72, 76, 79, 84], .06, { v: .22 }); drum(.36, .6); air(400, 3800, .5, { v: .14, at: .1 }); }],
  iris: [0, () => { air(3200, 260, .34, { v: .2, q: 1.4 }); note(620, 150, .3, { type: 'triangle', v: .14 }); }],
  // Départ, arrivée
  bip: [0, () => { note(523, 523, .2, { type: 'triangle', v: .45 }); note(1046, 1046, .12, { v: .12 }); }],
  go: [0, () => { note(1046, 1046, .6, { type: 'triangle', v: .45 }); note(1568, 1568, .5, { v: .2 }); cheer(1.4, .22); }],
  gagne: [0, () => { tune([67, 67, 67, 72, 0, 67, 72, 76], .12); drum(.36, .5); cheer(3, .34); }],
  arrive: [.25, () => tune([79, 84], .07, { v: .16 })],
  podium: [0, () => { tune([60, 64, 67, 72, 0, 69, 72, 77, 0, 71, 74, 79, 84], .14, { v: .24 }); drum(0, .5); drum(1.68, .6); cheer(3.6, .3); }],
  annonce: [0, () => { for (let i = 0; i < 16; i++) air(2600, 1500, .05, { v: .07 + i * .013, at: i * .115 }); note(180, 520, 1.85, { type: 'sawtooth', v: .07, attack: .6, low: 1200 }); }],
  // Pendant la course
  choc: [.09, () => { note(230, 60, .16, { v: .5 }); air(1500, 400, .09, { v: .35 }); if (Math.random() < .3) note(700, 260, .28, { type: 'triangle', v: .14, at: .04, wobble: 50, rate: 14 }); }],
  tombe: [.3, () => note(1250, 210, .75, { type: 'triangle', v: .17, wobble: 25, rate: 9 })],
  boing: [.1, () => note(170, 470, .3, { type: 'triangle', v: .32, wobble: 90, rate: 17 })],
  ressort: [.12, () => { note(200, 950, .42, { type: 'triangle', v: .3, wobble: 60, rate: 20 }); air(500, 2400, .4, { v: .1 }); }],
  boost: [.14, () => { air(500, 3600, .4, { v: .2, q: 1.6 }); note(330, 880, .26, { type: 'triangle', v: .1 }); }],
  porte: [.12, () => { note(140, 80, .1, { type: 'square', v: .2, low: 700 }); note(190, 120, .08, { type: 'square', v: .14, at: .07, low: 900 }); }],
  boum: [.1, () => { note(120, 34, .4, { v: .55 }); air(700, 90, .34, { v: .45, type: 'lowpass' }); }],
  // Le chat
  patte: [.12, () => { air(700, 2600, .16, { v: .2, q: 2 }); note(260, 820, .2, { type: 'triangle', v: .22, wobble: 40, rate: 24 }); note(700, 420, .1, { type: 'square', v: .1, at: .26, low: 1500 }); }],
  bulle: [.12, () => { note(520, 1500, .16, { v: .2 }); note(1500, 900, .2, { v: .1, at: .1, wobble: 60, rate: 18 }); }],
  vote: [0, () => tune([76, 0, 76, 81], .09, { v: .2 })],
  // Ceux qui soutiennent la chaîne
  merci: [.3, () => { for (const [i, n] of [88, 93].entries()) { const f = 440 * 2 ** ((n - 69) / 12); note(f, f, i ? .5 : .09, { type: 'square', v: .1, at: i * .085, low: 5200 }); note(f, f, i ? .6 : .1, { v: .2, at: i * .085 }); } }],
  or: [0, () => { tune([72, 76, 79, 84, 0, 79, 84, 88], .11, { v: .24 }); for (let i = 0; i < 9; i++) note(2100 + (i * 377) % 1300, 2100 + (i * 377) % 1300, .22, { v: .07, at: .5 + i * .07 }); cheer(2, .2); }],
  // Un son par événement
  turbo: [0, () => { for (let i = 0; i < 3; i++) note(110 + i * 40, 520 + i * 90, .4, { type: 'sawtooth', v: .13, at: i * .22, low: 1600 }); air(400, 4000, 1.1, { v: .24 }); }],
  ballons: [0, () => { for (let i = 0; i < 5; i++) note(1700 - i * 90, 420, .5, { v: .1, at: i * .22 }); }],
  geant: [0, () => { note(420, 62, .9, { type: 'sawtooth', v: .2, low: 900 }); for (const i of [0, 1, 2]) drum(.8 + i * .42, .75); }],
  lune: [0, () => { tune([72, 76, 79, 83, 88, 91], .13, { v: .15, attack: .05 }, 2.4); note(300, 620, 1.7, { v: .12, wobble: 22, rate: 5, attack: .3 }); }],
  vent: [0, () => { air(320, 1300, 1.5, { v: .55, q: 3.5, attack: .5 }); air(900, 380, 2, { v: .4, q: 4, at: 1, attack: .4 }); }],
  cadeaux: [0, () => tune([84, 88, 91, 96, 91, 96, 100], .075, { v: .19 })],
  echange: [0, () => { note(260, 1300, .28, { v: .24, wobble: 60, rate: 22 }); note(1300, 260, .3, { v: .24, at: .3, wobble: 60, rate: 22 }); air(3000, 600, .5, { v: .14 }); }],
  bananes: [0, () => { for (let i = 0; i < 4; i++) note(520 + i % 2 * 260, 880 - i % 2 * 200, .13, { type: 'sawtooth', v: .13, at: i * .15, low: 1500 }); note(900, 170, .5, { type: 'triangle', v: .24, at: .65 }); }],
  defile: [0, () => { tune([67, 72, 72, 76, 74, 72, 74, 67, 67, 74, 74, 77, 76], .16, { v: .22 }); for (let i = 0; i < 7; i++) drum(i * .32, .38); }],
  eruption: [0, () => { note(58, 30, 2.4, { type: 'sawtooth', v: .42, low: 220, attack: .15 }); air(180, 60, 2.6, { v: .9, type: 'lowpass', attack: .12 }); drum(.05, .9); air(2400, 500, 1.2, { v: .2, at: .1 }); }],
  avalanche: [0, () => { air(3200, 900, .16, { v: .5 }); air(110, 420, 3, { v: 1, type: 'lowpass', attack: .9 }); air(700, 1700, 2.6, { v: .22, attack: 1 }); }],
  requin: [0, () => { [0, .62, 1.12, 1.5, 1.78, 2, 2.18, 2.36].forEach((t, i) => note(i % 2 ? 87 : 82, i % 2 ? 87 : 82, .24, { type: 'sawtooth', v: .3, at: t, low: 520, attack: .03 })); air(300, 900, 1.2, { v: .2, at: 1.6, attack: .5 }); }],
  fantome: [0, () => { note(280, 640, 1, { v: .24, wobble: 16, rate: 6, attack: .3 }); note(640, 230, 1.5, { v: .24, wobble: 20, rate: 6, attack: .1, at: .95 }); note(424, 960, 1, { v: .07, wobble: 20, rate: 5.4, attack: .4 }); air(900, 400, 2.2, { v: .12, q: 5, attack: .6 }); }],
  rocher: [0, () => { note(56, 34, 3.4, { type: 'sawtooth', v: .4, low: 190, attack: .5, wobble: 7, rate: 9 }); air(120, 260, 3.6, { v: .9, type: 'lowpass', attack: .7 }); for (let i = 0; i < 9; i++) drum(.1 + i * .36 - i * i * .008, .42); air(2200, 700, .5, { v: .16 }); }],
  gommes: [0, () => { for (let i = 0; i < 4; i++) { note(240 + i * 50, 980 + i * 130, .42, { type: 'triangle', v: .22, at: i * .3, attack: .1, wobble: 26, rate: 13 }); note(1700 + i * 160, 700, .07, { v: .24, at: i * .3 + .47 }); air(2600, 1500, .05, { v: .16, at: i * .3 + .47 }); } }],
  train: [0, () => { for (const [t, d] of [[0, .45], [.6, 1.25]]) for (const f of [311, 370, 440, 554]) note(f, f * .985, d, { type: 'sawtooth', v: .1, at: t, attack: .05, low: 1900, wobble: 4, rate: 6 }); for (let i = 0; i < 14; i++) air(i % 4 ? 900 : 1500, 420, .11, { v: i % 4 ? .3 : .5, at: .1 + i * .17 }); note(48, 44, 2.6, { type: 'sawtooth', v: .25, low: 180, attack: .3 }); }],
  lait: [0, () => { air(260, 1500, 1.5, { v: .75, type: 'lowpass', attack: .7 }); air(1800, 500, 1.7, { v: .4, q: .7, at: 1.1, attack: .15 }); for (let i = 0; i < 7; i++) note(210 + (i * 83) % 190, 420 + (i * 61) % 260, .13, { v: .2, at: .25 + i * .19 }); }],
  kaiju: [0, () => { drum(0, .9); drum(.55, .9); note(190, 330, .5, { type: 'sawtooth', v: .3, at: 1, attack: .12, low: 1100, wobble: 14, rate: 21 }); note(330, 70, 1.5, { type: 'sawtooth', v: .38, at: 1.5, attack: .05, low: 1000, wobble: 20, rate: 24 }); note(168, 40, 1.6, { type: 'square', v: .2, at: 1.45, low: 500 }); air(1200, 260, 1.7, { v: .35, q: 1.4, at: 1.35, attack: .2 }); }],
  pas: [.25, () => { note(92, 27, .62, { v: .8 }); air(420, 60, .55, { v: .7, type: 'lowpass' }); air(1700, 500, .16, { v: .2 }); }],
  trounoir: [0, () => { note(330, 32, 4, { type: 'sawtooth', v: .26, wobble: 12, rate: 5, low: 700, attack: .4 }); air(2200, 90, 4, { v: .5, q: 2, attack: .8 }); drum(4.25, .9); air(200, 2600, .5, { v: .35, at: 4.2 }); }],
};
const NIVEAU = { vent: 4, annonce: 2.4, boost: 1.9, ballons: 2.8, turbo: 2.5, avalanche: 2, bananes: 1.6, tombe: 1.5, fantome: 1.6, requin: 1.3, echange: 1.3 }; // pour que tous s'entendent à peu près pareil
export const NOMS = Object.keys(SONS);
export function son(name, force = 1) { // « force » : 1 près de la caméra, 0 au loin
  if (!ctx || ctx.state !== 'running' || volume <= 0 || force < .05) return; const [gap, make] = SONS[name]; if (now() - (last[name] ?? -9) < gap) return; last[name] = now(); loud = force * (NIVEAU[name] || 1); make();
}
export async function mesurer(name) { // pour les essais : fabrique le son hors écoute et renvoie son niveau, sa durée et ses coupures
  const keep = [ctx, out, noise, loud], c = new OfflineAudioContext(1, 44100 * 5, 44100); ctx = c; out = c.createGain(); out.connect(c.destination); noise = c.createBuffer(1, 88200, 44100); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; loud = NIVEAU[name] || 1;
  SONS[name][1](); [ctx, out, noise, loud] = keep; const d = (await c.startRendering()).getChannelData(0); return d;
}
