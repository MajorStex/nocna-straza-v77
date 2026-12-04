// Exact isolated Preview verification; no fallback to production.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const old='https://feature-v266-temple-maze-revival-nocna-straza-relay.stefanstevic1996.workers.dev';
const named='https://feature-v267-persistent-mp-nocna-straza-relay.stefanstevic1996.workers.dev';
const candidate='https://feature-v268-cave-pressure-nocna-straza-relay.stefanstevic1996.workers.dev';
const candidateSha='6cf0107cf2c693c7cf7066d50ed148c35b11b77f';
const candidateSuites=40;
const version=Number(fs.readFileSync('public/index.html','utf8').match(/<meta name="ns-release" content="(\d+)"/)?.[1]);
const config=fs.readFileSync('.github/workflows/v205-native-deployment-verify.yml','utf8');
const expected=config.match(/EXPECTED_V267_PREVIEW_RELAY_SHA: '([a-f0-9]{40})'/)?.[1];
const oldSha='e254b42048c1d42d3609460418f4db98b7336704';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function isolatedRelay(override){
 assert([266,267,268,270].includes(version),'supported release');
 // These three legacy transport suites deliberately open V266 rooms only. On V270,
 // keep them on the existing exact V268 isolated relay, and separately require the
 // exact V270 production health proof. Never run the legacy stress on production.
 if(version===270){
  const live='https://nocna-straza-relay.stefanstevic1996.workers.dev';
  const res=await fetch(live+'/health?clientRelease=270',{cache:'no-store',signal:AbortSignal.timeout(10000)});
  assert(res.ok,'V270 production relay reachable');const h=await res.json(),q=h.arenaQa||{};
  assert(h.arenaRelease===270&&h.actualServerRelease===270&&h.persistentMp===true&&h.cavePressure===true&&q.ok===true&&q.versionIntegrity===true,'V270 exact production relay proof');
  assert.equal(q.commit,'92d13ddc61f10884aa6f33258dd09967018ceb7c');assert.equal(q.actualSuiteCount,41);assert.equal(new Set(q.passed||[]).size,41);
  for(const name of ['tests/v270-team-audio.test.mjs','tests/v268-cave-pressure.test.mjs','tests/v268-final-hunt.test.mjs'])assert(q.passed.includes(name),'missing '+name);
  console.log('V270 production relay proof PASS; legacy transport suite uses pinned V268 isolated relay');
 }
 const transportVersion=version===270?268:version;
 const targets=override?[override]:transportVersion===268?[candidate]:transportVersion===267?[named,old]:[old];
 assert(targets.every(u=>(transportVersion===268?[candidate]:[old,named]).includes(u)),'explicit isolated Preview only');
 if(transportVersion===267)assert.match(expected||'',/^[a-f0-9]{40}$/,'pin exact V267 relay');
 let last='';
 for(let i=0;i<12;i++){
  for(const base of targets)try{
   const response=await fetch(base+'/health?clientRelease='+transportVersion+'&qa='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(5000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const h=await response.json(),q=h.arenaQa||{};
   assert(h.ok&&h.arenaBuild===168&&h.arenaRelease===transportVersion&&q.ok===true&&q.temple266===true,'release/QA mismatch');
   assert.equal(q.commit,transportVersion===268?candidateSha:transportVersion===267?expected:oldSha,'exact relay SHA');
   assert.equal(q.suites,transportVersion===268?candidateSuites:transportVersion===267?38:13,'complete server suites');
   if(transportVersion===268){
    assert(h.serverRelease===268&&h.actualServerRelease===268&&h.cavePressure===true&&h.persistentMp===true&&q.releaseVersion===268&&q.versionIntegrity===true,'V268 persistence and cave pressure not ready');
    assert.equal(new Set(q.passed||[]).size,candidateSuites,'all named V268 suites');
    for(const name of ['tests/v268-cave-pressure.test.mjs','tests/v268-final-hunt.test.mjs'])assert(q.passed.includes(name),'missing '+name);
    const legacy=await(await fetch(base+'/health?clientRelease=266',{signal:AbortSignal.timeout(5000)})).json();
    assert(legacy.arenaRelease===266&&legacy.actualServerRelease===268&&legacy.arenaQa?.commit===candidateSha,'legacy negotiation on V268');
   }
   if(transportVersion===267){
    assert(h.serverRelease===267&&h.persistentMp===true&&q.releaseVersion===267&&q.versionIntegrity===true,'V267 persistence not ready');
    assert.equal(new Set(q.passed||[]).size,38,'all named suites');
    // Original tests use V266 guest tickets: preserve that path on V267.
    const legacy=await(await fetch(base+'/health?clientRelease=266',{signal:AbortSignal.timeout(5000)})).json();
    assert(legacy.arenaRelease===266&&legacy.serverRelease===267&&legacy.arenaQa?.commit===expected,'legacy negotiation');
   }
   console.log('EXACT ISOLATED RELAY VERIFIED',base,q.commit,'V'+transportVersion);
   return {base,health:h,expected:q.commit};
  }catch(e){last=base+' '+String(e);console.log('Preview probe',last)}
  await sleep(3000);
 }
 throw Error('No exact isolated relay: '+last);
}
