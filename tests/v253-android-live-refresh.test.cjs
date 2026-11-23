'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const updater=fs.readFileSync('public/v253-android-live-refresh.js','utf8');
new vm.Script(updater);
let checks=0;const ok=(a,m)=>{assert.ok(a,m);checks++};
const version=Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]);
ok(version>=253,'version is 253 or newer');
ok(html.includes('<title>Night Watch v'+version),'tab reflects live release');
ok(html.includes('VERZIJA V'+version+' · TALASI I SANDUCI'),'main menu version');
ok((html.match(new RegExp('VERZIJA V'+version+' · VILLAGE \\+ CAVE','g'))||[]).length===2,'pause and lobby version');
ok(html.includes('v253-android-live-refresh.js?v='+version),'APK live update asset is included');
if(version===264){
 const pos=html.indexOf('/* V264 PUBLIC MANUAL RELEASE CHECK');
 const inline=pos>=0?html.slice(html.lastIndexOf('<script>',pos)+8,html.indexOf('</script>',pos)):'';
 ok(!!inline,'V264 public hotfix is loaded without changing old asset paths');
 new vm.Script(inline,'v264-manual-version-hotfix.js');
 for(const id of ['ns264MenuUpdate','ns264BadgeUpdate','ns264ArenaUpdate'])
  ok(inline.includes(id),'manual version check mounting '+id);
 ok(inline.includes("credentials:'same-origin'")&&inline.includes("cache:'no-store'"),
  'manual probe fetches the authoritative same-origin release without browser cache');
 ok(inline.includes('safeToRefresh')&&inline.includes('if(safeMenu())'),
  'manual probe never replaces a live multiplayer or SOLO session');
}
ok(html.includes('v140-net-mode.js?v='+version+'&amp;release='+version),'gameplay script invalidates stale Android cache');
ok(html.includes('v115-village.js?v='+version+'&amp;ui='+version),'Village Android JS invalidates cache');
ok(html.includes('v165-classic-voice.js?v='+version+'&amp;ui='+version),'voice script invalidates cache');
ok(updater.includes("IS_ANDROID=initial.get('android_app')==='1'"),'one safe updater handles browser and APK');
ok(updater.includes("window.NS140_ARENA?.busy"),'never reload a busy Arena session');
ok(updater.includes("game.NET.role||game.NET.phase!=='idle'"),'never reload hosted/joined MP or its lobby');
ok(updater.includes("!showPanel('home')"),'never reload while gameplay overlays cover menu');
ok(updater.includes("credentials:'same-origin'"),'probe stays on same origin and keeps authenticated cookies');
ok(updater.includes("url.searchParams.set('launch'"),'new page navigation cache bust, no APK rebuild needed');
ok(updater.includes("window.NS257_LIVE_REFRESH=api"),'shared browser and Android status');
ok(updater.includes('pending<=previous'),'cache-loop protection when old HTML is served after reload');
ok(updater.includes("location.replace(url.toString())"),'one safe replace, no history stack');
ok(updater.includes('reader.cancel()'),'HTML version probe streams only beginning of document');
ok(updater.includes('ROOT+'), 'known same-origin live URL');
function env({android=true,mode='menu',role='',phase='idle',arenaBusy=false,release=version}={}){
 const state={calls:[],fetches:0,locReplaced:[],timers:[],intervals:[]};
 const ui=new Map([['home',{hidden:false,classList:{contains:()=>false}}]]);
 const document={hidden:false,querySelector:s=>s.includes('ns-release')?{content:String(release)}:null,
  getElementById:id=>ui.get(id)||null,addEventListener(n,fn){state.calls.push([n,fn])}};
 const loc={origin:'https://nocna-straza-v77.stefanstevic1996.workers.dev',
  search:android?'?android_app=1&launch=123':'?launch=123',
  href:'https://nocna-straza-v77.stefanstevic1996.workers.dev/'+(android?'?android_app=1&launch=123':'?launch=123'),
  replace(url){state.locReplaced.push(url)}};
 const runtime={NET:{role,phase}};
 const window={__nightWatch:runtime,NS140_ARENA:{busy:arenaBusy},
  addEventListener(n,fn){state.calls.push([n,fn])}};
 const ctx={window,document,location:loc,G:{mode},URL,URLSearchParams,Date,TextDecoder,
  setTimeout(fn,delay){state.timers.push({fn,delay});return state.timers.length},
  clearTimeout(){},setInterval(fn,delay){state.intervals.push({fn,delay});return state.intervals.length},
  fetch:async(url)=>{state.fetches++;const data=new TextEncoder().encode('<!doctype html><head><meta name="ns-release" content="'+(release+1)+'"></head>');
   let done=false;return {ok:true,url:loc.origin+'/',body:{getReader(){return {read:async()=>done?{done:true}:(done=true,{done:false,value:data}),cancel:async()=>{}}}}};},
  AbortController};
 vm.runInNewContext(updater,ctx,{timeout:1000});
 return {state,window,loc,document,runtime,ui,ctx};
}
(async()=>{
 const noApp=env({android:false});
 ok(noApp.window.NS257_LIVE_REFRESH===noApp.window.NS253_APK_FRESHNESS&&noApp.state.intervals.length===1,'browser checks same live release as APK');
 await noApp.window.NS257_LIVE_REFRESH.checkNow(true);
 ok(noApp.state.locReplaced.length===1,'browser on main menu automatically activates the update');
 ok(!new URL(noApp.state.locReplaced[0]).searchParams.has('android_app'),'browser navigation does not impersonate APK');
 const joined=env({role:'host',phase:'playing'});
 const checker=joined.window.NS253_APK_FRESHNESS;
 ok(checker&&!checker.safeToRefresh(),'no auto reload during MP');
 await checker.checkNow(true);
 ok(checker.pending===version+1&&joined.state.locReplaced.length===0,'remote update queued while fighting');
 joined.runtime.NET.role='';joined.runtime.NET.phase='idle';
 joined.ui.get('home').classList.contains=()=>true;
 ok(!checker.safeToRefresh(),'game hidden even after network disconnect');
 joined.ui.get('home').classList.contains=()=>false;
 joined.ctx.G.mode='menu';
 await checker.checkNow(false);
 ok(joined.state.locReplaced.length===1,'pending update applied only after returning to menu');
 const target=new URL(joined.state.locReplaced[0]);
 ok(target.searchParams.get('android_app')==='1'&&target.searchParams.get('web_release_hint')===String(version+1)&&target.searchParams.get('launch')!=='123',
 'safe fresh navigation with cache-bust and no change of host');
 const solo=env({arenaBusy:true});
 ok(!solo.window.NS253_APK_FRESHNESS.safeToRefresh(),'solo Arena blocks auto refresh');
 const signIn=env();
 signIn.ui.set('ns82-auth',{hidden:false});
 ok(!signIn.window.NS253_APK_FRESHNESS.safeToRefresh(),'login modal blocks refresh');
 const background=env();
 background.document.hidden=true;
 await background.window.NS253_APK_FRESHNESS.checkNow(true);
 ok(background.state.fetches===0&&background.state.locReplaced.length===0,'background app never requests or reloads');
 const stale=env();stale.loc.search='?android_app=1&web_release_hint='+(version+1);
 stale.loc.href=stale.loc.origin+'/'+stale.loc.search;
 await stale.window.NS257_LIVE_REFRESH.checkNow(true);
 ok(stale.window.NS257_LIVE_REFRESH.pending===version+1&&stale.state.locReplaced.length===0,'stale WebView cache must not create an infinite navigation loop');
 const browserCombat=env({android:false,mode:'play',phase:'playing',role:'guest'});
 await browserCombat.window.NS257_LIVE_REFRESH.checkNow(true);
 ok(browserCombat.window.NS257_LIVE_REFRESH.pending===version+1&&browserCombat.state.locReplaced.length===0,'browser never hot-swaps scripts during combat');
 browserCombat.runtime.NET.role='';browserCombat.runtime.NET.phase='idle';browserCombat.ctx.G.mode='menu';
 await browserCombat.window.NS257_LIVE_REFRESH.checkNow(false);
 ok(browserCombat.state.locReplaced.length===1,'browser safely updates after the match returns to main menu');
 console.log('PASS V253 ANDROID INSTALL-ONCE LIVE UPDATE',JSON.stringify({checks,serverProbes:joined.state.fetches,joinSafe:true,soloSafe:true,version}));
})().catch(e=>{console.error(e);process.exitCode=1});
