// Les records de tous les temps : les trois meilleurs coureurs de chaque map, gardés d'un live à l'autre.
export const chrono = t => { const c = Math.round(t * 100), m = Math.floor(c / 6000); return `${m}:${String(Math.floor(c / 100) % 60).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`; };
export const PASSAGES = 24; // le temps du record tous les 1/24 de la piste : son fantôme se promène sur le profil pendant la course
const GARDES = 3, texte = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n;
const bon = r => r && texte(r.login, 40) && texte(r.name, 40) && /^#[0-9a-f]{6}$/i.test(r.color) && r.t > 20 && r.t < 900 && r.date > 0;
const ranger = l => { const vus = new Set(); return l.filter(bon).sort((a, b) => a.t - b.t || a.date - b.date).filter(r => !vus.has(r.login) && vus.add(r.login)).slice(0, GARDES).map(({ login, name, color, t, date, p }) => ({ login, name, color, t, date, ...Array.isArray(p) && p.length === PASSAGES && p.every((v, i) => v > (p[i - 1] || 0)) && { p } })); };

export function creerRecords(store, ids, maintenant = Date.now) {
  const lire = (o, d = {}) => Object.fromEntries(ids.map(id => [id, ranger([...(d[id] || []), ...(Array.isArray(o?.[id]) ? o[id] : [])])])); let d = lire(store.get('records', {}));
  const garder = () => store.set('records', d);
  return {
    meilleur: id => d[id]?.[0], trio: id => d[id] || [],
    essayer(id, r) { // renvoie { avant } si c'est un nouveau record de la map
      const avant = d[id][0]; d[id] = ranger([...d[id], { login: r.login, name: r.name, color: r.color, t: Math.round(r.finish * 100) / 100, date: maintenant(), p: [...(r.passages || []), Math.round(r.finish * 100) / 100] }]); garder();
      return d[id][0] && d[id][0] !== avant && d[id][0].login === r.login && (!avant || d[id][0].t < avant.t) ? { avant } : null;
    },
    fantome(id, t) { const m = d[id]?.[0]; if (!m?.p) return null; let i = 0; while (i < PASSAGES && m.p[i] < t) i++; const a = i ? m.p[i - 1] : 0, b = i < PASSAGES ? m.p[i] : a + 1; return Math.min(1, (i + (i < PASSAGES ? (t - a) / (b - a) : 0)) / PASSAGES); }, // où en était le record à cet instant, de 0 à 1
    effacer(id) { d[id] = []; garder(); }, exporter: () => d,
    reprendre(o) { const n = ids.reduce((t, id) => t + (Array.isArray(o?.[id]) ? o[id].filter(bon).length : 0), 0); if (n) { d = lire(o, d); garder(); } return n; }, // on garde le meilleur des deux
  };
}
