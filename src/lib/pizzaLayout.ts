import { INGREDIENTS } from "@/lib/assets";

/**
 * Génère une disposition déterministe des ingrédients sur la pâte.
 * Déterministe = mêmes positions à chaque rendu (pas de saut entre SSR et client).
 *
 * - Les couches de fond (sauce, huile, parmesan) sont un unique disque centré.
 * - Les garnitures (mozzarella, basilic, pepperoni…) sont dispersées en cercle.
 */

const BASE_LAYERS = new Set(["sauce", "oliveOil", "parmesan"]);

const COUNTS: Record<string, number> = {
  mozzarella: 5,
  basil: 4,
  pepperoni: 6,
  mushroom: 5,
  olive: 7,
};

export type Piece = {
  /** position en % à l'intérieur du plateau (0–100) */
  x: number;
  y: number;
  rotation: number;
  /** largeur en % du plateau */
  size: number;
  /** décalage de séquence à l'intérieur du segment de l'ingrédient (0–1) */
  order: number;
  isBase: boolean;
};

export type IngredientLayout = {
  id: string;
  label: string;
  src: string;
  pieces: Piece[];
};

// Générateur pseudo-aléatoire simple (mulberry32) pour une dispersion stable.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildLayout(): IngredientLayout[] {
  return INGREDIENTS.map((ing, i) => {
    const isBase = BASE_LAYERS.has(ing.id);
    const rand = rng(i * 977 + 13);

    if (isBase) {
      // Disque centré couvrant la pâte, plus discret pour l'huile et le parmesan.
      const size = ing.id === "sauce" ? 88 : 92;
      return {
        ...ing,
        pieces: [{ x: 50, y: 50, rotation: rand() * 360, size, order: 0, isBase: true }],
      };
    }

    const count = COUNTS[ing.id] ?? 5;
    const pieces: Piece[] = Array.from({ length: count }, (_, k) => {
      // Coordonnées polaires pour rester dans le disque de la pâte.
      const angle = rand() * Math.PI * 2;
      const radius = 0.12 + rand() * 0.5; // 12%–62% du rayon
      return {
        x: 50 + Math.cos(angle) * radius * 46,
        y: 50 + Math.sin(angle) * radius * 46,
        rotation: rand() * 60 - 30,
        size: 15 + rand() * 8,
        order: k / count,
        isBase: false,
      };
    });

    return { ...ing, pieces };
  });
}
