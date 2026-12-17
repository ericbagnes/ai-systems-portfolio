// Private membership records. Only the configured owner may manage access.
const allowedServices=new Set(['command-center','dental']);
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
export function normalizeMemberEmail(value){const email=String(value||'').trim().toLowerCase();if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))throw fail('Enter a valid member email.');return email;}
export function initializeMembers(gate){
 gate.sql('CREATE TABLE IF NOT EXISTS member_directory(email TEXT PRIMARY KEY,enabled INTEGER NOT NULL,services TEXT NOT NULL,role TEXT NOT NULL,workspace TEXT NOT NULL,billing TEXT NOT NULL,updated INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS platform_health(key TEXT PRIMARY KEY,value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS member_audit(id TEXT PRIMARY KEY,actor TEXT NOT NULL,operation TEXT NOT NULL,target TEXT NOT NULL,created INTEGER NOT NULL)');
 let seeds=[];try{seeds=JSON.parse(gate.env.MEMBER_ACCESS_DIRECTORY||'[]');}catch{}
 for(const row of Array.isArray(seeds)?seeds:[]){let email;try{email=normalizeMemberEmail(row.email);}catch{continue;}if(!Array.isArray(row.services)||!row.services.every(s=>allowedServices.has(s)))continue;const prior=gate.rows('SELECT id FROM auth_accounts WHERE email=?',email)[0];gate.sql('INSERT OR IGNORE INTO member_directory VALUES(?,?,?,?,?,?,?)',email,row.enabled===true?1:0,JSON.stringify([...new Set(row.services)]),email===gate.env.OWNER_EMAIL?'owner':'member',prior?.id||crypto.randomUUID(),'pending',Date.now());}
 if(gate.env.OWNER_EMAIL){const email=normalizeMemberEmail(gate.env.OWNER_EMAIL);const configured=(Array.isArray(seeds)?seeds:[]).find(r=>r.email?.toLowerCase()===email&&r.enabled===true);if(configured)gate.sql("UPDATE member_directory SET role='owner',enabled=1 WHERE email=?",email);}
}
export function lookupMember(gate,email){
 if(gate.env.PLATFORM_MEMBERS_ENABLED!=='true')return null;
 const row=gate.rows('SELECT * FROM member_directory WHERE email=? AND enabled=1',email)[0];return row?{email:row.email,enabled:true,services:JSON.parse(row.services),role:row.role,workspaceId:row.workspace,workspaceServices:[...new Set(gate.rows('SELECT services FROM member_directory WHERE workspace=? AND enabled=1',row.workspace).flatMap(r=>JSON.parse(r.services)))],persistent:true,billing:row.billing}:null;
}
export function manageMembers(gate,actor,data){
 if(actor.email!==gate.env.OWNER_EMAIL||actor.role!=='owner')throw fail('Owner access is required.',403);
 if(data.action==='list')return {health:gate.rows('SELECT value FROM platform_health WHERE key=?','lastCheck').map(r=>JSON.parse(r.value))[0]||null,members:gate.rows('SELECT * FROM member_directory ORDER BY email').map(row=>({...row,enabled:row.enabled===1,services:JSON.parse(row.services)})),audit:gate.rows('SELECT * FROM member_audit ORDER BY created DESC LIMIT 50')};
 if(data.action!=='save')throw fail('Choose a supported member action.');
 const email=normalizeMemberEmail(data.email);if(email===gate.env.OWNER_EMAIL)throw fail('The configured owner cannot be changed here.');
 const services=Array.isArray(data.services)?[...new Set(data.services)]:[];if(!services.length||services.some(s=>!allowedServices.has(s)))throw fail('Assign at least one implemented service.');
 if(!['manager','member','viewer'].includes(data.role))throw fail('Choose a workspace manager, member or read-only viewer.');
 if(typeof data.enabled!=='boolean')throw fail('Choose whether access is enabled.');
 if(!['pending','manual-active','paused'].includes(data.billing))throw fail('Choose a supported manual billing status.');
 const existing=gate.rows('SELECT * FROM member_directory WHERE email=?',email)[0];if(!existing&&gate.rows('SELECT count(*) AS n FROM member_directory')[0].n>=100)throw fail('The configured member limit is reached.',409);
 let workspace=existing?.workspace||crypto.randomUUID();if(data.shareWith){const owner=gate.rows('SELECT workspace FROM member_directory WHERE email=?',normalizeMemberEmail(data.shareWith))[0];if(!owner)throw fail('Choose an existing workspace owner.');workspace=owner.workspace;}
 gate.ctx.storage.transactionSync(()=>{gate.sql('INSERT OR REPLACE INTO member_directory VALUES(?,?,?,?,?,?,?)',email,data.enabled?1:0,JSON.stringify(services),data.role,workspace,data.billing,Date.now());if(!data.enabled)gate.sql('DELETE FROM auth_sessions WHERE email=?',email);gate.sql('INSERT INTO member_audit VALUES(?,?,?,?,?)',crypto.randomUUID(),actor.email,'member.save',email,Date.now());gate.sql('DELETE FROM member_audit WHERE id NOT IN (SELECT id FROM member_audit ORDER BY created DESC LIMIT 250)');});
 return {ok:true,member:{email,services,role:data.role,enabled:data.enabled,workspaceId:workspace,billing:data.billing},invitationSent:false};
}
