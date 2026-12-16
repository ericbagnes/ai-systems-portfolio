import {randomUUID} from 'node:crypto';
const fail=message=>Object.assign(new Error(message),{status:400});
const clean=(value,max=150)=>String(value??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,max);
const stages=['New inquiry','Contacted','Appointment requested','Booked','Closed'];
export function initializeDental(db){db.exec('CREATE TABLE IF NOT EXISTS dental_workspaces(workspace TEXT PRIMARY KEY,data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS dental_requests(id TEXT PRIMARY KEY,workspace TEXT NOT NULL,result TEXT NOT NULL)');}
export function clinicDay(zone='America/New_York'){return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function seed(){
 const today=clinicDay(),names=['Alex Morgan','Jordan Lee','Taylor Reed','Casey Brooks','Sam Rivera','Jamie Quinn'];
 const contacts=names.map((name,i)=>({id:randomUUID(),name,email:`demo-${i+1}@example.test`,phone:`+1 202-555-010${i}`,interest:['New patient visit','Cleaning appointment','Appointment change'][i%3],stage:stages[[3,2,0,1,0,3][i]],notes:'Fictional record for trying the workspace. No clinical information.',created:new Date().toISOString()}));
 return {clinic:{name:'Prime Dental',systemName:'Practice workspace',timezone:'America/New_York'},contacts,appointments:[{id:randomUUID(),contactId:contacts[0].id,date:today,time:'09:00',duration:30,provider:'Dr. Avery',type:'New patient visit',status:'Confirmed'},{id:randomUUID(),contactId:contacts[5].id,date:today,time:'10:30',duration:30,provider:'Dr. Avery',type:'Cleaning appointment',status:'Requested'},{id:randomUUID(),contactId:contacts[1].id,date:today,time:'14:00',duration:30,provider:'Dr. Chen',type:'New patient visit',status:'Requested'}],tasks:[{id:randomUUID(),contactId:contacts[2].id,title:'Call back about a first visit',done:false},{id:randomUUID(),contactId:contacts[4].id,title:'Review an appointment inquiry',done:false}],drafts:[],activity:[{id:randomUUID(),text:'Your fictional clinic workspace is ready.',at:new Date().toISOString()}],messages:[],revision:0};
}
export function dentalSnapshot(db,id){const row=db.prepare('SELECT data FROM dental_workspaces WHERE workspace=?').get(id);return {initialized:!!row,...(row?JSON.parse(row.data):{}),mode:'fictional-demo',externalDelivery:false,practiceSystemConnected:false};}
function person(state,id){const value=state.contacts.find(c=>c.id===id);if(!value)throw fail('Choose a contact in this clinic workspace.');return value;}
function note(state,text){state.activity.unshift({id:randomUUID(),text,at:new Date().toISOString()});state.activity=state.activity.slice(0,50);}
export function dentalAction(db,id,data){
 const action=String(data.action||''),requestId=String(data.requestId||'');
 if(Buffer.byteLength(JSON.stringify(data))>12000)throw fail('Keep each preview update below 12 KB.');
 if(!/^[a-zA-Z0-9-]{8,80}$/.test(requestId))throw fail('A request identifier is required.');
 const key=id+':'+requestId,prior=db.prepare('SELECT result FROM dental_requests WHERE id=? AND workspace=?').get(key,id);
 const fingerprint=JSON.stringify(data);
 if(prior){const record=JSON.parse(prior.result);if(record.fingerprint!==fingerprint)throw fail('Use a new request identifier for a different action.');return {...record.response,replayed:true};}
 if(db.prepare('SELECT count(*) AS n FROM dental_requests WHERE workspace=?').get(id).n>=200)throw fail('This preview reached its action limit. Open a fresh visitor workspace to continue.');
 let state=dentalSnapshot(db,id),reply='';
 if(action==='initialize'){if(data.fictionalOnly!==true)throw fail('Confirm that you will use fictional information only.');if(!state.initialized)state=seed();reply='Your clinic demo is ready. Start with the callback queue, then review the appointment requests.';}
 else {
  if(!state.initialized)throw fail('Open your fictional clinic workspace first.');
  if(action==='contact-add'){
   if(state.contacts.length>=150)throw fail('This preview is limited to 150 contacts.');
   const name=clean(data.name,100),email=clean(data.email,150).toLowerCase(),phone=clean(data.phone,40);
   if(!name||!email.endsWith('@example.test')||!/^[^\s@]+@example\.test$/.test(email))throw fail('Use a fictional name and an email ending in @example.test.');
   if(state.contacts.some(c=>c.email===email))throw fail('That demo email already exists. Open the existing contact instead.');
   state.contacts.unshift({id:randomUUID(),name,email,phone,interest:clean(data.interest,100)||'General inquiry',notes:clean(data.notes,1000),stage:'New inquiry',created:new Date().toISOString()});note(state,`Added ${name} to the demo CRM.`);
  }else if(action==='contact-update'){
   const c=person(state,data.contactId);if(!stages.includes(data.stage))throw fail('Choose an available CRM stage.');c.stage=data.stage;c.notes=clean(data.notes,1000);note(state,`Updated ${c.name}: ${c.stage}.`);
  }else if(action==='appointment-add'){
   const c=person(state,data.contactId),date=String(data.date||''),time=String(data.time||''),provider=String(data.provider||'');
   if(state.appointments.length>=150)throw fail('This preview is limited to 150 appointments.');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T12:00:00Z'))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date||!/^([01]\d|2[0-3]):(00|30)$/.test(time)||!['Dr. Avery','Dr. Chen'].includes(provider))throw fail('Choose a valid date, a half-hour time and an available provider.');
   if(time<'08:00'||time>'17:00')throw fail('Choose a demo appointment between 8:00 AM and 5:00 PM.');
   if(state.appointments.some(a=>a.date===date&&a.time===time&&a.provider===provider&&a.status!=='Cancelled'))throw fail('That provider already has a demo appointment at this time. Choose another time or provider.');
   state.appointments.push({id:randomUUID(),contactId:c.id,date,time,provider,duration:30,type:clean(data.type,100)||'Appointment request',status:'Requested'});c.stage='Appointment requested';note(state,`Created an appointment request for ${c.name}. It has not been booked in a real clinic calendar.`);
  }else if(action==='appointment-status'){
   const a=state.appointments.find(a=>a.id===data.appointmentId);if(!a||!['Confirmed','Cancelled'].includes(data.status))throw fail('Choose an appointment and an available status.');
   if(data.status==='Confirmed'&&state.appointments.some(b=>b.id!==a.id&&b.date===a.date&&b.time===a.time&&b.provider===a.provider&&b.status!=='Cancelled'))throw fail('That appointment conflicts with another request.');
   a.status=data.status;
   if(a.status==='Cancelled')for(const draft of state.drafts)if(draft.appointmentId===a.id&&draft.status==='Awaiting approval')draft.status='Cancelled with appointment';
   const same=state.appointments.filter(b=>b.contactId===a.contactId);person(state,a.contactId).stage=same.some(b=>b.status==='Confirmed')?'Booked':same.some(b=>b.status==='Requested')?'Appointment requested':'Contacted';note(state,`${data.status} a demo appointment. No external calendar was changed.`);
  }else if(action==='task-complete'){
   const task=state.tasks.find(t=>t.id===data.taskId);if(!task)throw fail('Choose a task in this workspace.');task.done=true;note(state,'Completed a clinic callback task.');
  }else if(action==='draft-reminder'){
   const c=person(state,data.contactId);if(state.drafts.length>=100)throw fail('This preview is limited to 100 drafts.');
   const eligible=state.appointments.filter(a=>a.contactId===c.id&&a.status!=='Cancelled');
   const a=data.appointmentId?eligible.find(a=>a.id===data.appointmentId):eligible.length===1?eligible[0]:null;
   if(!data.appointmentId&&eligible.length>1)throw fail('Choose the specific appointment to remind this contact about.');
   if(!a)throw fail('Create an appointment request for this contact before drafting a reminder.');
   if(state.drafts.some(d=>d.appointmentId===a.id&&d.status==='Awaiting approval'))throw fail('A reminder for this appointment is already awaiting approval.');
   state.drafts.unshift({id:randomUUID(),contactId:c.id,appointmentId:a.id,status:'Awaiting approval',text:`Hi ${c.name.split(' ')[0]}, this is ${state.clinic.name}. Please contact the front desk to confirm your appointment request for ${a.date} at ${a.time} (${state.clinic.timezone}). This is a fictional preview message; no appointment or message has been sent.`,created:new Date().toISOString()});note(state,`Prepared a reminder for ${c.name} for review.`);
  }else if(action==='draft-review'){
   const d=state.drafts.find(d=>d.id===data.draftId);if(!d||!['Approved in demo','Dismissed'].includes(data.status))throw fail('Choose a draft and an available review action.');
   if(d.status!=='Awaiting approval')throw fail('This draft has already been reviewed or cancelled.');
   if(data.status==='Approved in demo'&&!state.appointments.some(a=>a.id===d.appointmentId&&a.status!=='Cancelled'))throw fail('That appointment is no longer active. Prepare a reminder for an active appointment.');
   d.status=data.status;note(state,`${data.status}. No email or SMS was sent.`);
  }else if(action==='clinic-save'){
   const name=clean(data.name,100),systemName=clean(data.systemName,100),timezone=clean(data.timezone,70);if(!name||!systemName)throw fail('Give the fictional clinic and its workspace a name.');
   try{new Intl.DateTimeFormat('en-US',{timeZone:timezone}).format();}catch{throw fail('Choose a valid clinic timezone.');}state.clinic={name,systemName,timezone};note(state,'Saved clinic workspace details.');
  }else if(action==='assistant'){
   const question=clean(data.message,1000);if(!question)throw fail('Ask a question about this clinic workspace.');
   const pending=state.appointments.filter(a=>a.status==='Requested').length,tasks=state.tasks.filter(t=>!t.done).length,drafts=state.drafts.filter(d=>d.status==='Awaiting approval').length;
   reply=/connect|live|real|send|activate/i.test(question)?'This preview has no real clinic calendar, phone line, email or SMS connection. Use Connections to review what needs to be connected. Approved demo drafts are never sent.':/follow|remind|draft/i.test(question)?`You have ${drafts} reminder drafts awaiting approval. Open Follow-ups to review them. To prepare another, open a CRM contact with an appointment and choose Draft reminder. No messages are delivered in this preview.`:/patient|contact|crm/i.test(question)?`Your demo CRM has ${state.contacts.length} fictional contacts. Open Contacts, choose a person, and update their stage or create an appointment request. Only @example.test email addresses are accepted.`:`Your clinic has ${pending} appointment requests, ${tasks} callbacks and ${drafts} drafts awaiting approval. Start with callbacks in Overview, then review the requests in Appointments. These counts come from your saved demo records.`;
   state.messages.push({role:'user',text:question},{role:'assistant',text:reply});state.messages=state.messages.slice(-20);
  }else throw fail('Choose an available dental workspace action.');
 }
 delete state.initialized;delete state.mode;delete state.externalDelivery;delete state.practiceSystemConnected;
 state.revision=(state.revision||0)+1;
 db.prepare('INSERT OR REPLACE INTO dental_workspaces VALUES(?,?)').run(id,JSON.stringify(state));
 const response={ok:true,reply,dental:dentalSnapshot(db,id)};
 db.prepare('INSERT INTO dental_requests VALUES(?,?,?)').run(key,id,JSON.stringify({fingerprint,response}));return response;
}
