import test from 'node:test';
import assert from 'node:assert/strict';
import {guardForm,readFormJson} from '../apps/digiprime-landing/form-security.js';
const env={FORM_RATE_LIMITER:{limit:async()=>({success:true})}};
const req=(body='{}',headers={})=>new Request('https://portfolio.example.test/api/lead',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',...headers},body});

test('hostile origins and unsupported payload types are rejected',async()=>{
  assert.equal((await guardForm(req('{}',{Origin:'https://attacker.example'}),env)).status,403);
  assert.equal((await guardForm(req('{}',{'Content-Type':'text/plain'}),env)).status,415);
  assert.equal((await guardForm(req('{}',{'Content-Length':'10001'}),env)).status,413);
  assert.equal(await guardForm(req(),env),null);
  for(const body of ['null','[]','42','{'])assert.equal((await readFormJson(req(body))).error.status,400);
});
test('limiter rejection, missing trusted IP and limiter failure close safely',async()=>{
  assert.equal((await guardForm(req(),{})).status,503);
  const noIp=req();noIp.headers.delete('CF-Connecting-IP');
  assert.equal((await guardForm(noIp,env)).status,503);
  assert.equal((await guardForm(req(),{FORM_RATE_LIMITER:{limit:async()=>({success:false})}})).status,429);
  assert.equal((await guardForm(req(),{FORM_RATE_LIMITER:{limit:async()=>{throw Error('offline');}}})).status,503);
});
test('stream byte limit holds without Content-Length and cancels the body',async()=>{
  let canceled=false;
  const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(6000));c.enqueue(new Uint8Array(6000));},cancel(){canceled=true;}});
  const r=await readFormJson(new Request('https://portfolio.example.test/api/lead',{method:'POST',body:stream,duplex:'half'}));
  assert.equal(r.error.status,413);assert.equal(canceled,true);
});
