# Oceans on a non-rotating rigid Earth: remove centrifugal potential, keep water volume. Ocean self-attraction factor 1.13.
import numpy as np,json
from PIL import Image,ImageDraw
from scipy.ndimage import label
im=np.asarray(Image.open('../trou/w.png').resize((4096,2048))).astype(float);H=(im[...,0]*256+im[...,1])/3-11000
la=np.radians(90-(np.arange(2048)+.5)/2048*180);W=np.cos(la)[:,None]*np.ones((1,4096))
w=7.2921e-5;R=6.371e6;g=9.81;A=.5*w*w*R*R/g
vol=lambda S:(np.maximum(S-H,0)*W).sum()
V0=vol(np.zeros_like(H)) # below-sea dry basins negligible
def solve(f,k=1.13):
    c2=(np.cos(la)**2)[:,None]*np.ones((1,4096))*A*k*f;lo,hi=-5000,15000
    for _ in range(45):
        m=(lo+hi)/2
        if vol(m-c2)<V0:lo=m
        else:hi=m
    return m
for k in(1,1.13):
    C=solve(1,k);print('A',A,'k',k,'C',C)
    S=C-A*k*np.cos(la)**2
    for n,l in(('Lille',50.6),('Paris',48.86),('Lyon',45.76),('Marseille',43.3),('Madrid',40.4),('NewYork',40.7),('Tokyo',35.7),('LosAngeles',34),('Alger',36.75),('Rome',41.9),('Londres',51.5),('Athenes',38),('Dakar',14.7),('Equateur',0)):print(n,round(C-A*k*np.cos(np.radians(l))**2),end=' | ')
    land=H>S[:,None];L,nn=label(land);sz=np.bincount(L.ravel(),W.ravel())/W.sum()*510;sz[0]=0;i=sz.argsort()[::-1][:4];print('\nlandmasses Mkm2',sz[i],'land',(land*W).sum()/W.sum()*510)
    top=L==i[0];wrap=(top[:,0]&top[:,-1]);print('main spans all longitudes:',top.any(0).all(), 'wraps',wrap.any())
    # equator belt continuity in depth
    x=np.arange(4096);print('zero-change latitude',np.degrees(np.arccos(np.sqrt(C/(A*k)))))
    if k==1.13:
        P=np.where(land[...,None],[190,170,110],[20,70,110]).astype(np.uint8);ed=np.abs(np.diff((H>0).astype(int),axis=1,prepend=0))>0;P[ed]=[0,0,0];Image.fromarray(P).resize((1600,800)).save('map.png')
json.dump([[i/40,solve(i/40)/1000] for i in range(41)],open('sea.json','w'));print(A*1.13)
# year energy
print(2.136e29/6.2e20/1e6,'M years')
