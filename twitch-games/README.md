# La Kermesse du chat

Un quiz pour le chat Twitch. Indépendant du site Baldoria : rien à installer, pas de serveur.

1. Ouvrir `index.html` dans Chrome, Edge ou Firefox (garder tous les fichiers dans le même dossier).
2. Écrire le nom de la chaîne, puis « Connecter ». Aucun mot de passe : le chat est seulement lu.
3. Dans OBS, ajouter une « Capture de fenêtre » du navigateur.
4. « Lancer ma salle d'attente » : les viewers écrivent `!entrer` (ou `!enter`), `!quitter` pour sortir.
5. Choisir le nombre de questions, puis « Lancer la partie ». Les inscriptions se ferment.
6. Quiz : « Voir la réponse » affiche les %, qui a juste ou faux et le classement ; « Question suivante » continue.

| Jeu | Le chat écrit | Gain |
| --- | --- | --- |
| Le quiz | A, B, C ou D | Facile 20, moyen 30, difficile 40 pour le premier à trouver, puis 10 % de moins par place (minimum le quart) |

« Ajouter 10 faux joueurs » permet d'essayer sans être en live.

À savoir :
- Avec beaucoup de retard sur le stream, choisir 30 s.
- Twitch bloque un message identique renvoyé en moins de 30 s : `A!` ou `!a` marchent aussi.
- Joueurs, scores et questions sont gardés dans le navigateur.
- Le thème (culture, logique) et le niveau du quiz se règlent dans la salle d'attente.
- `bank.js` contient la grande réserve de questions ; elle se désactive dans « Mes questions ».
- Les questions déjà posées sont retenues d'un live à l'autre et ne reviennent qu'une fois la réserve épuisée.
- `openquizzdb.js` : questions d'[OpenQuizzDB.org](https://www.openquizzdb.org), sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr) (sélection, niveaux ajoutés). Ce fichier garde cette licence.
- `online.js` : questions chargées en direct depuis [QuizzAPI](https://quizzapi.fr) à l'ouverture de la salle d'attente. Sans connexion, le jeu utilise ses propres questions.

## La course 3D
`course.html`, à ouvrir par double-clic. Les viewers écrivent `!play`, `!play 5` ou `!play jaune` (100 coureurs au maximum), puis tout se joue seul en deux à trois minutes.
- Six circuits : Minou-Ville, Volcan Griffu, Banquise Polaire, Grand Bleu, Manoir Hanté, Station Croquette.
- Un `!play` vaut pour une seule course, même dans un Grand Prix : il faut le refaire à chaque course. Écrit après le départ, il inscrit pour la suivante. Les points déjà gagnés restent au classement du Grand Prix, même en ayant raté des courses.
- Trois formats : Grand Prix de 6 courses, Grand Prix de 3 courses au hasard, ou une seule course au choix. Points par place : 25, 22, 20, 18, 16, 15… puis 1 pour tous les autres. Un Grand Prix en cours est repris si la page est rouverte.
- Grand Bleu, Volcan Griffu, Banquise Polaire, Manoir Hanté et Station Croquette sont en version réaliste ; Minou-Ville est en bande dessinée.
- Caméra : automatique, ou libre avec la touche C. En libre : ZQSD pour bouger, clic droit pour tourner, A et E pour descendre et monter, Maj pour aller plus vite, R pour revenir sur la course.
- Chaque circuit se sépare une fois en deux chemins qui se rejoignent : celui du haut est plus sûr, celui du bas plus court mais plein de pièges. Chaque coureur en prend un au hasard.
- Événements surprises toutes les 12 secondes environ, annoncés deux secondes avant, ou avec le bouton. Huit sont communs ; chaque circuit a aussi le sien : défilé, éruption, avalanche, requins, fantôme, trou noir. L'échange de places n'arrive jamais dans le dernier tiers.
- Bruitages fabriqués par le navigateur (aucun fichier, aucun droit d'auteur), avec un réglage « Son ». Ils démarrent après le premier clic sur la page.
- Subs, subs offerts et bits donnent un boost, limité à 10 secondes par joueur et par course. À décocher si la course fait gagner un vrai lot.
- Cliquer sur un pseudo du classement pour le suivre ; touche H pour cacher les boutons.
- « Mode léger » : retire les ombres, les contours et une partie du décor. Il s'active seul sous 32 images par seconde.
- Garder la fenêtre visible à l'écran : le navigateur met en pause une page cachée.

Les sources sont dans `course3d/src` : `circuits.js` (tracés et obstacles), `simulation.js` (règles et événements), `surprises.js` (événements en 3D), `sons.js` (bruitages), `parcours.js` (piste en 3D), `mondes.js` et `ville.js` (décors), `style.js` (rendu bande dessinée). Après une modification (y compris de `twitch.js`) : `npm install` puis `npm run build` dans `course3d`, qui recrée `course.html` et `course3d/personnage.html` (page d'essai du personnage). Moteur 3D : [three.js](https://threejs.org), licence MIT.

Images des circuits réalistes (`course3d/images`) : sable et rochers de [Poly Haven](https://polyhaven.com) (domaine public, CC0), lave de [ambientCG](https://ambientcg.com) (CC0) ; coraux, plantes, animaux et fond au loin créés avec ChatGPT. Le code est dans `images.js`, `nature.js` (outils communs), `recif.js`, `volcan.js`, `banquise.js`, `manoir.js` et `espace.js`.
