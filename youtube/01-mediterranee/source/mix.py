import numpy as np,json,soundfile as sf,sys
from scipy.signal import butter,sosfilt,resample_poly
sr=48000;C=json.load(open('cues.json'));q=C['cue'];N=int(C['dur']*sr);t=np.arange(N)/sr;rng=np.random.default_rng(3)
v,s0=sf.read(sys.argv[1]);v=resample_poly(v,sr,s0);voice=np.zeros(N);o=int(C['off']*sr);voice[o:o+len(v)]=v[:N-o]
voice=sosfilt(butter(2,75,'hp',fs=sr,output='sos'),voice)
def bp(x,a,b):return sosfilt(butter(2,[a,b],'bp',fs=sr,output='sos'),x)
M=np.zeros((2,N))
def add(x,at,g=1,pan=0):
    i=int(at*sr);x=x[:max(0,N-i)];
    if i>=0:M[0,i:i+len(x)]+=x*g*(1-pan)**.5;M[1,i:i+len(x)]+=x*g*(1+pan)**.5
def pluck(f,d=1.6):
    u=np.arange(int(d*sr))/sr;return sum(np.sin(2*np.pi*f*k*u)*np.exp(-u*(3+2.2*k))/k**1.3 for k in range(1,7))*np.minimum(1,u*400)
bpm=104;b=60/bpm;ch=[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]];hz=lambda m:440*2**((m-69)/12)
pat=[0,2,1,3,2,1,3,2];k=0;T=.0
stop=[(q['attend']-.1,q['sans']-.1),(q['fou']-.3,q['fou']+1.2)] # breaths
while T<C['dur']-2.2:
    c=ch[int(T/(b*4))%4];i=k%8
    if not any(a<T<z for a,z in stop):
        add(pluck(hz(c[pat[i]]+(12 if i in(3,6) else 0))),T,.05,.35*(-1)**k)
        if i in(0,3,6):add(pluck(hz(c[0]-12),1.2),T,.12)
        if i%2:
            u=np.arange(int(.05*sr))/sr;add(bp(rng.normal(size=len(u)),6000,12000)*np.exp(-u*90),T,.05,.2)
    k+=1;T+=b/2
def whoosh(d,lo,hi,pk=.5):
    n=int(d*sr);u=np.linspace(0,1,n);e=np.where(u<pk,(u/pk)**2,((1-u)/(1-pk))**1.5);return bp(rng.normal(size=n),lo,hi)*e
def thud(f=52):
    u=np.arange(int(1.1*sr))/sr;return np.sin(2*np.pi*(f*u+9*(1-np.exp(-u*22))/3))*np.exp(-u*5)+.25*bp(rng.normal(size=len(u)),80,700)*np.exp(-u*18)
add(whoosh(q['idiot']-.3,250,1400,.6),.3,.16);add(whoosh(1.5,300,2200,.7),q['idiot']-.5,.16)
add(thud(),q['barrer']+.3,.3);add(whoosh(1.9,200,900),q['deux'],.14);add(thud(44),q['ferme']+.4,.45)
wind=bp(rng.normal(size=int((q['ah']-q['sans'])*sr)),220,700);uu=np.arange(len(wind))/sr;add(wind*(.6+.4*np.sin(uu*.9))*np.minimum(1,uu/3)*np.minimum(1,(uu[-1]-uu)/1.5),q['sans'],.05)
add(whoosh(1.6,200,1000),q['ah']+1.2,.13);add(thud(40),q['perce']+.1,.5);add(whoosh(5,120,1500,.45),q['perce']+.05,.33)
add(thud(48),C['dur']-2.3,.3)
env=np.sqrt(np.maximum(sosfilt(butter(1,5,'lp',fs=sr,output='sos'),voice**2),0));duck=1-.45*np.clip(env/.05,0,1)
out=M*duck*.8+voice*C.get('vg',1)
out[:,-int(.6*sr):]*=np.linspace(1,0,int(.6*sr));sf.write('mix.wav',(out/max(1,abs(out).max()/.95)).T,sr)
