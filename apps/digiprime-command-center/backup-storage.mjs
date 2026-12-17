import {createHash} from 'node:crypto';
import {seal,unseal} from './google-connections.mjs';
import {captureBackup,exportBackup,restoreBackup} from './platform.mjs';
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const slotPattern=/^slot-(?:[0-9]|1[0-3])\.json$/;
const vault=env=>({CONNECTOR_VAULT_KEY:env.BACKUP_VAULT_KEY});
export function backupStorageConfigured(env){return !!env.BACKUP_BUCKET&&Buffer.from(env.BACKUP_VAULT_KEY||'','base64').length===32;}
export async function copyBackupToStorage(db,env,workspace,backupId=null){
 if(!backupStorageConfigured(env))throw fail('Independent backup storage needs operator setup.',503);
 const latest=backupId?{id:backupId}:db.prepare('SELECT id FROM workspace_backups ORDER BY created DESC LIMIT 1').get();if(!latest)throw fail('Create a business snapshot first.');
 const snapshot=exportBackup(db,latest.id);if(snapshot.backup.created<Date.now()-86400000)throw fail('A fresh local snapshot is required before copying to independent storage.',409);const key=workspace+'/slot-'+(Math.floor(Date.now()/86400000)%14)+'.json',encrypted=await seal(vault(env),workspace,'backup-store',snapshot);
 await env.BACKUP_BUCKET.put(key,encrypted,{httpMetadata:{contentType:'application/octet-stream'},customMetadata:{digest:snapshot.digest}});
 // Read back and decrypt the actual stored bytes before reporting a successful copy.
 const stored=await env.BACKUP_BUCKET.get(key);if(!stored)throw fail('Backup readback failed.',503);const actual=await unseal(vault(env),workspace,'backup-store',await stored.text());if(actual.digest!==snapshot.digest||actual.backup.workspace!==workspace||createHash('sha256').update(JSON.stringify(actual.backup)).digest('hex')!==snapshot.digest)throw fail('Backup readback failed.',503);
 return {ok:true,slot:key.split('/')[1],digest:snapshot.digest,created:snapshot.backup.created,storage:'private object storage; separate from the workspace database'};
}
export async function listStoredBackups(env,workspace){if(!backupStorageConfigured(env))return {configured:false,copies:[]};const result=await env.BACKUP_BUCKET.list({prefix:workspace+'/',limit:20});return {configured:true,retentionSlots:14,sameCloudflareAccount:true,copies:result.objects.filter(o=>slotPattern.test(o.key.slice(workspace.length+1))).map(o=>({slot:o.key.slice(workspace.length+1),uploaded:o.uploaded,size:o.size})).sort((a,b)=>new Date(b.uploaded)-new Date(a.uploaded))};}
export async function readStoredBackup(env,workspace,slot){if(!slotPattern.test(slot||''))throw fail('Choose a stored backup slot.');const object=await env.BACKUP_BUCKET.get(workspace+'/'+slot);if(!object)throw fail('Stored backup not found.',404);if(object.size>4000000)throw fail('Stored backup exceeds the recovery limit.',413);const snapshot=await unseal(vault(env),workspace,'backup-store',await object.text());if(snapshot.backup?.workspace!==workspace||snapshot.backup?.version!==1||createHash('sha256').update(JSON.stringify(snapshot.backup)).digest('hex')!==snapshot.digest)throw fail('Stored backup integrity check failed.',409);return snapshot;}
export async function restoreStoredBackup(db,env,workspace,slot,transaction){const stored=await readStoredBackup(env,workspace,slot);return transaction(()=>{const id=crypto.randomUUID();db.prepare('INSERT INTO workspace_backups VALUES(?,?,?,?,?)').run(id,Date.now(),stored.digest,JSON.stringify(stored.backup),'object-storage-recovery');const result=restoreBackup(db,workspace,id);return {...result,source:'private-object-storage'};});}
