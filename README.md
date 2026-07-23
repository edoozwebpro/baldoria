# Baldoria 🍕

Site web immersif et cinématographique pour une pizzeria artisanale.
Une **expérience pilotée uniquement par le scroll** : le visiteur descend la rue,
entre dans la salle, s'approche du four, voit la pizza se garnir ingrédient par
ingrédient, l'accompagne dans le four à bois, assiste à la cuisson, puis
découvre la pizza servie — comme un unique plan-séquence.

## Stack

- **Next.js 14** (App Router) + **TypeScript**
- **Tailwind CSS** (palette : noir, beige, crème, rouge tomate, orange feu, bois foncé)
- **GSAP + ScrollTrigger** — animations pilotées par le scroll
- **Lenis** — défilement fluide (inertie) synchronisé avec GSAP
- **Framer Motion** — révélations et micro-interactions des cartes

## Les 7 chapitres

1. **La rue** — façade, enseigne, titre, invitation à scroller
2. **Entrer** — les portes s'ouvrent, on pénètre dans la salle
3. **Direction le four** — travelling vers le plan de travail, découverte de la pâte
4. **Création de la pizza** — le scroll fait tomber chaque ingrédient (rebond, rotation, particules)
5. **Enfournement** — la pizza glisse dans le four, la porte s'ouvre, flammes
6. **La cuisson** — braises, étincelles, distorsion de chaleur, le fromage fond
7. **Pizza terminée** — sortie du four, mouvement circulaire, puis cartes d'infos

## Démarrer

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # build de production
```

## Vos photos

Aucune image n'est générée : déposez vos photos dans `public/assets/`.
Voir **[`public/assets/README.md`](public/assets/README.md)** pour la liste exacte
des fichiers attendus. L'unique source de vérité des chemins est
[`src/lib/assets.ts`](src/lib/assets.ts).

## Déploiement

Deux modes, selon comment vous branchez le dépôt :

**1. App Next.js autonome (recommandé)** — sur Vercel, créez un projet dont le
**Root Directory = `baldoria`**. Vercel détecte Next.js, build à chaque push, et
vos photos vivent à un seul endroit (`public/assets/`).

**2. Export statique sous un sous-chemin** (ex: `/pizzeria`, pour être servi comme
les autres mini-sites statiques du dépôt) :

```bash
BUILD_STATIC=1 NEXT_PUBLIC_BASE_PATH=/pizzeria npm run build
# -> le site prêt à l'emploi est généré dans ./out
```

Copiez le contenu de `out/` dans un dossier `pizzeria/` à la racine du dépôt,
déposez vos photos dans `pizzeria/assets/`, et ajoutez la réécriture Vercel :

```json
{ "source": "/pizzeria", "destination": "/pizzeria/index.html" }
```

## Architecture

```
src/
  app/            layout (SEO, fonts), page (orchestration), globals.css
  components/
    chapters/     un composant par chapitre (modulaire, réutilisable)
    SmoothScroll  Lenis + sync GSAP
    Photo         image tolérante aux assets manquants
    SoundToggle   ambiance du four (jamais en autoplay)
    InfoCards     cartes glassmorphism + CTA
  lib/
    assets.ts     manifeste des ressources (source de vérité)
    pizzaLayout.ts disposition déterministe des ingrédients
    gsap.ts       enregistrement des plugins
  hooks/          layout effect isomorphe, prefers-reduced-motion
```

## Accessibilité & perfs

- Respect de `prefers-reduced-motion` (Lenis et effets désactivés)
- `will-change` ciblé, animations transform/opacity (GPU), viseur 60 FPS
- Images `lazy` + fallback, son sur action explicite uniquement
