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
`course.html`, à ouvrir par double-clic. Les viewers écrivent `!play`, `!play 5` ou `!play jaune` (100 coureurs au maximum), puis tout se joue seul en une minute environ.
- Événements surprises toutes les 10 secondes environ, ou avec le bouton.
- Subs, subs offerts et bits donnent un boost, limité à 10 secondes par joueur et par course. À décocher si la course fait gagner un vrai lot.
- Cliquer sur un pseudo du classement pour le suivre ; touche H pour cacher les boutons.
- « Mode léger » : retire ombres, voitures, halos et la moitié des arbres. Il s'active seul sous 32 images par seconde.
- Garder la fenêtre visible à l'écran : le navigateur met en pause une page cachée.

Les sources sont dans `course3d/src`. Après une modification (y compris de `twitch.js`) : `npm install` puis `npm run build` dans `course3d`, qui recrée `course.html` et `course3d/personnage.html` (page d'essai du personnage). Moteur 3D : [three.js](https://threejs.org), licence MIT.
