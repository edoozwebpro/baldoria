"use client";

import { useEffect, useState } from "react";

/**
 * Respecte la préférence système « réduire les animations ».
 * Quand elle est active, l'expérience désactive les effets non essentiels.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}
