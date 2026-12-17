let loader,styleLoader;
function loadGoogleStyles(){
 if(!styleLoader)styleLoader=new Promise((resolve,reject)=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='https://accounts.google.com/gsi/style';link.referrerPolicy='strict-origin-when-cross-origin';
  const timer=setTimeout(()=>failed(),15000);
  function failed(){clearTimeout(timer);styleLoader=null;link.remove();reject(new Error('Google sign-in styles could not load. Restart Google sign-in to try again.'));}
  link.onload=()=>{clearTimeout(timer);resolve();};link.onerror=failed;document.head.append(link);
 });return styleLoader;
}
function loadGoogle(){
 if(!loader)loader=Promise.all([loadGoogleStyles(),window.google?.accounts?.id?Promise.resolve():new Promise((resolve,reject)=>{
  const nonce=document.querySelector('meta[name="dp-style-nonce"]')?.content;if(!nonce||!/^[A-Za-z0-9+/]{32}$/.test(nonce)){reject(new Error('The sign-in security policy could not be loaded. Reload this page to try again.'));return;}
  const script=document.createElement('script');script.nonce=nonce;script.src='https://accounts.google.com/gsi/client?hl=en';script.referrerPolicy='strict-origin-when-cross-origin';script.async=true;
  const timer=setTimeout(()=>failed(),15000);
  function failed(){clearTimeout(timer);script.remove();reject(new Error('Google sign-in could not load. Restart Google sign-in to try again.'));}
  script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=failed;document.head.append(script);
 })]).catch(error=>{loader=null;throw error;});return loader;
}
async function auth(path,data){const response=await fetch('/api/auth/google/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-CC-Request':'1'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});let result;try{result=await response.json();}catch{throw new Error('Google sign-in could not reach DigiPrime. Please try again.');}if(!response.ok)throw new Error(result.error||'Google sign-in could not be completed.');return result;}
export async function mountGoogleSignIn(container,{clientId,onSignedIn,onError,isCurrent,isBusy,setBusy}){
 try{
  const [challenge]=await Promise.all([auth('start',{}),loadGoogle()]);if(!isCurrent()||!container.isConnected)return;
  window.google.accounts.id.initialize({client_id:clientId,nonce:challenge.nonce,auto_select:false,use_fedcm_for_button:true,callback:async result=>{
   if(!isCurrent()||isBusy())return;setBusy(true);
   try{await auth('verify',{challengeId:challenge.challengeId,credential:result.credential});if(isCurrent())await onSignedIn();}catch(e){if(isCurrent())onError(e.message);}finally{setBusy(false);}
  }});
  container.replaceChildren();window.google.accounts.id.renderButton(container,{type:'standard',theme:'outline',size:'large',text:'signin_with',shape:'rectangular',width:Math.min(400,Math.max(200,container.clientWidth)),locale:'en'});
 }catch(e){if(isCurrent())onError(e.message);}
}
