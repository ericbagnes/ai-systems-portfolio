// Verify provider identity on the server. Client claims never grant service membership.
import {createRemoteJWKSet,jwtVerify} from 'jose';
const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'),{timeoutDuration:10000,cacheMaxAge:3600000,cooldownDuration:30000});
export function googleConfigured(env){return Boolean(env.SESSION_SECRET?.length>=32&&/^\d+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_SIGN_IN_CLIENT_ID||''));}
export async function verifyGoogleCredential(credential,clientId,keys=googleKeys){
 if(typeof credential!=='string'||credential.length>7000)throw new Error('Invalid provider credential.');
 const {payload}=await jwtVerify(credential,keys,{algorithms:['RS256'],audience:clientId,issuer:['https://accounts.google.com','accounts.google.com'],requiredClaims:['sub','iat','exp','email','email_verified','nonce'],maxTokenAge:'65m',clockTolerance:30});
 if(typeof payload.sub!=='string'||!payload.sub||payload.sub.length>255||payload.email_verified!==true||typeof payload.email!=='string'||payload.email.length>254||!/^\S+@\S+\.\S+$/.test(payload.email)||typeof payload.nonce!=='string'||!/^[\w-]{43}$/.test(payload.nonce))throw new Error('Invalid provider identity.');
 const email=payload.email.toLowerCase(),domain=email.split('@')[1];
 // A third-party address on a consumer Google account may no longer belong to that user.
 if(domain!=='gmail.com'&&!(typeof payload.hd==='string'&&payload.hd.toLowerCase()===domain))throw new Error('Use email-code sign-in for this email address.');
 return {email,subject:payload.sub,nonce:payload.nonce};
}
export function googleCookie(value,clear=false){return `__Host-dp_google=${value}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${clear?0:300}`;}
export function googleBinding(request){return (request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Host-dp_google='))?.slice(17)||'';}
