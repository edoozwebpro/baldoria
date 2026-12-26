// Contenu d'origine. Modifiable aussi depuis le bouton « Questions et mots ».
const DEFAULT_QUESTIONS = `# Culture / Facile
Combien de jours compte une année bissextile ? | 366 | 365 | 364 | 360
De quelle couleur est une émeraude ? | Verte | Bleue | Rouge | Jaune
Quel animal est Simba ? | Un lion | Un tigre | Un ours | Un singe
Combien de pattes a une araignée ? | 8 | 6 | 10 | 12
Quel insecte fabrique le miel ? | L'abeille | La guêpe | La fourmi | Le papillon
Quel est le plus grand animal du monde ? | La baleine bleue | L'éléphant d'Afrique | La girafe | Le requin-baleine
Quelle couleur obtient-on en mélangeant du bleu et du jaune ? | Vert | Violet | Orange | Marron
Dans quel pays se trouve la ville de Venise ? | L'Italie | L'Espagne | La Grèce | La France
Quel est le prénom du sorcier Potter ? | Harry | Ron | Neville | Drago
Combien de couleurs a le drapeau français ? | 3 | 2 | 4 | 5
Quel sport pratique Kylian Mbappé ? | Le football | Le basket | Le tennis | Le rugby
Avec quoi fait-on du pain ? | De la farine | Du riz | Des pommes de terre | Du sucre
Quel gaz respirons-nous pour vivre ? | L'oxygène | L'hélium | Le néon | Le méthane
Quel est l'ami étoile de mer de Bob l'éponge ? | Patrick | Carlo | Sandy | Gary
Combien y a-t-il de lettres dans l'alphabet français ? | 26 | 24 | 25 | 28
Quel astre éclaire la Terre le jour ? | Le Soleil | La Lune | Vénus | L'étoile Polaire
Quel super-héros vient de Krypton ? | Superman | Batman | Iron Man | Spider-Man
Quel est le patron des Minions ? | Gru | Shrek | Buzz l'Éclair | Woody
Dans quel sport marque-t-on des paniers ? | Le basket | Le handball | Le volley | Le hockey
Que mange surtout le panda géant ? | Du bambou | De l'eucalyptus | Du poisson | Des fourmis
Quel continent abrite l'Égypte ? | L'Afrique | L'Europe | L'Amérique | L'Océanie
Comment s'appelle le chien de Tintin ? | Milou | Idéfix | Rantanplan | Snoopy
Comment s'appelle le chien d'Obélix ? | Idéfix | Milou | Rantanplan | Pif
Combien de minutes y a-t-il dans deux heures ? | 120 | 100 | 60 | 200
Dans quel jeu trouve-t-on un Creeper ? | Minecraft | Fortnite | Terraria | Roblox
Quelle planète est la plus grande du système solaire ? | Jupiter | Saturne | Neptune | La Terre
Comment s'appelle le frère de Mario ? | Luigi | Wario | Toad | Yoshi
Quel pays a la forme d'une botte ? | L'Italie | La Grèce | Le Portugal | La Croatie
Combien de joueurs une équipe de foot a-t-elle sur le terrain ? | 11 | 10 | 9 | 12
Quel est le plus grand océan ? | Le Pacifique | L'Atlantique | L'Indien | L'Arctique
Dans Pokémon, quel est le type de Pikachu ? | Électrik | Feu | Normal | Psy
Qui a peint La Joconde ? | Léonard de Vinci | Michel-Ange | Raphaël | Botticelli
Quel animal est le plus rapide sur terre ? | Le guépard | Le lion | L'autruche | Le lévrier
Quelle est la monnaie du Japon ? | Le yen | Le yuan | Le won | Le baht
Combien de côtés a un hexagone ? | 6 | 5 | 7 | 8
Quel fruit sert de base au guacamole ? | L'avocat | Le citron vert | La mangue | Le kiwi
Quelle planète surnomme-t-on la planète rouge ? | Mars | Vénus | Mercure | Jupiter
Quelle est la capitale de l'Espagne ? | Madrid | Barcelone | Séville | Lisbonne

# Culture / Moyen
Quel est l'organe le plus lourd du corps humain ? | La peau | Le foie | Le cerveau | Les poumons
Combien de cordes a un violon ? | 4 | 5 | 6 | 8
Quelle planète a les anneaux les plus visibles ? | Saturne | Mars | Mercure | Vénus
Quel est le plus haut sommet du monde ? | L'Everest | Le K2 | Le mont Blanc | Le Kilimandjaro
Combien de joueurs une équipe de rugby à XV a-t-elle sur le terrain ? | 15 | 13 | 11 | 16
Combien de points vaut un essai au rugby à XV, sans transformation ? | 5 | 3 | 7 | 4
Quel est le plus grand désert chaud du monde ? | Le Sahara | Le Kalahari | Le Gobi | Le Sonora
Quel fleuve traverse Londres ? | La Tamise | La Seine | Le Danube | Le Rhin
Quel pays a offert la statue de la Liberté aux États-Unis ? | La France | Le Royaume-Uni | L'Espagne | L'Italie
Quelle ville est surnommée la Ville Éternelle ? | Rome | Athènes | Paris | Jérusalem
Quel est le seul mammifère capable de voler activement ? | La chauve-souris | L'écureuil volant | L'ornithorynque | Le lémurien
Quel scientifique est célèbre pour E = mc² ? | Albert Einstein | Isaac Newton | Galilée | Niels Bohr
Qui a mis au point le vaccin contre la rage ? | Louis Pasteur | Marie Curie | Alexander Fleming | Robert Koch
Combien de touches a un piano classique ? | 88 | 76 | 92 | 100
Quel est le plus long fleuve de France ? | La Loire | La Seine | Le Rhône | La Garonne
À quelle température l'eau bout-elle au niveau de la mer ? | 100 °C | 90 °C | 110 °C | 120 °C
Combien de dents a un adulte, dents de sagesse comprises ? | 32 | 28 | 30 | 36
Quelle épice est la plus chère du monde ? | Le safran | La vanille | La cannelle | Le poivre
Quelle entreprise a créé la PlayStation ? | Sony | Nintendo | Sega | Microsoft
Combien de cases compte un échiquier ? | 64 | 48 | 81 | 100
Quel roi de France était surnommé le Roi-Soleil ? | Louis XIV | Louis XVI | François Ier | Henri IV
Quel instrument mesure la pression de l'air ? | Le baromètre | Le thermomètre | L'anémomètre | L'hygromètre
Combien d'anneaux y a-t-il sur le drapeau olympique ? | 5 | 4 | 6 | 7
Dans quel pays est né le sushi tel qu'on le connaît ? | Le Japon | La Chine | La Corée du Sud | La Thaïlande
Quelle est la capitale de l'Australie ? | Canberra | Sydney | Melbourne | Perth
Quelle est la capitale du Canada ? | Ottawa | Toronto | Montréal | Vancouver
Combien de cœurs possède une pieuvre ? | 3 | 1 | 2 | 8
Quel est le symbole chimique de l'or ? | Au | Or | Ag | Go
En quelle année l'homme a-t-il marché sur la Lune pour la première fois ? | 1969 | 1959 | 1975 | 1981
Qui a écrit Les Misérables ? | Victor Hugo | Émile Zola | Balzac | Molière
Qui a écrit Le Petit Prince ? | Saint-Exupéry | Jules Verne | Marcel Pagnol | Albert Camus
Qui a peint La Nuit étoilée ? | Van Gogh | Monet | Cézanne | Picasso
En quelle année le mur de Berlin est-il tombé ? | 1989 | 1979 | 1991 | 1968
Quel gaz est le plus présent dans l'air ? | L'azote | L'oxygène | Le dioxyde de carbone | L'hydrogène
Quel est le plus petit pays du monde ? | Le Vatican | Monaco | Saint-Marin | Le Liechtenstein
Quelle langue parle-t-on surtout au Brésil ? | Le portugais | L'espagnol | Le français | L'italien
Combien d'os compte environ un corps adulte ? | 206 | 106 | 306 | 406
Qui a écrit « Je pense, donc je suis » ? | Descartes | Voltaire | Rousseau | Pascal

# Culture / Difficile
Quelle est la plus grande île du monde ? | Le Groenland | Madagascar | Bornéo | La Nouvelle-Guinée
Quelle est la fosse océanique la plus profonde ? | La fosse des Mariannes | La fosse de Porto Rico | La fosse du Japon | La fosse des Tonga
Combien de vertèbres cervicales a une girafe ? | 7 | 12 | 14 | 21
Quel métal est liquide à température ambiante ? | Le mercure | Le plomb | L'étain | Le zinc
Qui était le premier empereur romain ? | Auguste | Jules César | Néron | Trajan
Quel mathématicien a démontré le dernier théorème de Fermat ? | Andrew Wiles | Grigori Perelman | Henri Poincaré | Terence Tao
Quelle est la plus grande lune de Saturne ? | Titan | Europe | Ganymède | Encelade
Quelle est la plus grande lune du système solaire ? | Ganymède | Titan | La Lune | Callisto
Quel compositeur a écrit Les Quatre Saisons ? | Antonio Vivaldi | Jean-Sébastien Bach | Joseph Haydn | Georg Friedrich Haendel
Dans quel pays se trouve le site de Pétra ? | La Jordanie | L'Égypte | Israël | La Syrie
Combien d'États composent les États-Unis ? | 50 | 48 | 51 | 52
Quelle unité mesure la résistance électrique ? | L'ohm | Le volt | L'ampère | Le watt
Qui a découvert la pénicilline ? | Alexander Fleming | Louis Pasteur | Edward Jenner | Robert Koch
Quel roi de France a été assassiné par Ravaillac ? | Henri IV | Henri III | Louis XIII | Charles IX
Quel pays a le plus de fuseaux horaires, territoires d'outre-mer compris ? | La France | La Russie | Les États-Unis | La Chine
Quel os de l'avant-bras se trouve du côté du pouce ? | Le radius | Le cubitus | L'humérus | La clavicule
Quel était le premier long métrage d'animation de Pixar ? | Toy Story | 1001 Pattes | Monstres et Cie | Le Monde de Nemo
Qui a créé Tetris ? | Alekseï Pajitnov | Shigeru Miyamoto | Tōru Iwatani | Hideo Kojima
Dans quelle ville a eu lieu la première édition des Jeux olympiques modernes ? | Athènes | Paris | Londres | Rome
Comment s'appelle la peur des araignées ? | L'arachnophobie | L'ophiophobie | L'agoraphobie | L'acrophobie
Quel pays a pour langue officielle l'amharique ? | L'Éthiopie | La Somalie | Le Kenya | L'Arménie
Quelle bataille Napoléon gagne-t-il le 2 décembre 1805 ? | Austerlitz | Iéna | Wagram | Marengo
Quelle est la vitesse approximative de la lumière ? | 300 000 km/s | 30 000 km/s | 3 000 km/s | 3 000 000 km/s
Qui a peint le plafond de la chapelle Sixtine ? | Michel-Ange | Raphaël | Léonard de Vinci | Le Caravage
Quelle est la capitale du Kazakhstan ? | Astana | Almaty | Tachkent | Bichkek
Quelle est la capitale de la Nouvelle-Zélande ? | Wellington | Auckland | Christchurch | Hamilton
Quel élément chimique a pour symbole W ? | Le tungstène | Le titane | Le vanadium | Le zinc
En quelle année Constantinople est-elle prise par les Ottomans ? | 1453 | 1492 | 1204 | 1515
Qui a écrit Cent ans de solitude ? | Gabriel García Márquez | Pablo Neruda | Jorge Luis Borges | Mario Vargas Llosa
Quel est le lac le plus profond du monde ? | Le lac Baïkal | Le lac Tanganyika | Le lac Supérieur | Le lac Victoria
En quelle année Picasso a-t-il peint Guernica ? | 1937 | 1917 | 1945 | 1953
En quelle année l'édit de Nantes est-il signé ? | 1598 | 1685 | 1515 | 1643
Quelle est la monnaie de la Pologne ? | Le zloty | La couronne | Le forint | L'euro
Qui a composé le Boléro ? | Maurice Ravel | Claude Debussy | Georges Bizet | Erik Satie
Quel est le plus petit os du corps humain ? | L'étrier | Le marteau | L'enclume | Le coccyx
Quel studio a créé Dark Souls ? | FromSoftware | Capcom | Square Enix | Konami
Combien de temps met la lumière du Soleil pour arriver sur Terre ? | Environ 8 minutes | Environ 8 secondes | Environ 1 heure | Environ 1 jour
Quel est le numéro atomique du carbone ? | 6 | 8 | 12 | 14

# Logique / Facile
Rouge, vert, bleu… Quel mot n'a rien à faire avec eux ? | Chaise | Jaune | Violet | Orange | Ce n'est pas une couleur.
Main est à gant ce que pied est à… | Chaussette | Chapeau | Écharpe | Ceinture
Oiseau est à nid ce qu'abeille est à… | Ruche | Fleur | Miel | Terrier
Plus il y en a, moins on voit. Qu'est-ce que c'est ? | L'obscurité | La lumière | Les lunettes | Les fenêtres
Qu'est-ce qui se mouille en séchant ? | Une serviette | Le soleil | Un parapluie | Un poisson
Qu'est-ce qui a des dents mais ne mord pas ? | Un peigne | Un chien | Un requin | Un vampire
Un coq pond un œuf sur un toit pointu. De quel côté tombe-t-il ? | Aucun | À gauche | À droite | Des deux côtés | Un coq ne pond pas.
Quel mot s'écrit à l'envers comme à l'endroit ? | RADAR | ROUTE | TABLE | LIVRE
Complète la suite : 2, 4, 6, 8… | 10 | 9 | 12 | 16
Complète la suite : 1, 2, 4, 8… | 16 | 10 | 12 | 14 | On double à chaque fois.
Complète la suite : A, C, E, G… | I | H | J | F | On saute une lettre à chaque fois.
Complète la suite : L, M, M, J, V, S… | D | L | T | M | Ce sont les jours de la semaine.
Quel est l'intrus ? | Carotte | Pomme | Banane | Poire | Les autres sont des fruits.
Tom est plus grand que Léa, et Léa est plus grande que Max. Qui est le plus petit ? | Max | Léa | Tom | Impossible à savoir
Chat est à chaton ce que chien est à… | Chiot | Niche | Loup | Aboyer
J'ai 3 pommes et tu m'en prends 2. Combien en as-tu ? | 2 | 1 | 3 | 5 | Tu as celles que tu as prises.
Combien de mois ont au moins 28 jours ? | 12 | 1 | 11 | 7 | Tous les mois !
Qu'est-ce qui est le plus lourd ? | Pareil pour les trois | 1 kg de plumes | 1 kg de plomb | 1 kg de sable
Combien de pattes ont en tout 3 chiens et 2 poules ? | 16 | 14 | 18 | 20 | 12 pour les chiens et 4 pour les poules.
Si demain c'est vendredi, quel jour était-ce hier ? | Mercredi | Jeudi | Mardi | Samedi | Aujourd'hui, c'est jeudi.

# Logique / Moyen
Plus on en enlève, plus il est grand. Qu'est-ce que c'est ? | Un trou | Un gâteau | Un nuage | Une montagne
Le père de Paul est le fils unique de mon père. Qui suis-je pour Paul, si je suis un homme ? | Son père | Son oncle | Son grand-père | Son frère
Il t'appartient, mais les autres l'utilisent plus que toi. Qu'est-ce que c'est ? | Ton prénom | Ton téléphone | Ton argent | Ton lit
Un avion s'écrase pile sur une frontière. Où enterre-t-on les survivants ? | Nulle part | Dans le pays de départ | Dans le pays d'arrivée | Des deux côtés | Les survivants sont vivants !
Tu as une seule allumette, une bougie, une lampe à huile et une cheminée. Qu'allumes-tu en premier ? | L'allumette | La bougie | La lampe | La cheminée
Combien de coupes faut-il pour couper une bûche en 5 morceaux ? | 4 | 5 | 6 | 3
Si 3 chats ont 3 maisons et que chaque maison a 3 lits, combien de lits en tout ? | 9 | 27 | 6 | 3
Un médecin te donne 3 pilules à prendre une toutes les 30 minutes. Combien de temps durent-elles ? | 1 heure | 1 h 30 | 2 heures | 30 minutes | La première se prend tout de suite.
Complète la suite : 1, 1, 2, 3, 5, 8… | 13 | 11 | 12 | 15 | On additionne les deux derniers nombres.
Complète la suite : 1, 4, 9, 16… | 25 | 20 | 24 | 32 | Ce sont les carrés : 5 × 5 = 25.
Complète la suite : 3, 6, 11, 18… | 27 | 25 | 29 | 24 | On ajoute 3, puis 5, puis 7, puis 9.
Tu doubles le deuxième d'une course. À quelle place es-tu ? | 2e | 1er | 3e | Dernier | Tu prends sa place.
5 machines font 5 objets en 5 minutes. Combien de minutes faut-il à 100 machines pour 100 objets ? | 5 | 100 | 20 | 1 | Chaque machine fait un objet en 5 minutes.
Combien de fois écrit-on le chiffre 9 de 1 à 100 ? | 20 | 10 | 11 | 19 | 10 fois en unités et 10 fois en dizaines.
Une batte et une balle coûtent 1,10 €. La batte coûte 1 € de plus que la balle. Prix de la balle ? | 5 centimes | 10 centimes | 1 centime | 15 centimes | 1,05 € + 0,05 € = 1,10 €.
Un fermier a 17 moutons. Tous meurent sauf 9. Combien en reste-t-il ? | 9 | 8 | 17 | 0
Le père de Léa a 4 enfants : Lundi, Mardi, Mercredi et… | Léa | Jeudi | Vendredi | Dimanche
Tous les Zups sont des Zaps, et tous les Zaps sont des Zops. Qu'est-ce qui est sûr ? | Tous les Zups sont des Zops | Tous les Zops sont des Zups | Tous les Zaps sont des Zups | Aucun Zup n'est un Zop
Un escargot grimpe un mur de 10 m. Il monte de 3 m le jour et glisse de 2 m la nuit. Quel jour arrive-t-il en haut ? | Le 8e | Le 10e | Le 7e | Le 9e | Après 7 nuits il est à 7 m, et il finit le 8e jour.
4 personnes se serrent toutes la main une fois. Combien de poignées de main ? | 6 | 4 | 8 | 12
J'ai 4 ans et ma sœur a la moitié de mon âge. Quel âge aura-t-elle quand j'aurai 100 ans ? | 98 | 50 | 96 | 102 | Elle a toujours 2 ans de moins.

# Logique / Difficile
Derrière 3 portes : une voiture et 2 chèvres. Tu choisis une porte, et l'animateur, qui sait tout, en ouvre une autre sur une chèvre. Quelle est ta chance de gagner si tu changes ? | 2 sur 3 | 1 sur 2 | 1 sur 3 | 3 sur 4 | Ton premier choix n'était bon qu'une fois sur trois.
Si « tous les corbeaux sont noirs » est vrai, qu'est-ce qui est forcément vrai ? | Ce qui n'est pas noir n'est pas un corbeau | Tout ce qui est noir est un corbeau | Aucun autre oiseau n'est noir | Certains corbeaux sont gris
« Il pleut, donc le sol est mouillé » est vrai. Le sol est mouillé. Que sait-on ? | Rien de sûr sur la pluie | Il pleut | Il ne pleut pas | Il a plu hier | Le sol peut être mouillé pour une autre raison.
Quel est le nombre minimum de personnes pour être sûr que deux sont nées le même mois ? | 13 | 12 | 24 | 7 | Avec 12, elles peuvent toutes avoir un mois différent.
On lance deux dés. Quelle somme a le plus de chances de sortir ? | 7 | 6 | 8 | 12 | Il y a 6 façons de faire 7.
On lance 2 pièces. Quelle chance d'avoir au moins une fois pile ? | 3 sur 4 | 1 sur 2 | 2 sur 3 | 1 sur 4 | Seul face-face échoue.
Un train de 100 m roule à 100 m par minute et traverse un tunnel de 100 m. Combien de temps pour le traverser en entier ? | 2 minutes | 1 minute | 3 minutes | 1 min 30 | L'arrière du train doit sortir aussi.
Un livre a 100 pages numérotées de 1 à 100. Combien de chiffres a-t-on imprimés ? | 192 | 100 | 199 | 200 | 9 + 180 + 3.
Des nénuphars doublent de surface chaque jour et couvrent le lac en 48 jours. Quel jour en couvrent-ils la moitié ? | Le 47e | Le 24e | Le 46e | Le 36e | Ils doublent le dernier jour.
Complète la suite : 2, 6, 12, 20, 30… | 42 | 40 | 44 | 36 | 1×2, 2×3, 3×4… puis 6×7.
Complète la suite : 1, 11, 21, 1211… | 111221 | 1231 | 112211 | 12211 | On décrit le nombre d'avant : un 1, un 2, deux 1.
Complète la suite : 1, 2, 6, 24, 120… | 720 | 600 | 240 | 480 | On multiplie par 2, 3, 4, 5, puis 6.
10 chaussettes noires et 10 blanches, dans le noir. Combien en prendre pour être sûr d'avoir une paire ? | 3 | 2 | 11 | 10 | Avec 3 chaussettes, deux ont la même couleur.
Quel angle font les aiguilles d'une horloge à 3 h 15 ? | 7,5° | 0° | 15° | 5° | La petite aiguille a déjà avancé d'un quart d'heure.
Combien y a-t-il de carrés, de toutes tailles, sur un échiquier ? | 204 | 64 | 65 | 128 | 64 + 49 + 36 + 25 + 16 + 9 + 4 + 1.
8 billes, dont une plus lourde, et une balance à plateaux. Combien de pesées suffisent toujours ? | 2 | 1 | 3 | 4 | On pèse 3 contre 3, puis 1 contre 1.
10 personnes se serrent toutes la main une fois. Combien de poignées de main ? | 45 | 90 | 100 | 50 | 10 × 9 ÷ 2.
3 chats attrapent 3 souris en 3 minutes. Combien de chats pour 100 souris en 100 minutes ? | 3 | 100 | 33 | 1 | À trois, ils attrapent une souris par minute.
Aller à 60 km/h, retour par la même route à 30 km/h. Vitesse moyenne ? | 40 km/h | 45 km/h | 50 km/h | 35 km/h | Le retour dure deux fois plus longtemps.
Un prix augmente de 20 %, puis baisse de 20 %. Au final ? | Il a baissé de 4 % | Il n'a pas changé | Il a augmenté de 4 % | Il a baissé de 2 % | 100 € devient 120 €, puis 96 €.`;

const DEFAULT_WORDS = `manette
pirate
fromage
dragon
clavier
croissant
fantome
champion
trampoline
parachute
chocolat
aventure
kangourou
tempete
carnaval
pingouin
moustache
bibliotheque
astronaute
crocodile
trottinette
labyrinthe
parapluie
volcan
tournevis
grenouille
pyramide
saxophone
citrouille
marmotte`;
