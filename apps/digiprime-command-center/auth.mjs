import {initializeBilling,billingSnapshot,createCheckout,createBillingPortal,applyBillingEvent,refreshSubscription} from './billing.mjs';
import {operationalHealth,configureHealthAlerts,recordOperationalHealth,notifyOperationalFailures} from './health-notifications.mjs';
import {recaptchaAccount,verifyRecaptchaAssessment} from './recaptcha-assessment.mjs';
import {initializeMembers,lookupMember,manageMembers} from './member-directory.mjs';
import {googleConfigured,verifyGoogleCredential,googleCookie} from './google-auth.mjs';
// Passwordless, invitation-only identity gate. Never log codes, tokens or provider responses.
const HOUR=3600000,MINUTE=60000;
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const output=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});
const encode=new TextEncoder();
const token=()=>{const bytes=crypto.getRandomValues(new Uint8Array(32));return Buffer.from(bytes).toString('base64url');};
async function digest(value){return Buffer.from(await crypto.subtle.digest('SHA-256',encode.encode(value))).toString('hex');}
async function hmacKey(secret){return crypto.subtle.importKey('raw',encode.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
function members(env){try{const list=JSON.parse(env.MEMBER_ACCESS_DIRECTORY||'[]');return Array.isArray(list)?list:[];}catch{return [];}}
function member(env,email){return members(env).find(row=>row.email?.toLowerCase()===email&&row.enabled===true&&Array.isArray(row.services)&&row.services.every(s=>['command-center','dental'].includes(s)));}
function captchaSettings(env){const provider=env.AUTH_CAPTCHA_PROVIDER||'turnstile';if(provider==='recaptcha-enterprise')return {provider,name:'Google reCAPTCHA',site:env.RECAPTCHA_SITE_KEY,secret:recaptchaAccount(env)?'configured-private-service-account':null,invalid:/^6LeIxAcT/};if(provider==='recaptcha-v2')return {provider,name:'Google reCAPTCHA',site:env.RECAPTCHA_SITE_KEY,secret:env.RECAPTCHA_SECRET_KEY,invalid:/^6LeIxAcT/};if(provider==='turnstile')return {provider,name:'Cloudflare Turnstile',site:env.TURNSTILE_SITE_KEY,secret:env.TURNSTILE_SECRET_KEY,invalid:/^[123]x0{8}/};return {provider,invalid:/.*/};}
export function authConfigured(env){const c=captchaSettings(env);return !!(env.SESSION_SECRET?.length>=32&&c.site&&c.secret?.length>=16&&!c.invalid.test(c.site)&&!c.invalid.test(c.secret)&&env.BREVO_API_KEY?.length>=16&&env.AUTH_SENDER_EMAIL&&members(env).length);}
export function authConfig(env){const c=captchaSettings(env),ready=authConfigured(env);return {memberSignInEnabled:ready,captchaProvider:c.name||'Unavailable',widgetProvider:c.provider,siteKey:ready?c.site:null,status:ready?'email_code_sign_in':'security_setup_required',google:{enabled:googleConfigured(env)&&members(env).length>0,clientId:googleConfigured(env)&&members(env).length>0?env.GOOGLE_SIGN_IN_CLIENT_ID:null}};}
export function accessCookie(value,clear=false){return `__Host-dp_access=${value}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${clear?0:28800}`;}
export function accessToken(request){return (request.headers.get('Cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('__Host-dp_access='))?.slice(17)||'';}
export async function verifiedIdentity(env,request){
 if(!env.AUTH_GATE)return {authenticated:false};
 const response=await env.AUTH_GATE.getByName('identity-v1').fetch('https://auth/identity',{method:'POST',body:JSON.stringify({token:accessToken(request)})});
 if(!response.ok)return {authenticated:false};return response.json();
}
export class AuthGate{
 constructor(ctx,env){this.ctx=ctx;this.env=env;ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS auth_codes(id TEXT PRIMARY KEY,email TEXT NOT NULL,emailhash TEXT NOT NULL,codehash TEXT NOT NULL,expires INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,used INTEGER NOT NULL DEFAULT 0,delivered INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS auth_sessions(hash TEXT PRIMARY KEY,account TEXT NOT NULL,email TEXT NOT NULL,expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS auth_accounts(email TEXT PRIMARY KEY,id TEXT NOT NULL); CREATE TABLE IF NOT EXISTS auth_limits(bucket TEXT PRIMARY KEY,n INTEGER NOT NULL,expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS captcha_uses(hash TEXT PRIMARY KEY,expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS auth_requests(id TEXT PRIMARY KEY,challenge TEXT NOT NULL,expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS auth_profiles(account TEXT PRIMARY KEY,onboarded INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS auth_google(id TEXT PRIMARY KEY,noncehash TEXT NOT NULL,bindinghash TEXT NOT NULL,expires INTEGER NOT NULL,used INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS auth_links(provider TEXT NOT NULL,subject TEXT NOT NULL,email TEXT NOT NULL,PRIMARY KEY(provider,subject))');initializeMembers(this);initializeBilling(this);}
 member(email){return this.env.PLATFORM_MEMBERS_ENABLED==='true'?lookupMember(this,email):member(this.env,email);}
 rows(sql,...values){return this.ctx.storage.sql.exec(sql,...values).toArray();}
 sql(sql,...values){return this.ctx.storage.sql.exec(sql,...values);}
 cleanup(){const now=Date.now();for(const table of ['auth_codes','auth_sessions','auth_limits','captcha_uses','auth_requests','auth_google'])this.sql(`DELETE FROM ${table} WHERE expires < ?`,now);}
 async schedule(){const times=['auth_codes','auth_sessions','auth_limits','captcha_uses','auth_requests','auth_google'].map(table=>this.rows(`SELECT min(expires) AS next FROM ${table}`)[0]?.next).filter(Number.isFinite);if(times.length)await this.ctx.storage.setAlarm(Math.max(Date.now()+1000,Math.min(...times)));}
 async alarm(){this.cleanup();await this.schedule();}
 limit(key,max,period){const row=this.rows('SELECT * FROM auth_limits WHERE bucket=?',key)[0],now=Date.now();if(row&&row.expires>now){if(row.n>=max)throw fail('Too many sign-in attempts. Please try again later.',429);this.sql('UPDATE auth_limits SET n=n+1 WHERE bucket=?',key);}else this.sql('INSERT OR REPLACE INTO auth_limits VALUES(?,?,?)',key,1,now+period);}
 async captcha(value,ip){
  if(typeof value!=='string'||!value||value.length>2048)throw fail('Complete the security check before continuing.',403);
  const hash=await digest(value);
  this.ctx.storage.transactionSync(()=>{if(this.rows('SELECT hash FROM captcha_uses WHERE hash=?',hash)[0])throw fail('That security check was already used. Please complete a new one.',403);this.sql('INSERT INTO captcha_uses VALUES(?,?)',hash,Date.now()+10*MINUTE);});
  await this.schedule();
  let result;
  const settings=captchaSettings(this.env);if(settings.provider==='recaptcha-enterprise'){this.ctx.storage.transactionSync(()=>this.limit('captcha-month:'+new Date().toISOString().slice(0,7),8000,32*24*HOUR));let valid;try{valid=await verifyRecaptchaAssessment(this.env,value,ip);}catch{throw fail('The security check is unavailable. Please try again later.',503);}if(!valid)throw fail('The security check expired or was rejected. Please try a new check.',403);return;}const google=settings.provider==='recaptcha-v2',payload={secret:settings.secret,response:value,remoteip:ip};
  try{const response=await fetch(google?'https://www.google.com/recaptcha/api/siteverify':'https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':google?'application/x-www-form-urlencoded':'application/json'},body:google?new URLSearchParams(payload).toString():JSON.stringify(payload),signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error();result=await response.json();}catch{throw fail('The security check is unavailable. Please try again later.',503);}
  const age=Date.now()-Date.parse(result.challenge_ts),providerError=Boolean(result.error||result.message||result['error-codes']?.length),wrongType=google?(result.score!==undefined||result.action!==undefined):result.action!=='login';
  if(result.success!==true||providerError||result.hostname!=='app.digiprime.ai'||wrongType||!Number.isFinite(age)||age< -60000||age>(google?2:5)*MINUTE)throw fail('The security check expired or was rejected. Please try a new check.',403);
 }
 async fetch(request){try{
  const route=new URL(request.url).pathname,data=await request.json();this.cleanup();
  if(route==='/identity'){
   if(typeof data.token!=='string'||!/^[\w-]{43}$/.test(data.token))return output({authenticated:false});
   const row=this.rows('SELECT * FROM auth_sessions WHERE hash=? AND expires>?',await digest(data.token),Date.now())[0],approved=row?this.member(row.email):null;
   return output(row&&approved?{authenticated:true,accountId:row.account,email:row.email,services:approved.services,role:approved.role||'member',persistent:approved.persistent===true,workspaceId:approved.workspaceId||row.account,workspaceServices:approved.workspaceServices||approved.services,billing:approved.billing||'pending',onboardingComplete:this.rows('SELECT onboarded FROM auth_profiles WHERE account=?',row.account)[0]?.onboarded===1,expires:row.expires}:{authenticated:false});
  }
  if(route==='/billing/webhook'){const result=applyBillingEvent(this,data.event),workspace=data.event.data.object.metadata?.workspace;if(workspace&&this.rows('SELECT subscription FROM subscription_accounts WHERE workspace=?',workspace)[0]?.subscription)await refreshSubscription(this,{workspaceId:workspace});return output(result);}
  if(route.startsWith('/billing/')){const session=typeof data.token==='string'?this.rows('SELECT * FROM auth_sessions WHERE hash=? AND expires>?',await digest(data.token),Date.now())[0]:null,actor=session?this.member(session.email):null;if(!actor?.persistent||!['owner','manager'].includes(actor.role))throw fail('A signed-in workspace manager must manage subscriptions.',403);if(route==='/billing/state')return output(billingSnapshot(this,actor));if(route==='/billing/checkout')return output(await createCheckout(this,actor));if(route==='/billing/portal')return output(await createBillingPortal(this,actor));if(route==='/billing/refresh')return output(await refreshSubscription(this,actor));throw fail('Payment endpoint not found.',404);}
  if(route==='/workspace/adopt'){const session=typeof data.token==='string'?this.rows('SELECT * FROM auth_sessions WHERE hash=? AND expires>?',await digest(data.token),Date.now())[0]:null,actor=session?this.member(session.email):null;if(!actor?.persistent||!['owner','manager'].includes(actor.role)||!/^[\w-]{36}$/.test(String(data.workspaceId||'')))throw fail('Workspace adoption is unavailable.',403);const assigned=this.rows('SELECT email FROM member_directory WHERE workspace=?',actor.workspaceId);if(assigned.length!==1||this.rows('SELECT email FROM member_directory WHERE workspace=? AND email!=?',data.workspaceId,actor.email).length)throw fail('Shared workspace assignments cannot be replaced.',403);this.sql('UPDATE member_directory SET workspace=?,updated=? WHERE email=?',data.workspaceId,Date.now(),actor.email);return output({ok:true});}
  if(route==='/admin/members'){const row=typeof data.token==='string'&&/^[\w-]{43}$/.test(data.token)?this.rows('SELECT * FROM auth_sessions WHERE hash=? AND expires>?',await digest(data.token),Date.now())[0]:null;const actor=row?this.member(row.email):null;if(!actor)throw fail('Sign in again before continuing.',401);if(data.action==='alerts.configure')return output(configureHealthAlerts(this,actor,data));const result=manageMembers(this,actor,data);return output(data.action==='list'?{...result,operations:operationalHealth(this)}:result);}
  if(route==='/ops/authorize-action'){const row=this.rows('SELECT email FROM auth_accounts WHERE id=?',String(data.actor||''))[0],actor=row?this.member(row.email):null;return output({allowed:!!(actor?.persistent&&actor.workspaceId===data.workspace&&['owner','manager'].includes(actor.role)&&actor.services.includes('command-center'))});}
  if(route==='/ops/workspace-state'){recordOperationalHealth(this,data);return output({ok:true});}
  if(route==='/ops/tick'){this.sql('CREATE TABLE IF NOT EXISTS platform_health(key TEXT PRIMARY KEY,value TEXT NOT NULL)');this.sql('INSERT OR REPLACE INTO platform_health VALUES(?,?)','lastCheck',JSON.stringify({at:Date.now(),assetReady:data.assetReady===true,googleReady:data.googleReady===true}));await notifyOperationalFailures(this,{assetReady:data.assetReady===true});return output({ok:true,checkedAt:Date.now()});}
  if(route==='/complete-onboarding'){const row=typeof data.token==='string'&&/^[\w-]{43}$/.test(data.token)?this.rows('SELECT * FROM auth_sessions WHERE hash=? AND expires>?',await digest(data.token),Date.now())[0]:null;if(!row||!this.member(row.email))throw fail('Sign in again before continuing.',401);this.sql('INSERT OR REPLACE INTO auth_profiles(account,onboarded) VALUES(?,1)',row.account);return output({ok:true});}
  if(route==='/logout'){if(typeof data.token==='string')this.sql('DELETE FROM auth_sessions WHERE hash=?',await digest(data.token));return output({ok:true});}
  if(['/google/start','/google/verify'].includes(route)){
   if(!googleConfigured(this.env)||!members(this.env).length)throw fail('Google sign-in is not configured yet. Use another available sign-in method.',503);
   const ip=request.headers.get('X-Login-IP');if(!ip)throw fail('Sign-in protection is unavailable.',503);const ipHash=await digest(ip);this.ctx.storage.transactionSync(()=>this.limit('google-attempt:'+ipHash,20,HOUR));
   if(route==='/google/start'){
    const nonce=token(),binding=token(),id=crypto.randomUUID();this.sql('INSERT INTO auth_google(id,noncehash,bindinghash,expires) VALUES(?,?,?,?)',id,await digest(nonce),await digest(binding),Date.now()+5*MINUTE);await this.schedule();return output({ok:true,challengeId:id,nonce},200,{'Set-Cookie':googleCookie(binding)});
   }
   const id=String(data.challengeId||''),binding=String(data.binding||'');if(!/^[\w-]{36}$/.test(id)||!/^[\w-]{43}$/.test(binding))throw fail('Restart Google sign-in from this browser.',403);
   const challenge=this.rows('SELECT * FROM auth_google WHERE id=? AND expires>? AND used=0',id,Date.now())[0];if(!challenge||challenge.bindinghash!==await digest(binding))throw fail('Google sign-in expired. Please start again.',403);
   let provider;try{provider=await verifyGoogleCredential(data.credential,this.env.GOOGLE_SIGN_IN_CLIENT_ID);}catch{throw fail('Google could not verify this account. Try again or use email-code sign-in.',403);}
   if(challenge.noncehash!==await digest(provider.nonce))throw fail('Google sign-in could not be matched to this browser. Please start again.',403);
   const approved=this.member(provider.email);if(!approved)throw fail('This Google account does not have workspace access. Use your invited email or request access.',403);
   const raw=token(),hash=await digest(raw),expires=Date.now()+8*HOUR;
   this.ctx.storage.transactionSync(()=>{
    const fresh=this.rows('SELECT * FROM auth_google WHERE id=? AND expires>? AND used=0',id,Date.now())[0];if(!fresh)throw fail('Google sign-in was already used or expired. Please start again.',403);
    const linked=this.rows('SELECT email FROM auth_links WHERE provider=? AND subject=?','google',provider.subject)[0];if(linked&&linked.email!==provider.email)throw fail('Your Google account details changed. Contact DigiPrime to review access.',403);
    this.sql('UPDATE auth_google SET used=1 WHERE id=?',id);this.sql('INSERT OR IGNORE INTO auth_links VALUES(?,?,?)','google',provider.subject,provider.email);
    let account=this.rows('SELECT id FROM auth_accounts WHERE email=?',provider.email)[0];if(!account){account={id:crypto.randomUUID()};this.sql('INSERT INTO auth_accounts VALUES(?,?)',provider.email,account.id);}this.sql('INSERT INTO auth_sessions VALUES(?,?,?,?)',hash,account.id,provider.email,expires);
   });await this.schedule();const response=output({ok:true},200,{'Set-Cookie':accessCookie(raw)});response.headers.append('Set-Cookie',googleCookie('',true));return response;
  }
  if(!authConfigured(this.env))throw fail('Secure sign-in is not configured yet. Access remains locked.',503);
  if(!['/request-code','/verify-code'].includes(route))throw fail('Not found.',404);
  const ip=String(request.headers.get('X-Login-IP')||'');if(!ip)throw fail('Sign-in protection is unavailable.',503);
  const ipHash=await digest(ip);this.ctx.storage.transactionSync(()=>this.limit('attempt:'+ipHash,20,HOUR));
  await this.captcha(data.captchaToken,ip);
  if(route==='/request-code'){
   const email=String(data.email||'').trim().toLowerCase(),rid=String(data.requestId||'');
   if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[\w-]{8,80}$/.test(rid))throw fail('Enter your invited business email and try again.');
   const emailHash=await digest(email),requestKey=emailHash+':'+rid,prior=this.rows('SELECT challenge FROM auth_requests WHERE id=?',requestKey)[0];
   if(prior)return output({ok:true,challengeId:prior.challenge,message:'If this email has access, a sign-in code is on its way.'});
   let value;do{value=crypto.getRandomValues(new Uint32Array(1))[0];}while(value>=4294000000);const code=String(value%1000000).padStart(6,'0'),id=crypto.randomUUID();
   const codehash=Buffer.from(await crypto.subtle.sign('HMAC',await hmacKey(this.env.SESSION_SECRET),encode.encode(id+':'+emailHash+':'+code))).toString('base64url');
   this.ctx.storage.transactionSync(()=>{this.limit('mail-ip:'+ipHash,5,HOUR);this.limit('mail:'+emailHash,3,HOUR);this.limit('cooldown:'+emailHash,1,MINUTE);if(this.member(email))this.limit('mail-global',100,24*HOUR);this.sql('UPDATE auth_codes SET used=1 WHERE emailhash=?',emailHash);this.sql('INSERT INTO auth_codes(id,email,emailhash,codehash,expires) VALUES(?,?,?,?,?)',id,email,emailHash,codehash,Date.now()+10*MINUTE);this.sql('INSERT INTO auth_requests VALUES(?,?,?)',requestKey,id,Date.now()+10*MINUTE);});
   await this.schedule();
   if(this.member(email)){
    try{const response=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':this.env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({sender:{email:this.env.AUTH_SENDER_EMAIL,name:'DigiPrime'},to:[{email}],subject:'Your DigiPrime sign-in code',textContent:`Your DigiPrime sign-in code is ${code}. It expires in 10 minutes and can be used once. Never share this code. If you did not request it, ignore this email.`,tags:['digiprime-auth']}),signal:AbortSignal.timeout(15000)});if(response.status!==201)throw new Error();this.sql('UPDATE auth_codes SET delivered=1 WHERE id=?',id);}catch{this.sql('UPDATE auth_codes SET used=1 WHERE id=?',id);throw fail('We could not confirm code delivery. Please wait before requesting another code.',503);}
   }
   return output({ok:true,challengeId:id,message:'If this email has access, a sign-in code is on its way.'});
  }
  const id=String(data.challengeId||''),code=String(data.code||'');if(!/^[\w-]{36}$/.test(id)||!/^\d{6}$/.test(code))throw fail('Enter the six-digit code from your email.');
  const row=this.ctx.storage.transactionSync(()=>{const value=this.rows('SELECT * FROM auth_codes WHERE id=?',id)[0];if(!value||value.used||!value.delivered||value.expires<Date.now()||value.attempts>=5)throw fail('The code is invalid or expired. Request a new code.',403);this.sql('UPDATE auth_codes SET attempts=attempts+1 WHERE id=?',id);return value;});
  const valid=await crypto.subtle.verify('HMAC',await hmacKey(this.env.SESSION_SECRET),Buffer.from(row.codehash,'base64url'),encode.encode(id+':'+row.emailhash+':'+code));
  const approved=this.member(row.email);if(!valid||!approved)throw fail('The code is invalid or expired. Request a new code.',403);
  const raw=token(),hash=await digest(raw),expires=Date.now()+8*HOUR;
  this.ctx.storage.transactionSync(()=>{const fresh=this.rows('SELECT * FROM auth_codes WHERE id=?',id)[0];if(!fresh||fresh.used||fresh.expires<Date.now()||fresh.attempts>5)throw fail('The code is invalid or expired. Request a new code.',403);this.sql('UPDATE auth_codes SET used=1 WHERE id=?',id);let account=this.rows('SELECT id FROM auth_accounts WHERE email=?',row.email)[0];if(!account){account={id:crypto.randomUUID()};this.sql('INSERT INTO auth_accounts VALUES(?,?)',row.email,account.id);}this.sql('INSERT INTO auth_sessions VALUES(?,?,?,?)',hash,account.id,row.email,expires);});
  await this.schedule();return output({ok:true},200,{'Set-Cookie':accessCookie(raw)});
 }catch(e){return output({error:e.status?e.message:'Sign-in could not be completed. Please try again later.'},e.status||503);}}
}
