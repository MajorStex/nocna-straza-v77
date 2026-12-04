import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const preview='https://ci-versioning-policy-v266-nocna-straza-relay.stefanstevic1996.workers.dev/health';
const liveRelay='https://nocna-straza-relay.stefanstevic1996.workers.dev/health';
const liveClient='https://nocna-straza-v77.stefanstevic1996.workers.dev/';
const previewSha='998abcfbe3a16d6e7c03927c5b790f2eaf95bd73';
async function request(url,type){
 let last;
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)});
   assert(response.ok,url+' HTTP '+response.status);
   return await response[type]();
  }catch(e){last=e;await new Promise(r=>setTimeout(r,2000));}
 }
 throw last;
}
const health=await request(preview,'json');
assert.equal(health.ok,true);
assert.equal(health.arenaRelease,266);
assert.equal(health.arenaQa?.commit,previewSha,'preview must be the exact tested commit, not a prior deployment');
assert.equal(health.arenaQa?.ok,true);
assert.equal(health.arenaQa?.versionIntegrity,true,'real Node release gate did not run');
assert.equal(health.arenaQa?.releaseVersion,266);
assert.equal(health.arenaQa?.actualSuiteCount,28);
for(const test of ['tests/v248-waitlist.test.mjs','tests/v249-host-alias.test.mjs','tests/release-integrity.test.cjs','tests/v266-temple-pressure.test.mjs','tests/v266-temple-maze.test.mjs'])
 assert(health.arenaQa.passed.includes(test),'preview has no passed test evidence for '+test);
console.log('PREVIEW exact relay '+previewSha+': version integrity, waitlist, host alias and '+health.arenaQa.actualSuiteCount+' real suites verified.');
const live=await request(liveRelay,'json');
assert.equal(live.ok,true);
assert.equal(live.arenaRelease,266);
assert.equal(live.arenaQa?.ok,true);
assert.equal(live.arenaQa?.temple266,true);
const html=await request(liveClient,'text');
assert.match(html,/name="ns-release" content="266"/);
const digest=raw=>createHash('sha256').update(raw).digest('hex');
assert.equal(digest(html),digest(readFileSync('public/index.html','utf8')),'LIVE client differs from V266 checkout');
console.log('LIVE read-only check PASS: V266 client HTML hash and compatible V266 relay '+live.arenaQa.commit);
