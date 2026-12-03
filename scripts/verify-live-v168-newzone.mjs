// V168 read-only permanent Worker verification: no secrets, production writes or fake green checks.
import fs from 'node:fs';
import crypto from 'node:crypto';
const game='https://nocna-straza-v77.stefanstevic1996.workers.dev/';
const relay='https://nocna-straza-relay.stefanstevic1996.workers.dev/';
const files=['v140-net-mode.js','v157-arena-scenery.js','v152-arena-audio.js'];
const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
const localHtml=fs.readFileSync('public/index.html','utf8');
const expectedRelease=Number(localHtml.match(/<meta name="ns-release" content="(\d+)"/)?.[1]);
if(![266,267,268].includes(expectedRelease))throw Error('Unsupported release');
const refs=Object.fromEntries(files.map(name=>{const prefix='./'+name+'?';const ref=[...localHtml.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1]).find(x=>x.startsWith(prefix));if(!ref)throw Error('Missing release asset '+name);return [name,ref]}));
const expect=Object.fromEntries(files.map(name=>[name,hash(fs.readFileSync('public/'+name))]));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let lastProblem='';
for(let attempt=1;attempt<=15;attempt++){
 try{
  const check='?v168='+encodeURIComponent(process.env.GITHUB_SHA||'main')+'-'+attempt;
  const res=await fetch(game+check,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw new Error('Game homepage HTTP '+res.status);
  const html=await res.text();
  if(hash(html)!==hash(localHtml))throw Error('Exact LIVE HTML mismatch');
  for(const name of files)if(!html.includes('src="'+refs[name]+'"'))throw Error('Public HTML not yet referencing '+refs[name]);
  const [source,health]=await Promise.all([
   Promise.all(files.map(name=>fetch(game+name+check,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)})
      .then(async r=>{if(!r.ok)throw Error(name+' HTTP '+r.status);return [name,hash(Buffer.from(await r.arrayBuffer()))]}))),
   fetch(relay+'health?clientRelease='+expectedRelease+'&'+check.slice(1),{signal:AbortSignal.timeout(20000)}).then(r=>r.json())
  ]);
  const actual=Object.fromEntries(source);
  for(const name of files)if(actual[name]!==expect[name])
    throw Error(name+' hash mismatch: live '+actual[name].slice(0,12)+' GitHub '+expect[name].slice(0,12));
  if(health.arenaRelease!==expectedRelease||health.arenaBuild!==168||health.arenaWorld?.w!==4200||health.arenaXp!==true)
   throw Error('Relay is not running V168+ 4200 world/EXP: '+JSON.stringify(health));
  if(expectedRelease===268){
   const manifest=JSON.parse(fs.readFileSync('docs/release-control.json','utf8'));
   const q=health.arenaQa||{};
   if(health.actualServerRelease!==268||health.serverRelease!==268||health.cavePressure!==true||health.persistentMp!==true||q.ok!==true||q.releaseVersion!==268||q.commit!==manifest.productionCandidateRelay||q.suites!==40||new Set(q.passed||[]).size!==40||!['tests/v268-cave-pressure.test.mjs','tests/v268-final-hunt.test.mjs'].every(t=>q.passed.includes(t)))throw Error('V268 exact production relay proof missing');
   const denied=await fetch(relay+'arena/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientRelease:268,authToken:'invalid-release-smoke-token',code:'QATEST',seats:['p1']}),signal:AbortSignal.timeout(10000)});
   const error=await denied.json();if(denied.status!==403||error.error!=='verified_account_required')throw Error('Production V268 invalid identity not rejected before room allocation');
  }
  console.log('V168 LIVE VERIFIED: SAME PERMANENT WORKER, NEW ZONE+SCENERY+AUDIO SHA256 MATCH, RELAY BUILD 168',
    JSON.stringify(Object.fromEntries(source.map(([n,h])=>[n,h.slice(0,12)]))));
  if(process.env.GITHUB_STEP_SUMMARY){
   fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    '### ✅ V168 New Zone LIVE on existing Noćna Straža URL\n\n'+game+
    '\n\n4200×4200, blue XP crystals, local sound. Exact SHA-256 matches GitHub on all three assets. Relay build 168 confirmed.\n');
  }
  process.exit(0);
 }catch(e){lastProblem=String(e);console.log('V168 live check '+attempt+': '+lastProblem)}
 if(attempt<15)await pause(8000);
}
throw new Error('V168 game NOT VERIFIED LIVE despite GitHub merge: '+lastProblem);
