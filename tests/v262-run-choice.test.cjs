'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8'),auth=fs.readFileSync('public/auth-v82.js','utf8'),arena=fs.readFileSync('public/v140-net-mode.js','utf8');
assert.match(html,/name="ns-release" content="(?:26[234678]|270)"/);
for(const id of ['ns262RunPicker','ns262RunSelect','ns262RunContinue','ns262RunRefresh','ns262VersionNotice'])
 assert(html.includes('id="'+id+'"'),id+' must exist');
const p=html.indexOf(' function autoSave(){',html.indexOf('const NSX=(()=>{'));
const q=html.indexOf(' function tutorialSteps(){',p);assert(p>0&&q>p);
const slice=html.slice(p,q);new vm.Script(slice);
const store=new Map(),events={};let active='one';
const read=(k,v)=>{try{return JSON.parse(store.get(k))??v}catch{return v}};
const write=(k,v)=>{store.set(k,JSON.stringify(v));return true};
const elements={
 nsResumeBtn:{classList:{toggle(){}}},
 ns259ResumeNewBtn:{classList:{toggle(){}},textContent:''},
 ns262RunPicker:{classList:{toggle(n,v){events.panelHidden=v}}},
 ns262RunSelect:{tagName:'SELECT',value:'',textContent:'',items:[],append(e){this.items.push(e)}}
};
const env={localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),key:i=>[...store.keys()][i],get length(){return store.size}},
 read,write,SAVE_KEY:'nsx_v43_continue',newSaveKey:()=> 'nsx_v259_new_release_continue_'+active,
 resumeSchema:()=>1,loadedRelease:()=>262,getActiveAccount:()=>({id:active}),
 Date,Number,Math,Array,Object,Set,Map,JSON,console,
 document:{createElement:tag=>({tag,value:'',textContent:''})},$x:id=>elements[id]||null,
 NET:{role:'',phase:'idle'},G:{mode:'play',runType:'default',runSettled:false,debugRun:false,specialMode:'normal',
 wave:3,time:101,level:4,xp:0,xpNeed:120,kills:15,players:[{hp:80,maxHp:100,weapon:'sword',x:200,y:250}],mobs:[],ns100RotfiendWaves:new Set()},
 progress:{cave:{active:false}},props:[],runNonce:'run-A-1234',
 opt:{difficulty:'normal',role:'guardian'},NS91:{save:()=>({})},NS92_CHALLENGES:{saveRun:()=>({})},NS95_CAGE:{save:()=>({})},
 window:{NS82_CLOUD:{online:false},addEventListener(){},NS140_ARENA:{savedSolo:()=>null}}};
vm.createContext(env);vm.runInContext(slice,env);
assert(env.autoSave(),'first run saved');
const runA=[...store.keys()].find(k=>k.startsWith('nsx_v262_run_'));assert(runA);
const first=JSON.parse(store.get(runA));assert.equal(first.wave,3);
env.G.players[0].weapon='legendary_blade';env.G.time=150;env.G.kills=100;env.autoSave();
assert.equal(JSON.parse(store.get(runA)).players[0].weapon,'sword','1A: weapon picked midwave must not persist');
env.runNonce='run-B-5678';env.G.wave=1;env.G.time=0;env.G.kills=0;env.G.players[0].weapon='sword';
env.clearSave();assert(env.autoSave(),'second independent run');
const all=env.availableRuns();assert.equal(all.length,2,'2B: two distinct SOLO runs');
assert(all.some(v=>v.data.runNonce==='run-A-1234'&&v.data.wave===3));
assert(all.some(v=>v.data.runNonce==='run-B-5678'&&v.data.wave===1));
env.updateResumeButton();assert.equal(events.panelHidden,false);
const chosen=all.find(v=>v.data.runNonce==='run-A-1234');let restored=null;
env.resume=d=>{restored=d;return true};
elements.ns262RunSelect.value=chosen.key;
assert.equal(env.resumeSelectedRun(),true);assert.equal(restored.wave,3);
assert.equal(env.availableRuns().length,2,'selecting must never erase the other run');
assert.match(auth,/function isRunArchiveKey\(k\)/);
assert.match(auth,/isRunSaveKey\(k\).*isRunArchiveKey\(k\)/);
assert.match(auth,/isRunArchiveKey\(k\)\|\|isNewZoneRunKey\(k\)(?:\|\|isPersistentMpIndexKey\(k\))?\)\&\&!remoteSaved\.has\(k\)/);
assert.match(auth,/isRunArchiveKey\(k\)\|\|isNewZoneRunKey\(k\)(?:\|\|isPersistentMpIndexKey\(k\))?\)\&\&!local\.has\(k\)/);
assert.match(arena,/function ns262VersionMismatch\(\)/);
assert.doesNotMatch(arena,/b\.leaveLobby\?\.\(\)/);
assert.match(arena,/window\.NS109_VILLAGE\?\.open\?\.\(\)/);
assert.match(arena,/const b=B\(\),inLobby=b\.NET\?\.phase==='lobby'/);
assert.match(arena,/d\.clientRelease!==Number\(NS140_RELEASE\)/);
assert.match(arena,/e\?\.code===4409/);
assert.match(arena,/m\.t==='versionMismatch'/);
assert.match(arena,/clientRelease:Number\(NS140_RELEASE\)/);
// Execute the actual mismatch handler in isolation: leave the lobby connected,
// enter Village, and display a clear reason without forcing the main menu.
const mismatchStart=arena.indexOf('function ns262VersionMismatch(){');
const mismatchEnd=arena.indexOf('function acceptOffer(d){',mismatchStart);
assert(mismatchStart>0&&mismatchEnd>mismatchStart);
let stopped=0,leftRoom=0,enteredVillage=0,message='',hint='';
const mismatchBridge={NET:{role:'guest',phase:'lobby'},leaveLobby(){leftRoom++},toast(msg){message=msg}};
const notice={classList:{remove(){}},textContent:''};
const ui={
 ns109Hint:{set textContent(value){hint=value},get textContent(){return hint}},
 ns262VersionNotice:notice
};
const mismatchCtx={
 stop(){stopped++},B:()=>mismatchBridge,
 document:{getElementById:id=>ui[id]||null},
 window:{NS109_VILLAGE:{open(){enteredVillage++;return true}}}
};
vm.createContext(mismatchCtx);
vm.runInContext(arena.slice(mismatchStart,mismatchEnd),mismatchCtx);
assert.equal(mismatchCtx.ns262VersionMismatch(),false);
assert.equal(stopped,1);assert.equal(leftRoom,0,'3A cannot disconnect the lobby');
assert.equal(enteredVillage,1,'3A must open Village');
assert.match(message,/Village/);assert.match(hint,/sledeće/);
assert.match(notice.textContent,/Village/);
console.log('V262 PASS: 1A no mid-wave weapon, 2B independent cloud runs, 3A incompatible MP stays in Village');
