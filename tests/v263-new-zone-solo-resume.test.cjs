'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const arena=fs.readFileSync('public/v140-net-mode.js','utf8');
const auth=fs.readFileSync('public/auth-v82.js','utf8');
assert.match(html,/name="ns-release" content="(?:26[34678]|270)"/);
assert.match(html,/CONTINUE RUN · NOVA ZONA/);
assert.match(html,/window\.NS140_ARENA\?\.resumeSolo\?\.\(\)===true/);
assert.match(html,/window\.NS140_ARENA\?\.savedSolo\?\.\(\)/);
assert.doesNotMatch(html,/function resumeNewVersion\(\)\{const d=getNewVersionSave/);
assert.match(html,/CLASSIC PARTIJE/);
assert.match(arena,/savedSolo:ns263SavedSolo,resumeSolo:ns263ResumeSolo/);
assert.match(arena,/ns263PersistSolo\(\);N\.ns264LastSavedAt=Date\.now\(\);A\(\)\?\.play\('wave'\)/);
assert.match(arena,/ns263DeleteFinishedSolo\(\)/);
assert.match(auth,/function isNewZoneRunKey/);
assert.match(auth,/isNewZoneRunKey\(k\)(?:\|\|isPersistentMpIndexKey\(k\))?\)\&\&!remoteSaved\.has\(k\)/);
const p=arena.indexOf(' // BEGIN V263 NEW ZONE INDEPENDENT SOLO CHECKPOINT');
const q=arena.indexOf(' // END V263 NEW ZONE INDEPENDENT SOLO CHECKPOINT',p);
assert(p>0&&q>p);
const script=arena.slice(p,q);
new vm.Script(script,'New Zone checkpoint implementation');
const storage=new Map(),events=[];
let account='profile-a',online=0,restoredWave=0;
const game={solo:true,phase:'running',me:{id:'p1',x:2030,y:2070,hp:100,maxHp:100,xp:13,xpNeed:160,level:2,spellMana:44,activeWeapon:'axe'},
 soloState:'play',soloWave:4,soloTick:1000,soloRunNonce:'run_abcdefgh1234',
 soloKills:20,soloChestSeq:2,soloUpgradeSeq:1,dropSeq:9,resultActiveTicks:900,resultBosses:1,
 rule:{mode:'normal',victory:false},explore:{invalid:false,drops:[],wave:4},expedition:{id:0},rescue:{phase:0},
 soloChests:[{id:1,opened:true}],soloDrops:[],weaponDrops:[],levelBossDone:[],breakState:{},
 rewardProfile:{id:'profile-a'}};
const window={NS82_CLOUD:{markDirty(){online++},flush(){return Promise.resolve(true)}},dispatchEvent:e=>events.push(e.type)};
const env={N:game,B:()=>({getActiveAccount:()=>({id:account}),NET:{role:''}}),
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 window,Event:class{constructor(type){this.type=type}},Date,Math,JSON,Number,Array,Object,String,RegExp,
 arenaRuleMode:m=>m,NS140_RELEASE:263,LAB:{enabled:false},arenaBreakPacket:()=>[0,[],[],0,0,0,0],
 arenaBreakRestore:()=>true,expCaveApplyRocks:z=>{assert.equal(z.id,0);return false},arenaExploreRestore:()=>{},startSolo:()=>true,
 arenaSpellInit:()=>{},localArenaLook:()=>({heroClass:'warrior'}),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
 arenaAcidClear:()=>true,startSoloHorde:w=>{restoredWave=w},resetArenaMap:()=>{}};
vm.createContext(env);vm.runInContext(script,env);
assert.equal(env.ns263PersistSolo(),true,'saves New Zone independently');
const key='ns140_v263_solo_profile-a';
const first=JSON.parse(storage.get(key));assert.equal(first.wave,4);assert.equal(first.hero.xp,13);
assert.equal(first.hero.activeWeapon,'axe');assert.equal(first.mode,'normal');
storage.set('nsx_v43_continue',JSON.stringify({mode:'classic',wave:80}));
storage.set('nsx_v259_new_release_continue_profile-a',JSON.stringify({mode:'classic',wave:50}));
assert.equal(env.ns263SavedSolo().wave,4,'Classic saves never override New Zone');
game.soloState='between';game.soloWave=5;game.me.xp=1000;
assert.equal(env.ns263PersistSolo(),false,'cannot save unfinished between state');
assert.equal(env.ns263SavedSolo().wave,4,'safe checkpoint unchanged');
game.soloState='play';game.soloWave=5;assert.equal(env.ns263PersistSolo(),true);
assert.equal(env.ns263SavedSolo().wave,5,'next wave becomes new checkpoint');
const checkpoint=env.ns263SavedSolo();
game.soloWave=1;game.soloTick=0;game.me.xp=0;game.me.hp=100;game.players=new Map();
game.soloCrowd={clear(){}};game.world={w:4200,h:4200};
assert.equal(env.ns263RestoreSolo(checkpoint),true);
assert.equal(game.soloWave,5);assert.equal(game.me.xp,1000);
assert.equal(game.soloTick,1000);assert.equal(restoredWave,5);
account='profile-b';assert.equal(env.ns263SavedSolo(),null,'profile isolation');
account='profile-a';
game.soloRunNonce='some-other-run';assert.equal(env.ns263DeleteFinishedSolo(),false);
game.soloRunNonce=checkpoint.runNonce;assert.equal(env.ns263DeleteFinishedSolo(),true);
assert.equal(storage.has(key),false);
assert.equal(storage.has('nsx_v43_continue'),true);
assert.equal(storage.has('nsx_v259_new_release_continue_profile-a'),true);
assert(online>=3&&events.includes('ns263-solo-saved'));
console.log('V263 PASS: New Zone checkpoint, Classic isolation, next-wave resume, cloud merge, profile separation, finish cleanup');
