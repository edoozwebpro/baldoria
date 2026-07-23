"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { gsap } from "@/lib/gsap";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { IMAGES } from "@/lib/assets";
import Photo from "@/components/Photo";
import ScrollHint from "@/components/ScrollHint";

/**
 * Chapitre 1 — La rue.
 * On est devant la pizzeria. Façade, enseigne lumineuse, ambiance chaleureuse,
 * quelques passants. Le titre apparaît, puis le scroll amorce un lent travelling
 * avant qui « pousse » vers l'entrée (chapitre 2).
 */
export default function Chapter1Street() {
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

      // Travelling avant : la façade grossit très lentement.
      tl.to(".c1-facade", { scale: 1.22, ease: "none" }, 0);
      // Le titre s'élève et s'efface à mesure qu'on avance.
      tl.to(".c1-title", { yPercent: -40, opacity: 0, filter: "blur(6px)", ease: "none" }, 0);
      // La rue s'assombrit sur les bords pour préparer l'entrée.
      tl.to(".c1-vignette", { opacity: 1, ease: "none" }, 0);
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-[220vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-noir">
        {/* Façade fournie par le client */}
        <div className="c1-facade absolute inset-0 will-change-transform">
          <Photo
            src={IMAGES.facade}
            alt="Devanture de la pizzeria Baldoria"
            placeholder="Photo façade"
            className="h-full w-full"
            priority
          />
        </div>

        {/* Lueur chaude clignotante de l'enseigne */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 animate-flicker mix-blend-soft-light"
          style={{
            background:
              "radial-gradient(60% 45% at 50% 42%, rgba(255,122,24,0.35), transparent 70%)",
          }}
        />

        {/* Vignette qui se referme au scroll (préparation de l'entrée) */}
        <div
          aria-hidden
          className="c1-vignette pointer-events-none absolute inset-0 opacity-0"
          style={{
            background:
              "radial-gradient(75% 75% at 50% 50%, transparent 35%, rgba(5,3,2,0.92) 100%)",
          }}
        />

        {/* Assombrissement bas pour lisibilité du titre */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-noir/85 via-noir/30 to-transparent"
        />

        {/* Passants : silhouettes traversant lentement le cadre */}
        {[0, 1].map((i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute bottom-[12%] h-40 w-16 rounded-t-full bg-noir/60 blur-[2px]"
            initial={{ x: i === 0 ? "-20vw" : "110vw" }}
            animate={{ x: i === 0 ? "115vw" : "-25vw" }}
            transition={{
              duration: i === 0 ? 18 : 24,
              repeat: Infinity,
              ease: "linear",
              delay: i * 6,
            }}
          />
        ))}

        {/* Titre */}
        <div className="c1-title absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="mb-4 font-sans text-[11px] uppercase tracking-wider2 text-braise/90">
              Pizza al taglio · Paris
            </p>
            <h1 className="font-display text-[16vw] leading-none text-creme drop-shadow-[0_2px_30px_rgba(0,0,0,0.6)] sm:text-[11vw] md:text-[9rem]">
              Baldoria
            </h1>
            <p className="mt-6 max-w-md font-sans text-sm text-creme/70">
              Une pizzeria artisanale. Poussez la porte, la pâte vous attend.
            </p>
          </motion.div>
        </div>

        <ScrollHint />
      </div>
    </section>
  );
}
