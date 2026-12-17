import {randomUUID} from 'node:crypto';
import {workspace,buildConfiguration,runAcceptanceTests,receiveInquiry} from './engine.mjs';
import {journeyFor} from './public/journey.js';
export function initializeJourney(db){db.exec('CREATE TABLE IF NOT EXISTS journey_requests(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,result TEXT NOT NULL)');db.exec('CREATE TABLE IF NOT EXISTS handoffs(workspace TEXT PRIMARY KEY,buildid TEXT NOT NULL,plan TEXT NOT NULL,created INTEGER NOT NULL)');}
export function journeySnapshot(db,id){const w=workspace(db,id),j=journeyFor(w),row=db.prepare('SELECT plan FROM handoffs WHERE workspace=?').get(id),plan=row?JSON.parse(row.plan):null;return {...j,handoff:j.accepted&&plan?.buildId===w.build?.id?plan:null};}
export function performJourney(db,id,action){
 const w=workspace(db,id),j=journeyFor(w);
 if(action==='status')return {message:statusMessage(db,id),action};
 if(action==='build-check'){
  if(!['ready','review','working'].includes(j.phase))throw new Error('Complete your business, system name and desired outcome first.');
  if(!['Email Assistant','Email Follow-Up','CRM'].every(name=>w.profile.selected.includes(name)))throw new Error('The executable foundation needs Email Assistant, Email Follow-Up and CRM. Other systems remain planned.');
  if(db.prepare('SELECT count(*) AS n FROM events').get().n>=110)throw new Error('This visitor workspace reached its demo record limit.');
  const build=buildConfiguration(w.profile);
  db.prepare('UPDATE workspaces SET build=?,tests=NULL,accepted=NULL WHERE id=?').run(JSON.stringify(build),id);
  db.prepare("UPDATE followups SET status='paused-new-build' WHERE workspace=? AND status='queued'").run(id);
  db.prepare("UPDATE drafts SET status='superseded-build' WHERE workspace=? AND status='awaiting-approval'").run(id);
  db.prepare('DELETE FROM handoffs WHERE workspace=?').run(id);
  const result=runAcceptanceTests(db,id);
  if(!result.passed)throw new Error('The build checks found an issue. This version is not ready for your confirmation.');
  return {action,message:'I built your email and customer-record foundation and ran five safeguards automatically. They passed. Review the example reply and your requested outcome, then choose “This matches my outcome” if the result is right. No email was sent to a real customer.'};
 }
 if(action==='accept-result'){
  if(j.phase!=='review'&&j.phase!=='working')throw new Error('Build and pass the automatic checks before confirming the result.');
  if(!j.accepted)db.prepare('UPDATE workspaces SET accepted=? WHERE id=?').run(JSON.stringify({buildId:w.build.id,hash:w.build.hash,acceptedAt:new Date().toISOString(),environment:'sandbox',customCriteriaReviewed:true,externalAccountsVerified:false}),id);
  return {action,message:'Your demo build is accepted. You can now try an inquiry and review the actual drafts and customer records. The next step toward real operation is a connection plan for your business email and customer records.'};
 }
 if(action==='sample-inquiry'){
  if(!j.built)throw new Error('Build your foundation before trying an inquiry.');
  if(db.prepare('SELECT count(*) AS n FROM events').get().n>=110)throw new Error('Demo record limit reached.');
  receiveInquiry(db,id,{eventId:randomUUID(),email:`example-${randomUUID().slice(0,8)}@example.test`,name:'Example customer',message:'Can you tell me about your services and how to get started?'});
  return {action,message:'I created a fictional inquiry, a customer record and an approval draft using your approved business information. Open Activity to review the draft. Nothing was sent to a real customer.'};
 }
 if(action==='prepare-handoff'){
  if(!j.accepted)throw new Error('Review and confirm your demo result before preparing the connection plan.');
  const plan={business:w.profile.business,systemName:w.profile.systemName,buildId:w.build.id,outcome:w.profile.outcome,preparedAt:new Date().toISOString(),connections:[{name:'Business email',status:'not-connected',requirement:'Confirm the mailbox and authorized read/draft/send permissions through a secure provider connection.'},{name:'Customer records',status:'not-connected',requirement:'Confirm the customer storage, access permissions and data ownership.'}],remaining:['Verify the real account connections and delivery permissions.','Run an end-to-end check with authorized test accounts.','Confirm operating limits, approvals and support ownership before activation.'],externalDelivery:false};
  db.prepare('INSERT OR REPLACE INTO handoffs VALUES(?,?,?,?)').run(id,w.build.id,JSON.stringify(plan),Date.now());
  return {action,message:'Your connection plan is saved. Open Connections, then “Connect email & calendar and run approved workflows” to authorize an account, prepare an action and review its approval. The account authorization controls show whether DigiPrime provider setup is complete. No account is connected merely by saving this plan.'};
 }
 throw new Error('Choose an available Command Center action.');
}
export function statusMessage(db,id){const w=workspace(db,id),j=journeyFor(w),contacts=db.prepare('SELECT count(*) AS n FROM contacts WHERE workspace=?').get(id).n,pending=db.prepare("SELECT count(*) AS n FROM drafts WHERE workspace=? AND status='awaiting-approval'").get(id).n;return `${j.title} ${j.message}\n\nActual demo records: ${contacts} customer records; ${pending} drafts awaiting approval. External email and business accounts are not connected.`;}
export function guidedIntent(message){
 const t=String(message).trim().toLowerCase().replace(/[.!?]+$/,'');
 if(/^(build my system|build my command center|build the system|build and check|build it)$/.test(t))return 'build-check';
 if(/^(this matches my outcome|accept this result|accept the result|accept my build|looks good)$/.test(t))return 'accept-result';
 if(/^(try an example inquiry|create an example inquiry|try a sample inquiry)$/.test(t))return 'sample-inquiry';
 if(/^(prepare my connection plan|prepare the connection plan)$/.test(t))return 'prepare-handoff';
 if(/\b(next step|what.?s next|what now|where|button|dashboard|accepted|ready now|continue|refreshed|testing|why.*test|status|report|not showing|cannot click|can.t click|what.*first)\b/.test(t))return 'status';
 return null;
}
export function recordJourneyMessage(db,id,user,result){const now=Date.now();if(user)db.prepare('INSERT INTO messages(workspace,role,text,source,created) VALUES(?,?,?,?,?)').run(id,'user',user,'member',now);db.prepare('INSERT INTO messages(workspace,role,text,source,created) VALUES(?,?,?,?,?)').run(id,'assistant',result.message,'workflow:'+result.action,now);}
export function runJourneyCommand(db,id,action,requestId,user=''){
 if(!/^[a-zA-Z0-9-]{8,80}$/.test(String(requestId||'')))throw new Error('A request identifier is required.');
 const key=id+':'+requestId,prior=db.prepare('SELECT result FROM journey_requests WHERE id=? AND workspace=?').get(key,id);
 if(prior)return {...JSON.parse(prior.result),replayed:true};
 if(db.prepare('SELECT count(*) AS n FROM messages WHERE workspace=?').get(id).n>=200)throw new Error('This visitor conversation reached its record limit. Your saved build is still available.');
 const result=performJourney(db,id,action);recordJourneyMessage(db,id,String(user||'').slice(0,2000),result);
 db.prepare('INSERT INTO journey_requests VALUES(?,?,?)').run(key,id,JSON.stringify(result));return result;
}
