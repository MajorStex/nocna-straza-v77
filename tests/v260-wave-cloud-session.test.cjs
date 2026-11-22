'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('public/index.html','utf8');
const auth=fs.readFileSync('public/auth-v82.js','utf8');
const arena=fs.readFileSync('public/v140-net-mode.js','utf8');
assert.match(html,/<meta name="ns-release" content="260"/);
assert.match(html,/function autoSave\(\)\{[\s\S]*?const stable=\[old,backupBefore\]\.find\(d=>validContinue\(d\)&&d\._waveStart===true/);
assert.match(html,/cage95:NS95_CAGE\.save\(\),runNonce,_waveStart:true\}/);
assert.match(html,/NSX\.start\(opts\);NS95_CAGE\.reset\(\)/);
assert.match(html,/voiceLine\('preview',true\);if\(!NET\.role&&G\.runType==='default'&&!opts\.restoreFromSave\)NSX\.autoSave\(\)/);
assert.match(html,/d\.time>=4\|\|\(d\._waveStart===true&&d\.time>=0\)/);
const start=html.indexOf(' function autoSave(){',html.indexOf('const NSX=(()=>{'));
const end=html.indexOf(' function tutorialSteps(){',start);assert(start>0&&end>start);
const slice=html.slice(start,end);
new vm.Script(slice);
const saved=new Map();let acct='one',cloudWrites=0;
const env={NET:{role:'',phase:'idle'},G:{mode:'play',runType:'default',debugRun:false,runSettled:false,
 time:0,wave:1,level:1,xp:0,xpNeed:100,kills:0,players:[{x:100,y:110,hp:98,maxHp:100,weapon:'sword'}],
 mobs:[{type:'goblin',x:320,y:300,hp:30}],ns100RotfiendWaves:new Set()},
 progress:{cave:{active:false}},props:[],runNonce:'run-unique',
 localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},
 read:(k,v)=>{try{return JSON.parse(saved.get(k))??v}catch{return v}},
 write:(k,v)=>{saved.set(k,JSON.stringify(v));return true},SAVE_KEY:'nsx_v43_continue',
 newSaveKey:()=> 'nsx_v259_new_release_continue_'+acct,resumeSchema:()=>1,loadedRelease:()=>260,
 getActiveAccount:()=>({id:acct}),Date,Number,Math,JSON,Object,Array,Set,console,
 opt:{difficulty:'normal',role:'guardian'},
 NS91:{save:()=>({a91:0})},NS92_CHALLENGES:{saveRun:()=>({})},NS95_CAGE:{save:()=>({})},
 $x:()=>({classList:{toggle(){}}}),updateResumeButton:()=>{},
 window:{NS82_CLOUD:{online:true,markDirty(){cloudWrites++},flush(){return Promise.resolve(true)}}}};
vm.createContext(env);vm.runInContext(slice,env,{timeout:1000});
assert.equal(env.autoSave(),true);
const first=JSON.parse(saved.get('nsx_v43_continue'));assert.equal(first.time,0);assert.equal(first._waveStart,true);
env.G.time=17;env.G.kills=50;env.G.players[0].hp=6;env.G.players[0].weapon='axe';env.G.mobs=[];
assert.equal(env.autoSave(),true);assert.equal(saved.get('nsx_v43_continue'),JSON.stringify(first));
assert.equal(cloudWrites,1,'mid-wave progress is not synced as checkpoint');
env.G.wave=2;env.G.time=38;env.G.players[0].hp=60;
assert.equal(env.autoSave(),true);const next=JSON.parse(saved.get('nsx_v43_continue'));
assert.equal(next.wave,2);assert.equal(next.players[0].hp,60);
env.G.wave=2;env.G.time=50;env.G.players[0].hp=1;env.autoSave();
assert.equal(JSON.parse(saved.get('nsx_v43_continue')).players[0].hp,60);
assert.equal(cloudWrites,2);assert.equal(env.getSave().wave,2);
const helper=auth.slice(auth.indexOf('function isRunSaveKey('),auth.indexOf('function byteLength('));
const cloud={};vm.createContext(cloud);vm.runInContext(helper,cloud);
const run=(runNonce,wave,savedAt)=>JSON.stringify({account:'one',runNonce,wave,savedAt});
assert(cloud.isRunSaveKey('nsx_v43_continue'));
assert(cloud.isRunSaveKey('nsx_v259_new_release_continue_one'));
assert(cloud.newerCloudRun(run('r',9,200),run('r',8,300)),'higher wave wins within same run');
assert(!cloud.newerCloudRun(run('r',8,100),run('r',9,200)),'lower wave loses');
assert(cloud.newerCloudRun(run('new',1,500),run('old',30,300)),'new run ordered by time');
assert.match(auth,/sdk\.runTransaction\(db,async tx=>/);
assert.match(auth,/getDocsFromServer\(sdk\.query\(col/);
assert.match(auth,/known\.get\(w\.key\)!==existing\.value/);
assert.match(arena,/clientRelease:NS140_CLIENT_RELEASE/);
assert.match(arena,/m\.clientRelease!==NS140_CLIENT_RELEASE/);
assert.match(arena,/e\?\.code===4409/);
assert.match(arena,/data\.clientRelease!==NS140_CLIENT_RELEASE/);
console.log('V260 WAVE / CLOUD / SESSION PASS: checkpoint immutable, first wave valid, cloud guarded, MP pinned');
