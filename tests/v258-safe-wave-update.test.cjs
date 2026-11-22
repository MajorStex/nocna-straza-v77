'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const updater=fs.readFileSync('public/v253-android-live-refresh.js','utf8');
new vm.Script(updater);
const release=Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]);
const schema=Number(html.match(/name="ns-wave-resume-schema" content="(\d+)"/)?.[1]);
assert(release>=258&&schema===1,'current release advertises schema 1');
for(const part of ['function ns258SoloReleaseCheckpoint()', 'function ns258SoloReleaseRestore(d)', 'function ns258SoloReleaseFreeze(value)', 'onSoloWaveBoundary?.()', 'NSX.autoSave()', 'NSX.getSave()', 'NSX.resume()']){
 assert(html.includes(part),'Classic SOLO must expose real checkpoint/resume contract: '+part);
}
assert(html.includes("G.runType!=='default'")&&html.includes("G.caveMode||progress.cave?.active"),'special modes and caves never auto-migrate');
assert(html.includes("G.mobs.filter(m=>!m.dead).length>110"),'save limit must prohibit truncating active mobs');
assert(html.includes("if(!G.campaignDone&&G.runType!=='wave40Preview')"),'hook must run after wave spawn');
assert(html.includes("openedChests:"),"chest ownership persists across migration");
assert(html.includes("bossKills:G.bossKills"),'boss progress persists across migration');
assert(html.includes("G.weaponKills=d.weaponKills"),'equipment kills persist across migration');
assert(html.includes("NS91.resume(d);NS92_CHALLENGES.resume(d)"),'achievements/challenges use official restore');
let count=0;const ok=(v,msg)=>{assert(v,msg);count++};
function launch({loaded=release,remote=release+1,remoteSchema=1,android=false,
 url=null,store=new Map(),checkpoint={account:'acct',savedAt:Date.now(),wave:39,runNonce:'run-a'},
 phase='playing',role='',restoreOK=true}={}){
 const state={requests:[],navigations:[],freeze:[],restore:[],saved:[],timeouts:[],intervals:[],history:[]};
 const origin='https://nocna-straza-v77.stefanstevic1996.workers.dev';
 const start=url||origin+'/?'+(android?'android_app=1':'launch=1');
 const u=new URL(start);
 const location={href:u.toString(),origin,search:u.search,
  replace(v){state.navigations.push(v)}};
 const localStorage={getItem:k=>store.get(k)||null,setItem(k,v){store.set(k,v)},removeItem(k){store.delete(k)}};
 const document={hidden:false,body:{appendChild(){}},createElement(){return {id:'',style:{},textContent:'',
   setAttribute(){},remove(){}}},querySelector:q=>q.includes('ns-wave-resume-schema')?{content:String(schema)}:
  q.includes('ns-release')?{content:String(loaded)}:null,
  getElementById:id=>id==='home'?{hidden:true,classList:{contains(){return true}}}:null,
  addEventListener(){}};
 const game={NET:{phase,role},ns258SoloReleaseCheckpoint(){state.saved.push(true);
  if(role||phase==='playing-mp')return null;
  return checkpoint;},ns258SoloReleaseFreeze(flag){state.freeze.push(flag);return true},
  ns258SoloReleaseRestore(d){state.restore.push(d);return restoreOK}};
 const window={__nightWatch:game,NS140_ARENA:{busy:false},history:{replaceState(...args){state.history.push(args)}},addEventListener(){}};
 const data=new TextEncoder().encode('<html><head><meta name="ns-release" content="'+remote+'"><meta name="ns-wave-resume-schema" content="'+remoteSchema+'"></head>');
 const fetch=async(u,opt)=>{state.requests.push({u,opt});let done=false;
   return {ok:true,url:origin+'/',body:{getReader(){return {read:async()=>done?{done:true}:(done=true,{done:false,value:data}),cancel:async()=>{}}}}}};
 const context={window,document,location,localStorage,URL,URLSearchParams,TextDecoder,TextEncoder,
   Date,Math,AbortController,fetch,setTimeout(fn,ms){state.timeouts.push({fn,ms});return state.timeouts.length},
   clearTimeout(){},setInterval(fn,ms){state.intervals.push({fn,ms});return state.intervals.length}};
 vm.runInNewContext(updater,context,{timeout:1000});
 return {window,document,location,store,state,game,api:window.NS257_LIVE_REFRESH};
}
(async()=>{
 const browser=launch();
 ok(browser.api.waveSchema===1,'wave schema read from loaded HTML');
 await browser.api.checkNow(true);
 ok(browser.api.pending===release+1&&browser.api.pendingSchema===1,'compatible remote HTML recognized');
 ok(browser.state.navigations.length===0,'no reload during active wave');
 ok(browser.api.onSoloWaveBoundary()===true,'completed SOLO wave starts one versioned handoff');
 ok(browser.state.freeze.join(',')==='true','old engine freezes after checkpoint');
 ok(browser.state.navigations.length===1,'exactly one versioned navigation');
 const u=new URL(browser.state.navigations[0]);
 ok(!!u.searchParams.get('wave_resume')&&u.searchParams.get('web_release_hint')===String(release+1),'handoff token and target release in URL');
 ok(!u.searchParams.has('android_app'),'normal browser stays browser');
 const next=launch({loaded:release+1,remote:release+1,url:u.toString(),store:browser.store});
 ok(next.api.restoreWaveAfterLoad()===true,'matching newer code resumes saved SOLO wave');
 ok(next.state.restore.length===1&&next.state.restore[0].wave===39,'same wave restored exactly once');
 ok(next.api.restoreWaveAfterLoad()===false,'one-shot restore cannot duplicate progress/rewards');
 ok(next.store.size===0,'one-shot handoff consumed');
 const apk=launch({android:true});await apk.api.checkNow(true);
 ok(apk.api.onSoloWaveBoundary()===true,'Android WebView uses same SOLO migration');
 ok(new URL(apk.state.navigations[0]).searchParams.get('android_app')==='1','native WebView launch marker preserved');
 const mismatch=launch({remoteSchema:2});await mismatch.api.checkNow(true);
 ok(mismatch.api.onSoloWaveBoundary()===false&&mismatch.state.saved.length===0,'incompatible save schema defers update to end of session');
 const mp=launch({role:'host'});await mp.api.checkNow(true);
 ok(mp.api.onSoloWaveBoundary()===false&&mp.state.navigations.length===0,'multiplayer never force-upgrades one peer mid-round');
 const stale=launch({loaded:release+1,url:u.toString(),store:new Map([['ns258_wave_update_handoff_v1',
  JSON.stringify({...browser.state.restore[0],token:u.searchParams.get('wave_resume'),from:release,to:release+1,
   schema:1,createdAt:Date.now()-6*60*1000})]])});
 ok(stale.api.restoreWaveAfterLoad()===false&&stale.state.restore.length===0,'expired handoff never resurrects an old run');
 const bad=launch({loaded:release+1,url:u.toString(),store:new Map([['ns258_wave_update_handoff_v1',
  JSON.stringify({...browser.state.restore[0],token:'wrong-token',from:release,to:release+1,schema:1,createdAt:Date.now()})]])});
 ok(bad.api.restoreWaveAfterLoad()===false&&bad.state.restore.length===0,'foreign token cannot restore game');
 console.log('V258 SAFE WAVE UPDATE PASS',JSON.stringify({checks:count,release,schema,browser:true,apk:true,mpPinned:true,staleSafe:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
