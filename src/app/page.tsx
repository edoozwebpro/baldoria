import SmoothScroll from "@/components/SmoothScroll";
import SoundToggle from "@/components/SoundToggle";
import Chapter1Street from "@/components/chapters/Chapter1Street";
import Chapter2Enter from "@/components/chapters/Chapter2Enter";
import Chapter3Oven from "@/components/chapters/Chapter3Oven";
import Chapter4Build from "@/components/chapters/Chapter4Build";
import Chapter5Bake from "@/components/chapters/Chapter5Bake";
import Chapter6Cooking from "@/components/chapters/Chapter6Cooking";
import Chapter7Done from "@/components/chapters/Chapter7Done";
import InfoCards from "@/components/InfoCards";

/**
 * Plan-séquence Baldoria.
 * Sept chapitres qui s'enchaînent uniquement au scroll — de la rue jusqu'à la
 * pizza servie — puis les cartes d'informations. Aucune navigation classique :
 * chaque section se transforme naturellement en la suivante.
 */
export default function Home() {
  return (
    <SmoothScroll>
      <SoundToggle />
      <main>
        <Chapter1Street />
        <Chapter2Enter />
        <Chapter3Oven />
        <Chapter4Build />
        <Chapter5Bake />
        <Chapter6Cooking />
        <Chapter7Done />
        <InfoCards />
      </main>
    </SmoothScroll>
  );
}
