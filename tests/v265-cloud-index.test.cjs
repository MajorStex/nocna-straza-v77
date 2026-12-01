'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const client=fs.readFileSync('public/v140-net-mode.js','utf8');
const auth=fs.readFileSync('public/auth-v82.js','utf8');
const start=client.indexOf('// BEGIN V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT');
const end=client.indexOf('// END V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT',start);
assert(start>0&&end>start,'isolated V265 helper');
const map=new Map(),storage={
 get length(){return map.size},key(i){return [...map.keys()][i]||null},
 getItem(k){return map.get(k)||null},setItem(k,v){map.set(k,String(v))},
 removeItem(k){map.delete(k)}
};
let uid='owner-A',dirty=0;
const win={NS82_CLOUD:{get user(){return uid},markDirty(){dirty++}},dispatchEvent(){}};
let preview=false;
const env={arenaPreviewRequested:()=>preview,window:win,localStorage:storage,Event:class{constructor(type){this.type=type}},
 N:{},B:()=>({}),fetch:async()=>{},AbortSignal:{timeout:()=>{}},
 location:{origin:'https://game.invalid'}};
vm.createContext(env);vm.runInContext(client.slice(start,end),env);
const match='a'.repeat(24),other='b'.repeat(24);
env.ns265RememberMp(match,'p1',12);
let runs=env.ns265SavedMpRuns();
assert.equal(runs.length,1);assert.equal(runs[0].wave,12);
assert.equal(runs[0].account,'owner-A');
assert.match(map.get('ns265_mp_'+match),/"schema":265/);
assert.doesNotMatch(map.get('ns265_mp_'+match),/ticket|authToken|idToken/);
env.ns265RememberMp(other,'p2',8);
assert.equal(env.ns265SavedMpRuns().length,2,'multiple independent persistent runs');
uid='owner-B';assert.equal(env.ns265SavedMpRuns().length,0,'isolated accounts');
uid='owner-A';env.ns265ForgetMp(match);
assert.equal(env.ns265SavedMpRuns().length,1,'terminal run is hidden');
assert.equal(JSON.parse(map.get('ns265_mp_'+match)).active,false);
env.ns265RememberMp(match,'p1',99);
assert.equal(JSON.parse(map.get('ns265_mp_'+match)).active,false,'late network event cannot resurrect completed match');
env.ns265RememberMp(other,'p2',20);
env.ns265RememberMp(other,'p2',10);
assert.equal(env.ns265SavedMpRuns()[0].wave,20,'never roll a saved wave backward');
const oldDeadline=Date.now()+7*86400000;
env.ns265RememberMp(other,'p2',20,oldDeadline);
assert.equal(JSON.parse(map.get('ns265_mp_'+other)).expiresAt,oldDeadline,'frozen run advertises expiry');
env.ns265RememberMp(other,'p2',20);
assert.equal(JSON.parse(map.get('ns265_mp_'+other)).expiresAt,0,
 'resuming the same wave clears the previous freeze expiry');
const cloudStart=auth.indexOf('function newerCloudRun('),cloudEnd=auth.indexOf('function byteLength(',cloudStart);
assert(cloudStart>0&&cloudEnd>cloudStart);
const comparator={};vm.runInNewContext(auth.slice(cloudStart,cloudEnd)+'\nthis.cmp=newerCloudRun;',comparator);
const live={schema:265,account:'owner-A',match,active:true,wave:19,savedAt:100};
const done={...live,active:false,savedAt:110};
const cmp=(a,b)=>comparator.cmp(JSON.stringify(a),JSON.stringify(b));
assert.equal(cmp(done,live),true,'remote tombstone wins against active');
assert.equal(cmp(live,done),false,'active cannot resurrect deleted run');
assert.equal(cmp({...live,wave:20},{...live,wave:19,savedAt:999}),true,'higher wave wins');
assert.equal(cmp({...live,wave:19},{...live,wave:20,savedAt:1}),false,'lower wave loses');
assert(dirty>=4,'cloud update signaled');
preview=true;
assert.equal(env.ns265SavedMpRuns().length,0,'preview cannot read live save pointers');
env.ns265RememberMp(match,'p1',5);
assert.equal(env.ns265SavedMpRuns()[0].wave,5);
assert(map.has('ns265_mp_preview_'+match));
preview=false;
assert.equal(env.ns265SavedMpRuns()[0].match,other,'preview does not overwrite live runs');
console.log('V265 CLOUD MP INDEX PASS: per-match records, account ownership, terminal tombstones, no secrets, monotonic waves');
