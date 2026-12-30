import http from 'node:http';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.avif':'image/avif','.mp3':'audio/mpeg','.mp4':'video/mp4','.ogg':'audio/ogg','.wav':'audio/wav','.woff2':'font/woff2','.woff':'font/woff','.pdf':'application/pdf','.gif':'image/gif','.ico':'image/x-icon','.webm':'video/webm','.m4a':'audio/mp4','.ttf':'font/ttf','.otf':'font/otf'};
const city={id:'fr:93066',label:'Saint-Denis · Seine-Saint-Denis (93), France',latitude:48.936,longitude:2.357,countryCode:'FR',departmentCode:'93'};
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
async function body(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)throw Error('request too large')}return JSON.parse(raw||'{}')}
export async function createQAServer(root) {
 const base=await fs.realpath(root);
 return http.createServer(async(req,res)=>{
  try {
   const url=new URL(req.url,'http://127.0.0.1:8765');
   const name=decodeURIComponent(url.pathname);
   if(name==='/__qa_health')return json(res,200,{isolated:true,source:'pinned-checkout',payments:false});
   if(name==='/km-config.js'){
    res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});
    return res.end('window.KM_CONFIG={supabaseUrl:"https://family.invalid",supabaseAnonKey:"fixture"}');
   }
   if(name==='/api/prayer-city')return json(res,404,{error:'city_unavailable'});
   if(name==='/api/prayer-cities'&&req.method==='POST'){const v=await body(req);return json(res,200,{results:/93200|saint.denis/i.test(v.query||'')?[city]:[],source:'fr'})}
   if(name==='/api/prayer-times'){
    if(req.method==='GET'&&url.searchParams.get('clock')==='1')return json(res,200,{nonce:url.searchParams.get('nonce'),now:Date.now()});
    if(req.method==='POST'){
      const v=await body(req);if(!/^20\d\d-\d\d-\d\d$/.test(v.date||''))return json(res,400,{code:400,error:'invalid_request'});
      return json(res,200,{code:200,data:{timings:{Fajr:'06:00',Sunrise:'07:30',Dhuhr:'12:00',Asr:'15:15',Maghrib:'18:00',Isha:'19:30'},meta:{timezone:'Europe/Paris',source:{id:'qa-only',label:'HORAIRES FICTIFS – TEST AUTOMATISÉ',url:'http://127.0.0.1:8765/__qa_health'}},date:{gregorian:{date:v.date.split('-').reverse().join('-')}}}});
    }
   }
   // No real premium, payment, account or other API calls can leave this server.
   if(name.startsWith('/api/'))return json(res,name==='/api/mimi-family'?401:404,{access:'signin',error:'isolated_fixture'});
   if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'read_only'});
   if(name.split('/').some(part=>part.startsWith('.')) || /^\/(?:supabase|api|scripts|node_modules)(?:\/|$)/.test(name) ||
     /^\/applications\/coran\/data\/(?!index\.json$|1\.json$).+\.json$/.test(name) || /\.(?:bin|sql|env|pem|key)$/i.test(name))return json(res,403,{error:'not public'});
   let file=path.resolve(base,'.'+name);
   if(name.endsWith('/'))file=path.join(file,'index.html');
   if(!file.startsWith(base+path.sep))return json(res,403,{error:'not public'});
   let stat;
   try{stat=await fs.stat(file);if(stat.isDirectory()){file=path.join(file,'index.html');stat=await fs.stat(file)}}catch{ return json(res,404,{error:'file_missing'})}
   const real=await fs.realpath(file);if(!real.startsWith(base+path.sep)||!stat.isFile())return json(res,403,{error:'not public'});
   const type=mime[path.extname(real).toLowerCase()];if(!type)return json(res,403,{error:'unsupported file'});
   const headers={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
   let start=0,end=stat.size-1,status=200;
   if(req.headers.range){
    const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if(!m||Number(m[1])>=stat.size){res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end()}
    start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),end):end;
    if(end<start){res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end()}
    status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;
   }
   headers['Content-Length']=Math.max(0,end-start+1);res.writeHead(status,headers);
   if(req.method==='HEAD'||stat.size===0)return res.end();
   const stream=createReadStream(real,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
  }catch{if(!res.headersSent)json(res,400,{error:'fixture_error'});else res.destroy()}
 });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const server=await createQAServer(process.argv[2]||'qa-site');
 server.listen(8765,'127.0.0.1',()=>console.log('Android QA loopback ready: synthetic data only'));
}
