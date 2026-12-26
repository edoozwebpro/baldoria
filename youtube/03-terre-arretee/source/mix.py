import numpy as np,json,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
import re
sr=48000;C=json.load(open('words.json'));N=int(C['dur']*sr);rng=np.random.default_rng(3);B=C['blocks']+[C['dur']]
w=lambda b,p,n=0:[x[0] for x in C['words'] if x[3]==b and re.sub(r"^['’]",'',x[2].lower()).startswith(p)][n]
v,s0=sf.read('V.wav');v=resample_poly(v,sr,s0);voice=np.zeros(N);voice[:min(N,len(v))]=v[:N]
sos=lambda t,f,o=2:butter(o,f,t,fs=sr,output='sos')
voice=sosfilt(sos('hp',75),voice);bp=lambda x,a,b:sosfilt(sos('bp',[a,b]),x);M=np.zeros((2,N))
def add(x,at,g=1,pan=0):
    i=int(at*sr);x=x[:max(0,N-i)]
    if i>=0:M[0,i:i+len(x)]+=x*g*(1-pan)**.5;M[1,i:i+len(x)]+=x*g*(1+pan)**.5
C1={}
def pluck(f,d=1.6):
    if(f,d) not in C1:
        u=np.arange(int(d*sr))/sr;C1[f,d]=sum(np.sin(2*np.pi*f*k*u)*np.exp(-u*(3+2.2*k))/k**1.3 for k in range(1,7))*np.minimum(1,u*400)
    return C1[f,d]
def pad(f,d):
    u=np.arange(int(d*sr))/sr;return sum(np.sin(2*np.pi*f*z*u+k)/(k+1) for k,z in enumerate((1,1.004,2.003)))*np.minimum(1,u/1.2)*np.minimum(1,(d-u)/1.2)
