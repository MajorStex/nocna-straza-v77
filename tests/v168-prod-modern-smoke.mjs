import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
// Modern live relay compatibility smoke: no sandbox edits, no rewards, no deploy.
const base='https://nocna-straza-relay.stefanstevic1996.workers.dev';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const h=await fetch(base+'/health',{cache:'no-store',signal:AbortSignal.timeout(15000)});assert.equal(h.status,200);
const health=await h.json();assert(health.ok&&health.arenaBuild>=168&&health.arenaWorld?.w===4200&&health.arenaWorld?.h===4200);
const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=[...randomBytes(6)].map(b=>chars[b%chars.length]).join('');
const req=await fetch(base+'/arena/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code,seats:['p1','p2']}),signal:AbortSignal.timeout(15000)});
assert.equal(req.status,200,await req.clone().text());const room=await req.json();assert(room.ok&&room.match&&room.tickets?.p1&&room.tickets?.p2);
const peers=['p1','p2'].map(id=>{
 const ws=new WebSocket(base.replace(/^http/,'ws')+'/arena/'+room.match),received=[];
 ws.addEventListener('open',()=>ws.send(JSON.stringify({t:'hello',id,protocol:140,ticket:room.tickets[id],startAck:1})));
 ws.addEventListener('message',event=>{try{const m=JSON.parse(event.data);if(m.t==='start'&&ws.readyState===1)ws.send(JSON.stringify({t:'startAck'}));if(m.t==='welcome'||m.t==='start'||m.t==='s')received.push(m);if(received.length>150)received.shift()}catch{}});
 return{id,ws,received};
});
const last=p=>p.received.filter(x=>x.t==='s').at(-1);
try{
 const start=Date.now();
 while(Date.now()-start<20000){
  if(peers.every(p=>p.received.some(x=>x.t==='welcome')&&p.received.some(x=>x.t==='start')&&last(p)?.players?.length===2))break;
  await sleep(80);
 }
 assert(peers.every(p=>p.received.some(x=>x.t==='welcome')&&p.received.some(x=>x.t==='start')&&last(p)?.players?.length===2),'both seats must receive start + full authoritative snapshot: '+JSON.stringify(peers.map(p=>[p.id,p.received.map(x=>x.t).slice(-5)])));
 for(const p of peers){
  const w=p.received.find(x=>x.t==='welcome'),s=p.received.filter(x=>x.t==='s');
  assert.deepEqual([w.world.w,w.world.h],[4200,4200]);
  assert(s.length>2&&s.every((x,i)=>i===0||x.tick>s[i-1].tick),'monotonic server ticks');
  assert(s.every(x=>x.players.length===2),'both seats persist in combat');
  assert(s.every(x=>x.mobs.length<=80),'bounded enemy world');
 }
 if(health.arenaRelease>=211){
  assert(peers.every(p=>last(p).waveTotal>=24),'modern horde calendar available');
 }else{
  assert(peers.every(p=>last(p).mobs.length<=80),'legacy horde remains bounded');
 }
 console.log('LIVE MODERN RELAY TWO-PEER PASS',JSON.stringify({release:health.arenaRelease,build:health.arenaBuild,ticks:peers.map(p=>last(p).tick),mobs:peers.map(p=>last(p).mobs.length)}));
}finally{for(const p of peers)try{p.ws.close()}catch{}}
