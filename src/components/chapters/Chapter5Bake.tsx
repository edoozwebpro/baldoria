"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { IMAGES } from "@/lib/assets";
import Photo from "@/components/Photo";

/**
 * Chapitre 5 — Enfournement.
 * Le scroll pousse la pizza vers la bouche du four. La caméra accompagne le
 * mouvement, la porte s'ouvre, les flammes deviennent visibles et la chaleur
 * se perçoit (lueur pulsée + montée orangée).
 */
export default function Chapter5Bake() {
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

      // La caméra plonge légèrement vers la bouche du four.
      tl.fromTo(".c5-oven", { scale: 1.1 }, { scale: 1.35, ease: "none" }, 0);
      // La porte du four s'ouvre (glisse vers le haut).
      tl.fromTo(".c5-door", { yPercent: 0 }, { yPercent: -102, ease: "power2.inOut" }, 0);
      // La pizza glisse dans le four : recule, rétrécit, s'enfonce dans la braise.
      tl.fromTo(
        ".c5-pizza",
        { yPercent: 40, scale: 1, opacity: 1 },
        { yPercent: -34, scale: 0.42, opacity: 0.85, ease: "power1.in" },
        0
      );
      // Montée de la chaleur et des flammes.
      tl.fromTo(".c5-flames", { opacity: 0.25, scale: 1 }, { opacity: 0.95, scale: 1.1, ease: "none" }, 0);
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[240vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-noir">
        {/* Four */}
        <div className="c5-oven absolute inset-0 will-change-transform">
          <Photo
            src={IMAGES.oven}
            alt="Bouche du four à bois"
            placeholder="Photo four à bois"
            className="h-full w-full"
          />
        </div>

        {/* Lueur / flammes montantes */}
        <div
          aria-hidden
          className="c5-flames pointer-events-none absolute inset-0 animate-flicker"
          style={{
            background:
              "radial-gradient(45% 40% at 50% 62%, rgba(255,150,40,0.85), rgba(200,50,31,0.4) 45%, transparent 72%)",
          }}
        />

        {/* Porte du four qui remonte */}
        <div
          className="c5-door absolute inset-x-0 top-0 h-1/2 border-b-4 border-black/70 bg-gradient-to-b from-noir via-charbon to-bois shadow-[0_20px_60px_rgba(0,0,0,0.7)] will-change-transform"
        />

        {/* Pizza qui entre dans le four (pâte garnie, teinte chaude) */}
        <div className="c5-pizza absolute left-1/2 top-[46%] z-20 w-[min(60vw,440px)] -translate-x-1/2 will-change-transform">
          <div className="relative aspect-square">
            <Photo
              src={IMAGES.dough}
              alt="Pizza prête à enfourner"
              placeholder="Pizza (pâte)"
              fit="contain"
              className="h-full w-full drop-shadow-[0_20px_30px_rgba(0,0,0,0.55)]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-full mix-blend-overlay"
              style={{
                background:
                  "radial-gradient(circle at 50% 45%, rgba(200,50,31,0.5), rgba(255,122,24,0.25) 55%, transparent 75%)",
              }}
            />
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-14 z-10 text-center">
          <p className="font-display text-3xl text-creme/90 md:text-5xl">Au feu de bois</p>
          <p className="mt-2 font-sans text-[11px] uppercase tracking-wider2 text-braise/80">
            480°C · 90 secondes
          </p>
        </div>
      </div>
    </section>
  );
}
