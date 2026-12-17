import {createHash,randomUUID} from 'node:crypto';
import {authorizedGoogle} from './google-connections.mjs';
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const email=value=>typeof value==='string'&&value.length<=254&&/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
export function initializeLiveOperations(db){db.exec(`CREATE TABLE IF NOT EXISTS live_jobs(id TEXT PRIMARY KEY,request_id TEXT UNIQUE NOT NULL,capability TEXT NOT NULL,payload TEXT NOT NULL,payload_hash TEXT NOT NULL,status TEXT NOT NULL,due INTEGER NOT NULL,created INTEGER NOT NULL,approved_by TEXT,approved_at INTEGER,approved_email TEXT,started INTEGER,connection_revision TEXT,receipt TEXT,detail TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS live_limits(day TEXT PRIMARY KEY,n INTEGER NOT NULL)`);}
export function validateLivePayload(kind,input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw fail('Supply the action details.');
 if(kind==='email'){
  const {to,subject,body}=input;if(!email(to)||typeof subject!=='string'||!subject.trim()||subject.length>200||/[\r\n\x00-\x1f]/.test(subject)||typeof body!=='string'||!body.trim()||body.length>12000)throw fail('Enter one recipient, a subject of up to 200 characters and a message of up to 12,000 characters.');
  return {to,subject,body};
 }
 if(kind==='calendar'){
  const {summary,start,end}=input;const times=[start,end].map(Date.parse);if(typeof summary!=='string'||!summary.trim()||summary.length>200||[start,end].some(v=>typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(v))||times.some(t=>!Number.isFinite(t))||times[1]<=times[0]||times[1]-times[0]>8*3600000)throw fail('Enter a title and valid start/end timestamps with timezone offsets, up to eight hours apart.');
  return {summary,start:new Date(times[0]).toISOString(),end:new Date(times[1]).toISOString()};
 }
 throw fail('Choose an email or calendar action.');
}
export function prepareLiveJob(db,data){
 const requestId=String(data.requestId||'');if(!/^[a-zA-Z0-9-]{8,80}$/.test(requestId))throw fail('A unique action request is required.');
 const capability=String(data.capability||''),payload=validateLivePayload(capability,data.payload),hash=digest(payload),prior=db.prepare('SELECT * FROM live_jobs WHERE request_id=?').get(requestId);
 if(prior){if(prior.payload_hash!==hash||prior.capability!==capability)throw fail('That request identifier belongs to a different action.',409);return {ok:true,id:prior.id,replayed:true};}
 const due=data.runAt?Date.parse(data.runAt):Date.now();if(!Number.isFinite(due)||due<Date.now()-60000||due>Date.now()+30*86400000)throw fail('Schedule within the next 30 days.');
 if(capability==='calendar'&&Date.parse(payload.start)<=Math.max(Date.now(),due))throw fail('The appointment must start after the scheduled action.');
 if(db.prepare('SELECT count(*) AS n FROM live_jobs').get().n>=1000)throw fail('This workspace reached its action history limit. Request an archive.',429);
 const id=randomUUID();db.prepare('INSERT INTO live_jobs(id,request_id,capability,payload,payload_hash,status,due,created,detail) VALUES(?,?,?,?,?,?,?,?,?)').run(id,requestId,capability,JSON.stringify(payload),hash,'awaiting-approval',due,Date.now(),'Review this exact action before approving.');return {ok:true,id};
}
export function approveLiveJob(db,actor,data){
 const row=db.prepare('SELECT * FROM live_jobs WHERE id=?').get(String(data.id||''));if(!row)throw fail('Action not found.',404);
 if(data.confirm!==true||data.payloadHash!==row.payload_hash)throw fail('Review and explicitly approve the exact recipient, content and schedule.',409);
 if(row.status==='queued'||row.status==='completed')return {ok:true,replayed:true};if(row.status!=='awaiting-approval')throw fail('This action cannot be approved again. Review its recorded outcome.',409);
 const connection=db.prepare("SELECT * FROM google_connections WHERE capability=? AND status='authorized'").get(row.capability);if(!connection)throw fail('Connect the business account before approving this action.',409);
 if(data.connectionRevision!==connection.revision)throw fail('The business account changed since your review. Refresh and approve the displayed account.',409);
 db.prepare("UPDATE live_jobs SET status='queued',approved_by=?,approved_at=?,approved_email=?,connection_revision=?,detail=? WHERE id=? AND status='awaiting-approval'").run(actor,Date.now(),connection.email,connection.revision,'Approved; waiting for its scheduled time.',row.id);return {ok:true};
}
export function cancelLiveJob(db,data){const row=db.prepare('SELECT status FROM live_jobs WHERE id=?').get(String(data.id||''));if(!row)throw fail('Action not found.',404);if(!['queued','awaiting-approval'].includes(row.status))throw fail('This action already started or ended. Review the recorded outcome.',409);db.prepare("UPDATE live_jobs SET status='cancelled',detail='Cancelled before dispatch.' WHERE id=?").run(data.id);return {ok:true};}
export function liveSnapshot(db){return {jobs:db.prepare('SELECT * FROM live_jobs ORDER BY created DESC LIMIT 50').all().map(row=>({...row,payload:JSON.parse(row.payload),receipt:row.receipt?JSON.parse(row.receipt):null})),dailyActionLimit:50,automaticEmailRetry:false,approvalRequired:true};}
function safeResponseFailure(response){const e=fail(response.status===401||response.status===403?'Provider access was rejected. Reconnect and review this action.':'The provider rejected the action. Review before creating another.',409);e.outcome=response.status>=500?'unknown':'rejected';return e;}
export function rawEmail(payload,id){const messageId=createHash('sha256').update(id).digest('hex')+'@app.digiprime.ai';return Buffer.from(`To: ${payload.to}\r\nSubject: =?UTF-8?B?${Buffer.from(payload.subject).toString('base64')}?=\r\nMessage-ID: <${messageId}>\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(payload.body).toString('base64').match(/.{1,76}/g)?.join('\r\n')}\r\n`).toString('base64url');}
export async function executeGoogleAction(kind,payload,id,accessToken,transport=fetch){
 const headers={Authorization:'Bearer '+accessToken,'Content-Type':'application/json'};
 if(kind==='email'){
  const response=await transport('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers,body:JSON.stringify({raw:rawEmail(payload,id)}),signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw safeResponseFailure(response);const receipt=await response.json();if(typeof receipt.id!=='string'||!receipt.id)throw Object.assign(fail('The provider response needs review.',503),{outcome:'unknown'});return {provider:'gmail',id:receipt.id,threadId:typeof receipt.threadId==='string'?receipt.threadId:null};
 }
 const available=await transport('https://www.googleapis.com/calendar/v3/freeBusy',{method:'POST',headers,body:JSON.stringify({timeMin:payload.start,timeMax:payload.end,items:[{id:'primary'}]}),signal:AbortSignal.timeout(15000)});
 if(!available.ok)throw Object.assign(fail('Calendar availability could not be checked. No booking was sent.',409),{outcome:'rejected'});
 const calendar=(await available.json()).calendars?.primary;if(!calendar||calendar.errors?.length||!Array.isArray(calendar.busy))throw Object.assign(fail('Calendar availability is unverified. No booking was sent.',409),{outcome:'rejected'});
 if(calendar.busy.some(item=>Date.parse(item.start)<Date.parse(payload.end)&&Date.parse(item.end)>Date.parse(payload.start)))throw Object.assign(fail('The requested calendar time is occupied. Choose another time.',409),{outcome:'rejected'});
 // Deterministic provider ID makes an uncertain booking identifiable; no automatic retry.
 const eventId=createHash('sha256').update(id).digest('hex');
 const response=await transport('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=none',{method:'POST',headers,body:JSON.stringify({id:eventId,summary:payload.summary,start:{dateTime:payload.start},end:{dateTime:payload.end},extendedProperties:{private:{digiprimeJob:id}}}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw safeResponseFailure(response);const receipt=await response.json();if(receipt.id!==eventId)throw Object.assign(fail('The booking response needs review.',503),{outcome:'unknown'});return {provider:'google-calendar',id:receipt.id};
}
export async function runDueLiveJobs(db,env,workspace,authorizeActor,transaction=fn=>fn()){
 // A restart after an in-flight write is ambiguous. Never redispatch it automatically.
 db.prepare("UPDATE live_jobs SET status='needs-review',detail='Dispatch was interrupted. Verify the provider outcome; automatic retry is blocked.' WHERE status IN ('dispatching','checking') AND started<?").run(Date.now()-600000);
 const rows=db.prepare("SELECT * FROM live_jobs WHERE status='queued' AND due<=? ORDER BY due LIMIT 5").all(Date.now());
 for(const row of rows){
  const claimed=transaction(()=>{const fresh=db.prepare('SELECT status FROM live_jobs WHERE id=?').get(row.id);if(fresh?.status!=='queued')return false;db.prepare("UPDATE live_jobs SET status='checking',started=?,detail='Checking permission and connection.' WHERE id=?").run(Date.now(),row.id);return true;});if(!claimed)continue;
  let dispatched=false;
  try{
   if(!await authorizeActor(row.approved_by))throw fail('The approving manager no longer has this workspace permission.',403);
   if(db.prepare('SELECT revision FROM google_connections WHERE capability=?').get(row.capability)?.revision!==row.connection_revision)throw fail('The approved account connection changed. Create and approve a new action.',409);
   const auth=await authorizedGoogle(db,env,workspace,row.capability);
   if(!await authorizeActor(row.approved_by))throw fail('The approving manager no longer has this workspace permission.',403);
   if(db.prepare('SELECT revision FROM google_connections WHERE capability=?').get(row.capability)?.revision!==row.connection_revision)throw fail('The account connection changed before dispatch.',409);
   if(digest(JSON.parse(row.payload))!==row.payload_hash)throw fail('The approved content changed. Dispatch is blocked.',409);
   if(row.capability==='calendar'&&Date.parse(JSON.parse(row.payload).start)<=Date.now())throw fail('The appointment start is in the past. Choose a new time.',409);
   transaction(()=>{const day=new Date().toISOString().slice(0,10);db.prepare('DELETE FROM live_limits WHERE day<?').run(day);db.prepare('INSERT OR IGNORE INTO live_limits VALUES(?,0)').run(day);if(db.prepare('SELECT n FROM live_limits WHERE day=?').get(day).n>=50)throw fail('Daily external action allowance reached. Review tomorrow.',429);db.prepare('UPDATE live_limits SET n=n+1 WHERE day=?').run(day);db.prepare("UPDATE live_jobs SET status='dispatching',started=?,detail='Provider dispatch started; automatic retry disabled.' WHERE id=?").run(Date.now(),row.id);});
   dispatched=true;const receipt=await executeGoogleAction(row.capability,JSON.parse(row.payload),row.id,auth.accessToken);
   db.prepare("UPDATE live_jobs SET status='completed',receipt=?,detail='The provider returned a success receipt.' WHERE id=?").run(JSON.stringify(receipt),row.id);
  }catch(e){const unknown=dispatched&&e.outcome!=='rejected';db.prepare('UPDATE live_jobs SET status=?,detail=? WHERE id=?').run(unknown?'needs-review':'blocked',unknown?'Provider outcome is uncertain. Check the connected account before taking any further action. Automatic retry is blocked.':e.status?e.message:'The connection check failed. Reconnect and create a new reviewed action.',row.id);}
 }
 // Interrupted pre-dispatch checks have made no external write and remain paused for review.
 return {processed:rows.length};
}
export async function sandboxWorkflowChecks(db){
 const checks=[];let sends=0,bookings=0;
 const transport=async(url,options)=>{
  if(url.includes('/messages/send')){const raw=Buffer.from(JSON.parse(options.body).raw,'base64url').toString();if(!raw.includes('To: recipient@example.test')||!raw.includes('Message-ID:'))throw new Error('MIME mismatch');sends++;return Response.json({id:'sandbox-message'});}
  if(url.endsWith('/freeBusy'))return Response.json({calendars:{primary:{busy:[]}}});
  bookings++;return Response.json({id:JSON.parse(options.body).id});
 };
 const mail=validateLivePayload('email',{to:'recipient@example.test',subject:'Sandbox check',body:'Fictional workflow output'}),appointment=validateLivePayload('calendar',{summary:'Fictional appointment',start:'2030-01-01T10:00:00Z',end:'2030-01-01T10:30:00Z'});
 const sent=await executeGoogleAction('email',mail,'sandbox-email','fixture-only',transport);checks.push({name:'Email MIME reaches isolated provider adapter',passed:sends===1&&sent.id==='sandbox-message'});
 const booked=await executeGoogleAction('calendar',appointment,'sandbox-calendar','fixture-only',transport);checks.push({name:'Calendar checks availability before saving an event',passed:bookings===1&&booked.id===createHash('sha256').update('sandbox-calendar').digest('hex')});
 let collision=false;try{await executeGoogleAction('calendar',appointment,'sandbox-conflict','fixture-only',async()=>Response.json({calendars:{primary:{busy:[{start:appointment.start,end:appointment.end}]}}}));}catch(e){collision=e.outcome==='rejected';}checks.push({name:'Occupied time blocks booking',passed:collision});
 let rejected=false;try{validateLivePayload('email',{...mail,to:'victim@example.test\r\nBcc: hidden@example.test'});}catch{rejected=true;}checks.push({name:'Recipient header injection is rejected',passed:rejected});
 const result={at:Date.now(),environment:'isolated-sandbox',realProviderCalled:false,passed:checks.every(c=>c.passed),checks};db.prepare('INSERT INTO connector_checks VALUES(?,?,?)').run(randomUUID(),Date.now(),JSON.stringify(result));db.exec('DELETE FROM connector_checks WHERE id NOT IN (SELECT id FROM connector_checks ORDER BY created DESC LIMIT 10)');return result;
}
