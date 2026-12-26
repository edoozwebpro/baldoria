# mosaic terrarium z6 tiles, lon -12..38 lat 29..48
import numpy as np,io,math,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
z=6;n=2**z
fx=lambda lo:(lo+180)/360*n
fy=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
x0,x1,y0,y1=int(fx(-12)),int(fx(38)),int(fy(48)),int(fy(29))
def g(t):
    x,y=t
    b=urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",timeout=60).read()
    a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32)
    return x,y,a[...,0]*256+a[...,1]+a[...,2]/256-32768
H=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
with ThreadPoolExecutor(8) as ex:
    for x,y,a in ex.map(g,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]):
        H[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
np.save('dem.npy',H);print(H.shape,H.min(),H.max(),x0,x1,y0,y1)
def at(lo,la):return H[int((fy(la)-y0)*256),int((fx(lo)-x0)*256)]
print('abysse Marseille-Alger',at(5,40),'Cinto',at(8.945,42.38),'Calypso',at(21.1,36.57),'Gibraltar',at(-5.6,35.95))
v=np.clip((H+5000)/8000*255,0,255).astype(np.uint8);Image.fromarray(v).resize((H.shape[1]//2,H.shape[0]//2)).save('dem.png')
