// V169: fail closed unless the permanent game Worker serves the exact latest Village + voice files.
// Read-only: never creates rooms, transmits microphone data, or writes persistent game state.
import fs from 'node:fs';
import crypto from 'node:crypto';
const url='https://nocna-straza-v77.stefanstevic1996.workers.dev/';
const relay='https://nocna-straza-relay.stefanstevic1996.workers.dev/';
const files=['v253-android-live-refresh.js','v115-village.js','v165-classic-voice.js','v140-net-mode.js','v152-arena-audio.js','v178-workshop-social.js','v171-character-creator.js','v177-workshop.js','v174-independent-ai.js','v176-scenes.js','v266-temple-art.js','v172-character-voices.js','v173-ability-forge.js'];
const localHtml=fs.readFileSync('public/index.html','utf8');
const expectedRelay=Number(localHtml.match(/<meta name="ns-release" content="(\d+)"/)?.[1]);
if(!Number.isInteger(expectedRelay)||expectedRelay<168)throw Error('Missing expected production relay release');
const cfg=fs.readFileSync('.github/workflows/v205-native-deployment-verify.yml','utf8');
const manifest=JSON.parse(fs.readFileSync('docs/release-control.json','utf8'));
const relayPin=[268,270].includes(expectedRelay)?manifest.productionCandidateRelay:expectedRelay===267?(manifest.publishedVersion===267?manifest.publishedRelay:cfg.match(/EXPECTED_V267_PRODUCTION_RELAY_SHA: '([a-f0-9]{40})'/)?.[1]):null;
if([267,268,270].includes(expectedRelay)&&!/^[a-f0-9]{40}$/.test(relayPin||''))throw Error('Missing exact production relay pin');
const refs=Object.fromEntries(files.map(file=>{
 const prefix='./'+file+'?';
 const raw=[...localHtml.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1]).find(src=>src.startsWith(prefix));
 if(!raw)throw Error('Missing release asset '+file);
 return [file,raw];
}));
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');
const expected=Object.fromEntries(files.map(file=>[file,digest(fs.readFileSync('public/'+file))]));
let reason='unavailable';
for(let attempt=1;attempt<=16;attempt++){
 try{
  const marker='&verify='+encodeURIComponent(process.env.GITHUB_SHA||'main')+'-'+attempt;
  const home=await fetch(url+'?v170='+attempt,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(16000)});
  if(!home.ok)throw Error('game home HTTP '+home.status);
  const html=await home.text();
  if(digest(html)!==digest(localHtml))throw Error('LIVE HTML fingerprint mismatch');
  const localRelease=fs.readFileSync('public/index.html','utf8').match(/<meta name="ns-release" content="(\d+)"/)?.[1];
  if(localRelease&&!html.includes('<meta name="ns-release" content="'+localRelease+'">'))throw Error('Public homepage still serves a stale release');
  for(const file of files)if(!html.includes('src="'+refs[file]+'"'))throw Error('HTML is still referencing old '+file);
  const checks=await Promise.all(files.map(async file=>{
   const response=await fetch(new URL(refs[file].replaceAll('&amp;','&')+marker,url),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(16000)});
   if(!response.ok)throw Error(file+' HTTP '+response.status);
   const found=digest(Buffer.from(await response.arrayBuffer()));
   if(found!==expected[file])throw Error(file+' not deployed: '+found.slice(0,12)+' != '+expected[file].slice(0,12));
   return [file,found.slice(0,12)];
  }));
  const backend=await fetch(relay+'health?clientRelease='+expectedRelay+'&ui=249-'+attempt,{signal:AbortSignal.timeout(16000)}).then(r=>r.json());
  if(backend.ok!==true||backend.arenaBuild!==168||backend.arenaXp!==true||backend.arenaWorld?.w!==4200||backend.arenaWorld?.h!==4200||backend.arenaRelease!==expectedRelay)
    throw Error('Production relay is not the expected compatible release V'+expectedRelay+': '+JSON.stringify(backend));
  if(backend.lateJoinBuild<249||backend.hostAlias!==true||backend.waitlistNextRound!==true||backend.soloArena!==true)throw Error('Production relay lacks V249 waiting-host migration support');
  if(backend.arenaQa?.ok!==true||backend.arenaQa?.suites!==(expectedRelay===270?41:expectedRelay===268?40:expectedRelay===267?38:13)||backend.arenaQa?.temple266!==true||!/^[a-f0-9]{40}$/i.test(backend.arenaQa?.commit||''))throw Error('Production relay full QA proof missing');
  if(expectedRelay===267&&(backend.serverRelease!==267||backend.persistentMp!==true||backend.arenaQa?.commit!==relayPin||backend.arenaQa?.releaseVersion!==267||backend.arenaQa?.versionIntegrity!==true||new Set(backend.arenaQa?.passed||[]).size!==38))throw Error('V267 persistence QA proof missing');
  if(expectedRelay===268&&(backend.serverRelease!==268||backend.actualServerRelease!==268||backend.cavePressure!==true||backend.persistentMp!==true||backend.arenaQa?.commit!==relayPin||backend.arenaQa?.releaseVersion!==268||backend.arenaQa?.versionIntegrity!==true||new Set(backend.arenaQa?.passed||[]).size!==40||!['tests/v268-cave-pressure.test.mjs','tests/v268-final-hunt.test.mjs'].every(t=>backend.arenaQa.passed.includes(t))))throw Error('V268 production relay QA proof missing');
  if(expectedRelay===270&&(backend.serverRelease!==270||backend.actualServerRelease!==270||backend.cavePressure!==true||backend.persistentMp!==true||backend.arenaQa?.commit!==relayPin||backend.arenaQa?.releaseVersion!==268||backend.arenaQa?.versionIntegrity!==true||new Set(backend.arenaQa?.passed||[]).size!==41||!['tests/v268-cave-pressure.test.mjs','tests/v268-final-hunt.test.mjs','tests/v270-team-audio.test.mjs'].every(t=>backend.arenaQa.passed.includes(t))))throw Error('V270 production relay QA proof missing');
  console.log('LIVE VERIFIED: SAME PERMANENT GAME WORKER · EXACT HTML + ASSET SHA256 MATCH · RELAY V'+expectedRelay+' QA '+backend.arenaQa.suites+'/'+backend.arenaQa.suites+' '+JSON.stringify(Object.fromEntries(checks)));
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
   '### ✅ Release live · existing Noćna Straža link\n\nExact HTML and runtime asset SHA-256 match the GitHub release; the compatible production relay reports full QA and 4200 × 4200 XP support.\n');
  process.exit(0);
 }catch(error){reason=String(error);console.log('V170 live probe '+attempt+': '+reason)}
 if(attempt<16)await new Promise(resolve=>setTimeout(resolve,6500));
}
throw new Error('V170 not confirmed live: '+reason);
