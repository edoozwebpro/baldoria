import json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
gap=[.45,.4,.55,.45,.4,.45,.6,.4,.5,0];out=[];W=[];T=0
m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
for k in range(10):
    w,sr=sf.read(f'p{k}.wav');e=np.convolve(w**2,np.ones(480)/480,'same')**.5;i=np.where(e>.008)[0];w=w[max(0,i[0]-1200):i[-1]+2400]
    v=w[np.abs(w)>.01];w=w*(.11/np.sqrt((v**2).mean()));f=240;w[:f]*=np.linspace(0,1,f);w[-1200:]*=np.linspace(1,0,1200)
    s,_=m.transcribe(resample_poly(w,2,3).astype('float32'),language='fr',word_timestamps=True,initial_prompt='Herman Sörgel, Gibraltar')
    X=[(round(float(a.start)+T,2),round(float(a.end)+T,2),a.word.strip()) for q in s for a in q.words];W+=X
    print(k,round(T,2),round(len(w)/sr,1),' '.join(f'{c}@{a}' for a,b,c in X))
    out+=[w,np.zeros(int(gap[k]*sr))];T+=len(w)/sr+gap[k]
sf.write('V.wav',np.concatenate(out),sr);json.dump(W,open('V.json','w'));print('total',T)
