const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');(async()=>{
const sv=http.createServer((q,s)=>fs.readFile(path.join(__dirname,q.url.split('?')[0]),(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':{'.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png'}[path.extname(q.url)]||'application/octet-stream'});s.end(d)})).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const go=async(f,w,h,fn,out)=>{const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log(e.message));await p.goto(`http://localhost:${sv.address().port}/${f}`);await p.waitForFunction('window.ready',{timeout:40000});await p.evaluate(fn);await p.screenshot({path:out});await p.close()};
await Promise.all([go('banner.html',2560,1440,()=>{globe({cutq:1,cut:0,x:-.80,y:1.2,d:2.6,tw:.05,tb:-1.1});jumper(document.getElementById('k').getContext('2d'),1856,655,1.05,.5)},'banniere.png'),
go('avatar.html',1600,1600,()=>{globe({la:28,lo:12,d:3.2});const R=720*2.6/Math.sqrt(3.2*3.2-1);const e=document.getElementById('c');e.style.setProperty('--r',(R-1)+'px');e.style.setProperty('--s',186/R)},'profil.png')]);
await b.close();sv.close()})();
