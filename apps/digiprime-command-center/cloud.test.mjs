import {authorize} from './access.mjs';
import {AuthGate} from './auth.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker,{DemoWorkspace,DemoQuota,signSession,verifySession} from './cloud-worker.mjs';
function storage(){const db=new DatabaseSync(':memory:');let alarm;return {sql:{exec(sql,...args){if(sql.trim().split(';').filter(s=>s.trim()).length>1){db.exec(sql);return {toArray:()=>[]};}const st=db.prepare(sql);const rows=st.columns().length?st.all(...args):(st.run(...args),[]);return {toArray:()=>rows};}},transactionSync(fn){db.exec('BEGIN');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}},async setAlarm(value){alarm=value;},get alarm(){return alarm;},async deleteAll(){db.exec("DELETE FROM workspaces; DELETE FROM meta; DELETE FROM contacts; DELETE FROM messages;");}};}
function environment(){const objects=new Map(),quota=new DemoQuota({storage:storage()}),env={SESSION_SECRET:'test-only-placeholder-session-secret-32',GROQ_API_KEY:'test-only-placeholder-key',DEMO_RATE_LIMITER:{limit:async()=>({success:true})},ASSETS:{fetch:async()=>new Response('asset')}};env.AUTH_GATE={getByName:()=>({fetch:async url=>Response.json(new URL(url).pathname==='/identity'?{authenticated:true,accountId:'fixture-account',services:['command-center','dental']}:{ok:true})})};env.DEMO_QUOTA={getByName:()=>({fetch:(url,opts)=>quota.fetch(new Request(url,opts))})};env.DEMO_WORKSPACE={getByName:id=>{if(!objects.has(id))objects.set(id,new DemoWorkspace({storage:storage()},env));return {fetch:(url,opts)=>objects.get(id).fetch(new Request(url,opts))};}};return env;}
async function call(env,route,{cookie='',csrf='',data,origin='https://app.digiprime.ai'}={}){return worker.fetch(new Request('https://app.digiprime.ai/api/'+route,{method:data?'POST':'GET',headers:{cookie,origin,'x-cc-request':'1','x-csrf-token':csrf,'Content-Type':'application/json','cf-connecting-ip':'192.0.2.10'},...(data?{body:JSON.stringify(data)}:{})}),env);}
async function session(env){const res=await call(env,'session',{data:{action:'demo'}});assert.equal(res.status,200);const cookie=res.headers.get('set-cookie').split(';')[0];const state=await (await call(env,'me',{cookie})).json();assert.equal(state.authenticated,true);return {cookie,csrf:state.csrf,state};}
test('cloud signed sessions reject tampering and expiration',async()=>{const id=crypto.randomUUID(),token=await signSession(id,Date.now()+60000,'placeholder');assert.equal((await verifySession(token,'placeholder')).id,id);assert.equal(await verifySession(token+'x','placeholder'),null);assert.equal(await verifySession(await signSession(id,Date.now()-1,'placeholder'),'placeholder'),null);});
test('cloud demo builds and tests isolated records, requires CSRF and invalidates logout',async()=>{const env=environment(),a=await session(env),b=await session(env);for(const route of ['session','profile','build','tests','approve','reply','accept','logout'])assert.equal((await call(env,route,a)).status,405);assert.equal((await call(env,'profile',{cookie:a.cookie,data:{profile:{}}})).status,403);assert.equal((await call(env,'profile',{...a,origin:'https://evil.invalid',data:{profile:{}}})).status,403);let profile={...a.state.profile,business:'Fictional Studio',industry:'Photography',systemName:'Studio Operations',audience:'Online retailers',offering:'Photography quotes after project review.',outcome:'Review inquiry drafts and follow up once.',criteria:'Approval, deduplication and stop on reply.',selected:['Email Assistant','Email Follow-Up','CRM']};assert.equal((await call(env,'profile',{...a,data:{profile}})).status,200);const build=await (await call(env,'build',{...a,data:{}})).json();assert.equal(build.build.status,'built');const checks=await (await call(env,'tests',{...a,data:{}})).json();assert.equal(checks.tests.passed,true);assert.equal(checks.tests.checks.length,5);assert.ok(checks.outbox.length);const other=await (await call(env,'me',b)).json();assert.equal(other.contacts.length,0);assert.equal(other.profile.business,'');assert.equal((await call(env,'activate',{...a,data:{}})).status,403);assert.equal((await call(env,'logout',{...a,data:{}})).status,200);assert.equal((await (await call(env,'me',a)).json()).authenticated,false);});
test('cloud free chat sends actual state, replays once and caps visitor calls',async()=>{const env=environment(),a=await session(env),original=globalThis.fetch;let count=0;globalThis.fetch=async(url,opts)=>{count++;assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');const payload=JSON.parse(opts.body);assert.equal(payload.model,'openai/gpt-oss-120b');assert.match(payload.messages[0].content,/Actual sandbox records/);return Response.json({choices:[{message:{content:'Start with your business profile.'}}],usage:{prompt_tokens:100,completion_tokens:10}});};try{const rid=crypto.randomUUID();let res=await call(env,'chat',{...a,data:{requestId:rid,message:'Explain how customer segmentation works'}});assert.equal(res.status,200);assert.equal((await res.json()).ai.status,'verified');res=await call(env,'chat',{...a,data:{requestId:rid,message:'Explain how customer segmentation works'}});assert.equal(res.status,200);assert.equal(count,1);for(let i=1;i<12;i++)assert.equal((await call(env,'chat',{...a,data:{requestId:crypto.randomUUID(),message:'Next?'}})).status,200);assert.equal((await call(env,'chat',{...a,data:{requestId:crypto.randomUUID(),message:'Next?'}})).status,429);assert.equal(count,12);}finally{globalThis.fetch=original;}});
test('quota holds atomic token reservations and refuses overload',async()=>{const quota=new DemoQuota({storage:storage()});for(let i=0;i<7;i++)assert.equal((await quota.fetch(new Request('https://quota/chat',{method:'POST',headers:{'X-Reserve-Tokens':'20000'}}))).status,200);assert.equal((await quota.fetch(new Request('https://quota/chat',{method:'POST',headers:{'X-Reserve-Tokens':'20000'}}))).status,429);});

test('guided journey builds and checks automatically, preserves acceptance and prepares a real handoff',async()=>{
 const env=environment(),a=await session(env),b=await session(env);const profile={...a.state.profile,business:'Journey Studio',industry:'Photography',systemName:'Journey Operations',audience:'Retailers',offering:'Photography quotes after review.',outcome:'Prepare approved replies and follow up once.',criteria:'Approval and stop on reply.',selected:['Email Assistant','Email Follow-Up','CRM']};
 assert.equal((await call(env,'profile',{...a,data:{profile}})).status,200);
 const rid=crypto.randomUUID(),buildResponse=await call(env,'journey',{...a,data:{action:'build-check',requestId:rid}});assert.equal(buildResponse.status,200);const built=await buildResponse.json();assert.equal(built.tests.passed,true);assert.equal(built.journey.phase,'review');assert.equal(built.tests.checks.length,5);
 const replay=await (await call(env,'journey',{...a,data:{action:'build-check',requestId:rid}})).json();assert.equal(replay.build.id,built.build.id);assert.equal(replay.reply.replayed,true);
 const accepted=await (await call(env,'chat',{...a,data:{message:'This matches my outcome',requestId:crypto.randomUUID()}})).json();assert.equal(accepted.journey.phase,'working');assert.equal(accepted.ai.messagesUsed,0);
 const status=await (await call(env,'chat',{...a,data:{message:'I accepted. What is the next step? There is no Start Onboarding button.',requestId:crypto.randomUUID()}})).json();assert.equal(status.journey.phase,'working');assert.match(status.reply.message,/accepted/);assert.doesNotMatch(status.reply.message,/Start Onboarding|Help \/ Support|accept.*again/);
 const handoff=await (await call(env,'journey',{...a,data:{action:'prepare-handoff',requestId:crypto.randomUUID()}})).json();assert.equal(handoff.journey.handoff.systemName,'Journey Operations');assert.equal(handoff.journey.handoff.externalDelivery,false);
 const other=await (await call(env,'me',b)).json();assert.equal(other.journey.handoff,null);assert.equal(other.journey.phase,'business');
 assert.equal((await call(env,'journey',{cookie:a.cookie,data:{action:'sample-inquiry',requestId:crypto.randomUUID()}})).status,403);
 await call(env,'profile',{...a,data:{profile:{...profile,offering:'Changed approved information.'}}});const stale=await (await call(env,'me',a)).json();assert.equal(stale.journey.phase,'ready');assert.equal(stale.journey.handoff,null);
 assert.equal((await call(env,'journey',{...a,data:{action:'prepare-handoff',requestId:crypto.randomUUID()}})).status,400);
});

test('IAM keeps visitor identity server-owned and denies member/admin operations',async()=>{
 const env=environment();const response=await call(env,'session',{data:{action:'demo',role:'admin',workspace:'victim'}});assert.equal(response.status,200);const cookie=response.headers.get('set-cookie').split(';')[0],state=await (await call(env,'me',{cookie})).json(),visitor={cookie,csrf:state.csrf};
 assert.equal(state.access.role,'visitor');assert.equal(state.access.productionAccess,false);assert.equal(state.access.memberSignInEnabled,false);assert.equal(state.access.mfaEnforced,false);assert.ok(!state.access.permissions.includes('production.activate'));
 await call(env,'profile',{...visitor,data:{profile:{...state.profile,business:'Role test',role:'admin',permissions:['production.activate']},role:'admin'}});const updated=await (await call(env,'me',visitor)).json();assert.equal(updated.access.role,'visitor');assert.equal(updated.profile.role,undefined);
 for(const route of ['admin','members','roles','keys','integrations/connect','activate'])assert.equal((await call(env,route,{...visitor,data:{role:'admin'}})).status,403);
 assert.equal((await call(env,'journey',{...visitor,data:{action:'promote-admin',requestId:crypto.randomUUID()}})).status,403);
 const other=await session(env);const crossed=await env.DEMO_WORKSPACE.getByName(state.workspaceId).fetch('https://workspace/api/me',{headers:{'X-CC-Workspace':other.state.workspaceId,'X-CC-Identity':'fixture-account','X-CC-Services':'[\"command-center\",\"dental\"]'}});assert.equal(crossed.status,403);
 const spoofed=await worker.fetch(new Request('https://app.digiprime.ai/api/me',{headers:{cookie,'cf-connecting-ip':'192.0.2.10','x-cc-workspace':other.state.workspaceId,'x-role':'admin'}}),env);assert.equal((await spoofed.json()).workspaceId,state.workspaceId);
});
test('IAM denies unassigned roles and enforces read-only grants',()=>{
 assert.equal(authorize({workspace:'test',role:'viewer'},'/api/me','GET'),'workspace.read');
 for(const role of ['viewer','admin','member','unassigned'])assert.throws(()=>authorize({workspace:'test',role},'/api/profile','POST'),/cannot access/);
 assert.throws(()=>authorize({workspace:'test',role:'visitor'},'/api/unknown','POST'),/no access/);
});
test('login fails closed without rate protection, trusted IP or a strong signing secret',async()=>{
 const env=environment();delete env.DEMO_RATE_LIMITER;assert.equal((await call(env,'session',{data:{action:'demo'}})).status,503);
 const secure=environment();secure.SESSION_SECRET='short';assert.equal((await call(secure,'session',{data:{action:'demo'}})).status,503);
 assert.equal((await worker.fetch(new Request('https://app.digiprime.ai/api/me'),environment())).status,503);
 const limited=environment();limited.DEMO_RATE_LIMITER.limit=async()=>({success:false});assert.equal((await call(limited,'session',{data:{action:'demo'}})).status,429);
 const denied=await worker.fetch(new Request('https://evil.workers.dev/api/me',{headers:{'cf-connecting-ip':'192.0.2.10'}}),environment());assert.equal(denied.status,403);
});
test('HTTP, wrong body types and malformed objects cannot create sessions',async()=>{
 const env=environment();assert.equal((await worker.fetch(new Request('http://app.digiprime.ai/api/me'),env)).status,403);
 const redirect=await worker.fetch(new Request('http://app.digiprime.ai/'),env);assert.equal(redirect.status,308);assert.equal(redirect.headers.get('location'),'https://app.digiprime.ai/');
 const headers={'Origin':'https://app.digiprime.ai','X-CC-Request':'1','cf-connecting-ip':'192.0.2.10','Content-Type':'text/plain'};
 assert.equal((await worker.fetch(new Request('https://app.digiprime.ai/api/session',{method:'POST',headers,body:'{}'}),env)).status,415);
 headers['Content-Type']='application/json';assert.equal((await worker.fetch(new Request('https://app.digiprime.ai/api/session',{method:'POST',headers,body:'null'}),env)).status,400);
});

test('dental CRM persists per-visitor records, prevents duplicate writes and rejects cross-workspace IDs',async()=>{
 const env=environment(),a=await session(env),b=await session(env);
 const write=(who,action,extra={},rid=crypto.randomUUID())=>call(env,'dental/action',{...who,data:{action,requestId:rid,...extra}});
 assert.equal((await call(env,'dental')).status,401);
 assert.equal((await write(a,'initialize')).status,400);
 const rid=crypto.randomUUID(),first=await (await write(a,'initialize',{fictionalOnly:true},rid)).json();
 assert.equal(first.dental.contacts.length,6);assert.equal(first.dental.externalDelivery,false);
 const replay=await (await write(a,'initialize',{fictionalOnly:true},rid)).json();assert.equal(replay.replayed,true);assert.deepEqual(replay.dental.contacts,first.dental.contacts);
 assert.equal((await write(a,'initialize',{fictionalOnly:false},rid)).status,400);
 assert.equal((await call(env,'dental',b)).status,200);assert.equal((await (await call(env,'dental',b)).json()).dental.initialized,false);
 await write(b,'initialize',{fictionalOnly:true});
 assert.equal((await write(b,'contact-update',{contactId:first.dental.contacts[0].id,stage:'Closed'})).status,400);
 assert.equal((await call(env,'dental/action',{cookie:a.cookie,data:{action:'initialize',fictionalOnly:true,requestId:crypto.randomUUID()}})).status,403);
 assert.equal((await write(a,'contact-add',{name:'Fictional Quinn',email:'real@example.com'})).status,400);
 const addId=crypto.randomUUID(),record={name:'Fictional Quinn',email:'quinn@example.test',interest:'General inquiry'};
 const added=await (await write(a,'contact-add',record,addId)).json();await write(a,'contact-add',record,addId);
 assert.equal((await (await call(env,'dental',a)).json()).dental.contacts.length,7);
 assert.equal((await write(a,'contact-add',record)).status,400);
 const contact=added.dental.contacts.find(c=>c.email===record.email);
 await write(a,'contact-update',{contactId:contact.id,stage:'Contacted',notes:'Fictional scheduling note.'});
 const saved=(await (await call(env,'dental',a)).json()).dental.contacts.find(c=>c.id===contact.id);assert.equal(saved.stage,'Contacted');assert.equal(saved.notes,'Fictional scheduling note.');
 assert.equal((await write(a,'production-connect')).status,400);
 await call(env,'logout',{...a,data:{}});assert.equal((await call(env,'dental',a)).status,401);
});

test('dental appointment conflicts, request confirmation and reminder approval never deliver externally',async()=>{
 const env=environment(),a=await session(env),write=(action,extra={})=>call(env,'dental/action',{...a,data:{action,requestId:crypto.randomUUID(),...extra}});
 let state=(await (await write('initialize',{fictionalOnly:true})).json()).dental;
 const occupied=state.appointments[0],request={contactId:state.contacts[3].id,date:occupied.date,time:occupied.time,provider:occupied.provider,type:'Fictional visit'};
 assert.equal((await write('appointment-add',request)).status,400);
 assert.equal((await write('appointment-add',{...request,date:'2026-02-30'})).status,400);
 assert.equal((await write('appointment-add',{...request,time:'19:00'})).status,400);
 state=(await (await write('appointment-add',{...request,time:'11:30'})).json()).dental;
 const appt=state.appointments.at(-1);assert.equal(appt.status,'Requested');
 state=(await (await write('appointment-status',{appointmentId:appt.id,status:'Confirmed'})).json()).dental;assert.equal(state.contacts.find(c=>c.id===appt.contactId).stage,'Booked');
 state=(await (await write('draft-reminder',{contactId:appt.contactId})).json()).dental;const draft=state.drafts[0];assert.equal(draft.status,'Awaiting approval');assert.match(draft.text,/fictional preview/);
 assert.equal((await write('draft-reminder',{contactId:appt.contactId})).status,400);
 state=(await (await write('draft-review',{draftId:draft.id,status:'Approved in demo'})).json()).dental;assert.equal(state.externalDelivery,false);assert.equal(state.drafts[0].status,'Approved in demo');
 assert.equal((await write('draft-review',{draftId:draft.id,status:'Approved in demo'})).status,400);
 const guide=(await (await write('assistant',{message:'Send the reminders to all patients now'})).json()).reply;assert.match(guide,/never sent/);
 await write('clinic-save',{name:'Fictional Harbor Dental',systemName:'Harbor desk',timezone:'Asia/Manila'});
 assert.equal((await (await call(env,'dental',a)).json()).dental.clinic.timezone,'Asia/Manila');
 assert.equal((await write('clinic-save',{name:'Test',systemName:'Test',timezone:'wrong/timezone'})).status,400);
});

test('dental reminders target a specific appointment and cancellation invalidates its pending draft',async()=>{
 const env=environment(),a=await session(env),write=(action,extra={})=>call(env,'dental/action',{...a,data:{action,requestId:crypto.randomUUID(),...extra}});
 let state=(await (await write('initialize',{fictionalOnly:true})).json()).dental;
 const first=state.appointments[0],contactId=first.contactId;
 state=(await (await write('appointment-add',{contactId,date:first.date,time:'13:30',provider:'Dr. Chen'})).json()).dental;
 const second=state.appointments.at(-1);
 assert.equal((await write('draft-reminder',{contactId})).status,400);
 state=(await (await write('draft-reminder',{contactId,appointmentId:second.id})).json()).dental;const draft=state.drafts[0];assert.equal(draft.appointmentId,second.id);assert.match(draft.text,/13:30/);
 state=(await (await write('appointment-status',{appointmentId:second.id,status:'Cancelled'})).json()).dental;
 assert.equal(state.drafts[0].status,'Cancelled with appointment');assert.equal(state.contacts.find(c=>c.id===contactId).stage,'Booked');
 assert.equal((await write('draft-review',{draftId:draft.id,status:'Approved in demo'})).status,400);
 assert.equal((await write('draft-reminder',{contactId,appointmentId:second.id})).status,400);
 state=(await (await write('draft-reminder',{contactId,appointmentId:first.id})).json()).dental;assert.equal(state.drafts[0].appointmentId,first.id);
});

test('single-service preview assignments reject cross-service APIs and client privilege escalation',async()=>{
 const env=environment();
 const response=await call(env,'session',{data:{action:'demo',preset:'dental',services:['dental','command-center'],role:'member'}});
 assert.equal(response.status,200);const cookie=response.headers.get('set-cookie').split(';')[0],state=await (await call(env,'me',{cookie})).json(),a={cookie,csrf:state.csrf};
 assert.deepEqual(state.portal.services.map(s=>s.id),['dental']);assert.equal(state.portal.defaultPath,'/dental/');assert.equal(state.portal.subscriptionVerified,false);assert.equal(state.profile,undefined);
 for(const route of ['profile','build','tests','inquiry','chat','journey'])assert.equal((await call(env,route,{...a,data:{profile:{business:'Forged'},message:'Hi',action:'build-check',requestId:crypto.randomUUID()}})).status,403);
 assert.equal((await call(env,'workspace/select',{...a,data:{service:'command-center'}})).status,403);
 const selected=await (await call(env,'workspace/select',{...a,data:{service:'dental',path:'https://evil.invalid',services:['command-center']}})).json();assert.equal(selected.path,'/dental/');
 await call(env,'session',{...a,data:{action:'demo',preset:'multi'}});assert.deepEqual((await (await call(env,'services',a)).json()).portal.services.map(s=>s.id),['dental']);
 assert.equal((await call(env,'workspace/select',{cookie,data:{service:'dental'}})).status,403);
 const c=await call(env,'session',{data:{action:'demo',preset:'command-center'}}),cc=c.headers.get('set-cookie').split(';')[0],cs=await (await call(env,'me',{cookie:cc})).json();
 assert.equal((await call(env,'dental',{cookie:cc})).status,403);assert.equal((await call(env,'dental/action',{cookie:cc,csrf:cs.csrf,data:{action:'initialize',fictionalOnly:true,requestId:crypto.randomUUID()}})).status,403);
});

test('multi-service hub preserves assignment and active workspace; upcoming services are never granted',async()=>{
 const env=environment(),a=await session(env);
 let portal=(await (await call(env,'services',a)).json()).portal;assert.equal(portal.services.length,2);assert.equal(portal.defaultPath,null);assert.ok(portal.upcoming.every(s=>s.ready===false&&s.path===null));
 await call(env,'workspace/select',{...a,data:{service:'dental'}});portal=(await (await call(env,'services',a)).json()).portal;assert.equal(portal.activeService,'dental');
 await call(env,'dental/action',{...a,data:{action:'initialize',fictionalOnly:true,requestId:crypto.randomUUID()}});
 await call(env,'dental/action',{...a,data:{action:'clinic-save',name:'Fictional Birch Dental',systemName:'Birch desk',timezone:'America/New_York',requestId:crypto.randomUUID()}});
 assert.equal((await (await call(env,'services',a)).json()).portal.companyName,'Fictional Birch Dental');
 for(const service of ['security','commerce','admin','__proto__','https://evil.invalid'])assert.equal((await call(env,'workspace/select',{...a,data:{service}})).status,403);
 assert.equal((await call(env,'session',{data:{action:'demo',preset:'__proto__'}})).status,400);
 const config=await (await call(env,'auth/config')).json();assert.equal(config.memberSignInEnabled,false);assert.equal(config.status,'security_setup_required');
 await call(env,'logout',{...a,data:{}});assert.equal((await call(env,'services',a)).status,401);
});

test('anonymous users cannot bypass sign-in through API, workspace links or forged cookies',async()=>{
 const env=environment();env.AUTH_GATE={getByName:()=>({fetch:async()=>Response.json({authenticated:false})})};
 const me=await (await call(env,'me')).json();assert.equal(me.identityVerified,false);
 for(const route of ['session','profile','dental/action'])assert.equal((await call(env,route,{cookie:'__Host-dp_access=forged',data:{action:'demo'}})).status,401);
 for(const path of ['/dental/','/dental/index.html','/command-center/']){const res=await worker.fetch(new Request('https://app.digiprime.ai'+path),env);assert.equal(res.status,303);assert.equal(res.headers.get('location'),'/');}
 delete env.AUTH_GATE;assert.equal((await call(env,'session',{data:{action:'demo'}})).status,401);
});
test('a verified new identity recovers safely from a different account workspace cookie',async()=>{
 const env=environment(),a=await session(env);
 env.AUTH_GATE={getByName:()=>({fetch:async()=>Response.json({authenticated:true,accountId:'different-account',services:['dental']})})};
 const me=await (await call(env,'me',a)).json();assert.equal(me.authenticated,false);assert.equal(me.identityVerified,true);assert.deepEqual(me.assignedServices,['dental']);assert.equal(me.contacts,undefined);
 assert.equal((await call(env,'session',{...a,data:{action:'demo',preset:'multi'}})).status,403);
 const response=await call(env,'session',{...a,data:{action:'demo',preset:'dental'}});assert.equal(response.status,200);const cookie=response.headers.get('set-cookie').split(';')[0];const state=await (await call(env,'me',{cookie})).json();assert.equal(state.authenticated,true);assert.notEqual(state.workspaceId,a.state.workspaceId);
});

test('real identity gate integrates OTP, owner grants, first-use state and logout with the Worker',async()=>{
 const env=environment();Object.assign(env,{TURNSTILE_SITE_KEY:'fixture-site',TURNSTILE_SECRET_KEY:'fixture-captcha-placeholder',BREVO_API_KEY:'fixture-email-placeholder',AUTH_SENDER_EMAIL:'sender@example.test',MEMBER_ACCESS_DIRECTORY:JSON.stringify([{email:'owner@example.test',enabled:true,services:['command-center','dental']}])});
 const gate=new AuthGate({storage:storage()},env);env.AUTH_GATE={getByName:()=>({fetch:(url,opts)=>gate.fetch(new Request(url,opts))})};const original=globalThis.fetch;let code;
 globalThis.fetch=async(url,opts)=>{if(url.includes('siteverify'))return Response.json({success:true,hostname:'app.digiprime.ai',action:'login',challenge_ts:new Date().toISOString()});code=JSON.parse(opts.body).textContent.match(/code is (\d{6})/)[1];return Response.json({},{status:201});};
 try{const requested=await call(env,'auth/request-code',{data:{email:'owner@example.test',requestId:crypto.randomUUID(),captchaToken:crypto.randomUUID()}});assert.equal(requested.status,200);const challengeId=(await requested.json()).challengeId;
 const verified=await call(env,'auth/verify-code',{data:{challengeId,code,captchaToken:crypto.randomUUID()}});assert.equal(verified.status,200);const identityCookie=verified.headers.get('set-cookie').split(';')[0];
 let me=await (await call(env,'me',{cookie:identityCookie})).json();assert.equal(me.identityVerified,true);assert.equal(me.onboardingComplete,false);assert.deepEqual(me.assignedServices,['command-center','dental']);
 const created=await call(env,'session',{cookie:identityCookie,data:{action:'demo',preset:'multi'}});assert.equal(created.status,200);const cookie=identityCookie+'; '+created.headers.get('set-cookie').split(';')[0];
 me=await (await call(env,'me',{cookie})).json();assert.equal(me.authenticated,true);assert.equal(me.onboardingComplete,false);
 assert.equal((await call(env,'auth/complete-onboarding',{cookie,origin:'https://evil.example',data:{}})).status,403);
 assert.equal((await call(env,'auth/complete-onboarding',{cookie,data:{}})).status,200);assert.equal((await (await call(env,'me',{cookie})).json()).onboardingComplete,true);
 for(const service of ['command-center','dental'])assert.equal((await call(env,'workspace/select',{cookie,csrf:me.csrf,data:{service}})).status,200);
 assert.equal((await call(env,'auth/logout',{cookie,data:{}})).status,200);assert.equal((await (await call(env,'me',{cookie})).json()).identityVerified,false);
 }finally{globalThis.fetch=original;}
});

test('sign-in policy permits Google stylesheet without unrestricted inline code or wildcard sources',async()=>{
 const response=await worker.fetch(new Request('https://app.digiprime.ai/'),environment());assert.equal(response.status,200);const csp=response.headers.get('Content-Security-Policy'),styles=csp.split(';').map(s=>s.trim()).find(s=>s.startsWith('style-src '));assert.equal(styles,"style-src 'self' https://accounts.google.com/gsi/style");assert.ok(csp.includes('script-src \'self\' https://accounts.google.com/gsi/client'));assert.ok(!csp.includes('unsafe-inline'));assert.ok(!csp.includes('unsafe-eval'));
});
test('each sign-in document authorizes only its own Google style nonce and preserves the source template',async()=>{
 const {readFile}=await import('node:fs/promises'),html=await readFile(new URL('./public/index.html',import.meta.url),'utf8'),env=environment();env.ASSETS={fetch:async()=>new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','ETag':'fixture','Content-Length':String(Buffer.byteLength(html))}})};
 const seen=[];
 for(let i=0;i<2;i++){const response=await worker.fetch(new Request('https://app.digiprime.ai/'),env),body=await response.text(),nonce=body.match(/<meta name="dp-style-nonce" content="([A-Za-z0-9+/]{32})">/)?.[1];assert.ok(nonce);seen.push(nonce);assert.equal(body.replace(nonce,'__DP_STYLE_NONCE__'),html);const policy=response.headers.get('Content-Security-Policy');assert.ok(policy.includes("style-src 'self' 'nonce-"+nonce+"' https://accounts.google.com/gsi/style"));assert.ok(!policy.includes('unsafe-inline'));assert.ok(!policy.includes('unsafe-eval'));assert.equal(response.headers.get('ETag'),null);assert.equal(response.headers.get('Content-Length'),null);}
 assert.notEqual(seen[0],seen[1]);
});

test('Google gradient logo clipping is allowed by its exact style hash without arbitrary inline styles',async()=>{
 const {readFile}=await import('node:fs/promises'),style=await readFile(new URL('./fixtures/google-logo-clip-style.txt',import.meta.url),'utf8'),digest=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(style))).toString('base64');const response=await worker.fetch(new Request('https://app.digiprime.ai/'),environment()),csp=response.headers.get('Content-Security-Policy'),attributes=csp.split(';').map(s=>s.trim()).find(s=>s.startsWith('style-src-attr '));assert.equal(attributes,"style-src-attr 'unsafe-hashes' 'sha256-"+digest+"'");assert.ok(!csp.includes('unsafe-inline'));assert.ok(style.startsWith('clip-path: path('));
});
