import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {initialState} from './public/setup.js';
import {initializeSchema,buildConfiguration,saveProfile,workspace,receiveInquiry,approveDraft,recordReply,processDue,runAcceptanceTests} from './engine.mjs';
import {createApi} from './api.mjs';
const profile={...initialState(),business:'Example Business',industry:'Services',systemName:'Example Operations',audience:'Business owners',offering:'Workflow assessment, price by quote.',outcome:'Prepare accurate replies for review.',criteria:'No sending without approval; stop follow-up on reply.'};
function fixture(){const db=new DatabaseSync(':memory:');initializeSchema(db);const id=randomUUID();db.prepare('INSERT INTO workspaces VALUES(?,?,?,?,?,?)').run(id,JSON.stringify(profile),JSON.stringify(buildConfiguration(profile)),null,null,Date.now());return {db,id};}
test('acceptance executes actual isolated records and changing requirements invalidates evidence',()=>{
 const {db,id}=fixture();try{const report=runAcceptanceTests(db,id);assert.equal(report.passed,true);assert.equal(report.checks.length,5);assert.equal(db.prepare('SELECT count(*) AS n FROM outbox WHERE workspace=?').get(id).n,2);assert.equal(workspace(db,id).tests.hash,workspace(db,id).build.hash);saveProfile(db,id,{...profile,outcome:'A different approved outcome'});assert.equal(workspace(db,id).tests,null);assert.equal(workspace(db,id).accepted,null);assert.equal(workspace(db,id).build.status,'needs-rebuild');assert.throws(()=>receiveInquiry(db,id,{eventId:'new',email:'test@example.test'}),/Build this configuration/);}finally{db.close();}
});
test('no blind delivery, replay duplication or repeat follow-up creation',()=>{
 const {db,id}=fixture();try{const first=receiveInquiry(db,id,{eventId:'event-one',email:'test@example.test'});assert.equal(db.prepare('SELECT count(*) AS n FROM outbox').get().n,0);assert.equal(receiveInquiry(db,id,{eventId:'event-one',email:'test@example.test'}).duplicate,true);approveDraft(db,id,first.draftId,1000);processDue(db,62000,id);processDue(db,63000,id);assert.equal(db.prepare('SELECT count(*) AS n FROM drafts').get().n,2);assert.equal(db.prepare('SELECT count(*) AS n FROM outbox').get().n,1);recordReply(db,id,first.contactId);assert.equal(db.prepare('SELECT replied FROM contacts WHERE id=?').get(first.contactId).replied,1);}finally{db.close();}
});
test('stale drafts cannot be approved under rebuilt product information',()=>{
 const {db,id}=fixture();try{const draft=receiveInquiry(db,id,{eventId:'before-edit',email:'old@example.test'});saveProfile(db,id,{...profile,offering:'Updated product information'});const build=buildConfiguration(workspace(db,id).profile);db.prepare('UPDATE workspaces SET build=? WHERE id=?').run(JSON.stringify(build),id);assert.throws(()=>approveDraft(db,id,draft.draftId),/older configuration/);assert.equal(db.prepare('SELECT count(*) AS n FROM outbox').get().n,0);}finally{db.close();}
});
test('acceptance controlled clock does not advance member-created follow-ups',()=>{
 const {db,id}=fixture();try{const now=Date.now(),member=receiveInquiry(db,id,{eventId:'member-event',email:'member@example.test'},now);approveDraft(db,id,member.draftId,now);runAcceptanceTests(db,id,now);assert.equal(db.prepare('SELECT status FROM followups WHERE workspace=? AND contact=?').get(id,member.contactId).status,'queued');assert.equal(db.prepare('SELECT count(*) AS n FROM drafts WHERE workspace=? AND contact=?').get(id,member.contactId).n,1);}finally{db.close();}
});
test('reply cancels a follow-up already drafted but awaiting approval',()=>{
 const {db,id}=fixture();try{const first=receiveInquiry(db,id,{eventId:'reply-after-draft',email:'reply@example.test'});approveDraft(db,id,first.draftId,1000);processDue(db,62000,id);const followup=db.prepare("SELECT id FROM drafts WHERE kind='followup'").get();recordReply(db,id,first.contactId);assert.equal(db.prepare('SELECT status FROM drafts WHERE id=?').get(followup.id).status,'stopped-on-reply');approveDraft(db,id,followup.id);assert.equal(db.prepare('SELECT count(*) AS n FROM outbox').get().n,1);}finally{db.close();}
});
const req=(cookie='',csrf='')=>({method:'POST',headers:{cookie,'x-csrf-token':csrf},socket:{remoteAddress:'test'}});
async function member(api){const result=await api.handle('/api/session',req(),{action:'demo'});const cookie=result.headers['Set-Cookie'].split(';')[0];const me=(await api.handle('/api/me',{...req(cookie),method:'GET'})).body;return {cookie,csrf:me.csrf,id:me.workspaceId,request:req(cookie,me.csrf)};}
test('sessions isolate profiles, contacts, drafts and acceptance; CSRF required',async()=>{
 const api=createApi({database:':memory:'});try{const a=await member(api),b=await member(api);await api.handle('/api/profile',a.request,{profile});await api.handle('/api/build',a.request,{});await api.handle('/api/tests',a.request,{});const ma=(await api.handle('/api/me',{...a.request,method:'GET'})).body,mb=(await api.handle('/api/me',{...b.request,method:'GET'})).body;assert.equal(ma.tests.passed,true);assert.equal(mb.build,null);assert.equal(mb.contacts.length,0);await assert.rejects(api.handle('/api/approve',b.request,{draftId:ma.drafts[0].id}),/Build this configuration/);await assert.rejects(api.handle('/api/profile',req(a.cookie),{profile}),/Refresh your session/);await assert.rejects(api.handle('/api/accept',a.request,{buildId:'wrong',accepted:true}),/Run passing checks/);await api.handle('/api/accept',a.request,{buildId:ma.build.id,accepted:true});await assert.rejects(api.handle('/api/activate',a.request,{}),/cannot access member, admin or production/);}finally{api.close();}
});
test('AI refuses unfunded work before calling provider',async()=>{
 let calls=0;const api=createApi({database:':memory:',apiKey:'test-key',globalBudgetMicros:1,fetchImpl:async()=>{calls++;}});try{const a=await member(api);await assert.rejects(api.handle('/api/chat',a.request,{message:'Help with setup',requestId:randomUUID()}),/allowance/);assert.equal(calls,0);assert.equal(api.spend(),0);}finally{api.close();}
});
test('AI reserves concurrent work, bills actual usage, replays idempotently and hides provider keys',async()=>{
 let release,calls=0;const gate=new Promise(r=>release=r);const api=createApi({database:':memory:',apiKey:'test-secret-key',fetchImpl:async()=>{calls++;await gate;return {ok:true,json:async()=>({content:[{type:'text',text:'Start with your business profile.'}],usage:{input_tokens:100,output_tokens:20}})};}});
 try{const a=await member(api),requestId=randomUUID(),first=api.handle('/api/chat',a.request,{message:'Guide me',requestId});assert.ok(api.spend()>0);await assert.rejects(api.handle('/api/chat',a.request,{message:'Another',requestId:randomUUID()}),/Wait for/);release();const response=await first;assert.equal(api.spend(),600);const replay=await api.handle('/api/chat',a.request,{message:'Guide me',requestId});assert.equal(replay.body.reply.replayed,true);assert.equal(calls,1);assert.equal(JSON.stringify(response).includes('test-secret-key'),false);}finally{release();api.close();}
});
test('ambiguous provider failure retains reservation rather than refunding unknown spend',async()=>{
 const api=createApi({database:':memory:',apiKey:'test-key',fetchImpl:async()=>{throw new Error('timeout');}});try{const a=await member(api);await assert.rejects(api.handle('/api/chat',a.request,{message:'Guide me',requestId:randomUUID()}),/reserved allowance/);assert.ok(api.spend()>0);assert.equal(api.db.prepare('SELECT status FROM usage').get().status,'unreconciled');}finally{api.close();}
});
