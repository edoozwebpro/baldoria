import sys,json,re,os,difflib,numpy as np,soundfile as sf,unicodedata
sys.path.insert(0,'../tts');from stop import P
from scipy.signal import resample_poly
real='real' in sys.argv;O=.3;GAP=[.55,.5,.4,.45,.5,.55,.75,.5,.4,.5,.65,.35,.35,.5,.45,.5,.7,.45,.45,.55,.5,.55,0]
pick=json.load(open('pick.json')) if os.path.exists('pick.json') else {}
nz=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
if real:
    from faster_whisper import WhisperModel
    m=WhisperModel(os.environ.get('M','small'),device='cpu',compute_type='int8',cpu_threads=4)
T=O;out=[np.zeros(int(O*24000))];W=[];B=[];caps=[]
SUB=[("mille sept cents","1 700"),("onze cents","1 100"),("Onze cents","1 100"),("quatre cent huit","408"),("trois cent cinquante","350"),("trois kilomètres heure","3 kilomètres heure"),("quarante-trois","43"),("deux kilomètres","2 kilomètres"),("quatre mille huit cents","4 800"),("quatre cents millions","400 millions"),("quatre cents jours","400 jours"),("vingt-deux heures","22 heures"),("soixante milliardièmes","60 milliardièmes"),("quatre kilomètres","4 kilomètres")]
for b,txt in enumerate(P):
    toks=[x for x in re.findall(r"[^\s]+",txt)];toks=[y for x in toks for y in re.split(r"(?<=['’])(?=\w)|(?<=\w)-(?=\w)",x) if re.search(r'\w',y)]
    B.append(round(T,2))
    if real:
        w,sr=sf.read(f'n/{b:02d}_{pick.get(str(b),2)}.wav');e=np.convolve(w**2,np.ones(480)/480,'same')**.5;i=np.where(e>.008)[0];w=w[max(0,i[0]-1500):i[-1]+3000].copy()
        w*=.11/np.sqrt((w[abs(w)>.01]**2).mean());w[:240]*=np.linspace(0,1,240);w[-1500:]*=np.linspace(1,0,1500);L=len(w)/sr
        s,_=m.transcribe(resample_poly(w,2,3).astype('float32'),language='fr',word_timestamps=True);X=[(float(a.start),float(a.end),y) for q in s for a in q.words for y in re.split(r"(?<=['’])(?=\w)|(?<=\w)-(?=\w)",a.word.strip()) if nz(y)]
        print(b,round(L,1),' '.join(x[2] for x in X))
        st=[None]*len(toks)
        for a,c,n in difflib.SequenceMatcher(None,[nz(x) for x in toks],[nz(x[2]) for x in X],False).get_matching_blocks():
            for k in range(n):st[a+k]=X[c+k][0]
        ix=[-1]+[i for i,x in enumerate(st) if x is not None]+[len(toks)];tv=[0]+[x for x in st if x is not None]+[L];st=list(np.interp(range(len(toks)),ix,tv))
        out+=[w,np.zeros(int(GAP[b]*sr))];miss=[toks[i] for i in range(len(toks)) if i not in ix]
        if miss:print('   non alignés:',miss)
    else:L=len(txt)/18.5;st=[i/len(toks)*L for i in range(len(toks))]
    W+=[(round(float(x)+T,2),0,y,b) for x,y in zip(st,toks)]
    # captions
    parts=[]
    for ph in re.split(r'(?<=[.?!])\s+(?!elle)|(?<=[,:])\s+',txt):
        if parts and len(parts[-1])+len(ph)<34 and not re.search(r'[.?!]$',parts[-1]):parts[-1]+=' '+ph
        else:parts.append(ph)
    q=[]
    for ph in parts:
        while len(ph)>50:
            c=ph.rfind(' ',0,len(ph)//2+6);c=ph.index(' à quatre mille huit') if ' à quatre mille huit' in ph else c;q.append(ph[:c]);ph=ph[c+1:]
        q.append(ph)
    n=0;s0=[]
    for ph in q:
        k=len([y for x in re.findall(r"[^\s]+",ph) for y in re.split(r"(?<=['’])(?=\w)|(?<=\w)-(?=\w)",x) if re.search(r'\w',y)]);s0.append(st[min(n,len(st)-1)]);n+=k
    assert n==len(toks),(n,len(toks))
    for i,ph in enumerate(q):
        for a,c in SUB:ph=ph.replace(a,c)
        caps.append([round(float(s0[i])+T-.05,2),round((float(s0[i+1]) if i+1<len(q) else L+.15)+T-.05,2),ph])
    T+=L+GAP[b]
D=round(T+5.5,1);json.dump(dict(dur=D,words=W,blocks=B,caps=caps),open('words.json','w'),ensure_ascii=False)
if real:sf.write('V.wav',np.concatenate(out),24000)
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
open('st.srt','w').write('\n'.join(f"{i+1}\n{f(a)} --> {f(b)}\n{x}\n" for i,(a,b,x) in enumerate(caps)))
print('dur',D,B)
