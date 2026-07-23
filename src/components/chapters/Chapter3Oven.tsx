"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { IMAGES } from "@/lib/assets";
import Photo from "@/components/Photo";

/**
 * Chapitre 3 — Direction le four.
 * Travelling de cinéma : la caméra se rapproche du plan de travail. On découvre
 * la pâte à pizza posée sur le bois. Le four à bois apparaît en arrière-plan,
 * légèrement flou puis de plus en plus présent.
 */
export default function Chapter3Oven() {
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

      // Le four se rapproche (parallaxe lente + net).
      tl.fromTo(".c3-oven", { scale: 1.15, filter: "blur(10px)" }, { scale: 1.28, filter: "blur(3px)", ease: "none" }, 0);
      // Le plan de travail avance vers la caméra.
      tl.fromTo(".c3-bench", { yPercent: 25 }, { yPercent: 4, ease: "none" }, 0);
      // La pâte se centre et grossit : elle sera le plateau du chapitre 4.
      tl.fromTo(
        ".c3-dough",
        { scale: 0.72, yPercent: 12 },
        { scale: 1, yPercent: -2, ease: "none" },
        0
      );
      tl.fromTo(".c3-label", { opacity: 0, y: 20 }, { opacity: 1, y: 0, ease: "none" }, 0.1);
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[220vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-charbon">
        {/* Four en arrière-plan */}
        <div className="c3-oven absolute inset-0 will-change-transform">
          <Photo
            src={IMAGES.oven}
            alt="Four à bois traditionnel"
            placeholder="Photo four à bois"
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-noir via-noir/40 to-charbon/70"
        />

        {/* Plan de travail en bois */}
        <div
          className="c3-bench absolute inset-x-0 bottom-0 h-1/2 will-change-transform"
          style={{
            background:
              "linear-gradient(180deg, rgba(43,28,18,0) 0%, #2b1c12 35%, #1c1109 100%)",
          }}
        />

        {/* Pâte à pizza */}
        <div className="c3-dough absolute left-1/2 top-[54%] z-20 w-[46vw] max-w-[520px] -translate-x-1/2 will-change-transform">
          <Photo
            src={IMAGES.dough}
            alt="Pâte à pizza fraîche"
            placeholder="Photo pâte (PNG détouré)"
            fit="contain"
            className="h-auto w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)]"
          />
        </div>

        <div className="c3-label absolute inset-x-0 top-[14%] z-10 text-center">
          <p className="font-sans text-[11px] uppercase tracking-wider2 text-braise/80">
            Sur le marbre du fournil
          </p>
          <p className="mt-2 font-display text-3xl text-creme/90 md:text-5xl">
            La pâte est prête
          </p>
        </div>
      </div>
    </section>
  );
}
