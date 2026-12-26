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
hz=lambda m:440*2**((m-69)/12);j=w(7,'sautes')+.35;ce=w(8,'centre');re_=w(9,'retombes')
SEC=[(0,B[2],104,[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]],1),(B[2],B[5],92,[[38,53,57,62],[41,53,57,60],[36,52,55,60],[43,55,58,62]],.85),(B[5],j-1.2,104,[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]],1),(j,ce-.2,132,[[45,57,60,64],[44,56,59,64],[43,55,60,62],[41,57,60,65]],1.15),(ce+6,B[9],96,[[41,57,60,65],[43,55,59,62]],.7),(B[9],w(9,'bord')-.1,92,[[45,57,60,64],[43,55,59,62]],.7),(re_,C['dur']-3.4,108,[[48,55,60,64],[43,55,59,62],[45,57,60,64],[41,57,60,65]],1)]
pat=[0,2,1,3,2,1,3,2]
for a,z,bpm,ch,g in SEC:
    b=60/bpm;T=a;k=0
    while T<z:
        c=ch[(k//8)%4%len(ch)];i=k%8;add(pluck(hz(c[pat[i]]+(12 if i in(3,6) else 0))),T,.05*g,.35*(-1)**k)
        if i in(0,3,6):add(pluck(hz(c[0]-12),1.2),T,.12*g)
        if i%2:u=np.arange(int(.05*sr))/sr;add(bp(rng.normal(size=len(u)),6000,12000)*np.exp(-u*90),T,.05*g,.2)
        if i==0:add(pad(hz(c[1]),b*4.3),T,.012)
        k+=1;T+=b/2
def whoosh(d,lo,hi,pk=.5):
    n=int(d*sr);u=np.linspace(0,1,n);return bp(rng.normal(size=n),lo,hi)*np.where(u<pk,(u/pk)**2,((1-u)/(1-pk))**1.5)
def thud(f=52):
    u=np.arange(int(1.1*sr))/sr;return np.sin(2*np.pi*(f*u+9*(1-np.exp(-u*22))/3))*np.exp(-u*5)+.25*bp(rng.normal(size=len(u)),80,700)*np.exp(-u*18)
def tick():u=np.arange(int(.04*sr))/sr;return np.sin(2*np.pi*1900*u)*np.exp(-u*130)
for b in range(1,12):add(whoosh(1.2,250,1500,.55),B[b]-.6,.10)
add(whoosh(1.8,200,1200),w(0,'part')-.3,.15);add(thud(),w(1,'non')-.1,.3);add(whoosh(1.4,300,2000),w(1,'exact')-.6,.11)
a=w(2,'soviétiques')-.2;z=max(a+2,w(2,'douze'));u=np.arange(int((z-a)*sr))/sr;add(bp(rng.normal(size=len(u)),150,900)*(.6+.4*np.sign(np.sin(2*np.pi*13*u)))*np.minimum(1,u*3)*np.minimum(1,(z-a-u)*4),a,.045);add(thud(46),z,.35)
for p in('croûte','manteau','liquide','centre'):add(thud(60),w(4,p)-.1,.16)
add(whoosh(1.5,500,5000,.75),w(5,'enlève')-.3,.2);add(thud(70),w(6,'écrases')+.05,.45)
u=np.arange(int((B[9]-j)*sr))/sr;f=np.interp(u,[0,ce-j,B[9]-j],[.15,1,.55]);n=rng.normal(size=len(u));wind=bp(n,140,500)*(1-f*.4)+bp(n,500,2200)*f
q=np.interp(u+j,[ce-.3,ce+.1,ce+6,ce+7],[1,.28,.28,.8]);add(wind*f*q*np.minimum(1,u*2)*np.minimum(1,(u[-1]-u)/1.),j,.085);add(thud(38),j,.35);add(thud(36),ce,.55)
add(thud(50),w(9,'bord')+.1,.3);add(whoosh(2.4,200,1100,.4),re_-.1,.2)
for p,n_ in(('new',0),('tokyo',0),('quarantaine',0)):add(tick(),w(10,p,n_)-.15,.2);add(thud(66),w(10,p,n_)-.15,.12)
add(thud(44),w(11,'trou')-.1,.45);add(pad(hz(45),3.2),C['dur']-3.4,.05);add(pad(hz(52),3.2),C['dur']-3.4,.03)
env=np.sqrt(np.maximum(sosfilt(sos('lp',5,1),voice**2),0));out=M*(1-.45*np.clip(env/.05,0,1))*.8+voice;out[:,-int(.7*sr):]*=np.linspace(1,0,int(.7*sr))
sf.write('mix.wav',(out/max(1,abs(out).max()/.95)).T,sr)
