/* Noćna straža V253 — install-once APK web-release freshness, no mid-match reload.
 * The Android 1.1 WebView adds ?android_app=1 on a new launch.
 * This does not update Android package/versionName: only the HTML game release.
 */
(function () {
 'use strict';
 const initial=new URLSearchParams(location.search);
 if(initial.get('android_app')!=='1')return;
 const meta=document.querySelector('meta[name="ns-release"]');
 const current=Number(meta&&meta.content);
 if(!Number.isInteger(current)||current<1)return;
 const ROOT=location.origin+'/';
 const MAX_HEAD=16384;
 const MIN_CHECK_GAP=120000;
 const RESTORE_GAP=8000;
 let pending=0,lastProbe=0,probing=false,reloading=false,lastSafe=0;
 const showPanel=id=>{
  const e=document.getElementById(id);
  return !!e&&!e.classList.contains('hidden')&&!e.hidden;
 };
 function safeToRefresh(){
  if(document.hidden||new URLSearchParams(location.search).has('join'))return false;
  const game=window.__nightWatch;
  if(!game||!game.NET||game.NET.role||game.NET.phase!=='idle')return false;
  if(window.NS140_ARENA?.busy)return false;
  if(!showPanel('home'))return false;
  if(showPanel('preRunPanel')||showPanel('coopPanel')||showPanel('friendsPanel')||
     showPanel('settingsPanel')||showPanel('editorPanel')||showPanel('statsPanel')||
     showPanel('gameOver')||showPanel('ns171Creator'))return false;
  const gate=document.getElementById('ns82-auth');
  if(gate&&!gate.hidden)return false;
  try{if(typeof G!=='undefined'&&G.mode!=='menu')return false}catch{return false}
  return true;
 }
 function usePending(){
  if(!pending||pending<=current||reloading||!safeToRefresh())return false;
  reloading=true;const url=new URL(location.href);
  url.searchParams.set('android_app','1');
  url.searchParams.set('launch',String(Date.now()));
  url.searchParams.set('web_release_hint',String(pending));
  // Replace history, keep credentials/cookies; no forced reload during solo/MP or lobby.
  location.replace(url.toString());return true;
 }
 async function readRemoteVersion(signal){
  const url=ROOT+'?apk_release_probe='+Date.now();
  const response=await fetch(url,{method:'GET',cache:'no-store',credentials:'same-origin',
   headers:{'Cache-Control':'no-cache'},signal});
  if(!response.ok||new URL(response.url).origin!==location.origin)return 0;
  let start='';
  if(response.body&&response.body.getReader){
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
  return Number.isSafeInteger(remote)&&remote>0&&remote<10000?remote:0;
 }
 async function checkNow(force=false){
  if(probing||document.hidden)return false;
  const now=Date.now();
  if(!force&&now-lastProbe<MIN_CHECK_GAP)return usePending();
  // One check shortly after resume, but not dozens during focus/visibility flapping.
  if(force&&now-lastProbe<RESTORE_GAP)return usePending();
  probing=true;lastProbe=now;
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),9000);
  try{
   const version=await readRemoteVersion(abort.signal);
   if(version>current)pending=Math.max(pending,version);
  }catch{}finally{clearTimeout(timeout);abort.abort();probing=false}
  return usePending();
 }
 function onReturn(){if(document.hidden)return;setTimeout(()=>{usePending()||checkNow(true)},600)}
 document.addEventListener('visibilitychange',onReturn,{passive:true});
 window.addEventListener('pageshow',onReturn,{passive:true});
 window.addEventListener('focus',onReturn,{passive:true});
 // Poll only while the APK is visible; waiting for a safe menu never blocks gameplay.
 setInterval(()=>{if(document.hidden)return;if(!usePending())checkNow(false)},30000);
 setTimeout(()=>checkNow(true),2500);
 window.NS253_APK_FRESHNESS={get current(){return current},get pending(){return pending},
  safeToRefresh,checkNow};
})();
