import * as T from 'three';import art,{cl,ea,eo,mix,R1,K as KK,CR,O,AM,TE} from './art2d.js';
const r=new T.WebGLRenderer({canvas:c,preserveDrawingBuffer:true});r.setSize(1920,1080,false);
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
void main(){vec3 s=vec3(0.);for(int i=0;i<2;i++){vec2 f=gl_FragCoord.xy+(i==0?vec2(.25,.12):vec2(-.25,-.12));vec2 u=(f-vec2(960.,540.))/540.;
 s+=globe(u).rgb;}
 vec2 q=gl_FragCoord.xy/vec2(1920.,1080.);s*=.5*fade;s*=1.-.42*smoothstep(.62,1.,q.y)*smoothstep(.75,.0,q.x)*.3;gl_FragColor=vec4(pow(s,vec3(.94)),1.);}`;
const sc=new T.Scene,cam=new T.Camera;sc.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,fragmentShader:FS,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}'})));
const J=async f=>(await fetch(f)).json(),W=await J('words.json'),SEA=await J('sea.json');
const w=(b,p,n=0)=>{const l=W.words.filter(x=>x[3]==b&&x[2].toLowerCase().replace(/^['’]/,'').startsWith(p));if(!l[n]){console.error('CUE',b,p,n);return W.blocks[b]+1}return l[n][0]},B=W.blocks.concat(W.dur);
const geo=(la,lo)=>{la*=Math.PI/180;lo*=Math.PI/180;return new T.Vector3(Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo))};
const face=(la,lo)=>{const z=geo(la,lo),x=new T.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert()};
const proj=p=>{const d=p.clone().sub(U.ro.value),z=d.dot(U.rz.value);return[960+540*2.6*d.dot(U.rx.value)/z,540-540*2.6*d.dot(U.ry.value)/z,z]};
const io=(t,a,b)=>eo((t-a)/.35)*(1-cl((t-b)/.25));
const lab=(h,x,y,s,op,cls='big')=>op<=0?'':`<div class="l ${cls}" style="left:${x}px;top:${y}px;font-size:${s}px;opacity:${op}${/<br>/.test(h)?';text-shadow:none':''}">${h}</div>`;
const pinAt=(x,y,e,txt,red,h=56)=>e<=0?'':`<div class="l pin ${red}" style="left:${x}px;top:${y}px;opacity:${e}"><b>${txt}</b><i style="height:${h*e}px"></i></div>`;
const nf=x=>Math.round(x).toLocaleString('fr-FR');
