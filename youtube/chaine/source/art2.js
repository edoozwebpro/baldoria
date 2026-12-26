import * as T from 'three';
const r=new T.WebGLRenderer({canvas:c,preserveDrawingBuffer:true});r.setSize(2560,1440,false);
const img=await new Promise(k=>{const i=new Image;i.onload=()=>k(i);i.src='w.png'});
const cv=document.createElement('canvas');cv.width=4096;cv.height=2048;const g2=cv.getContext('2d',{willReadFrequently:true});g2.drawImage(img,0,0);
const px=g2.getImageData(0,0,4096,2048).data,F=new Float32Array(4096*2048);for(let i=0;i<F.length;i++)F[i]=((px[i*4]*256+px[i*4+1])/3-11000)/1000;
const tex=new T.DataTexture(F,4096,2048,T.RedFormat,T.FloatType);tex.wrapS=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
const v3=()=>new T.Vector3;
const U={off:{value:new T.Vector2(0,0)},h:{value:tex},t:{value:0},mode:{value:0},hd:{value:v3()},ro:{value:v3()},rx:{value:v3()},ry:{value:v3()},rz:{value:v3()},Q:{value:new T.Matrix3},cut:{value:2},tw:{value:0},tb:{value:1},apple:{value:0},
 dep:{value:0},span:{value:1},hole:{value:0},hw:{value:.02},rad:{value:1},trav:{value:0},sp:{value:0},exitR:{value:0},fade:{value:1},sx:{value:0}};
