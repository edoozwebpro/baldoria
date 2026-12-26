import json,numpy as np,soundfile as sf,sys,re
from scipy.signal import resample_poly,butter,sosfilt
W=json.load(open('words.json'));B=W['blocks'];sr=48000
w=lambda b,p,n=0:[x[0] for x in W['words'] if x[3]==b and re.sub(r"^['’]",'',x[2].lower()).startswith(p)][n]
bed,_=sf.read('bed.wav');vox,_=sf.read('vox.wav')
fin,s0=sf.read(f'n/fin_{sys.argv[1]}.wav');e=np.convolve(fin**2,np.ones(480)/480,'same')**.5;i=np.where(e>.008)[0];fin=fin[max(0,i[0]-1200):i[-1]+2400];fin*=.11/np.sqrt((fin[abs(fin)>.01]**2).mean());fin=resample_poly(fin,sr,s0)
C=lambda p:next(x for x,y,t in W['caps'] if t.startswith(p) and x>B[7]-.2)
cut=[(0,w(0,'et',2)-.12),(B[7]-.12,C('En cinquante')-.1),(C('Au bout de dix')-.1,B[9]-.2)]  # film ranges
seg=[];T=0
for a,b in cut:seg.append([round(T,3),round(T+b-a,3),round(a,3),1.0]);T+=b-a
F0=T;L=len(fin)/sr+.9;end=w(9,'arrives')-.3  # keep climbing, stop before the exit
seg.append([round(T,3),round(T+L,3),round(B[9]-.2,3),round((end-B[9]+.2)/L,3)]);T+=L
N=int(T*sr);bo=np.zeros((N,2));vo=np.zeros(N);f=int(.12*sr)
for a,b,c,_ in seg:
    i=int(a*sr);n=min(int((b-a)*sr)+f,N-i);x=bed[int(c*sr):int(c*sr)+n].copy();x[:f]*=np.linspace(0,1,f)[:,None] if a else 1;x[-f:]*=np.linspace(1,0,f)[:,None];bo[i:i+len(x)]+=x
    if a<F0-.01:vo[i:i+n-f]+=vox[int(c*sr):int(c*sr)+n-f]
i=int((F0+.1)*sr);vo[i:i+len(fin)]+=fin[:N-i]
env=np.sqrt(np.maximum(sosfilt(butter(1,5,'lp',fs=sr,output='sos'),vo**2),0));o=bo*(1-.45*np.clip(env/.05,0,1))[:,None]+vo[:,None];sf.write('vmix.wav',o/max(1,abs(o).max()/.95),sr)
caps=[]
for a,b,c,_ in seg[:-1]:
    for x,y,t in W['caps']:
        if x>=c-.12 and x<c+b-a-.15:caps.append([round(x-c+a,2),round(min(y-c+a,b),2),t])
caps=[c for c in caps if c[0]>1.2 or c[2]!='Bon.'];caps=[c for c in caps if 'creusait' not in c[2]]
from faster_whisper import WhisperModel
s,_=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=1).transcribe(resample_poly(fin,1,3).astype('float32'),language='fr',word_timestamps=True)
X=[(float(z.start),z.word) for q in s for z in q.words];print(X)
g=lambda p:next(t for t,x in X if p in x.lower())+F0+.1
t1,t2,t3=F0+.1,g('là')-.05,next(t for t,x in X if 'suite' in x.lower())+F0-.1
caps+=[[round(t1,2),round(t2,2),'Sauf que si tu rates la sortie…'],[round(t2,2),round(t3,2),"là, t'as un vrai problème."],[round(t3,2),round(T,2),'La suite est dans la vidéo.']]
json.dump(dict(seg=seg,caps=caps,cta=round(t3,2)),open('short.json','w'),ensure_ascii=False);json.dump(dict(dur=round(T,2)),open('dur.json','w'));print(T,seg);[print(*c) for c in caps]
