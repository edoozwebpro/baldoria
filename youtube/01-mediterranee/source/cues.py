import json
W=json.load(open('V.json'));O=.4
s=lambda a:round(a+O,2)
import re
def F(pat,n=0):
    # start time of the nth word starting with pat
    return [w[0] for w in W if w[2].lower().lstrip("'").startswith(pat)][n]
c=lambda *a:F(*a)
q=dict(idiot=c('alors'),sorgel=c('herman'),barrer=c('barrer'),deux=c('baisser'),ferme=c('ferme'),attend=c('attend')-.1,sans=c('sans'),lacs=c('quelques'),mars=c('marseille'),pied=c('pied'),corse=c('corse'),fond=c('tout'),ah=c('ah'),dix=c('dizaine'),bord=c('bordeaux')-.4,fou=c('fou'),six=c('presque',1),perce=c('percé'),revenue=c('mer',2),deuxans=c('moins'),donc=c('donc'))
T="""0|Et si on vidait la Méditerranée ?
alors|Alors oui, c'est complètement idiot.
sauf|Sauf qu'un architecte allemand y a vraiment pensé.
1928|En 1928, Herman Sörgel veut barrer
détroit|le détroit de Gibraltar
faire|et faire baisser la mer de 200 mètres.
nous|Nous, on va aller plus loin.
ferme|On ferme le robinet…
attend|et on attend.
sans|Sans l'Atlantique, la mer s'évapore,
presque|presque un mètre par an.
3000|En 3 000 ans, il ne reste
quelques|que quelques lacs ultra-salés.
là|Et là, ça devient n'importe quoi.
marseille|Marseille-Alger ? Ça se fait à pied !
750|750 kilomètres de désert de sel.
corse|La Corse, elle, devient une montagne
plus,1|plus haute que le mont Blanc.
tout|Et tout en bas, il fait bien 20 degrés de plus
que,3|que sur la côte.
ah|Ah, et toute cette eau,
finit|elle finit bien quelque part.
océans|Les océans montent d'une dizaine de mètres.
désol|Désolée, Bordeaux.
mais|Mais le plus fou,
doute|c'est que c'est sans doute déjà arrivé,
presque,1|il y a presque 6 millions d'années.
puis|Et puis l'Atlantique a percé Gibraltar,
mer,2|et la mer est revenue.
peut|Peut-être en moins de deux ans.
donc|Donc bon.
va,1|On va peut-être laisser le robinet ouvert."""
L=[x.split('|') for x in T.split('\n')]
for l in L:
    p=l[0].split(',');l[0]=0 if p[0]=='0' else F(p[0],int(p[1]) if len(p)>1 else 0)-{'1928':.2,'détroit':.2,'faire':.45,'ferme':.12,'attend':.15,'3000':.18,'là':.2,'corse':.2,'tout':.22,'finit':.12,'océans':.18,'doute':.68,'presque':.05,'puis':.2,'mer':.15,'va':.25}.get(p[0],0)
ends=[w[1] for w in W]
caps=[]
for i,(a,x) in enumerate(L):
    n=float(L[i+1][0]) if i+1<len(L) else 99
    e=max([z for z in ends if z<=n+.05] or [n]) if n<99 else W[-1][1]+.3;caps.append([s(float(a)) if i else .3,s(min(n,e+.35)),x])
json.dump(dict(dur=round(W[-1][1]+O+2.0,1),off=O,vg=1.0,cue={k:s(v) for k,v in q.items()},caps=caps),open('cues.json','w'),ensure_ascii=False)
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
open('st.srt','w').write('\n'.join(f"{i+1}\n{f(a)} --> {f(b)}\n{x}\n" for i,(a,b,x) in enumerate(caps)))

for x in caps:print(*x)
print(q)