hz=lambda m:440*2**((m-69)/12)
Am=[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]];Dm=[[38,53,57,62],[41,53,57,60],[36,52,55,60],[43,55,58,62]];Mj=[[48,55,60,64],[43,55,59,62],[45,57,60,64],[41,57,60,65]];Te=[[45,57,60,64],[44,56,59,64],[43,55,60,62],[41,57,60,65]]
st=w(2,'frein')+.1;ms=w(12,'regarde')
# (start,end,bpm,chords,gain)
SEC=[(0,st,104,Am,1),(w(2,'toi')-.2,B[5]-.6,128,Te,1.1),(B[5],B[6]-.3,84,Dm,.75),(B[6],B[7]-.5,100,Am,.9),(B[7],w(7,'eh')-.3,96,Mj,.9),(w(7,'bizarre')+.3,B[9],100,Am,.9),(B[9],B[10]-.4,88,Dm,.85),(B[10],B[11]-.4,92,Mj,.95),(B[11],ms-.6,104,Am,.9),(ms,B[14]-.4,116,Te,1),(B[14],B[16]-.4,104,Mj,1),(B[16],B[17]-.4,84,Dm,.75),(B[17],B[20]-.3,100,Am,.9),(B[20]+1.2,B[21]-.5,88,Dm,.8),(B[21],w(21,'relance')-.5,84,Am,.75),(w(21,'relance')-.2,C['dur']-3.2,112,Mj,1.05)]
pats=[[0,2,1,3,2,1,3,2],[0,1,2,3,1,2,3,1],[0,3,2,1,3,2,1,2],[0,2,3,2,1,2,3,1]]
for s_,(a,z,bpm,ch,g) in enumerate(SEC):
    b=60/bpm;T=a;k=0;pat=pats[s_%4]
    while T<z:
        c=ch[(k//8)%4];i=k%8;rep=(k//32)%2
        if not(rep and i in(1,5)):add(pluck(hz(c[pat[i]]+(12 if i in(3,6) else 0))),T,.05*g,.35*(-1)**k)
        if rep and i in(0,4):add(pluck(hz(c[3]+12),1.2),T+b/4,.025*g,-.3)
        if i in(0,3,6):add(pluck(hz(c[0]-12),1.2),T,.12*g)
        if i%2:u=np.arange(int(.05*sr))/sr;add(bp(rng.normal(size=len(u)),6000,12000)*np.exp(-u*90),T,.05*g,.2)
        if i==0:add(pad(hz(c[1]),b*4.3),T,.012)
        k+=1;T+=b/2
def whoosh(d,lo,hi,pk=.5):
    n=int(d*sr);u=np.linspace(0,1,n);return bp(rng.normal(size=n),lo,hi)*np.where(u<pk,(u/pk)**2,((1-u)/(1-pk))**1.5)
def thud(f=52):
    u=np.arange(int(1.1*sr))/sr;return np.sin(2*np.pi*(f*u+9*(1-np.exp(-u*22))/3))*np.exp(-u*5)+.25*bp(rng.normal(size=len(u)),80,700)*np.exp(-u*18)
def tick():u=np.arange(int(.04*sr))/sr;return np.sin(2*np.pi*1900*u)*np.exp(-u*130)
def noise(a,z,lo,hi,g,fi=.4,fo=.6):
    u=np.arange(int((z-a)*sr))/sr;add(bp(rng.normal(size=len(u)),lo,hi)*(.75+.25*np.sin(2*np.pi*.6*u))*np.minimum(1,u/fi)*np.minimum(1,(u[-1]-u)/fo),a,g)
for b in range(1,23):add(whoosh(1.2,250,1500,.55),B[b]-.65,.10)
u=np.arange(int(.9*sr))/sr;sq=np.sin(2*np.pi*(1500*u-520*u*u))*np.exp(-u*2.2)*np.minimum(1,u*60)*.6+bp(rng.normal(size=len(u)),900,3200)*np.exp(-u*3)*.5;add(sq,st-.05,.13);add(thud(38),st+.05,.6)
add(whoosh(1.1,400,4000,.3),w(2,'toi')-.35,.22);noise(w(2,'toi')-.2,B[3]-.1,300,1800,.045)
for p in('voitures','vaches','maisons'):add(whoosh(.9,300,2600,.35),w(3,p)-.2,.16);add(thud(64),w(3,p)-.1,.2)
noise(w(3,'air')-.2,B[4]-.2,250,2200,.075);noise(w(3,'ponceuse')-.3,B[4]-.2,1800,6500,.05)
noise(w(4,'atlantique')-.6,B[5]-.1,70,600,.13,3,.4);add(thud(34),w(4,'désolé')-.1,.5)
u=np.arange(int((w(6,'millions')-w(6,'tout'))*9));
for i in u:add(thud(90+i%5*8)[:int(.18*sr)],w(6,'tout')+i/9,.045,(i%3-1)*.4)
add(thud(44),w(7,'eh')-.05,.4);add(whoosh(1.4,200,1400),w(9,'côté')-.6,.14);noise(w(9,'nuit')-.2,w(9,'potager')-.5,350,1300,.03)
T=w(10,'marches')-.3
while T<B[11]-.6:add(thud(120)[:int(.09*sr)],T,.05);T+=np.pi/5.4 if T<w(10,'épuisant') else np.pi/3
add(whoosh(2.6,150,900,.5),w(12,'écroule')-.5,.2);noise(w(13,'londres')-.5,w(13,'reste'),80,700,.07,1.5,2)
for p in('londres','paris','marseille'):add(thud(46),w(13,p)-.1,.28)
add(thud(48),w(14,'collé')-.1,.3);noise(B[15],B[16]-.3,300,1100,.022)
for i in range(60):
    q=w(18,'fabriquaient')+i*(w(18,'résultat')-w(18,'fabriquaient')+1)/60;add(tick(),q,.05)
noise(B[19],w(19,'voilà')-.4,200,1600,.028);add(thud(50),w(20,'non')-.05,.45);noise(w(20,'milliards')-.2,B[21]-.2,50,300,.10,2.5,.6);add(thud(34),w(20,'grillé')-.05,.5)
add(whoosh(2.8,200,2400,.8),w(21,'relance')-1.6,.18)
T=B[22]
while T<C['dur']-.8:add(thud(120)[:int(.09*sr)],T,.035);T+=np.pi/5.2
add(thud(44),C['dur']-4.5,.4);add(pad(hz(48),3.2),C['dur']-3.3,.05);add(pad(hz(55),3.2),C['dur']-3.3,.03);add(pad(hz(64),3.2),C['dur']-3.3,.02)
env=np.sqrt(np.maximum(sosfilt(sos('lp',5,1),voice**2),0));out=M*(1-.45*np.clip(env/.05,0,1))*.8+voice;out[:,-int(.7*sr):]*=np.linspace(1,0,int(.7*sr))
sf.write('mix.wav',(out/max(1,abs(out).max()/.95)).T,sr)
