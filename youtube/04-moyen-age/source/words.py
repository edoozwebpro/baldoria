import json,re,sys,difflib,unicodedata,numpy as np,soundfile as sf,glob
from scipy.signal import resample_poly
src=open('../tts/moyen.py').read();i=src.index('\nP=[')+1;P=eval(src[i+2:src.index('\nif __name__')])
n=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
tok=lambda s:[t for t in re.findall(r"[^\s'’-]+['’-]?|\S",s)]
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
NUM=[('en mille cent trente et un','en 1131'),('mille deux cent quatre-vingt-douze','1292'),('mille trois cent quarante-huit','1348'),('mille trois cent quinze','1315'),('mille trois cents','1300'),('mille six cents','1600'),('deux cent mille','200 000'),('vingt-six','26'),('dix-neuvième','19e')]
T=.3;W=[];B=[];C=[];out=[np.zeros(int(.3*24000))];keep={}
for k,p in enumerate(P):
    f=f'n/{k:02d}_{json.load(open("pick.json")).get(str(k),2)}.wav';w,sr=sf.read(f)
    e=np.convolve(w**2,np.ones(480)/480,'same')**.5;i=np.where(e>.008)[0];w=w[max(0,i[0]-1200):i[-1]+2400]
    v=w[np.abs(w)>.01];w=w*(.11/np.sqrt((v**2).mean()));w[:240]*=np.linspace(0,1,240);w[-1200:]*=np.linspace(1,0,1200)
    s,_=m.transcribe(resample_poly(w,2,3).astype('float32'),language='fr',word_timestamps=True);H=[(x.start,x.end,x.word) for q in s for x in q.words]
    ha=[];ht=[]
    for a,b,x in H:
        c=n(x)
        for j,ch in enumerate(c):ha.append(ch);ht.append(a+(b-a)*j/len(c))
    tk=tok(p);sa=[];si=[]
    for j,x in enumerate(tk):
        for ch in n(x):sa.append(ch);si.append(j)
    S=difflib.SequenceMatcher(None,sa,ha,autojunk=False);mt={}
    for a,b,l in S.get_matching_blocks():
        for q in range(l):mt[a+q]=ht[b+q]
    first={}
    for q,j in enumerate(si):first.setdefault(j,q)
    xs=sorted(mt);L=len(w)/sr;tm=[]
    for j in range(len(tk)):tm.append(float(np.interp(first[j],xs,[mt[x] for x in xs])) if j in first else None)
    B.append(round(T,3));r=S.ratio();print(k,f,round(L,1),'match',round(r,3),'' if r>.93 else ' '.join(x[2] for x in H),flush=True)
    for j,x in enumerate(tk):
        if tm[j] is None:tm[j]=tm[j-1] if j else 0
        W.append([round(T+tm[j],2),0,x,k])
    # captions, from the script itself
    cur='';st=None;tx=p
    parts=re.findall(r'[^.!?…:,]+(?:\.\.\.|[.!?…:,]+)?(?:\s[!?:])?',p);pos=0;j=0;seg=[]
    for q in parts:
        c=len(tok(q));seg.append((tm[min(j,len(tm)-1)],q.strip()));j+=c
    caps=[]
    for a,q in seg:
        if caps and len(caps[-1][1])+len(q)<42 and not re.search(r'[.!?…]$',caps[-1][1]):caps[-1][1]+=' '+q
        else:caps.append([a,q])
    fin=[]
    for z,(a,q) in enumerate(caps):
        e=caps[z+1][0] if z+1<len(caps) else L
        for o,d in NUM:q=re.sub(o,d,q,flags=re.I)
        ws=q.split(' ');nn=max(1,-(-len(q)//52));G=[[]]
        for x in ws:
            if len(' '.join(G[-1]+[x]))>len(q)/nn+5 and len(G)<nn:G.append([])
            G[-1].append(x)
        tot=len(q);d=0
        for g in G:
            t=' '.join(g);fin.append([round(T+a+(e-a)*d/tot,2),round(T+a+(e-a)*min(1,(d+len(t)+1)/tot),2),t[0].upper()+t[1:] if d==0 and (z==0 or re.search(r'[.!?…]$',caps[z-1][1])) else t]);d+=len(t)+1
    C+=fin;out+=[w,np.zeros(int((.55 if k<21 else 5)*sr))];T+=L+(.55 if k<21 else 5)
V=np.concatenate(out);sf.write('V.wav',V,sr);json.dump(dict(dur=round(len(V)/sr,2),words=W,blocks=B,caps=[[a,b,t.replace(' ?','\u00a0?').replace(' !','\u00a0!').replace(' :','\u00a0:').replace('200 000','200\u00a0000')] for a,b,t in C]),open('words.json','w'),ensure_ascii=False);print('total',len(V)/sr)
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
open('st.srt','w').write('\n'.join(f'{i+1}\n{f(a)} --> {f(b)}\n{t}\n' for i,(a,b,t) in enumerate(C)))
