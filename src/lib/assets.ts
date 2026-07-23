/**
 * Manifeste central des ressources visuelles et sonores de Baldoria.
 *
 * IMPORTANT : aucune image n'est générée par IA.
 * Toutes les photos sont fournies par le client et déposées dans /public/assets.
 * Ce fichier est l'unique source de vérité des chemins : déposez vos fichiers
 * avec exactement ces noms et l'expérience les affichera automatiquement.
 *
 * Tant qu'un fichier est absent, un dégradé de secours (voir globals.css / composants)
 * s'affiche pour que le site reste présentable pendant l'intégration.
 */

// Préfixe optionnel quand le site est servi sous un sous-chemin (ex: /pizzeria
// pour un export statique). Vide par défaut (app Next.js déployée à la racine).
// Les <img> HTML natifs ne sont pas préfixés automatiquement par Next : on le
// fait donc explicitement ici, unique source de vérité des chemins.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const base = `${basePath}/assets`;

export const IMAGES = {
  /** Chapitre 1 — photo de la devanture de la pizzeria (paysage, large). */
  facade: `${base}/facade.jpg`,
  /** Logo / enseigne détourée sur fond transparent (PNG ou SVG). */
  logo: `${base}/logo.png`,
  /** Chapitre 2 — photo de l'intérieur / salle. */
  interior: `${base}/interior.jpg`,
  /** Chapitre 3 & 5 — photo du four à bois (façade du four). */
  oven: `${base}/oven.jpg`,
  /** Chapitre 6 — vue à l'intérieur du four, flammes et braises. */
  ovenInside: `${base}/oven-inside.jpg`,
  /** Chapitre 3/4 — pâte à pizza crue, détourée de préférence (PNG transparent). */
  dough: `${base}/dough.png`,
  /** Chapitre 7 — photo finale de la pizza cuite, détourée (PNG transparent idéal). */
  pizzaCooked: `${base}/pizza-cooked.png`,
  /** Texture optionnelle de flammes détourées (PNG transparent) pour surcouche. */
  flames: `${base}/flames.png`,
} as const;

/**
 * Ingrédients du chapitre 4 — chaque PNG doit être détouré (fond transparent)
 * pour l'animation de chute. L'ordre du tableau = ordre d'apparition au scroll.
 */
export const INGREDIENTS = [
  { id: "sauce", label: "Sauce tomate", src: `${base}/ingredients/sauce.png` },
  { id: "mozzarella", label: "Mozzarella", src: `${base}/ingredients/mozzarella.png` },
  { id: "basil", label: "Basilic frais", src: `${base}/ingredients/basil.png` },
  { id: "oliveOil", label: "Huile d'olive", src: `${base}/ingredients/olive-oil.png` },
  { id: "pepperoni", label: "Pepperoni", src: `${base}/ingredients/pepperoni.png` },
  { id: "mushroom", label: "Champignons", src: `${base}/ingredients/mushroom.png` },
  { id: "olive", label: "Olives", src: `${base}/ingredients/olive.png` },
  { id: "parmesan", label: "Parmesan", src: `${base}/ingredients/parmesan.png` },
] as const;

export type Ingredient = (typeof INGREDIENTS)[number];

/**
 * Son d'ambiance du four (chapitre 2+). Optionnel.
 * Ne JAMAIS être lancé automatiquement : activation via le bouton son uniquement.
 */
export const AUDIO = {
  oven: `${base}/oven-fire.mp3`,
} as const;
