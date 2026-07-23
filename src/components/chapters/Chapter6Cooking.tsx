"use client";

import { useMemo, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { IMAGES } from "@/lib/assets";
import Photo from "@/components/Photo";

/**
 * Chapitre 6 — La cuisson.
 * La caméra est dans le four. Braises, étincelles, lumière orange et distorsion
 * de chaleur envahissent l'écran. La pizza cuit : le fromage fond, les bords
 * gonflent, de fines fumées s'élèvent.
 */
export default function Chapter6Cooking() {
  const root = useRef<HTMLElement>(null);

  // Braises / étincelles générées une fois, positions stables.
  const embers = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 10) * 0.6,
        duration: 4 + (i % 5),
        size: 2 + (i % 4),
        spark: i % 6 === 0,
      })),
    []
  );

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      });

      // Entrée dans le four.
      tl.fromTo(".c6-inside", { scale: 1.2, opacity: 0.7 }, { scale: 1.05, opacity: 1, ease: "none" }, 0);
      // Cuisson : les bords gonflent (scale léger), le fromage fond (overlay).
      tl.fromTo(".c6-pizza", { scale: 0.9 }, { scale: 1, ease: "none" }, 0);
      tl.fromTo(".c6-melt", { opacity: 0 }, { opacity: 0.8, ease: "none" }, 0);
      tl.fromTo(".c6-smoke", { opacity: 0, y: 0 }, { opacity: 0.5, y: -40, ease: "none" }, 0.2);
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[240vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-black">
        {/* Intérieur du four */}
        <div className="c6-inside absolute inset-0 will-change-transform">
          <Photo
            src={IMAGES.ovenInside}
            alt="Intérieur du four, flammes et braises"
            placeholder="Photo intérieur du four"
            className="h-full w-full"
          />
        </div>

        {/* Bain de lumière orange + flammes */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 animate-flicker"
          style={{
            background:
              "radial-gradient(60% 55% at 50% 70%, rgba(255,150,40,0.7), rgba(200,50,31,0.45) 45%, rgba(10,5,3,0.85) 85%)",
          }}
        />

        {/* Distorsion de chaleur (shimmer) */}
        <HeatHaze />

        {/* Braises et étincelles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {embers.map((e, i) => (
            <span
              key={i}
              className="absolute bottom-0 rounded-full animate-rise"
              style={{
                left: `${e.left}%`,
                width: `${e.size}px`,
                height: `${e.size}px`,
                background: e.spark ? "#ffe6a0" : "#ff8a28",
                boxShadow: e.spark
                  ? "0 0 8px 2px rgba(255,230,160,0.8)"
                  : "0 0 6px 1px rgba(255,138,40,0.7)",
                animationDelay: `${e.delay}s`,
                animationDuration: `${e.duration}s`,
              }}
            />
          ))}
        </div>

        {/* Pizza en cuisson */}
        <div className="c6-pizza absolute left-1/2 top-1/2 z-20 w-[min(66vw,480px)] -translate-x-1/2 -translate-y-1/2 will-change-transform">
          <div className="relative aspect-square">
            <Photo
              src={IMAGES.dough}
              alt="Pizza en cours de cuisson"
              placeholder="Pizza (cuisson)"
              fit="contain"
              className="h-full w-full drop-shadow-[0_10px_40px_rgba(255,120,20,0.4)]"
            />
            {/* Fromage qui fond / dorure */}
            <div
              className="c6-melt pointer-events-none absolute inset-0 rounded-full mix-blend-overlay"
              style={{
                background:
                  "radial-gradient(circle at 45% 40%, rgba(255,214,120,0.8), rgba(255,150,40,0.3) 55%, transparent 75%)",
              }}
            />
            {/* Fumées légères */}
            <div
              className="c6-smoke pointer-events-none absolute -top-10 left-1/2 h-24 w-40 -translate-x-1/2 rounded-full bg-white/10 blur-2xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Voile de distorsion thermique via feTurbulence + feDisplacementMap animés.
 * Léger, purement décoratif, désactivé pour prefers-reduced-motion (CSS).
 */
function HeatHaze() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.35] mix-blend-overlay motion-reduce:hidden"
    >
      <defs>
        <filter id="baldoria-heat">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves={2} seed={7}>
            <animate
              attributeName="baseFrequency"
              dur="9s"
              values="0.012 0.03;0.016 0.05;0.012 0.03"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="18" />
        </filter>
      </defs>
      <rect
        width="100%"
        height="100%"
        fill="rgba(255,150,60,0.18)"
        filter="url(#baldoria-heat)"
      />
    </svg>
  );
}
