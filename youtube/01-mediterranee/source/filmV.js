import * as T from 'three';
const W=20,D=20*935/2048,EX=.00014; // vertical units per metre (exaggerated)
const r=new T.WebGLRenderer({canvas:c,antialias:false,preserveDrawingBuffer:true});r.setSize(1080,1920,false);r.setClearColor(0x0f1a1d);
const sc=new T.Scene,cam=new T.PerspectiveCamera(62,9/16,.1,200);
const img=await new Promise(k=>{const i=new Image;i.onload=()=>k(i);i.src='h.png'});
const cv=document.createElement('canvas');cv.width=2048;cv.height=935;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
const im2=await new Promise(k=>{const i=new Image;i.onload=()=>k(i);i.src='o.png'});
const px=g.getImageData(0,0,2048,935).data;g.drawImage(im2,0,0);const p2=g.getImageData(0,0,2048,935).data,F=new Float32Array(2048*935*4);
for(let i=0;i<2048*935;i++){F[i*4]=(px[i*4]*256+px[i*4+1])*.2-6000;F[i*4+1]=px[i*4+2]/255;F[i*4+2]=p2[i*4]/255;}
const hAt=(u,v)=>F[(Math.min(934,v*935|0)*2048+Math.min(2047,u*2048|0))*4];
const tex=new T.DataTexture(F,2048,935,T.RGBAFormat,T.FloatType);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
const U={h:{value:tex},lv:{value:0},t:{value:0},oc:{value:0},ex:{value:EX},heat:{value:0},wet:{value:0}};
const com=`uniform sampler2D h;uniform float lv,t,oc,ex,heat;varying vec2 q;varying vec3 wp;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
vec3 fog(vec3 c){float d=length(vec2(q.x-.5,(q.y-.5)*.6))*2.;float e=min(min(q.x,1.-q.x)*20.,min(q.y,1.-q.y)*9.);return mix(vec3(.059,.102,.114),c,smoothstep(0.,.9,e));}`;
const geo=new T.PlaneGeometry(W,D,1000,457);geo.rotateX(-Math.PI/2);
const land=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,vertexShader:`uniform sampler2D h;uniform float ex;varying vec2 q;varying vec3 wp;void main(){q=vec2(uv.x,1.-uv.y);vec3 p=position;p.y=texture2D(h,q).r*ex;wp=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
fragmentShader:com+`void main(){vec2 e=vec2(1./2048.,1./935.);vec4 s=texture2D(h,q);float H=s.r;
float dx=texture2D(h,q+vec2(e.x,0)).r-texture2D(h,q-vec2(e.x,0)).r,dy=texture2D(h,q+vec2(0,e.y)).r-texture2D(h,q-vec2(0,e.y)).r;
vec3 n=normalize(vec3(-dx*ex*1.9,.0195,-dy*ex*1.9));float L=max(dot(n,normalize(vec3(-.6,.62,-.5))),0.);
float A=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;A+=max(0.,texture2D(h,q+vec2(cos(a),sin(a)*2.2)*.006).r-H);}A=exp(-A*.00022);
float g=ns(q*vec2(900.,410.));
vec3 lo=mix(vec3(.60,.64,.43),vec3(.80,.70,.49),smoothstep(.42,.72,q.y+.1*ns(q*9.)));
vec3 c=mix(lo,vec3(.66,.52,.38),smoothstep(300.,1500.,H));c=mix(c,vec3(.97,.95,.91),smoothstep(1900.,2900.,H));
if(H<0.){vec3 b=mix(vec3(.80,.60,.38),vec3(.72,.44,.28),smoothstep(0.,-1300.,H));float f=smoothstep(-1700.,-2650.,H);
 float cr=smoothstep(.02,.0,abs(ns(q*vec2(420.,190.))-.5))*.18; vec3 salt=mix(vec3(.98,.94,.90),vec3(.95,.80,.76),ns(q*vec2(24.,11.)))-cr;
 b=mix(b,salt,f);b=mix(b,mix(b,vec3(.93,.27,.10),.62),heat*smoothstep(-900.,-3600.,H));
 float wl=smoothstep(140.,0.,H-lv)*step(lv,H);b*=1.-.35*wl*s.g; c=mix(c,b,s.g>.4?1.:0.);}
