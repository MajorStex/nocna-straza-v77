'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const client=fs.readFileSync(path.join(__dirname,'../public/v140-net-mode.js'),'utf8');
for(const m of [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(x=>!/\bsrc=/.test(x[1])))
 new Function(m[2]);
new Function(client);
assert.match(html,/const NS140_TEMP_UNLOCK_LEVEL=0/,'V164 temporary New Zone unlock starts at level 0');
assert.match(html,/\['arena140','NOVA ZONA[^]*?,NS140_TEMP_UNLOCK_LEVEL\]/,'solo New Zone is available from level 0');
assert.match(client,/const NS140_TEMP_UNLOCK_LEVEL=0/,'independent arena client must accept level 0');
assert.match(client,/currentProfileLevel\?\.\(\)<NS140_TEMP_UNLOCK_LEVEL/,'solo and guest client use temporary public level gate');
assert.match(html,/<option value="arena140">/,'host can select mode in lobby');
assert.match(html,/if\(selectedMode==='arena140'\)[\s\S]{0,450}NS140_ARENA\.startHost\(/,
 'new arena branches before legacy startGame call');
assert.match(html,/data\.t==='arena140Offer'/,'guests receive transfer over old lobby');
assert.match(html,/window\.NS140_ARENA\?\.active/,'single shared requestAnimationFrame loop');
const arenaAsset=html.match(/src="\.\/v140-net-mode\.js\?v=(\d+)(?:&amp;release=(\d+))?"/);assert(arenaAsset&&Number(arenaAsset[1])>=168,'V140 module must be served by frontend');const release=Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]);assert.equal(Number(arenaAsset[2]),release,'arena cache release matches game release');
assert.match(client,/\/arena\/create/,'host reserves independent server');
assert.match(client,/\/arena\/'\+match/,'new WebSocket endpoint is not the old room path');
// V263 adds local checkpoint writes ONLY inside its isolated SOLO helper block.
const soloCheckpoint=client.match(/\/\/ BEGIN V263 NEW ZONE INDEPENDENT SOLO CHECKPOINT[\s\S]*?\/\/ END V263 NEW ZONE INDEPENDENT SOLO CHECKPOINT/)?.[0]||'';
assert(soloCheckpoint.includes('localStorage.setItem(key,raw)'),'checkpoint write must be explicit and isolated');
assert.match(soloCheckpoint,/if\(!N\.solo\|\|N\.phase!=='running'/,'MP must not write SOLO checkpoint');
const preciseCheckpoint=client.match(/\/\/ BEGIN V264 PRECISE NEW ZONE SOLO RESUME[\s\S]*?\/\/ END V264 PRECISE NEW ZONE SOLO RESUME/)?.[0]||'';
assert(preciseCheckpoint.includes('localStorage.setItem(key,raw)'),'precise SOLO write isolated');
const mpPointer=client.match(/\/\/ BEGIN V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT[\s\S]*?\/\/ END V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT/)?.[0]||'';
if(release>=267){
 assert(mpPointer,'account-owned MP index helper required');
 assert.equal((mpPointer.match(/localStorage\.setItem\(/g)||[]).length,2,'only pointer and tombstone writes permitted');
 assert.match(mpPointer,/localStorage\.setItem\(key,JSON\.stringify\(row\)\)/);
 assert.match(mpPointer,/localStorage\.setItem\(key,JSON\.stringify\(\{\.\.\.old,active:false,savedAt:Date\.now\(\)\}\)\)/);
 assert.match(mpPointer,/row\.account===account/);
 assert.match(mpPointer,/const row=\{schema:265,account,match,seat,wave:/);
 assert.doesNotMatch(mpPointer,/sendSnapshot|ns132SendMotion|performAttack|coopXP|awardMP/);
}
const timerPreferenceWrite="localStorage.setItem('ns268ShowTimer',arenaTimerVisible()?'0':'1')";
assert(client.includes(timerPreferenceWrite),'V268 timer display preference is local only');
const clientWithoutSoloCheckpoint=client.replace(soloCheckpoint,'').replace(preciseCheckpoint,'').replace(mpPointer,'').replace(timerPreferenceWrite,'');
assert.doesNotMatch(clientWithoutSoloCheckpoint,/sendSnapshot|ns132SendMotion|performAttack|coopXP|awardMP|localStorage\.setItem/,
 'arena client cannot accidentally use legacy combat/netcode or award saved XP');
assert.match(client,/N\.pending=N\.pending\.filter\(e=>e\.seq>ack\)/,'ACK-based input reconciliation');
assert.match(client,/N\.ws\?\.readyState===1&&now-N\.lastInput>=\(N\.paused\?500:50\)/,'bounded client input rate and fewer packets on pause');
assert.match(client,/!N\.netStalled&&!N\.rejoinCorrection&&N\.tick>=0&&N\.ws\?\.readyState===1/,'block input until authoritative state returns');
assert.match(client,/Math\.hypot\(N\.me\.x-N\.me\.tx,N\.me\.y-N\.me\.ty\)/,'max prediction drift guard');
assert.match(html,/id="ns140ModeMultiplayer"/,'separate multiplayer button available on mode chooser');
assert.match(html,/SINGLEPLAYER — NOVA ZONA \(OFFLINE\)/,'new mode has visible solo button');
assert.match(html,/NS140_ARENA\?\.startSolo\?\.\(ns197Rule\)/,'solo starts from the mode selector');
assert.match(client,/function startSolo\(\)/,'client provides independent solo entry');
const soloSource=client.slice(client.indexOf('function startSolo()'),client.indexOf('function stepSolo('));
assert.ok(!/fetch\(|new WebSocket|\.send\(/.test(soloSource),'solo must not connect to Cloudflare or send remote commands');
assert.match(client,/function stepSolo\(dt\)/,'offline movement and automatic combat have a local simulation');
assert.doesNotMatch(client,/ns140Hit|attackHeld|N\.attack/,'New Zone must never require a manual Attack control');
assert.match(client,/if\(wasSolo\).*showPreRun/,'back to solo choose-mode, not multiplayer lobby');
console.log('V164 frontend + solo QA PASS: temporary account-level 0 gate, isolated lobby handoff, no old gameplay, syntax and input bounds');

assert.match(html,/NS140_ARENA\.startHost\(ns197Rule\)/,'host selects the same authoritative mode');
if(release>=267)assert.match(client,/JSON\.stringify\(\{code,seats,mode,clientRelease:Number\(NS140_RELEASE\),authToken:await ns265AuthToken\(\)\}\)/,'room creation sends exact release and verified account token');
else assert.match(client,/JSON\.stringify\(\{code,seats,mode,clientRelease:Number\(NS140_RELEASE\)\}\)/,'room creation sends chosen rules and exact client release for rolling compatibility');
