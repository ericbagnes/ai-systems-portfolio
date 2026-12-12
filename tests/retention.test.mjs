import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDemo, performance, summarize, observations} from '../apps/digiprime-landing/retention-core.js';

test('net revenue is not discounted twice and missing denominators stay missing',()=>{
  const r=summarize([{recipients:100,delivered:90,clicks:9,orders:3,revenue:120,discounts:30,costs:60}]);
  assert.equal(r.rpr,1.2); assert.equal(r.contribution,60); assert.equal(r.aov,40); assert.equal(r.ctr,.1);
  assert.equal(summarize([]).rpr,null); assert.equal(summarize([]).aov,null);
});
test('market analysis keeps currencies and periods separate and exposes planted signals',()=>{
  const demo=makeDemo(new Date('2026-12-09T00:00:00Z'));
  assert.equal(demo.rows.length,28*3*8);
  const r=performance(demo.rows,'DE',14);
  assert.deepEqual(r.range,['2026-11-25','2026-12-08']); assert.equal(r.currency,'EUR');
  assert.equal(r.current.revenue,demo.rows.filter(x=>x.market==='DE'&&x.date>=r.range[0]).reduce((s,x)=>s+x.revenue,0));
  assert.ok(observations(r).some(x=>x.id==='checkout-rpr'));
  assert.ok(observations(r).some(x=>x.id==='crosssell-margin'));
  assert.equal(performance(demo.rows,'US',14).currency,'USD');
  assert.throws(()=>performance(demo.rows,'ALL',14));
  assert.throws(()=>performance(demo.rows,'DE',14,'unknown'));
  assert.throws(()=>performance(demo.rows,'DE',30));
  assert.ok(demo.customers.every(x=>x.email.endsWith('@example.invalid')));
  assert.ok(demo.products.every(x=>new URL(x.url).hostname==='store.example.test'));
});
