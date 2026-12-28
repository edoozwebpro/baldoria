import re
s=open('../stop/bed.py').read()
i=s.index("Am=[[");j=s.index("pats=[[")
s=s[:i]+'''Do=[[38,50,57,62],[36,48,55,64],[41,53,57,60],[38,50,57,65]];Mj=[[43,55,59,62],[41,53,57,60],[36,48,55,60],[43,55,62,67]];Mi=[[38,50,53,57],[46,53,58,62],[43,50,55,58],[45,52,57,61]];Te=[[38,50,57,62],[39,51,58,63],[38,50,56,62],[36,48,55,60]]
C_=C['dur'];pj=w(2,'personne')
SEC=[(0,w(0,'pas')-.4,84,Do,.8),(w(0,'pas')-.2,w(0,'juste')-.4,112,Te,.8),(w(0,'juste')-.2,B[2]-.4,104,Do,1.1),(B[2],pj-.3,112,Mj,1),(w(3,'tu'),B[4]-.4,100,Do,.9),(B[4],B[6]-.4,116,Mj,1),(B[6],B[7]-.3,104,Do,.95),(B[7],w(7,'donc')-.4,88,Te,.85),(w(7,'donc'),B[8]-.3,108,Do,.95),(B[8],B[9]-.3,120,Mj,1),(B[9],w(9,'tombe')-.3,112,Do,1),(w(9,'cause')-.2,B[10]-.4,96,Mj,.8),(B[10],w(10,'lèves')-.5,76,Mi,.7),(w(10,'lèves'),B[11]-.3,72,Mj,.85),(B[11],B[12]-.4,100,Do,.95),(B[12],w(12,'franchement')-.3,120,Te,1),(w(12,'franchement'),B[13]-.3,108,Do,.95),(B[13],w(13,'voilà')-.3,120,Mj,1),(w(13,'téléphone'),B[14]-.3,84,Do,.8),(B[14],B[15]-.4,104,Mj,.95),(B[15],B[16]-.4,96,Do,.9),(B[16],B[17]-.4,88,Mj,.9),(B[17],B[18]-.4,92,Do,.9),(B[18],w(18,'pleut')-.4,96,Do,.9),(w(18,'pleut'),B[19]-.4,72,Mi,.85),(B[19],B[20]-.4,80,Te,.9),(B[20],B[21]-.4,120,Mj,1.05),(B[21],C_-3.2,104,Mj,1)]
'''+s[j:]
i=s.index("for b in range(1,23)")
s=s[:i]+'''for b in range(1,22):add(whoosh(1.2,250,1500,.55),B[b]-.75,.10)
def drum(f=95):
    u=np.arange(int(.35*sr))/sr;return np.sin(2*np.pi*(f*u+3*(1-np.exp(-u*40))/3))*np.exp(-u*14)+.15*bp(rng.normal(size=len(u)),300,2500)*np.exp(-u*40)
for a,z,bpm,ch,g in SEC:
    if bpm<96:continue
    q=60/bpm;T=a;n=0
    while T<z:
        if n%4 in(0,3) or n%8==5:add(drum(95 if n%4==0 else 140),T,.10*g*(1 if n%4==0 else .6),.15)
        n+=1;T+=q/2
for a,z,bpm,ch,g in SEC:   # drone
    d=z-a
    if d>3 and ch is not Te:add(pad(hz(38 if ch is not Mj else 43),d),a,.016*g)
def bell(f=196,d=4):
    u=np.arange(int(d*sr))/sr;return sum(np.sin(2*np.pi*f*r*u)*np.exp(-u*k)*g for r,k,g in((.5,.7,.6),(1,1,1),(1.19,1.3,.6),(1.5,1.6,.4),(2,2,.6),(2.74,3,.3),(4.1,5,.2)))*np.minimum(1,u*900)
def grunt(f=95):
    u=np.arange(int(.22*sr))/sr;ph=np.cumsum(f*(1+.35*np.sin(np.pi*u/.22))+18*np.sin(2*np.pi*31*u))/sr;x=np.sign(np.sin(2*np.pi*ph))*.5+.5*rng.normal(size=len(u))*(.5+.5*np.sin(2*np.pi*31*u));return bp(x,180,1300)*np.sin(np.pi*u/.22)
hit=lambda b,p,f=54,g=.3,n=0:add(thud(f),w(b,p,n)-.08,g)
cross=lambda t:(add(whoosh(.25,900,5000,.5),t,.10),add(thud(110)[:int(.2*sr)],t+.12,.12))
for p in('téléphone','café','toilettes'):cross(w(0,p)+.3)
hit(0,'paris',44,.5);hit(1,'deux',50,.3);hit(1,'notre',46,.35);hit(2,'personne',40,.4)
for p in('frites','patate','tomate','maïs','chocolat','dinde','café'):cross(w(4,p)+.25)
hit(4,'pain',50,.35);hit(4,'kilo',48,.35);cross(w(5,'personne')-.15);hit(6,'légende',48,.4)
def bub(a,z,g):
    T=a
    while T<z:
        f=rng.uniform(350,900);u=np.arange(int(.07*sr))/sr;add(np.sin(2*np.pi*(f*u+f*4*u*u))*np.sin(np.pi*u/.07),T,g,rng.uniform(-.4,.4));T+=rng.uniform(.03,.16)
bub(w(5,'soupe')-.2,w(5,'fourchette')-.5,.02);bub(w(7,'bouillir')-.4,B[8]-.4,.045);bub(B[8]+.2,w(8,'vingt')-.4,.025)
add(whoosh(.5,1500,8000,.3),w(7,'épée')-.35,.16);cross(w(7,'épée')-.05);hit(7,'diarrhée',38,.4)
for i in range(26):add(tick(),w(8,'vingt')-.3+i*.05,.06)
for i,t in enumerate((0,.35,1.1,1.45,2.0)):add(grunt(88+i*9),w(9,'cochons')-.3+t,.16,-.4+i*.2)
T=w(9,'mille')-.5;n=0
while T<w(9,'tombe')-.45:add(thud(150)[:int(.07*sr)],T,.13*(1 if n%4<2 else .7));n+=1;T+=[.09,.09,.09,.17][n%4]
for t in(0,.25):add(grunt(120),w(9,'cochon',1)+t,.2,.4)
add(whoosh(.8,300,2500,.5),w(9,'tombe')-.4,.2);add(thud(40),w(9,'tombe')+.3,.6);add(grunt(80),w(9,'cause')+.1,.2)
for i in range(4):add(bell(),w(10,'cloche')-.3+i*1.25,.085)
hit(10,'couvre',42,.35);cross(w(11,'surtout')-.2);hit(12,'brûle',42,.4);noise(B[12]+.5,w(12,'franchement'),700,4000,.02);cross(w(12,'peu')-.2);hit(12,'après',46,.35)
hit(13,'voilà',42,.4);noise(w(14,'laver')-.2,w(14,'médecins')-.4,1800,6000,.02);hit(16,'trois',56,.3)
noise(w(17,'tout')-.4,w(17,'évites')-.7,250,1100,.05,1,.8);hit(18,'terrible',40,.4)
noise(w(18,'mille')-.6,B[19]-.3,1500,8000,.045,1.2,.8);noise(w(18,'mille')-.6,B[19]-.3,200,900,.03,1.2,.8)
for t in(w(18,'pleut',2),w(18,'famine')):add(thud(30),t,.45);add(bp(rng.normal(size=int(2.5*sr)),50,260)*np.exp(-np.arange(int(2.5*sr))/sr*1.6),t,.35)
for i in range(3):add(bell(147,5),w(19,'mille')-.2+i*2.4,.08)
hit(19,'bactérie',46,.35);hit(19,'puces',46,.35)
for p in('bouillir','lave','abbaye','gentil','avant'):add(tick(),w(20,p)-.25,.1);add(thud(90)[:int(.2*sr)],w(20,p)-.25,.12)
add(grunt(100),w(20,'cochons'),.2,-.3);add(grunt(90),w(20,'cochons')+.35,.18,-.1);hit(21,'mieux',46,.35);hit(21,'jamais',44,.3)
add(thud(44),C_-4.7,.4)
for m,g in((50,.05),(57,.03),(66,.02)):add(pad(hz(m),3.4),C_-3.5,g)
sf.write('bed.wav',(M*.8).T,sr);sf.write('vox.wav',voice,sr)
env=np.sqrt(np.maximum(sosfilt(sos('lp',5,1),voice**2),0));out=M*(1-.45*np.clip(env/.05,0,1))*.8+voice;out[:,-int(.7*sr):]*=np.linspace(1,0,int(.7*sr))
sf.write('mix.wav',(out/max(1,abs(out).max()/.95)).T,sr);print('mix ok',abs(out).max())
'''
s=s.replace("st=w(2,'frein')+.1;ms=w(12,'regarde')\n",'')
exec(compile(s,'mix','exec'))
