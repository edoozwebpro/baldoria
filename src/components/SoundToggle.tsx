"use client";

import { useEffect, useRef, useState } from "react";
import { AUDIO } from "@/lib/assets";

/**
 * Bouton d'ambiance sonore (crépitement du four).
 * Le son n'est JAMAIS lancé automatiquement : lecture uniquement après clic
 * explicite de l'utilisateur (conformité navigateurs + confort). Le volume
 * monte progressivement pour rester feutré.
 */
export default function SoundToggle() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    const audio = new Audio(AUDIO.oven);
    audio.loop = true;
    audio.volume = 0;
    audio.addEventListener("error", () => setAvailable(false));
    audioRef.current = audio;
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const fade = (target: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const step = () => {
      const diff = target - audio.volume;
      if (Math.abs(diff) < 0.02) {
        audio.volume = target;
        if (target === 0) audio.pause();
        return;
      }
      audio.volume = Math.min(1, Math.max(0, audio.volume + diff * 0.08));
      requestAnimationFrame(step);
    };
    step();
  };

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!on) {
      try {
        await audio.play();
        fade(0.35);
        setOn(true);
      } catch {
        setAvailable(false);
      }
    } else {
      fade(0);
      setOn(false);
    }
  };

  if (!available) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Couper l'ambiance sonore" : "Activer l'ambiance sonore"}
      className="fixed right-5 top-5 z-50 flex items-center gap-2 rounded-full border border-creme/15 bg-noir/40 px-4 py-2 font-sans text-[11px] uppercase tracking-wider2 text-creme/80 backdrop-blur-md transition-colors hover:border-feu/50 hover:text-feu"
    >
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`w-[2px] rounded-full bg-current transition-all duration-300 ${
              on ? "animate-pulse" : ""
            }`}
            style={{ height: on ? `${6 + i * 4}px` : "4px" }}
          />
        ))}
      </span>
      {on ? "Son" : "Muet"}
    </button>
  );
}
