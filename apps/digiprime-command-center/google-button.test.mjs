// Lifecycle tests only: these do not substitute for a rendered browser inspection.
import test from 'node:test';
import assert from 'node:assert/strict';
function harness(t){
 const saved={window:globalThis.window,document:globalThis.document,fetch:globalThis.fetch},nodes=[],calls={initialized:0,rendered:0,errors:[]};
 const provider={initialize(){calls.initialized++;},renderButton(container,options){calls.rendered++;calls.buttonOptions=options;}};
 globalThis.window={};globalThis.document={querySelector:()=>({content:'f'.repeat(32)}),createElement:tag=>({tag,remove(){this.removed=true;}}),head:{append(node){nodes.push(node);}}};
 globalThis.fetch=async()=>Response.json({challengeId:'fixture-challenge',nonce:'fixture-nonce'});
 t.after(()=>{for(const [key,value] of Object.entries(saved)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}});
 return {nodes,calls,provider,container:{clientWidth:350,isConnected:true,replaceChildren(){}},options:{clientId:'fixture-client',onSignedIn(){},onError:message=>calls.errors.push(message),isCurrent:()=>true,isBusy:()=>false,setBusy(){}}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('Google button cannot render when the script finishes before its stylesheet',async t=>{
 const h=harness(t),{mountGoogleSignIn}=await import('./public/google-sign-in.js?stylesheet-first');const pending=mountGoogleSignIn(h.container,h.options);await tick();const style=h.nodes.find(n=>n.tag==='link'),script=h.nodes.find(n=>n.tag==='script');assert.equal(style.href,'https://accounts.google.com/gsi/style');assert.equal(script.nonce,'f'.repeat(32));assert.equal(script.src,'https://accounts.google.com/gsi/client?hl=en');globalThis.window.google={accounts:{id:h.provider}};script.onload();await tick();assert.equal(h.calls.rendered,0);assert.equal(h.calls.initialized,0);style.onload();await pending;assert.equal(h.calls.rendered,1);assert.equal(h.calls.initialized,1);assert.equal(h.calls.buttonOptions.locale,'en');assert.equal(h.calls.buttonOptions.text,'signin_with');assert.equal(h.calls.buttonOptions.size,'medium');assert.equal(h.calls.buttonOptions.width,240);assert.equal(h.calls.buttonOptions.shape,'rectangular');assert.equal(h.calls.buttonOptions.theme,'outline');assert.deepEqual(h.calls.errors,[]);
});
test('blocked Google styling shows recovery instead of rendering an unstyled button and can retry',async t=>{
 const h=harness(t);globalThis.window.google={accounts:{id:h.provider}};const {mountGoogleSignIn}=await import('./public/google-sign-in.js?stylesheet-recovery');const failed=mountGoogleSignIn(h.container,h.options);await tick();h.nodes[0].onerror();await failed;assert.equal(h.calls.rendered,0);assert.equal(h.calls.errors.length,1);assert.match(h.calls.errors[0],/styles could not load.*Restart/);const retry=mountGoogleSignIn(h.container,h.options);await tick();const links=h.nodes.filter(n=>n.tag==='link');assert.equal(links.length,2);links[1].onload();await retry;assert.equal(h.calls.rendered,1);
});
test('navigation while Google assets load cannot render into an abandoned sign-in view',async t=>{
 const h=harness(t);globalThis.window.google={accounts:{id:h.provider}};let current=true;h.options.isCurrent=()=>current;const {mountGoogleSignIn}=await import('./public/google-sign-in.js?stylesheet-stale');const pending=mountGoogleSignIn(h.container,h.options);await tick();current=false;h.nodes[0].onload();await pending;assert.equal(h.calls.rendered,0);assert.equal(h.calls.initialized,0);
});

test('Google SDK cannot load without the page-bound style nonce',async t=>{
 const h=harness(t);globalThis.document.querySelector=()=>null;const {mountGoogleSignIn}=await import('./public/google-sign-in.js?missing-nonce');const pending=mountGoogleSignIn(h.container,h.options);await tick();h.nodes.find(n=>n.tag==='link').onload();await pending;assert.equal(h.nodes.some(n=>n.tag==='script'),false);assert.equal(h.calls.rendered,0);assert.match(h.calls.errors[0],/security policy/);
});
