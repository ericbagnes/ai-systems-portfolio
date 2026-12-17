import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {generateKeyPair,exportJWK,SignJWT,createLocalJWKSet} from 'jose';
import {verifyGoogleCredential,googleConfigured,googleBinding} from './google-auth.mjs';
import {AuthGate,accessToken} from './auth.mjs';
import worker from './cloud-worker.mjs';
const key=await generateKeyPair('RS256'),jwk={...await exportJWK(key.publicKey),kid:'fixture-google-key',use:'sig',alg:'RS256'},localKeys=createLocalJWKSet({keys:[jwk]}),clientId='123456789-fixture.apps.googleusercontent.com';
const nonce=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
async function credential(n,changes={},privateKey=key.privateKey){const now=Math.floor(Date.now()/1000);return new SignJWT({iss:'https://accounts.google.com',aud:clientId,sub:'fixture-owner-subject',iat:now,exp:now+3600,email:'owner@example.test',email_verified:true,hd:'example.test',nonce:n,...changes}).setProtectedHeader({alg:'RS256',kid:jwk.kid}).sign(privateKey);}
function fixture(){const db=new DatabaseSync(':memory:');const storage={sql:{exec(sql,...values){if((sql.match(/\bUNION\b/gi)||[]).length>=5)throw new Error('too many terms in compound SELECT: SQLITE_ERROR');if(sql.split(';').filter(x=>x.trim()).length>1){db.exec(sql);return {toArray:()=>[]};}const statement=db.prepare(sql),rows=statement.columns().length?statement.all(...values):(statement.run(...values),[]);return {toArray:()=>rows};}},transactionSync(fn){db.exec('BEGIN');try{const out=fn();db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}},async setAlarm(){}};const env={SESSION_SECRET:'fixture-only-long-placeholder-session-secret',GOOGLE_SIGN_IN_CLIENT_ID:clientId,MEMBER_ACCESS_DIRECTORY:JSON.stringify([{email:'owner@example.test',enabled:true,services:['command-center','dental']}])};return {gate:new AuthGate({storage},env),env,db};}
const call=(gate,route,data={})=>gate.fetch(new Request('https://auth'+route,{method:'POST',headers:{'X-Login-IP':'192.0.2.1'},body:JSON.stringify(data)}));
async function start(gate){const response=await call(gate,'/google/start');assert.equal(response.status,200);return {...await response.json(),binding:googleBinding(new Request('https://app.digiprime.ai',{headers:{cookie:response.headers.get('set-cookie')}}))};}
function certificates(t){const original=globalThis.fetch;globalThis.fetch=async url=>{assert.equal(url,'https://www.googleapis.com/oauth2/v3/certs');return Response.json({keys:[jwk]},{headers:{'Cache-Control':'public, max-age=3600'}});};t.after(()=>{globalThis.fetch=original;});}
test('Google identity requires valid signature, audience, issuer, expiry and verified authoritative email',async()=>{
 const n=nonce();assert.equal((await verifyGoogleCredential(await credential(n),clientId,localKeys)).email,'owner@example.test');
 for(const changes of [{iss:'https://attacker.example'},{aud:'other.apps.googleusercontent.com'},{exp:1},{iat:Math.floor(Date.now()/1000)+300},{email_verified:false},{nonce:'short'},{hd:undefined},{email:'owner@different.test',hd:'example.test'}])await assert.rejects(()=>credential(n,changes).then(jwt=>verifyGoogleCredential(jwt,clientId,localKeys)));
 const other=await generateKeyPair('RS256');await assert.rejects(()=>credential(n,{},other.privateKey).then(jwt=>verifyGoogleCredential(jwt,clientId,localKeys)));
 assert.equal((await verifyGoogleCredential(await credential(n,{email:'owner@gmail.com',hd:undefined}),clientId,localKeys)).email,'owner@gmail.com');
 assert.equal(googleConfigured({SESSION_SECRET:'x'.repeat(32),GOOGLE_SIGN_IN_CLIENT_ID:clientId}),true);assert.equal(googleConfigured({SESSION_SECRET:'short',GOOGLE_SIGN_IN_CLIENT_ID:clientId}),false);
});
test('Google login binds browser and nonce, issues the same assigned identity, and rejects replay',async t=>{
 certificates(t);const {gate,env}=fixture(),challenge=await start(gate);const jwt=await credential(challenge.nonce);
 assert.equal((await call(gate,'/google/verify',{...challenge,binding:nonce(),credential:jwt})).status,403);
 const response=await call(gate,'/google/verify',{...challenge,credential:jwt});assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
 const cookies=response.headers.getSetCookie();assert.equal(cookies.length,2);const session=cookies.find(c=>c.startsWith('__Host-dp_access='));assert.ok(session.includes('HttpOnly'));const token=accessToken(new Request('https://app.digiprime.ai',{headers:{cookie:session}}));const identity=await (await call(gate,'/identity',{token})).json();assert.equal(identity.authenticated,true);assert.deepEqual(identity.services,['command-center','dental']);
 assert.equal((await call(gate,'/google/verify',{...challenge,credential:jwt})).status,403);env.MEMBER_ACCESS_DIRECTORY='[]';assert.equal((await (await call(gate,'/identity',{token})).json()).authenticated,false);
});
test('Google nonce mismatch, expired challenge and uninvited accounts do not create sessions',async t=>{
 certificates(t);const {gate,db}=fixture(),challenge=await start(gate);
 assert.equal((await call(gate,'/google/verify',{...challenge,credential:await credential(nonce())})).status,403);
 assert.equal((await call(gate,'/google/verify',{...challenge,credential:await credential(challenge.nonce,{email:'other@example.test',sub:'other'})})).status,403);
 db.prepare('UPDATE auth_google SET expires=0').run();assert.equal((await call(gate,'/google/verify',{...challenge,credential:await credential(challenge.nonce)})).status,403);assert.equal(db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n,0);
});
test('concurrent Google verification consumes a challenge exactly once',async t=>{
 certificates(t);const {gate,db}=fixture(),challenge=await start(gate),jwt=await credential(challenge.nonce);const responses=await Promise.all([call(gate,'/google/verify',{...challenge,credential:jwt}),call(gate,'/google/verify',{...challenge,credential:jwt})]);assert.deepEqual(responses.map(r=>r.status).sort(),[200,403]);assert.equal(db.prepare('SELECT count(*) AS n FROM auth_sessions').get().n,1);
});
test('missing Google configuration cannot start authentication',async()=>{const {gate,env}=fixture();delete env.GOOGLE_SIGN_IN_CLIENT_ID;assert.equal((await call(gate,'/google/start')).status,503);});

