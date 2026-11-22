'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const arena=fs.readFileSync('public/v140-net-mode.js','utf8');
const auth=fs.readFileSync('public/auth-v82.js','utf8');
const mp=fs.readFileSync('public/v265-persistent-mp.js','utf8');
for(const [n,s] of [['Arena',arena],['Firebase',auth],['MP',mp]])assert.doesNotThrow(()=>new vm.Script(s),n+' parses');
assert.match(arena,/baseRanks:N\.mpBaseRanks\|\|\[0,0,0,0,0\],authToken/);
assert.match(arena,/body:JSON\.stringify\(\{code,seats,mode,authToken\}\)/);
assert.match(arena,/connectSaved\(match,seat,ticket\)/);
assert.match(arena,/m\.t==='runSaved'/);
assert.match(arena,/m\.t==='joinQueued'/);
assert.match(arena,/m\.t==='saveVote'/);
assert.match(arena,/N\.ns265SavedWave!==N\.wave/);
assert.match(auth,/async idToken\(forceRefresh=false\)/);
assert.match(auth,/isPersistentMpIndexKey\(k\)/);
assert.match(arena,/savedSolo:ns263SavedSolo,resumeSolo:ns263ResumeSolo/,'preserve independent V264 SOLO restoration');

let user='user-a',dirties=0,connected=null,tokens=0;
const store=new Map(),requests=[];
const storage={
 get length(){return store.size},
 key(i){return [...store.keys()][i]||null},
 getItem(k){return store.get(k)||null},
 setItem(k,v){store.set(k,String(v))},
 removeItem(k){store.delete(k)}
};
const cloud={
 get user(){return user},
 online:true,
 markDirty(){dirties++},
 async idToken(){tokens++;return 'signed-id-token'}
};
const arenaApi={
 busy:false,active:true,solo:false,
 mpSession:{match:'b'.repeat(24),seat:'p1',wave:12},
 connectSaved(match,seat,ticket){connected={match,seat,ticket};return true}
};
const win={
 NS82_CLOUD:cloud,NS140_ARENA:arenaApi,
 __NS110_BRIDGE:{toast(){}},
 addEventListener(){},prompt(){return null},confirm(){return true}
};
const context={
 window:win,document:{readyState:'loading',addEventListener(){},getElementById(){return null}},
 localStorage:storage,location:{href:'https://game.example/',search:''},
 async fetch(url,args){
  const body=JSON.parse(args.body);requests.push({url,body});
  if(url.endsWith('/resume'))return {ok:true,json:async()=>({ok:true,seat:'p1',ticket:'one-session-ticket',wave:12})};
  if(url.endsWith('/accept'))return {ok:true,json:async()=>({ok:true,seat:'p2',ticket:'another-session-ticket',wave:12,waitForWave:true})};
  return {ok:false,status:404,json:async()=>({ok:false})};
 }
};
vm.runInNewContext(mp,context,{timeout:5000});
const api=win.NS265_MP,match='b'.repeat(24);
assert(api,'sidecar exported');
assert.equal(api.remember(match,'p1',12),true);
assert.equal(api.savedRuns().length,1);
assert.equal(api.savedRuns()[0].wave,12);
assert(!store.get('ns265_mp_'+match).includes('signed-id-token'),'no Firebase token saved');
user='different-user';
assert.equal(api.savedRuns().length,0,'cross-account isolation');
user='user-a';
(async()=>{
 assert.equal(await api.resume(match),true,'verified server resume');
 assert.equal(connected.seat,'p1');
 assert.equal(requests[0].body.authToken,'signed-id-token');
 assert.equal(api.finish(match),true,'run completion tombstone');
 assert.equal(api.savedRuns().length,0,'completed run hidden');
 assert.equal(await api.accept('c'.repeat(24),'d'.repeat(36)),true,'verified one-use invitation acceptance');
 assert.equal(connected.seat,'p2');
 assert.equal(api.savedRuns().length,1);
 assert.equal(store.get('ns265_mp_'+'c'.repeat(24)).includes('another-session-ticket'),false,'no ticket saved');
 assert(tokens===2&&dirties>=3,'authenticated network calls and cloud marking');
 console.log('PASS V265 client signed auth, saved-run isolation, tombstone, six-seat invitation API');
})().catch(e=>{console.error(e);process.exitCode=1});
