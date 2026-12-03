const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('public/v140-net-mode.js','utf8');const block=src.slice(src.indexOf('// BEGIN V268 FINAL HUNT'),src.indexOf('// END V268 FINAL HUNT'));
const {arenaFinalHuntStep:step,arenaFinalHuntSpeed:speed}=new Function(block+';return {arenaFinalHuntStep,arenaFinalHuntSpeed}')();
const p={id:'p1',x:2100,y:2100,hp:100,online:true},players=new Map([['p1',p]]),world={w:4200,h:4200};
const nav={walkable:(x,y)=>x>30&&y>30&&x<4170&&y<4170,clearPath:()=>true};
const m={id:7,kind:'goblin',hp:31,maxHp:55,x:250,y:250,attackAt:0};
const boss={id:95,kind:'boss',hp:440,x:260,y:260};
const mobs=[m,boss];const run=(a,b,reserve=0,enabled=true)=>{for(let i=a;i<=b;i++)step(mobs,players,world,nav,i*30,60,reserve,enabled)};
run(1,15,2);assert.equal(m.huntAge,0);run(16,44);assert.equal(m.huntBoost,1);run(45,45);assert.equal(m.huntBoost,1.2);run(46,60);assert.equal(m.huntBoost,1.4);assert.equal(m.x,250);
run(61,75);assert.equal(m.huntWarp,1);assert.equal(m.hp,31);assert.equal(m.id,7);assert.equal(mobs.length,2);assert.equal(boss.x,260);assert(Math.hypot(m.x-p.x,m.y-p.y)>=1080);
m.x=p.x+120;m.y=p.y;assert.equal(speed(m,players),1);
const copy=JSON.parse(JSON.stringify(m));assert.equal(copy.huntAge,60);run(76,76,1);assert.equal(m.huntAge,0);assert.equal(m.huntBoost,1);
const blocked={id:8,kind:'crawler',hp:20,x:250,y:250,huntAge:59,huntStall:20};step([blocked],players,world,{walkable:()=>false,clearPath:()=>false},30,60,0,true);assert.equal(blocked.x,250);
const other={id:'p2',online:true,hp:100,x:250,y:250};players.set(other.id,other);blocked.huntAge=59;step([blocked],players,world,nav,60,60,0,true);assert.equal(blocked.x,250);
console.log('V268 FINAL HUNT PASS: reserve gating, grace, escalation, collision/observer guards, identity and HP preservation, boss exclusion, near-speed reset, persistence');

 // Screenshot regression: wave 15, 1/124 remaining, trapped inside the old 1350-unit exclusion radius.
const hero={id:'p1',x:2100,y:2100,hp:52,online:true},team=new Map([['p1',hero]]);
const trapped={id:124,kind:'crawler',hp:17,maxHp:100,x:2700,y:2100,bodyRadius:20};
const origin={x:trapped.x,y:trapped.y};
const nearNav={walkable:nav.walkable,clearPath:(x,y)=>Math.hypot(x-origin.x,y-origin.y)>1};
for(let i=1;i<=14;i++)step([trapped],team,world,nearNav,i*30,124,0,true);
assert.equal(trapped.x,origin.x,'normal path recovery gets time before fallback');
step([trapped],team,world,nearNav,450,124,0,true);
assert.equal(trapped.huntWarp,1,'last stuck enemy must recover even near player');
assert.equal(trapped.id,124);assert.equal(trapped.hp,17);assert.equal(hero.hp,52);
assert(trapped.attackAt>=540&&trapped.heavyNext>=540,'three seconds attack grace');
assert(Math.hypot(trapped.x-hero.x,trapped.y-hero.y)>=240);
assert(nearNav.walkable(trapped.x,trapped.y,23));
const walking={id:125,kind:'goblin',hp:30,x:3100,y:2100};
for(let i=1;i<=25;i++){walking.x-=20;step([walking],team,world,nav,i*30,124,0,true)}
assert(!walking.huntWarp,'enemy making progress must not be relocated');
const stalled={id:126,kind:'goblin',hp:30,x:2650,y:2100};
for(let i=1;i<=15;i++)step([stalled],team,world,nav,i*30,124,0,true);
assert.equal(stalled.huntWarp,1,'stationary enemy with clear path also recovers');
const unsafe={id:127,kind:'goblin',hp:30,x:2700,y:2100};
for(let i=1;i<=20;i++)step([unsafe],team,world,{walkable:()=>false,clearPath:()=>false},i*30,124,0,true);
assert(!unsafe.huntWarp,'no teleport into unsafe geometry');
const spectator={id:'p2',online:true,hp:0,knocked:true,x:2700,y:2100};
team.set(spectator.id,spectator);
const observed={id:128,kind:'goblin',hp:30,x:2700,y:2100};
for(let i=1;i<=20;i++)step([observed],team,world,nearNav,i*30,124,0,true);
assert(!observed.huntWarp,'no recovery on top of a connected downed teammate');
console.log('V268 last survivor 1/124 PASS: nearby blockage, stalled movement, fair grace, progress and observer guards');

 // Continuous-wave regression: keep old actors, preserve HP, no duplicate IDs, never bypass pending spawns or crowd cap.
