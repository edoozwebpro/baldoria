// Le registre : tous ceux qui ont joué, à la course et au quiz, mois par mois et saison par saison. Partagé par les deux pages.
// d.cases['1|2026-12'].course.login = [courses, points, victoires, podiums, grands prix] ; pour le quiz : [parties, points, victoires, podiums]
// eslint-disable-next-line no-unused-vars
function creerJoueurs(store, maintenant = Date.now) {
  const AVANT = '0|', LONG = { course: 5, quiz: 4 }, objet = o => o && typeof o === 'object' && !Array.isArray(o), couleur = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8a94ad';
  const nombres = (v, n) => Array.from({ length: n }, (_, i) => Number.isFinite(v?.[i]) && v[i] > 0 ? Math.round(v[i]) : 0), plus = (a, b) => a.map((x, i) => x + (b[i] || 0));
  // Tout ce qui vient du disque ou d'un fichier est relu avec méfiance : ce qui n'a pas la bonne forme est laissé de côté.
  function lire(o) {
    const d = { saisons: [], gens: {}, cases: {} };
    for (const s of Array.isArray(o?.saisons) ? o.saisons : []) if (s?.debut > 0) d.saisons.push({ nom: String(s.nom || '').slice(0, 30), debut: +s.debut });
    if (objet(o?.gens)) for (const [login, g] of Object.entries(o.gens)) if (objet(g) && login.length <= 40) d.gens[login] = { name: String(g.name || login).slice(0, 40), color: couleur(g.color), vu: +g.vu || 0, ...g.id && { id: String(g.id).slice(0, 20) } };
    if (objet(o?.cases)) for (const [cle, c] of Object.entries(o.cases)) if (/^\d+\|(\d{4}-\d\d)?$/.test(cle) && objet(c)) for (const jeu in LONG) if (objet(c[jeu])) for (const [login, v] of Object.entries(c[jeu])) if (d.gens[login] && Array.isArray(v)) ((d.cases[cle] ||= {})[jeu] ||= {})[login] = nombres(v, LONG[jeu]);
    if (!d.saisons.length) d.saisons.push({ nom: '', debut: maintenant() }); return d;
  }
  const brut = store.get('registre', null); let d = lire(brut);
  if (!brut) { // première fois : on reprend ce que le jeu savait déjà. Sans date, cela compte seulement dans « Depuis toujours ».
    const v = store.get('victoires', {}), r = Object.values(store.get('records', {})).flat(), qui = (login, name, c) => { if (login && !login.startsWith('~')) d.gens[login] ||= { name: String(name || login).slice(0, 40), color: couleur(c), vu: 0 }; };
    for (const x of r) qui(x?.login, x?.name, x?.color); for (const [login, x] of Object.entries(objet(v) ? v : {})) if (x?.n > 0) { qui(login, x.name); ((d.cases[AVANT] ||= {}).course ||= {})[login] = [x.n, 0, x.n, x.n, 0]; }
    for (const p of store.get('players', [])) if (p?.score > 0) { qui(p.login, p.name, p.color); ((d.cases[AVANT] ||= {}).quiz ||= {})[p.login] = [0, p.score, 0, 0]; }
  }
  let parId = new Map(Object.entries(d.gens).filter(([, g]) => g.id).map(([login, g]) => [g.id, login]));
  const garder = () => store.set('registre', d), moisDe = t => { const j = new Date(t); return `${j.getFullYear()}-${String(j.getMonth() + 1).padStart(2, '0')}`; };
  function connaitre({ login, name, color, id }) { // quelqu'un qui a changé de pseudo garde ses résultats : Twitch donne un numéro qui ne change jamais
    const avant = id && parId.get(id); if (avant && avant !== login) { for (const c of Object.values(d.cases)) for (const jeu in c) if (c[jeu][avant]) { c[jeu][login] = c[jeu][login] ? plus(c[jeu][login], c[jeu][avant]) : c[jeu][avant]; delete c[jeu][avant]; } delete d.gens[avant]; }
    d.gens[login] = { name: String(name).slice(0, 40), color: couleur(color || d.gens[login]?.color), vu: maintenant(), ...(id || d.gens[login]?.id) && { id: id || d.gens[login].id } }; if (id) parId.set(id, login);
  }
  function noter(jeu, login, v) { const c = (d.cases[`${d.saisons.length}|${moisDe(maintenant())}`] ||= {})[jeu] ||= {}; c[login] = plus(c[login] || nombres([], LONG[jeu]), v); }
  const garde = (cle, { mois, saison } = {}) => { const [s, m] = cle.split('|'); return (!mois || m === mois) && (!saison || +s === saison); };
  const nomme = (jeu, login, v) => ({ login, ...d.gens[login], jeu, parties: v[0], points: v[1], victoires: v[2], podiums: v[3], gp: v[4] || 0 });
  return {
    // « liste » : ceux qui viennent de finir, avec leur place et leurs points. Les faux joueurs (« ~ ») ne comptent pas.
    partie(jeu, liste) { const l = liste.filter(p => !p.login.startsWith('~')); if (!l.length) return; for (const p of l) { connaitre(p); noter(jeu, p.login, [1, p.points || 0, +(p.place === 1), +(p.place <= 3), 0]); } garder(); },
    grandPrix(p) { if (p.login.startsWith('~')) return; connaitre(p); noter('course', p.login, [0, 0, 0, 0, 1]); garder(); },
    classement(jeu, periode, tri = 'points') {
      const t = {}; for (const [cle, c] of Object.entries(d.cases)) if (garde(cle, periode)) for (const [login, v] of Object.entries(c[jeu] || {})) t[login] = t[login] ? plus(t[login], v) : v;
      const l = Object.entries(t).map(([login, v]) => nomme(jeu, login, v)), ordre = [tri, 'points', 'victoires', 'podiums', 'parties'];
      return l.sort((a, b) => { if (tri === 'name') return a.name.localeCompare(b.name, 'fr'); for (const k of ordre) if (a[k] !== b[k]) return b[k] - a[k]; return a.name.localeCompare(b.name, 'fr'); });
    },
    mois(jeu) { const m = new Set([moisDe(maintenant())]); for (const [cle, c] of Object.entries(d.cases)) if (c[jeu] && cle.split('|')[1]) m.add(cle.split('|')[1]); return [...m].sort(); }, // du plus ancien au plus récent
    get saisons() { return d.saisons.map((s, i) => ({ n: i + 1, nom: s.nom || `Saison ${i + 1}`, debut: s.debut, fin: d.saisons[i + 1]?.debut || 0 })); },
    nouvelleSaison(nom = '') { d.saisons.push({ nom: String(nom).trim().slice(0, 30), debut: maintenant() }); garder(); }, renommerSaison(n, nom) { if (d.saisons[n - 1]) { d.saisons[n - 1].nom = String(nom).trim().slice(0, 30); garder(); } },
    qui: login => d.gens[login] && { login, ...d.gens[login] }, get nombre() { return Object.keys(d.gens).length; },
    exporter: () => d,
    reprendre(o) { // on garde, pour chacun et pour chaque mois, le plus grand des deux chiffres : reprendre deux fois le même fichier ne double rien
      if (!objet(o?.gens) || !Object.keys(o.gens).length) return 0; const n = lire(o); if (n.saisons.length > d.saisons.length || n.saisons[0].debut < d.saisons[0].debut && n.saisons.length === d.saisons.length) d.saisons = n.saisons;
      for (const [login, g] of Object.entries(n.gens)) if (!d.gens[login] || g.vu > d.gens[login].vu) d.gens[login] = g;
      for (const [cle, c] of Object.entries(n.cases)) for (const jeu in c) for (const [login, v] of Object.entries(c[jeu])) { const mien = (d.cases[cle] ||= {})[jeu] ||= {}; mien[login] = v.map((x, i) => Math.max(x, mien[login]?.[i] || 0)); }
      parId = new Map(Object.entries(d.gens).filter(([, g]) => g.id).map(([login, g]) => [g.id, login])); garder(); return Object.keys(n.gens).length;
    },
  };
}
