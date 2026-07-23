"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * Fournit un défilement fluide (inertie) et le synchronise avec le ticker GSAP,
 * de sorte que ScrollTrigger et Lenis partagent exactement la même horloge.
 * C'est ce qui donne la sensation de « plan-séquence » sans à-coups.
 *
 * Si l'utilisateur préfère réduire les animations, Lenis n'est pas monté :
 * le défilement natif du navigateur est conservé.
 */
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // easeOutExpo
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    // Lenis pilote ScrollTrigger à chaque frame.
    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, [reduced]);

  return <>{children}</>;
}
