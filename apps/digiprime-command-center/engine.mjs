import {createHash,randomUUID} from 'node:crypto';
import {initialState,validateStep,systems} from './public/setup.js';
export const money=micros=>Number(micros)/1e6;
export const profileHash=state=>createHash('sha256').update(JSON.stringify(Object.fromEntries(['business','industry','website','timezone','systemName','audience','offering','outcome','selected','criteria'].map(k=>[k,state[k]])))).digest('hex');
export function cleanProfile(raw){
 const state=initialState();
 for(const key of ['business','industry','website','timezone','systemName','audience','offering','outcome','criteria','logoMode'])state[key]=String(raw[key]??state[key]).trim().slice(0,['audience','offering','outcome','criteria'].includes(key)?3000:500);
 try{new Intl.DateTimeFormat('en',{timeZone:state.timezone});}catch{throw new Error('Choose a valid timezone.');}
 if(state.website){const url=new URL(state.website);if(!['https:','http:'].includes(url.protocol))throw new Error('Use an https website address.');}
 state.selected=[...new Set((Array.isArray(raw.selected)?raw.selected:state.selected).filter(x=>systems.includes(x)))];
 state.step=Math.max(0,Math.min(6,Number(raw.step)||0));
 state.logoUrl=typeof raw.logoUrl==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(raw.logoUrl)&&raw.logoUrl.length<2800000?raw.logoUrl:'';
 return state;
}
export function buildConfiguration(state){
 const missing=[0,1,2].flatMap(step=>validateStep(state,step));
 if(missing.length)throw new Error('Complete your business details, system name, requirements and acceptance checks first.');
 const supported=['Email Assistant','Email Follow-Up','CRM'];
 return {id:randomUUID(),hash:profileHash(state),createdAt:new Date().toISOString(),environment:'sandbox',status:'built',business:state.business,systemName:state.systemName,systems:state.selected.map(name=>({name,status:supported.includes(name)?'sandbox-ready':'planned-not-implemented'})),rules:{approvalRequired:true,stopOnReply:true,deduplicateByEventId:true,followupDelaySeconds:60,maxFollowups:1},acceptanceCriteria:state.criteria};
}
export function expectedNextStep(profile){
 if(!profile.business||!profile.industry)return 'Start with your business name, business type and timezone. These become the foundation for your Command Center.';
 if(!profile.systemName)return 'Next, name your Command Center and add your company logo. If you do not have one, choose logo assistance.';
 if(!profile.audience||!profile.offering)return 'Now record who you sell to and your products or services. Include approved product details so your assistant does not invent answers.';
 if(!profile.outcome||!profile.criteria)return 'Next, confirm the desired customer journey and review the proposed checks. We need to agree what a successful test looks like before building.';
 return 'Your requirements are ready. Build the sandbox email and CRM foundation, run its checks, inspect the records and accept the tested version. External account connections remain a separate production step.';
}
export function initializeSchema(db){
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE,password TEXT,workspace TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,account TEXT NOT NULL,csrf TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS workspaces(id TEXT PRIMARY KEY,profile TEXT NOT NULL,build TEXT,tests TEXT,accepted TEXT,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT,workspace TEXT NOT NULL,role TEXT NOT NULL,text TEXT NOT NULL,source TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS usage(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,status TEXT NOT NULL,reserved INTEGER NOT NULL,actual INTEGER NOT NULL DEFAULT 0,input INTEGER NOT NULL DEFAULT 0,output INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,eventkey TEXT NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,created INTEGER NOT NULL,UNIQUE(workspace,eventkey));
 CREATE TABLE IF NOT EXISTS contacts(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,email TEXT NOT NULL,name TEXT NOT NULL,replied INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,UNIQUE(workspace,email));
 CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,contact TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,kind TEXT NOT NULL DEFAULT 'inquiry',buildhash TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS followups(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,contact TEXT NOT NULL,due INTEGER NOT NULL,status TEXT NOT NULL,buildhash TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,contact TEXT NOT NULL,body TEXT NOT NULL,created INTEGER NOT NULL);
 `);
 const columns=db.prepare('PRAGMA table_info(drafts)').all().map(c=>c.name);
 if(!columns.includes('kind'))db.exec("ALTER TABLE drafts ADD COLUMN kind TEXT NOT NULL DEFAULT 'inquiry'");
 if(!columns.includes('buildhash')){
  db.exec("ALTER TABLE drafts ADD COLUMN buildhash TEXT NOT NULL DEFAULT ''; UPDATE drafts SET status='superseded-build' WHERE status='awaiting-approval'; UPDATE workspaces SET tests=NULL,accepted=NULL;");
 }
}
export function workspace(db,id){const row=db.prepare('SELECT * FROM workspaces WHERE id=?').get(id);if(!row)throw new Error('Workspace not found.');return {...row,profile:JSON.parse(row.profile),build:row.build?JSON.parse(row.build):null,tests:row.tests?JSON.parse(row.tests):null,accepted:row.accepted?JSON.parse(row.accepted):null};}
export function saveProfile(db,id,raw){
 const current=workspace(db,id),profile=cleanProfile(raw),changed=profileHash(current.profile)!==profileHash(profile);
 db.prepare('UPDATE workspaces SET profile=?,tests=?,accepted=?,build=? WHERE id=?').run(JSON.stringify(profile),changed?null:current.tests?JSON.stringify(current.tests):null,changed?null:current.accepted?JSON.stringify(current.accepted):null,changed&&current.build?JSON.stringify({...current.build,status:'needs-rebuild'}):current.build?JSON.stringify(current.build):null,id);
 if(changed)db.prepare("UPDATE followups SET status='paused-config-change' WHERE workspace=? AND status='queued'").run(id);
 return profile;
}
export function requireBuilt(db,id){const w=workspace(db,id);if(!w.build||w.build.hash!==profileHash(w.profile)||w.build.status==='needs-rebuild')throw new Error('Build this configuration before running it.');return w;}
export function receiveInquiry(db,id,{eventId,email,name='Test prospect',message='Tell me about your offering.'},now=Date.now()){
 const w=requireBuilt(db,id);
 if(!w.build.systems.some(s=>s.status==='sandbox-ready'))throw new Error('This selection has a build plan only. Choose the email/CRM foundation for executable sandbox tests.');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||String(email).length>254)throw new Error('Enter a valid test email address.');
 if(!eventId||eventId.length>160)throw new Error('An event identifier is required.');
 const duplicate=db.prepare('SELECT id FROM events WHERE workspace=? AND eventkey=?').get(id,eventId);
 if(duplicate)return {duplicate:true,eventId};
 const contactId=db.prepare('SELECT id FROM contacts WHERE workspace=? AND email=?').get(id,email)?.id||randomUUID();
 db.prepare('INSERT OR IGNORE INTO contacts(id,workspace,email,name,created) VALUES(?,?,?,?,?)').run(contactId,id,email,String(name).slice(0,160),now);
 const body=`Hi ${String(name).slice(0,160)},\n\nThanks for contacting ${w.profile.business}. Here is the business information approved for this sandbox:\n\n${w.profile.offering}\n\nYour question: ${String(message).slice(0,2000)}\n\nA team member will review this draft before it is added to the sandbox outbox.\n\n${w.profile.business}`;
 const draftId=randomUUID();
 db.exec('BEGIN IMMEDIATE');try{
  db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?)').run(randomUUID(),id,eventId,'inquiry',JSON.stringify({email,name,message}),now);
  db.prepare('INSERT INTO drafts(id,workspace,contact,body,status,created,kind,buildhash) VALUES(?,?,?,?,?,?,?,?)').run(draftId,id,contactId,body,'awaiting-approval',now,'inquiry',w.build.hash);
  db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
 return {duplicate:false,eventId,contactId,draftId,body,source:'deterministic-approved-business-template',externalDelivery:false};
}
export function approveDraft(db,id,draftId,now=Date.now()){
 const w=requireBuilt(db,id),draft=db.prepare('SELECT * FROM drafts WHERE workspace=? AND id=?').get(id,draftId);
 if(!draft)throw new Error('Draft not found in your workspace.');
 if(draft.buildhash!==w.build.hash)throw new Error('This draft belongs to an older configuration. Create a new inquiry for the current build.');
 if(draft.status!=='awaiting-approval')return {alreadyProcessed:true};
 const currentContact=db.prepare('SELECT * FROM contacts WHERE workspace=? AND id=?').get(id,draft.contact);
 if(draft.kind==='followup'&&currentContact.replied){db.prepare("UPDATE drafts SET status='stopped-on-reply' WHERE workspace=? AND id=?").run(id,draftId);return {stoppedOnReply:true,externalDelivery:false};}
 db.exec('BEGIN IMMEDIATE');try{
  db.prepare('INSERT INTO outbox VALUES(?,?,?,?,?)').run(randomUUID(),id,draft.contact,draft.body,now);
  db.prepare("UPDATE drafts SET status='sandbox-delivered' WHERE workspace=? AND id=?").run(id,draftId);
  const contact=db.prepare('SELECT * FROM contacts WHERE workspace=? AND id=?').get(id,draft.contact);
  if(!contact.replied&&w.profile.selected.includes('Email Follow-Up')&&draft.kind!=='followup')db.prepare('INSERT INTO followups VALUES(?,?,?,?,?,?,?)').run(randomUUID(),id,draft.contact,now+w.build.rules.followupDelaySeconds*1000,'queued',w.build.hash,now);
  db.exec('COMMIT');
 }catch(err){db.exec('ROLLBACK');throw err;}
 return {sandboxDelivered:true,externalDelivery:false};
}
export function recordReply(db,id,contactId,now=Date.now()){
 if(!db.prepare('SELECT id FROM contacts WHERE workspace=? AND id=?').get(id,contactId))throw new Error('Contact not found in your workspace.');
 db.prepare('UPDATE contacts SET replied=1 WHERE workspace=? AND id=?').run(id,contactId);
 db.prepare("UPDATE followups SET status='stopped-on-reply' WHERE workspace=? AND contact=? AND status='queued'").run(id,contactId);
 db.prepare("UPDATE drafts SET status='stopped-on-reply' WHERE workspace=? AND contact=? AND kind='followup' AND status='awaiting-approval'").run(id,contactId);
 db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?)').run(randomUUID(),id,randomUUID(),'reply',JSON.stringify({contactId}),now);
 return {stopped:true};
}
export function processDue(db,now=Date.now(),onlyWorkspace=null,onlyContacts=null){
 const candidates=onlyWorkspace?db.prepare("SELECT * FROM followups WHERE status='queued' AND due<=? AND workspace=?").all(now,onlyWorkspace):db.prepare("SELECT * FROM followups WHERE status='queued' AND due<=?").all(now);
 const rows=onlyContacts?candidates.filter(row=>onlyContacts.includes(row.contact)):candidates;
 let created=0;
 for(const row of rows){
  const w=workspace(db,row.workspace),contact=db.prepare('SELECT * FROM contacts WHERE workspace=? AND id=?').get(row.workspace,row.contact);
  if(!w.build||w.build.hash!==row.buildhash||w.build.hash!==profileHash(w.profile)){db.prepare("UPDATE followups SET status='paused-config-change' WHERE id=?").run(row.id);continue;}
  if(contact.replied){db.prepare("UPDATE followups SET status='stopped-on-reply' WHERE id=?").run(row.id);continue;}
  db.exec('BEGIN IMMEDIATE');try{
   db.prepare('INSERT INTO drafts(id,workspace,contact,body,status,created,kind,buildhash) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(),row.workspace,row.contact,`Follow-up for ${contact.name}\n\nFollowing up on your inquiry to ${w.profile.business}. A staff member must review this sandbox draft before delivery.`, 'awaiting-approval',now,'followup',w.build.hash);
   db.prepare("UPDATE followups SET status='draft-created' WHERE id=?").run(row.id);db.exec('COMMIT');created++;
  }catch(err){db.exec('ROLLBACK');throw err;}
 }
 return {created};
}
export function runAcceptanceTests(db,id,now=Date.now()){
 const w=requireBuilt(db,id),checks=[];
 if(!['Email Assistant','Email Follow-Up','CRM'].every(name=>w.profile.selected.includes(name)))throw new Error('The current executable acceptance suite covers Email Assistant, Email Follow-Up and CRM together. Add these three modules to test that foundation. Other builders remain planned.');
 const email=`acceptance-${randomUUID()}@example.test`,eventId=randomUUID(),first=receiveInquiry(db,id,{eventId,email,name:'Acceptance test prospect',message:'Please tell me about your offering.'},now);
 const countBefore=db.prepare('SELECT count(*) AS n FROM outbox WHERE workspace=? AND contact=?').get(id,first.contactId).n;
 checks.push({name:'Draft remains behind approval',passed:countBefore===0,evidence:`Draft ${first.draftId}; sandbox outbox records before approval: ${countBefore}.`});
 const repeat=receiveInquiry(db,id,{eventId,email},now);
 const duplicateCount=db.prepare('SELECT count(*) AS n FROM drafts WHERE workspace=? AND contact=?').get(id,first.contactId).n;
 checks.push({name:'Duplicate event creates one draft',passed:repeat.duplicate&&duplicateCount===1,evidence:`Replayed event ${eventId}; draft count ${duplicateCount}.`});
 approveDraft(db,id,first.draftId,now);
 const sent=db.prepare('SELECT count(*) AS n FROM outbox WHERE workspace=? AND contact=?').get(id,first.contactId).n;
 approveDraft(db,id,first.draftId,now);
 const sentAgain=db.prepare('SELECT count(*) AS n FROM outbox WHERE workspace=? AND contact=?').get(id,first.contactId).n;
 checks.push({name:'Approved sandbox delivery is idempotent',passed:sent===1&&sentAgain===1,evidence:`Outbox records after approval and repeated approval: ${sent}, ${sentAgain}. No email sent.`});
 recordReply(db,id,first.contactId,now+1000);processDue(db,now+120000,id,[first.contactId]);
 const afterReply=db.prepare('SELECT count(*) AS n FROM drafts WHERE workspace=? AND contact=?').get(id,first.contactId).n;
 checks.push({name:'A reply stops the follow-up',passed:afterReply===1,evidence:`Contact ${first.contactId} replied; draft count after advancing test clock: ${afterReply}.`});
 const second=receiveInquiry(db,id,{eventId:randomUUID(),email:`no-reply-${randomUUID()}@example.test`,name:'No-reply test prospect'},now);
 approveDraft(db,id,second.draftId,now);processDue(db,now+120000,id,[second.contactId]);processDue(db,now+120000,id,[second.contactId]);
 const followupCount=db.prepare('SELECT count(*) AS n FROM drafts WHERE workspace=? AND contact=?').get(id,second.contactId).n;
 checks.push({name:'Due follow-up creates one approval draft',passed:followupCount===2,evidence:`Contact ${second.contactId}; total initial/follow-up drafts after two scheduler passes: ${followupCount}.`});
 const report={id:randomUUID(),buildId:w.build.id,hash:w.build.hash,environment:'sandbox',createdAt:new Date().toISOString(),clock:'Controlled test clock advanced by two minutes; not a wall-clock uptime test.',checks,passed:checks.every(c=>c.passed),manualCriteria:w.profile.criteria,manualCriteriaVerified:false,externalAccountsVerified:false};
 db.prepare('UPDATE workspaces SET tests=?,accepted=NULL WHERE id=?').run(JSON.stringify(report),id);return report;
}
