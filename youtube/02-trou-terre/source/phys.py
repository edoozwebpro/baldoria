import math,json
R=6371e3;G=6.674e-11
def rho(r):
    x=r/R;k=r/1e3
    if k<1221.5:return 13088.5-8838.1*x*x
    if k<3480:return 12581.5-1263.8*x-3642.6*x*x-5528.1*x**3
    if k<5701:return 7956.5-6476.1*x+5528.3*x*x-3080.7*x**3
    if k<5971:return 11249.4-8029.8*x
    if k<6151:return 7108.9-3804.5*x
    if k<6346.6:return 2691+692.4*x
    return 2700
M=[0]
for i in range(6371):M.append(M[-1]+4*math.pi*((i+.5)*1e3)**2*rho((i+.5)*1e3)*1e3)
def g(r):
    i=min(6370,int(r/1e3));m=M[i]+(M[i+1]-M[i])*(r/1e3-i);return G*m/max(r,1)**2
y=R;v=0;t=0;d=.05;T=[];hit={}
while t<76.5*60:
    if int(t/d+.5)%100==0:T.append([round(y/1e3,1),round(abs(v)*3.6)])
    v-=math.copysign(g(abs(y)),y)*d;y+=v*d;t+=d
    for k in(12.262,35,2891,5150,6371):
        if k not in hit and R-y>=k*1e3:hit[k]=(round(t,1),round(-v*3.6))
json.dump(T,open('fall.json','w'));print('passages (s, km/h)',hit,'n',len(T),'max',max(x[1] for x in T))
# straight chords: time for various city pairs
def chord(km):
    h=math.sqrt(R*R-(km*500)**2);s=km*500;v=0;t=0
    while s>0:
        r=math.hypot(h,s);v+=g(r)*s/r*.1;s-=v*.1;t+=.1
    return 2*t/60
def dist(a,b,c,d):
    a,b,c,d=map(math.radians,(a,b,c,d));z=math.acos(math.sin(a)*math.sin(c)+math.cos(a)*math.cos(c)*math.cos(b-d));return 2*6371*math.sin(z/2)
for n,p in dict(Marseille=(43.3,5.37),NewYork=(40.7,-74),Tokyo=(35.7,139.7)).items():print(n,round(dist(48.86,2.35,*p)),'km corde',round(chord(dist(48.86,2.35,*p)),1),'min')
print('rot Paris km/h',2*math.pi*6378*math.cos(math.radians(48.86))/23.934,'a/r par jour',1440/(2*38.2))
