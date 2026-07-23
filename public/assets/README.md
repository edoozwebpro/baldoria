# Assets Baldoria — déposez vos photos ici

> ⚠️ **Aucune image générée par IA.** Uniquement vos photos officielles.
> Tant qu'un fichier est absent, un cartouche de secours (dégradé + libellé)
> s'affiche à sa place : le site reste présentable pendant l'intégration.

Déposez les fichiers avec **exactement** ces noms (les chemins sont câblés dans
`src/lib/assets.ts`). Les toppings et la pizza finale doivent idéalement être
**détourés (PNG à fond transparent)** pour un rendu net dans les animations.

## Racine `public/assets/`

| Fichier | Chapitre | Description | Format conseillé |
|---|---|---|---|
| `facade.jpg` | 1 | Devanture / façade de la pizzeria | JPG paysage, ≥ 2000px large |
| `logo.png` | 1 | Logo / enseigne détourés | PNG transparent ou SVG |
| `interior.jpg` | 2 | Intérieur / salle | JPG paysage |
| `oven.jpg` | 3 & 5 | Four à bois (vue de face) | JPG |
| `oven-inside.jpg` | 6 | Intérieur du four, flammes/braises | JPG |
| `dough.png` | 3–5 | Pâte à pizza crue | **PNG détouré** |
| `pizza-cooked.png` | 7 | Pizza cuite finale | **PNG détouré** |
| `flames.png` | 5–6 | (Optionnel) flammes détourées en surcouche | PNG transparent |
| `og.jpg` | SEO | Image de partage réseaux sociaux (1200×630) | JPG |

## Ingrédients `public/assets/ingredients/` (chapitre 4)

Tous **détourés (PNG transparent)**. L'ordre d'apparition suit ce tableau.

| Fichier | Ingrédient |
|---|---|
| `sauce.png` | Sauce tomate |
| `mozzarella.png` | Mozzarella |
| `basil.png` | Basilic frais |
| `olive-oil.png` | Filet d'huile d'olive |
| `pepperoni.png` | Pepperoni |
| `mushroom.png` | Champignons |
| `olive.png` | Olives |
| `parmesan.png` | Parmesan |

## Son (optionnel)

| Fichier | Description |
|---|---|
| `oven-fire.mp3` | Crépitement du four (jamais lancé automatiquement — bouton son) |

---

Pour ajouter/retirer un ingrédient ou changer un nom de fichier, modifiez
simplement `src/lib/assets.ts` : c'est l'unique source de vérité.
