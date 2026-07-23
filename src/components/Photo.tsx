"use client";

import { useState } from "react";

type PhotoProps = {
  src: string;
  alt: string;
  /** Libellé affiché dans le placeholder tant que le fichier est absent. */
  placeholder?: string;
  className?: string;
  /** object-fit appliqué à l'image (cover par défaut). */
  fit?: "cover" | "contain";
  priority?: boolean;
};

/**
 * Image « tolérante aux assets manquants ».
 * Tant que le fichier n'existe pas dans /public/assets, on affiche un cartouche
 * discret indiquant quel visuel déposer — le site reste ainsi lisible pendant
 * l'intégration des photos officielles. Aucune image n'est générée : c'est un
 * simple dégradé de la palette.
 */
export default function Photo({
  src,
  alt,
  placeholder,
  className = "",
  fit = "cover",
  priority = false,
}: PhotoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`grid place-items-center bg-gradient-to-br from-bois via-charbon to-noir ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="px-4 text-center font-sans text-[11px] uppercase tracking-wider2 text-beige/50">
          {placeholder ?? alt}
          <br />
          <span className="text-beige/30">{src}</span>
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      style={{ objectFit: fit }}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
