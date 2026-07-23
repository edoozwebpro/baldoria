"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { IMAGES } from "@/lib/assets";
import Photo from "@/components/Photo";

/**
 * Chapitre 2 — Entrer dans la pizzeria.
 * Deux battants sombres s'écartent au scroll pour révéler la salle.
 * La caméra avance (léger zoom) et la lumière devient chaude et orangée.
 */
export default function Chapter2Enter() {
  const root = useRef<HTMLElement>(null);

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

      // Ouverture des portes.
      tl.to(".c2-door-left", { xPercent: -105, ease: "power1.inOut" }, 0);
      tl.to(".c2-door-right", { xPercent: 105, ease: "power1.inOut" }, 0);
      // Entrée de la caméra dans la salle.
      tl.fromTo(".c2-room", { scale: 1.05 }, { scale: 1.18, ease: "none" }, 0);
      // Montée de la chaleur lumineuse.
      tl.fromTo(".c2-warm", { opacity: 0.2 }, { opacity: 0.65, ease: "none" }, 0);
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[220vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-noir">
        {/* Salle (intérieur) fournie par le client */}
        <div className="c2-room absolute inset-0 will-change-transform">
          <Photo
            src={IMAGES.interior}
            alt="Intérieur chaleureux de la pizzeria"
            placeholder="Photo intérieur / salle"
            className="h-full w-full"
          />
        </div>

        {/* Voile chaud orangé */}
        <div
          aria-hidden
          className="c2-warm pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{
            background:
              "radial-gradient(70% 60% at 50% 55%, rgba(255,138,40,0.55), rgba(200,50,31,0.15) 60%, transparent 80%)",
          }}
        />

        {/* Battants de porte */}
        <div className="c2-door-left absolute inset-y-0 left-0 w-1/2 border-r border-black/60 bg-gradient-to-r from-noir via-charbon to-bois will-change-transform" />
        <div className="c2-door-right absolute inset-y-0 right-0 w-1/2 border-l border-black/60 bg-gradient-to-l from-noir via-charbon to-bois will-change-transform" />

        {/* Légende d'ambiance */}
        <div className="absolute inset-x-0 bottom-16 z-20 text-center">
          <p className="font-display text-2xl text-creme/90 md:text-4xl">
            Bienvenue chez Baldoria
          </p>
          <p className="mt-2 font-sans text-[11px] uppercase tracking-wider2 text-braise/80">
            Le four crépite au fond de la salle
          </p>
        </div>
      </div>
    </section>
  );
}
