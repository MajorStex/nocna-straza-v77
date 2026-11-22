'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const start=html.indexOf(' function autoSave(){',html.indexOf("const NSX=(()=>{"));
const end=html.indexOf(' function tutorialSteps(){',start);
assert(start>0&&end>start,'compiled SOLO save/resume implementation exists');
const slice=html.slice(start,end);
new vm.Script(slice,'V259 actual save/resume functions');
const pos=id=>html.indexOf('id="'+id+'"');
assert(pos('nsResumeBtn')>0&&pos('ns259ResumeNewBtn')>pos('nsResumeBtn')&&
 pos('ns259ResumeNewBtn')<pos('campaignBtn'),'new Continue Run directly follows old button');
assert(html.includes("$x('ns259ResumeNewBtn').addEventListener('click',resumeNewVersion)"),'button wired to actual restore');
assert(html.includes("window.addEventListener('pagehide',()=>autoSave())"),'save when user closes browser/APK');
assert(html.includes("document.addEventListener('visibilitychange',()=>{if(document.hidden)autoSave()})"),'save when app backgrounds');
assert(html.includes("progress.lastAuto===0?5:20"),'first save after five seconds, subsequent every twenty');
assert(html.includes("if(!NET.role&&G.runType==='default'&&!opts.restoreFromSave)clearSave()"),'fresh SOLO runs clear prior slots');
assert(html.includes("startGame({specialMode:d.mode,restoreFromSave:true})"),'restoration never clears its own snapshot');
assert(html.includes("if(!NET.role&&G.runType==='default')NSX.autoSave()"),'wave start also persists progress');
assert(html.includes("function onEnd(){")&&html.includes("onEnd(){if(!NET.role&&G.runType==='default')discardFinishedArchive();closeRareChoice();"),'run settlement clears only the completed archive');
const storage=new Map(),buttons=new Map();
function session(account='one'){
 const events={},b=id=>{if(!buttons.has(id))buttons.set(id,{hidden:true,classList:{toggle(name,hide){if(name==='hidden')this.hidden=hide},add(name){if(name==='hidden')this.hidden=true}},textContent:''});return buttons.get(id)};
 let activeAccount=account;
 const zone={saved:null,resumeCount:0};
 const env={
  window:{addEventListener(){},NS140_ARENA:{savedSolo:()=>zone.saved,resumeSolo:()=>{zone.resumeCount++;return !!zone.saved}}},
  localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  read:(k,v)=>{try{return JSON.parse(storage.get(k))??v}catch{return v}},
  write:(k,v)=>{storage.set(k,JSON.stringify(v));return true},
  SAVE_KEY:'nsx_v43_continue',
  newSaveKey:()=> 'nsx_v259_new_release_continue_'+activeAccount,
  resumeSchema:()=>1,loadedRelease:()=>259,
  getActiveAccount:()=>({id:activeAccount}),Date,Number,JSON,Math,Array,Object,Set,console,
  $x:b,
  NET:{role:'',phase:'idle'},
  G:{mode:'play',runType:'default',runSettled:false,debugRun:false,time:56,wave:8,level:6,
   xp:18,xpNeed:100,kills:49,players:[{x:2200,y:2100,hp:66,maxHp:90,damage:23,speed:180,weapon:'sword',keys:1,crystals:17}],
   mobs:[],specialMode:'normal',nextExploreAt:12,weaponKills:{sword:20},ns100RotfiendWaves:new Set(),chestsOpened:2,
   guildUnlocked:true},
  opt:{difficulty:'normal',role:'guardian'},
  props:[{type:'chest',opened:true},{type:'tree'}],
  NS91:{save:()=>({a91:0})},NS92_CHALLENGES:{saveRun:()=>({c92Bits:0})},
  NS95_CAGE:{save:()=>({})},
  progress:{cave:{active:false},caveClearedIds:[],ropeKeyCount:1,hasRope:true,
   randomChestOpens:0,mission:null,extraction:false},
  runNonce:'same-run-123',
  updateResumeButton:null
 };
 vm.createContext(env);
 vm.runInContext(slice,env,{timeout:1000});
 return {env,zone,buttons,storage,getAccount:()=>activeAccount,setAccount:x=>{activeAccount=x}};
}
const one=session('one');
assert.equal(one.env.autoSave(),true,'SOLO checkpoint persisted to two slots');
assert(storage.has('nsx_v43_continue')&&storage.has('nsx_v259_new_release_continue_one'),'both slots stored');
const old=one.env.getSave(),backup=one.env.getNewVersionSave();
assert.equal(backup.wave,8);assert.equal(backup.players[0].hp,66);assert.equal(backup.players[0].weapon,'sword');
assert.equal(backup.runNonce,old.runNonce);assert.equal(backup._resumeSchema,1);
one.env.updateResumeButton();
assert.equal(buttons.get('nsResumeBtn').classList.hidden,false);
assert.equal(buttons.get('ns259ResumeNewBtn').classList.hidden,true,'Classic backup must NOT show New Zone Continue');
one.zone.saved={wave:5};one.env.updateResumeButton();
assert.equal(buttons.get('ns259ResumeNewBtn').classList.hidden,false);
assert.match(buttons.get('ns259ResumeNewBtn').textContent,/NOVA ZONA · TALAS 5/);
one.setAccount('two');one.zone.saved=null;
assert.equal(one.env.getNewVersionSave(),null,'a different account cannot borrow checkpoint');
one.env.updateResumeButton();
assert.equal(buttons.get('ns259ResumeNewBtn').classList.hidden,true);
one.setAccount('one');
const two=session('one');
assert.equal(two.env.getNewVersionSave().wave,8,'closing/reopening on new release keeps same run');
let resumed=null;two.env.resume=d=>{resumed=d;return true};
assert.equal(two.env.resumeNewVersion(),false,'Classic backup is never New Zone');
two.zone.saved={wave:13};assert.equal(two.env.resumeNewVersion(),true);
assert.equal(two.zone.resumeCount,2);
assert.equal(resumed,null,'New Zone action never restores Classic run');
two.env.NET.role='guest';resumed=null;
assert.equal(two.env.resumeNewVersion(),false,'MP never restores local SOLO slot');
assert.equal(resumed,null);
two.env.NET.role='';
storage.delete('nsx_v259_new_release_continue_one');
assert.equal(two.env.getNewVersionSave().wave,8,'legacy Continue Run can seed new-version backup');
const second=JSON.parse(storage.get('nsx_v259_new_release_continue_one'));
assert.equal(second._savedRelease,259);
two.env.clearSave();
assert(!storage.has('nsx_v43_continue')&&!storage.has('nsx_v259_new_release_continue_one'),'completed/resumed game clears both slots');
console.log('V259 NEW VERSION CONTINUE RUN PASS',JSON.stringify({checks:22,backup:true,reopen:true,accountBound:true,mpBlocked:true,legacyCompatible:true}));
