'use strict';
// Questions chargées en direct depuis QuizzAPI (https://quizzapi.fr), API de quiz contributive en français.
// Rien n'est envoyé sur les joueurs. Sans connexion, le jeu continue avec ses propres questions.
const ONLINE_LEVELS = { facile: 'FACILE', normal: 'MOYEN', difficile: 'DIFFICILE' };
let onlineQuestions = [];
let onlineLoading = null;

function cleanOnline(raw, level) {
  if (!raw || typeof raw.question !== 'string' || typeof raw.answer !== 'string' || !Array.isArray(raw.badAnswers)) return null;
  const all = [raw.answer, ...raw.badAnswers.slice(0, 3)].map(s => String(s).trim());
  if (all.length !== 4 || all.some(s => !s || s.length > 90) || new Set(all.map(plain)).size !== 4) return null;
  const q = raw.question.trim();
  if (!q || q.length > 220) return null;
  return { q, good: all[0], all, why: '', theme: 'CULTURE', level, kind: 'en ligne ' + raw.category };
}

// Recharge un lot de 100 questions par niveau. Un échec garde les questions déjà reçues.
function loadOnline() {
  if (onlineLoading) return onlineLoading;
  $('onlineStatus').textContent = 'Chargement des questions en ligne…';
  onlineLoading = Promise.allSettled(Object.entries(ONLINE_LEVELS).map(async ([difficulty, level]) => {
    const res = await fetch(`https://quizzapi.fr/api/v2/quiz?limit=100&difficulty=${difficulty}`, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return (await res.json()).quizzes.map(x => cleanOnline(x, level)).filter(Boolean);
  })).then(results => {
    const known = new Map(onlineQuestions.map(x => [x.q, x]));
    results.forEach(r => { if (r.status === 'fulfilled') r.value.forEach(x => known.set(x.q, x)); });
    onlineQuestions = [...known.values()];
    onlineLoading = null;
    $('onlineStatus').textContent = onlineQuestions.length
      ? `${onlineQuestions.length} questions en ligne prêtes.`
      : 'Questions en ligne indisponibles : le quiz utilise les questions du jeu.';
  });
  return onlineLoading;
}
