let loader;
function loadGoogle(){if(window.google?.accounts?.id)return Promise.resolve();if(!loader)loader=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.referrerPolicy='strict-origin-when-cross-origin';script.async=true;script.onload=resolve;script.onerror=()=>{loader=null;script.remove();reject(new Error('Google sign-in could not load. Reload the page or use email sign-in.'));};document.head.append(script);});return loader;}
async function auth(path,data){const response=await fetch('/api/auth/google/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-CC-Request':'1'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});let result;try{result=await response.json();}catch{throw new Error('Google sign-in could not reach DigiPrime. Please try again.');}if(!response.ok)throw new Error(result.error||'Google sign-in could not be completed.');return result;}
export async function mountGoogleSignIn(container,{clientId,onSignedIn,onError,isCurrent,isBusy,setBusy}){
 try{
  const [challenge]=await Promise.all([auth('start',{}),loadGoogle()]);if(!isCurrent()||!container.isConnected)return;
  window.google.accounts.id.initialize({client_id:clientId,nonce:challenge.nonce,auto_select:false,use_fedcm_for_button:true,callback:async result=>{
   if(!isCurrent()||isBusy())return;setBusy(true);
   try{await auth('verify',{challengeId:challenge.challengeId,credential:result.credential});if(isCurrent())await onSignedIn();}catch(e){if(isCurrent())onError(e.message);}finally{setBusy(false);}
  }});
  container.replaceChildren();window.google.accounts.id.renderButton(container,{type:'standard',theme:'outline',size:'large',text:'continue_with',shape:'rectangular',width:Math.min(400,Math.max(200,container.clientWidth)),locale:'en'});
 }catch(e){if(isCurrent())onError(e.message);}
}
