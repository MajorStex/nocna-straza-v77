'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const source=fs.readFileSync(root+'/v140-net-mode.js','utf8'),html=fs.readFileSync(root+'/index.html','utf8');
const art=fs.readFileSync(root+'/v266-temple-art.js','utf8');
new vm.Script(source);new vm.Script(art);
assert(html.includes('v266-temple-art.js?v=266'),'Temple art loads before Arena script');
assert(html.indexOf('v266-temple-art.js')<html.indexOf('v140-net-mode.js'),'asset ordering');
assert(source.includes('q[0]<=332'),'all 21 server-authoritative Temple guardians survive packet validation');
assert(source.includes('d.id-300>=awakeCount'),'slain Temple guards never reappear as sleepers after snapshot pruning');
const extract=(name,next)=>{
 const a=source.indexOf('function '+name+'('),b=source.indexOf('\nfunction '+next+'(',a+8);
 assert(a>=0&&b>a,'extract '+name);
 return source.slice(a,b);
};
const src=[
 extract('expWorld','expMobs'),extract('expMobs','expNear'),
 extract('expNear','expParty'),extract('expWake','expDrop'),
 extract('expReward','expPacket')
].join('\n');
const api=new Function('arenaHeavyStats',src+'\nconst EXP_CORE={x:1480,y:840};return {expWorld,expMobs,expWake,expReward}')(
 (kind,wave)=>({kind,hp:80+wave*3,maxHp:80+wave*3,moveSpeed:90,bodyRadius:kind==='brute'?25:14}));
const base={w:4200,h:4200,r:14,obstacles:[],classicProps:[]},world=api.expWorld(base,1);
const worlds=JSON.stringify({obstacles:world.obstacles,templeDecor:world.templeDecor,templeSleepers:world.templeSleepers});
let fingerprint=2166136261;for(const ch of worlds)fingerprint=Math.imul(fingerprint^ch.charCodeAt(0),16777619)>>>0;
assert.equal(fingerprint.toString(16),'8f992e24','SOLO maze matches relay reference');
assert.deepEqual(api.expWorld(base,1),world,'deterministic, no map RNG');
assert.equal(world.templeSleepers.length,21);
assert.equal(new Set(world.templeDecor.map(d=>d.kind)).size,14);
assert(world.templeDecor.length>=80&&world.obstacles.filter(o=>o.kind==='templeWall').length>=70);
const collision=(x,y,r=14)=>world.obstacles.some(o=>{
 const nx=Math.max(o.x,Math.min(o.x+o.w,x)),ny=Math.max(o.y,Math.min(o.y+o.h,y));
 return (x-nx)**2+(y-ny)**2<r*r;
});
for(const [x,y] of [[235,225],[235,330],[1480,840]])assert(!collision(x,y),'spawn, exit, or diamond is not blocked');
const seen=new Set([0]),queue=[0],cols=12,rows=8;
while(queue.length){
 const n=queue.shift(),x=n%cols,y=Math.floor(n/cols);
 for(const k of [x+1<cols?n+1:-1,x>0?n-1:-1,y+1<rows?n+cols:-1,y>0?n-cols:-1]){
  if(k<0||seen.has(k))continue;
  const mx=245+(x+k%cols)*108/2,my=300+(y+Math.floor(k/cols))*108/2;
  if(!collision(mx,my)){seen.add(k);queue.push(k)}
 }
}
assert.equal(seen.size,96,'every cell reachable without bypassing a collider');
let mobs=api.expMobs(1,10,100,world);
assert.equal(mobs.length,0,'not one Temple enemy can be attacked before diamond');
let z={id:1,done:0,core:false},players=new Map();
for(let i=1;i<=6;i++)players.set('p'+i,{id:'p'+i,online:true,hp:100,maxHp:100,knocked:false,finalDead:false,paused:false,background:false,x:235,y:225});
assert(!api.expWake(mobs,players,z,world,10,100));
assert(!api.expReward(z,mobs,players),'cannot clear sleeping Temple before diamond');
players.get('p1').x=1480;players.get('p1').y=840;
assert.equal(api.expWake(mobs,players,z,world,10,105),true,'one authoritative diamond pickup');
assert(z.core&&z.wakeTick===105&&z.templeSpawned===0);
assert(!api.expReward(z,mobs,players),'zero early spawns must not award victory');
for(let tick=106;tick<=339;tick++){
 const before=mobs.length;
 assert.equal(api.expWake(mobs,players,z,world,10,tick),false,'diamond triggers only once');
 assert(mobs.length-before<=1,'staggered waking at most one guard per tick');
 if(tick===128)assert.equal(mobs.length,0,'still untargetable during rising animation');
 if(tick===232){
  z=JSON.parse(JSON.stringify(z));mobs=JSON.parse(JSON.stringify(mobs));
 }
}
assert.equal(mobs.length,21);
assert.equal(new Set(mobs.map(m=>m.id)).size,21,'reconnect restores every unique guardian once');
assert(mobs.every(m=>!m.expSleeping&&!m.labFrozen&&m.hp>0));
assert.equal(api.expReward(z,mobs,players),false,'no rewards while any sentinel is alive');
for(const m of mobs)m.hp=0;
assert.equal(api.expReward(z,mobs,players),true);
assert.equal(api.expReward(z,mobs,players),false,'no duplicate reward on reconnect');
assert.equal(z.done&2,2);
let canvases=0,draws=0;
const drawing=()=>new Proxy({drawImage(){draws++},createLinearGradient(){return {addColorStop(){}}}},{
 get(t,k){return k in t?t[k]:()=>{}}});
const window={};
vm.runInNewContext(art,{window,document:{createElement(type){assert.equal(type,'canvas');canvases++;return {width:0,height:0,getContext:drawing}}},Math,WeakMap});
const d=window.NS266_TEMPLE,ctx=drawing(),view={left:0,right:1800,top:0,bottom:1450};
d.floor(ctx,view);
for(const o of world.obstacles.filter(o=>o.kind==='templeWall').slice(0,6))d.wall(ctx,o,view);
for(const prop of world.templeDecor)d.decor(ctx,prop,view);
for(const guard of world.templeSleepers)d.sleeper(ctx,guard,view,105,120);
for(const guard of mobs){guard.hp=100;d.guardianPose(ctx,guard,{tick:350,coreTick:105,now:900,visible:view})}
const initial=canvases;
for(let i=0;i<3;i++){d.floor(ctx,view);d.wall(ctx,world.obstacles.find(o=>o.kind==='templeWall'),view);d.decor(ctx,world.templeDecor[0],view)}
assert.equal(canvases,initial,'all art canvases reused after warmup');
assert(canvases<=27&&draws>150,'cached decorations and animated guards actually draw');
assert(!/fetch\(|WebSocket|setInterval\(/.test(art),'art never adds network or gameplay tick work');
console.log('V266 TEMPLE PASS: 12x8 reachable maze, 14 decor types, 21 untargetable sleepers, staggered 6-player wake and resumable rewards, cached assets');
