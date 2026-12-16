export const stages = ['Business profile', 'Brand & system name', 'Operating requirements', 'Account connections', 'Build plan', 'Testing', 'Acceptance'];
export const systems = ['Sales Automation', 'Email Follow-Up', 'Email Assistant', 'Calendar', 'Lead Generation', 'Email Outreach', 'Website & SEO', 'Receptionist', 'CRM', 'Finance Tracker'];
export function connectionRequirements(selected) {
  const requirements=new Map();
  const add=(name,description)=>requirements.set(name,description);
  for(const system of selected){
    if(['Sales Automation','Email Follow-Up','Email Assistant','Email Outreach'].includes(system))add('Business email','Authorize the email access required by the approved workflow.');
    if(['Calendar','Receptionist'].includes(system))add('Calendar','Verify availability and booking permissions.');
    if(['Sales Automation','Email Follow-Up','Lead Generation','Email Outreach','CRM'].includes(system))add('Customer records','Choose an existing CRM or provision isolated customer storage.');
    if(system==='Lead Generation')add('Lead sources','Confirm approved sources, data access and any paid-data allowance.');
    if(system==='Website & SEO')add('Website and domain','Confirm publishing access, domain ownership and website requirements.');
    if(system==='Receptionist')add('Reception channel','Connect the approved phone or chat service and its usage allowance.');
    if(system==='Finance Tracker')add('Finance data','Choose a reviewed import or authorized finance-data connection.');
  }
  return [...requirements];
}
export function initialState() {
  return {step:0, business:'', industry:'', website:'', timezone:'Asia/Manila', systemName:'', logoMode:'later', logoUrl:'', audience:'', offering:'', outcome:'', selected:['Email Assistant', 'Email Follow-Up', 'CRM'], criteria:'', previewTest:false};
}
export function validateStep(state, step=state.step) {
  const required = step===0 ? ['business','industry','timezone'] : step===1 ? ['systemName'] : step===2 ? ['audience','offering','outcome','criteria'] : [];
  const missing = required.filter(k=>!String(state[k]||'').trim());
  if(step===2 && !state.selected.length) missing.push('selected');
  return missing;
}
export function canActivate(evidence) {
  return evidence?.environment==='production' && evidence?.connectionsVerified===true && evidence?.testsPassed===true && evidence?.memberAccepted===true;
}
export function exportBrief(state) {
  const {logoUrl, previewTest, step, ...brief} = state;
  return {...brief, status:'draft-requires-live-connections-and-tests', previewOnly:true, productionActivated:false};
}
