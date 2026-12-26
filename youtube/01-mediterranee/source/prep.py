import numpy as np,math
from PIL import Image
H=np.load('dem.npy');n=64;y0=22;x0=29
fx=lambda lo:(lo+180)/360*n; fy=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
# crop lon -11..37.5 lat 29.8..47
a,b,c,d=[int(v) for v in((fx(-11)-x0)*256,(fx(37.5)-x0)*256,(fy(47)-y0)*256,(fy(29.8)-y0)*256)]
C=H[c:d,a:b];print(C.shape)
C=np.asarray(Image.fromarray(C).resize((2048,int(2048*C.shape[0]/C.shape[1])),Image.BICUBIC))
h,w=C.shape;print(w,h)
# connected Mediterranean basin (so Atlantic / inland depressions stay put)
import collections
mask=np.zeros((h,w),bool)
lon=np.linspace(-11,37.5,w)
my=lambda la:math.asinh(math.tan(math.radians(la)))
Y=np.linspace(my(47),my(29.8),h);lat=np.degrees(np.arctan(np.sinh(Y)))
sea=(C<0)&(lon[None,:]>-5.6)
sea&=~((lat[:,None]>43.6)&(lon[None,:]<3)&(lon[None,:]<0)) # Biscay
sea&=~((lat[:,None]>40.0)&(lon[None,:]>26.3)) # Marmara/Black Sea
sea&=~((lat[:,None]<30.9)&(lon[None,:]>32.1)) # Red Sea
i=int(np.argmin(abs(lat-40)));j=int(np.argmin(abs(lon-5)))
q=collections.deque([(i,j)]);mask[i,j]=1
while q:
    r,s=q.popleft()
    for u,v in((r+1,s),(r-1,s),(r,s+1),(r,s-1)):
        if 0<=u<h and 0<=v<w and sea[u,v] and not mask[u,v]:mask[u,v]=1;q.append((u,v))
print('mask',mask.mean())
A=(1-np.outer(lat>43.0,lon<0)) 
e=np.clip(C+6000,0,65535*.2)/.2
e=e.astype(np.uint16)
out=np.dstack([e>>8,e&255,mask*255]).astype(np.uint8)
Image.fromarray(out).save('h.png')
# area/volume check
R=6371;dl=math.radians(48.5/w);dA=(R*np.cos(np.radians(lat))*dl)**2
vol=(np.where(mask,-C,0)/1000*dA[:,None]).sum();ar=(mask*dA[:,None]).sum()
print('area',ar,'vol km3',vol,'rise m',vol/361e6*1000)
def ll(lo,la):return (lo+11)/48.5,(my(47)-my(la))/(my(47)-my(29.8))
for k,p in dict(Marseille=(5.37,43.3),Alger=(3.06,36.77),Corse=(9.0,42.2),Gibraltar=(-5.6,35.95),Bordeaux=(-.58,44.84),Calypso=(21.1,36.57)).items():print(k,ll(*p))
for lev in(-200,-1500,-2500,-3000):print(lev,((C<lev)&mask).sum()/mask.sum())