test('Worker preserves both Google cookies, trusts only its browser binding and resolves identity',async t=>{
 certificates(t);const {gate,env}=fixture();env.DEMO_RATE_LIMITER={limit:async()=>({success:true})};env.AUTH_GATE={getByName:()=>({fetch:(url,options)=>gate.fetch(new Request(url,options))})};
 const api=(path,data,cookie='')=>worker.fetch(new Request('https://app.digiprime.ai/api/'+path,{method:data?'POST':'GET',headers:{Cookie:cookie,Origin:'https://app.digiprime.ai','X-CC-Request':'1','Content-Type':'application/json','cf-connecting-ip':'192.0.2.1'},...(data?{body:JSON.stringify(data)}:{})}),env);
 const started=await api('auth/google/start',{});assert.equal(started.status,200);const challenge=await started.json(),bindingCookie=started.headers.getSetCookie()[0].split(';')[0],jwt=await credential(challenge.nonce);
 const forged=await api('auth/google/verify',{challengeId:challenge.challengeId,credential:jwt,binding:bindingCookie.split('=')[1]});assert.equal(forged.status,403);
 const verified=await api('auth/google/verify',{challengeId:challenge.challengeId,credential:jwt},bindingCookie);assert.equal(verified.status,200);const cookies=verified.headers.getSetCookie();assert.equal(cookies.length,2);const session=cookies.find(c=>c.startsWith('__Host-dp_access='));assert.ok(session);assert.ok(cookies.find(c=>c.startsWith('__Host-dp_google=')&&c.includes('Max-Age=0')));
 const me=await (await api('me',undefined,session.split(';')[0])).json();assert.equal(me.identityVerified,true);assert.deepEqual(me.assignedServices,['command-center','dental']);
});
