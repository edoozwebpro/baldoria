# Chat Perché

Des jeux pour le chat Twitch : un quiz et une course de chats en 3D. Indépendant du site Baldoria : rien à installer, pas de serveur.

1. Ouvrir `index.html` dans Chrome, Edge ou Firefox (garder tous les fichiers dans le même dossier), ou lancer l'application Windows (voir plus bas).
2. Écran titre, puis menu : la course, le quiz, les options. Souris, flèches et Entrée, ou manette. `A` et `E` changent d'onglet, Échap revient en arrière et met en pause pendant une partie.
3. Options, « Twitch » : écrire le nom de la chaîne, puis « Connecter ». C'est retenu. Aucun mot de passe : le chat est seulement lu.
4. Dans OBS, ajouter une « Capture de fenêtre ».

### Les menus
- **La course** : « Grand Prix » (trois coupes : 3, 6 ou 11 circuits, et « Reprendre » s'il y en a un en cours), « Course libre » (choisir son circuit), « Participants », « Records » et « Boutique ».
- **La boutique** : la page à montrer aux spectateurs. Tous les prix à gauche, un chat qui porte ce qu'on regarde, et en grand ce qu'il faut écrire (« Cheer200 pirate »). Elle défile toute seule. Flèches haut et bas pour choisir une ligne (elle t'attend 25 s), gauche et droite pour changer de chapeau ou de pelage, Entrée pour rester dessus.
- **Le quiz** : « Nouvelle partie » (nombre de questions, thème, niveau, temps) et « Participants ».
- **Participants** : tous ceux qui ont déjà joué, par mois, par saison ou depuis toujours. Un clic sur une colonne trie ; un clic sur un pseudo ouvre sa fiche. « Nouvelle saison » remet les points à zéro pour la course et le quiz, sans rien effacer : les saisons passées restent consultables. Seules les parties finies comptent.
- **Options** : Twitch, course, image, son, statistiques et sauvegarde.
- **Moi contre le chat** est annoncé dans le menu (« Bientôt »), mais n'existe pas encore.

## Le quiz
« Ouvrir la salle d'attente » : les viewers écrivent `!entrer` (ou `!enter`), `!quitter` pour sortir. « Lancer la partie » ferme les inscriptions. « Voir la réponse » affiche les %, qui a juste ou faux et le classement ; « Question suivante » continue.

| Jeu | Le chat écrit | Gain |
| --- | --- | --- |
| Le quiz | A, B, C ou D | Facile 20, moyen 30, difficile 40 pour le premier à trouver, puis 10 % de moins par place (minimum le quart) |

« Ajouter 10 faux joueurs » permet d'essayer sans être en live.

À savoir :
- Avec beaucoup de retard sur le stream, choisir 30 s.
- Twitch bloque un message identique renvoyé en moins de 30 s : `A!` ou `!a` marchent aussi.
- Questions et participants sont gardés dans le navigateur. La salle se souvient de ses joueurs pendant huit heures.
- Le thème (culture, logique) et le niveau se règlent dans le menu ou dans la salle d'attente.
- `bank.js` contient la grande réserve de questions ; elle se désactive dans « Mes questions ».
- Les questions déjà posées sont retenues d'un live à l'autre et ne reviennent qu'une fois la réserve épuisée.
- `openquizzdb.js` : questions d'[OpenQuizzDB.org](https://www.openquizzdb.org), sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr) (sélection, niveaux ajoutés). Ce fichier garde cette licence.
- `online.js` : questions chargées en direct depuis [QuizzAPI](https://quizzapi.fr) à l'ouverture de la salle d'attente. Sans connexion, le jeu utilise ses propres questions.

## La course 3D
`course.html`, à ouvrir par double-clic. Les viewers écrivent `!play`, `!play 5` ou `!play jaune` (100 coureurs au maximum), puis tout se joue seul en deux à trois minutes.
- Onze circuits : Minou-Ville, Volcan Griffu, Banquise Polaire, Grand Bleu, Manoir Hanté, Station Croquette, Jungle Perdue, Usine à Bonbons, Far West, Cuisine Géante, Tokyo Néon.
- Un `!play` vaut pour une seule course, même dans un Grand Prix : il faut le refaire à chaque course. Écrit après le départ, il inscrit pour la suivante. Les points déjà gagnés restent au classement du Grand Prix, même en ayant raté des courses.
- Quatre formats : Grand Prix de 6 courses au hasard, de 3 courses au hasard, des 11 circuits, ou une seule course au choix. Le hasard prend d'abord les circuits qui n'ont pas servi depuis longtemps. Points par place : 25, 22, 20, 18, 16, 15… puis 1 pour tous les autres. Un Grand Prix en cours est repris si la page est rouverte.
- Minou-Ville est en bande dessinée ; les dix autres sont en version réaliste.
- Chaque circuit a sa propre piste et ses propres obstacles. Les règles et les tailles sont les mêmes partout, seule l'apparence change :

  | Circuit | Piste | Ce qui tourne | Ce qui se balance | Ce qui écrase | Ce qui fait rebondir |
  | --- | --- | --- | --- | --- | --- |
  | Minou-Ville | rue de fête foraine, confettis et marelles | sucres d'orge | maillets | — | cupcakes |
  | Volcan Griffu | dalles de basalte et lave | troncs brûlés | rochers | idoles de pierre | bulles de lave |
  | Banquise Polaire | plaques de glace et neige | poissons congelés | bonshommes de neige | — | manchots |
  | Grand Bleu | cité engloutie et mosaïque | pieuvres | — | coffres au trésor | poissons-globes |
  | Manoir Hanté | damier de marbre et tapis rouge | os | citrouilles | pianos hantés | chaudrons |
  | Station Croquette | coque de vaisseau et néons | lasers | — | robots | bumpers de flipper |
  | Jungle Perdue | dalles d'un temple | serpents | plantes carnivores | singes de pierre | grenouilles |
  | Usine à Bonbons | nappage et vermicelles | sucettes | berlingots | gros biscuits | oursons en gélatine |
  | Far West | planches et sable | pioches | cloches | coffres-forts | cactus |
  | Cuisine Géante | nappe à carreaux | cuillère et fourchette | poêles | cocottes | flans |
  | Tokyo Néon | rue mouillée et néons | baguettes sur un bol de ramen | lanternes | nigiris | chats porte-bonheur |

  « — » : ce circuit n'a pas cet obstacle. Son apparence est déjà dessinée (pop-corn, glaçon, ancre, boulet), au cas où on l'ajouterait.
- Caméra automatique : elle filme la course comme à la télé. Elle repère ce qui se passe (chocs, chutes à plusieurs, `!grab`, événements, duels, dépassements, arrivée) et devine souvent un choc une ou deux secondes avant, pour être déjà en place. Entre deux actions, elle varie les plans et montre aussi ceux qu'on voit peu. Un court ralenti souligne les gros moments, et une bande commente ce qu'on voit (case « Commentaires de la caméra » pour l'enlever).
- Trop près ou trop loin ? Options, « Course », « Caméra automatique » : proche, normale ou large.
- Clique sur un nom du classement pour suivre ce joueur, reclique pour revenir à la réalisation.
- Quand quelqu'un offre un sub ou des bits, son chat passe à l'écran.
- Caméra libre : touche C. En libre : ZQSD pour bouger, clic droit pour tourner, A et E pour descendre et monter, Maj pour aller plus vite, R pour revenir sur la course.
- Chaque circuit se sépare une fois en deux chemins qui se rejoignent : celui du haut est plus sûr, celui du bas plus court mais plein de pièges. Chaque coureur en prend un au hasard.
- Événements surprises, annoncés deux secondes avant, ou avec le bouton. Un sur deux est voté par le chat, l'autre est tiré au hasard. Huit sont communs ; chaque circuit a aussi le sien : défilé, éruption, avalanche, requins, fantôme, trou noir, boule du temple, bulles de gomme, train, vague de lait, Chat-Zilla. L'échange de places n'arrive jamais dans le dernier tiers.
- Bruitages fabriqués par le navigateur (aucun fichier, aucun droit d'auteur), avec un réglage « Son ». Ils démarrent après le premier clic sur la page.
- Les bits et les subs donnent des avantages, surtout visuels (voir plus bas). Une jauge commune déclenche une course en or, où les points sont doublés pour tout le monde.
- Touche H pour cacher les boutons.
- « Qualité automatique » : si le jeu descend sous 53 images par seconde, l'image est calculée en plus petit puis agrandie avec un filtre qui garde les bords nets (méthode FSR 1.0). Les pseudos restent toujours nets. Le jeu remonte seul dès que la machine respire. Le « mode léger » (sans ombres, contours ni une partie du décor) ne s'active qu'en dernier recours, sous 36 images par seconde.
- Garder la fenêtre visible à l'écran : le navigateur met en pause une page cachée.

### Ce que le chat peut faire pendant la course
| Le chat écrit | Effet |
| --- | --- |
| `!grab` (ou `!attrape`) | Une patte élastique attrape le chat juste devant et le tire en arrière. Une action toutes les 30 secondes par personne ; une petite patte dorée à côté du pseudo montre qu'elle est prête. |
| `!bouclier` | Protège 10 secondes d'un `!grab` ou d'un choc. Compte comme l'action des 30 secondes. |
| `!allez pseudo` (ou `!go pseudo`) | Donne un petit élan à quelqu'un, même si on ne court pas. |
| `1`, `2` ou `3` | Vote pour le prochain événement. Tout le monde peut voter. Le jeu attend quelques secondes après la fin, à cause du retard du stream. |

« Commandes du chat pendant la course » coupe tout d'un coup, par exemple si la course fait gagner un vrai lot.

### Bits et subs

| Palier | Avantage |
| --- | --- |
| 100 bits | 3 s de boost et des paillettes pendant la course |
| 200 bits | 3 s de boost, des paillettes, et un chapeau pour tout le live : cowboy, pirate, sorcier, viking, chef, casquette, hélice ou fleurs |
| 300 bits | La personne choisit seule le prochain événement, entre trois. Une fois par minute au maximum, pour tout le chat |
| 500 bits | 4 s de boost, des paillettes, et un pseudo en or pour tout le live |
| 750 bits | 4 s de boost, et un pelage pour tout le live : tigre, léopard, galaxie, arc-en-ciel ou or |
| 1 000 bits | Son chat devient géant pendant 7 s, en plus des paillettes et du pseudo en or |
| Sub ou réabonnement | 4 s de boost et une cape pour tout le live |
| Subs offerts | « Course offerte par… » en grand au départ, et un boost pour tout le monde (1,5 s pour 1 sub, 2,5 s pour 5, 3,5 s pour 10, 5 s pour 20, 6 s pour 50) |
| Jauge commune | Chaque bit la remplit, un sub compte pour 250. Pleine, la course suivante du Grand Prix est en or : points doublés. Sa taille se règle dans « Jauge » (2 000 au départ) |

- **Montrer les prix.** Dans la salle d'attente ou après une course, le bouton « Boutique (B) » ouvre la boutique en grand ; B ou Échap pour revenir. Le chat peut continuer à s'inscrire avec `!play`. Si quelqu'un paie pendant ce temps, son chat monte sur scène avec sa nouvelle tenue. Dans le chat, `!boutique` affiche la liste des prix à côté pendant 18 s. La boutique suit le réglage « Bits et subs » : en « visuel seulement », elle ne promet aucun boost.
- **Chapeaux et pelages.** La personne écrit celui qu'elle veut dans son message de bits (« Cheer200 pirate »), sinon le hasard choisit. Chaque palier donne aussi le look de ceux d'en dessous. Pendant le live, elle change autant qu'elle veut : `!chapeau viking`, `!pelage tigre`, et `!chapeau non` pour l'enlever. `!trace coeurs`, `!trace eclairs` ou `!trace etoiles` change la forme des paillettes. Rien de tout ça ne change la course.
- **Rien n'est perdu.** Un boost se met en pause pendant une chute. Ce qui n'a pas servi attend la prochaine course de la personne, même après un rechargement de la page.
- **Garde-fous.** 10 s de boost payé et un seul chat géant par personne et par course, rien de payé dans la dernière ligne droite, et pas de `!grab` à vendre. En simulation, à 20 coureurs, les chances de gagner passent de 5 % à 14 % quand quelqu'un prend le maximum.
- **Course avec un lot à gagner.** Choisis « visuel seulement » : il ne reste que les paillettes, les chapeaux, les pelages, le pseudo en or, la cape et le nom de celui qui offre la course. Payer ne doit jamais augmenter les chances de gagner un lot.
- Les boutons de « Essayer sans chat » simulent chaque palier. Ces essais ne sont pas enregistrés.

### Records de tous les temps
- Le meilleur temps de chaque piste est gardé d'un live à l'autre. Il s'affiche dans la salle d'attente, à la présentation et à l'arrivée. Pendant la course, un chrono montre l'avance ou le retard du premier, et un drapeau « Record » avance sur le profil de l'étape.
- Seuls les vrais joueurs comptent, et il faut être au moins deux. Les pistes d'un même circuit ont presque la même longueur (6 % d'écart au plus). Un boost payé fait gagner environ une seconde sur deux minutes.
- `!records` dans le chat affiche le tableau pendant 12 s, entre deux courses. Dans la salle, le bouton « Records » l'affiche ; dans le menu « Records », on peut effacer ceux d'une piste.
- Options, « Sauvegarde » : **faire une copie dans un fichier** (participants, saisons et records) et la reprendre sur un autre ordinateur. Dans un navigateur, vider ses données efface tout.

### Pistes nouvelles, statistiques et entraînement
- « Piste nouvelle à chaque course » : 150 à 200 pistes par circuit, inventées par le programme puis essayées en simulation, deux courses chacune. Une piste n'est gardée que si personne ne reste bloqué, si la durée est bonne et si les deux chemins se valent. Décocher pour retrouver les onze tracés d'origine.
- « Statistiques » : ce qui s'est passé dans les dernières courses, et les chutes piège par piège. « Régler la difficulté toute seule » rend les chats un peu plus ou un peu moins prudents devant un piège qui fait trop ou pas assez tomber. Tout reste dans le navigateur, rien n'est envoyé.
- Les chats cherchent leur chemin en prévoyant où sera chaque obstacle (`cerveau.js`). Leurs réglages (`savoir.js`) viennent d'un entraînement fait à l'avance ; ils n'apprennent pas pendant le live.

Dans `course3d/entrainement` (avec Node, facultatif) : `apprendre.mjs` entraîne les chats, `equilibrer.mjs` mesure les chutes, `enseignes.mjs` dessine les enseignes, `pistes.mjs` trie de nouvelles pistes. Après un changement de règles dans `simulation.js`, relancer `pistes.mjs`.

### Application Windows
Le même jeu, dans sa propre fenêtre, sans navigateur. Dézipper le dossier, puis double-cliquer sur « Chat Perché.exe ».

- Windows peut afficher « Windows a protégé votre ordinateur », parce que l'application n'est pas signée : « Informations complémentaires », puis « Exécuter quand même ».
- Participants, records, cosmétiques et réglages s'enregistrent tout seuls dans `Documents/Chat Perché/sauvegarde.json`, quelques secondes après chaque changement et à la fermeture. À côté : la sauvegarde précédente, et une copie par jour pendant vingt jours. Un fichier abîmé est remplacé par la copie la plus récente qui se lit.
- Le jeu s'appelait « La Kermesse du chat » : au premier lancement, les sauvegardes de l'ancien dossier sont recopiées. L'ancien dossier n'est pas modifié.
- Pour changer d'ordinateur, copier ce dossier au même endroit. Pour une nouvelle version, remplacer le dossier de l'application : la sauvegarde n'y est pas.
- Ce que le navigateur avait retenu n'est pas repris tout seul. Participants et records passent avec Options, « Sauvegarde », « Faire une copie dans un fichier », puis « Reprendre une copie ».
- F11 met en plein écran, et l'en sort. L'écran ne se met pas en veille, et la course continue derrière une autre fenêtre.
- Dans OBS : « Capture de fenêtre », méthode « Windows 10 ».
- Pour la fabriquer : `npm run build` dans `course3d`, puis `npm install` et `npm run fabriquer` dans `appli`. Le résultat arrive dans `appli/sortie`.

### Fichiers
Communs aux deux jeux : `twitch.js` (lecture du chat), `joueurs.js` (participants, mois et saisons), `rideau.js` (passage d'un écran à l'autre), `police/`. Le nom du jeu en 3D est dans `course3d/src/logo.js`. Le décor 3D du quiz est `quiz3d.js`, fabriqué avec la course.

Les sources de la course sont dans `course3d/src` : `circuits.js` (tracés, obstacles et invention des pistes), `pistes.js` (pistes gardées), `cerveau.js` (décisions des chats), `realisateur.js` (caméra automatique et commentaires), `bilan.js` (statistiques), `simulation.js` (règles et événements), `soutien.js` (bits, subs et jauge), `parures.js` (capes et paillettes), `vestiaire.js` (chapeaux et pelages), `boutique.js` (la liste des prix, lue par la boutique et la salle d'attente), `records.js` (records de tous les temps), `menu.js` et `menu.css` (menus), `theatre.js` (décors 3D des menus), `logo.js` et `lettres.js` (titre en 3D), `musique.js` (musique du menu), `affiches.js` (photos des circuits), `quiz3d.js` (décor du quiz), `agrandir.js` (agrandissement de l'image), `forge.js` (matières et outils pour fabriquer les obstacles), `habit_ville.js`, `habit_volcan.js`, `habit_banquise.js`, `habit_ocean.js`, `habit_manoir.js`, `habit_espace.js`, `habit_jungle.js`, `habit_bonbons.js`, `habit_farwest.js`, `habit_cuisine.js` et `habit_tokyo.js` (piste et obstacles de chaque circuit), `surprises.js` et `evenements.js` (événements en 3D), `sons.js` (bruitages), `parcours.js` (piste en 3D), `mondes.js` et `ville.js` (décors), `style.js` (rendu bande dessinée). Après une modification (y compris de `twitch.js`, `joueurs.js` ou `rideau.js`) : `npm install` puis `npm run build` dans `course3d`, qui recrée `course.html`, `quiz3d.js` et `course3d/personnage.html` (page d'essai du personnage). Moteur 3D : [three.js](https://threejs.org), licence MIT. Agrandissement d'après FSR 1.0 d'AMD, licence MIT. Police [Grandstander](https://fonts.google.com/specimen/Grandstander), licence OFL (dans `police`).

Images des circuits réalistes (`course3d/images`) : sable et rochers de [Poly Haven](https://polyhaven.com) (domaine public, CC0), lave de [ambientCG](https://ambientcg.com) (CC0). Plantes de la Jungle Perdue et du Far West, et fonds au loin de la Jungle, du Far West, des Bonbons et de la Cuisine : faits à partir d'images de Poly Haven (CC0). Fond de Tokyo Néon : dessiné par programme. Le reste (coraux, plantes, animaux et fonds des premiers circuits) : créé avec ChatGPT. Le code est dans `images.js`, `nature.js` (outils communs), `recif.js`, `volcan.js`, `banquise.js`, `manoir.js`, `espace.js`, `jungle.js`, `bonbons.js`, `farwest.js`, `cuisine.js` et `tokyo.js`. Les enseignes et les écrans de Tokyo Néon sont dessinés par `entrainement/enseignes.mjs`.
