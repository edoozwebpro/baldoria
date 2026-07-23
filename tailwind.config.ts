import type { Config } from "tailwindcss";

/**
 * Palette Baldoria — noir, beige, crème, rouge tomate, orange feu, bois foncé.
 * Utilisée dans toute l'expérience pour garder une direction artistique cohérente.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        noir: "#0a0705",
        charbon: "#141010",
        bois: "#2b1c12",
        boisClair: "#4a3222",
        creme: "#f4ecdd",
        beige: "#d8c4a5",
        tomate: "#c8321f",
        tomateClair: "#e34a2c",
        feu: "#ff7a18",
        braise: "#ffb347",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        wider2: "0.28em",
      },
      keyframes: {
        flicker: {
          "0%, 100%": { opacity: "1" },
          "45%": { opacity: "0.82" },
          "60%": { opacity: "0.95" },
          "75%": { opacity: "0.7" },
        },
        rise: {
          "0%": { transform: "translateY(0)", opacity: "0" },
          "20%": { opacity: "0.5" },
          "100%": { transform: "translateY(-120px)", opacity: "0" },
        },
      },
      animation: {
        flicker: "flicker 3.5s infinite ease-in-out",
        rise: "rise 6s infinite linear",
      },
    },
  },
  plugins: [],
};

export default config;
