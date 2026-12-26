import * as T from 'three';import art,{cl,ea,eo,mix,R1,K as KK,CR,O,AM,TE} from './art2d.js';
const r=new T.WebGLRenderer({canvas:c,preserveDrawingBuffer:true});r.setSize(1080,1920,false);
const img=await new Promise(k=>{const i=new Image;i.onload=()=>k(i);i.src='w.png'});
const cv=document.createElement('canvas');cv.width=4096;cv.height=2048;const g2=cv.getContext('2d',{willReadFrequently:true});g2.drawImage(img,0,0);
const px=g2.getImageData(0,0,4096,2048).data,F=new Float32Array(4096*2048);for(let i=0;i<F.length;i++)F[i]=((px[i*4]*256+px[i*4+1])/3-11000)/1000;
const tex=new T.DataTexture(F,4096,2048,T.RedFormat,T.FloatType);tex.wrapS=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
const v3=()=>new T.Vector3;
const U={h:{value:tex},t:{value:0},mode:{value:0},hd:{value:v3()},ro:{value:v3()},rx:{value:v3()},ry:{value:v3()},rz:{value:v3()},Q:{value:new T.Matrix3},cut:{value:2},tw:{value:0},tb:{value:1},apple:{value:0},
 dep:{value:0},span:{value:1},hole:{value:0},hw:{value:.02},rad:{value:1},trav:{value:0},sp:{value:0},exitR:{value:0},fade:{value:1},sx:{value:0},sC:{value:0},sA:{value:0},nt:{value:0},sd:{value:v3()}};
const FS=`precision highp float;uniform sampler2D h;uniform float t,cut,tw,tb,apple,dep,span,hole,hw,rad,trav,sp,exitR,fade,sx;uniform int mode;uniform float sC,sA,nt;uniform vec3 sd;uniform vec3 ro,rx,ry,rz,hd;uniform mat3 Q;
const float PI=3.14159265;
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}
vec3 layer(float R,vec2 p){ // colour of the inside of the Earth at radius R
 float n=fb(p*7.+vec2(t*.03,-t*.02)),f=fb(p*13.+n*3.+t*.08);
 vec3 m=mix(vec3(.93,.38,.14),vec3(.44,.13,.09),smoothstep(.55,.98,R));m*=.80+.42*n;
 vec3 oc=mix(vec3(1.,.77,.27),vec3(.98,.53,.13),smoothstep(.2,.55,R))*(.84+.32*f);
 vec3 ic=mix(vec3(1.,.98,.88),vec3(1.,.90,.62),smoothstep(0.,.19,R))*(.96+.07*f);
 vec3 c=mix(oc,m,smoothstep(.543,.549,R));c=mix(ic,c,smoothstep(.189,.195,R));
 return mix(c,vec3(.55,.42,.30)*(.8+.4*ns(p*90.)),smoothstep(.985,.988,R));}
vec3 stars(vec2 u){vec2 g=u*46.;vec2 i=floor(g);float s=hs(i+3.);vec2 o=vec2(hs(i+9.),hs(i+17.))*.7+.15;return vec3(.043,.075,.082)+vec3(.75,.8,.75)*step(.93,s)*smoothstep(.06,.0,length(fract(g)-o))*(s-.92)*9.;}
vec4 globe(vec2 u){vec3 rd=normalize(rx*u.x+ry*u.y+rz*2.6);float b=dot(ro,rd),q=dot(ro,ro)-1.,D=b*b-q;vec3 bg=stars(u);
 float im=sqrt(max(dot(ro,ro)-b*b,0.));vec3 atm=mix(vec3(.25,.55,.60),vec3(.5,.1,.05),apple)*exp(-max(im-1.,0.)*26.)*.55*step(cut,.0+3.)*(1.-.0);
 if(D<0.)return vec4(bg+atm*smoothstep(-.2,.6,cut),1.);
 vec3 p=ro+rd*(-b-sqrt(D));vec3 L=normalize(vec3(-.55,.62,.62));
 if(p.z>cut){float tt=(cut-ro.z)/rd.z;vec3 c=ro+rd*tt;float R=length(c);
  if(rd.z<0.&&R<1.){vec3 col=layer(R,c.xy);
   if(apple>0.){vec3 a=mix(vec3(.97,.91,.72),vec3(.93,.86,.60),smoothstep(.2,.95,R))*(.95+.08*ns(c.xy*40.));vec2 s=vec2(abs(c.x)-.09,c.y);a=mix(vec3(.30,.16,.09),a,smoothstep(.0,.015,length(s*vec2(1.5,.75))-.055));a=mix(a,vec3(.72,.10,.09),smoothstep(.986,.989,R));col=mix(col,a,apple);}
   if(tw>0.){float e=abs(c.x);if(c.y>tb){float w=smoothstep(tw+.002,tw,e);col=mix(col,mix(vec3(.05,.07,.075),vec3(.11,.13,.13),e/tw),w);col=mix(col,vec3(1.,.95,.84),smoothstep(tw+.005,tw+.003,e)*smoothstep(tw-.001,tw+.001,e)*.75);}}
   col*=.93+.10*smoothstep(0.,1.,c.y*.5+.5);return vec4(col,1.);}
  float q2=dot(c,c);return vec4(bg,1.);}
 vec3 d=Q*p;vec2 uv=vec2(atan(d.x,d.z)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI);float H0=texture2D(h,uv).r,H=H0-(sC-sA*(1.-d.y*d.y));vec2 e=vec2(1./4096.,1./2048.)*1.3;
 float cl=max(sin(uv.y*PI),.08);float hx=(texture2D(h,uv+vec2(e.x,0.)).r-texture2D(h,uv-vec2(e.x,0.)).r)/cl,hy=texture2D(h,uv+vec2(0.,e.y)).r-texture2D(h,uv-vec2(0.,e.y)).r;
 vec3 E=normalize(vec3(d.z,0.,-d.x)+1e-5),S=normalize(cross(E,d));float land=smoothstep(-.02,.02,H);
 float k=mix(.10,.42,land);vec3 nd=normalize(d-E*hx*k+S*hy*k);vec3 n=nd*Q;
 float la=abs(uv.y-.5)*2.;
 vec3 lc=mix(vec3(.38,.50,.27),vec3(.84,.72,.47),smoothstep(.12,.2,la)*smoothstep(.42,.30,la)*.9);lc=mix(lc,vec3(.52,.58,.38),smoothstep(.45,.62,la));lc=mix(lc,vec3(.62,.47,.33),smoothstep(1.,3.2,H0));lc=mix(lc,vec3(.95,.95,.92),max(smoothstep(4.2,5.6,H0),smoothstep(.76,.80,la+.03*ns(uv*60.))));lc=mix(lc,mix(vec3(.86,.72,.50),vec3(.60,.42,.33),smoothstep(0.,-5.,H0))*(.9+.2*ns(uv*vec2(500.,250.))),smoothstep(.0,-.12,H0)*(1.-smoothstep(.70,.78,la)));
 vec3 oc=mix(vec3(.20,.56,.58),vec3(.035,.19,.29),smoothstep(0.,-3.8,H));
 float gl=pow(max(dot(reflect(-L,normalize(mix(p,n,.4))),-rd),0.),26.)*(1.-land)*.28;
 vec3 col=mix(oc,lc,land);col=mix(col,vec3(.74,.10,.09)*(.85+.3*ns(vec2(uv.x*60.,uv.y*8.))),apple);if(apple>.5){n=p;gl=pow(max(dot(reflect(-L,p),-rd),0.),22.)*.6;}
 float dl=max(dot(n,L),0.);vec3 lit=col*(.26+1.05*dl)+gl;float sn=dot(p,sd),day=smoothstep(-.10,.16,sn);vec3 nn=col*(.10+1.15*max(dot(n,sd),0.)*day+.25*day)+vec3(1.,.42,.12)*exp(-pow(sn/.085,2.))*.38*(.4+.6*length(col));nn+=vec3(1.,.72,.36)*land*step(.0,H0)*(1.-day)*step(.80,ns(uv*vec2(900.,450.)))*step(.45,ns(uv*vec2(60.,34.)))*.5*(1.-smoothstep(.62,.7,la));col=mix(lit,nn,nt);dl=mix(dl,day*.6,nt);float fr=pow(1.-max(dot(p,-rd),0.),3.);col+=vec3(.25,.55,.60)*fr*.55*(1.-apple)*(.3+dl);
 if(tw>0.&&tb<.9){float a=length(p-hd*dot(p,hd));col=mix(vec3(.02,.03,.035)+vec3(.9,.35,.1)*smoothstep(tw*1.2,0.,a)*.55,col,smoothstep(tw*1.25,tw*1.25+.004,a));}
 return vec4(mix(bg+atm,col,smoothstep(0.,.012,D)),1.);}
void main(){vec3 s=vec3(0.);for(int i=0;i<2;i++){vec2 f=gl_FragCoord.xy+(i==0?vec2(.25,.12):vec2(-.25,-.12));vec2 u=(f-vec2(540.,960.))/540.;
 s+=globe(u).rgb;}
 vec2 q=gl_FragCoord.xy/vec2(1080.,1920.);s*=.5*fade;s*=1.-.42*smoothstep(.62,1.,q.y)*smoothstep(.75,.0,q.x)*.3;gl_FragColor=vec4(pow(s,vec3(.94)),1.);}`;
