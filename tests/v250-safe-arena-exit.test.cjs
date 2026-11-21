'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const arena=fs.readFileSync('public/v140-net-mode.js','utf8');
let checks=0;const ok=(c,m)=>{assert.ok(c,m);checks++};
new vm.Script(arena);checks++;
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi))if(!/\bsrc=/.test(m[1])){new vm.Script(m[2]);checks++;}
const version=Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]||0);
ok(version>=250,'current release at least V250');
ok(html.includes('v140-net-mode.js?v='+version+'&amp;release='+version),'arena script cache is updated');
ok(html.includes('ns250TransferLobbyHost'),'host exit handoff exposed to Arena');
const start=arena.indexOf('function ns250ExitPlan('),end=arena.indexOf('function stop(notify=false)',start);
ok(start>0&&end>start,'pure exit decision boundary');
const plan=new Function(arena.slice(start,end)+'return ns250ExitPlan')();
function decision(config,expected,message){
 let calls=0;
 const x=plan({...config,transfer:()=>{calls++;return config.transferResult===true}});
 assert.equal(x.releaseWaiters,expected.releaseWaiters,message+' release');
 assert.equal(x.handoff,expected.handoff,message+' handoff');
 assert.equal(x.verifiedEnd,expected.verifiedEnd,message+' result latch');
 assert.equal(calls,expected.calls,message+' transfer attempts');checks+=4;
}
decision({solo:false,phase:'ended',mpResult:{team:[]},notify:false,host:true,roomLobby:true},
 {releaseWaiters:true,handoff:false,verifiedEnd:true,calls:0},'authoritative end');
decision({solo:false,phase:'running',mpResult:null,notify:true,host:true,roomLobby:true,transferResult:true},
 {releaseWaiters:false,handoff:true,verifiedEnd:false,calls:1},'host leaves while allies continue');
decision({solo:false,phase:'running',mpResult:null,notify:true,host:true,roomLobby:true,transferResult:false},
 {releaseWaiters:false,handoff:false,verifiedEnd:false,calls:1},'no host handoff must still wait for authoritative end');
decision({solo:false,phase:'running',notify:true,host:false,roomLobby:true},
 {releaseWaiters:false,handoff:false,verifiedEnd:false,calls:0},'guest cannot unlock queue');
decision({solo:false,phase:'running',notify:false,host:true,roomLobby:true},
 {releaseWaiters:false,handoff:false,verifiedEnd:false,calls:0},'silent early exit never promotes');
decision({solo:false,phase:'preparing',notify:true,host:true,roomLobby:true},
 {releaseWaiters:false,handoff:false,verifiedEnd:false,calls:0},'prepare phase cannot release');
decision({solo:true,phase:'running',notify:true,host:true,roomLobby:true},
 {releaseWaiters:false,handoff:false,verifiedEnd:false,calls:0},'offline solo has no social queue');
decision({solo:false,phase:'ended',mpResult:null,notify:false,host:true,roomLobby:true},
 {releaseWaiters:false,handoff:false,verifiedEnd:false,calls:0},'fake phase without end result cannot release');
ok(arena.includes("if(exitPlan.releaseWaiters)B().ns249ArenaFinished?.();"),'promotion is gated in actual stop()');
ok(arena.includes('const exitPlan=ns250ExitPlan({'),'stop chooses policy before clearing results');
ok(arena.indexOf('const exitPlan=ns250ExitPlan({')<arena.indexOf("N.mpResult=null;"),'result must be checked before reset');
ok(html.includes("const transferred=NS155_LOBBY.prepareLeave()"),'host exit uses existing authenticated lobby successor');
ok(html.includes("if(transferred)ns249Notice"),'players notified when host handoff begins');
console.log('V250 SAFE ARENA EARLY-EXIT PASS',JSON.stringify({checks,examples:8,hostHandoff:true,waiterIsolation:true,exactServerEndRequired:true}));
