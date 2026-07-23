/** @type {import('next').NextConfig} */

// Deux modes de déploiement :
//  1) App Next.js déployée à la racine (Vercel, Root Directory = baldoria) —
//     comportement par défaut, rien à configurer.
//  2) Export statique servi sous un sous-chemin (ex: /pizzeria) dans un dépôt
//     de fichiers statiques — activé par BUILD_STATIC=1 et NEXT_PUBLIC_BASE_PATH.
//
//     Exemple :
//       BUILD_STATIC=1 NEXT_PUBLIC_BASE_PATH=/pizzeria npm run build
//     génère le site prêt à l'emploi dans ./out.

const isStatic = process.env.BUILD_STATIC === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig = {
  reactStrictMode: true,
  // L'optimiseur d'images Next est désactivé : assets statiques + export possible,
  // et on ne retraite jamais les photos officielles fournies par le client.
  images: {
    unoptimized: true,
  },
  ...(isStatic
    ? {
        output: "export",
        trailingSlash: true,
        basePath,
        assetPrefix: basePath || undefined,
      }
    : {}),
};

export default nextConfig;
