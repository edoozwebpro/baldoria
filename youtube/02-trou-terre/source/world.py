import numpy as np,io,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def g(t):
    x,y=t;a=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/4/{x}/{y}.png",timeout=60).read())).convert('RGB')).astype(np.float32);return x,y,a[...,0]*256+a[...,1]+a[...,2]/256-32768
H=np.zeros((4096,4096),np.float32)
with ThreadPoolExecutor(12) as ex:
    for x,y,a in ex.map(g,[(x,y) for x in range(16) for y in range(16)]):H[y*256:y*256+256,x*256:x*256+256]=a
# mercator -> equirect 4096x2048
la=np.radians(90-(np.arange(2048)+.5)/2048*180);la=np.clip(la,-1.484,1.484)
Y=np.clip(((1-np.arcsinh(np.tan(la))/np.pi)/2*4096),0,4095).astype(int)
E=H[Y];print(E.shape,E.min(),E.max());e=(np.clip(E+11000,0,20000)*3).astype(np.uint16)
Image.fromarray(np.dstack([e>>8,e&255,e*0]).astype(np.uint8)).save('w.png')
