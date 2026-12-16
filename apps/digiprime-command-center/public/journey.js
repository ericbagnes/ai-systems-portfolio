export const foundationCriteria='Replies use approved business information; approval is required before delivery; duplicate inquiries do not create duplicate messages; a reply stops follow-up; an unanswered inquiry gets one follow-up for approval.';
export function journeyFor(w){
 const p=w.profile||{},built=w.build?.status==='built',checked=built&&w.tests?.passed&&w.tests.hash===w.build.hash,accepted=checked&&w.accepted?.hash===w.build.hash;
 let phase=!p.business||!p.industry?'business':!p.systemName?'brand':!p.audience||!p.offering||!p.outcome||!p.criteria?'outcome':!checked?'ready':!accepted?'review':'working';
 const definitions={
 business:{title:'Let’s establish your business.',message:'Start with your company name and business type. I’ll use these to guide the system we build together.',action:null},
 brand:{title:'Make it yours.',message:'Give your Command Center a name and add your company logo. If you don’t have one, I can prepare a simple wordmark concept.',action:null},
 outcome:{title:'Tell me what a good result looks like.',message:'We’ll start with an assistant that prepares inquiry replies, keeps customer records and follows up once. Tell me what it may say and what you want it to achieve.',action:null},
 ready:{title:'Your plan is ready to build.',message:'I’ll build your email and customer-record workflow, then check that replies wait for approval, duplicates are prevented and follow-ups stop when someone replies. These are checks I run for you. You’ll review the business result afterward.',action:{id:'build-check',label:'Build my system'}},
 review:{title:'I built it and checked the safeguards.',message:'The automatic checks passed for this version. Review the example response and the agreed outcome below. Does this behave the way you want? Your confirmation approves the demo version; it does not connect real accounts.',action:{id:'accept-result',label:'This matches my outcome'}},
 working:{title:'Your demo Command Center is ready.',message:'Your build is accepted and the automatic checks passed. You can try an inquiry, review approval drafts and ask about the actual records. Real customer delivery still needs verified business connections. Prepare your connection plan when you’re ready.',action:{id:'prepare-handoff',label:'Prepare my connection plan'}}
 };
 return {phase,...definitions[phase],built,checked,accepted,actions:[{id:'status',label:'Show my status'},...(definitions[phase].action?[definitions[phase].action]:[]),...(built?[{id:'sample-inquiry',label:'Try an example inquiry'}]:[])]};
}
export const friendlyChecks={
 'Draft remains behind approval':['You stay in control','A reply waits for your approval before entering the demo outbox.'],
 'Duplicate event creates one draft':['No duplicate replies','Receiving the same inquiry twice creates only one draft.'],
 'Approved sandbox delivery is idempotent':['One approval, one result','Approving the same reply again does not duplicate its outbox record.'],
 'A reply stops the follow-up':['Follow-ups stop on reply','A customer reply stops the queued follow-up.'],
 'Due follow-up creates one approval draft':['The next step is scheduled','An unanswered inquiry produces one follow-up draft for approval.']
};
