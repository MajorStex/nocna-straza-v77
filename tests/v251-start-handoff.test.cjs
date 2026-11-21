'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('public/index.html','utf8');
const ai=html.indexOf('const candidates=()=>{'),bi=html.indexOf('function prepareLeave(){',ai);
assert(ai>0&&bi>ai,'host successor candidates boundary');
const elect=new Function('context','with(context){'+html.slice(ai,bi)+'return candidates();}');
const env={NET:{role:'host',hostId:'p1',clients:new Map([['p3',{open:true}],['p4',{open:true}]]),
 waitingPeers:new Map([['p2',{conn:{open:true}}],['p5',{conn:{open:true}}]]),roster:[
 {id:'p1',inGame:true},{id:'p2',inGame:false},{id:'p3',inGame:true},{id:'p4',inGame:true},{id:'p5',inGame:false}]},
 currentLobbyRoster:()=>[{id:'p1',ready:true},{id:'p3',ready:true},{id:'p4',ready:false}]};
assert.deepEqual(elect(env),['p3','p4','p2','p5'],'fight host first, Village second');
env.NET.role='guest';assert.deepEqual(elect(env),['p3','p4','p2','p5'],'guest election follows same room order');
env.NET.clients.clear();env.NET.role='host';env.currentLobbyRoster=()=>[{id:'p1'}];
assert.deepEqual(elect(env),['p2','p5'],'Village hosts if no fighter remains');
const from=html.indexOf('function ns251RequestStart(){'),to=html.indexOf('function ns248QueueStatus(force=false){',from);
assert(from>0&&to>from,'manual START function exists');
const sent=[],net={phase:'lobby',role:'guest',hostId:'p1',localReady:true,waitingForNextRound:false,
 conn:{open:true,send:x=>sent.push(x)},worldReady:true,roster:[{id:'p1',ready:true},{id:'p2',ready:true}],round:4,ns251StartAt:0};
let now=5000,started=0;
const request=new Function('context','with(context){'+html.slice(from,to)+'return ns251RequestStart;}')({
 NET:net,Date:{now:()=>now},netStatus:()=>{},startLobbyMatch:()=>{started++;return true}
});
assert.equal(request(),true);assert.equal(sent.length,1);assert.deepEqual(sent[0],{t:'ns251StartRequest',round:4});
now+=500;assert.equal(request(),false,'debounce repeat START');
net.localReady=false;now+=2000;assert.equal(request(),false,'unready user cannot start');
net.localReady=true;net.waitingForNextRound=true;assert.equal(request(),false,'Village waiter cannot start active round');
net.waitingForNextRound=false;net.role='host';assert.equal(request(),true);assert.equal(started,1,'READY host can explicitly start');
console.log('V251 START AND HOST PRIORITY PASS: 3 migrations, approved host, debounce, unready and waitlist gates');
