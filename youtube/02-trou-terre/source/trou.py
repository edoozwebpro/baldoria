import sys,re,json
src=open(__file__.rsplit('/',1)[0]+'/long.py' if '/' in __file__ else 'long.py').read()
P=["Bon. Et si on creusait un trou à travers la Terre ? Genre, de part en part. Tu sautes dedans à Paris, et tu ressors de l'autre côté, trente-huit minutes plus tard. Sans moteur, sans rien. Et ça, c'est pas une blague, c'est de la physique. Sauf que pour y arriver, y a deux ou trois petits problèmes.",
"Premier problème : tu ressors où ? Tout le monde dit : en Chine. Eh ben non. L'opposé exact de Paris, c'est en plein océan, au large de la Nouvelle-Zélande. Juste à côté, y a des îles, elles s'appellent, je te jure, les îles des Antipodes. Donc prends un maillot. Et si tu veux vraiment ressortir en Chine, faut partir d'Argentine.",
"Deuxième problème : creuser. En mille neuf cent soixante-dix, les Soviétiques se lancent, tout au nord de la Russie. Ils y passent presque vingt ans. Résultat : douze kilomètres. C'est le trou le plus profond du monde, et il est large comme une assiette.",
"Sauf que la Terre, elle fait douze mille sept cents kilomètres. Si la Terre était une pomme, ils auraient même pas percé la peau. Et au fond, il faisait déjà cent quatre-vingts degrés.",
"Et nous, on veut aller au bout. D'abord, t'as la croûte : une trentaine de kilomètres. Ensuite le manteau : presque trois mille kilomètres de roche brûlante. Puis du fer liquide. Et tout au centre, une boule de fer solide, aussi chaude que la surface du Soleil.",
"Bon, admettons. On a une foreuse magique. Troisième problème : l'air. Au fond du trou, il serait tellement écrasé qu'il deviendrait épais comme un liquide. Donc on enlève l'air.",
"Et puis la Terre, elle tourne. Paris file à onze cents kilomètres heure, mais le centre, lui, il bouge pas. Du coup, en tombant, tu t'écrases contre la paroi. Le seul trou qui marche, c'est d'un pôle à l'autre. Mais nous, on triche.",
"Allez. Tu sautes. En cinquante secondes, t'as déjà battu les Russes. Au bout de dix minutes, tu fais plus de vingt mille kilomètres heure. Et pourtant, tu sens rien. Tu flottes.",
"Dix-neuf minutes : le centre de la Terre. Trente-cinq mille kilomètres heure. Ici, la Terre t'attire de tous les côtés à la fois, donc... elle t'attire plus du tout. Mais t'as tellement d'élan que tu continues. Et là, tu remontes.",
"Tu ralentis, tu ralentis... et à trente-huit minutes, tu arrives pile au bord. Vitesse : zéro. T'as une seconde pour t'accrocher. Parce que si tu rates le bord, tu retombes. Et tu refais tout le trajet, dans l'autre sens. Dix-neuf allers-retours par jour. Pour toujours.",
"Mais le plus fou, c'est que t'es même pas obligé de passer par le centre. Un tunnel tout droit, Paris-New York, ou Paris-Tokyo : ça prend toujours une quarantaine de minutes. Quelle que soit la distance. Sans une goutte d'essence.",
"Un physicien l'a publié, très sérieusement, en mille neuf cent soixante-six. Donc bon... techniquement, tout est prêt. Il manque juste le trou."]
if __name__=='__main__':
    a=src.index('P=[');b=src.index('m=Qwen');s=src[:a]+'P=P_\n'+src[b:]
    s=s.replace("n/{k}_{s}.wav","../trou/n/{k:02d}_{s}.wav");exec(compile(s,'x','exec'),dict(P_=P,__name__='x'))
