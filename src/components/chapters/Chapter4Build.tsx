"use client";

import { useMemo, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { IMAGES } from "@/lib/assets";
import { buildLayout } from "@/lib/pizzaLayout";
import Photo from "@/components/Photo";

/**
 * Chapitre 4 — Création de la pizza.
 * Le scroll pilote entièrement l'assemblage : à chaque portion de défilement,
 * un ingrédient tombe sur la pâte avec une physique crédible (rebond, rotation,
 * ombre portée, petites particules). Les ingrédients s'accumulent, jamais d'à-coup.
 */
export default function Chapter4Build() {
  const root = useRef<HTMLElement>(null);
  const layout = useMemo(() => buildLayout(), []);
  const [activeLabel, setActiveLabel] = useState(layout[0]?.label ?? "");

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const groups = gsap.utils.toArray<HTMLElement>(".c4-group");
      const segment = 1 / groups.length;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          onUpdate: (self) => {
            const idx = Math.min(
              layout.length - 1,
              Math.floor(self.progress / segment)
            );
            setActiveLabel(layout[idx]?.label ?? "");
          },
        },
      });

      groups.forEach((group, gi) => {
        const start = gi * segment;
        const isBase = group.dataset.base === "true";
        const pieces = gsap.utils.toArray<HTMLElement>(".c4-piece", group);
        const dust = gsap.utils.toArray<HTMLElement>(".c4-dust", group);

        // Chute + atterrissage des morceaux.
        tl.fromTo(
          pieces,
          {
            yPercent: -900,
            opacity: 0,
            scale: isBase ? 1.2 : 1.6,
            rotation: (i) => (isBase ? 0 : gsap.utils.random(-120, 120)),
          },
          {
            yPercent: 0,
            opacity: 1,
            scale: 1,
            rotation: 0,
            ease: isBase ? "power2.out" : "bounce.out",
            duration: segment * 0.9,
            stagger: isBase ? 0 : (segment * 0.5) / Math.max(1, pieces.length),
          },
          start
        );

        // Poussière d'impact (particules) juste après l'atterrissage.
        if (dust.length) {
          tl.fromTo(
            dust,
            { scale: 0, opacity: 0.9 },
            {
              scale: 1.8,
              opacity: 0,
              ease: "power2.out",
              duration: segment * 0.5,
              stagger: (segment * 0.4) / Math.max(1, dust.length),
            },
            start + segment * 0.4
          );
        }
      });

      // Rotation lente du plateau pendant tout l'assemblage (vie).
      tl.to(".c4-plate", { rotation: 8, ease: "none", duration: 1 }, 0);
    }, root);

    return () => ctx.revert();
  }, [layout]);

  return (
    <section ref={root} className="relative h-[620vh]">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-charbon via-noir to-charbon">
        {/* Halo chaud du four resté en fond */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(50% 40% at 50% 30%, rgba(255,122,24,0.25), transparent 70%)",
          }}
        />

        {/* Plateau = pâte + garnitures empilées */}
        <div className="c4-plate relative aspect-square w-[min(78vw,560px)] will-change-transform">
          {/* Ombre au sol */}
          <div
            aria-hidden
            className="absolute -bottom-6 left-1/2 h-10 w-[80%] -translate-x-1/2 rounded-[50%] bg-black/60 blur-2xl"
          />
          {/* Pâte */}
          <div className="absolute inset-0">
            <Photo
              src={IMAGES.dough}
              alt="Pâte à pizza"
              placeholder="Pâte (PNG détouré)"
              fit="contain"
              className="h-full w-full drop-shadow-[0_24px_40px_rgba(0,0,0,0.5)]"
            />
          </div>

          {/* Ingrédients */}
          {layout.map((ing) => (
            <div
              key={ing.id}
              className="c4-group pointer-events-none absolute inset-0"
              data-base={ing.pieces[0]?.isBase ? "true" : "false"}
            >
              {ing.pieces.map((p, k) => (
                <div
                  key={k}
                  className="c4-piece absolute will-change-transform"
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    width: `${p.size}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <div style={{ transform: `rotate(${p.rotation}deg)` }}>
                    <Photo
                      src={ing.src}
                      alt={ing.label}
                      placeholder={ing.label}
                      fit="contain"
                      className="h-full w-full drop-shadow-[0_8px_10px_rgba(0,0,0,0.45)]"
                    />
                  </div>
                  {/* Particules d'impact */}
                  {!p.isBase && (
                    <>
                      {[0, 1, 2].map((d) => (
                        <span
                          key={d}
                          aria-hidden
                          className="c4-dust absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-beige/70"
                          style={{
                            transform: `translate(-50%,-50%) translate(${(d - 1) * 14}px, 6px)`,
                          }}
                        />
                      ))}
                    </>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Nom de l'ingrédient en cours */}
        <div className="pointer-events-none absolute inset-x-0 bottom-16 text-center">
          <p className="font-sans text-[11px] uppercase tracking-wider2 text-braise/80">
            On garnit
          </p>
          <p
            key={activeLabel}
            className="mt-2 font-display text-3xl text-creme animate-[fadeIn_.4s_ease] md:text-5xl"
          >
            {activeLabel}
          </p>
        </div>
      </div>
    </section>
  );
}
