// Service membership is server-owned. Preview presets do not create paid accounts.
export const serviceCatalog=[
 {id:'command-center',name:'AI Command Center',category:'Business operations',description:'Build your email workflows, review activity and manage approvals.',path:'/command-center/',ready:true},
 {id:'dental',name:'Dental Workspace',category:'Practice operations',description:'Your clinic CRM, appointment requests, callbacks and reminder review.',path:'/dental/',ready:true},
 {id:'commerce',name:'Commerce Workspace',category:'Store operations',description:'A future home for store reporting, customer journeys and approvals.',path:null,ready:false},
 {id:'security',name:'Security Workspace',category:'Security operations',description:'A future home for private findings, remediation and assessment reports.',path:null,ready:false}
];
const presets={multi:['command-center','dental'],dental:['dental'],'command-center':['command-center']};
const fail=(message,status=403)=>Object.assign(new Error(message),{status});
export function servicesForPreset(value='multi'){if(!Object.hasOwn(presets,value))throw fail('Choose an available demo account.',400);return [...presets[value]];}
export function initializeServices(db){db.exec('CREATE TABLE IF NOT EXISTS service_memberships(workspace TEXT PRIMARY KEY,services TEXT NOT NULL,active TEXT,preset TEXT NOT NULL,fictional INTEGER NOT NULL DEFAULT 0)');}
export function createServiceMembership(db,id,preset='multi',fictionalOnly=false){const services=servicesForPreset(preset);db.prepare('INSERT OR IGNORE INTO service_memberships VALUES(?,?,?,?,?)').run(id,JSON.stringify(services),services.length===1?services[0]:null,preset,fictionalOnly===true?1:0);}
export function assignedServices(db,id){const row=db.prepare('SELECT services FROM service_memberships WHERE workspace=?').get(id);return row?JSON.parse(row.services):[];}
export function enforceService(db,id,route){
 const required=route.startsWith('/api/dental')?'dental':new Set(['/api/profile','/api/build','/api/tests','/api/accept','/api/inquiry','/api/approve','/api/reply','/api/run-due','/api/chat','/api/journey']).has(route)?'command-center':null;
 if(required&&!assignedServices(db,id).includes(required))throw fail('This account does not include that workspace. Return to your workspace hub.');
}
export function serviceSnapshot(db,id){
 const row=db.prepare('SELECT * FROM service_memberships WHERE workspace=?').get(id),assigned=assignedServices(db,id);
 const profile=assigned.includes('command-center')?JSON.parse(db.prepare('SELECT profile FROM workspaces WHERE id=?').get(id)?.profile||'{}'):{};
 const dental=assigned.includes('dental')?JSON.parse(db.prepare('SELECT data FROM dental_workspaces WHERE workspace=?').get(id)?.data||'{}'):{};
 const companyName=(row?.active==='dental'?dental.clinic?.name:profile.business)||profile.business||dental.clinic?.name||'Your preview business';
 const logoUrl=/^data:image\/(png|jpeg|webp);base64,/.test(profile.logoUrl||'')&&profile.logoUrl.length<=350000?profile.logoUrl:'';
 return {accountType:'visitor-preview',fictionalOnly:row?.fictional===1,subscriptionVerified:false,companyName,logoUrl,accountLabel:row?.preset==='dental'?'Dental-only preview':row?.preset==='command-center'?'Command Center-only preview':'Multi-service preview',activeService:row?.active||null,services:serviceCatalog.filter(s=>assigned.includes(s.id)),upcoming:serviceCatalog.filter(s=>!s.ready),defaultPath:assigned.length===1?serviceCatalog.find(s=>s.id===assigned[0])?.path:null,memberSignInEnabled:false};
}
export function selectService(db,id,service){
 const item=serviceCatalog.find(s=>s.id===service);
 if(!item?.ready||!assignedServices(db,id).includes(service))throw fail('This account does not include that workspace.');
 db.prepare('UPDATE service_memberships SET active=? WHERE workspace=?').run(service,id);
 return {ok:true,path:item.path,portal:serviceSnapshot(db,id)};
}