const sc=new T.Scene,cam=new T.Camera;sc.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,fragmentShader:FS,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}'})));
const J=async f=>(await fetch(f)).json(),W=await J('words.json'),SEA=await J('sea.json');
const w=(b,p,n=0)=>{const l=W.words.filter(x=>x[3]==b&&x[2].toLowerCase().replace(/^['’]/,'').startsWith(p));if(!l[n]){console.error('CUE',b,p,n);return W.blocks[b]+1}return l[n][0]},B=W.blocks.concat(W.dur);
const geo=(la,lo)=>{la*=Math.PI/180;lo*=Math.PI/180;return new T.Vector3(Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo))};
const face=(la,lo)=>{const z=geo(la,lo),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert()};
const proj=p=>{const d=p.clone().sub(U.ro.value),z=d.dot(U.rz.value);return[540+540*2.6*d.dot(U.rx.value)/z,960-540*2.6*d.dot(U.ry.value)/z,z]};
const io=(t,a,b)=>eo((t-a)/.35)*(1-cl((t-b)/.25));
const lab=(h,x,y,s,op,cls='big')=>op<=0?'':`<div class="l ${cls}" style="left:${Math.max(64,64+(x-96)*.8)}px;top:${210+(y-72)*.82}px;font-size:${s*(cls=='sub'?.95:.8)}px;opacity:${op}${/<br>/.test(h)?';text-shadow:none':''}">${h}</div>`;
const pinAt=(x,y,e,txt,red,h=56)=>e<=0?'':`<div class="l pin ${red}" style="left:${x}px;top:${y}px;opacity:${e}"><b>${txt}</b><i style="height:${h*e}px"></i></div>`;
const nf=x=>Math.round(x).toLocaleString('fr-FR');
const x2=k.getContext('2d'),A=art(x2),{poly,rect,circ,ell,line,path,at:put}=A;
const Q0=new T.Quaternion,AX=(x,y,z,a)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(x,y,z),a);
let KF=[];const at=(T,d,s)=>KF.push([T,d,s]);
const DEF={x:0,y:0,d:4,ya:0,pi:0,cut:1.1,f:0,nt:0};
// --- globe camera
at(-9,.01,{q:face(38,4),d:4.6,x:-.6,y:0});at(0,3,{d:3.5});at(w(0,'fonces')-.6,1.6,{d:2.7,q:face(40,2)});at(w(0,'alors')-.3,1.6,{d:3.9,x:0});
at(B[1]-.2,1.8,{d:3.2,x:-.62,q:face(20,10)});at(w(1,'équateur')-.6,1.8,{q:face(12,8),d:3.1});at(w(1,'pôle')-.8,1.6,{q:face(68,8),d:3.0});
at(B[2]-.2,1.4,{q:face(25,0),d:3.4,x:-.55});
at(B[5]-.1,.01,{q:face(62,-20),d:3.1,x:-.62});at(w(5,'station')-.5,.01,{q:face(30,10),x:0,y:1.02,d:2.35});at(w(5,'station')-.4,14,{q:face(20,-25)});
at(B[7]-.1,.01,{q:face(30,0),d:3.2,x:-.6,y:0});
at(B[10]-.1,.01,{q:face(40,2),d:3.0,x:-.55,nt:1});at(w(10,'paris')-.4,2.2,{d:2.3,q:face(46,4),x:-.35});
at(w(12,'fait')-.5,.01,{nt:0,q:face(35,5),d:3.4,x:-.4});at(w(12,'regarde')-.5,2,{q:face(47,3),d:1.95,x:-.22});
at(w(13,'canada')-.6,2.0,{q:face(48,-60),d:2.6,x:-.4});at(w(13,'russie')-.5,1.8,{q:face(52,70)});at(w(13,'reste')-.5,1.8,{q:face(45,8),d:1.62,x:-.06});
at(B[14]-.2,2.0,{q:face(4,-62),d:2.9,x:-.5});at(w(14,'amérique')-.8,2.6,{q:face(0,-40)});at(w(14,'afrique')-.3,1.5,{q:face(0,18)});at(w(14,'inde')-.3,1.3,{q:face(2,75)});at(w(14,'australie')-.3,1.4,{q:face(-10,125)});at(w(14,'traverser')-.7,1.8,{q:face(3,-25),d:2.2,x:-.3});
at(B[16]-.1,.01,{f:0,q:face(20,0),d:4.6,x:-.75,cut:1.1});at(w(16,'centre')-.5,1.2,{cut:0});at(w(16,'sans')-.3,1,{cut:1.1});
at(B[17]-.1,.01,{cut:1.1,q:face(20,0),d:5.6,x:.35,y:-.1});at(w(17,'maintenant')+.8,2,{d:5.2});
at(B[21]-.1,.01,{q:face(20,0),d:5.4,x:-.1,y:0});at(B[22]-.1,.01,{x:0,y:1.0,d:2.35,q:Q0,nt:1});at(W.dur-4.9,2.2,{y:1.5});
KF.forEach((k,i)=>{if(i&&k[0]<KF[i-1][0]-1e-6)console.error('ORDER',i,KF[i-1][0].toFixed(2),k[0].toFixed(2))});
const state=t=>{let s={...DEF,q:Q0};for(const[a,d,o]of KF){if(a>t)break;const k=ea((t-a)/d);for(const n in o)if(n=='q')s.q=s.q.clone().slerp(o.q,k);else s[n]=mix(s[n],o[n],k)}return s};
const f0=w(13,'londres')-.5,f1=w(13,'marseille')+1.2;
const flood=t=>t<f0?0:t<B[15]?cl((t-f0)/(f1-f0)):0;
const seaC=f=>{const i=cl(f)*40,a=Math.min(39,i|0);return mix(SEA[a][1],SEA[a+1][1],i-a)},SA=12.4308;
const TS=w(2,'frein')+.15,T7=w(7,'arrête')+.4,T21=w(21,'relance')-.6;
const spin=t=>t<B[1]?.10*(t-w(0,'fonces')-1)-1.5*Math.pow(1-cl(t/w(0,'fonces')),2.2):t<B[2]?.05*(t-w(1,'paris')-.5):t<B[3]?1.5*(Math.min(t,TS)-B[2]):t>B[7]&&t<B[8]?(()=>{const D=T7-B[7],u=cl((t-B[7])/D);return 1.3*D*(u-u*u/2)})():t>B[21]?(t<T21?0:.16*(t-T21)**2):0;
const W2=[// intervals drawn entirely in 2D
[w(1,'avion')-.5,w(1,'équateur')-.55,'plane'],[w(2,'toi')-.35,B[3]-.1,'flight'],[B[3]-.1,B[4]-.2,'street'],[B[4]-.2,B[5]-.1,'wave'],[B[6]-.2,B[7]-.1,'energy'],[w(7,'personne')-.3,B[8]-.2,'desk'],[B[8]-.2,w(8,'lève')-.9,'orbit'],[w(8,'lève')-.9,B[9]-.2,'west'],[B[9]-.2,w(9,'potager')-.5,'split'],[w(9,'potager')-.5,B[10]-.1,'garden'],[w(10,'marches')-.4,B[11]-.2,'walk'],[B[11]-.2,w(12,'fait')-.5,'bulge'],[B[15]-.2,B[16]-.1,'beach'],[B[18]-.2,B[19]-.2,'coral'],[B[19]-.2,B[20]-.2,'dam'],[B[20]-.2,B[21]-.1,'sun']];
const L=(h,y,s,a,b,T,cls='big',X=96)=>lab(h,X,y,s,io(T,a,b),cls);
const S={
plane(t,a){A.sky('#1b4b55','#4f9a9b','#d6e6d2');for(let i=0;i<7;i++){const X=((R1(i+2)*2600-t*(90+60*R1(i)))%2700+2700)%2700-350;A.cloud(X,560+R1(i+9)*420,1+R1(i+4)*1.4,'#fff8ea')}put(1010,470+10*Math.sin(t*1.3),1.75,-.03,()=>A.plane());put(1540,1010,1.15,0,()=>A.cup(t));return''},
flight(t,a){const u=t-a,g=eo(u/1.2);A.sky('#123840','#3d8387','#e9d9ae');const v=2600,X=u*v*g;
 for(let i=0;i<9;i++){const q=((i*330-X*.22)%2970+2970)%2970-300;poly('#2a5f62',q-260,880,q,560+R1(i)*160,q+280,880)}
 for(let i=0;i<14;i++){const q=((i*260-X)%3640+3640)%3640-500,k=i%4;put(q,890,k==1?1.25:1,0,()=>k==1?A.house(['#e8d8b4','#d8b48a','#cfd8c8'][i%3]):A.pine(170+90*R1(i)))}
 rect('#6f8f55',0,885,1920,200);for(let i=0;i<24;i++){const q=((i*120-X*1.25)%2880+2880)%2880-200;rect('#56764a',q,930+R1(i)*120,90,8,4)}
 A.wind(u,26,-4200,.7);A.fly(940+60*Math.sin(t*1.7),520+36*Math.sin(t*2.3),2.2,1.45+.18*Math.sin(t*2.1),t);
 return L('1 100 km/h',72,170,w(2,'onze')-.2,B[3]-.2,t)+L('direction : l’est',252,48,w(2,'est')-.2,B[3]-.2,t,'sub',104)},
street(t,a){const G0=w(3,'ponceuse')-.3,gr=ea((t-G0)/1.6)*70,sh=t>w(3,'air')?5:0;x2.save();x2.translate(sh*Math.sin(t*61),sh*Math.cos(t*53));A.sky('#123840','#3d8387','#e9d9ae');const Y=880,go=(T0,i)=>{const u=Math.max(0,t-T0-R1(i)*.35);return[620*u*u,-Math.min(260,300*u*u)*(.5+R1(i+3)),u*(1.4+2*R1(i+6))]};
 const it=[[520,'c',w(3,'voitures')],[980,'c2',w(3,'voitures')+.15],[760,'v',w(3,'vaches')],[1500,'v',w(3,'vaches')+.1],[250,'h',w(3,'maisons')],[1220,'h2',w(3,'maisons')+.1],[1740,'h',w(3,'maisons')+.2],[90,'p',w(3,'tout')],[640,'p',w(3,'tout')+.1],[1400,'p',w(3,'tout')+.2]];
 const Z=k=>'hp'.includes(k[0])?0:1;for(const[X,k,T0]of[...it].sort((m,n)=>Z(m[1])-Z(n[1]))){const[dx,dy,r]=go(T0-.1,X);if(X+dx>2300)continue;put(X+dx,Y+dy+(Z(k)?46:0),k=='p'?1.2:1.15,0,()=>{x2.translate(0,-60);x2.rotate(r);x2.translate(0,60);k=='c'?A.car():k=='c2'?A.car('#d9a441'):k=='v'?A.cow():k=='h'?A.house():k=='h2'?A.house('#cfd8c8','#5d6b6c'):A.pine(230)})}
 rect('#6f8f55',-20,Y+gr,1960,30);rect('#7a5a3e',-20,Y+26+gr,1960,300);rect('#4a4f4e',-20,Y+44+gr*1.0,1960,gr>5?0:70);
 if(t>w(3,'tout')+.6)for(let i=0;i<9;i++){const u=(t-w(3,'tout')-.6)*.42-i*.21;if(u<0)continue;const q=u%1.9;if(q>1)continue;const c=Math.floor(u/1.9)*9+i;put(-260+q*2500,200+R1(c)*560,.75+.35*R1(c+4),q*7+R1(c+2)*6,()=>{x2.translate(0,70);[()=>A.car(['#3a8f93','#d9a441','#a8452e'][c%3]),A.cow,()=>A.pine(200),A.house][c%4]()})}
 if(t>w(3,'air')-.2)A.wind(t-a,44,5200,cl((t-w(3,'air')+.2)/.8)*.8);
 if(gr>1)for(let i=0;i<130;i++){const u=(t*2.2+R1(i))%1,X0=R1(i+7)*2100-200;x2.globalAlpha=1-u;circ(i%3?'#c9925a':'#ffd98a',X0+u*620,Y+gr-u*u*0-Math.sin(u*2.2)*170*R1(i+2),4+7*R1(i+4))}x2.globalAlpha=1;x2.restore();
 const e=io(t,w(3,'record')-.2,w(3,'ponceuse')-.5);let h=L('1 100 km/h',72,170,w(3,'vent')-.2,w(3,'record')-.3,t)+L('Une ponceuse.',72,132,w(3,'ponceuse')-.2,B[4]-.3,t);
 if(e>0){x2.globalAlpha=e;const k1=eo((t-w(3,'record'))/1),k2=eo((t-w(3,'quatre'))/1.2);rect('#0b1315d0',618,100,564,220,12);rect(CR,640,168,520*.371*k1,30,4);rect(O,640,268,520*k2,30,4);x2.globalAlpha=1;h+=lab('record du monde : 408 km/h',116,102,42,e*k1,'sub')+lab('notre vent : 1 100 km/h',116,320,42,e*k2,'sub')}
 return h},
wave(t,a){A.sky('#123840','#3d8387','#e9d9ae');const k=cl((t-w(4,'atlantique')+.6)/(w(4,'désolé')-w(4,'atlantique')+.8))**.9,H=130+610*k,F=-240+1330*k;
 // cliff
 poly('#5b6a5c',1300,1080,1330,830,1400,800,1920,780,1920,1080);poly('#7a8d63',1330,830,1400,800,1920,780,1920,812,1410,832);
 put(1560,800,1.0,0,()=>A.house('#e8e4d4','#4b5b66'));put(1760,795,.9,0,()=>A.house('#e8d8b4','#4b5b66'));put(1420,812,1.0,0,()=>A.light());
 const cr=F+260,top=930-H;path('#14505c',`M-60 1080 L-60 ${top+90} Q${F*.5} ${top+30} ${F} ${top} Q${F+190} ${top-30} ${cr+60} ${top+130*k+30} Q${F+120} ${top+90} ${F+90} ${930-H*.45} Q${F+110} ${930} ${F+330} 935 L1340 940 L1340 1080 Z`);
 path('#2b8089',`M-60 1080 L-60 ${top+190} Q${F*.4} ${top+130} ${F-60} ${top+80} Q${F-30} ${930-H*.3} ${F+40} 1080 Z`);
 path('#eaf6ef',`M${F-60} ${top+14} Q${F+190} ${top-34} ${cr+64} ${top+130*k+30} Q${F+170} ${top+40} ${F-60} ${top+14} Z`);
 for(let i=0;i<60;i++){const u=(t*.9+R1(i))%1;x2.globalAlpha=(1-u)*k;circ('#eaf6ef',cr-140+R1(i+3)*230+u*130,top+20+R1(i+5)*110*k-u*70+u*u*240,3+9*R1(i+8))}x2.globalAlpha=1;
 for(let i=0;i<7;i++)line('#ffffff30',5,-60+i*30,top+260+i*60,F-160-i*20,top+230+i*62);
 put(1500,806,.62,0,()=>A.man({ra:[44,-160,58,-206],la:[-44,-160,-58,-206]}));
 const e=io(t,w(4,'quatre')-.3,w(4,'désolé')-.2);let h='';if(e>0){x2.globalAlpha=e;line(CR,6,1190,930,1190,190);line(CR,6,1170,190,1210,190);line(CR,6,1170,930,1210,930);x2.globalAlpha=1;h+=lab('+ de 4 km',96,56,130,e)}
 return h+pinAt(540+(1420-FX)*1.7778,915,io(t,w(4,'bretagne')-.2,B[5]-.2),t>w(4,'désolé')-.1?'Brest 👋':'Brest','r',40)},
energy(t,a){A.sky('#0b1315','#14323a');A.stars(120,.5);rect('#0d2026',0,945,1920,140);const k=ea((t-w(6,'tout')+.2)/(w(6,'millions')-w(6,'tout')+.6)),N=Math.floor(k*165);let n=0;for(let r=0;r<15&&n<N;r++)for(let c=0;c<18-r&&n<N;c++,n++){const u=cl((k*165-n)/5);put(890+c*54+r*27,950-r*62-(1-u)*500,.96,0,()=>A.barrel(['#a8452e','#d9a441','#3a8f93'][(r*7+c*3)%3]))}
 put(730,950,1.4,0,()=>A.man({la:[-50,-104,-22,-150],sad:0}));const e=io(t,w(6,'tout')-.1,B[7]-.3);return L('Énergie<br>délirante',72,150,w(6,'énergie')-.2,w(6,'tout')-.2,t)+lab(`<span class=n>${nf(k*350)} millions</span><br>d’années`,96,72,150,e)+L('de toute l’énergie de l’humanité',370,46,w(6,'pendant')-.2,B[7]-.3,t,'sub',104)},
desk(t,a){A.sky('#1d4a50','#2f6d70');rect('#fff4dd22',1250,120,420,420,16);rect('#8fc7c4',1266,136,388,388,8);A.cloud(1390+20*Math.sin(t*.2),300,1,'#fff8ea');put(1560,524,.8,0,()=>A.pine(200));rect(CR,1452,136,14,388);const g=ea((t-w(7,'bizarre')+.4)/1.4);rect('#8a5a38',240,820,1440,46,10);rect('#6d4529',300,866,40,214);rect('#6d4529',1580,866,40,214);
 if(g>0){x2.globalAlpha=g;rect('#0b1315',1266,136,388,388,8);A.glow(1460,330,170,'#ff5a2bcc');circ(O,1460,330,60);x2.globalAlpha=1;rect(CR,1452,136,14,388)}
 put(820,822,2.3,0,()=>A.man({la:[-48,-100,-30,-62],ra:[46,-100,70,-60]}));put(1130,822,1.25,0,()=>A.cup(t));return L('Tout va bien.',72,150,w(7,'café')-.3,w(7,'eh')-.2,t)+L('Eh ben non.',72,170,w(7,'eh')-.1,B[8]-.3,t)},
orbit(t,a){A.sky('#0b1315','#0f2228');A.stars(200);const X=1180,Y=560,RX=560,RY=340,u=(t-a),an=-.4-ea(u/(w(8,'lève')-.9-a))*Math.PI*2*.98;x2.strokeStyle='#fff4dd44';x2.lineWidth=4;x2.setLineDash([10,16]);x2.beginPath();x2.ellipse(X,Y,RX,RY,0,0,7);x2.stroke();x2.setLineDash([]);A.glow(X,Y,340,'#ffb13b99');circ('#ffd267',X,Y,98);
 const ex=X+Math.cos(an)*RX,ey=Y+Math.sin(an)*RY,r=82,sa=Math.atan2(Y-ey,X-ex);circ('#2b8089',ex,ey,r);x2.save();x2.beginPath();x2.arc(ex,ey,r,0,7);x2.clip();ell('#7fa05a',ex-20,ey-22,40,26,.4);ell('#7fa05a',ex+30,ey+34,30,22,-.5);x2.translate(ex,ey);x2.rotate(sa);rect('#0b1315c8',-r*1.2,-r*1.2,r*1.2,r*2.4);x2.restore();put(ex,ey-r+4,.52,0,()=>A.man());
 const m=((an+.4)/(-2*Math.PI))*12;return L(`<span class=n>${Math.min(12,Math.floor(m)+1)}<sup style="font-size:.5em">e</sup> mois</span>`,72,130,w(8,'autour')-.3,w(8,'dure')-.2,t)+L('1 jour = 1 an',72,150,w(8,'an',0)-.3,w(8,'lève')-1,t)},
west(t,a){const u=ea((t-a)/3.4);A.sky(u<.5?'#14323a':'#1d4a50','#b5593a','#ffc06a');A.glow(520,900-u*330,520,'#ffd98acc');circ('#ffe2a0',520,900-u*330,110);for(let i=0;i<7;i++)poly('#3d3a35',i*330-260,900,i*330-40,760-R1(i+3)*90,i*330+230,900);rect('#241f1d',0,890,1920,200);put(1330,900,1.5,0,()=>A.man({ra:[40,-150,-4,-182],la:[-54,-104,-40,-66]}));put(1620,900,1,0,()=>A.house('#6d5a48','#4b2c22'));
 const e=io(t,a+.5,B[9]-.3);return pinAt(520,1015,e,'OUEST','r',0)+pinAt(1500,1015,e,'EST','',0)+L('Lever du Soleil',72,120,a+.3,B[9]-.3,t)},
split(t,a){const c=ea((t-w(9,'côté')+.6)/1.2),X=mix(1920,960,c),ho=cl((t-a)/4);A.sky('#c9622f','#f5b04c','#ffe0a0');A.glow(620,400,620,'#fff4ddcc');circ('#fff8ea',620,400,130+8*Math.sin(t*2));rect('#c98a4b',0,800,1920,300);x2.save();x2.beginPath();x2.rect(0,800,X,280);x2.clip();for(let i=0;i<34;i++){const q=R1(i)*1920,y=815+R1(i+3)*230;x2.globalAlpha=ho;line('#8a5226',5,q,y,q+40*R1(i+1),y+22,q+70+30*R1(i+2),y+8,q+110,y+34)}x2.globalAlpha=1;x2.restore();
 put(300,840,1.2,0,()=>{path('#5f8a4a','M0 0 V-190',38);path('#5f8a4a','M0 -70 H-56 V-130 M0 -96 H54 V-160',26)});put(720,850,1.5,0,()=>A.man({sad:1,lean:.12,la:[-34,-96,-30,-52],ra:[36,-96,34,-52]}));for(let i=0;i<4;i++){const q=(t*.8+i/4)%1;x2.globalAlpha=1-q;circ('#bfe6ea',770+30*i*Math.cos(i),600+q*90,9)}x2.globalAlpha=1;
 if(c>0){x2.save();x2.beginPath();x2.rect(X,0,1920,1080);x2.clip();A.sky('#060b14','#12304a','#2c5b74');for(let i=0;i<80;i++)circ('#dfeaf0',R1(i)*1920,R1(i+50)*600,1.8);poly('#9fc0cf',980,800,1220,560,1400,800);poly('#7ea3b6',1300,800,1640,500,1960,800);rect('#dfeaf0',900,795,1100,300);put(1380,850,1.5,.02*Math.sin(t*40),()=>A.man({la:[-30,-108,10,-100],ra:[30,-108,-10,-92]}));put(1700,850,1.3,0,()=>{A.pine(260,'#c8dbe2','#9fc0cf')});for(let i=0;i<120;i++){const y=(R1(i)*1100+t*(80+120*R1(i+2)))%1100;x2.globalAlpha=.8;circ('#ffffff',900+((R1(i+4)*1100+40*Math.sin(t+i))%1100),y,2+4*R1(i+6))}x2.globalAlpha=1;x2.restore();rect(CR,X-5,0,10,1080)}
 return L('6 mois de jour',72,96,a+.4,w(9,'quel')-.3,t)+L('6 mois de nuit',72,96,w(9,'nuit')-.3,w(9,'quel')-.3,t,'big',1030)+L('On sait pas trop.',72,104,w(9,'sait')-.3,w(9,'potager')-.6,t)},
garden(t,a){A.sky('#c9622f','#f5b04c','#ffe0a0');rect('#8a5a38',0,760,1920,330);for(let i=0;i<3;i++)rect('#6d4529',0,800+i*96,1920,26);const d=ea((t-a-.2)/1.2);for(let i=0;i<8;i++){const X=260+i*200,l=mix(0,1.35,d)*(i%2?1:-1);put(X,860,1.5,0,()=>{path('#e8762c','M-22 0 L22 0 L6 60 L-6 60 Z');for(const s of[-.35,0,.35]){x2.save();x2.rotate(s+l);path(d>.5?'#7a5a34':'#5f8a4a','M0 0 Q-14 -50 0 -92 Q14 -50 0 0 Z');x2.restore()}})}put(960,770,1.7,0,()=>A.man({sad:1,la:[-34,-96,-30,-52],ra:[36,-96,34,-52]}));return L('Potager : 0',72,150,a+.5,B[10]-.2,t)},
walk(t,a){const u=t-a,ti=ea((t-w(10,'épuisant')+.6)/1),h=w(10,'romantique');A.sky('#14323a','#b5593a','#ffc06a');A.glow(330,700,640,'#ffb13bcc');circ('#ffe2a0',330,700,130);const P=(n,v,f)=>{for(let i=0;i<n;i++){const W0=n*(2600/n);f((((i*2600/n-u*v)%W0)+W0)%W0-300,i)}};
 P(7,24,(X,i)=>poly('#7a3f3a',X-260,880,X,760-R1(i)*90,X+260,880));P(8,120,(X,i)=>i%3==0?put(X,890,1.05,0,()=>A.house('#5d4a42','#3a2622')):put(X,890,1,0,()=>A.pine(200+90*R1(i),'#3b2c2a','#2b211f')));rect('#241f1d',0,885,1920,200);P(16,190,(X,i)=>rect('#3a302c',X,930+R1(i)*110,80,8,4));
 put(1060,925,2.0,ti*.18,()=>A.man({legs:t*mix(5.4,3,ti),sad:ti,la:ti>.5?[-20,-94,6,-50]:[-44,-104,-30+20*Math.sin(t*5.4),-66],ra:ti>.5?[34,-92,44,-46]:[44,-104,40+20*Math.sin(t*5.4),-70]}));
 if(t>h-.3&&t<w(10,'épuisant')-.4)for(let i=0;i<6;i++){const q=((t-h)*.6+i/6)%1;x2.globalAlpha=1-q;put(1000+i*50,560-q*260,.7+.5*R1(i),0,()=>path(O,'M0 30 C-60 -10 -40 -56 0 -30 C40 -56 60 -10 0 30 Z'))}x2.globalAlpha=1;
 if(ti>.3)for(let i=0;i<4;i++){const q=(t*1.1+i/4)%1;x2.globalAlpha=1-q;circ('#bfe6ea',1130-q*60-i*14,600+q*80,9)}x2.globalAlpha=1;const D=(t-w(10,'marches'));
 return L('3 km/h',72,190,w(10,'marches')-.3,w(10,'toute')-.3,t)+L('vers l’est, pour toujours',272,48,w(10,'est')-.2,w(10,'toute')-.3,t,'sub',104)+L('Coucher de soleil<br>à volonté',72,130,w(10,'toute')-.2,w(10,'épuisant')-.4,t)+L('72 km par jour',72,140,w(10,'épuisant')-.2,B[11]-.3,t)},
bulge(t,a){A.sky('#0b1315','#0f2228');A.stars(140,.5);const X=1220,Y=540,R=330,g=ea((t-w(11,'gonfle')+.3)/1.3),wa=ea((t-w(11,'océan')+.4)/1.2),st=ea((t-w(12,'écroule')+.5)/3.2),a1=R*(1+.10*g),b1=R*(1-.09*g);
 const wx=mix(a1+14+62*wa*g,R*1.10+3,st),wy=mix(b1+14,R*1.10+3,st);if(t>w(11,'mer')-.4){ell('#2b8089',X,Y,wx,wy);x2.strokeStyle='#8fd0cf';x2.lineWidth=5;x2.beginPath();x2.ellipse(X,Y,wx,wy,0,0,7);x2.stroke()}
 x2.save();x2.beginPath();x2.ellipse(X,Y,a1,b1,0,0,7);x2.clip();rect('#a8713c',X-500,Y-500,1000,1000);const v=t<w(12,'arrête')?t*1.7:w(12,'arrête')*1.7;for(let i=0;i<10;i++){const p=(v+i*Math.PI/5)%(Math.PI*2);if(Math.cos(p)<0)continue;x2.globalAlpha=.55*Math.cos(p);x2.strokeStyle='#5b3a26';x2.lineWidth=9;x2.beginPath();x2.ellipse(X,Y,Math.abs(Math.sin(p))*a1,b1,0,Math.sin(p)>0?-1.57:1.57,Math.sin(p)>0?1.57:4.71);x2.stroke()}x2.globalAlpha=1;ell('#ffffff18',X-90,Y-110,190,130,-.5);x2.restore();
 line('#fff4dd66',5,X,Y-R*1.32,X,Y-b1-22);line('#fff4dd66',5,X,Y+b1+22,X,Y+R*1.32);
 if(t<w(12,'arrête')){const q=(t*1.4)%1;x2.globalAlpha=.9;path(CR,`M${X-80} ${Y-R*1.22} Q${X} ${Y-R*1.12} ${X+80} ${Y-R*1.22}`,8);poly(CR,X+100,Y-R*1.25,X+64,Y-R*1.24,X+88,Y-R*1.16);x2.globalAlpha=1}
 const e=io(t,w(11,'quarante')-.3,w(11,'océan')-.2);if(e>0){x2.globalAlpha=e;line(O,8,X-a1,Y,X+a1,Y);line(O,8,X-a1,Y-26,X-a1,Y+26);line(O,8,X+a1,Y-26,X+a1,Y+26);x2.globalAlpha=1}
 if(st>.1&&st<.98)for(const s of[-1,1])for(const m of[-1,1]){x2.globalAlpha=Math.sin(st*3.14);const c=[X+s*R*1.28,Y+m*70],d=[X+s*R*.86,Y+m*R*1.12];path(CR,`M${c[0]} ${c[1]} Q${X+s*R*1.3} ${Y+m*R*.8} ${d[0]} ${d[1]}`,10);circ(CR,d[0],d[1],15)}x2.globalAlpha=1;
 return L('+ 43 km',72,190,w(11,'quarante')-.2,w(11,'océan')-.2,t)+L('Une bosse<br>d’eau',72,150,w(11,'bosse')-.3,B[12]-.2,t)+L('La bosse<br>s’écroule',72,140,w(12,'écroule')-.4,w(12,'fait')-.6,t)+L('dessin très exagéré',960,36,w(11,'gonfle'),w(12,'fait')-.6,t,'sub',104)},
beach(t,a){A.sky('#0f2f45','#2f7f9a','#bfe0dc');const br=w(15,'bronzes')-.5;for(let i=0;i<9;i++)A.cloud(((i*290+t*14)%2500)-250,900+R1(i)*120,1.5+R1(i+2),'#eef4ee');
 A.glow(1560,190,300,'#fff4ddcc');circ('#ffe2a0',1560,190,80);poly('#7d857f',420,1080,800,600,1300,560,1780,1080);poly('#59625f',1180,565,1300,560,1780,1080,1380,1080);poly('#f2dfae',760,650,800,600,1300,560,1350,612,1240,640,1000,632,880,668);
 poly('#fbf6e9',640,800,760,650,880,668,820,760,770,730);poly('#cfd6d2',1350,612,1500,776,1400,740,1330,690);
 put(1180,580,1.15,.12,()=>{line('#d9cdb8',10,0,0,0,-210);path(O,'M-130 -190 Q0 -330 130 -190 Z');path(CR,'M-44 -190 Q0 -330 44 -190 Z')});
 if(t<br){put(960,606,1.35,.34*Math.abs(Math.sin(t*1.2))+.1,()=>A.man({sad:1,la:[-30,-90,-14,-46],ra:[34,-90,26,-46]}));for(let i=0;i<3;i++){const q=(t*.9+i/3)%1;x2.globalAlpha=.7*(1-q);circ('#fff',1090+q*90,430-q*30-i*8,10+q*18)}x2.globalAlpha=1}
 else{poly('#3a8f93',850,612,1090,592,1104,606,862,628);put(1066,592,1.2,-1.65,()=>A.man({la:[-44,-150,-14,-186],ra:[34,-104,30,-60]}))}
 return L('Pas d’air',72,170,w(15,'essoufflé')-.3,w(15,'plage')-.4,t)+L('4 800 m',72,200,w(15,'quatre')-.3,B[16]-.2,t)+L('la plage la plus haute du monde',282,46,w(15,'bronzes')-.3,B[16]-.2,t,'sub',104)},
coral(t,a){A.sky('#0c2f3a','#14606c','#0c3a44');for(let i=0;i<26;i++){const q=(t*.12+R1(i))%1;x2.globalAlpha=.4*(1-q);circ('#bfe6ea',R1(i+3)*1920,1080-q*1100,5+12*R1(i+6))}x2.globalAlpha=1;poly('#0a2530',0,1080,0,960,500,930,1100,970,1920,920,1920,1080);
 const n=60,k=cl((t-w(18,'fabriquaient')+.4)/(w(18,'résultat')-w(18,'fabriquaient')+1.4)),N=Math.floor(k*n);path('#c05a48','M1130 960 Q1090 560 1000 330 L1560 330 Q1470 560 1430 960 Z');for(let i=0;i<=N;i++){const y=950-i*10.4,q=i/n,wd=mix(150,276,Math.pow(q,1.5));path(i%2?'#f0917a':'#ffb79f',`M${1280-wd} ${y} Q1280 ${y+34} ${1280+wd} ${y}`,8)}ell('#7d3428',1280,332,282,46);for(let i=0;i<18;i++){const p=i/18*6.283;line('#ffb79f',12,1280+Math.cos(p)*230,332+Math.sin(p)*34,1280+Math.cos(p)*(290+14*Math.sin(t*2+i)),300+Math.sin(p)*50-34)}
 A.fly(640+20*Math.sin(t),700+26*Math.sin(t*.9),1.35,.5+.1*Math.sin(t*.8),t*.35);
 return L('− 400 millions d’années',72,96,w(18,'quatre')-.2,w(18,'fabriquaient')-.4,t)+L('1 couche = 1 jour',72,110,w(18,'fabriquaient')-.2,w(18,'résultat')-.2,t)+L('400 jours par an',72,120,w(18,'résultat')+.1,w(18,'journée')-.3,t)+L('1 jour = 22 h',72,150,w(18,'journée')-.2,B[19]-.3,t)},
dam(t,a){const z=w(19,'voilà')-.3;if(t>z){A.sky('#0b1315','#14323a');A.stars(100,.5);rect('#6d4529',900,860,820,44,10);rect('#8a5a38',880,560,50,420,8);rect('#d9cdb8',930,800,770,66,22);rect(CR,950,760,170,60,26);put(1110,800,1.55,-1.57,()=>{});put(1040,790,1.6,1.5708,()=>{x2.translate(0,0)});x2.save();x2.translate(1420,800);x2.rotate(-1.5708);x2.scale(1.9,1.9);A.man({eye:1,la:[-30,-104,-20,-60],ra:[30,-104,24,-60]});x2.restore();rect('#3a8f93',1130,770,560,96,26);for(let i=0;i<3;i++){const q=(t*.4+i/3)%1;x2.globalAlpha=Math.sin(q*3.14);x2.fillStyle=CR;x2.font=`850 ${50+q*70}px A`;x2.fillText('Z',1090+q*160+i*18,660-q*260)}x2.globalAlpha=1;return L('C’est la faute<br>du barrage.',72,130,z+.2,B[20]-.3,t)}
 A.sky('#1b4b55','#6fa9a2','#e9d9ae');for(let i=0;i<6;i++)poly('#3f6b58',i*380-250,760,i*380,330+R1(i)*180,i*380+280,760);const f=ea((t-w(19,'plein')+1.2)/2);rect('#2b8089',0,mix(800,520,f),1920,600);line('#8fd0cf',6,0,mix(800,520,f),1920,mix(800,520,f));poly('#b9b6a8',300,1080,380,470,1640,470,1720,1080);poly('#8f8c80',300,1080,322,910,1698,910,1720,1080);rect('#d8d4c6',360,450,1200+100,34,6);for(let i=0;i<11;i++){rect('#8f8c80',430+i*102,500,34,560);if(i%3==1){path('#dff0ec',`M${452+i*102} 640 Q${440+i*102} 860 ${430+i*102} 1080 L${500+i*102} 1080 Q${490+i*102} 860 ${486+i*102} 640 Z`)}}put(1000,452,.7,0,()=>A.man());
 return L('Barrage des Trois-Gorges',60,92,w(19,'barrage')-.2,w(19,'allonge')-.4,t)+L('+ 0,00000006 s',60,130,w(19,'nasa')+.6,z-.1,t)+L('par jour, d’après la NASA',200,46,w(19,'nasa')+.8,z-.1,t,'sub',104)},
sun(t,a){const k=ea((t-w(20,'milliards')+.2)/(w(20,'grillé')-w(20,'milliards')+.9));A.sky('#0b1315','#160f10');A.stars(180);const R=mix(120,900,k);A.glow(mix(1500,1900,k),540,R*1.7,k>.4?'#ff5a2b99':'#ffb13b99');circ(k>.5?'#e8461f':'#ffc04d',mix(1500,1900,k),540,R);circ(k>.5?'#ff7a3a':'#ffe08a',mix(1500,1900,k),540,R*.86);const X=900+3*Math.sin(t*50)*(k>.9),b=k>.93;circ(b?'#5b2a1e':'#2b8089',X,560,74);if(!b){ell('#7fa05a',X-18,540,34,22,.4);ell('#7fa05a',X+26,588,24,18,-.5)}else{for(let i=0;i<9;i++){const q=(t*1.5+i/9)%1;x2.globalAlpha=1-q;circ('#8c8c86',X-50+i*12-q*50,520-q*150,10+q*26)}x2.globalAlpha=1}
 return L('Non.',72,230,w(20,'non')-.2,w(20,'rythme')-.2,t)+L('Des milliards<br>d’années',72,130,w(20,'milliards')-.3,w(20,'grillé')-.2,t)+L('Trop tard.',72,170,w(20,'grillé'),B[21]-.2,t)}};
const SH=await J('short.json');const waveX=t=>{const a=w(4,'atlantique'),z=w(4,'désolé'),k=cl((t-a+.6)/(z-a+.8))**.9,f=cl(-240+1330*k+330,304,1285);return mix(1330,f,ea((t-w(4,'elle')+.5)/1.7))};
window.draw=T0=>{const g=SH.seg.find(z=>T0<z[1])||SH.seg.at(-1);real(g[2]+(T0-g[0])*g[3]);const cc=SH.caps.find(x=>T0>=x[0]&&T0<x[1]);cap.innerHTML=cc?`<span>${cc[2].replace(/(\d) (\d)/g,'$1\u00a0$2')}</span>`:'';const e=eo((T0-SH.cta)/.4);if(e>0)o.innerHTML+=`<div class="l big" style="left:0;width:1080px;text-align:center;top:${1180-20*e}px;font-size:76px;opacity:${e}"><span style="background:#e2401f;padding:14px 34px 22px;border-radius:14px;text-shadow:none">Vidéo complète</span></div>`};
const real=t=>{
 const s=state(t);s.x=0;const sc2=W2.find(z=>t>=z[0]&&t<z[1]);x2.setTransform(1,0,0,1,0,0);x2.clearRect(0,0,1080,1920);let h='';
 const fd=cl(t/.3)*cl((W.dur-t)/.6);k.style.opacity=fd;
 if(sc2){const Z=1920/1080,fx=window.FX=sc2[2]=='wave'?waveX(t):sc2[2]=='flight'?960:sc2[2]=='street'?900:960;x2.setTransform(Z,0,0,Z,540-cl(fx,304,1616)*Z,0);c.style.visibility='hidden';h+=S[sc2[2]](t,sc2[0]);const e=cl((t-sc2[0])/.14);if(e<1){x2.globalAlpha=1-e;x2.fillStyle=KK;x2.fillRect(0,0,1920,1080);x2.globalAlpha=1}}
 else{c.style.visibility='';let q=s.q;const a=spin(t);if(t>B[22]-.1)q=AX(0,0,1,-(t-B[22])*.16-.2).multiply(face(50,-30));else if(a)q=q.clone().multiply(AX(0,1,0,a));s.q=q;
 let sx=0,sy=0;if(t>TS&&t<TS+.9){const e=(1-(t-TS)/.9)*.05;sx=e*Math.sin(t*70);sy=e*Math.cos(t*61)}
 const ya=.03*Math.sin(t*.35),pi=.02*Math.sin(t*.27),tg=new T.Vector3(s.x+sx,s.y+sy,0),z=new T.Vector3(Math.sin(ya)*Math.cos(pi),Math.sin(pi),Math.cos(ya)*Math.cos(pi));
 U.ro.value.copy(tg).addScaledVector(z,s.d);U.rz.value.copy(z).negate();U.rx.value.set(0,1,0).cross(z).normalize();U.ry.value.copy(z).cross(U.rx.value);U.Q.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q.clone().invert()));U.t.value=t;U.cut.value=s.cut;U.nt.value=s.nt;
 const f=t<B[15]?flood(t):0;U.sC.value=f?seaC(f):0;U.sA.value=SA*f;
 // evening terminator over Paris, drifting east very slowly
 if(t<B[11]){const p=geo(46,2.35+(t-w(10,'paris'))*.9).applyQuaternion(q),n=new T.Vector3(0,1,0).applyQuaternion(q),e=n.clone().cross(p).normalize();U.sd.value.copy(e).negate().addScaledVector(p,.02).normalize()}else U.sd.value.set(-.98,.12,.18).normalize();
 U.fade.value=fd;r.render(sc,cam);
 const geoPin=(a,b,la,lo,txt,red='',ph=56)=>{const e=io(t,a,b);if(e<=0)return;const p=geo(la,lo).applyQuaternion(q);const f=p.clone().sub(U.ro.value).normalize().dot(p);if(f>-.08)return;const[x,y]=proj(p);h+=pinAt(x,y,e*cl((-f-.08)*8),txt,red,ph)};
 const gl=(pts,e,c=CR,w=8,dash)=>{x2.strokeStyle=c;x2.lineWidth=w;x2.lineCap='round';x2.setLineDash(dash||[]);x2.beginPath();const n=60;for(let i=0;i<=n*e;i++){const[a,b]=pts,p=geo(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n)).applyQuaternion(q).multiplyScalar(1.004),v=proj(p);i?x2.lineTo(v[0],v[1]):x2.moveTo(v[0],v[1])}x2.stroke();x2.setLineDash([])};
 // 0-1
 h+=L('Et si la Terre<br>s’arrêtait<br>de tourner&nbsp;?',80,128,.2,w(0,'tranquille')-.2,t);geoPin(w(0,'fonces')-.4,w(0,'alors')-.4,48.86,2.35,'Toi','r');h+=L('1 100 km/h',72,190,w(0,'onze')-.2,w(0,'alors')-.3,t)+L('D’un coup&nbsp;?',430,96,w(0,'coup')-.2,B[1]-.3,t)+L('Tout doucement&nbsp;?',430,76,w(0,'doucement')-.2,B[1]-.3,t,'big',1330);
 h+=L('Tu sens rien.',72,150,w(1,'sens')-.2,w(1,'avion')-.6,t);geoPin(w(1,'équateur')-.2,w(1,'pôle')-.7,0,12,'Équateur','r');geoPin(w(1,'paris')-.2,w(1,'pôle')-.7,48.86,2.35,'Paris');geoPin(w(1,'pôle')-.1,B[2]-.3,89.9,0,'Pôle Nord','r');
 h+=L('1 670 km/h',72,170,w(1,'mille')-.8,w(1,'paris')-.3,t)+L('1 100 km/h',72,170,w(1,'onze')-.3,w(1,'pôle')-.4,t)+L('0 km/h',72,210,w(1,'zéro')-.2,B[2]-.3,t);
 // 2
 h+=L('Version 1<br>l’arrêt net',72,130,B[2],w(2,'énorme')-.3,t)+L('STOP',72,300,w(2,'frein')-.02,w(2,'toi')-.4,t);
 // 5
 geoPin(B[5]+.2,w(5,'station')-.6,89.5,0,'Pôle Nord','r');h+=L('Aux pôles :<br>ça va',72,130,w(5,'pôles')-.2,w(5,'station')-.7,t);
 if(t>w(5,'station')-.5&&t<B[6]-.2){const u=t-w(5,'station');put(1080+u*8,380+12*Math.sin(t*.8),1.25,-.05+.03*Math.sin(t*.5),()=>A.iss());h+=L('Rien du tout.',72,130,w(5,'rien')-.2,w(5,'hublot')-.6,t)+L('Euh…',72,150,w(5,'bon')-.2,B[6]-.3,t)}
 // 7
 h+=L('Version 2<br>la gentille',72,130,B[7],w(7,'personne')-.5,t);
 // 10
 h+=L('Une astuce',72,150,w(10,'astuce')-.2,w(10,'limite')-.2,t)+L('3 km/h',72,190,w(10,'trois')-.3,w(10,'marches')-.5,t);geoPin(w(10,'paris')-.3,w(10,'marches')-.5,48.86,2.35,'Paris','r');
 // 12-14
 if(t>B[12]&&t<B[15]){const F=flood(t),lv=(l)=>(seaC(F)-SA*F*Math.cos(l*Math.PI/180)**2)*1000,g=(n,l)=>t>f0?`${n} −${nf(Math.max(0,lv(l)))} m`:n;geoPin(w(13,'londres')-.6,w(13,'canada')-.6,51.5,-.1,'Londres','r',90);geoPin(w(12,'regarde')+.8,w(13,'canada')-.6,48.86,2.35,g('Paris',48.86),'r',34);geoPin(w(12,'regarde')+1.1,w(13,'canada')-.6,43.3,5.4,g('Marseille',43.3),'',34);
  h+=L('Regarde la France',72,110,w(12,'regarde')-.1,w(13,'londres')-.4,t);geoPin(w(13,'canada')-.1,w(13,'russie')-.4,52,-85,'Canada','r');geoPin(w(13,'russie')-.1,w(13,'reste')-.5,55.7,60,'Russie','r');geoPin(w(13,'val')-.3,B[14]-.3,45.3,6.58,'Val Thorens 🏖️','r');
  h+=L('Vue mer',72,190,w(13,'vue')-.3,B[14]-.3,t);
  geoPin(w(14,'amérique')-.3,w(14,'inde')-.2,-9,-55,'Amérique du Sud');geoPin(w(14,'afrique')-.2,w(14,'australie')-.2,4,20,'Afrique');geoPin(w(14,'inde')-.2,w(14,'traverser')-.5,21,78,'Inde');geoPin(w(14,'australie')-.2,w(14,'traverser')-.5,-25,134,'Australie');h+=L('Un seul<br>continent',72,150,w(14,'continent')-.2,w(14,'traverser')-.5,t);
  const e=eo((t-w(14,'traverser')-.4)/2.6);if(e>0){gl([[-3,-44],[7,-11]],e,O,10,[4,18]);geoPin(w(14,'traverser')+.2,B[15]-.3,-3,-44,'Brésil');geoPin(w(14,'pied')+.3,B[15]-.3,8,-11,'Afrique');const p=proj(geo(mix(-3,7,e),mix(-44,-11,e)).applyQuaternion(q));put(p[0],p[1],.62,0,()=>A.man({legs:t*7}));h+=L('L’Atlantique<br>à pied',72,130,w(14,'atlantique')-.2,B[15]-.3,t)}}
 // 16
 if(t>B[16]-.1&&t<B[17]-.1){const fa=1-.88*ea((t-w(16,'sans')+.2)/(w(16,'faiblir')-w(16,'sans')+1.2)),ap=eo((t-B[16]-.6)/1.2),o0=proj(new T.Vector3(0,0,0)),R=Math.abs(proj(new T.Vector3(1,0,0))[0]-o0[0]);if(t<w(16,'centre')-.4||t>w(16,'sans')||1)for(const m of[1.5,2.1,2.9])for(const s of[-1,1]){x2.globalAlpha=fa*ap*.85;x2.strokeStyle='#8fd0cf';x2.lineWidth=5;x2.setLineDash([26,16]);x2.lineDashOffset=-t*50;x2.beginPath();let on=0;for(let i=0;i<=80;i++){const th=i/80*Math.PI,rr=m*Math.sin(th)**2;if(rr<1.02){on=0;continue}const X=o0[0]+s*rr*Math.sin(th)*R*.92,Y=o0[1]-rr*Math.cos(th)*R*.92;on?x2.lineTo(X,Y):x2.moveTo(X,Y);on=1}x2.stroke()}x2.setLineDash([]);x2.globalAlpha=1;
  h+=L('Le bouclier',72,130,w(16,'bouclier')-.3,w(16,'centre')-.3,t)+L('Fer liquide',72,130,w(16,'fer')-.2,w(16,'sans')-.2,t)+L('Bouclier faible&nbsp;?',72,110,w(16,'faiblir')-.3,B[17]-.3,t)+L('en milliers d’années',208,46,w(16,'milliers')-.2,B[17]-.3,t,'sub',104)}
 // 17 & 21 moon
 if((t>B[17]-.1&&t<B[18]-.2)||(t>B[21]-.1&&t<B[22]-.1)){const o0=proj(new T.Vector3(0,0,0)),R=proj(new T.Vector3(1,0,0))[0]-o0[0],b=t>B[20],an=b?(t-B[21])*.62+3.6:mix(-.15,-.4,cl((t-B[17])/16))+Math.PI*2,mx=o0[0]+Math.cos(an)*R*(b?2.55:2.75),my=o0[1]-Math.sin(an)*R*(b?.62:.7),front=Math.sin(an)<0;
  const mr=R*.27*(b?(1-.16*Math.sin(an)):1);if(!b){const td=io(t,w(17,'marées')-.6,B[18]-.3);if(td>0){x2.globalAlpha=td*.5;x2.fillStyle='#58b9c4';x2.save();x2.beginPath();x2.rect(0,0,1920,1080);x2.arc(o0[0],o0[1],R*1.01,0,6.2832,true);x2.clip('evenodd');x2.translate(...o0);x2.rotate(-an+.12);x2.beginPath();x2.ellipse(0,0,R*1.28,R*1.05,0,0,6.2832);x2.fill();x2.restore();x2.globalAlpha=1}}
  if(b){x2.strokeStyle='#fff4dd33';x2.lineWidth=4;x2.setLineDash([8,16]);x2.beginPath();for(let i=0;i<=90;i++){const a=i/90*6.283,X=o0[0]+Math.cos(a)*R*2.55,Y=o0[1]-Math.sin(a)*R*.62;if(Math.hypot(X-o0[0],Y-o0[1])<R*1.02&&Math.sin(a)>0){x2.moveTo(X,Y);continue}i?x2.lineTo(X,Y):x2.moveTo(X,Y)}x2.stroke();x2.setLineDash([])}
  const hid=!front&&Math.hypot(mx-o0[0],my-o0[1])<R+mr&&b;if(!hid||front){A.moon(mx,my,mr)}else{x2.save();x2.beginPath();x2.rect(0,0,1920,1080);x2.arc(o0[0],o0[1],R,0,7,true);x2.clip('evenodd');A.moon(mx,my,mr);x2.restore()}
  const pu=b?io(t,w(21,'tire')-.3,B[22]-.3):io(t,w(17,'tire')-.3,w(17,'marées',1)-.3);if(pu>0){const dx=mx-o0[0],dy=my-o0[1],l=Math.hypot(dx,dy);if(l>R*1.45){x2.globalAlpha=pu;x2.setLineDash([14,14]);x2.lineDashOffset=-t*70;line(AM,8,o0[0]+dx/l*(R*1.1),o0[1]+dy/l*(R*1.1),mx-dx/l*(mr+16),my-dy/l*(mr+16));x2.setLineDash([]);x2.globalAlpha=1}}
  h+=L('Elle ralentit<br>vraiment',56,108,w(17,'ralentit')-.3,w(17,'lune')-.4,t)+L('La coupable',72,140,w(17,'lune')-.2,w(17,'tire')-.2,t)+L('Les marées',72,140,w(17,'marées')-.2,w(17,'deux')-.3,t)+L('+ 0,002 s',72,190,w(17,'deux')-.2,B[18]-.3,t)+L('par jour, chaque siècle',268,46,w(17,'siècle')-.3,B[18]-.3,t,'sub',104)+L('À l’arrêt',72,150,w(21,'arrêtes')-.2,w(21,'lune')-.3,t)+L('Et ça repart&nbsp;!',72,140,w(21,'relance')-.2,B[22]-.2,t)}
 // 22
 if(t>B[22]-.1){const p=proj(new T.Vector3(0,1.0,0)),st=t>w(22,'attends')-.1&&t<w(22,'reparte')-.3;put(960,p[1]+6,1.5,0,()=>A.man({legs:t*5.2,la:[-44,-104,-30+20*Math.sin(t*5.2),-66],ra:[44,-104,40+20*Math.sin(t*5.2),-70]}));
  h+=L('Panique pas.',72,140,w(22,'panique')-.2,w(22,'marches')-.4,t)+L('Direction : l’est',72,120,w(22,'est')-.2,w(22,'attends')-.3,t)+L('Quelques millions<br>d’années',72,120,w(22,'quelques')-.2,W.dur-4.7,t);
  const e=io(t,W.dur-4.5,99999);h+=lab('<div style="width:1920px;text-align:center">EtSi<span style="color:#ff5a2b">?</span></div>',0,110,230,e)+lab('<div style="width:1920px;text-align:center">Le prochain, c’est quoi&nbsp;?</div>',0,340,54,e*eo((t-W.dur+4)/.4),'sub')}
 }
 o.innerHTML=h;};
await document.fonts.load('800 40px A');await document.fonts.load('850 118px A');window.ready=1;
