// La musique du menu : une petite fanfare de kermesse, jouée par le navigateur (aucun fichier, aucun droit d'auteur).
// Seize mesures calculées d'avance dans une boucle parfaite : même si le jeu charge un circuit, elle ne saute pas.
const TEMPO = 118, T = 60 / TEMPO, SWING = .16, hz = n => 440 * 2 ** ((n - 69) / 12);
const GRILLE = [[48, [64, 67, 72]], [45, [64, 69, 72]], [41, [65, 69, 72]], [43, [65, 71, 74]], [48, [64, 67, 72]], [45, [64, 69, 72]], [41, [65, 69, 72], 43, [65, 71, 74]], [48, [64, 67, 72]],
  [41, [65, 69, 72]], [48, [64, 67, 72]], [50, [65, 69, 74], 43, [65, 71, 74]], [48, [64, 67, 72]], [41, [65, 69, 72]], [40, [64, 67, 72]], [50, [66, 69, 72]], [43, [65, 71, 74]]];
const AIR = ['76 . 79 . 81 79 . 76', '. 72 . 74 76 . . .', '77 . 81 . 84 81 . 77', '. 74 . 76 74 . 71 .', '76 . 79 . 81 79 . 84', '. 81 . 79 76 . . .', '77 76 74 . 79 77 76 74', '72 . . 79 84 . . .',
  '81 . . 84 . 81 . 77', '79 . . 76 . 72 . .', '74 . 77 . 81 . 79 77', '76 . . . 79 . . .', '81 . . 84 . 86 84 81', '79 . . 76 . 79 . .', '78 . 81 . 84 . 81 78', '79 . 83 . 86 . 79 .'].map(l => l.split(' ').map(n => +n || 0));
export const DUREE = GRILLE.length * 4 * T;

export async function fabriquer(rate = 44100) {
  const queue = 1.5, o = new OfflineAudioContext(2, Math.ceil((DUREE + queue) * rate), rate), bruit = o.createBuffer(1, rate, rate), d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const bus = o.createGain(), colle = o.createDynamicsCompressor(); colle.threshold.value = -16; colle.ratio.value = 3; bus.connect(colle).connect(o.destination);
  const cote = p => { const n = o.createStereoPanner(); n.pan.value = p; n.connect(bus); return n; }, gauche = cote(-.32), droite = cote(.3), centre = cote(0), large = cote(.12);
  const piece = o.createConvolver(), ir = o.createBuffer(2, rate * .9, rate); for (const c of [0, 1]) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.4; } piece.buffer = ir; const salle = o.createGain(); salle.gain.value = .11; piece.connect(salle).connect(bus); // un peu de salle autour
  const env = (t, a, v, r) => { const g = o.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + r); return g; };
  const osc = (type, f, t, fin, vers, desaccord = 0) => { const q = o.createOscillator(); q.type = type; q.frequency.value = f; q.detune.value = desaccord; q.connect(vers); q.start(t); q.stop(fin); return q; };
  const souffle = (t, dur, f, v, type, vers) => { const s = o.createBufferSource(), q = o.createBiquadFilter(), g = env(t, .001, v, dur); s.buffer = bruit; q.type = type; q.frequency.value = f; s.connect(q).connect(g).connect(vers); s.start(t, Math.random() * .7); s.stop(t + dur + .05); };
  const basse = (n, t, dur) => { const g = env(t, .008, .5, dur), q = o.createBiquadFilter(); q.frequency.value = 620; q.connect(g).connect(centre); osc('triangle', hz(n), t, t + dur + .1, q); osc('square', hz(n), t, t + dur + .1, (() => { const k = o.createGain(); k.gain.value = .18; k.connect(q); return k; })()); };
  const accordeon = (l, t, dur) => { const g = env(t, .014, .085, dur), q = o.createBiquadFilter(); q.frequency.value = 2100; q.Q.value = .6; q.connect(g); g.connect(gauche); g.connect(piece); for (const n of l) for (const c of [-9, 8]) osc('sawtooth', hz(n - 12), t, t + dur + .1, q, c); };
  const marimba = (n, t, v = .3) => { for (const [k, a, r] of [[1, 1, .42], [4, .28, .1], [9.6, .1, .04]]) { const g = env(t, .002, v * a, r); g.connect(droite); g.connect(piece); osc('sine', hz(n) * k, t, t + r + .1, g); } };
  const sifflet = (n, t, dur) => { const g = o.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .05); g.gain.setValueAtTime(.09, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur); g.connect(large); g.connect(piece); const s = osc('sine', hz(n), t, t + dur + .05, g), l = o.createOscillator(), k = o.createGain(); s.frequency.setValueAtTime(hz(n) * .955, t); s.frequency.exponentialRampToValueAtTime(hz(n), t + .06); l.frequency.value = 5.6; k.gain.value = hz(n) * .009; l.connect(k).connect(s.frequency); l.start(t + .1); l.stop(t + dur + .05); };
  const caisse = t => { const g = env(t, .002, .75, .17), s = osc('sine', 140, t, t + .25, g); s.frequency.exponentialRampToValueAtTime(46, t + .1); g.connect(centre); };
  const claire = (t, v = .2) => { souffle(t, .11, 1900, v, 'bandpass', large); souffle(t, .07, 5200, v * .6, 'highpass', large); };
  GRILLE.forEach((m, i) => {
    const t0 = i * 4 * T, b = i >= 8, croche = k => t0 + (k + (k % 2 ? SWING * 2 : 0)) * T / 2;
    for (let k = 0; k < 4; k++) { const [fond, accord] = m.length > 2 && k > 1 ? m.slice(2) : m; if (k % 2 === 0) basse(k && m.length < 3 ? fond - 5 + (fond < 45 ? 12 : 0) : fond, croche(k * 2), .3); accordeon(accord, croche(k * 2 + 1), .1); if (b && k % 2) accordeon(accord, croche(k * 2), .05); }
    basse((GRILLE[(i + 1) % 16][0]) - (i % 2 ? 1 : 2), croche(7), .12); caisse(croche(0)); caisse(croche(4)); if (i % 4 === 3) caisse(croche(7)); claire(croche(2)); claire(croche(6)); if (i % 8 === 7) for (const k of [4, 5, 6, 7]) claire(croche(k), .1 + (k - 3) * .035);
    for (let k = 0; k < 8; k++) souffle(croche(k), .035, 7800, k % 2 ? .05 : .028, 'highpass', gauche);
    AIR[i].forEach((n, k) => { if (!n) return; marimba(n, croche(k), b ? .2 : .3); if (b) { let l = 1; while (k + l < 8 && !AIR[i][k + l]) l++; sifflet(n + 12, croche(k), Math.min(l, 3) * T / 2 * .95); } else if (i % 4 === 0 && k > 3) marimba(n - 5, croche(k), .1); });
  });
  const brut = await o.startRendering(), N = Math.round(DUREE * rate), out = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: rate }); let pic = 0;
  for (const c of [0, 1]) { const a = brut.getChannelData(c), q = out.getChannelData(c); q.set(a.subarray(0, N)); for (let i = N; i < a.length; i++) q[i - N] += a[i]; for (const x of q) pic = Math.max(pic, Math.abs(x)); } // ce qui résonne après la fin revient au début
  for (const c of [0, 1]) { const q = out.getChannelData(c); for (let i = 0; i < N; i++) q[i] *= .8 / pic; } return out;
}