const FS=`precision highp float;uniform sampler2D h;uniform float t,cut,tw,tb,apple,dep,span,hole,hw,rad,trav,sp,exitR,fade,sx;uniform int mode;uniform vec2 off;uniform vec3 ro,rx,ry,rz,hd;uniform mat3 Q;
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
 vec3 d=Q*p;vec2 uv=vec2(atan(d.x,d.z)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI);float H=texture2D(h,uv).r;vec2 e=vec2(1./4096.,1./2048.)*1.3;
 float cl=max(sin(uv.y*PI),.08);float hx=(texture2D(h,uv+vec2(e.x,0.)).r-texture2D(h,uv-vec2(e.x,0.)).r)/cl,hy=texture2D(h,uv+vec2(0.,e.y)).r-texture2D(h,uv-vec2(0.,e.y)).r;
 vec3 E=normalize(vec3(d.z,0.,-d.x)+1e-5),S=normalize(cross(E,d));float land=smoothstep(-.02,.02,H);
 float k=mix(.10,.42,land);vec3 nd=normalize(d-E*hx*k+S*hy*k);vec3 n=nd*Q;
 float la=abs(uv.y-.5)*2.;
 vec3 lc=mix(vec3(.38,.50,.27),vec3(.84,.72,.47),smoothstep(.12,.2,la)*smoothstep(.42,.30,la)*.9);lc=mix(lc,vec3(.52,.58,.38),smoothstep(.45,.62,la));lc=mix(lc,vec3(.62,.47,.33),smoothstep(1.,3.2,H));lc=mix(lc,vec3(.95,.95,.92),max(smoothstep(4.2,5.6,H),smoothstep(.76,.80,la+.03*ns(uv*60.))));
 vec3 oc=mix(vec3(.20,.56,.58),vec3(.035,.19,.29),smoothstep(0.,-3.8,H));
 float gl=pow(max(dot(reflect(-L,normalize(mix(p,n,.4))),-rd),0.),26.)*(1.-land)*.28;
 vec3 col=mix(oc,lc,land);col=mix(col,vec3(.74,.10,.09)*(.85+.3*ns(vec2(uv.x*60.,uv.y*8.))),apple);if(apple>.5){n=p;gl=pow(max(dot(reflect(-L,p),-rd),0.),22.)*.6;}
 float dl=max(dot(n,L),0.);col=col*(.26+1.05*dl)+gl;float fr=pow(1.-max(dot(p,-rd),0.),3.);col+=vec3(.25,.55,.60)*fr*.55*(1.-apple)*(.3+dl);
 if(tw>0.&&tb<.9){float a=length(p-hd*dot(p,hd));col=mix(vec3(.02,.03,.035)+vec3(.9,.35,.1)*smoothstep(tw*1.2,0.,a)*.55,col,smoothstep(tw*1.25,tw*1.25+.004,a));}
 return vec4(mix(bg+atm,col,smoothstep(0.,.012,D)),1.);}
vec3 shaft(vec2 u){ // vertical section; y in km
 float y=dep-u.y*span*.5,x=u.x*span*.5;float gy=y+.04*span*0.;vec3 c;
 float sf=.02*fb(vec2(x*.6,1.));
 if(y<sf){c=mix(vec3(.80,.87,.80),vec3(.30,.56,.62),smoothstep(0.,-.9,y));c=mix(c,vec3(1.),smoothstep(.55,.8,fb(vec2(x*.7-t*.05,y*2.)))*.5);}
 else{float w=y+.35*fb(vec2(x*.35,y*.25))+.12*ns(vec2(x*1.7,y));float b=hs(vec2(floor(w*1.35),4.)),b2=hs(vec2(floor(w*4.7),8.));
  c=mix(vec3(.50,.36,.25),vec3(.66,.50,.34),b);c*=.86+.22*b2;c*=.82+.36*fb(vec2(x,y)*5.);c=mix(c,vec3(.80,.26,.10)*(.7+.6*fb(vec2(x*2.,y*2.))),smoothstep(5.,14.,y)*.75);
  c=mix(vec3(.42,.50,.30),c,smoothstep(0.,.05,y-sf));}
 float e=abs(u.x-sx);if(y>-.0&&y<hole){vec3 d=mix(vec3(.045,.065,.07),vec3(.10,.12,.12),e/hw);c=mix(d,c,smoothstep(hw,hw+.003,e));c=mix(c,vec3(1.,.95,.84),smoothstep(hw+.007,hw+.004,e)*smoothstep(hw,hw+.002,e)*.8);}
 return c;}
vec3 tun(vec2 u){u+=.05*vec2(sin(t*.7),cos(t*.9));float a=atan(u.y,u.x),R=length(u);float z=.55/max(R,.004);float s=z+trav;
 vec3 b=layer(clamp(rad,0.,.97),vec2(cos(a),sin(a))*.35+vec2(3.));
 float an=(a/PI+1.)*9.;float st=mix(1.6,.16,sp);float an2=mod(an,18.);
 float rock=mix(ns(vec2(an2*2.,s*st*2.)),ns(vec2((an2-18.)*2.,s*st*2.)),smoothstep(16.5,18.,an2))*.6+ns(vec2(cos(a)*9.+5.,sin(a)*9.+s*st*.7))*.4;
 vec3 c=b*(.35+1.0*rock);float ring=abs(fract(s*.22)-.5)*2.;c+=vec3(1.,.93,.75)*smoothstep(mix(.965,.55,sp),1.,ring)*mix(.9,.28,sp);
 c+=vec3(1.,.9,.7)*pow(ns(vec2(floor(an2*9.),s*.35)),9.)*sp*1.3;
 float glow=smoothstep(.62,.12,rad);vec3 far=mix(vec3(.03,.045,.05),vec3(1.,.82,.45),glow);c=mix(far,c,exp(-z*.10));
 c*=mix(.62,1.,smoothstep(1.7,.3,R));
 if(exitR>0.){vec3 sk=mix(vec3(.93,.98,.93),vec3(.42,.72,.76),smoothstep(0.,1.,R/exitR));c=mix(sk,c,smoothstep(exitR-.006,exitR+.012,R));c+=vec3(.8,.9,.85)*exp(-max(R-exitR,0.)*7.)*.35;}
 return c;}
void main(){vec3 s=vec3(0.);for(int i=0;i<2;i++){vec2 f=gl_FragCoord.xy+(i==0?vec2(.25,.12):vec2(-.25,-.12));vec2 u=(f-vec2(1280.,720.))/720.+off;
 s+=mode==0?globe(u).rgb:mode==1?shaft(u):tun(u);if(mode==2){s*=2.;break;}}
 vec2 q=gl_FragCoord.xy/vec2(2560.,1440.);s*=.5*fade;s*=1.-.42*0.*smoothstep(.62,1.,q.y)*smoothstep(.75,.0,q.x)*(mode==0?.3:mode==2?1.75:1.);gl_FragColor=vec4(pow(s,vec3(.94)),1.);}`;
