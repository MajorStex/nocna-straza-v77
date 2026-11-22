/* Noćna Straža V258 — compatible SOLO wave-boundary updates plus session-safe MP.
 * Never swap executing JavaScript in a live wave, lobby, Village or multiplayer session.
 * The loaded version remains truthful until a fresh navigation; native APK binaries are separate.
 */
(function () {
 'use strict';
 const initial=new URLSearchParams(location.search),IS_ANDROID=initial.get('android_app')==='1';
 const meta=document.querySelector('meta[name="ns-release"]');
 const current=Number(meta?.content);
 if(!Number.isSafeInteger(current)||current<1)return;
 const ROOT=location.origin+'/';
 const MAX_HEAD=16384,MIN_CHECK_GAP=120000,RESTORE_GAP=8000;
 const WAVE_SCHEMA=Number(document.querySelector('meta[name="ns-wave-resume-schema"]')?.content)||0;
 const HANDOFF_KEY='ns258_wave_update_handoff_v1',HANDOFF_TTL=5*60*1000;
 let pendingSchema=0,resumeHandled=!initial.has('wave_resume');
 let pending=0,lastProbe=0,probing=false,reloading=false,announced=0;
 const showPanel=id=>{
  const el=document.getElementById(id);
  return !!el&&!el.classList.contains('hidden')&&!el.hidden;
 };
 function safeToRefresh(){
  if(document.hidden||!resumeHandled||initial.has('join')||new URLSearchParams(location.search).has('join'))return false;
  const game=window.__nightWatch;
  if(!game||!game.NET||game.NET.role||game.NET.phase!=='idle')return false;
  if(window.NS140_ARENA?.busy||window.NS140_ARENA?.state?.phase==='playing')return false;
  if(!showPanel('home'))return false;
  if(showPanel('preRunPanel')||showPanel('coopPanel')||showPanel('friendsPanel')||
     showPanel('settingsPanel')||showPanel('editorPanel')||showPanel('statsPanel')||
     showPanel('gameOver')||showPanel('ns171Creator')||showPanel('pausePanel'))return false;
  const gate=document.getElementById('ns82-auth');
  if(gate&&!gate.hidden)return false;
  try{if(typeof G==='undefined'||G.mode!=='menu')return false}catch{return false}
  return true;
 }
 function showAvailable(version){
  if(version<=announced)return;announced=version;
  // Notification does not intercept touch inputs, or change the displayed loaded build.
  if(typeof document.createElement!=='function'||!document.body)return;
  const n=document.createElement('div');
  n.id='ns257UpdateNotice';
  n.setAttribute('role','status');
  n.textContent='Nova verzija V'+version+' · '+(WAVE_SCHEMA&&pendingSchema===WAVE_SCHEMA?'SOLO: sledeći bezbedan talas · MP: posle partije':'prelazak nakon partije');
  n.style.cssText='position:fixed;bottom:84px;left:50%;transform:translateX(-50%);'+
   'max-width:88vw;padding:8px 12px;border:1px solid #729b82;border-radius:12px;'+
   'background:#182b28;color:#eef4df;font:600 12px/1.4 system-ui;'+
   'text-align:center;pointer-events:none;z-index:9998;box-shadow:0 3px 15px #0007';
  document.getElementById(n.id)?.remove();
  document.body.appendChild(n);
  setTimeout(()=>n.remove(),4500);
 }
 function usePending(){
  if(!pending||pending<=current||reloading||!safeToRefresh())return false;
  // If the old HTML was served even after a versioned navigation, never reload-loop
  // against a broken cache / offline WebView; a genuinely newer remote release can retry.
  const previous=Number(new URLSearchParams(location.search).get('web_release_hint'))||0;
  if(previous>current&&pending<=previous)return false;
  reloading=true;
  const url=new URL(location.href);
  if(IS_ANDROID)url.searchParams.set('android_app','1');
  url.searchParams.set('launch',String(Date.now()));
  url.searchParams.set('web_release_hint',String(pending));
  location.replace(url.toString());
  return true;
 }
 async function readRemoteVersion(signal){
  const url=ROOT+'?release_probe='+Date.now();
  const response=await fetch(url,{method:'GET',cache:'no-store',credentials:'same-origin',
   headers:{'Cache-Control':'no-cache'},signal});
  if(!response.ok||new URL(response.url).origin!==location.origin)return 0;
  let start='';
  if(response.body?.getReader){
   const reader=response.body.getReader(),decoder=new TextDecoder();
   try{
    while(start.length<MAX_HEAD){
     const part=await reader.read();if(part.done)break;
     start+=decoder.decode(part.value,{stream:true});
     if(/<meta\s+name=["']ns-release["']\s+content=["']\d+["']/i.test(start))break;
    }
   }finally{reader.cancel().catch(()=>{})}
  }else start=(await response.text()).slice(0,MAX_HEAD);
  const found=start.match(/<meta\s+name=["']ns-release["']\s+content=["'](\d+)["']/i);
  const remote=Number(found?.[1]);
  const schema=Number(start.match(/<meta\s+name=["']ns-wave-resume-schema["']\s+content=["'](\d+)["']/i)?.[1])||0;
  return {version:Number.isSafeInteger(remote)&&remote>0&&remote<10000?remote:0,schema};
 }
 async function checkNow(force=false){
  if(probing||document.hidden||reloading)return false;
  const now=Date.now();
  if(!force&&now-lastProbe<MIN_CHECK_GAP)return usePending();
  if(force&&now-lastProbe<RESTORE_GAP)return usePending();
  probing=true;lastProbe=now;
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),9000);
  try{
   const release=await readRemoteVersion(abort.signal);
   if(release.version>current&&release.version>pending){pending=release.version;pendingSchema=release.schema;showAvailable(pending)}
  }catch{}finally{clearTimeout(timeout);abort.abort();probing=false}
  return usePending();
 }
 function onReturn(){if(!document.hidden)setTimeout(()=>{usePending()||checkNow(true)},600)}
 document.addEventListener('visibilitychange',onReturn,{passive:true});
 window.addEventListener('pageshow',onReturn,{passive:true});
 window.addEventListener('focus',onReturn,{passive:true});
 // Shared logic: browser tab and APK WebView. Only one HEAD fragment per >=2 minutes.
 setInterval(()=>{if(!document.hidden&&!usePending())checkNow(false)},30000);
 setTimeout(()=>checkNow(true),2500);
 // Update handoff only after a completed, safe Classic SOLO wave (not for live MP).
 function onSoloWaveBoundary(){
  if(!pending||pending<=current||!WAVE_SCHEMA||pendingSchema!==WAVE_SCHEMA||
     reloading||document.hidden||initial.has('join')||!resumeHandled)return false;
  const game=window.__nightWatch;
  if(typeof game?.ns258SoloReleaseCheckpoint!=='function'||typeof game.ns258SoloReleaseFreeze!=='function')return false;
  const saved=game.ns258SoloReleaseCheckpoint();
  if(!saved||!Number.isSafeInteger(saved.wave)||saved.wave<2)return false;
  const token=String(Date.now())+'-'+Math.random().toString(36).slice(2,12);
  const handoff={...saved,token,from:current,to:pending,schema:WAVE_SCHEMA,createdAt:Date.now()};
  try{
   localStorage.setItem(HANDOFF_KEY,JSON.stringify(handoff));
   const url=new URL(location.href);
   url.searchParams.set('wave_resume',token);
   url.searchParams.set('launch',String(Date.now()));
   url.searchParams.set('web_release_hint',String(pending));
   if(IS_ANDROID)url.searchParams.set('android_app','1');
   if(!game.ns258SoloReleaseFreeze(true))throw Error('solo_update_freeze');
   reloading=true;
   location.replace(url.toString());
   // If offline navigation fails, restore controls. The existing save remains safe.
   setTimeout(()=>{
    if(!reloading)return;
    reloading=false;game.ns258SoloReleaseFreeze(false);
    try{localStorage.removeItem(HANDOFF_KEY)}catch{}
   },12000);
   return true;
  }catch{
   reloading=false;game.ns258SoloReleaseFreeze(false);
   try{localStorage.removeItem(HANDOFF_KEY)}catch{}
   return false;
  }
 }
 function restoreWaveAfterLoad(){
  if(resumeHandled)return false;
  const token=initial.get('wave_resume');
  if(!token){resumeHandled=true;return false}
  let d=null;
  try{d=JSON.parse(localStorage.getItem(HANDOFF_KEY)||'null')}catch{}
  const valid=!!d&&d.token===token&&Number.isSafeInteger(d.wave)&&d.wave>=2&&
   d.schema===WAVE_SCHEMA&&WAVE_SCHEMA>0&&d.to<=current&&d.to>d.from&&
   d.createdAt>0&&Date.now()>=d.createdAt&&Date.now()-d.createdAt<HANDOFF_TTL;
  if(!valid){
   resumeHandled=true;
   // Keep the vetted SOLO save for manual recovery; don't loop on the stale HTML.
   if(d?.token===token)try{localStorage.removeItem(HANDOFF_KEY)}catch{}
   return false;
  }
  const game=window.__nightWatch;
  if(typeof game?.ns258SoloReleaseRestore!=='function')return false;
  let restored=false;
  try{restored=game.ns258SoloReleaseRestore(d)===true}catch{}
  if(!restored)return false;
  resumeHandled=true;
  try{
   localStorage.removeItem(HANDOFF_KEY);
   const url=new URL(location.href);url.searchParams.delete('wave_resume');
   window.history?.replaceState?.(null,'',url.toString());
  }catch{}
  return true;
 }
 if(!resumeHandled){
  let count=0;
  const tryRestore=()=>{
   if(resumeHandled)return;
   if(restoreWaveAfterLoad())return;
   if(++count>=24){resumeHandled=true;return} // manual resume remains available if auth is delayed
   setTimeout(tryRestore,750);
  };
  setTimeout(tryRestore,1300);
 }
 const api={get current(){return current},get pending(){return pending},get pendingSchema(){return pendingSchema},get waveSchema(){return WAVE_SCHEMA},onSoloWaveBoundary,restoreWaveAfterLoad,
  get android(){return IS_ANDROID},safeToRefresh,checkNow,usePending};
 window.NS257_LIVE_REFRESH=api;
 window.NS253_APK_FRESHNESS=api; // API kept for existing Android WebView / regression clients.
})();
