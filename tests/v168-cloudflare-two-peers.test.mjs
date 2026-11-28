import assert from 'node:assert/strict';
const base=process.env.V168_RELAY_PREVIEW||
 'https://feature-v266-temple-maze-revival-nocna-straza-relay.stefanstevic1996.workers.dev';
assert.match(new URL(base).hostname,/^feature-v266-temple-maze-revival-nocna-straza-relay\.stefanstevic1996\.workers\.dev$/,'isolated V266 preview only');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const health=await fetch(base+'/health?verify=v168-'+Date.now(),{signal:AbortSignal.timeout(20000)});
assert.equal(health.status,200,'preview Worker health');
const status=await health.json();
assert.equal(status.arenaBuild,168,'wire protocol build remains 168');assert.equal(status.arenaRelease,266);assert.equal(status.arenaQa?.temple266,true);assert.equal(status.arenaQa?.commit,'f0cbc6851732daaa4772305ab6d956afe05cb705');
assert.deepEqual(status.arenaWorld,{w:4200,h:4200});
assert.equal(status.arenaXp,true);
console.log('V168 PREVIEW HEALTH PASS',JSON.stringify({build:status.arenaBuild,world:status.arenaWorld}));
const response=await fetch(base+'/arena/create',{method:'POST',headers:{'content-type':'application/json'},
 body:JSON.stringify({code:Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join(''),seats:['p1','p2'],clientRelease:266}),signal:AbortSignal.timeout(20000)});
assert.equal(response.status,200,await response.clone().text());
const room=await response.json();
assert(room.ok&&/^[a-f0-9]{24}$/.test(room.match)&&room.tickets.p1&&room.tickets.p2,'room creation');
const openPeer=id=>{
 const messages=[],url=base.replace(/^http/,'ws')+'/arena/'+room.match;
 const ws=new WebSocket(url);
 ws.addEventListener('open',()=>ws.send(JSON.stringify({t:'hello',id,protocol:140,ticket:room.tickets[id],startAck:1})));
 ws.addEventListener('message',event=>{
  try{const m=JSON.parse(event.data);if(m.t==='start')ws.send(JSON.stringify({t:'startAck'}));messages.push(m);if(messages.length>240)messages.shift()}catch{}
 });
 return {id,ws,messages,send:m=>ws.readyState===1&&ws.send(JSON.stringify(m))};
};
const peers=[openPeer('p1'),openPeer('p2')];
let seq=0;const heartbeat=setInterval(()=>{seq++;for(const p of peers)p.send({t:'i',seq,ax:0,ay:0,attack:0,rev:0});},150);
async function until(condition,timeout=14000){
 const beginning=Date.now();
 while(Date.now()-beginning<timeout){
  const value=condition();if(value)return value;
  await sleep(60);
 }
 throw new Error('Network two-peer timeout; state '+JSON.stringify(peers.map(p=>({id:p.id,events:p.messages.slice(-2).map(m=>m.t),last:latest(p)?.players,ack:latest(p)?.ack,mobs:latest(p)?.mobs?.slice(0,8),drops:latest(p)?.drops?.slice(0,5)}))));
}
const latest=p=>p.messages.filter(m=>m.t==='s').at(-1);
try{
 await until(()=>peers.every(p=>p.messages.some(m=>m.t==='welcome')&&p.messages.some(m=>m.t==='start')&&latest(p)));
 const welcome=peers.map(p=>p.messages.find(m=>m.t==='welcome'));
 for(const w of welcome){
  assert.equal(w.serverBuild,168);
  assert.deepEqual([w.world.w,w.world.h],[4200,4200]);
 }
 const first=peers.map(latest);
 assert(first.every(m=>m.players.length===2&&m.waveTotal===12&&m.mobs.length>0&&m.mobs.length<=12),'same server world/horde to two guests');
 assert.deepEqual(first[0].mobs.map(m=>m[0]),first[1].mobs.map(m=>m[0]));
 assert(first.every(m=>m.players.every(p=>p[11]===1&&p[12]===0&&p[13]===160&&p[14]===0)));
 const p1row=first[0].players.find(p=>p[0]==='p1');
 const x=p1row[1]/10,y=p1row[2]/10;
 // Wait for actual player input ACK: the authority rejects inactive auto-combat.
 await until(()=>peers.every(p=>latest(p)?.ack>0));
 // Spawn an authenticated sandbox test mob at 45px from p1. The host cannot
 // write damage, XP or gems: only server auto-attack produces a single drop.
 peers[0].send({t:'lab',action:'spawnMob',kind:'goblin',quantity:1,hp:1,x:x+97,y:y+32});
 await until(()=>peers.every(p=>latest(p)?.players.some(row=>row[14]>=1)),13000);
 const one=peers.map(latest);
 const amounts=one.map(m=>m.players.map(row=>[row[0],row[12],row[14]]));
 assert.deepEqual(amounts[0],amounts[1],'both clients must receive same XP ownership');
 assert.equal(amounts[0].reduce((sum,row)=>sum+row[1],0),7,'a single XP crystal gives exactly 7 EXP');
 assert.equal(amounts[0].reduce((sum,row)=>sum+row[2],0),1,'exactly one of two clients picks it up');
 await sleep(900);
 const repeat=latest(peers[0]).players.map(row=>[row[0],row[12],row[14]]);
 assert.deepEqual(repeat,amounts[0],'no XP replay after next snapshots');
 console.log('V168 TWO REAL WEBSOCKETS PASS',JSON.stringify({world:status.arenaWorld,peerXp:amounts[0],ticks:one.map(m=>m.tick)}));
}finally{clearInterval(heartbeat);for(const peer of peers)peer.ws.close()}
