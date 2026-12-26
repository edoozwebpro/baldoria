'use strict';
// Grande réserve de questions, en plus de celles de « Questions et mots ».
// 1) TABLES : des paires « élément=réponse ». Les mauvaises réponses viennent des autres lignes.
// 2) LOGIC : des questions de logique calculées, renouvelées à chaque partie.

const upper = s => s[0].toUpperCase() + s.slice(1);
// « le Japon » → « du Japon », « Haïti » → « d'Haïti »
const de = s => s.startsWith('le ') ? 'du ' + s.slice(3) : s.startsWith('les ') ? 'des ' + s.slice(4)
  : /^(la |l')/.test(s) ? 'de ' + s : (/^[aeiouhéèîï]/i.test(s) ? "d'" : 'de ') + s;

const TABLES = [
  { kind: 'capitales', ask: a => `Quelle est la capitale ${de(a)} ?`, back: b => `Quel pays a pour capitale ${b} ?`,
    FACILE: `la France=Paris; l'Espagne=Madrid; l'Italie=Rome; l'Allemagne=Berlin; le Portugal=Lisbonne; la Belgique=Bruxelles; le Royaume-Uni=Londres; la Grèce=Athènes; la Russie=Moscou; le Japon=Tokyo; la Chine=Pékin; l'Irlande=Dublin; l'Autriche=Vienne; la Pologne=Varsovie; les États-Unis=Washington; l'Égypte=Le Caire; le Maroc=Rabat; l'Algérie=Alger; la Suède=Stockholm; le Danemark=Copenhague; la Suisse=Berne; les Pays-Bas=Amsterdam`,
    MOYEN: `la Norvège=Oslo; la Finlande=Helsinki; la Hongrie=Budapest; la Tchéquie=Prague; la Roumanie=Bucarest; la Bulgarie=Sofia; la Croatie=Zagreb; la Serbie=Belgrade; l'Ukraine=Kiev; la Turquie=Ankara; le Canada=Ottawa; l'Australie=Canberra; le Brésil=Brasilia; l'Argentine=Buenos Aires; le Chili=Santiago; le Pérou=Lima; la Colombie=Bogota; Cuba=La Havane; le Venezuela=Caracas; le Sénégal=Dakar; l'Inde=New Delhi; la Thaïlande=Bangkok; le Viêt Nam=Hanoï; la Corée du Sud=Séoul; l'Iran=Téhéran; l'Irak=Bagdad; le Liban=Beyrouth; la Syrie=Damas; le Kenya=Nairobi; l'Islande=Reykjavik; la Slovaquie=Bratislava; les Philippines=Manille; le Mali=Bamako; la Libye=Tripoli; le Cameroun=Yaoundé; Madagascar=Antananarivo; l'Arabie saoudite=Riyad`,
    DIFFICILE: `la Nouvelle-Zélande=Wellington; le Kazakhstan=Astana; la Mongolie=Oulan-Bator; l'Ouzbékistan=Tachkent; le Kirghizistan=Bichkek; le Tadjikistan=Douchanbé; le Turkménistan=Achgabat; l'Azerbaïdjan=Bakou; l'Arménie=Erevan; la Géorgie=Tbilissi; la Moldavie=Chisinau; l'Albanie=Tirana; la Macédoine du Nord=Skopje; la Slovénie=Ljubljana; l'Estonie=Tallinn; la Lettonie=Riga; la Lituanie=Vilnius; la Biélorussie=Minsk; Malte=La Valette; l'Équateur=Quito; le Paraguay=Asuncion; l'Uruguay=Montevideo; le Nicaragua=Managua; le Honduras=Tegucigalpa; le Costa Rica=San José; la Jamaïque=Kingston; Haïti=Port-au-Prince; le Népal=Katmandou; le Bhoutan=Thimphou; le Bangladesh=Dacca; le Laos=Vientiane; le Cambodge=Phnom Penh; Oman=Mascate; le Yémen=Sanaa; la Jordanie=Amman; le Qatar=Doha; l'Éthiopie=Addis-Abeba; l'Ouganda=Kampala; le Rwanda=Kigali; le Ghana=Accra; le Togo=Lomé; le Burkina Faso=Ouagadougou; le Niger=Niamey; le Tchad=N'Djamena; le Gabon=Libreville; l'Angola=Luanda; le Mozambique=Maputo; la Zambie=Lusaka; le Zimbabwe=Harare; la Namibie=Windhoek; le Botswana=Gaborone; le Soudan=Khartoum; la Somalie=Mogadiscio; la Mauritanie=Nouakchott; le Nigeria=Abuja; les Fidji=Suva; le Pakistan=Islamabad; l'Afghanistan=Kaboul` },
  { kind: 'préfectures', ask: a => `Quelle ville est la préfecture de ce département : ${a} ?`,
    MOYEN: `Rhône=Lyon; Isère=Grenoble; Hérault=Montpellier; Côte-d'Or=Dijon; Gard=Nîmes; Var=Toulon; Vaucluse=Avignon; Haute-Savoie=Annecy; Savoie=Chambéry; Loire=Saint-Étienne; Finistère=Quimper; Calvados=Caen; Charente-Maritime=La Rochelle; Sarthe=Le Mans; Somme=Amiens; Haute-Vienne=Limoges; Doubs=Besançon; Vienne=Poitiers; Aube=Troyes`,
    DIFFICILE: `Ain=Bourg-en-Bresse; Aisne=Laon; Allier=Moulins; Ardèche=Privas; Ariège=Foix; Aude=Carcassonne; Aveyron=Rodez; Cantal=Aurillac; Charente=Angoulême; Cher=Bourges; Corrèze=Tulle; Creuse=Guéret; Dordogne=Périgueux; Drôme=Valence; Eure=Évreux; Gers=Auch; Indre=Châteauroux; Jura=Lons-le-Saunier; Landes=Mont-de-Marsan; Lot=Cahors; Lozère=Mende; Manche=Saint-Lô; Marne=Châlons-en-Champagne; Mayenne=Laval; Meuse=Bar-le-Duc; Morbihan=Vannes; Nièvre=Nevers; Oise=Beauvais; Orne=Alençon; Tarn=Albi; Vendée=La Roche-sur-Yon; Vosges=Épinal; Yonne=Auxerre` },
  { kind: 'monuments', ask: a => `Dans quelle ville se trouve ${a} ?`,
    FACILE: `la tour Eiffel=Paris; le Colisée=Rome; Big Ben=Londres; la statue de la Liberté=New York; la Sagrada Família=Barcelone; l'Acropole=Athènes; la porte de Brandebourg=Berlin; la place Rouge=Moscou; l'Atomium=Bruxelles; le Christ rédempteur=Rio de Janeiro`,
    MOYEN: `le Burj Khalifa=Dubaï; le Taj Mahal=Agra; le pont du Golden Gate=San Francisco; le musée du Prado=Madrid; le pont du Rialto=Venise; la galerie des Offices=Florence; le pont Charles=Prague; la tour de Belém=Lisbonne; Sainte-Sophie=Istanbul; la Cité interdite=Pékin; l'Alhambra=Grenade; la Petite Sirène=Copenhague`,
    DIFFICILE: `le musée de l'Ermitage=Saint-Pétersbourg; le château du Belvédère=Vienne; le musée Vasa=Stockholm; le temple Kinkaku-ji=Kyoto; la mosquée Koutoubia=Marrakech; le Bastion des pêcheurs=Budapest; le château du Wawel=Cracovie; le Millennium Park=Chicago; les tours Petronas=Kuala Lumpur; le Rijksmuseum=Amsterdam` },
  { kind: 'livres', ask: a => `Qui a écrit « ${a} » ?`,
    FACILE: `Harry Potter à l'école des sorciers=J. K. Rowling; Le Seigneur des anneaux=J. R. R. Tolkien; Roméo et Juliette=William Shakespeare; Vingt Mille Lieues sous les mers=Jules Verne; Notre-Dame de Paris=Victor Hugo; Le Malade imaginaire=Molière; Les Trois Mousquetaires=Alexandre Dumas; Charlie et la Chocolaterie=Roald Dahl; Le Corbeau et le Renard=Jean de La Fontaine; Ça=Stephen King`,
    MOYEN: `Germinal=Émile Zola; Madame Bovary=Gustave Flaubert; L'Étranger=Albert Camus; 1984=George Orwell; Candide=Voltaire; Le Horla=Guy de Maupassant; Le Père Goriot=Honoré de Balzac; Les Fleurs du mal=Charles Baudelaire; Le Rouge et le Noir=Stendhal; Dracula=Bram Stoker; Phèdre=Jean Racine; Le Cid=Pierre Corneille; Le Crime de l'Orient-Express=Agatha Christie; Cyrano de Bergerac=Edmond Rostand; Orgueil et Préjugés=Jane Austen; Le Meilleur des mondes=Aldous Huxley; Don Quichotte=Miguel de Cervantès`,
    DIFFICILE: `Crime et Châtiment=Fiodor Dostoïevski; Guerre et Paix=Léon Tolstoï; Voyage au bout de la nuit=Louis-Ferdinand Céline; À la recherche du temps perdu=Marcel Proust; La Métamorphose=Franz Kafka; Ulysse=James Joyce; Le Maître et Marguerite=Mikhaïl Boulgakov; Le Deuxième Sexe=Simone de Beauvoir; Moby Dick=Herman Melville; Gatsby le Magnifique=Francis Scott Fitzgerald; La Condition humaine=André Malraux; Le Nom de la rose=Umberto Eco; Les Raisins de la colère=John Steinbeck; Mrs Dalloway=Virginia Woolf; Huis clos=Jean-Paul Sartre; L'Écume des jours=Boris Vian` },
  { kind: 'films', ask: a => `Qui a réalisé le film « ${a} » ?`,
    FACILE: `Titanic=James Cameron; Jurassic Park=Steven Spielberg; Pulp Fiction=Quentin Tarantino; Inception=Christopher Nolan; Le Seigneur des anneaux=Peter Jackson; Edward aux mains d'argent=Tim Burton; Intouchables=Olivier Nakache et Éric Toledano; Le Voyage de Chihiro=Hayao Miyazaki; Le Cinquième Élément=Luc Besson`,
    MOYEN: `Psychose=Alfred Hitchcock; Shining=Stanley Kubrick; Le Parrain=Francis Ford Coppola; Gladiator=Ridley Scott; Fight Club=David Fincher; Le Fabuleux Destin d'Amélie Poulain=Jean-Pierre Jeunet; La Haine=Mathieu Kassovitz; Les Temps modernes=Charlie Chaplin; Les Affranchis=Martin Scorsese; Le Bon, la Brute et le Truand=Sergio Leone; Forrest Gump=Robert Zemeckis; Parasite=Bong Joon-ho; Grave=Julia Ducournau; La Grande Vadrouille=Gérard Oury`,
    DIFFICILE: `Les Sept Samouraïs=Akira Kurosawa; Metropolis=Fritz Lang; Citizen Kane=Orson Welles; La Dolce Vita=Federico Fellini; À bout de souffle=Jean-Luc Godard; Les Quatre Cents Coups=François Truffaut; Mulholland Drive=David Lynch; Le Septième Sceau=Ingmar Bergman; Stalker=Andreï Tarkovski; La Règle du jeu=Jean Renoir; Playtime=Jacques Tati; Cléo de 5 à 7=Agnès Varda; Drive=Nicolas Winding Refn` },
  { kind: 'peinture', ask: a => `Quel artiste a créé « ${a} » ?`,
    MOYEN: `Le Cri=Edvard Munch; Impression, soleil levant=Claude Monet; La Jeune Fille à la perle=Johannes Vermeer; La Naissance de Vénus=Sandro Botticelli; La Liberté guidant le peuple=Eugène Delacroix; Le Baiser=Gustav Klimt; La Persistance de la mémoire=Salvador Dalí; Les Demoiselles d'Avignon=Pablo Picasso; Le Penseur=Auguste Rodin`,
    DIFFICILE: `Le Radeau de la Méduse=Théodore Géricault; La Ronde de nuit=Rembrandt; Les Ménines=Diego Vélasquez; Le Jardin des délices=Jérôme Bosch; L'École d'Athènes=Raphaël; Nighthawks=Edward Hopper; Le Fils de l'homme=René Magritte; Tres de mayo=Francisco de Goya; La Grande Vague de Kanagawa=Hokusai; Olympia=Édouard Manet; Un enterrement à Ornans=Gustave Courbet; Le Sacre de Napoléon=Jacques-Louis David; Les Époux Arnolfini=Jan van Eyck; Un dimanche après-midi à l'Île de la Grande Jatte=Georges Seurat` },
  { kind: 'jeux vidéo', ask: a => `Dans quelle série de jeux vidéo trouve-t-on ${a} ?`,
    FACILE: `Bowser=Super Mario; Link=The Legend of Zelda; Dracaufeu=Pokémon; Lara Croft=Tomb Raider; le Dr Eggman=Sonic; Steve=Minecraft; Kratos=God of War; Ryu et Ken=Street Fighter; Master Chief=Halo; Pac-Man et ses fantômes=Pac-Man`,
    MOYEN: `Geralt de Riv=The Witcher; Nathan Drake=Uncharted; Solid Snake=Metal Gear; Samus Aran=Metroid; Joel et Ellie=The Last of Us; Cloud Strife=Final Fantasy; Leon S. Kennedy=Resident Evil; Ezio Auditore=Assassin's Creed; Arthur Morgan=Red Dead Redemption; Tracer=Overwatch; Trevor Philips=Grand Theft Auto; Tom Nook=Animal Crossing; Sub-Zero=Mortal Kombat; Jinx et Teemo=League of Legends`,
    DIFFICILE: `Gordon Freeman=Half-Life; le commandant Shepard=Mass Effect; GLaDOS=Portal; Alucard=Castlevania; Pyramid Head=Silent Hill; Dante et Vergil=Devil May Cry; Phoenix Wright=Ace Attorney; Handsome Jack=Borderlands; Andrew Ryan=BioShock; Marcus Fenix=Gears of War; Garrus Vakarian=Mass Effect; Corvo Attano=Dishonored; Kazuma Kiryu=Yakuza; Sora et Riku=Kingdom Hearts` },
  { kind: 'mangas', ask: a => `Dans quel manga trouve-t-on ${a} ?`,
    FACILE: `Son Goku=Dragon Ball; Luffy=One Piece; Sasuke=Naruto; Light Yagami=Death Note; Eren Jäger=L'Attaque des Titans; Tanjiro=Demon Slayer; Saitama=One-Punch Man; Izuku Midoriya=My Hero Academia`,
    MOYEN: `Gon et Kirua=Hunter × Hunter; Ichigo Kurosaki=Bleach; Edward Elric=Fullmetal Alchemist; Ken Kaneki=Tokyo Ghoul; Yuji Itadori=Jujutsu Kaisen; Denji=Chainsaw Man; Natsu=Fairy Tail; Anya Forger=Spy × Family; Hinata et Kageyama=Haikyū!!; Ryo Saeba=City Hunter`,
    DIFFICILE: `Guts=Berserk; Thorfinn=Vinland Saga; Kenshiro=Hokuto no Ken; Hanamichi Sakuragi=Slam Dunk; Kenshin Himura=Rurouni Kenshin; Onizuka=GTO; Dio Brando=JoJo's Bizarre Adventure; Shinichi Izumi=Parasite; Yusuke Urameshi=Yū Yū Hakusho; Tetsuo et Kaneda=Akira` },
  { kind: 'musique', ask: a => `Qui chante « ${a} » ?`,
    FACILE: `Thriller=Michael Jackson; Bohemian Rhapsody=Queen; Alors on danse=Stromae; La Vie en rose=Édith Piaf; Rolling in the Deep=Adele; Umbrella=Rihanna; Shape of You=Ed Sheeran; Bad Romance=Lady Gaga; Yellow Submarine=The Beatles; Bad Guy=Billie Eilish; Dernière danse=Indila`,
    MOYEN: `Smells Like Teen Spirit=Nirvana; Hotel California=Eagles; Ne me quitte pas=Jacques Brel; La Bohème=Charles Aznavour; Like a Virgin=Madonna; Wonderwall=Oasis; Highway to Hell=AC/DC; Dancing Queen=ABBA; Foule sentimentale=Alain Souchon; L'Aventurier=Indochine; Lose Yourself=Eminem; Creep=Radiohead; Get Lucky=Daft Punk; Take On Me=a-ha`,
    DIFFICILE: `Paranoid Android=Radiohead; Stairway to Heaven=Led Zeppelin; Comfortably Numb=Pink Floyd; Baba O'Riley=The Who; Love Will Tear Us Apart=Joy Division; Paint It Black=The Rolling Stones; Riders on the Storm=The Doors; Un homme heureux=William Sheller; Osez Joséphine=Alain Bashung; Heroes=David Bowie; Les Copains d'abord=Georges Brassens; Avec le temps=Léo Ferré` },
  { kind: 'chimie', ask: a => `Quel est le symbole chimique de cet élément : ${a} ?`, back: b => `Quel élément chimique a pour symbole ${b} ?`,
    FACILE: `l'oxygène=O; l'hydrogène=H; le carbone=C; le fer=Fe; l'aluminium=Al; le calcium=Ca`,
    MOYEN: `l'azote=N; l'argent=Ag; l'or=Au; le cuivre=Cu; le sodium=Na; l'hélium=He; le zinc=Zn; le chlore=Cl; le soufre=S; l'uranium=U; le magnésium=Mg; le titane=Ti`,
    DIFFICILE: `le potassium=K; le plomb=Pb; le mercure=Hg; l'étain=Sn; le tungstène=W; l'antimoine=Sb; le phosphore=P; le manganèse=Mn; le platine=Pt; l'arsenic=As; le strontium=Sr; le bore=B` },
  { kind: 'animaux', ask: a => `Comment appelle-t-on le petit ${a} ?`,
    FACILE: `du chat=Le chaton; du chien=Le chiot; de la vache=Le veau; du cheval=Le poulain; de la poule=Le poussin; du mouton=L'agneau; du cochon=Le porcelet; du lion=Le lionceau; de l'ours=L'ourson`,
    MOYEN: `du sanglier=Le marcassin; du cerf=Le faon; du lièvre=Le levraut; du lapin=Le lapereau; du renard=Le renardeau; de l'oie=L'oison; du canard=Le caneton; du loup=Le louveteau; de la chèvre=Le chevreau; de l'âne=L'ânon; du dindon=Le dindonneau`,
    DIFFICILE: `du cygne=Le cygneau; de la pintade=Le pintadeau; du faisan=Le faisandeau; du pigeon=Le pigeonneau; de l'anguille=La civelle; de la couleuvre=Le couleuvreau; de la baleine=Le baleineau; de l'hirondelle=L'hirondeau; de la perdrix=Le perdreau; de la grenouille=Le têtard` },
  { kind: 'anglais', ask: a => `Que veut dire le mot anglais « ${a} » ?`,
    FACILE: `butterfly=Papillon; strawberry=Fraise; rabbit=Lapin; kitchen=Cuisine; window=Fenêtre; cheese=Fromage; snow=Neige; bridge=Pont; spoon=Cuillère; pencil=Crayon; sheep=Mouton; tree=Arbre`,
    MOYEN: `squirrel=Écureuil; hedgehog=Hérisson; pillow=Oreiller; shovel=Pelle; lawyer=Avocat (métier); eyebrow=Sourcil; thunder=Tonnerre; library=Bibliothèque; to forgive=Pardonner; feather=Plume; owl=Hibou; blackberry=Mûre; anchor=Ancre; to borrow=Emprunter`,
    DIFFICILE: `thimble=Dé à coudre; ladle=Louche; mole=Taupe; thistle=Chardon; to sneeze=Éternuer; wrench=Clé (outil); seldom=Rarement; badger=Blaireau; eventually=Finalement; anvil=Enclume; to dwell=Demeurer; hazelnut=Noisette; quicksand=Sables mouvants` },
  { kind: 'mythologie', ask: a => `Dans la mythologie grecque, qui est ${a} ?`,
    MOYEN: `le roi des dieux=Zeus; le dieu de la mer=Poséidon; le dieu des Enfers=Hadès; la déesse de l'amour=Aphrodite; le dieu de la guerre=Arès; le messager des dieux=Hermès; la déesse de la sagesse=Athéna; le dieu du vin=Dionysos; la déesse de la chasse=Artémis`,
    DIFFICILE: `la déesse des moissons=Déméter; la déesse du foyer=Hestia; la déesse de la victoire=Niké; le titan qui porte la voûte céleste=Atlas; le voleur du feu sacré=Prométhée; le passeur des Enfers=Charon; la femme d'Ulysse=Pénélope; le père d'Icare=Dédale; la muse de l'histoire=Clio; le dieu du sommeil=Hypnos` },
];

const DATES = {
  FACILE: `Christophe Colomb atteint l'Amérique=1492; prise de la Bastille=1789; fin de la Seconde Guerre mondiale=1945; début de la Première Guerre mondiale=1914; première Coupe du monde de foot gagnée par la France=1998; bataille de Marignan=1515; naufrage du Titanic=1912; attentats du World Trade Center=2001`,
  MOYEN: `inauguration de la tour Eiffel=1889; sacre de Napoléon Ier=1804; bataille de Waterloo=1815; débarquement en Normandie=1944; abolition de la peine de mort en France=1981; catastrophe de Tchernobyl=1986; assassinat de John F. Kennedy=1963; sortie du premier iPhone=2007; création de YouTube=2005; arrivée des pièces et billets en euros=2002; révolution russe=1917; krach de Wall Street=1929; couronnement impérial de Charlemagne=800; déclaration d'indépendance des États-Unis=1776; dissolution de l'URSS=1991; premier homme dans l'espace=1961; armistice de la Première Guerre mondiale=1918`,
  DIFFICILE: `bataille de Hastings=1066; bataille d'Azincourt=1415; mort de Jeanne d'Arc=1431; mort de Louis XIV=1715; massacre de la Saint-Barthélemy=1572; grand incendie de Londres=1666; traités de Westphalie=1648; ouverture du canal de Suez=1869; traité de Rome (CEE)=1957; naissance de la brebis Dolly=1996; tremblement de terre de Lisbonne=1755; abolition définitive de l'esclavage dans les colonies françaises=1848; sortie du jeu Pong=1972; lancement de Twitch=2011; libération de Nelson Mandela=1990; révocation de l'édit de Nantes=1685; bataille de Bouvines=1214; proclamation de la République populaire de Chine=1949`,
};

const pairs = text => (text || '').split(';').map(s => s.trim()).filter(Boolean).map(s => { const i = s.lastIndexOf('='); return [s.slice(0, i), s.slice(i + 1)]; });

function bankQuestions() {
  const out = [];
  for (const level of ['FACILE', 'MOYEN', 'DIFFICILE']) {
    const add = (kind, q, good, pool) => {
      const wrong = shuffle([...new Set(pool)].filter(x => x !== good)).slice(0, 3);
      out.push({ q, good, all: [good, ...wrong], why: '', theme: 'CULTURE', level, kind });
    };
    for (const t of TABLES) {
      const rows = pairs(t[level]);
      for (const [a, b] of rows) {
        add(t.kind, t.ask(a), b, rows.map(r => r[1]));
        if (t.back) add(t.kind, t.back(b), upper(a), rows.map(r => upper(r[0])));
      }
    }
    for (const [event, year] of pairs(DATES[level])) {
      const y = Number(year), gaps = level === 'DIFFICILE' ? [-14, -9, -5, 4, 8, 12] : [-32, -20, -11, 9, 18, 27];
      add('dates', `En quelle année ? ${upper(event)}`, year, gaps.map(g => y + g).filter(v => v <= 2020).map(String));
    }
  }
  return out;
}

/* ---------- Logique calculée ---------- */
const between = (a, b) => a + rand(b - a + 1);
const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const NAMES = ['Tom', 'Léa', 'Max', 'Zoé', 'Hugo', 'Inès', 'Sam', 'Nora'];
const CODE_WORDS = ['CHAT', 'LUNE', 'ROBOT', 'PIZZA', 'TIGRE', 'FUSEE', 'PIANO', 'MAGIE', 'SUCRE', 'DRAGON'];

// Trois mauvaises réponses proches, positives et différentes.
function near(good, traps = [], unit = '') {
  const set = new Set(traps.filter(v => v !== good && v > 0 && Number.isInteger(v)));
  const step = good > 200 ? 10 : good > 60 ? 5 : 1;
  while (set.size < 3) { const v = good + step * between(-5, 5); if (v > 0 && v !== good) set.add(v); }
  return [good, ...shuffle([...set]).slice(0, 3)].map(v => v + unit);
}
const days = good => [DAYS[good], ...shuffle(DAYS.filter((_, i) => i !== good)).slice(0, 3)].map(upper);
const suite = list => `Complète la suite : ${list.join(', ')}…`;
const shift = (w, n) => [...w].map(c => ALPHA[(ALPHA.indexOf(c) + n + 26) % 26]).join('');

// Chaque fonction renvoie [question, réponses (la bonne en premier), explication].
const LOGIC = {
  FACILE: {
    'suite +': () => { const a = between(1, 20), s = between(2, 9); return [suite([0, 1, 2, 3].map(i => a + i * s)), near(a + 4 * s), `On ajoute ${s} à chaque fois.`]; },
    'suite -': () => { const s = between(2, 7), a = 5 * s + between(3, 30); return [suite([0, 1, 2, 3].map(i => a - i * s)), near(a - 4 * s), `On enlève ${s} à chaque fois.`]; },
    'suite x2': () => { const a = between(3, 12); return [suite([a, a * 2, a * 4, a * 8]), near(a * 16, [a * 10, a * 12, a * 14]), 'On double à chaque fois.']; },
    lettres: () => { const s = between(2, 3), a = rand(26 - 4 * s), g = a + 4 * s; return [suite([0, 1, 2, 3].map(i => ALPHA[a + i * s])), [ALPHA[g], ...shuffle([g - 2, g - 1, g + 1, g + 2].filter(i => i < 26)).slice(0, 3).map(i => ALPHA[i])].concat(g > 24 ? [ALPHA[g - 3]] : []).slice(0, 4), `On avance de ${s} lettres à chaque fois.`]; },
    jours: () => { const d = rand(7), n = between(2, 6); return [`Aujourd'hui, c'est ${DAYS[d]}. Quel jour serons-nous dans ${n} jours ?`, days((d + n) % 7), '']; },
    pattes: () => { const a = between(2, 6), b = between(2, 7); return [`Combien de pattes ont en tout ${a} chats et ${b} canards ?`, near(a * 4 + b * 2, [(a + b) * 4, (a + b) * 2]), `${a} × 4 + ${b} × 2.`]; },
    ordre: () => { const [a, b, c] = shuffle(NAMES); return [`${a} court plus vite que ${b}, et ${b} court plus vite que ${c}. Qui est le plus rapide ?`, [a, b, c, 'Impossible à savoir'], '']; },
    calcul: () => { const a = between(3, 9), b = between(3, 9), c = between(2, 15); return [`Combien font ${a} × ${b} + ${c} ?`, near(a * b + c, [a * (b + c)]), "La multiplication se fait d'abord."]; },
    monnaie: () => { const n = between(2, 4), p = between(2, 4); return [`Tu achètes ${n} glaces à ${p} € avec un billet de 20 €. Combien te rend-on ?`, near(20 - n * p, [20 - p], ' €'), '']; },
  },
  MOYEN: {
    'suite x3': () => { const a = between(2, 9); return [suite([a, a * 3, a * 9, a * 27]), near(a * 81, [a * 54, a * 36, a * 72]), 'On multiplie par 3.']; },
    fibonacci: () => { const s = [between(1, 9), between(2, 12)]; while (s.length < 7) s.push(s.at(-1) + s.at(-2)); return [suite(s.slice(0, 6)), near(s[6]), 'On additionne les deux derniers nombres.']; },
    'suite croissante': () => { const a = between(1, 15), k = between(1, 4), s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + k + i); return [suite(s.slice(0, 5)), near(s[5], [s[4] + k + 3]), `On ajoute ${k}, puis ${k + 1}, puis ${k + 2}…`]; },
    alternance: () => { const a = between(2, 15), p = between(4, 9), m = between(1, 3), s = [a]; for (let i = 0; i < 6; i++) s.push(s[i] + (i % 2 ? -m : p)); return [suite(s.slice(0, 6)), near(s[6], [s[5] + p]), `On ajoute ${p}, puis on enlève ${m}.`]; },
    âges: () => { const [a, b] = shuffle(NAMES), x = between(4, 14), d = between(2, 9), n = between(5, 20); return [`${a} a ${x} ans et ${b} a ${d} ans de plus. Quel âge aura ${b} dans ${n} ans ?`, near(x + d + n, [x + n, x + d]), '']; },
    pourcentage: () => { const p = between(2, 15) * 20, r = [10, 20, 25, 30, 50][rand(5)]; return [`Un article coûte ${p} €. Il est soldé à −${r} %. Quel est son nouveau prix ?`, near(p - p * r / 100, [p * r / 100, p - r], ' €'), `On enlève ${p * r / 100} €.`]; },
    horaires: () => { const h = between(8, 20), m = between(1, 11) * 5, d = between(7, 23) * 5, f = t => `${Math.floor(t / 60) % 24} h ${String(t % 60).padStart(2, '0')}`, t = h * 60 + m + d; return [`Un film commence à ${f(h * 60 + m)} et dure ${d} minutes. À quelle heure finit-il ?`, [t, ...shuffle([t - 20, t - 10, t + 10, t + 20]).slice(0, 3)].map(f), '']; },
    code: () => { const w = CODE_WORDS[rand(10)]; return [`Si on remplace chaque lettre par la suivante (A devient B), que devient ${w} ?`, [shift(w, 1), shift(w, -1), shift(w, 2), shift(w, 1).slice(0, -1) + w.at(-1)], '']; },
    ordre: () => { const [a, b, c, d] = shuffle(NAMES); return [`${a} est devant ${b}. ${c} est derrière ${b}. ${d} est devant ${a}. Qui est en deuxième ?`, [a, b, c, d], `L'ordre est ${d}, ${a}, ${b}, ${c}.`]; },
    file: () => { const a = between(4, 15), b = between(4, 15); return [`Dans une file, tu es ${a}e en partant du début et ${b}e en partant de la fin. Combien de personnes y a-t-il ?`, near(a + b - 1, [a + b, a + b - 2, a + b + 1]), "Il ne faut pas te compter deux fois."]; },
    équation: () => { const x = between(3, 15), a = between(2, 6), b = between(3, 20); return [`Je pense à un nombre. Je le multiplie par ${a}, j'ajoute ${b}, et j'obtiens ${a * x + b}. Quel est ce nombre ?`, near(x), `(${a * x + b} − ${b}) ÷ ${a}.`]; },
  },
  DIFFICILE: {
    'jours lointains': () => { const d = rand(7), n = between(30, 365); return [`Aujourd'hui, c'est ${DAYS[d]}. Quel jour serons-nous dans ${n} jours ?`, days((d + n) % 7), `${n} jours, c'est ${Math.floor(n / 7)} semaines et ${n % 7} jour${n % 7 > 1 ? 's' : ''}.`]; },
    'suites mêlées': () => { const a = between(1, 9), s = between(2, 5), b = between(20, 40), t = between(2, 4); return [suite([a, b, a + s, b - t, a + 2 * s, b - 2 * t]), near(a + 3 * s, [b - 3 * t, a + 4 * s]), `Deux suites se croisent : l'une fait +${s}, l'autre −${t}.`]; },
    'x2 + n': () => { const n = between(1, 5), s = [between(2, 6)]; while (s.length < 6) s.push(s.at(-1) * 2 + n); return [suite(s.slice(0, 5)), near(s[5], [s[4] * 2, s[4] * 2 + n + 1, s[4] * 2 - n]), `On double, puis on ajoute ${n}.`]; },
    carrés: () => { const k = between(1, 9), a = between(1, 5); return [suite([0, 1, 2, 3, 4].map(i => (a + i) ** 2 + k)), near((a + 5) ** 2 + k, [(a + 5) ** 2, (a + 5) ** 2 + k + 2, (a + 5) ** 2 + k - 2]), `Ce sont des carrés auxquels on ajoute ${k}.`]; },
    poignées: () => { const n = between(5, 20); return [`${n} joueurs s'affrontent tous une fois en duel. Combien de duels en tout ?`, near(n * (n - 1) / 2, [n * (n - 1), n * n, n * (n + 1) / 2]), `${n} × ${n - 1} ÷ 2.`]; },
    tournoi: () => { const n = between(20, 200); return [`Tournoi à élimination directe avec ${n} joueurs, un perdant éliminé par match. Combien de matchs pour avoir un vainqueur ?`, near(n - 1, [n, Math.floor(n / 2), n + 1]), 'Chaque match élimine un joueur, et il faut tous les éliminer sauf un.']; },
    'code inverse': () => { const w = CODE_WORDS[rand(10)], n = between(2, 4), o = shuffle(CODE_WORDS.filter(x => x.length === w.length && x !== w)); while (o.length < 3) o.push(shift(w, o.length + 1)); return [`Chaque lettre a été avancée de ${n} rangs dans l'alphabet. Quel mot se cache derrière ${shift(w, n)} ?`, [w, ...o.slice(0, 3)], '']; },
    'têtes et pattes': () => { const p = between(4, 15), l = between(3, 12); return [`Une ferme a des poules et des lapins : ${p + l} têtes et ${2 * p + 4 * l} pattes. Combien de lapins ?`, near(l, [p]), `Avec seulement des poules, il y aurait ${2 * (p + l)} pattes. Chaque lapin en ajoute 2.`]; },
    âges: () => { const k = between(2, 4), x = between(4, 12), [a, b] = shuffle(NAMES); return [`${a} a ${k} fois l'âge ${de(b)}. À deux, ils ont ${x * (k + 1)} ans. Quel âge a ${a} ?`, near(x * k, [x, x * (k + 1) - k]), `${b} a ${x} ans.`]; },
    somme: () => { const n = between(2, 10) * 10; return [`Combien font 1 + 2 + 3 + … + ${n} ?`, near(n * (n + 1) / 2, [n * n / 2, n * (n - 1) / 2, n * (n + 1)]), `${n} × ${n + 1} ÷ 2.`]; },
    robinets: () => { const [a, b, t] = [[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [12, 24, 8], [20, 30, 12], [5, 20, 4], [15, 30, 10], [9, 18, 6]][rand(9)]; return [`Un robinet remplit une cuve en ${a} heures, un autre en ${b} heures. Combien de temps avec les deux ?`, near(t, [(a + b) / 2, b - a], ' h'), '']; },
  },
};

function logicQuestions() {
  const out = [];
  for (const [level, makers] of Object.entries(LOGIC)) for (const [kind, make] of Object.entries(makers)) for (let i = 0; i < 8; i++) {
    const [q, all, why] = make();
    out.push({ q, good: all[0], all, why, theme: 'LOGIQUE', level, kind: 'logique ' + kind });
  }
  return out;
}
