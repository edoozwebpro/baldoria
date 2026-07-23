"use client";

import { motion } from "framer-motion";

/**
 * Section finale — cartes d'informations.
 * Apparaissent après la cuisson : glassmorphism discret, animations élégantes.
 * L'objectif : donner envie de commander une pizza tout de suite.
 */

const CARDS = [
  {
    tag: "Ingrédients",
    title: "Le meilleur, rien d'autre",
    body: "Mozzarella fior di latte, San Marzano DOP, basilic frais, huile d'olive extra vierge. Sélectionnés chaque matin.",
  },
  {
    tag: "Provenance",
    title: "De la Campanie à Paris",
    body: "Farine italienne type 00, tomates cultivées au pied du Vésuve, charcuteries de petits producteurs.",
  },
  {
    tag: "Cuisson",
    title: "Feu de bois, 480°C",
    body: "90 secondes dans le four à bois traditionnel. Une pâte alvéolée, des bords gonflés, un cœur fondant.",
  },
  {
    tag: "Spécialités",
    title: "Al taglio & tonda",
    body: "La part généreuse à emporter ou la ronde napolitaine à table. Pepperoni, funghi, margherita, blanche truffe.",
  },
  {
    tag: "Menu",
    title: "Voir toutes les pizzas",
    body: "Une carte qui tourne au fil des saisons, avec des antipasti, des dolci et une sélection de vins italiens.",
  },
  {
    tag: "Réservation",
    title: "Réservez votre table",
    body: "11 rue Grégory Pain, Paris. Ouvert du mardi au dimanche, 12h–14h30 et 19h–23h.",
  },
] as const;

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const item = {
  hidden: { opacity: 0, y: 40, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
  },
};

export default function InfoCards() {
  return (
    <section className="relative bg-noir px-6 pb-32 pt-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-noir to-transparent"
      />

      <div className="mx-auto max-w-6xl">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.9 }}
          className="mb-16 text-center font-display text-4xl text-creme md:text-6xl"
        >
          Une pizza, une histoire
        </motion.h2>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-10%" }}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {CARDS.map((card) => (
            <motion.article
              key={card.tag}
              variants={item}
              className="group relative overflow-hidden rounded-3xl border border-creme/10 bg-creme/[0.04] p-8 backdrop-blur-xl transition-colors duration-500 hover:border-feu/40"
            >
              {/* Reflet chaud au survol */}
              <div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-feu/20 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
              />
              <p className="mb-4 font-sans text-[11px] uppercase tracking-wider2 text-braise/80">
                {card.tag}
              </p>
              <h3 className="mb-3 font-display text-2xl text-creme">{card.title}</h3>
              <p className="font-sans text-sm leading-relaxed text-beige/70">{card.body}</p>
            </motion.article>
          ))}
        </motion.div>

        {/* Appel à l'action */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 0.9 }}
          className="mt-20 flex flex-col items-center gap-6 text-center"
        >
          <p className="max-w-lg font-display text-2xl text-creme/90 md:text-3xl">
            Vous avez faim, maintenant. On vous comprend.
          </p>
          <a
            href="#commander"
            className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-tomate px-10 py-4 font-sans text-sm uppercase tracking-wider2 text-creme transition-transform duration-300 hover:scale-[1.03]"
          >
            <span
              aria-hidden
              className="absolute inset-0 -translate-x-full bg-gradient-to-r from-feu to-tomateClair transition-transform duration-500 group-hover:translate-x-0"
            />
            <span className="relative">Commander une pizza</span>
          </a>
        </motion.div>
      </div>

      <footer
        id="commander"
        className="mx-auto mt-28 max-w-6xl border-t border-creme/10 pt-10 text-center"
      >
        <p className="font-display text-2xl text-creme">Baldoria</p>
        <p className="mt-2 font-sans text-[11px] uppercase tracking-wider2 text-beige/50">
          Pizza al taglio · 11 rue Grégory Pain, Paris · 01 42 00 00 00
        </p>
      </footer>
    </section>
  );
}
