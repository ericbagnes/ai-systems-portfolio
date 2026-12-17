// Server-owned application authorization. Demo sessions are never member/admin identities.
const grants={visitor:new Set(['workspace.read','profile.write','workflow.build','workflow.check','workflow.accept','workflow.execute','chat.use','plan.prepare','session.revoke','dental.read','dental.write']),viewer:new Set(['workspace.read','session.revoke','dental.read'])};
for(const role of ['owner','manager','member'])grants[role]=new Set([...grants.visitor,'platform.read','platform.write']);grants.viewer.add('platform.read');grants.visitor.add('platform.read');grants.visitor.add('platform.write');
const routes=new Map(Object.entries({
 '/api/backup-storage':['GET','platform.read'], '/api/backup-storage/action':['POST','platform.write'],
 '/api/connections':['GET','workspace.read'], '/api/connections/action':['POST','platform.write'],
 '/api/platform':['GET','platform.read'], '/api/platform/action':['POST','platform.write'],
 '/api/me':['GET','workspace.read'], '/api/logout':['POST','session.revoke'],
 '/api/services':['GET','workspace.read'], '/api/workspace/select':['POST','workspace.read'],
 '/api/profile':['POST','profile.write'], '/api/build':['POST','workflow.build'],
 '/api/tests':['POST','workflow.check'], '/api/accept':['POST','workflow.accept'],
 '/api/inquiry':['POST','workflow.execute'], '/api/approve':['POST','workflow.execute'],
 '/api/reply':['POST','workflow.execute'], '/api/run-due':['POST','workflow.execute'],
 '/api/chat':['POST','chat.use'], '/api/journey':['POST','workflow.execute'],
 '/api/dental':['GET','dental.read'], '/api/dental/action':['POST','dental.write'],
 '/api/activate':['POST','production.activate']
}));
const actions={'status':'workspace.read','build-check':'workflow.build','accept-result':'workflow.accept','sample-inquiry':'workflow.execute','prepare-handoff':'plan.prepare'};
export function accessError(message,status=403){return Object.assign(new Error(message),{status});}
export function authorize(principal,route,method,action=null){
 if(!principal?.workspace)throw accessError('A verified workspace session is required.',401);
 const rule=routes.get(route);if(!rule)throw accessError('This session has no access to that operation.');
 if(rule[0]!==method)throw accessError('Method not allowed.',405);
 const permission=action?(actions[action]||'unassigned.permission'):rule[1];
 if(!grants[principal.role]?.has(rule[1])||!grants[principal.role]?.has(permission))throw accessError('This visitor session cannot access member, admin or production operations.');
 return permission;
}
export function accessSummary(principal){return {role:principal.role,mode:principal.role==='visitor'?'visitor-demo':'member-workspace',memberSignInEnabled:principal.role!=='visitor',mfaEnforced:false,productionAccess:false,permissions:[...(grants[principal.role]||[])],sessionExpiresAt:principal.expires};}
export function initializeAccess(db){db.exec('CREATE TABLE IF NOT EXISTS access_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,principal TEXT NOT NULL,role TEXT NOT NULL,operation TEXT NOT NULL,outcome TEXT NOT NULL,created INTEGER NOT NULL)');}
export function auditAccess(db,principal,operation,outcome){
 db.prepare('INSERT INTO access_audit(principal,role,operation,outcome,created) VALUES(?,?,?,?,?)').run(principal.workspace,principal.role||'unassigned',routes.has(operation)?operation:'unassigned-operation',outcome,Date.now());
 db.exec('DELETE FROM access_audit WHERE id NOT IN (SELECT id FROM access_audit ORDER BY id DESC LIMIT 100)');
}
