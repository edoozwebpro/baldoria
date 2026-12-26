# La Kermesse du chat

Des mini-jeux pour le chat Twitch. Indépendant du site Baldoria : rien à installer, pas de serveur.

1. Ouvrir `index.html` dans Chrome, Edge ou Firefox (garder tous les fichiers dans le même dossier).
2. Écrire le nom de la chaîne, puis « Connecter ». Aucun mot de passe : le chat est seulement lu.
3. Dans OBS, ajouter une « Capture de fenêtre » du navigateur.
4. Les viewers écrivent `!enter`, puis lancer un jeu. `!quitter` pour sortir.

| Jeu | Le chat écrit | Gain |
| --- | --- | --- |
| Plancher piégé | A à F | 50 au dernier debout |
| La course | 1, 2 ou 3 | 50 / 30 / 15 |
| Le quiz | A, B, C ou D | Facile 10, moyen 15, difficile 20, et +5 au plus rapide |
| Mot mélangé | le mot | 20 au premier |

« Ajouter 10 faux joueurs » permet d'essayer sans être en live.

À savoir :
- Avec beaucoup de retard sur le stream, choisir 30 s.
- Twitch bloque un message identique renvoyé en moins de 30 s : `A!` ou `!a` marchent aussi.
- Joueurs, scores et questions sont gardés dans le navigateur.
- Le thème (culture, logique) et le niveau du quiz se règlent en bas de l'écran.
- `bank.js` contient la grande réserve de questions ; elle se désactive dans « Questions et mots ».
- Les questions déjà posées sont retenues d'un live à l'autre et ne reviennent qu'une fois la réserve épuisée.
