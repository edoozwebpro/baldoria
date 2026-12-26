import json,numpy as np,soundfile as sf
O=.3;T=0;out=[];W=[];sr=24000
for k,f in enumerate(['0_2','1_2','2_2']):
    w,sr=sf.read(f'../tts/n/{f}.wav');e=np.convolve(w**2,np.ones(480)/480,'same')**.5;i=np.where(e>.008)[0];a=max(0,i[0]-1500);w=w[a:i[-1]+3000].copy()
    w*=.11/np.sqrt((w[abs(w)>.01]**2).mean());w[:240]*=np.linspace(0,1,240);w[-1500:]*=np.linspace(1,0,1500)
    W+=[(max(s-a/sr,0)+T,z-a/sr+T,x.lower(),k) for s,z,x in json.load(open(f'../tts/n/{f}.json'))]
    g=.45 if k<2 else 0;out+=[w,np.zeros(int(g*sr))];T+=len(w)/sr+g
sf.write('V.wav',np.concatenate(out),sr)
def F(b,p,n=0):return [w[0] for w in W if w[3]==b and w[2].lstrip("'").startswith(p)][n]
q=dict(idiot=F(0,'ouais'),sorgel=F(0,'hermann'),barrer=F(0,'barrer'),deux=F(0,'baisser'),ferme=F(0,'ferme'),attend=F(0,'attend')-.1,sans=F(1,'sans'),lacs=F(1,'quelques'),mars=F(1,'marseille'),pied=F(1,'pied'),corse=F(1,'corse'),fond=F(1,'tout'),ah=F(2,'ah'),dix=F(2,'dizaine'),bord=F(2,'bordeaux')-.4,fou=F(2,'fou'),six=F(2,'presque'),perce=F(2,'percé'),revenue=F(2,'mer'),deuxans=F(2,'moins'),donc=F(2,'donc'))
C=[(0,'bon',0,"Bon. Et si on vidait la Méditerranée ?"),(0,'ouais',0,"Ouais, je sais, c'est complètement idiot."),(0,'sauf',0,"Sauf qu'y a un architecte allemand"),(0,'qui',0,"qui y a vraiment pensé, hein."),(0,'en',0,"En 1928, le gars, Herman Sörgel,"),(0,'il',1,"il veut barrer le détroit de Gibraltar"),(0,'et',1,"et faire baisser la mer de 200 mètres."),(0,'nous',0,"Nous, on va aller plus loin."),(0,'on',2,"On ferme le robinet…"),(0,'et',2,"et on attend."),
(1,'alors',0,"Alors, sans l'Atlantique, la mer s'évapore."),(1,'presqu',0,"Presque un mètre par an."),(1,'au',0,"Au bout de 3 000 ans, il reste"),(1,'que',0,"que quelques lacs ultra-salés."),(1,'et',0,"Et là, ça devient n'importe quoi."),(1,'marseille',0,"Marseille-Alger ? Ça se fait à pied !"),(1,'750',0,"750 kilomètres de désert de sel."),(1,'la',2,"La Corse, elle, c'est devenu"),(1,'une',0,"une montagne plus haute que le mont Blanc."),(1,'et',1,"Et tout en bas, il fait genre 20 degrés de plus"),(1,'sur',0,"que sur la côte."),
(2,'ah',0,"Ah, et toute cette eau,"),(2,'il',0,"faut bien qu'elle aille quelque part."),(2,'du',0,"Du coup, les océans montent d'une dizaine de mètres."),(2,'désolé',0,"Désolé, Bordeaux."),(2,'mais',0,"Mais le plus fou,"),(2,'c',2,"c'est que c'est sans doute déjà arrivé,"),(2,'il',1,"y a presque 6 millions d'années."),(2,'et',1,"Et puis l'Atlantique a percé Gibraltar,"),(2,'et',2,"et la mer est revenue."),(2,'peut',0,"Peut-être en moins de deux ans."),(2,'donc',0,"Donc bon…"),(2,'on',0,"on va peut-être laisser le robinet ouvert.")]
S=[F(b,p,n)-.06 for b,p,n,_ in C];assert S==sorted(S),S
E=[w[1] for w in W];caps=[]
for i,s in enumerate(S):
    n=S[i+1] if i+1<len(S) else T+1;e=max(z for z in E if z<=n+.12);caps.append([round(max(s+O,.25),2),round(min(n,e+.4)+O,2),C[i][3]])
D=round(T+O+1.9,1);json.dump(dict(dur=D,off=O,vg=1,cue={k:round(v+O,2) for k,v in q.items()},caps=caps),open('cues.json','w'),ensure_ascii=False)
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
open('st.srt','w').write('\n'.join(f"{i+1}\n{f(a)} --> {f(b)}\n{x}\n" for i,(a,b,x) in enumerate(caps)))
print(D,{k:round(v+O,2) for k,v in q.items()});[print(*c) for c in caps]
