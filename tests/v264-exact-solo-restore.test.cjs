'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const arena=fs.readFileSync('public/v140-net-mode.js','utf8');
const html=fs.readFileSync('public/index.html','utf8');
assert.match(html,/name="ns-release" content="(?:26[4678]|270)"/);
assert.match(html,/v140-net-mode\.js\?v=(264|266|267|268|270)&amp;release=\1/);
assert.match(html,/CONTINUE RUN · NOVA ZONA/);
assert.match(html,/XP '\+Math\.floor\(saved\.hero\?\.xp\|\|0\)/);
assert.match(arena,/if\(N\.solo&&N\.phase==='running'\)ns264PersistSolo\(true\)/);
assert.match(arena,/if\(Date\.now\(\)-\(N\.ns264LastSavedAt\|\|0\)>=8000\)ns264PersistSolo\(\)/);
assert.match(arena,/window\.addEventListener\('pagehide',\(\)=>ns264PersistSolo\(true\)\)/);
const a=arena.indexOf(' // BEGIN V263 NEW ZONE INDEPENDENT SOLO CHECKPOINT');
const b=arena.indexOf('function startSolo(){',a);
assert(a>0&&b>a);const script=arena.slice(a,b);
new vm.Script(script,'V264 checkpoint helpers');
const storage=new Map(),events=[],cloud=[];
let uid='profile-a',simTick=0,spawned=0;
const hero={id:'p1',x:2475,y:1327,hp:23,maxHp:110,xp:53,xpNeed:160,level:1,activeWeapon:'axe',spellMana:31};
const mobs=[{id:9,kind:'goblin',x:2451,y:1325,hp:17,maxHp:50},{id:10,kind:'troll',x:2405,y:1355,hp:0,maxHp:600,deadUntil:1300}];
const n={solo:true,phase:'running',me:hero,soloState:'play',soloWave:7,soloTick:1200,soloRunNonce:'r_independent_123456',
 soloKills:12,soloChestSeq:1,soloUpgradeSeq:0,dropSeq:15,soloTotal:19,soloReserve:6,soloBatch:2,soloSwing:1190,soloInvul:1210,
 soloMobs:mobs,soloChests:[],soloDrops:[{id:15,value:45,x:2310,y:1200,expires:2100}],
 weaponDrops:[{id:2,x:2222,y:1250,weapon:'sword'}],levelBossDone:[],breakState:{},acidShots:[],pings:[],
 resultActiveTicks:1100,runElapsedTicks:1200,resultBosses:0,rule:{mode:'normal',victory:false},explore:{invalid:false,drops:[],wave:7},
 expedition:{id:0},rescue:{},rewardProfile:{id:'profile-a'},players:new Map(),soloCrowd:{clear(){}},world:{w:4200,h:4200}};
const env={N:n,LAB:{enabled:false},NS140_RELEASE:264,B:()=>({getActiveAccount:()=>({id:uid}),NET:{role:''}}),
 window:{NS82_CLOUD:{markDirty(){cloud.push('dirty')},flush(){cloud.push('flush');return Promise.resolve(true)}},dispatchEvent:e=>events.push(e.type)},
 Event:class{constructor(t){this.type=t}},Date,Math,JSON,Number,Array,Object,Map,String,RegExp,
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 arenaRuleMode:m=>m,arenaBreakPacket:()=>[0,[],[],0,0,0,0],arenaBreakRestore:()=>true,expCaveApplyRocks:(z)=>{assert.equal(z.id,0,'outdoor checkpoint does not need cave geometry');return false},
 arenaExploreRestore:()=>{},arenaSpellInit:()=>{},localArenaLook:()=>({heroClass:'warrior'}),
 clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),arenaAcidClear:()=>true,resetArenaMap:()=>{},startSoloHorde:()=>{spawned++},
 startSolo:()=>true};
vm.createContext(env);vm.runInContext(script,env);
assert.equal(env.ns264PersistSolo(true),true,'manual/exit save should persist');
let data=JSON.parse(storage.get('ns140_v263_solo_profile-a'));assert.equal(data.schema,2);
assert.equal(data.runElapsedTicks,1200);assert.equal(data.wave,7);assert.equal(data.hero.hp,23);assert.equal(data.hero.x,2475);assert.equal(data.hero.xp,53);
assert.equal(data.mobs[0].hp,17);assert.equal(data.mobs[1].hp,0);
assert.equal(data.drops.length,1);
assert(cloud.includes('dirty')&&cloud.includes('flush'),'force save triggers cloud upload');
n.me={id:'p1',x:2030,y:2070,hp:100,maxHp:110,xp:0,level:1};n.soloMobs=[];n.soloDrops=[];n.soloWave=1;n.soloTick=0;
assert.equal(env.ns263RestoreSolo(env.ns263SavedSolo()),true);
assert.equal(spawned,0,'exact restore must not recreate mobs');
assert.equal(n.soloWave,7);assert.equal(n.me.x,2475);assert.equal(n.me.y,1327);assert.equal(n.me.hp,23);assert.equal(n.me.xp,53);
assert.equal(n.soloMobs[0].hp,17);assert.equal(n.soloMobs[1].hp,0);assert.equal(n.soloDrops[0].value,45);
assert.equal(n.soloReserve,6);assert.equal(n.soloBatch,2);assert.equal(n.soloTick,1200);assert.equal(n.runElapsedTicks,1200);
uid='profile-b';assert.equal(env.ns263SavedSolo(),null,'isolates profile B');
uid='profile-a';
n.phase='idle';assert.equal(env.ns264PersistSolo(),false,'not available outside combat');
n.phase='running';n.me.hp=0;assert.equal(env.ns264PersistSolo(),false,'never saves a terminal dead player over valid save');
n.me.hp=23;n.soloState='between';n.soloChoice={kind:'chest',id:8,options:['damage','speed'],until:Date.now()+5000};
assert.equal(env.ns264PersistSolo(),true,'save safe choice state between waves');
data=env.ns263SavedSolo();assert.equal(data.soloState,'between');
console.log('V264 PASS exact position/HP/XP, enemy health, dead mobs, loot, profile, cloud, and interwave state');
