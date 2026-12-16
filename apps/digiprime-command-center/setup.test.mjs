import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateStep,canActivate,exportBrief,connectionRequirements} from './public/setup.js';
test('connection requirements follow the actual build and deduplicate shared services',()=>{
 assert.deepEqual(connectionRequirements(['Website & SEO']).map(([name])=>name),['Website and domain']);
 assert.deepEqual(connectionRequirements(['Finance Tracker']).map(([name])=>name),['Finance data']);
 const names=connectionRequirements(['Email Assistant','Email Follow-Up','CRM']).map(([name])=>name);
 assert.deepEqual(names,['Business email','Customer records']);
});
test('production activation requires verified connections, tests and member acceptance',()=>{
 const valid={environment:'production',connectionsVerified:true,testsPassed:true,memberAccepted:true};
 assert.equal(canActivate(valid),true);
 for(const key of ['connectionsVerified','testsPassed','memberAccepted'])assert.equal(canActivate({...valid,[key]:false}),false);
 assert.equal(canActivate({...valid,environment:'preview'}),false);
 assert.equal(canActivate(null),false);
});
test('requirements cannot be completed without acceptance criteria and a system',()=>{
 const state={...initialState(),audience:'Retailers',offering:'Products',outcome:'Answer inquiries'};
 assert.deepEqual(validateStep(state,2),['criteria']);
 state.criteria='Stop follow-ups on reply';state.selected=[];
 assert.deepEqual(validateStep(state,2),['selected']);
});
test('export omits logo bytes and never claims provisioned or activated systems',()=>{
 const result=exportBrief({...initialState(),logoUrl:'data:image/png;base64,example',previewTest:true});
 assert.equal('logoUrl' in result,false);assert.equal('previewTest' in result,false);
 assert.equal(result.productionActivated,false);assert.equal(result.previewOnly,true);
});
