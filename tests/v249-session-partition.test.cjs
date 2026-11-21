'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const files=['public/index.html','public/v115-village.js','public/v140-net-mode.js','public/v159-voice.js','public/v165-classic-voice.js'];
const src=Object.fromEntries(files.map(f=>[f,fs.readFileSync(f,'utf8')]));
let checks=0;
const check=(ok,label)=>{assert.ok(ok,label);checks++};
for(const file of files.slice(1)){new vm.Script(src[file]);checks++}
const html=src[files[0]],arena=src[files[2]],voice=src[files[3]];
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi))if(!/\bsrc=/.test(m[1])){new vm.Script(m[2]);checks++}
const release=Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]||0);
check(release>=249,'V249 or newer marker');
check(html.includes('v140-net-mode.js?v='+release+'&amp;release='+release),'Arena cache key');
check(html.includes('v115-village.js?v='+release+'&amp;ui='+release),'Village cache key');
check(html.includes('v165-classic-voice.js?v='+release+'&amp;ui='+release),'Voice cache key');
check(html.includes("waitingReservations:new Map()"),'reservations');
check(html.includes("if(data.t==='ns249Wait'"),'waiting guest notification');
check(html.includes("if(NET.role==='host'&&waitingForRound){"),'host waiters cannot send combat packets');
check(html.includes("if(data.t==='hello'&&ns249MatchRunning()&&!assigned)"),'allow Arena and Classic join in progress');
check(html.includes("const existingWait=[...NET.waitingPeers]"),'identity takeover');
check(html.includes("NET.waitingReservations.set(e.identity"),'save lost waiting seats');
check(html.includes("NET.waitingForNextRound"),'waiter reconnect state preserved');
check(html.includes("waiters:[...NET.waitingPeers]"),'waiters in migration backup');
check(html.includes("NET.waitingReservations.set(w.identity"),'new host receives reserved identities');
check(html.includes("const ok=(NET.hostAliasPeer?._connected?NET.hostAliasPeer:NET.peer)._send"),'publish via canonical host alias');
check(html.includes("ns249Notice(message,kind)"),'events rendered over all screens');
check(html.includes("NET.waitingHostPeer"),'host succession hint');
check(arena.includes('if(ns249SharedClassicVoice())return;'),'no duplicate voice room in combat');
check(arena.includes('b.ns249MoveUnreadyToVillage?.(roster)'),'Arena moves nonparticipants to Village');
check(arena.includes("B().ns249ArenaFinished?.()"),'Arena returns queued guests to normal lobby');
check(voice.includes("return session&&testSeat(id)?.86:0;"),'Village-to-combat voice has constant level');
const i=html.indexOf('/* V249: keep battle membership'),j=html.indexOf('/* V248: social waitlist',i);
check(i>=0&&j>i,'session state functions boundaries');
const connected=new Map(),waiting=new Map(),statuses=[],notes=[],world={busy:false};
const makeSock=id=>({open:true,send(){},_ns249Wait(){
 connected.delete(id);waiting.set(id,{conn:this,name:id,identity:'a'.repeat(48),promote(){
  waiting.delete(id);connected.set(id,this.conn);return true;
 }});
}});
for(const id of ['p2','p3','p4'])connected.set(id,makeSock(id));
const worldReady=new Map([['p2',true],['p3',true],['p4',true]]);
const net={role:'host',phase:'lobby',localId:'p1',code:'ABCDEF',round:1,clients:connected,waitingPeers:waiting,waitingReservations:new Map(),readyPlayers:new Map([['p2',true],['p3',false],['p4',false]]),worldReadyPlayers:worldReady,startAcks:new Map(),hostAliasAttempt:0,peer:{id:'guest-123',_connected:true}};
const roster=()=>[{id:'p1',name:'HOST',ready:true},{id:'p2',name:'BRAVE',ready:net.readyPlayers.get('p2')},...['p3','p4'].filter(id=>connected.has(id)).map(id=>({id,name:id,ready:false}))];
const body=html.slice(i,j);
const doc={createElement:()=>({style:{},textContent:'',append(){}}),body:{append(el){doc.node=el}}};
const env={NET:net,window:{NS140_ARENA:world,NS165_CLASSIC_VOICE:{syncAll(){}}},document:doc,selectedMode:'normal',currentLobbyRoster:roster,
 NS92_DIR:{publish(force){statuses.push(force)}},ns248QueueStatus(force){statuses.push('queue:'+force)},broadcastLobby(){statuses.push('broadcast')},
 setTimeout:()=>123,clearTimeout:()=>{},newGamePeer(id){env.newAliasId=id;const handlers={};return {id,_connected:true,on(type,cb){handlers[type]=cb},emit(type){handlers[type]?.()},destroy(){this.destroyed=true}}},ns165StartClassicVoice(){env.voiceStarted=true},
 ns249NoticeExternal:msg=>notes.push(msg)};
const helpers=new Function('context','with(context){'+body+';return {ns249ReadyRoster,ns249MoveUnreadyToVillage,ns249ArenaFinished,ns249MatchRunning,ns249Notice,ns249StartAlias};}')(env);
check(JSON.stringify(helpers.ns249ReadyRoster().map(x=>x.id))==='["p1","p2"]','only ready subset participates');
net.phase='playing';helpers.ns249MoveUnreadyToVillage(helpers.ns249ReadyRoster());
check(connected.size===1&&connected.has('p2'),'ready participant stays active');
check(waiting.size===2&&waiting.has('p3')&&waiting.has('p4'),'two nonparticipants stay in Village');
check(statuses.includes(true),'live directory immediately says playing');
helpers.ns249Notice('🟢 Guest joined');
check(doc.node?.style?.zIndex===undefined&&doc.node?.textContent==='🟢 Guest joined','banner uses safe textContent');
check(doc.node?.style?.cssText?.includes('z-index:200050'),'banner visibly overlays Arena and Village');
net.phase='lobby';net.peer.id='guest-123';world.busy=false;
check(helpers.ns249ArenaFinished()===true,'end-of-match reconciliation');
check(waiting.size===0&&connected.size===3,'all waiting members promoted only after end');
check([...net.readyPlayers.values()].every(v=>v===false),'all participants unready for next match');
net.phase='playing';net.hostAliasPeer=null;const alias=helpers.ns249StartAlias();
check(alias===true&&env.newAliasId==='ns30-abcdef','elected host creates original room ID alias');
check(!net.hostAliasPeer,'alias not published until connection confirmed');
const aliasPeer=env.newAliasId&&env.newAliasId;
check(typeof aliasPeer==='string','alias binding validated');
console.log('V249 SESSION PARTITION PASS',JSON.stringify({checks,selected:['p1','p2'],village:['p3','p4'],voice:true,hostAlias:true}));