c*=(.56+.94*L)*mix(.62,1.,A)*(.95+.08*g);
gl_FragColor=vec4(pow(fog(c),vec3(1.)),1.);}`}));sc.add(land);
const wg=new T.PlaneGeometry(W,D);wg.rotateX(-Math.PI/2);
const mk=(oce)=>{const m=new T.Mesh(wg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,vertexShader:`varying vec2 q;varying vec3 wp;void main(){q=vec2(uv.x,1.-uv.y);vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:com+`void main(){vec4 s=texture2D(h,q);float o=${oce?1:0}.;float l=o>.5?oc:lv;if(o<.5&&s.g<.45)discard;if(o>.5&&(s.b<.45||s.r>l))discard;
float d=l-s.r;if(d<0.)discard;
vec2 p=q*vec2(260.,120.);float a=ns(p+t*.5)+.5*ns(p*2.3-t*.7);float b=ns(p+vec2(.35,0.)+t*.5)+.5*ns(p*2.3+vec2(.35,0.)-t*.7);
vec3 c=mix(vec3(.22,.62,.62),vec3(.035,.20,.31),1.-exp(-d*.0011));c+=(a-b)*.13;
vec3 V=normalize(cameraPosition-wp);c+=pow(1.-max(V.y,0.),3.)*.22;
c=mix(vec3(.93,.97,.94),c,smoothstep(0.,26.,d+6.*sin(t*2.+a*5.)));
if(o>.5&&s.r>0.)c=mix(vec3(.80,.22,.10),c,.35);
gl_FragColor=vec4(fog(c),mix(.80,.97,1.-exp(-d*.004)));}`}));sc.add(m);return m};
const med=mk(0),oce=mk(1);
const dam=new T.Mesh(new T.BoxGeometry(.13,1,.62),new T.MeshBasicMaterial({color:0xff4a22}));const top=new T.Mesh(new T.BoxGeometry(.13,.02,.62),new T.MeshBasicMaterial({color:0xf0684a}));sc.add(dam,top);
const P=(u,v,m=0)=>new T.Vector3((u-.5)*W,m*EX,(v-.5)*D);
const L={mars:[.3375,.2371],alg:[.2899,.6229],cor:[.4124,.3048],gib:[.1113,.6689],bor:[.2148,.1403],cal:[.6619,.6342]};
// flat path Marseille->Alger, drawn as dots
const dots=[];const dg=new T.SphereGeometry(.035,10,8),dm=new T.MeshBasicMaterial({color:0xff4a22});
for(let i=0;i<=44;i++){const k=i/44,u=L.mars[0]+(L.alg[0]-L.mars[0])*k+.034*Math.sin(Math.PI*k),v=L.mars[1]+(L.alg[1]-L.mars[1])*k;const m=new T.Mesh(dg,dm);m.position.copy(P(u,v,hAt(u,v)));m.position.y+=.045;sc.add(m);dots.push(m)}
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ea=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},eo=x=>1-Math.pow(1-cl(x),4),pr=(t,a,b)=>cl((t-a)/(b-a));
const mono=(n,K)=>K.forEach((k,i)=>{if(i&&k[0]<K[i-1][0])console.error('ORDER '+n+' '+i+' '+K[i-1][0]+' '+k[0])});
const kf=(t,K,e=ea)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const k=e(pr(t,K[i-1][0],K[i][0])),a=K[i-1][1],b=K[i][1];return Array.isArray(a)?a.map((x,j)=>x+(b[j]-x)*k):a+(b-a)*k}return K[K.length-1][1]};
const C=await (await fetch('cues.json')).json(),q=C.cue,CAP=C.caps;
// camera: [target u, target v, distance, pitch deg, yaw deg]
const cams=[[0,[.48,.53,17.5,50,-6]],[q.idiot,[.48,.53,15.8,46,0]],[q.sorgel-.4,[.46,.54,15.4,45,2]],[q.barrer+.2,[.135,.60,4.4,40,20]],[q.deux,[.15,.595,4.8,40,18]],[q.deux+2.2,[.42,.55,12.5,42,10]],[q.ferme-.1,[.42,.55,12.2,42,9]],[q.ferme+.9,[.12,.61,3.6,36,24]],[q.attend,[.122,.61,3.4,37,20]],
[q.sans+1.2,[.47,.56,15.5,44,-4]],[q.lacs+1.2,[.52,.56,14.0,38,8]],[q.mars-.5,[.50,.55,13,38,6]],[q.mars+.9,[.25,.395,8.95,43,-8]],[q.corse-.7,[.262,.395,8.6,42,-13]],[q.corse+1.1,[.40,.275,4.2,24,-24]],[q.fond-.3,[.405,.27,3.9,23,-6]],[q.fond+1.4,[.62,.62,7.2,34,8]],[q.ah-.1,[.62,.61,6.7,32,14]],[q.ah+1.7,[.32,.36,12.5,50,0]],[q.bord-.1,[.20,.09,6.4,52,4]],[q.fou-.1,[.20,.095,5.9,51,6]],[q.fou+1.6,[.5,.55,15.5,45,-4]],[q.perce-1.2,[.49,.55,14.6,43,0]],[q.perce+.3,[.135,.61,4.0,36,24]],[q.revenue-.2,[.17,.60,5.0,38,20]],[q.revenue+2.2,[.47,.55,14.5,43,2]],[C.dur,[.48,.53,17.5,50,-6]]];
mono('cam',cams);
const lvK=[[0,-0],[.35,0],[q.idiot-.5,-3100],[q.idiot+1.0,0],[q.deux-.2,0],[q.deux+1.9,-200],[q.ferme-.4,-200],[q.ferme+.8,0],[q.attend+.5,0],[q.lacs+.2,-3150],[q.perce+.1,-3150],[q.revenue+2.6,0]];
mono('lv',lvK);
const o=document.getElementById('o');
const lab=(h,x,y,s,op=1,cls='big',tr='')=>op<=0?'':`<div class="l ${cls}" style="left:${64+(x-96)*.8}px;top:${230+(y-84)*.86}px;font-size:${s*(cls=='l'?.92:.86)}px;opacity:${op};${tr}">${h}</div>`;
const io=(t,a,b)=>eo((t-a)/.35)*(1-cl((t-b)/.25));
const pin=(t,a,b,k,txt,m=0,red='')=>{const e=io(t,a,b);if(e<=0)return'';const v=P(...L[k],Math.max(m,hAt(...L[k],0),0)).project(cam);return `<div class="l pin ${red}" style="left:${(v.x+1)*540}px;top:${(1-v.y)*960}px;opacity:${e}"><b>${txt}</b><i style="height:${64*e}px"></i></div>`};
window.draw=t=>{
 const k=kf(t,cams),[u,v,d,pi,ya]=k,a=pi*Math.PI/180,b=ya*Math.PI/180,tg=P(d>13?.41:u,v-(d>9?.03:0),-900);
 cam.position.set(tg.x+d*Math.cos(a)*Math.sin(b),tg.y+d*Math.sin(a),tg.z+d*Math.cos(a)*Math.cos(b));cam.lookAt(tg);cam.updateMatrixWorld();
 const lv=t<q.attend?kf(t,lvK):kf(t,lvK,x=>x);U.lv.value=lv;U.t.value=t;
 U.oc.value=kf(t,[[q.ah+1.5,0],[q.bord,10.7],[q.fou+.2,10.7],[q.fou+1.2,0]]);
 U.heat.value=kf(t,[[q.fond,0],[q.fond+1.5,1],[q.ah,1],[q.ah+1.2,0]]);
 med.position.y=lv*EX+.002;oce.position.y=U.oc.value*EX+.002;
 const dh=kf(t,[[q.barrer-.2,0],[q.barrer+.8,1],[q.ferme-.3,1],[q.ferme+.1,1.35],[q.ferme+.4,1],[q.fou,1],[q.fou+.1,0]]);
 dam.visible=top.visible=dh>0.01;const g0=P(...L.gib);dam.position.set(g0.x,-.25+dh*.21,g0.z);dam.scale.y=.5;top.position.set(g0.x,dh*.21+.0,g0.z);
 const w=pr(t,q.mars+.5,q.pied+.9);dots.forEach((m,i)=>{const s=(1-pr(t,q.corse-.4,q.corse))*eo((w*46-i)/3);m.visible=s>0.01;m.scale.setScalar(s||.001)});
 r.render(sc,cam);
 let h='';
 h+=lab('Et si on vidait<br>la Méditerranée&nbsp;?',96,84,116,io(t,.15,q.idiot-.2));
 h+=lab('1928',96,84,210,io(t,q.sorgel-1.6,q.deux-.3));h+=lab('Herman Sörgel, architecte',104,292,44,io(t,q.sorgel,q.deux-.3),'l','font-weight:650');
 h+=lab('−200 m',96,84,210,io(t,q.deux,q.ferme-.6));
 h+=pin(t,q.barrer+.3,q.deux+.4,'gib','Gibraltar',900,'r');
 if(t>q.sans-.3&&t<q.mars-.4){const y=Math.round(-lv/3150*3000);const e=io(t,q.sans-.3,q.mars-.7);h+=lab('+'+y.toLocaleString('fr-FR')+' ans',96,84,170,e);h+=lab(Math.round(-lv)?'niveau : −'+(Math.round(-lv/10)*10).toLocaleString('fr-FR')+' m':'niveau : 0 m',104,256,44,e,'l','font-weight:650;font-variant-numeric:tabular-nums')}
 h+=pin(t,q.mars,q.corse-.4,'mars','Marseille',0,'r')+pin(t,q.mars+.45,q.corse-.4,'alg','Alger',0,'r');
 h+=lab(Math.round(750*w)+' km',96,84,210,io(t,q.pied-.2,q.corse-.5));h+=lab('à pied',104,292,52,io(t,q.pied-.1,q.corse-.5),'l','font-weight:650');
 h+=lab('5 400 m',96,84,190,io(t,q.corse+.9,q.fond-.3));h+=lab('la Corse, vue du fond (mont Blanc : 4 806 m)',104,276,44,io(t,q.corse+1.2,q.fond-.3),'l','font-weight:650');
 h+=lab('+20 °C',96,84,210,io(t,q.fond+.8,q.ah-.1));
 h+=lab('Océans : +10 m',96,84,120,io(t,q.dix-.9,q.fou-.2));h+=pin(t,q.bord-.3,q.fou-.2,'bor','Bordeaux',0,'r');
 h+=lab('Déjà arrivé&nbsp;?',96,84,150,io(t,q.fou+.8,q.six-.1));h+=lab('−6 millions<br>d’années',96,84,150,io(t,q.six,q.perce-.3));
 h+=lab('Moins de 2 ans&nbsp;?',96,84,118,io(t,q.deuxans-.6,q.donc-.2));
 o.innerHTML=h;const cc=CAP.find(x=>t>=x[0]&&t<x[1]&&x[0]>1);cap.innerHTML=cc?`<span>${cc[2]}</span>`:'';
};
await document.fonts.load('800 40px A');window.ready=1;