const sc=new T.Scene,cam=new T.Camera;sc.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,fragmentShader:FS,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}'})));
const J=async f=>(await fetch(f)).json(),W=await J('words.json'),FALL=await J('fall.json');
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ea=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},eo=x=>1-Math.pow(1-cl(x),4),mix=(a,b,k)=>a+(b-a)*k;
const w=(b,p,n=0)=>{const l=W.words.filter(x=>x[3]==b&&x[2].toLowerCase().replace(/^['’]/,'').startsWith(p));if(!l[n]){console.error('CUE',b,p,n);return W.blocks[b]+1}return l[n][0]},B=W.blocks.concat(W.dur);
// geo helpers: geographic vector (y north, lon 0 = +z)
const geo=(la,lo)=>{la*=Math.PI/180;lo*=Math.PI/180;return new T.Vector3(Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo))};
const face=(la,lo)=>{const z=geo(la,lo),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert()};
const PAR=geo(48.86,2.35);const up=(v,sp=0)=>{const y=v.clone(),x=new T.Vector3(0,1,0).cross(y).normalize().applyAxisAngle(y,sp),z=x.clone().cross(y);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert()};
const TUN=up(PAR,2.6);
const nz=[-48.86,-177.65];
let K=[];const at=(T,d,s)=>K.push([T,d,s]);
at(-9,.01,{mode:0,q:face(30,-20),cut:1.1,tw:0,tb:1,x:0.00,y:0,d:4.4,ya:0,pi:0,apple:0,spin:.05});
at(0,2.6,{q:face(38,4),d:3.5,x:-0.62,y:0});
at(w(0,'part')-.3,2.0,{q:TUN,cut:0,x:-0.72,y:0,d:3.7,ya:-.28,pi:.12,spin:0});at(w(0,'part')+.5,1.6,{tw:.022,tb:-1.1});
at(w(0,'sauf')-.2,2.2,{d:4.5,ya:.25,x:-0.70});
at(B[1]-.2,1.8,{cut:1.1,tw:0,tb:1,q:face(42,14),d:3.3,ya:0,pi:0,x:-0.62});at(w(1,'chine')-.5,1.1,{q:face(34,96),d:3.2});
at(w(1,'exact')-.7,2.2,{q:face(-38,-176),d:3.1});at(w(1,'îles')-.4,1.6,{q:face(-47,178),d:2.15,x:-0.38});at(w(1,'maillot')+.5,1.8,{q:face(-30,-62),d:3.1,x:-0.62});
at(B[2]-.15,.01,{mode:1,dep:0,span:2.2,hole:0,hw:.012,sx:.36});at(w(2,'creuser')+.5,1.2,{dep:-.05,span:1.8});
at(w(2,'soviétiques')-.2,Math.max(2,w(2,'douze')-w(2,'soviétiques')),{hole:12.262,dep:11.6,span:3.4});
at(B[3]-.2,.01,{mode:0,q:TUN,cut:0,x:-0.72,y:.93,d:1.15,ya:0,pi:0,tw:.0022,tb:.9981});at(B[3]+.2,2.4,{d:3.7,y:0,x:-0.72});
at(w(3,'pomme')-.5,.8,{apple:1,d:3.5});at(w(3,'fond')-.6,.8,{apple:0});
at(B[4]-.1,2.0,{d:1.35,y:.86,x:-0.32,tw:.012,tb:.99});at(w(4,'croûte')-.2,1.4,{tb:.975});at(w(4,'manteau')-.3,2.6,{y:.62,d:2.0,tb:.56,x:-0.42});at(w(4,'liquide')-.6,1.8,{y:.3,tb:.21,d:2.0});at(w(4,'centre')-.4,2.4,{y:0,d:1.7,tb:0,x:-0.36});at(w(4,'soleil')-.3,2,{d:1.5});
at(B[5]-.1,.8,{y:0,d:3.6,x:-0.72,tw:.022,tb:-1.1});
at(w(5,'troisième')-.1,.01,{mode:1,dep:.9,span:2.2,hole:99,hw:.17,sx:.3});at(w(5,'fond')-.3,3,{dep:10.5});
at(B[6]-.1,.01,{mode:0,cut:1.1,tw:0,tb:1,q:face(28,-30),d:3.6,x:-0.70,y:0,ya:0,spin:0});at(B[6],w(6,'centre')-B[6]+1,{q:face(28,-75)});at(w(6,'centre')-.6,1.2,{cut:0});
at(w(6,'tombant')-.3,.01,{mode:1,dep:2,span:2.2,hole:99,hw:.2,sx:.2});at(w(6,'tombant')-.2,4,{dep:11});
at(w(6,'seul')-.2,.01,{mode:0,q:face(0,20),cut:1.1,d:3.7,x:-0.70,tw:0,tb:1});at(w(6,'pôle')-.8,1.2,{cut:0,tw:.022,tb:-1.1});at(w(6,'nous')-.3,1.0,{q:TUN,d:3.4});
at(B[7]-.1,1.2,{d:1.3,y:.93,x:-0.25});at(w(7,'sautes')+.35,.01,{mode:2});
at(Math.min(w(8,'remontes')+1.2,B[9]-.15),.01,{mode:0,q:TUN,cut:0,tw:.022,tb:-1.1,x:-0.74,y:-.2,d:3.0,ya:.22,pi:0});at(B[9],4.5,{y:-.72,d:2.0,x:-0.62,ya:0});
at(w(9,'retombes')-.3,2,{y:0,d:3.7,x:-0.74});
at(B[10]-.1,1.8,{tw:.0,tb:1,q:TUN,d:3.75,x:-0.74});at(B[11]-.2,2.2,{d:4.3,cut:1.1,q:face(38,-40),spin:.06});at(w(11,'donc')-.1,2.4,{q:face(30,10),d:3.5});at(w(11,'manque')-.2,1.6,{q:up(PAR,0).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1.22)),tw:.06,tb:-1.1,d:3.0,spin:0});
K.forEach((k,i)=>{if(i&&k[0]<K[i-1][0]-1e-6)console.error('ORDER',i,K[i-1][0].toFixed(2),k[0].toFixed(2))});
const DEF={mode:0,x:0,y:0,d:4,ya:0,pi:0,cut:1.1,tw:0,tb:1,apple:0,spin:0,dep:0,span:2,hole:0,hw:.02,sx:0};
const state=t=>{let s={...DEF,q:new T.Quaternion};for(const[a,d,o]of K){if(a>t)break;const k=ea((t-a)/d);for(const n in o)if(n=='q')s.q=s.q.clone().slerp(o.q,k);else if(n=='mode')s.mode=o.mode;else s[n]=mix(s[n],o[n],k)}return s};
// fall timeline: film time -> physical seconds
const jump=w(7,'sautes')+.35,FT=[[jump,0],[w(7,'russes'),50],[w(7,'dix'),600],[w(7,'flottes')+.4,760],[w(8,'centre'),1145.3],[w(8,'trente')+2.2,1160],[w(8,'tellement'),1200],[w(8,'remontes'),1500],[B[9],1700],[w(9,'bord'),2290.6],[w(9,'tu',4)-.1,2290.6]];
const lin=(K,t)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0])return mix(K[i-1][1],K[i][1],(t-K[i-1][0])/(K[i][0]-K[i-1][0]));return K[K.length-1][1]};
const phys=s=>{const i=cl(s/5,0,FALL.length-1.001),a=i|0,f=i-a;return[mix(FALL[a][0],FALL[a+1][0],f),mix(FALL[a][1],FALL[a+1][1],f)]};
const TR=[0];for(let i=1;i<20000;i++){const t=i/100;TR.push(TR[i-1]+.01*(t>jump?1.5+22*phys(lin(FT,t))[1]/35707:0))}
const x2=k.getContext('2d');let B3;
const proj=p=>{const d=p.clone().sub(U.ro.value),z=d.dot(U.rz.value);return[960+540*2.6*d.dot(U.rx.value)/z,540-540*2.6*d.dot(U.ry.value)/z,z]};
const io=(t,a,b)=>eo((t-a)/.35)*(1-cl((t-b)/.25));
const lab=(h,x,y,s,op,cls='big')=>op<=0?'':`<div class="l ${cls}" style="left:${x}px;top:${y}px;font-size:${s}px;opacity:${op}${/<br>/.test(h)?';text-shadow:none':''}">${h}</div>`;
const pinAt=(x,y,e,txt,red,h=56)=>e<=0?'':`<div class="l pin ${red}" style="left:${x}px;top:${y}px;opacity:${e}"><b>${txt}</b><i style="height:${h*e}px"></i></div>`;
const nf=x=>Math.round(x).toLocaleString('fr-FR');
const man=(x,y,s,a,t)=>{x2.save();x2.translate(x,y);x2.rotate(a);x2.scale(s,s);x2.lineCap=x2.lineJoin='round';const f=Math.sin(t*5)*5,g=Math.cos(t*4.3)*5;
 for(const[c,w]of[['#0b1315',30],['#ff5a2b',20]]){x2.strokeStyle=c;x2.lineWidth=w;const L=(...p)=>{x2.beginPath();x2.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x2.lineTo(p[i],p[i+1]);x2.stroke()};
 L(-14,-24,-48,-34+f,-66,-66+g);L(14,-24,48,-34-f,66,-66+f);L(-11,30,-30,62+g,-46,96-f);L(11,30,30,62-f,46,96+g);x2.lineWidth=w+20;L(0,-20,0,26)}
 x2.fillStyle='#0b1315';x2.beginPath();x2.arc(0,-60,24,0,7);x2.fill();x2.fillStyle='#fff4dd';x2.beginPath();x2.arc(0,-60,19,0,7);x2.fill();x2.fillStyle='#17211f';x2.fillRect(-12,-66,24,9);x2.restore()};
