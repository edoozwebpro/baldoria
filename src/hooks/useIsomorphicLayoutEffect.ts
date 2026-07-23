import { useEffect, useLayoutEffect } from "react";

/**
 * useLayoutEffect déclenche un warning en SSR. On bascule sur useEffect côté serveur.
 * Indispensable pour orchestrer GSAP proprement sans avertissement React.
 */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;
