"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Invitation discrète à scroller (chapitre 1).
 * Disparaît dès que l'utilisateur commence à défiler.
 */
export default function ScrollHint() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 40) setVisible(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.8, delay: 1.2 }}
          className="pointer-events-none fixed bottom-8 left-1/2 z-40 -translate-x-1/2 text-center"
        >
          <span className="mb-3 block font-sans text-[11px] uppercase tracking-wider2 text-creme/70">
            Descendez la rue
          </span>
          <motion.span
            aria-hidden
            className="mx-auto block h-9 w-[1px] bg-gradient-to-b from-creme/70 to-transparent"
            animate={{ scaleY: [0.4, 1, 0.4], opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "top" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
