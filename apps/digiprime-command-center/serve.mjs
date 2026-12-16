import http from 'node:http';
import {readFile,mkdir,chmod} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createApi,fail} from './api.mjs';
const root=path.resolve(fileURLToPath(new URL('./public/',import.meta.url)));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'};
export function createServer(api){
const server=http.createServer(async(req,res)=>{
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
 const send=(status,data,extra={})=>{res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8',...extra});res.end(JSON.stringify(data));};
 try{
  const allowedHost=`127.0.0.1:${server.address().port}`;
  if(req.headers.host!==allowedHost)throw fail('Use the local 127.0.0.1 server address.',403);
  if(!['GET','HEAD','POST'].includes(req.method))throw fail('Method not allowed.',405);
  const pathname=decodeURIComponent(new URL(req.url,'http://'+allowedHost).pathname);
  if(pathname.startsWith('/api/')){
   let data={};
   if(req.method==='POST'){
    if(req.headers.origin!=='http://'+allowedHost||req.headers['x-cc-request']!=='1')throw fail('Request origin could not be verified.',403);
    let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>3_000_000)throw fail('Request too large.',413);chunks.push(chunk);}try{data=JSON.parse(Buffer.concat(chunks).toString()||'{}');}catch{throw fail('Invalid request body.');}
   }
   const result=await api.handle(pathname,req,data);return send(200,result.body,result.headers);
  }
  if(!['GET','HEAD'].includes(req.method))throw fail('Method not allowed.',405);
  const file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));if(!file.startsWith(root+path.sep))throw fail('Not found.',404);
  let body;try{body=await readFile(file);}catch{throw fail('Not found.',404);}
  const type=types[path.extname(file)]||'application/octet-stream';res.writeHead(200,{...headers,'Content-Type':type+(type.startsWith('text/')?'; charset=utf-8':'')});res.end(req.method==='HEAD'?undefined:body);
 }catch(err){send(err.status||400,{error:err.status?err.message:'The operation could not be completed. Check your entries and try again.'});}
});return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const directory=path.resolve(process.env.CC_STATE_DIR||fileURLToPath(new URL('./.state/',import.meta.url)));
 await mkdir(directory,{recursive:true,mode:0o700});await chmod(directory,0o700);
 const database=path.join(directory,'command-center.sqlite');
 const budget=Number(process.env.CC_TEST_BUDGET_USD||1);if(!Number.isFinite(budget)||budget<0||budget>1)throw new Error('This test build permits a total AI allowance of $0–$1 only.');
 const api=createApi({database,apiKey:process.env.ANTHROPIC_API_KEY||'',globalBudgetMicros:Math.round(budget*1e6),workspaceBudgetMicros:500000});await chmod(database,0o600);
 const server=createServer(api);server.listen(4178,'127.0.0.1',()=>console.log(`Command Center test app: http://127.0.0.1:4178 · local only · total AI ceiling $${budget}`));
 process.on('SIGTERM',()=>{server.close();api.close();process.exit(0);});
}