const dot=(x,y,R=13,c='#ff4a22')=>{x2.fillStyle='#fff4dd';x2.beginPath();x2.arc(x,y,R+4,0,7);x2.fill();x2.fillStyle=c;x2.beginPath();x2.arc(x,y,R,0,7);x2.fill()};
const line=(a,b,c='#fff4dd',w=4,dash=[])=>{x2.strokeStyle=c;x2.lineWidth=w;x2.setLineDash(dash);x2.beginPath();x2.moveTo(a[0],a[1]);x2.lineTo(b[0],b[1]);x2.stroke();x2.setLineDash([])};
window.draw=t=>{
 const s=state(t);if(s.spin)s.q=s.q.clone().premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),(t-W.dur*(t>60))*s.spin*.6));
 const ya=s.ya+.03*Math.sin(t*.35),pi=s.pi+.02*Math.sin(t*.27),tg=new T.Vector3(s.x,s.y,0),z=new T.Vector3(Math.sin(ya)*Math.cos(pi),Math.sin(pi),Math.cos(ya)*Math.cos(pi));
 U.ro.value.copy(tg).addScaledVector(z,s.d);U.rz.value.copy(z).negate();U.rx.value.set(0,1,0).cross(z).normalize();U.ry.value.copy(z).cross(U.rx.value);
 U.Q.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(s.q.clone().invert()));U.t.value=t;U.hd.value.copy(PAR).applyQuaternion(s.q);U.mode.value=s.mode;for(const n of['cut','tw','tb','apple','dep','span','hole','hw','sx'])U[n].value=s[n];
 const ps=lin(FT,t),[yk,v0]=phys(ps),v=ps>=2290?0:v0;U.rad.value=Math.abs(yk)/6371;U.sp.value=cl(v/30000);U.trav.value=TR[Math.min(19999,Math.round(t*100))];U.exitR.value=0;
 U.fade.value=cl(t/.3)*cl((W.dur-t)/.5);r.render(sc,cam);
 x2.clearRect(0,0,1920,1080);let h='';
 const geoPin=(a,b,la,lo,txt,red='',ph=56)=>{const e=io(t,a,b);if(e<=0||s.mode)return;const p=geo(la,lo).applyQuaternion(s.q);const f=p.clone().sub(U.ro.value).normalize().dot(p);if(f>-.08||p.z>s.cut+.02)return;const[x,y]=proj(p);h+=pinAt(x,y,e*cl((-f-.08)*8),txt,red,ph)};
 // 0 intro
 h+=lab('Et si on creusait<br>un trou à travers<br>la Terre&nbsp;?',96,80,120,io(t,.2,w(0,'genre')-.1));
 {const e=io(t,w(0,'paris'),B[1]-.5);if(e>0){const a=proj(new T.Vector3(0,1,0)),b=proj(new T.Vector3(0,-1,0));h+=pinAt(a[0],a[1],e,'Paris','r',34);const j=w(0,'autre')-1.6,k=t<j?0:(t-j)/3.2,y=Math.cos(Math.min(k,1)*Math.PI);const p=proj(new T.Vector3(0,y,0));if(t<w(0,'sauf'))dot(p[0],p[1])}}
 h+=lab('38 min',96,80,210,io(t,w(0,'trente')-.1,w(0,'sauf')-.1));h+=lab('sans moteur',104,290,44,io(t,w(0,'moteur')-.3,w(0,'sauf')-.1),'sub');
 // 1 antipode
 geoPin(B[1]+.2,w(1,'chine')-.5,48.86,2.35,'Paris','r');geoPin(w(1,'chine')-.2,w(1,'exact')-.3,39.9,116.4,t>w(1,'non')-.1?'<s>Chine</s>':'Chine ?',t>w(1,'non')-.1?'r':'');h+=lab('Eh ben non.',96,80,170,io(t,w(1,'non')-.25,w(1,'exact')-.4));
 geoPin(w(1,'océan')-.2,w(1,'îles')-.3,...nz,'Opposé de Paris','r');geoPin(w(1,'nouvelle')-.1,w(1,'îles')-.2,-42.5,172.5,'Nouvelle-Zélande');geoPin(w(1,'îles')+.5,w(1,'maillot')+.6,...nz,'Tu ressors ici','r',150);geoPin(w(1,'antipodes')-.1,w(1,'maillot')+.6,-49.68,178.77,'Îles des Antipodes');
 h+=lab('275 km',96,80,190,io(t,w(1,'antipodes')+.2,w(1,'maillot')+.3));geoPin(w(1,'argentine')-.8,B[2]-.2,-39.9,-63.6,'Argentine → Chine','r');
 // 2 Kola
 if(s.mode==1&&t<B[3]){const u=s.span*.5,Y=y=>540-(s.dep-y)/u*540,X=960+s.sx*540;if(s.hole>.02||t<B[2]+9){const y0=Y(0);line([X-90,y0+4],[X,y0-240],'#17211f',12);line([X+90,y0+4],[X,y0-240],'#17211f',12);for(let i=1;i<5;i++)line([X-90+i*18,y0-i*48],[X+90-i*18,y0-i*48],'#17211f',7);line([X,y0-240],[X,Y(s.hole)],'#ff4a22',5);dot(X,Y(s.hole),10)}
  h+=lab('1970',96,80,210,io(t,w(2,'mille')-.1,w(2,'soviétiques')+.4));h+=lab(`<span class=n>${nf(s.hole*1000)} m</span>`,96,80,180,io(t,w(2,'soviétiques')+.5,B[3]-.2));h+=lab('forage de Kola, Russie',104,262,44,io(t,w(2,'soviétiques')+.7,B[3]-.2),'sub');
  for(const[km,n]of[[.33,'Tour Eiffel (330 m)'],[8.849,"Hauteur de l'Everest"],[10.935,'Fosse des Mariannes']]){const y=Y(km);if(y>-20&&y<1000&&s.hole>km-.4){line([X+30,y],[X+210,y],'#fff4dd',4);h+=lab(n,X+225,y-26,36,1,'sub')}}
  h+=lab('23 cm de large',X-350,Y(12.262)-26,40,io(t,w(2,'large')-.1,B[3]-.2),'sub')}
 // 3 pomme
 if(!s.mode){const a=proj(new T.Vector3(0,1,0)),b=proj(new T.Vector3(0,-1,0)),e=io(t,w(3,'douze'),w(3,'pomme')-.6);if(e>0){const X=proj(new T.Vector3(1.13,0,0))[0];x2.globalAlpha=e;line([X,a[1]],[X,b[1]],'#fff4dd',5);line([X-18,a[1]],[X+18,a[1]],'#fff4dd',5);line([X-18,b[1]],[X+18,b[1]],'#fff4dd',5);x2.globalAlpha=1;h+=lab('12 742 km',96,80,170,e)}
  const f=io(t,B[3]+.5,w(3,'fond')-.3);h+=pinAt(a[0],a[1],f*(1-s.apple),'12 km','r',34);if(s.apple>.3){const k=eo((s.apple-.3)/.7);x2.strokeStyle='#5b3a1e';x2.lineWidth=15;x2.lineCap='round';x2.beginPath();x2.moveTo(a[0],a[1]+6);x2.quadraticCurveTo(a[0]+4,a[1]-40*k,a[0]+26,a[1]-78*k);x2.stroke();x2.fillStyle='#7c9a4a';x2.beginPath();x2.ellipse(a[0]+70,a[1]-52,52*k,20*k,-.35,0,7);x2.fill();h+=lab('Même pas<br>la peau',96,80,170,io(t,w(3,'peau')-.7,w(3,'fond')-.5))}
  h+=lab('180 °C',96,80,210,io(t,w(3,'cent',1)-.1,B[4]-.2));h+=lab('à 12 km seulement',104,290,44,io(t,w(3,'cent',1)+.2,B[4]-.2),'sub');
  // 4 couches
  const L4=[['croûte','Croûte','≈ 30 km',w(4,'croûte'),.988],['manteau','Manteau','2 900 km de roche brûlante',w(4,'manteau'),.76],['liquide','Noyau externe','fer liquide',w(4,'liquide'),.37],['centre','Noyau interne','fer solide, ≈ 5 500 °C',w(4,'centre'),.08]];
  L4.forEach(([,n,d,T0,y],i)=>{const e=io(t,T0-.15,(L4[i+1]?L4[i+1][3]:B[5])-.35);if(e>0){h+=lab(n,96,80,150,e);h+=lab(d,104,238,46,e,'sub');}});
  if(t>B[4]&&t<B[5]&&s.tb<.985){const p=proj(new T.Vector3(0,s.tb,0));dot(p[0],p[1],12)}
 }
 // 5 air
 if(s.mode==1&&t>B[5]&&t<B[6]){const u=s.span*.5,X=960+s.sx*540,hw=s.hw*540-10,su=ea((t-w(5,'enlève')+.2)/1.1);x2.fillStyle='#bfe3df';for(let i=0;i<1500;i++){const R1=x=>{x=Math.sin(x)*43758.5453;return x-Math.floor(x)},a=R1(i*12.9898+1),b=R1(i*78.233+2),km=12.6*(1-Math.pow(a,2.1)),y=540-(s.dep-km)/u*540-su*2600*(1+b)*.8;if(y<0||y>1080)continue;x2.globalAlpha=.85;x2.beginPath();x2.arc(X+(b*2-1)*hw+Math.sin(t*3+i)*5,y+Math.cos(t*2.6+i)*5,6,0,7);x2.fill()}x2.globalAlpha=1;
  h+=lab("L'air",96,80,200,io(t,w(5,'air')-.1,w(5,'enlève')-.3));h+=lab('écrasé par son propre poids',104,280,44,io(t,w(5,'écrasé')-.3,w(5,'enlève')-.3),'sub');h+=lab('On vide tout',96,80,170,io(t,w(5,'enlève')-.1,B[6]-.2))}
 // 6 rotation
 geoPin(B[6]+.6,w(6,'centre')-.5,48.86,2.35,'Paris','r');h+=lab('1 100 km/h',96,80,180,io(t,w(6,'onze')-.1,w(6,'centre')-.4));h+=lab('0 km/h',96,80,210,io(t,w(6,'centre')+.1,w(6,'tombant')-.4));
 if(!s.mode&&t>w(6,'centre')&&t<w(6,'tombant')-.3){const p=proj(new T.Vector3(0,0,0));dot(p[0],p[1],15)}
 if(s.mode==1&&t>B[6]){const X=960+s.sx*540,hw=s.hw*540,k=t-w(6,'tombant')+.3,hit=w(6,'écrases')-w(6,'tombant')+.35;let x,a;if(k<hit){x=(k/hit)**2*(hw-46);a=k*.6}else{const b=(k-hit);x=hw-46-Math.abs(Math.sin(b*2.6))*70*Math.exp(-b*.5);a=.6*hit+b*4}man(X+x,500+40*Math.sin(k),1.05,a,t);if(k>hit&&k<hit+.5){for(let i=0;i<9;i++){const q=i*.35-1.4+Math.PI,R=(k-hit)*300;line([X+hw+Math.cos(q)*R*.5,500+Math.sin(q)*R*.5],[X+hw+Math.cos(q)*R,500+Math.sin(q)*R],'#fff4dd',6)}}}
 {const e=io(t,w(6,'pôle')-.4,w(6,'nous')-.4);if(e>0&&!s.mode){const a=proj(new T.Vector3(0,1,0)),b=proj(new T.Vector3(0,-1,0));h+=pinAt(a[0],a[1],e,'Pôle Nord','',30);h+=lab('<b style="background:#fff4dd;color:#17211f;padding:5px 14px 8px;border-radius:5px;font-weight:800">Pôle Sud</b>',b[0]+40,b[1]-70,34,e,'')}}
 h+=lab('Nous, on triche.',96,80,150,io(t,w(6,'nous')-.1,B[7]-.1));
 // 7-8 chute
 if(t>B[7]-.1&&t<jump){const p=proj(new T.Vector3(0,1,0)),k=cl((t-w(7,'sautes')+.1)/.45);man(p[0]-70+70*k,p[1]-95+k*k*330-Math.sin(k*3.1)*70,.9,k*2.6,t)}
 if(s.mode==2){const e=eo((t-jump)/.4);man(960+110*Math.sin(t*.8),560+60*Math.cos(t*.63),2.1+.12*Math.sin(t),t*.45+.4*Math.sin(t*1.1),t);
  const mm=Math.floor(ps/60),ss=Math.floor(ps%60);h+=lab(`<span class=n>${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}</span>`,96,72,190,e);h+=lab(`<span class=n>${nf(v)} km/h</span>`,104,262,62,e,'sub');h+=lab(`<span class=n>profondeur ${nf(6371-Math.abs(yk))} km</span>`,104,338,40,e,'sub');
  const cx=1690,cy=250,R=160;x2.globalAlpha=e;for(const[q,c]of[[1.06,'#0b1315'],[1,'#8a3a22'],[.546,'#f59a30'],[.192,'#fff0c4']]){x2.fillStyle=c;x2.beginPath();x2.arc(cx,cy,R*q,0,7);x2.fill()}x2.fillStyle='#0b1315';x2.fillRect(cx-7,cy-R,14,2*R);dot(cx,cy-yk/6371*R,11);x2.globalAlpha=1;
  h+=lab('Centre de la Terre',104,408,50,io(t,w(8,'centre')-.2,w(8,'trente')-.1));
  if(t>w(8,'attire')-.3&&t<w(8,'plus')+.9){const e=io(t,w(8,'attire')-.3,w(8,'plus')+.5);x2.globalAlpha=e*.9;for(let i=0;i<8;i++){const a=i*Math.PI/4+.39,q=300+18*Math.sin(t*6),X=960+110*Math.sin(t*.8),Y=560;const P=(d,o)=>[X+Math.cos(a+o)*d,Y+Math.sin(a+o)*d];line(P(q,0),P(q+120,0),'#17211f',12);line(P(q+120,0),P(q+88,.09),'#17211f',12);line(P(q+120,0),P(q+88,-.09),'#17211f',12)}x2.globalAlpha=1}}
 // 9 arrivée
 const re=w(9,'retombes');if(!s.mode&&t>w(8,'remontes')+1.1&&t<B[10]){const k=t<re-.15?yk/6371:-Math.cos((t-re+.15)*((t-re)*.13+1.05));const p=proj(new T.Vector3(0,k,0));dot(p[0],p[1],15);const b=proj(new T.Vector3(0,-1,0));h+=pinAt(b[0]+190,b[1]-6,io(t,w(8,'remontes')+1.6,re),'Nouvelle-Zélande','',0);
  const mm=Math.floor(ps/60),ss=Math.floor(ps%60);h+=lab(`<span class=n>${mm}:${String(ss).padStart(2,'0')}</span>`,96,72,190,io(t,w(8,'remontes')+1.2,re-.2));h+=lab(`<span class=n>${nf(v)} km/h</span>`,104,262,62,io(t,w(8,'remontes')+1.2,re-.2),'sub');h+=lab('× 19 par jour',96,80,170,io(t,w(9,'dix')-.1,B[10]-.2));h+=lab('pour toujours',104,250,52,io(t,w(9,'toujours')-.4,B[10]-.2),'sub')}
 // 10 cordes
 if(t>B[10]&&t<B[11]-.1){const a0=proj(new T.Vector3(0,1,0));h+=pinAt(a0[0],a0[1],io(t,B[10]+.3,B[11]-.4),'Paris','r',34);const go=t-w(10,'new')+.0,per=2.6;
  for(const[a,n,T0]of[[-52.5,'New York',w(10,'new')-.2],[87.3,'Tokyo',w(10,'tokyo')-.2],[180,"l'antipode",w(10,'quarantaine')-.3]]){const e=eo((t-T0)/.5)*(1-cl((t-B[11]+.4)/.25));if(e<=0)continue;const A=a*Math.PI/180,b=new T.Vector3(Math.sin(A),Math.cos(A),0),p0=new T.Vector3(0,1,0),pb=proj(b),m=proj(p0.clone().lerp(b,e));x2.globalAlpha=Math.min(1,e*2);line(a0,m,'#0b1315',24);line(a0,m,'#fff4dd',4,[14,12]);x2.globalAlpha=1;
   if(a!=180)h+=pinAt(pb[0]+(a>0?120:-120),pb[1]+(a>0?20:-6),e,n,'',0);const T1=w(10,'quarantaine')-.3;if(t>T1){const k=.5-.5*Math.cos(cl((t-T1)%5.2/per,0,2)*Math.PI);const q=proj(p0.clone().lerp(b,k));dot(q[0],q[1],14)}}
  h+=lab('≈ 40 min',96,80,190,io(t,w(10,'quarantaine')-.2,B[11]-.3));h+=lab('quelle que soit la distance',104,272,46,io(t,w(10,'quelle')-.1,B[11]-.3),'sub')}
 h+=lab('1966',96,80,210,io(t,w(11,'mille')-.5,w(11,'donc')-.3));h+=lab('Paul Cooper, American Journal of Physics',104,292,40,io(t,w(11,'mille')-.2,w(11,'donc')-.3),'sub');h+=lab('Il manque<br>juste<br>le trou.',96,80,150,io(t,w(11,'manque')-.2,99999));
 o.innerHTML=h;const cc=W.caps.find(x=>t>=x[0]&&t<x[1]&&x[0]>1.2);cap.innerHTML=cc?`<span>${cc[2]}</span>`:'';
};
await document.fonts.load('800 40px A');
window.globe=(o)=>{if(o.off)U.off.value.set(...o.off);const s={...DEF,...o},tg=new T.Vector3(s.x,s.y,0),z=new T.Vector3(0,0,1);U.ro.value.copy(tg).addScaledVector(z,s.d);U.rz.value.set(0,0,-1);U.rx.value.set(1,0,0);U.ry.value.set(0,1,0);
 const q=o.cutq?up(PAR,2.6):face(o.la,o.lo);U.Q.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q.clone().invert()));U.hd.value.copy(PAR).applyQuaternion(q);U.t.value=3;U.mode.value=0;U.fade.value=1;for(const n of['cut','tw','tb','apple'])U[n].value=s[n];r.render(sc,cam)};
window.jumper=(ctx,x,y,s,a)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,s);ctx.lineCap=ctx.lineJoin='round';for(const[c,w]of[['#0b1315',30],['#ff5a2b',20]]){ctx.strokeStyle=c;ctx.lineWidth=w;const L=(...p)=>{ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke()};L(-14,-24,-48,-34,-66,-66);L(14,-24,48,-34,66,-66);L(-11,30,-30,62,-46,96);L(11,30,30,62,46,96);ctx.lineWidth=w+20;L(0,-20,0,26)}ctx.fillStyle='#0b1315';ctx.beginPath();ctx.arc(0,-60,24,0,7);ctx.fill();ctx.fillStyle='#fff4dd';ctx.beginPath();ctx.arc(0,-60,19,0,7);ctx.fill();ctx.fillStyle='#17211f';ctx.fillRect(-12,-66,24,9);ctx.restore()};
window.ready=1;
