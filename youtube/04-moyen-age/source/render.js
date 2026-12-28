// node render.js still t1 t2.. | node render.js seg i n fps
const {chromium}=require('playwright'),{spawn}=require('child_process'),http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const sv=http.createServer((q,s)=>{const f=path.join(__dirname,decodeURI(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':{'.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[path.extname(f)]||'application/octet-stream'});s.end(d)})}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1920,height:1080}});
p.on('console',m=>{if(m.type()=='error'&&!/favicon|404/.test(m.text()))console.log(m.text().slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${sv.address().port}/index.html`);await p.waitForFunction('window.ready',{timeout:60000});
const [,,mode,...a]=process.argv;
if(mode=='still'){for(const t of a){const z=Date.now();await p.evaluate(t=>draw(t),+t);await p.screenshot({path:`s_${t}.jpg`,type:'jpeg',quality:85});console.log(t,Date.now()-z,'ms')}}
else{const[i,n,fps]=a.map(Number),dur=JSON.parse(fs.readFileSync(__dirname+'/words.json')).dur,N=Math.ceil(dur*fps),s=Math.floor(N*i/n),e=Math.floor(N*(i+1)/n);
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',fps,'-i','-','-c:v','libx264','-threads','1','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',`seg${i}.mp4`]);
for(let f=s;f<e;f++){await p.evaluate(t=>draw(t),f/fps);const j=await p.screenshot({type:'jpeg',quality:95});if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('seg',i,e-s)}
await b.close();sv.close()})();
