// Entre deux écrans, l'image se referme en forme de tête de chat, puis se rouvre. Partagé par la course et le quiz.
// eslint-disable-next-line no-unused-vars
const rideau = (() => {
  const TETE = 'M-9 1C-9.5-3-9-9-8-11.5C-6-10.5-4-8.5-3-7.6C-1-8 1-8 3-7.6C4-8.5 6-10.5 8-11.5C9-9 9.5-3 9 1C9 6 5 9 0 9S-9 6-9 1Z', ASTUCES = [
    '!grab attrape le chat juste devant toi, toutes les 30 secondes', '!bouclier encaisse un choc, puis il éclate', '!allez et un pseudo : tu donnes un petit coup de vitesse à quelqu’un d’autre', '!play 5 ou !play jaune : c’est toi qui choisis ta couleur', '!records affiche les meilleurs temps entre deux courses',
    'Le premier marque 25 points, le deuxième 22, le troisième 20', 'Deux chemins : l’un n’est jamais beaucoup plus court que l’autre', 'Au quiz, plus tu trouves tôt, plus tu marques de points', 'Au quiz, seule ta première réponse compte', 'Pendant un vote, écris juste 1, 2 ou 3', 'Touche C : la caméra est à toi, avec ZQSD et le clic droit', 'Les points repartent de zéro à chaque nouvelle saison, mais rien n’est effacé'];
  const boite = document.createElement('div'); boite.id = 'rideau'; boite.hidden = true; boite.innerHTML = '<canvas></canvas><div class="attente"><p class="pattes"><i></i><i></i><i></i><i></i></p><p class="astuce" role="status"></p></div>';
  const style = document.createElement('style'); style.textContent = `#rideau{position:fixed;inset:0;z-index:50}#rideau canvas{width:100%;height:100%;display:block}#rideau .attente{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:26px;color:#fff;font:800 clamp(18px,1.7vw,32px)/1.25 Grandstander,"Trebuchet MS",sans-serif;text-align:center;visibility:hidden}
#rideau[data-ferme] .attente{visibility:visible;animation:rideau-vient .25s .45s backwards}#rideau p{margin:0;max-width:26em;text-wrap:balance}#rideau .pattes{display:flex;gap:30px;height:70px;align-items:center}
#rideau i{width:44px;height:44px;background:#ffd21f;opacity:.16;animation:rideau-pas 1.6s infinite;clip-path:path('M22 21C31 21 36 28 36 34C36 41 29 42 22 42S8 41 8 34C8 28 13 21 22 21ZM7 14A5 6.500 0 1 1 7 27.400A5 6.500 0 1 1 7 14ZM16 2A5 7 0 1 1 16 16A5 7 0 1 1 16 2ZM28 2A5 7 0 1 1 28 16A5 7 0 1 1 28 2ZM37 14A5 6.500 0 1 1 37 27.400A5 6.500 0 1 1 37 14Z')}
#rideau i:nth-child(odd){transform:translateY(-11px) rotate(84deg)}#rideau i:nth-child(even){transform:translateY(11px) rotate(96deg)}#rideau i:nth-child(2){animation-delay:.25s}#rideau i:nth-child(3){animation-delay:.5s}#rideau i:nth-child(4){animation-delay:.75s}
@keyframes rideau-pas{0%,60%,100%{opacity:.16}8%,38%{opacity:1}}@keyframes rideau-vient{from{opacity:0}}`; document.head.append(style); document.body.append(boite);
  const c = boite.firstChild, g = c.getContext('2d'), tete = new Path2D(TETE); let ouvert = 1, tour = 0, numero = Math.floor(Math.random() * ASTUCES.length);
  function peindre(k) { // k : 0 fermé, 1 grand ouvert
    const d = Math.min(1.5, devicePixelRatio), W = Math.round(innerWidth * d), H = Math.round(innerHeight * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#17131a'; g.fillRect(0, 0, W, H); if (k <= 0) return;
    const r = Math.hypot(W, H) / 11 * k; g.setTransform(r, 0, 0, r, W / 2, H / 2 + r); g.rotate((1 - k) * -.25); g.lineWidth = 1.3; g.lineJoin = 'round'; g.strokeStyle = '#ffd21f'; g.stroke(tete); g.globalCompositeOperation = 'destination-out'; g.fill(tete);
  }
  const vite = () => window.frozen || matchMedia('(prefers-reduced-motion:reduce)').matches;
  function animer(de, vers, ms, courbe) { const moi = ++tour; return new Promise(ok => { const t0 = performance.now(), pas = t => { if (moi !== tour) return ok(false); const u = Math.min(1, Math.max(0, (t - t0) / ms)); ouvert = de + (vers - de) * courbe(u); peindre(ouvert); u < 1 ? requestAnimationFrame(pas) : ok(true); }; requestAnimationFrame(pas); setTimeout(() => { if (moi === tour && ouvert !== vers) { ouvert = vers; peindre(vers); ok(true); } }, ms + 500); }); }
  return {
    get ferme() { return !boite.hidden && ouvert <= 0; },
    async fermer(ms = 380) { boite.querySelector('.astuce').textContent = ASTUCES[numero++ % ASTUCES.length]; if (vite()) ms = 0; if (boite.hidden) ouvert = 1; peindre(ouvert); boite.hidden = false; if (ouvert > 0 && ms) await animer(ouvert, 0, ms, u => u * u * (3 - 2 * u)); ouvert = 0; peindre(0); boite.setAttribute('data-ferme', ''); },
    async ouvrir(ms = 520) { if (boite.hidden) return; boite.removeAttribute('data-ferme'); if (vite()) { boite.hidden = true; ouvert = 1; return; } if (await animer(ouvert, 1, ms, u => u * u * u * .85 + u * .15)) boite.hidden = true; },
    d_emblee() { ouvert = 0; peindre(0); boite.hidden = false; boite.querySelector('.astuce').textContent = ASTUCES[numero++ % ASTUCES.length]; boite.setAttribute('data-ferme', ''); }, // la page s'ouvre déjà dans le noir
  };
})();
