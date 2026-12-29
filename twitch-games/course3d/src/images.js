// Les vraies images des mondes réalistes : photos de Poly Haven et ambientCG (domaine public) et éléments fournis par le streamer.
import * as THREE from 'three';
import coraux from '../images/coraux.webp'; import poissons from '../images/poissons.webp'; import lointain from '../images/lointain.webp'; import reflets from '../images/reflets.webp';
import sable from '../images/sable.webp'; import sableRelief from '../images/sable_relief.webp'; import roche from '../images/roche.webp'; import rochers from '../images/rochers.webp'; import rochersRelief from '../images/rochers_relief.webp';
import lave from '../images/lave.webp'; import fumee from '../images/fumee.webp'; import volcanPlantes from '../images/volcan_plantes.webp'; import volcanLointain from '../images/volcan_lointain.webp';
import banquiseElements from '../images/banquise_elements.webp'; import banquiseLointain from '../images/banquise_lointain.webp';
import manoirElements from '../images/manoir_elements.webp'; import manoirLointain from '../images/manoir_lointain.webp';
import espaceElements from '../images/espace_elements.webp'; import espaceLointain from '../images/espace_lointain.webp';
import junglePlantes from '../images/jungle_plantes.webp'; import jungleLointain from '../images/jungle_lointain.webp'; import farwestPlantes from '../images/farwest_plantes.webp'; import farwestLointain from '../images/farwest_lointain.webp';
import bonbonsLointain from '../images/bonbons_lointain.webp'; import cuisineLointain from '../images/cuisine_lointain.webp'; import tokyoLointain from '../images/tokyo_lointain.webp'; import tokyoEnseignes from '../images/tokyo_enseignes.webp'; import tokyoEcrans from '../images/tokyo_ecrans.webp';

const { RepeatWrapping: R, MirroredRepeatWrapping: MIRROR, ClampToEdgeWrapping: CLAMP } = THREE, waiting = [];
function load(url, { color = true, wrap = R, mips = true } = {}) {
  const t = new THREE.Texture(), img = new Image(); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = wrap; t.wrapT = wrap === MIRROR ? CLAMP : wrap; t.anisotropy = 8; if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  img.src = url; waiting.push(img.decode().then(() => { t.image = img; t.needsUpdate = true; }).catch(() => {})); return t;
}
export const T = {
  coraux: load(coraux, { wrap: CLAMP }), poissons: load(poissons, { wrap: CLAMP }), lointain: load(lointain, { wrap: MIRROR, mips: false }), reflets: load(reflets, { color: false }),
  sable: load(sable), sableRelief: load(sableRelief, { color: false }), roche: load(roche, { color: false }), rochers: load(rochers), rochersRelief: load(rochersRelief, { color: false }),
  lave: load(lave), fumee: load(fumee, { wrap: CLAMP }), volcanPlantes: load(volcanPlantes, { wrap: CLAMP }), volcanLointain: load(volcanLointain, { mips: false }),
  banquiseElements: load(banquiseElements, { wrap: CLAMP }), banquiseLointain: load(banquiseLointain, { mips: false }),
  manoirElements: load(manoirElements, { wrap: CLAMP }), manoirLointain: load(manoirLointain, { mips: false }),
  espaceElements: load(espaceElements, { wrap: CLAMP }), espaceLointain: load(espaceLointain, { mips: false }),
  junglePlantes: load(junglePlantes, { wrap: CLAMP }), jungleLointain: load(jungleLointain, { mips: false }), farwestPlantes: load(farwestPlantes, { wrap: CLAMP }), farwestLointain: load(farwestLointain, { mips: false }),
  bonbonsLointain: load(bonbonsLointain, { mips: false }), cuisineLointain: load(cuisineLointain, { mips: false }), tokyoLointain: load(tokyoLointain, { mips: false }), tokyoEnseignes: load(tokyoEnseignes), tokyoEcrans: load(tokyoEcrans),
};
Object.values(T).forEach(t => { t.userData.garder = true; }); // servent à chaque passage sur le circuit
export const pret = Promise.all(waiting);
