import assert from 'node:assert/strict';
import { test } from 'node:test';
import handler from '../api/demo.mjs';

function request(url, method='GET', query={}) {
  let status, payload;
  const headers={};
  const response={
    setHeader:(name,value)=>{headers[name.toLowerCase()]=value;},
    status(code){status=code;return this;},
    json(body){payload=body;return this;}
  };
  handler({url,method,query},response);
  return {status,payload,headers};
}
test('demo is opt-in, public and read-only', () => {
  const previous=process.env.VITE_DEMO_MODE;
  try {
    delete process.env.VITE_DEMO_MODE;
    assert.equal(request('/api/ping').status,503);
    process.env.VITE_DEMO_MODE='true';
    const ping=request('/api/demo?route=ping');
    assert.equal(ping.status,200);
    assert.equal(ping.payload.mode,'demo');
    assert.equal(ping.payload.readOnly,true);
    assert.equal(ping.headers['cache-control'],'no-store');
    const auth=request('/api/demo?route=auth/status');
    assert.deepEqual(auth.payload,{needsSetup:false,authenticated:false,email:null,demo:true});
    const catalog=request('/api/demo?route=fallback&profile=1');
    assert.ok(catalog.payload.length>0);
    assert.ok(catalog.payload.every(model=>model.keyCount===0));
    assert.deepEqual(request('/api/demo?route=keys').payload,[]);
    assert.deepEqual(request('/api/demo?route=settings/api-key').payload,{apiKey:''});
    assert.equal(request('/api/demo?route=keys','POST').status,403);
    assert.equal(request('/api/demo?route=auth/login','POST').status,403);
    assert.equal(request('/api/demo?inference=chat/completions','POST').status,403);
    assert.equal(request('/api/demo?inference=models').status,403);
    assert.equal(request('/api/demo?route=keys/export').status,404);
    assert.equal(request('/api/demo?route=media/usage&modality=audio').payload.modality,'audio');
    assert.equal(request('/api/demo?route=analytics/summary&range=7d').payload.totalRequests,0);
    assert.equal(request('/api/demo?route=__proto__').status,404);
  } finally {
    if(previous===undefined)delete process.env.VITE_DEMO_MODE;else process.env.VITE_DEMO_MODE=previous;
  }
});
