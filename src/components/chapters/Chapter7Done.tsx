"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { gsap } from "@/lib/gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { IMAGES } from "@/lib/assets";
import Photo from "@/components/Photo";

/**
 * Chapitre 7 — Pizza terminée.
 * La pizza ressort parfaitement cuite. Léger mouvement circulaire (la caméra
 * tourne autour), fond volontairement sombre pour la sublimer.
 */
export default function Chapter7Done() {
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

      // Mouvement circulaire léger autour de la pizza.
      tl.fromTo(
        ".c7-pizza",
        { rotateZ: -12, rotateY: 18, scale: 0.9 },
        { rotateZ: 6, rotateY: -12, scale: 1.02, ease: "none" },
        0
      );
      tl.fromTo(".c7-halo", { opacity: 0.3, scale: 0.9 }, { opacity: 0.7, scale: 1.1, ease: "none" }, 0);
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[200vh]">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden bg-noir">
        {/* Halo chaud derrière la pizza */}
        <div
          aria-hidden
          className="c7-halo pointer-events-none absolute h-[70vmin] w-[70vmin] rounded-full will-change-transform"
          style={{
            background:
              "radial-gradient(circle, rgba(255,122,24,0.35), rgba(200,50,31,0.12) 55%, transparent 72%)",
          }}
        />

        {/* Pizza cuite, en perspective */}
        <div className="relative" style={{ perspective: "1200px" }}>
          <div className="c7-pizza w-[min(80vw,560px)] will-change-transform [transform-style:preserve-3d]">
            <Photo
              src={IMAGES.pizzaCooked}
              alt="Pizza Baldoria parfaitement cuite au feu de bois"
              placeholder="Photo pizza cuite (PNG détouré)"
              fit="contain"
              className="h-auto w-full drop-shadow-[0_40px_60px_rgba(0,0,0,0.7)]"
            />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20%" }}
          transition={{ duration: 1 }}
          className="absolute bottom-14 z-20 text-center"
        >
          <p className="font-sans text-[11px] uppercase tracking-wider2 text-braise/80">
            Servie brûlante
          </p>
          <p className="mt-2 font-display text-4xl text-creme md:text-6xl">Buon appetito</p>
        </motion.div>
      </div>
    </section>
  );
}