const carryStart=src.indexOf('// BEGIN V268 CONTINUOUS WAVE'),carryEnd=src.indexOf('// END V268 CONTINUOUS WAVE',carryStart);
assert(carryStart>=0&&carryEnd>carryStart);
const carryFns=new Function('const arenaIngressCap=w=>Math.min(38,12+Math.floor(Math.max(0,w-1)*1.5));const arenaIngressFirst=w=>Math.min(9,4+Math.floor((w-1)/4)+(w%10===0?3:0));'+src.slice(carryStart,carryEnd)+';return {arenaCarryReady,arenaCarryMerge}')();
const oldWave=[{id:1,hp:7,bornWave:14},{id:2,hp:9},{id:95,hp:300,kind:'troll'},{id:3,hp:0}];
assert(carryFns.arenaCarryReady(oldWave,0,15));assert(!carryFns.arenaCarryReady(oldWave,1,15));
const carryFresh=[{id:1,hp:40},{id:2,hp:60},{id:3,hp:80}];
const combined=carryFns.arenaCarryMerge(oldWave,carryFresh,16,450);
assert.equal(combined.length,6);assert.equal(new Set(combined.map(m=>m.id)).size,6);assert.equal(combined[0],oldWave[0]);assert.equal(combined[2].hp,300);
assert.equal(combined[3].bornWave,16);assert(combined[3].attackAt>=480);
assert(carryFns.arenaCarryReady(combined,0,16));assert(!carryFns.arenaCarryReady([...combined,{id:99,hp:1,bornWave:16}],0,16));
assert(!carryFns.arenaCarryReady(Array.from({length:38},(_,id)=>({id,hp:1,bornWave:14})),0,16));
console.log('V268 continuous wave PASS: retained HP and actors, repeated carry, unique IDs, reserve and population caps');

const timeStart=src.indexOf('function arenaRunTime('),timeEnd=src.indexOf('function arenaTimerVisible(',timeStart);
const runFormat=new Function(src.slice(timeStart,timeEnd)+';return arenaRunTime')();
assert.equal(runFormat(0),'00:00:00');assert.equal(runFormat(17733),'04:55:33');assert.equal(runFormat(359999),'99:59:59');assert.equal(runFormat(360001),'100:00:01');assert.equal(runFormat(3600001),'1000:00:01');
assert(src.includes("localStorage.getItem('ns268ShowTimer')!=='0'"));
assert(src.includes('runElapsedTicks:N.runElapsedTicks||0'));assert(src.includes('d.runElapsedTicks??d.tick'));
assert(src.includes('m.runElapsedTicks'));assert(src.includes('ns268Kills'));assert(src.includes('elapsedSeconds??s.seconds'));
console.log('V268 timer PASS: 100+ hours, persisted authoritative timer wiring, default-on preference and results');
