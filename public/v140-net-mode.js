/* V140 independent lobby -> authoritative arena test. Zero rewards. */
(()=>{
'use strict';
if(window.NS140_ARENA)return;
// V164 temporary public testing: New Zone solo and co-op are open from account level 0.
const NS140_TEMP_UNLOCK_LEVEL=0;
// V256: read the *loaded* HTML release, not a hard-coded script/build number.
const NS140_RELEASE=document.querySelector('meta[name="ns-release"]')?.content||((/\bv(\d+)\b/i.exec(document.title)||[])[1]||'?');
const B=()=>window.__NS110_BRIDGE||{},A=()=>window.NS152_AUDIO||null,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// BEGIN V189 SPELL MECHANICS
// V189 shared Nova Zone spell mechanics (classic NS93 values, zero permanent rewards).
const ARENA_SPELLS=[
  {id:'spark',icon:'✦',en:'Spark',sr:'Iskra',cost:12,price:0,cd:3.6,radius:57,damage:29,range:355,color:'#a6d9ff',audio:490,cap:4},
  {id:'lightning',icon:'⚡',en:'Lightning',sr:'Grom',cost:26,price:7,cd:6.5,radius:63,damage:61,range:360,color:'#b9b0ff',audio:260,cap:5},
  {id:'fire',icon:'🔥',en:'Fireburst',sr:'Vatrena eksplozija',cost:23,price:6,cd:5.4,radius:86,damage:41,range:350,color:'#ffad6b',audio:160,cap:7},
  {id:'frost',icon:'❄',en:'Glacial Spike',sr:'Ledeni šiljci',cost:28,price:9,cd:8.5,radius:110,damage:31,range:340,color:'#a0e7f7',audio:420,cap:7,slow:2.4},
  {id:'chain',icon:'⌁',en:'Chain Storm',sr:'Lančana oluja',cost:36,price:12,cd:10,radius:112,damage:49,range:365,color:'#dab3ff',audio:320,cap:5},
  {id:'comet',icon:'☄',en:'Comet',sr:'Kometa',cost:48,price:17,cd:12,radius:118,damage:79,range:370,color:'#ffbd8a',audio:125,cap:8},
  {id:'heal',icon:'✚',en:'Healing Circle',sr:'Krug lečenja',cost:36,price:11,cd:15,radius:135,damage:0,heal:28,range:290,color:'#8be3b2',audio:660,cap:6},
  {id:'nova',icon:'✺',en:'Arcane Nova',sr:'Magični talas',cost:61,price:22,cd:19,radius:150,damage:68,range:325,color:'#d2aaff',audio:190,cap:9}
 ];
function arenaSpellInit(p,cls){const mage=cls==='mage',max=(mage?102:64)+(p.baseManaBonus||0);if(!Number.isFinite(p.spellMana)){p.spellMana=max;p.spellCd=Array(8).fill(0)}p.spellMax=max;p.spellMana=Math.min(max,p.spellMana);p.spellRegen=(mage?4.3:2.5)+(p.baseManaRegen||0);if(!Array.isArray(p.spellCd)||p.spellCd.length!==8)p.spellCd=Array(8).fill(0)}
function arenaSpellTick(p,cls){arenaSpellInit(p,cls);p.spellMana=Math.min(p.spellMax,p.spellMana+p.spellRegen/30)}
function arenaSpellState(p,tick){return [Math.round((p.spellMana||0)*10),p.spellMax||64,(p.spellCd||Array(8).fill(0)).map(t=>Math.max(0,t-tick)),p.spellSeq||0]}
function arenaSpellCast({p,players,mobs,world,tick,cls,slot,x,y,kill,damageRule,clearPath}){if(!p||p.hp<=0||p.knocked||!Number.isInteger(slot)||!ARENA_SPELLS[slot]||!Number.isFinite(x)||!Number.isFinite(y))return false;arenaSpellInit(p,cls);const s=ARENA_SPELLS[slot];if(tick<(p.spellTryAt??-100)+5||tick<(p.spellCd[slot]||0)||p.spellMana<s.cost||x<30||y<30||x>world.w-30||y>world.h-30||(p.x-x)**2+(p.y-y)**2>s.range**2||(clearPath&&!clearPath(p,{x,y})))return false;p.spellTryAt=tick;p.spellMana-=s.cost;p.spellCd[slot]=tick+Math.round(s.cd*30);if(s.heal){for(const a of players.values()){if(a.hp<=0||a.knocked||a.online===false||(a.x-x)**2+(a.y-y)**2>=s.radius**2)continue;a.hp=Math.min(a.maxHp||100,a.hp+s.heal)}}else{const victims=[];for(const m of mobs){if(m.hp<=0)continue;const radius=s.radius+(m.bodyRadius||(m.kind==='troll'?34:14)),d=(m.x-x)**2+(m.y-y)**2;if(d<=radius**2&&(!clearPath||clearPath({x,y},m)))victims.push({m,d,radius})}victims.sort((a,b)=>a.d-b.d||a.m.id-b.m.id);for(let i=0;i<Math.min(s.cap,victims.length);i++){const {m,d,radius}=victims[i],damage=Math.max(1,Math.round(s.damage*Math.max(.42,1-Math.sqrt(d)/radius*.5)*(['troll','rotfiend','boss','werewolfAlpha','dragon'].includes(m.kind)?.48:1)*(cls==='mage'?1.09:1)*(p.baseSpellPower||1)));m.hp=Math.max(0,m.hp-Math.max(0,damageRule?damageRule(p,m,damage):damage));m.hitTick=tick;if(s.slow){m.spellSlowUntil=Math.max(m.spellSlowUntil||0,tick+Math.round(s.slow*30));m.spellSlowFactor=.69}if(m.hp===0)kill(m,p)}}return [tick*6+Number(p.id.slice(1))-1,slot,Math.round(x),Math.round(y),tick]}
function arenaSpellExpire(mobs,tick){for(const m of mobs)if(m.spellSlowFactor&&tick>=m.spellSlowUntil){m.spellSlowFactor=0;m.spellSlowUntil=0}}
function arenaSpellEvents(events,tick){return events.filter(e=>tick-e[4]<=24).slice(-18)}
// END V189 SPELL MECHANICS
// Shared V152 crowd formula identical to server navigation and 30Hz movement.
// V224: radius-aware shared flow fields. Exact swept-circle edges, local waypoint recovery,
// 15 Hz steering, 30 Hz movement; bounded field builds and neighbour work.
function createArenaCrowdSteering(world,move){
 const CELL=36,COLS=Math.ceil(world.w/CELL),ROWS=Math.ceil(world.h/CELL),COUNT=COLS*ROWS,INF=65535;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),BLOCK=128,collisionCells=new Map(),flows=new Map(),graphs=new Map(),pending=new Map(),goalMemo=new Map(),targets=new Map();
 let obstacleRef=null,budgetTick=-1,budget=2,builds=0,lastWork=0;
 const pursuit=new Map(); // V255: 6 bounded per-player states, authoritative in MP.
 const cx=i=>(i%COLS+.5)*CELL,cy=i=>(Math.floor(i/COLS)+.5)*CELL;
 const grid=(x,y)=>clamp(Math.floor(y/CELL),0,ROWS-1)*COLS+clamp(Math.floor(x/CELL),0,COLS-1);
 function indexObstacles(){
  collisionCells.clear();obstacleRef=world.obstacles;flows.clear();graphs.clear();pending.clear();goalMemo.clear();targets.clear();const pad=72;
  for(const o of world.obstacles||[])for(let y=Math.floor((o.y-pad)/BLOCK);y<=Math.floor((o.y+o.h+pad)/BLOCK);y++)for(let x=Math.floor((o.x-pad)/BLOCK);x<=Math.floor((o.x+o.w+pad)/BLOCK);x++){
   const k=x+','+y;let list=collisionCells.get(k);if(!list)collisionCells.set(k,list=[]);list.push(o);
  }
 }
 indexObstacles();
 function ensure(){if(obstacleRef!==world.obstacles)indexObstacles()}
 function nearby(x,y,tx=x,ty=y){
  const l=Math.floor(Math.min(x,tx)/BLOCK),r=Math.floor(Math.max(x,tx)/BLOCK),t=Math.floor(Math.min(y,ty)/BLOCK),b=Math.floor(Math.max(y,ty)/BLOCK);
  if(l===r&&t===b)return collisionCells.get(l+','+t)||[];
  if((r-l+1)*(b-t+1)>96)return world.obstacles||[];
  const out=new Set();for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)for(const o of collisionCells.get(i+','+j)||[])out.add(o);return out;
 }
 function pointDist(x,y,o){const a=x-clamp(x,o.x,o.x+o.w),b=y-clamp(y,o.y,o.y+o.h);return a*a+b*b}
 function clearPath(x,y,tx,ty,r=world.r||14){
  if(tx<r||ty<r||tx>world.w-r||ty>world.h-r)return false;
  const dx=tx-x,dy=ty-y,len=dx*dx+dy*dy,rr=Math.max(0,r-.025)**2,minX=Math.min(x,tx),maxX=Math.max(x,tx),minY=Math.min(y,ty),maxY=Math.max(y,ty);
  for(const o of nearby(x,y,tx,ty)){
   if(o.x-r>maxX||o.x+o.w+r<minX||o.y-r>maxY||o.y+o.h+r<minY)continue;
   if(pointDist(x,y,o)<rr||pointDist(tx,ty,o)<rr)return false;
   if(len<1e-10)continue;
   let low=0,high=1;
   if(Math.abs(dx)<1e-9){if(x<o.x||x>o.x+o.w)low=2}
   else{const a=(o.x-x)/dx,b=(o.x+o.w-x)/dx;low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b))}
   if(Math.abs(dy)<1e-9){if(y<o.y||y>o.y+o.h)low=2}
   else{const a=(o.y-y)/dy,b=(o.y+o.h-y)/dy;low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b))}
   if(low<=high)return false;
   // Rounded rectangle corners: no false blocking while sliding along a wall.
   for(let j=0;j<4;j++){const ax=o.x+(j&1?o.w:0)-x,ay=o.y+(j&2?o.h:0)-y,t=clamp((ax*dx+ay*dy)/len,0,1);if((ax-t*dx)**2+(ay-t*dy)**2<rr)return false}
  }
  return true;
 }
 function walkable(x,y,r=(world.r||14)+2){ensure();return clearPath(x,y,x,y,r)}
 const tier=r=>r<=16?16:r<=24?24:r<=32?32:r<=52?52:Math.min(70,Math.ceil(r));
 function graph(radius){
  const r=tier(radius);let g=graphs.get(r);if(g)return g;
  const open=new Uint8Array(COUNT),edges=new Uint8Array(COUNT),ready=new Uint8Array(COUNT);
  g={r,open,edges,ready};graphs.set(r,g);return g;
 }
 function nodeOpen(g,i){if(!g.open[i])g.open[i]=clearPath(cx(i),cy(i),cx(i),cy(i),g.r+1)?1:2;return g.open[i]===1}
 function edgeMask(g,i){
  if(g.ready[i])return g.edges[i];g.ready[i]=1;if(!nodeOpen(g,i))return 0;
  let mask=0;const x=i%COLS,y=Math.floor(i/COLS);
  for(let k=0;k<8;k++){const [dx,dy]=dirs[k],nx=x+dx,ny=y+dy;if(nx<0||nx>=COLS||ny<0||ny>=ROWS)continue;
   const j=ny*COLS+nx;if(!nodeOpen(g,j))continue;
   if(clearPath(cx(i),cy(i),cx(j),cy(j),g.r+1))mask|=1<<k;
  }
  g.edges[i]=mask;return mask;
 }
 function nearbyNodes(x,y,range,fn){
  const i=grid(x,y),a=i%COLS,b=Math.floor(i/COLS);
  for(let dy=-range;dy<=range;dy++)for(let dx=-range;dx<=range;dx++){const nx=a+dx,ny=b+dy;if(nx>=0&&nx<COLS&&ny>=0&&ny<ROWS)fn(ny*COLS+nx)}
 }
 function nearestOpen(x,y,r=world.r||14){
  ensure();const g=graph(r);let best=-1,score=Infinity;
  nearbyNodes(x,y,3,i=>{if(!nodeOpen(g,i))return;const d=(cx(i)-x)**2+(cy(i)-y)**2;if(d<score&&clearPath(cx(i),cy(i),x,y,3)){best=i;score=d}});
  if(best<0)nearbyNodes(x,y,3,i=>{if(!nodeOpen(g,i))return;const d=(cx(i)-x)**2+(cy(i)-y)**2;if(d<score){best=i;score=d}});
  return best;
 }
 // A field can be partially usable while its BFS grows. Fixed work, never time-based simulation.
 function expand(task,limit){
  const {g,distance,queue}=task;let used=0;
  while(task.head<task.tail&&used<limit){used++;const i=queue[task.head++],mask=edgeMask(g,i);for(let k=0;k<8;k++){if(!(mask&(1<<k)))continue;const [dx,dy]=dirs[k],j=i+dy*COLS+dx;if(distance[j]!==INF)continue;distance[j]=distance[i]+1;queue[task.tail++]=j}}
  return used;
 }
 function workFields(){
  lastWork=0;
  while(pending.size&&lastWork<384){const [key,task]=pending.entries().next().value;pending.delete(key);
   lastWork+=expand(task,Math.min(128,384-lastWork));if(task.head<task.tail)pending.set(key,task)
  }
 }
 function field(x,y,r=world.r||14,limited=false){
  ensure();const g=graph(r),memoKey=g.r+':'+Math.round(x)+':'+Math.round(y);
  let goal=goalMemo.get(memoKey);if(goal===undefined){goal=nearestOpen(x,y,r);if(goalMemo.size>=64)goalMemo.clear();goalMemo.set(memoKey,goal)}if(goal<0)return null;
  const key=g.r+':'+goal;
  if(flows.has(key)){const hit=flows.get(key);flows.delete(key);flows.set(key,hit);if(!limited&&pending.has(key)){const task=pending.get(key);expand(task,COUNT);pending.delete(key)}return hit}
  if(limited&&budget<=0)return null;if(limited)budget--;builds++;
  if(flows.size>=40){const oldest=flows.keys().next().value;flows.delete(oldest);pending.delete(oldest)}
  const distance=new Uint16Array(COUNT);distance.fill(INF);const queue=new Uint16Array(COUNT);queue[0]=goal;distance[goal]=0;
  const task={g,distance,queue,head:0,tail:1};flows.set(key,distance);
  if(limited)pending.set(key,task);else expand(task,COUNT);
  return distance;
 }
 function pathDirection(m,target,gx,gy,r){
  if(clearPath(m.x,m.y,gx,gy,r))return [gx-m.x,gy-m.y,0];
  if(clearPath(m.x,m.y,target.x,target.y,r))return [target.x-m.x,target.y-m.y,0];
  const targetKey=target.id+':'+tier(r);let saved=targets.get(targetKey);
  if(!saved||budgetTick-saved.tick>=18||(target.x-saved.x)**2+(target.y-saved.y)**2>108**2){
   saved={x:target.x,y:target.y,tick:budgetTick};targets.set(targetKey,saved);if(targets.size>80)targets.delete(targets.keys().next().value)
  }
  const f=field(saved.x,saved.y,r,true);
  let direction=f?follow(m,f,r):[0,0,1];
  if(Math.hypot(direction[0],direction[1])>.5)return direction;
  const tierKey=tier(r)+':',goal=grid(target.x,target.y);let best=null,cost=10;
  for(const [key,d] of flows){if(d===f||!key.startsWith(tierKey))continue;const i=Number(key.slice(tierKey.length)),v=Math.abs(i%COLS-goal%COLS)+Math.abs(Math.floor(i/COLS)-Math.floor(goal/COLS));if(v<cost){const candidate=follow(m,d,r);if(Math.hypot(candidate[0],candidate[1])>.5){cost=v;best=candidate}}}
  if(best)return best;
  // While BFS is still expanding, approach only as far as the next safe step permits.
  const dx=gx-m.x,dy=gy-m.y,len=Math.hypot(dx,dy)||1,step=Math.min(14,len);
  return clearPath(m.x,m.y,m.x+dx/len*step,m.y+dy/len*step,r)?[dx,dy,1]:[0,0,1];
 }
 function follow(m,f,r){
  let best=-1,cost=Infinity;
  // Choose a physically reachable node from either side of a grid boundary.
  // Never jump to an open cell through a thin fence.
  nearbyNodes(m.x,m.y,2,i=>{if(f[i]===INF)return;const x=cx(i),y=cy(i),d=Math.hypot(x-m.x,y-m.y);if(d>82)return;const score=f[i]+d/CELL*1.05;if(score<cost&&clearPath(m.x,m.y,x,y,r)){cost=score;best=i}});
  if(best<0)return [0,0,1];
  // Look ahead along descending cells only if the whole swept segment is clear.
  const g=graph(r);let next=best;
  for(let n=0;n<3;n++){let dest=next,dc=f[next],mask=edgeMask(g,next);
   for(let k=0;k<8;k++){if(!(mask&(1<<k)))continue;const [dx,dy]=dirs[k],j=next+dy*COLS+dx;if(f[j]>=dc||!clearPath(m.x,m.y,cx(j),cy(j),r))continue;dest=j;dc=f[j]}
   if(dest===next)break;next=dest;
  }
  return [cx(next)-m.x,cy(next)-m.y,1];
 }
 // V255: Evasive-pursuit detector, sampled once each second, never per render frame.
 // Existing enemies ONLY: no hidden spawns, extra XP, or new network packets.
 const pursuitMob=m=>m.hp>0&&!m.labFrozen&&!m.cageGuard&&!m.expSleeping&&
  ['goblin','crawler','skeleton','brute'].includes(m.kind);
 const pursuitPlayer=p=>p&&p.online!==false&&!p.knocked&&!p.finalDead&&
  !p.paused&&!p.background&&p.hp>0&&/^p[1-6]$/.test(p.id);
 function updatePursuit(mobs,players,tick){
  if(tick%30!==0)return;
  for(const id of pursuit.keys())if(!pursuitPlayer(players.get(id)))pursuit.delete(id);
  for(const p of players.values()){
   if(!pursuitPlayer(p))continue;
   let nearest=Infinity,closeCount=0;
   for(const m of mobs){
    if(!pursuitMob(m))continue;
    const d2=(p.x-m.x)**2+(p.y-m.y)**2;
    if(d2>850**2)continue;
    closeCount++;
    if(d2<nearest)nearest=d2;
   }
   nearest=Math.sqrt(nearest);
   const old=pursuit.get(p.id);
   if(!old){pursuit.set(p.id,{x:p.x,y:p.y,nearest,seconds:0,vx:0,vy:0});continue}
   const dx=p.x-old.x,dy=p.y-old.y,moved=Math.hypot(dx,dy);
   // Melee contact, a shrinking gap or standing still ends escalation.
   // Casting spells is valid combat and never directly triggers a penalty.
   const evading=closeCount>=4&&nearest>120&&nearest<730&&moved>52&&
    nearest>=old.nearest-22;
   old.seconds=evading?Math.min(15,old.seconds+1):Math.max(0,old.seconds-2);
   old.vx=moved>40?dx/moved:0;old.vy=moved>40?dy/moved:0;
   old.x=p.x;old.y=p.y;old.nearest=nearest;
  }
 }
 function step(mobs,players,tick,options){
  ensure();if(budgetTick!==tick){budgetTick=tick;budget=2;goalMemo.clear();workFields()}
  if(options?.pursuit===true)updatePursuit(mobs,players,tick);else if(pursuit.size)pursuit.clear();
  const buckets=new Map(),pressure=new Map();for(const m of mobs)if(m.hp>0){const key=Math.floor(m.x/48)+','+Math.floor(m.y/48);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(m)}
  for(const m of mobs){
   if(m.hp<=0||m.labFrozen)continue;
   let target=players.get(m.targetId);
   // Stagger expensive route/avoidance sampling; motion remains continuous at 30Hz.
   if(m.navSteered&&target?.online&&!target.knocked&&target.hp>0&&tick<(m.retargetAt||0)&&(m.id&1)!==((tick>>1)&1))continue;
   m.navSteered=true;
   if(!target?.online||target.knocked||target.hp<=0||tick>=(m.retargetAt||0)){
    target=null;let score=Infinity;
    for(const p of players.values()){if(!p.online||p.knocked||p.hp<=0)continue;const d=Math.hypot(p.x-m.x,p.y-m.y)+(pressure.get(p.id)||0)*18+(p.id===m.targetId?-24:0);if(d<score){score=d;target=p}}
    m.targetId=target?.id||'';m.retargetAt=tick+24+(m.id%4)*7;
   }
   if(!target){m.vx=m.vy=0;continue}
   pressure.set(target.id,(pressure.get(target.id)||0)+1);
   const r=m.bodyRadius||world.r||14,range=Math.hypot(target.x-m.x,target.y-m.y),a=m.id*2.399963229728653,slot=range<145&&m.kind!=='troll'?28:0;
   let gx=clamp(target.x+Math.cos(a)*slot,r,world.w-r),gy=clamp(target.y+Math.sin(a)*slot,r,world.h-r);
   const state=options?.pursuit===true?pursuit.get(target.id):null,role=m.id%10;
   const tactical=!!state&&state.seconds>=5&&pursuitMob(m)&&role>=7&&range>155&&range<1550&&
    (state.vx!==0||state.vy!==0);
   if(tactical){
    // 70% direct, 20% flank and 10% intercept; deterministic IDs, no random teleports.
    const forward=role===9&&state.seconds>=10?110:35;
    const side=role===9?52:state.seconds>=10?105:78;
    const factor=clamp((range-145)/235,0,1),sign=m.id%2?1:-1;
    gx=clamp(target.x+(state.vx*forward-state.vy*side*sign)*factor,r,world.w-r);
    gy=clamp(target.y+(state.vy*forward+state.vx*side*sign)*factor,r,world.h-r);
   }
   // A mild off-distance catch-up for a single interceptor. Near any player,
   // all actors immediately return to their native speed before attacking.
   m.pursuitBoost=1;
   if(tactical&&role===9&&state.seconds>=10&&range>950){
    let nearestPlayer=range;
    for(const other of players.values())if(pursuitPlayer(other))
     nearestPlayer=Math.min(nearestPlayer,Math.hypot(other.x-m.x,other.y-m.y));
    m.pursuitBoost=1+.20*clamp((nearestPlayer-950)/350,0,1);
   }
   let [dx,dy,route]=pathDirection(m,target,gx,gy,r),mag=Math.hypot(dx,dy);
   if(m.kind==='troll'&&range<=66&&clearPath(m.x,m.y,target.x,target.y,3)){m.vx=m.vy=0;continue}
   if(mag<.5){m.vx=m.vy=0;continue}dx/=mag;dy/=mag;
   let sx=0,sy=0,scanned=0;const bx=Math.floor(m.x/48),by=Math.floor(m.y/48);
   outer:for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++){
    const list=buckets.get((bx+xx)+','+(by+yy));if(!list)continue;
    for(const other of list){if(other===m)continue;if(++scanned>24)break outer;const ox=m.x-other.x,oy=m.y-other.y,d2=ox*ox+oy*oy;if(d2>=46*46)continue;if(d2<.01){sx+=m.id>other.id?.5:-.5;continue}const d=Math.sqrt(d2),w=(46-d)/46;sx+=ox/d*w;sy+=oy/d*w}
   }
   const sep=Math.max(1,Math.hypot(sx,sy)),baseX=dx,baseY=dy,weight=route?.18:.55,strafe=route?0:Math.sin(tick*.041+m.id*2.73)*.10;
   dx=baseX+sx/sep*weight-baseY*strafe;dy=baseY+sy/sep*weight+baseX*strafe;mag=Math.hypot(dx,dy)||1;dx/=mag;dy/=mag;
   if(!clearPath(m.x,m.y,m.x+dx*10,m.y+dy*10,r)){dx=baseX;dy=baseY}
   const vx=(m.vx||0)*.42+dx*.58,vy=(m.vy||0)*.42+dy*.58,vm=Math.hypot(vx,vy)||1;
   if(clearPath(m.x,m.y,m.x+vx/vm*10,m.y+vy/vm*10,r)){m.vx=vx;m.vy=vy}else{m.vx=dx;m.vy=dy}
  }
 }
 function advance(mobs,players){
  for(const m of mobs){
   if(m.hp<=0||m.labFrozen||!m.targetId||m.wormHold)continue;
   const p=players.get(m.targetId);if(!p?.online||p.knocked||p.hp<=0)continue;
   const d=Math.hypot(m.vx||0,m.vy||0);if(d<.001)continue;
   const stride=(m.moveSpeed||(m.kind==='troll'?98:49+(m.id%5)*3.25))*(m.pursuitBoost||1)*arenaFinalHuntSpeed(m,players)/world.speed;
   const x=m.x,y=m.y;move(m,m.vx/d*stride,m.vy/d*stride,1/30);
   if(Math.hypot(m.x-x,m.y-y)<.15){m.vx=m.vy=0}
  }
 }
 return {step,advance,field,nearestOpen,walkable,clearPath,refreshObstacles(){indexObstacles()},get cachedFields(){return flows.size},get fieldBuilds(){return builds},get lastFieldWork(){return lastWork},get pendingFields(){return pending.size},get pursuitDebug(){return [...pursuit].map(([id,s])=>({id,seconds:s.seconds}))},clear(){pursuit.clear();indexObstacles()}};
}

const N={phase:'idle',ws:null,match:'',id:'',world:{w:4200,h:4200,r:14,speed:156,obstacles:[]},
 players:new Map(),looks:new Map(),lastLookSignature:'',lastLookCheck:0,lookSyncEnabled:false,me:null,seq:0,ack:0,pending:[],delta:{x:0,y:0},tick:-1,
 lastInput:0,lastState:0,lastFrame:0,lastPing:0,ping:0,fps:0,fpsAt:0,frames:0,
 correction:0,serverMs:0,keys:new Set(),stick:{x:0,y:0,ptr:null,startX:0,startY:0,radius:47,deadZone:7},timeout:null,ticket:'',retry:0,
 wave:1,waveState:'play',waveAt:0,chests:[],choice:null,serverNow:0,lastMyHp:null,hurtUntil:0,hitMarkers:new Map(),lastStepSound:0,hordeStepAt:0,uiAt:0,choiceUiId:'',paused:false,pausedAt:0,
 soloWave:1,soloState:'play',soloChoice:null,soloBetweenUntil:0,soloChests:[],soloChestSeq:0,
 soloDrops:[],drops:[],dropSeq:0,soloUpgradeSeq:0,
 solo:false,soloCrowd:null,soloMobs:[],presence:new Map(),presenceAt:0,mpMobs:[],mobHistory:[],mobRenderTick:null,visibleMobs:0,hordeTotal:100,soloSpawnCache:null,statsAt:0,soloTick:0,soloAcc:0,soloKills:0,soloSwing:-100,soloInvul:0,errorCode:'',retryTimer:null,lostSince:0};
// V160 sandbox state lives only in this isolated runtime, never in saved progression.
let LAB={enabled:false,freezeAI:false,godMode:false,customCount:null,allies:[],props:[],rev:0};
let LAB_REMOTE=null,LAB_PAUSE={paused:false,votes:[],needed:1,expires:0},LAB_AUTO_PAUSE=false,LAB_WEAPON=null,arenaRevivePointer=null;
let FORGE_SHOP_OPEN=false,FORGE_SOLO_HOLD=false,FORGE_STATE={phase:'idle',owner:'',votes:[],needed:0,until:0},FORGE_SERVER_READY=false,FORGE_REJECT_UNTIL=0;
let LAB_SUPPORTED=false,LAB_LOOK=null,LAB_UNDO=null,LAB_SERVER_BUILD=0;
const LAB_WEAPONS=new Set(['sword','longsword','axe','spear','halberd','warhammer','mace','dagger','falchion','flail','rapier','glaive','greataxe','scimitar','morningstar','trollclub','trollmaul']);
// BEGIN V190 ACID WORM — same deterministic rules in solo and authoritative relay.
function arenaWormVariant(m,wave,batch){
 if(m.kind==='troll'||(m.id+batch*3)%10!==3)return m;
 m.kind='worm';m.hp=m.maxHp=Math.min(480,81+Math.max(0,wave-1)*9);
 m.moveSpeed=Math.min(100,72+Math.max(0,wave-1)*2);return m;
}
function arenaAcidClear(world,x,y,tx,ty,r){
 if(tx<r||ty<r||tx>world.w-r||ty>world.h-r)return false;
 const dx=tx-x,dy=ty-y;
 const minX=Math.min(x,tx),maxX=Math.max(x,tx),minY=Math.min(y,ty),maxY=Math.max(y,ty);
 for(const o of world.obstacles||[]){
  if(o.x-r>maxX||o.x+o.w+r<minX||o.y-r>maxY||o.y+o.h+r<minY)continue;
  let a=0,b=1;const bounds=[[x,dx,o.x-r,o.x+o.w+r],[y,dy,o.y-r,o.y+o.h+r]];
  for(const [s,d,lo,hi] of bounds){if(Math.abs(d)<1e-8){if(s<lo||s>hi){a=2;break}}else{const u=(lo-s)/d,v=(hi-s)/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));if(a>b)break}}
  if(a<=b)return false;
 }return true;
}
function stepArenaWorms(mobs,players,world,tick,wave,shots,seq,damage){
 const alive=[...players.values()].filter(p=>p.online&&p.hp>0&&!p.knocked&&!p.finalDead);
 for(const m of mobs){
  if(m.kind!=='worm'||m.hp<=0||m.labFrozen)continue;
  let target=alive.find(p=>p.id===m.targetId);
  if(!target){let best=Infinity;for(const p of alive){const d=(p.x-m.x)**2+(p.y-m.y)**2;if(d<best){target=p;best=d}}}
  m.wormHold=false;m.wormFaceTarget=target?.id||'';if(!target){m.wormWindup=0;continue}
  const dx=target.x-m.x,dy=target.y-m.y,dist=dx*dx+dy*dy;
  const inRange=dist<=190**2&&arenaAcidClear(world,m.x,m.y,target.x,target.y,8);
  // V218: face the authoritative target in every phase; movement and shot rules stay unchanged.
  m.wormAngle=Math.atan2(dy,dx);if(inRange||m.wormWindup>tick)m.wormHold=true;
  if(m.wormWindup&&tick>=m.wormWindup){
   m.wormWindup=0;
   if(inRange&&shots.length<60){const a=m.wormAngle;shots.push({id:++seq,x:m.x+Math.cos(a)*18,y:m.y+Math.sin(a)*18,vx:Math.cos(a)*200,vy:Math.sin(a)*200,expires:tick+75,damage:Math.min(40,Math.round(10*(1+.06*(wave-1))))});m.attackTick=tick}
   continue;
  }
  if(inRange&&!m.wormWindup&&(m.wormReady??(tick+96+(m.id%13)*5))<=tick){m.wormWindup=tick+15;m.wormReady=tick+138+(m.id%26)*3}
  if(m.wormReady===undefined)m.wormReady=tick+96+(m.id%13)*5;
 }
 const next=[];
 for(const shot of shots){
  if(tick>=shot.expires)continue;const x=shot.x+shot.vx/30,y=shot.y+shot.vy/30;
  if(!arenaAcidClear(world,shot.x,shot.y,x,y,9))continue;
  const p=alive.find(p=>p.hp>0&&!p.knocked&&(p.x-x)**2+(p.y-y)**2<23**2);
  if(p){damage(p,shot.damage);continue}
  shot.x=x;shot.y=y;next.push(shot);
 }
 return {shots:next,seq};
}
// END V190 ACID WORM

// V192 Classic loadout, weapon attributes and inventory rewards.
const ARENA_CLASSIC_WEAPONS={sword:{range:0,damage:1,arc:1.25},longsword:{range:18,damage:1.13,arc:1.03},axe:{range:8,damage:1.35,arc:1.20},spear:{range:27,damage:.9,arc:.72},halberd:{range:28,damage:1.21,arc:.92},warhammer:{range:4,damage:1.32,arc:.87},mace:{range:1,damage:1.14,arc:1.11},dagger:{range:-24,damage:.91,arc:1.20},falchion:{range:10,damage:1.20,arc:1.31},flail:{range:8,damage:1.16,arc:1.31},rapier:{range:12,damage:1.02,arc:.82},glaive:{range:34,damage:1.18,arc:.84},greataxe:{range:12,damage:1.46,arc:1.08},scimitar:{range:8,damage:1.11,arc:1.38},morningstar:{range:6,damage:1.22,arc:1.18},trollclub:{range:4,damage:1.16,arc:1.06,speed:1.23},trollmaul:{range:0,damage:1.29,arc:.90,speed:1.40}};
const ARENA_CORE_REWARDS=['edge','heart','boots'];
const ARENA_EXTRA_REWARDS=['axe','spear','dagger','rapier','glaive','greataxe','scimitar','morningstar','longsword','halberd','warhammer','mace','falchion','flail','trollclub','trollmaul','regen','leech','crit','armor','swift','haste','aegis','aura','shock','bombs','shuriken','frost','magnet','thorns'];
const arenaWeapon=p=>ARENA_CLASSIC_WEAPONS[p.activeWeapon]||ARENA_CLASSIC_WEAPONS.sword;
// V203: run-bound forge upgrades keyed by weapon type. No permanent account currency.
const ARENA_FORGE_COST=[[8,0],[16,1],[24,2]];
const ARENA_FORGE_WEAPONS=Object.keys(ARENA_CLASSIC_WEAPONS);
const arenaForgeCount=(v,max)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
function arenaForgeTier(p,weapon=p?.activeWeapon||'sword'){return ARENA_FORGE_WEAPONS.includes(weapon)&&Object.hasOwn(p?.forgeTiers||{},weapon)?arenaForgeCount(p.forgeTiers[weapon],3):0}
function arenaForgeLoot(p,m){
 if(!p||!m)return;
 const heavy=['troll','rotfiend','boss','werewolfAlpha','dragon'].includes(m.kind);
 p.forgeKills=arenaForgeCount(p.forgeKills,1000000)+1;
 if(heavy||p.forgeKills%4===0)p.forgeScrap=Math.min(99,arenaForgeCount(p.forgeScrap,99)+(heavy?4:1));
 if(heavy)p.forgeEssence=Math.min(30,arenaForgeCount(p.forgeEssence,30)+(m.kind==='dragon'?3:1));
}
function arenaForgeInfo(e,p,weapon,expected){
 if(!p||!p.online||!ARENA_FORGE_WEAPONS.includes(weapon)||weapon!==(p.activeWeapon||'sword')||!Number.isSafeInteger(expected)||expected<0||expected>=3||arenaForgeTier(p,weapon)!==expected||!arenaTradeNear(e,p,'guild')||(!p.guildUnlocked&&!(p.arenaKeys>0)))return null;
 const cost=ARENA_FORGE_COST[expected];
 return {weapon,tier:expected,cost,affordable:arenaForgeCount(p.forgeScrap,99)>=cost[0]&&arenaForgeCount(p.forgeEssence,30)>=cost[1]};
}
function arenaForgeUpgrade(e,p,weapon,expected){
 const info=arenaForgeInfo(e,p,weapon,expected);if(!info?.affordable)return false;
 if(!p.guildUnlocked){p.arenaKeys--;p.guildUnlocked=true}
 p.forgeScrap-=info.cost[0];p.forgeEssence=arenaForgeCount(p.forgeEssence,30)-info.cost[1];
 p.forgeTiers={...(p.forgeTiers||{}),[weapon]:expected+1};return true;
}
function arenaForgePacket(p){return [arenaForgeCount(p?.forgeScrap,99),arenaForgeCount(p?.forgeEssence,30),ARENA_FORGE_WEAPONS.flatMap((w,i)=>{const t=arenaForgeTier(p,w);return t?[i,t]:[]})]}
// V205: legendary forms of existing weapons, unlocked once per run.
const ARENA_LEGENDS=[{weapon:'longsword',name:'Zorina oštrica',desc:'Leči 5 HP pri udarcu · 5 s',cd:150,fx:6},{weapon:'warhammer',name:'Gromovnik',desc:'Udar talasa · najviše 5 meta · 6 s',cd:180,fx:1},{weapon:'glaive',name:'Zmajev očnjak',desc:'Vatrena linija · najviše 4 mete · 6 s',cd:180,fx:2}];
const arenaLegendMask=p=>Number.isSafeInteger(p?.legendMask)?p.legendMask&7:0;
function arenaLegend(p,weapon=p?.activeWeapon){const i=ARENA_LEGENDS.findIndex(x=>x.weapon===weapon);return i>=0&&(arenaLegendMask(p)&(1<<i))?ARENA_LEGENDS[i]:null}
function arenaLegendInfo(e,p,weapon){const i=ARENA_LEGENDS.findIndex(x=>x.weapon===weapon);if(i<0||!p||!p.online||p.hp<=0||p.knocked||p.finalDead||p.background||p.paused||e?.invalid||weapon!==p.activeWeapon||arenaForgeTier(p,weapon)!==3||!p.guildUnlocked||!arenaTradeNear(e,p,'guild')||(arenaLegendMask(p)&(1<<i)))return null;
 return {i,affordable:arenaForgeCount(p.forgeScrap,99)>=30&&arenaForgeCount(p.forgeEssence,30)>=4};
}
function arenaLegendCraft(e,p,weapon){const info=arenaLegendInfo(e,p,weapon);if(!info?.affordable)return false;p.forgeScrap-=30;p.forgeEssence-=4;p.legendMask=arenaLegendMask(p)|(1<<info.i);return true}
function arenaAttackPeriod(p){return Math.max(9,Math.round(19*(arenaWeapon(p).speed||1)*(p.perks?.haste?.93:1)))}
function arenaAttackReach(p,m){return Math.max(30,({dragon:135,werewolfAlpha:125,boss:125,rotfiend:125,elephant:100,troll:95}[m.kind]||83)+arenaWeapon(p).range)}
function arenaAttackDamage(p,tick){const crit=p.perks?.crit&&((tick*37+(Number(p.id?.slice(1))||1)*13)%100<10);return Math.max(1,Math.round((p.damage||22)*arenaWeapon(p).damage*(1+arenaForgeTier(p)*.08)*(crit?1.6:1)))}
function arenaRewardOptions(p,seq){
 const pool=ARENA_EXTRA_REWARDS.filter(k=>ARENA_CLASSIC_WEAPONS[k]?k!==p.activeWeapon&&k!==p.secondaryWeapon:!p.perks?.[k]);
 // Always preserve one safe default and one normal upgrade. Third slot is original treasure.
 return ['edge','heart',pool.length?pool[(Math.max(1,seq)-1)%pool.length]:'boots'];
}
function arenaGrantReward(p,pick,tick){
 if(!p)return false;
 if(pick==='edge')p.damage=Math.min(65,Math.round((p.damage||22)*1.2));
 else if(pick==='heart'){p.maxHp=Math.min(240,(p.maxHp||100)+25);p.hp=Math.min(p.maxHp,p.hp+35)}
 else if(pick==='boots')p.speedMult=Math.min(1.5,(p.speedMult||1)*1.1);
 else if(ARENA_CLASSIC_WEAPONS[pick]){if(pick===p.activeWeapon||pick===p.secondaryWeapon)return false;p.secondaryWeapon=pick}
 else if(ARENA_EXTRA_REWARDS.includes(pick)){p.perks??={};if(p.perks[pick])return false;p.perks[pick]=1;
  if(pick==='swift')p.speedMult=Math.min(1.5,(p.speedMult||1)*1.05);
  if(pick==='regen')p.regenAt=tick+360;if(pick==='aegis')p.aegisAt=tick+210;
  if(pick==='leech')p.leechKills=p.kills||0;
  if(ARENA_EXTRA_TIMERS[pick]){p.arenaExtraAt??={};p.arenaExtraAt[pick]=tick+ARENA_EXTRA_TIMERS[pick]}
 }else return false;return true;
}
function arenaSwapWeapon(p,tick){
 if(!p||p.hp<=0||p.knocked||p.finalDead||!ARENA_CLASSIC_WEAPONS[p.secondaryWeapon]||tick<(p.swapReady||0))return false;
 const old=ARENA_CLASSIC_WEAPONS[p.activeWeapon]?p.activeWeapon:'sword';p.activeWeapon=p.secondaryWeapon;p.secondaryWeapon=old;p.swapReady=tick+12;return true;
}
function arenaPerkTick(p,tick){
 if(!p.perks||p.hp<=0||p.knocked)return;
 if(p.perks.regen&&tick>=(p.regenAt||0)){p.hp=Math.min(p.maxHp||100,p.hp+5);p.regenAt=tick+360}
 if(p.perks.aegis&&tick>=(p.aegisAt||0)){p.shield=Math.max(p.shield||0,tick+26);p.aegisAt=tick+210}
 if(p.perks.leech){const n=Math.floor(((p.kills||0)-(p.leechKills||0))/7);if(n>0){p.hp=Math.min(p.maxHp||100,p.hp+n*3);p.leechKills=(p.leechKills||0)+n*7}}
}
function arenaIncoming(p,damage){return Math.max(1,damage-(p.perks?.armor?2:0))}
 // BEGIN V193 PASSIVES AND EVOLUTIONS
// Same deterministic 30Hz mechanics in Solo and the authoritative room.
const ARENA_EXTRA_TIMERS={aura:48,shock:270,bombs:150,shuriken:90,frost:360};
const ARENA_EVOLUTIONS={sword:{id:'moon',perk:'aura',cd:120,cap:8,ratio:.56,fx:7},spear:{id:'storm',perk:'shock',cd:120,cap:4,ratio:.78,fx:1},axe:{id:'ember',perk:'bombs',cd:150,cap:6,ratio:.67,fx:2},dagger:{id:'phantom',perk:'shuriken',cd:114,cap:5,ratio:.53,fx:4}};
function arenaExtraEvent(p,tick,slot,x,y,emit){
 if(p.extraFxTick!==tick){p.extraFxTick=tick;p.extraFxN=0}
 const seat=Number(p.id?.slice(1))||1,n=p.extraFxN||0;if(n>=10)return;
 p.extraFxN=n+1;emit([1000000000+tick*64+(seat-1)*10+n,slot,Math.round(x),Math.round(y),tick]);
}
function arenaExtraDamage(m,p,tick,d,kill,damageRule){
 if(!m||m.hp<=0)return false;const damage=damageRule?damageRule(p,m,d):d;if(!(damage>0))return false;m.hp=Math.max(0,m.hp-Math.max(1,Math.round(damage)));m.hitTick=tick;
 if(m.hp===0)kill(m,p);return true;
}
function arenaExtraNearest(p,mobs,r){
 let best=null,ds=r*r;for(const m of mobs){if(m.hp<=0)continue;const d=(m.x-p.x)**2+(m.y-p.y)**2;if(d<ds){best=m;ds=d}}return best;
}
function arenaEvolutionUnlock(p,tick,emit){
 const e=ARENA_EVOLUTIONS[p.activeWeapon];if(!e||p.hp<=0||p.knocked||(p.level||1)<5||!p.perks?.[e.perk])return null;
 p.arenaEvolved??={};p.arenaEvoReady??={};
 if(!p.arenaEvolved[e.id]){p.arenaEvolved[e.id]=1;p.arenaEvoReady[e.id]=tick+12;arenaExtraEvent(p,tick,e.fx,p.x,p.y,emit)}
 return e;
}
function arenaEvolutionStrike(p,target,mobs,tick,kill,emit,damageRule){
 const e=arenaEvolutionUnlock(p,tick,emit);if(!e||tick<(p.arenaEvoReady[e.id]||0))return false;
 p.arenaEvoReady[e.id]=tick+e.cd;
 const a=Math.atan2(target.y-p.y,target.x-p.x),ux=Math.cos(a),uy=Math.sin(a);
 const x=e.id==='ember'?(target.hp>0?target.x:p.x+ux*85):p.x,y=e.id==='ember'?(target.hp>0?target.y:p.y+uy*85):p.y;
 let hits=0;arenaExtraEvent(p,tick,e.fx,x,y,emit);
 for(const m of mobs){if(m.hp<=0)continue;const dx=m.x-x,dy=m.y-y,r=m.bodyRadius||14,dist=dx*dx+dy*dy;
  let match=false;
  if(e.id==='moon')match=dist<=(132+r*.25)**2;
  else if(e.id==='storm'){const front=dx*ux+dy*uy;match=front>=6&&front<=226&&Math.abs(dx*uy-dy*ux)<=30+r*.35}
  else if(e.id==='ember')match=dist<=(94+r*.2)**2;
  else {const diff=Math.atan2(Math.sin(Math.atan2(dy,dx)-a),Math.cos(Math.atan2(dy,dx)-a));match=dist<=185**2&&Math.abs(diff)<=.76}
  if(match&&arenaExtraDamage(m,p,tick,(p.damage||22)*e.ratio,kill,damageRule)&&++hits>=e.cap)break;
 }
 return true;
}
// Same strike logic on server and offline client; existing effect IDs and kill path.
function arenaLegendStrike(p,target,mobs,world,tick,kill,emit,damageRule){
 const l=arenaLegend(p);if(!l||!target||!p.online||p.hp<=0||p.knocked||p.finalDead||p.paused||p.background||tick<(p.legendReady||0))return false;
 if(!arenaAcidClear(world,p.x,p.y,target.x,target.y,3))return false;
 if(l.weapon==='longsword'){if(p.hp>=(p.maxHp||100))return false;p.legendReady=tick+l.cd;p.hp=Math.min(p.maxHp||100,p.hp+5);arenaExtraEvent(p,tick,l.fx,p.x,p.y,emit);return true}
 const dx=target.x-p.x,dy=target.y-p.y,mag=Math.hypot(dx,dy)||1,ux=dx/mag,uy=dy/mag,cap=l.weapon==='warhammer'?5:4;
 p.legendReady=tick+l.cd;arenaExtraEvent(p,tick,l.fx,l.weapon==='warhammer'?p.x:target.x,l.weapon==='warhammer'?p.y:target.y,emit);
 let hits=0;for(const m of mobs){if(m.hp<=0)continue;const x=m.x-p.x,y=m.y-p.y,front=x*ux+y*uy;
  const match=l.weapon==='warhammer'?x*x+y*y<=135**2:front>=0&&front<=225&&Math.abs(-x*uy+y*ux)<=42;
  if(match&&arenaAcidClear(world,p.x,p.y,m.x,m.y,3)&&arenaExtraDamage(m,p,tick,arenaAttackDamage(p,tick)*(l.weapon==='warhammer'?.55:.65),kill,damageRule)&&++hits>=cap)break;
 }
 return true;
}
function arenaCombatExtras(p,mobs,world,tick,kill,emit,damageRule){
 if(!p||p.hp<=0||p.knocked||p.finalDead||p.paused||p.background||!p.perks)return;
 const t=p.arenaExtraAt??={};arenaEvolutionUnlock(p,tick,emit);
 // One scheduled bomb and one shuriken per player; no per-projectile timers.
 const bomb=p.arenaBomb;
 if(bomb&&tick>=bomb.at){p.arenaBomb=null;let hits=0;for(const m of mobs){if(m.hp<=0||(m.x-bomb.x)**2+(m.y-bomb.y)**2>(64+(m.bodyRadius||14)*.35)**2)continue;
  if(arenaExtraDamage(m,p,tick,22,kill,damageRule)&&++hits>=16)break}arenaExtraEvent(p,tick,2,bomb.x,bomb.y,emit)}
 const shot=p.arenaShuriken;
 if(shot){const x=shot.x+shot.vx/30,y=shot.y+shot.vy/30;if(tick>=shot.end||!arenaAcidClear(world,shot.x,shot.y,x,y,8))p.arenaShuriken=null;
  else {shot.x=x;shot.y=y;for(const m of mobs){if(m.hp<=0||(m.x-x)**2+(m.y-y)**2>((m.bodyRadius||14)+8)**2)continue;
   arenaExtraDamage(m,p,tick,12,kill,damageRule);p.arenaShuriken=null;arenaExtraEvent(p,tick,0,x,y,emit);break}}}
 for(const k of Object.keys(ARENA_EXTRA_TIMERS)){
  if(!p.perks[k])continue;if(!Number.isFinite(t[k])){t[k]=tick+ARENA_EXTRA_TIMERS[k];continue}
  if(tick<t[k])continue;t[k]=tick+ARENA_EXTRA_TIMERS[k];
  if(k==='aura'){let hits=0;for(const m of mobs){if((m.x-p.x)**2+(m.y-p.y)**2>97**2)continue;if(arenaExtraDamage(m,p,tick,4,kill,damageRule)&&++hits>=4)break}arenaExtraEvent(p,tick,7,p.x,p.y,emit)}
  else if(k==='shock'){const m=arenaExtraNearest(p,mobs,235);if(m){arenaExtraDamage(m,p,tick,13,kill,damageRule);arenaExtraEvent(p,tick,1,m.x,m.y,emit)}}
  else if(k==='bombs'){const m=arenaExtraNearest(p,mobs,300);if(m){p.arenaBomb={x:m.x,y:m.y,at:tick+24};arenaExtraEvent(p,tick,2,m.x,m.y,emit)}}
  else if(k==='shuriken'){const m=arenaExtraNearest(p,mobs,300);if(m){const a=Math.atan2(m.y-p.y,m.x-p.x),ux=Math.cos(a),uy=Math.sin(a);p.arenaShuriken={x:p.x+ux*20,y:p.y+uy*20,vx:ux*255,vy:uy*255,end:tick+51};arenaExtraEvent(p,tick,0,p.x,p.y,emit)}}
  else if(k==='frost'){for(const m of mobs){if(m.hp<=0||(m.x-p.x)**2+(m.y-p.y)**2>150**2)continue;m.spellSlowUntil=Math.max(m.spellSlowUntil||0,tick+51);m.spellSlowFactor=Math.min(m.spellSlowFactor||1,.69)}arenaExtraEvent(p,tick,3,p.x,p.y,emit)}
 }
}
function arenaThorns(p,m,tick,kill,emit,damageRule){if(p.perks?.thorns&&arenaExtraDamage(m,p,tick,7,kill,damageRule)){arenaExtraEvent(p,tick,0,m.x,m.y,emit);return true}return false}
// END V193 PASSIVES AND EVOLUTIONS
// BEGIN V194 BREAKABLES
// The map's stable prop indices identify objects; no client may claim damage or loot.
function arenaBreakInit(world){
 const baseObs=world.obstacles||[],baseProps=world.classicProps||[],items=[];
 for(let id=0;id<baseProps.length;id++){const p=baseProps[id];if(p.type!=='barrel'&&p.type!=='crate')continue;
  const maxHp=p.caveHits?Math.max(18,p.caveHits*22):p.type==='barrel'?72+((p.seed||id)%5)*7:60+((p.seed||id)%4)*6;
  const collider=baseObs.find(o=>o.kind===p.type&&Math.abs(o.x+o.w/2-p.x)<=2&&Math.abs(o.y+o.h/2-p.y)<=2);
  items.push({id,x:p.x,y:p.y,r:p.r||16,kind:p.type,maxHp,hp:maxHp,collider});
 }
 return {baseObs,baseProps,items,byProp:new Map(items.map(i=>[baseProps[i.id],i])),removed:new Set(),revision:0,kits:[],kitCount:0,kitWave:0,kitWaveCount:0,gateOpen:false,gateCollider:baseObs.find(o=>o.kind==='gate')||null};
}
function arenaBreakRefresh(b,world){
 const broken=new Set(b.items.filter(i=>i.hp<=0).map(i=>i.id));b.removed.clear();
 const secretOpened=expCaveSecretOpen(b);
 for(const o of b.caveRemoved||[])b.removed.add(o);
 for(const i of b.items)if(i.hp<=0&&i.collider)b.removed.add(i.collider);
 if(b.gateOpen&&b.gateCollider)b.removed.add(b.gateCollider);
 world.obstacles=b.baseObs.filter(o=>!b.removed.has(o)&&!(secretOpened&&o.kind==='caveSecret'));
 world.classicProps=b.baseProps.filter((p,i)=>!broken.has(i)&&!b.caveBroken?.has(p.seed)&&!(secretOpened&&p.secretWall)).map(p=>b.gateOpen&&p.type==='gate'?{...p,type:'gateOpen'}:p);
}
function arenaGateMaybeOpen(b,world,mobs,levelBoss){
 if(!b?.gateCollider||b.gateOpen||(!levelBoss&&!mobs.some(m=>m.kind==='rotfiend'&&m.hp>0)))return false;
 b.gateOpen=true;b.revision++;arenaBreakRefresh(b,world);return true;
}
function arenaBreakPacket(b){return b?[b.revision,b.items.filter(i=>i.hp!==i.maxHp).map(i=>[i.id,i.hp]),b.kits.map(k=>[k.id,k.x,k.y]),b.kitCount,b.kitWave,b.kitWaveCount,b.gateOpen?1:0]:null}
function arenaBreakRestore(b,world,packet){
 if(!Array.isArray(packet)||!Number.isSafeInteger(packet[0])||packet[0]<0||!Array.isArray(packet[1])||!Array.isArray(packet[2]))return false;
 const rows=new Map(packet[1].filter(r=>Array.isArray(r)&&Number.isInteger(r[0])&&Number.isFinite(r[1])).slice(0,b.items.length).map(r=>[r[0],r[1]]));
 let refresh=false;
 for(const i of b.items){const hp=Math.max(0,Math.min(i.maxHp,rows.get(i.id)??i.maxHp));if((i.hp===0)!==(hp===0))refresh=true;i.hp=hp}
 const gate=packet[6]===1;if(b.gateOpen!==gate){b.gateOpen=gate;refresh=true}
 b.revision=packet[0];b.kits=packet[2].filter(r=>Array.isArray(r)&&b.items.some(i=>i.id===r[0]&&i.hp===0&&i.x===r[1]&&i.y===r[2])).slice(0,4).map(r=>({id:r[0],x:r[1],y:r[2]}));
 b.kitCount=Math.min(4,Math.max(0,Number(packet[3])||0));b.kitWave=Number(packet[4])||0;b.kitWaveCount=Math.min(2,Math.max(0,Number(packet[5])||0));if(refresh)arenaBreakRefresh(b,world);return true;
}
function arenaCrateDrop(hit,id,tick){return hit?.kind==='crate'&&hit.hp===0?{id,x:hit.x,y:hit.y,value:7,expires:tick+1800}:null}
function arenaCrackPhase(i){return !i||i.hp>=i.maxHp?0:i.hp<=i.maxHp/3?3:i.hp<=i.maxHp*2/3?2:1}
function arenaBreakHit(b,world,p,tick,wave,damage,reach){
 if(!b||!p||p.hp<=0||p.knocked||p.finalDead||p.background||p.paused)return null;
 let nearest=null,ds=Infinity;
 for(const i of b.items){if(i.hp<=0)continue;const d=(p.x-i.x)**2+(p.y-i.y)**2;if(d>=ds||d>(reach+i.r+10)**2)continue;nearest=i;ds=d}
 if(!nearest)return null;
 // Check the path to the object, excluding only its own collider.
 if(!arenaAcidClear({w:world.w,h:world.h,obstacles:world.obstacles.filter(o=>o!==nearest.collider)},p.x,p.y,nearest.x,nearest.y,4))return null;
 nearest.hp=Math.max(0,nearest.hp-Math.max(1,Math.round(damage)));b.revision++;
 if(nearest.hp===0){
  if(b.kitWave!==wave){b.kitWave=wave;b.kitWaveCount=0}
  const h=(Math.imul(nearest.id+1,1664525)+Math.imul(tick+wave,1013904223))>>>0;
  if(nearest.kind==='barrel'&&b.kitCount<4&&b.kitWaveCount<2&&h%10000<2400){b.kits.push({id:nearest.id,x:nearest.x,y:nearest.y});b.kitCount++;b.kitWaveCount++}
  arenaBreakRefresh(b,world);
 }
 return nearest;
}
function arenaFieldKits(b,players,tick,emit=()=>{}){
 if(!b||!b.kits.length)return;
 for(let i=b.kits.length-1;i>=0;i--){const k=b.kits[i];let best=null,ds=34**2;
  for(const p of players.values()){if(!p.online||p.background||p.paused||p.hp<=0||p.knocked||p.finalDead)continue;const d=(p.x-k.x)**2+(p.y-k.y)**2;if(d<=ds&&(!best||d<ds||p.id<best.id)){best=p;ds=d}}
  if(!best)continue;const hp=best.hp;best.hp=Math.min(best.maxHp||100,best.hp+Math.min(18,Math.max(10,Math.round((best.maxHp||100)*.12))));best.fieldRushUntil=Math.max(best.fieldRushUntil||0,tick+240);
  b.kits.splice(i,1);b.revision++;emit(best,Math.round(best.hp-hp));
 }
}
// END V194 BREAKABLES
// BEGIN V195 EXPLORATION ECONOMY
// Run-local currency and achievements; never grant permanent account items in this arena.
const ARENA_SHOP_ITEMS=[
 ['burger','🍔 BURGER · +28 HP',55,'market'],
 ['ironHeart','♥ KOVANO SRCE · +35 HP',62,'guild'],
 ['sharpEdge','⚔ MAJSTORSKA OŠTRICA · +18% DMG',78,'guild'],
 ['swiftSoles','➤ PUTNIČKE ČIZME · +12%',68,'guild'],
 ['healing','✚ NAPITAK · +55 HP',45,'guild'],
 ['aegis','◈ AMULET ŠTITA',95,'guild'],
 ['blood','KRVAVI ZAVET · +22% DMG / −18 HP',0,'relic'],
 ['harvest','ŽETVENI ZAVET · ključ + čvorište / horda +8%',0,'relic'],
 ['putnik','PUTNIČKI ZAVET · +14% brzine / XP +15%',0,'relic']
];
const ARENA_RUN_ACHIEVEMENTS=[
 ['Prva stotka','kills',100],['Borac protiv horde','kills',200],['Čelična oluja','kills',350],['Veteran noći','kills',500],['Nezaustavljivi','kills',750],['Legenda horde','kills',1000],['Lovac na trolove','trolls',1],['Lovac na pljuvače','worms',10],['Deseti talas','wave',10],['Duga noć','wave',20],['Tragač za blagom','chests',5],['Nikog ne ostavljamo','revives',1]
];
// V202 one bounded, party-wide rescue objective; phase is the reward receipt.
const GUARD_RESCUE_STATS=Object.freeze({hp:140,speed:145,damage:24,armor:5,interval:27});
function arenaRescueInit(world){
 const cx=world.w/2,cy=world.h/2;let safe=null,camp=null;
 for(let i=0;i<32&&!safe;i++){const a=i*2.39996323,d=i===0?0:60+Math.floor(i/4)*40,x=Math.round(cx+Math.cos(a)*d),y=Math.round(cy+Math.sin(a)*d);if(arenaAcidClear(world,x,y,x,y,30))safe={x,y}}
 if(!safe)return null;
 for(const distance of [1100,900,700,500]){for(let i=0;i<48;i++){const a=i*2.39996323,x=Math.round(safe.x+Math.cos(a)*distance),y=Math.round(safe.y+Math.sin(a)*distance);if(arenaAcidClear(world,x,y,safe.x,safe.y,18)&&arenaAcidClear(world,x,y,x,y,32)){camp={x,y};break}}if(camp)break}
 if(!camp)return null;
 return {phase:0,x:camp.x,y:camp.y,safeX:safe.x,safeY:safe.y,hp:GUARD_RESCUE_STATS.hp,leader:'',hurtAt:0,companion:false,attackAt:0,attackTick:-100,face:1};
}
function arenaRescueRestore(world,v){const initial=arenaRescueInit(world);if(!initial||!v||!Number.isInteger(v.phase)||v.phase<0||v.phase>4||![v.x,v.y,v.safeX,v.safeY,v.hp,v.hurtAt].every(Number.isFinite))return initial;
 if(!arenaAcidClear(world,v.x,v.y,v.x,v.y,12)||v.safeX!==initial.safeX||v.safeY!==initial.safeY)return initial;
 return {...initial,phase:v.phase,x:v.x,y:v.y,hp:Math.max(0,Math.min(GUARD_RESCUE_STATS.hp,v.hp)),leader:/^p[1-6]$/.test(v.leader||'')?v.leader:'',hurtAt:v.hurtAt,companion:v.companion===true&&(v.phase===2||v.phase===3),attackAt:Number.isFinite(v.attackAt)?v.attackAt:0,attackTick:Number.isFinite(v.attackTick)?v.attackTick:-100,face:v.face===-1?-1:1};
}
function arenaRescuePacket(r){return r?[r.phase,Math.round(r.x*10),Math.round(r.y*10),r.safeX,r.safeY,Math.min(100,r.hp),r.leader]:null}
function arenaRescueGuardPacket(r){return r?[r.hp,r.companion?1:0,r.attackTick??-100,r.face===-1?-1:1]:null}
// V238: four deterministic classic-goblin sentries reuse existing mob IDs/snapshots.
// Shared SOLO/MP code: no extra spawn stream, model or multiplayer fields.
const CAGE_GUARD_COUNT=4;
function arenaCageGuardsPlace(mobs,rescue,world,wave){
 if(wave!==5||!rescue||!mobs||mobs.length<CAGE_GUARD_COUNT)return 0;
 const points=[];
 for(let i=0;i<CAGE_GUARD_COUNT;i++){
  let found=null;
  for(let k=0;k<56&&!found;k++){
   const a=i*Math.PI/2+((k%8)-3.5)*.13,r=84+Math.floor(k/8)*13;
   const x=Math.round(rescue.x+Math.cos(a)*r),y=Math.round(rescue.y+Math.sin(a)*r);
   if(!arenaAcidClear(world,x,y,x,y,15)||points.some(p=>(p.x-x)**2+(p.y-y)**2<50**2))continue;
   found={x,y};
  }
  if(!found)return 0;points.push(found);
 }
 for(let i=0;i<CAGE_GUARD_COUNT;i++){
  const m=mobs[i],p=points[i];
  Object.assign(m,{kind:'goblin',bodyRadius:undefined,heavyCast:null,wormHold:false,wormWindup:0,
   hp:71,maxHp:71,moveSpeed:108,cageGuard:true,guardX:p.x,guardY:p.y,guardActive:false,
   x:p.x,y:p.y,sx:p.x,sy:p.y,prevX:p.x,prevY:p.y,animX:p.x,animY:p.y,
   vx:0,vy:0,targetId:'',retargetAt:0,attackAt:30+i*5,attackTick:-100,hitTick:-100});
 }
 return CAGE_GUARD_COUNT;
}
// Guard is idle until approached; after combat it returns to its original post.
// Only four sentries are ever inspected, every third simulation tick (10 Hz).
function arenaCageGuardsStep(mobs,players,world,tick){
 if(tick%3!==0)return;
 const living=[...players.values()].filter(p=>p.online!==false&&p.hp>0&&!p.knocked&&!p.finalDead&&!p.background&&!p.paused);
 for(const m of mobs){
  if(!m.cageGuard||m.hp<=0)continue;
  const nearest=living.filter(p=>(p.x-m.x)**2+(p.y-m.y)**2<=265**2&&(p.x-m.guardX)**2+(p.y-m.guardY)**2<=430**2)
   .sort((a,b)=>((a.x-m.x)**2+(a.y-m.y)**2)-((b.x-m.x)**2+(b.y-m.y)**2)||String(a.id).localeCompare(String(b.id)))[0];
  const tracked=living.find(p=>p.id===m.targetId&&(p.x-m.guardX)**2+(p.y-m.guardY)**2<=400**2);
  const homeDist=(m.x-m.guardX)**2+(m.y-m.guardY)**2;
  m.guardActive=!!(homeDist<=450**2&&(nearest||(m.guardActive&&tracked)));
  if(m.guardActive){
   if(nearest)m.targetId=nearest.id;
   continue;
  }
  m.targetId='';m.vx=m.vy=0;
  if(homeDist<=9**2)continue;
  const d=Math.sqrt(homeDist),step=Math.min(12,d),a=Math.atan2(m.guardY-m.y,m.guardX-m.x);
  for(const shift of [0,.6,-.6,1.2,-1.2]){
   const x=m.x+Math.cos(a+shift)*step,y=m.y+Math.sin(a+shift)*step;
   if(arenaAcidClear(world,m.x,m.y,x,y,13)){m.x=x;m.y=y;break}
  }
 }
}
function arenaRescueStep(r,players,mobs,world,tick,wave,kill){
 if(!r||r.phase===4||(r.phase===3&&!r.companion)||wave<5||tick%3!==0)return false;
 if(r.phase===0){r.phase=1;return true}
 const living=[...players.values()].filter(p=>p.online&&!p.background&&!p.paused&&!p.knocked&&!p.finalDead&&p.hp>0);
 if(!living.length)return false;
 const near=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 if(r.phase===1){const p=living.filter(p=>near(p,r)<=75**2&&arenaAcidClear(world,p.x,p.y,r.x,r.y,3)).sort((a,b)=>near(a,r)-near(b,r)||a.id.localeCompare(b.id))[0];
  if(!p||mobs.some(m=>m.hp>0&&(m.cageGuard||(!m.labFrozen&&near(m,r)<125**2))))return false;
  r.phase=2;r.companion=true;r.leader=p.id;r.hurtAt=tick+30;r.attackAt=tick+12;r.attackTick=-100;return true;
 }
 let p=living.find(p=>p.id===r.leader);
 if(!p||near(p,r)>620**2){p=living.slice().sort((a,b)=>near(a,r)-near(b,r)||a.id.localeCompare(b.id))[0];r.leader=p?.id||''}
 let target=null,best=Infinity;
 // Single bounded scan at 10Hz; prioritize threats near the leader, never other players.
 if(p&&near(p,r)<=165**2)for(const m of mobs){
  if(m.hp<=0||m.labFrozen||m.expSleeping||near(m,p)>132**2)continue;
  const d=near(m,r);if(d>145**2||d>=best)continue;
  if(!arenaAcidClear(world,r.x,r.y,m.x,m.y,3))continue;target=m;best=d;
 }
 const moveTarget=target||p,stop=target?39:65;
 if(moveTarget&&near(moveTarget,r)>stop**2){const angle=Math.atan2(moveTarget.y-r.y,moveTarget.x-r.x),stride=Math.min(!target&&near(p,r)>150**2?19.5:GUARD_RESCUE_STATS.speed/10,Math.sqrt(near(moveTarget,r))-stop);
  for(const shift of [0,.65,-.65,1.3,-1.3,1.9,-1.9]){const a=angle+shift,x=r.x+Math.cos(a)*stride,y=r.y+Math.sin(a)*stride;if(arenaAcidClear(world,r.x,r.y,x,y,12)){r.face=x<r.x?-1:1;r.x=x;r.y=y;break}}
 }
 if(target&&p&&near(target,r)<=50**2&&tick>=(r.attackAt||0)&&arenaAcidClear(world,r.x,r.y,target.x,target.y,3)){
  r.attackAt=tick+GUARD_RESCUE_STATS.interval;r.attackTick=tick;r.face=target.x<r.x?-1:1;
  target.hp=Math.max(0,target.hp-GUARD_RESCUE_STATS.damage);target.hitTick=tick;if(target.hp===0&&typeof kill==='function')kill(target,p);
 }
 if(tick>=r.hurtAt){r.hurtAt=tick+30;let attackers=0;
  for(const m of mobs){if(m.hp<=0||m.labFrozen||m.expSleeping||near(m,r)>48**2||!arenaAcidClear(world,m.x,m.y,r.x,r.y,3))continue;if(++attackers>=2)break}
  r.hp=Math.max(0,r.hp-attackers*Math.round(8*(1-GUARD_RESCUE_STATS.armor/100)));
 }
 if(r.hp<=0){r.phase=4;r.leader='';r.companion=false;return true}
 if(r.phase===2&&(r.x-r.safeX)**2+(r.y-r.safeY)**2<=92**2&&living.some(p=>near(p,r)<=150**2)){r.phase=3;for(const p of living)p.arenaShards=Math.min(999,(p.arenaShards||0)+3);return true}
 return false;
}
// BEGIN V208 OBJECTIVES
const FIELD_OBJECTIVES=[['slay',20,0],['carrot',7,75],['mushroom',5,90],['rune',3,125],['firefly',6,90],['supplies',4,110],['wormhunt',5,135],['collect',10,90],['hold',20,110]];
function fieldObjectiveInit(){return {stage:0,progress:0,baseline:0,hold:0,next:0,objects:[],completed:0}}
function fieldObjectiveSpec(q){return FIELD_OBJECTIVES[q?.stage===0?0:1+((q.stage-1)%(FIELD_OBJECTIVES.length-1))]||FIELD_OBJECTIVES[0]}
function fieldObjectiveLiving(players){return [...players.values()].filter(p=>p.online&&p.hp>0&&!p.knocked&&!p.finalDead&&!p.background&&!p.paused)}
function fieldObjectiveCrystals(players){let n=0;for(const p of players.values())n+=Math.max(0,p.xpCollected||0);return n}
function fieldObjectivePlace(world,leader,count,stage){
 const out=[];for(let i=0;i<count;i++){let found=false;for(let k=0;k<180&&!found;k++){const angle=(i/count)*Math.PI*2+k*2.39996323+stage*.7,d=150+((k*31+i*47+stage*23)%510),x=Math.round(leader.x+Math.cos(angle)*d),y=Math.round(leader.y+Math.sin(angle)*d);
 if(!arenaAcidClear(world,x,y,x,y,25)||out.some(p=>(p.x-x)**2+(p.y-y)**2<58**2))continue;out.push({id:i+1,x,y,taken:false});found=true}if(!found)return []}return out
}
function fieldObjectiveStep(e,players,world,tick,reward){
 if(!e||e.invalid)return false;const q=e.field||(e.field=fieldObjectiveInit()),live=fieldObjectiveLiving(players);if(!live.length)return false;
 if(q.next){if(tick<q.next)return false;const stage=q.stage+1,[type,target]=fieldObjectiveSpec({stage});const objects=type==='hold'?fieldObjectivePlace(world,live[0],1,stage):['carrot','mushroom','rune','firefly','supplies'].includes(type)?fieldObjectivePlace(world,live[0],target,stage):[];
 if((type==='hold'&&!objects.length)||(['carrot','mushroom','rune','firefly','supplies'].includes(type)&&objects.length!==target)){q.next=tick+150;return false}
 Object.assign(q,{stage,progress:0,baseline:type==='wormhunt'?e.worms||0:type==='collect'?fieldObjectiveCrystals(players):0,hold:0,next:0,objects});return false}
 const [type,target,xp]=fieldObjectiveSpec(q);
 if(type==='slay')q.progress=Math.min(target,e.kills||0);
 else if(type==='wormhunt')q.progress=Math.min(target,Math.max(0,(e.worms||0)-q.baseline));
 else if(type==='collect')q.progress=Math.min(target,Math.max(0,fieldObjectiveCrystals(players)-q.baseline));
 else if(type==='hold'){const p=q.objects[0];if(p&&live.some(a=>(a.x-p.x)**2+(a.y-p.y)**2<=135**2))q.hold++;q.progress=Math.min(target,Math.floor(q.hold/30))}
 else {for(const o of q.objects)if(!o.taken&&live.some(p=>(p.x-o.x)**2+(p.y-o.y)**2<=37**2)){o.taken=true;q.progress++}}
 if(q.progress<target)return false;
 q.progress=target;q.completed++;q.next=tick+(q.stage===0?60:135); // latch before reward
 for(const p of live){p.hp=Math.min(p.maxHp||100,p.hp+(q.stage===0?12:8));if(q.stage===0)p.arenaShards=Math.min(999,(p.arenaShards||0)+2);else reward(p,xp+Math.min(70,Math.floor((q.stage-1)/8)*12))}
 return true;
}
function fieldObjectiveRestore(v){
 if(!v||!Number.isInteger(v.stage)||v.stage<0||v.stage>10000)return fieldObjectiveInit();const num=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
 return {stage:v.stage,progress:num(v.progress,100),baseline:num(v.baseline,1000000),hold:num(v.hold,600),next:num(v.next,1000000000),completed:num(v.completed,10001),objects:Array.isArray(v.objects)?v.objects.filter(p=>p&&Number.isInteger(p.id)&&Number.isFinite(p.x)&&Number.isFinite(p.y)).slice(0,7).map(p=>({id:p.id,x:p.x,y:p.y,taken:!!p.taken})):[]}
}
// END V208 OBJECTIVES

function arenaExploreInit(world){
 const landmarks=(world.classicProps||[]).filter(p=>p.type==='market'||p.type==='guild').map(p=>({type:p.type,x:p.x,y:p.y,r:p.r||60}));
 const ax=world.w/2,ay=world.h/2;
 for(let i=0;i<48;i++){const a=i*2.399963229728653,d=320+(i%8)*65,x=Math.round(ax+Math.cos(a)*d),y=Math.round(ay+Math.sin(a)*d);if(!arenaAcidClear(world,x,y,x,y,34))continue;landmarks.push({type:'relic',x,y,r:28});break}
 return {landmarks,drops:[],seq:0,vow:'',kills:0,trolls:0,worms:0,chests:0,revives:0,wave:1,invalid:false,forgeKeyIssued:false,field:fieldObjectiveInit()};
}
function arenaExploreRestore(e,data){
 if(!data||typeof data!=='object')return;
 if(['blood','harvest','putnik'].includes(data.vow))e.vow=data.vow;
 for(const k of ['seq','kills','trolls','worms','chests','revives','wave'])e[k]=Math.max(k==='wave'?1:0,Math.min(1000000,Number(data[k])||0));
 e.field=fieldObjectiveRestore(data.field);e.invalid=!!data.invalid;e.forgeKeyIssued=data.forgeKeyIssued===true||!!data.drops?.some(d=>d?.type==='key');e.drops=Array.isArray(data.drops)?data.drops.filter(d=>d&&['key','shard'].includes(d.type)&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&Number.isSafeInteger(d.id)).slice(0,24):[];
}
function arenaExplorePacket(e){return e?{vow:e.vow,drops:e.drops.map(d=>[d.id,d.type==='key'?0:1,Math.round(d.x*10),Math.round(d.y*10)]),stats:[e.kills,e.trolls,e.worms,e.chests,e.revives,e.wave,e.invalid?1:0],landmarks:e.landmarks,field:e.field,forgeKeyIssued:!!e.forgeKeyIssued}:null}
function arenaExploreKill(e,p,m,tick,lab=false){
 if(!e||!p||!m||m.exploreCounted)return;
 m.exploreCounted=true;if(lab){e.invalid=true;return}if(e.invalid)return;
 arenaForgeLoot(p,m);
 e.kills++;if(m.kind==='caveSpider')p.arenaShards=Math.min(999,(p.arenaShards||0)+2);if(m.kind==='caveThief')p.arenaShards=Math.min(999,(p.arenaShards||0)+2);if(m.kind==='troll')e.trolls++;if(m.kind==='worm')e.worms++;
 const add=type=>{if(e.drops.length<24)e.drops.push({type,id:++e.seq,x:Math.round(m.x),y:Math.round(m.y)})};
 if(!e.forgeKeyIssued&&e.kills>=6){add('key');e.forgeKeyIssued=true}
 else if(e.kills%18===0||m.kind==='boss'||m.kind==='werewolfAlpha')add('shard');
 const h=(Math.imul(e.kills,1103515245)+Math.imul(tick+1,1664525))>>>0;
 if(h%10000<(e.vow==='harvest'?630:230))add('shard');
 if(e.vow==='putnik'&&e.kills%20===0&&p.hp>0)p.hp=Math.min(p.maxHp||100,p.hp+10);
}
function arenaExplorePickup(e,players){
 if(!e||e.invalid||!e.drops.length)return;
 for(let i=e.drops.length-1;i>=0;i--){const d=e.drops[i];let best=null,ds=32**2;
  for(const p of players.values()){if(!p.online||p.background||p.paused||p.knocked||p.hp<=0||p.finalDead)continue;const v=(p.x-d.x)**2+(p.y-d.y)**2;if(v<=ds&&(!best||v<ds||p.id<best.id)){best=p;ds=v}}
  if(best){
    // Authoritative solo simulation mirrors server: a single pickup belongs to the whole party.
    if(d.type==='key'){for(const p of players.values())if(!p.finalDead&&!p.guildUnlocked)p.arenaKeys=Math.max(0,Math.min(1,(p.arenaKeys||0)+1))}
    else best.arenaShards=Math.min(999,(best.arenaShards||0)+1);
    e.drops.splice(i,1)
   }
 }
}
function arenaTradeNear(e,p,type){
 if(!e||e.invalid||!p||p.hp<=0||p.knocked||p.finalDead||p.background||p.paused)return null;
 return e.landmarks.find(o=>(!type||o.type===type)&&(p.x-o.x)**2+(p.y-o.y)**2<=(o.r+42)**2)||null;
}
function arenaTradeInfo(e,p,id,tick){
 const row=ARENA_SHOP_ITEMS.find(x=>x[0]===id);if(!row||!arenaTradeNear(e,p,row[3]))return false;
 if(row[3]==='relic')return !e.vow;
 if((p.xp||0)<row[2])return false;
 if(id==='burger')return p.hp<(p.maxHp||100)&&tick>=(p.burgerUntil||0);
 const bit=1<<ARENA_SHOP_ITEMS.indexOf(row);
 return !!(p.guildUnlocked||p.arenaKeys>0)&&!((p.guildMask||0)&bit)&&(id!=='aegis'||!p.perks?.aegis);
}
function arenaTrade(e,p,id,tick,players){
 if(!arenaTradeInfo(e,p,id,tick))return false;
 const row=ARENA_SHOP_ITEMS.find(x=>x[0]===id);
 if(row[3]==='relic'){
  if(id==='blood'){p.damage=Math.min(100,Math.round((p.damage||22)*1.22));p.maxHp=Math.max(42,(p.maxHp||100)-18);p.hp=Math.min(p.hp,p.maxHp)}
  else if(id==='harvest'){for(const q of players.values())if(!q.finalDead&&!q.guildUnlocked)q.arenaKeys=Math.min(1,(q.arenaKeys||0)+1);p.arenaShards=Math.min(999,(p.arenaShards||0)+1)}
  else {p.speedMult=Math.min(1.5,(p.speedMult||1)*1.14);for(const q of players.values()){if(q.xpTax!==1.15){q.xpTax=1.15;q.xpNeed=Math.ceil((q.xpNeed||160)*1.15)}}}
  e.vow=id;return true;
 }
 p.xp-=row[2];
 if(id==='burger'){p.hp=Math.min(p.maxHp||100,p.hp+28);p.burgerUntil=tick+1800;return true}
 if(!p.guildUnlocked){p.arenaKeys--;p.guildUnlocked=true}
 p.guildMask=(p.guildMask||0)|(1<<ARENA_SHOP_ITEMS.indexOf(row));
 if(id==='ironHeart'){p.maxHp=Math.min(300,(p.maxHp||100)+35);p.hp=Math.min(p.maxHp,p.hp+35)}
 else if(id==='sharpEdge')p.damage=Math.min(100,Math.round((p.damage||22)*1.18));
 else if(id==='swiftSoles')p.speedMult=Math.min(1.5,(p.speedMult||1)*1.12);
 else if(id==='healing')p.hp=Math.min(p.maxHp||100,p.hp+55);
 else if(id==='aegis'){p.perks??={};p.perks.aegis=1;p.aegisAt=tick+210}
 return true;
}
const ARENA_DAILY_QUESTS=[['Dnevno čišćenje','kills',40],['Izdrži napad','wave',6],['Lov na crve','worms',5],['Malo blago','chests',2]];
const ARENA_WEEKLY_QUESTS=[['Nedeljna prethodnica','kills',220],['Noćni maraton','wave',16],['Patrola protiv trolova','trolls',2],['Lovac na riznice','chests',6]];
function arenaQuestPeriod(ms){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Belgrade',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ms));
 const number=k=>Number(parts.find(p=>p.type===k)?.value)||1,y=number('year'),m=number('month'),d=number('day'),ordinal=Math.floor(Date.UTC(y,m-1,d)/86400000);
 const monday=new Date(Date.UTC(y,m-1,d));monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
 const wk=Math.floor(monday.getTime()/604800000);
 return [ARENA_DAILY_QUESTS[((ordinal%4)+4)%4],ARENA_WEEKLY_QUESTS[((wk%4)+4)%4]];
}
function arenaRunMask(e){
 if(!e||e.invalid)return 0;let bits=0;
 for(let i=0;i<ARENA_RUN_ACHIEVEMENTS.length;i++){const a=ARENA_RUN_ACHIEVEMENTS[i];if((e[a[1]]||0)>=a[2])bits|=1<<i}
 return bits;
}
// END V195 EXPLORATION ECONOMY
// BEGIN V196 EXPEDITIONS
const EXP_START={x:235,y:225},EXP_EXIT={x:235,y:330},EXP_CORE={x:1480,y:840};
function expInit(world){
 // Classic landmark coordinates, recovered from the original map generator.
 // Use an identical collision-checked fallback on solo and the authoritative relay.
 const portals=[],classic=world.w===4200&&world.h===4200&&(world.classicProps?.length||0)>400;
 const portalWorld=world.obstacles.some(o=>o.kind==='temple')?{...world,obstacles:world.obstacles.filter(o=>o.kind!=='temple')}:world;
 const near=(x,y)=>!arenaAcidClear(portalWorld,x,y,x,y,48)||portals.some(p=>(p.x-x)**2+(p.y-y)**2<180**2);
 for(const id of (classic?[2,1]:[1,2])){
  if(classic){const candidates=id===2?[[1568,1792]]:[[2375,2200],[2370,1960],[1840,2200],[1890,1900],[2270,2360],[1925,2360]];
   for(const [x,y] of candidates)if(!near(x,y)){portals.push({id,x,y});break}
  }
  if(portals.some(p=>p.id===id))continue;
  for(let j=0;j<96;j++){
   const a=(j+id*19)*2.39996323,d=330+(j%10)*57,x=Math.round(world.w/2+Math.cos(a)*d),y=Math.round(world.h/2+Math.sin(a)*d);
   if(!near(x,y)){portals.push({id,x,y});break}
  }
 }
 portals.sort((a,b)=>a.id-b.id);
 return {id:0,rev:0,done:0,key:false,rope:false,keyDrop:null,portals,saved:null,core:false,layout:0,restUsed:false,secretClaimed:false};
}
// V221: permanent building collision, shared with the server and the navigation grid.
function installTempleCollider(world,exp){
 if(world.obstacles.some(o=>o.kind==='temple'))return;
 const p=exp.portals.find(q=>q.id===1);if(!p)return;
 world.obstacles=[...world.obstacles,{x:p.x-56,y:p.y-108,w:112,h:98,kind:'temple',classic:1}];
}
// V241 exact original Classic cave coordinates reconstructed as deterministic SOLO/MP geometry.
// Same three Classic maze variants, 1280x860 bounds, side gallery, 15 breakables,
// safe alcove, secret wall/relic and original entrance/exit positions. No runtime RNG.
const EXP_CAVE_START=Object.freeze({x:110,y:130}),EXP_CAVE_EXIT=Object.freeze({x:852,y:718});
const EXP_CAVE_REST=Object.freeze({x:128,y:558}),EXP_CAVE_RELIC=Object.freeze({x:1120,y:564});
const EXP_CAVE_LAYOUTS=Object.freeze([
 [[205,210,205,630],[398,135,398,625],[585,210,585,705],[750,155,750,605]],
 [[225,130,225,510],[410,290,410,725],[605,120,605,525],[774,345,774,735]],
 [[275,165,275,705],[477,105,477,570],[675,265,675,720],[813,130,813,505]]
]);
function expClassicCave241(layout=0){
 const classicProps=[],obstacles=[];
 let serial=1;
 const add=(type,x,y,r,extra={},solid=false)=>{
  const p={type,x,y,r,seed:serial*71+241,...extra};serial++;classicProps.push(p);
  if(solid){const rad=r*.83,kind=extra.secretWall?'caveSecret':(type==='rock'||type==='torch')?'caveWall':type;
   obstacles.push({x:Math.round(x-rad),y:Math.round(y-rad),w:Math.round(2*rad),h:Math.round(2*rad),kind});}
  return p;
 };
 const wall=(x,y,size=1,extra={})=>add('rock',x,y,29*size,extra,true);
 for(let x=40;x<=920;x+=70){wall(x,44,1.2);wall(x,806,1.2)}
 for(let y=110;y<=740;y+=70){wall(44,y,1.2);if(y!==530&&y!==600)wall(916,y,1.2)}
 // Original V115 annex, eastern passage and the secret chamber.
 for(let x=948;x<=1250;x+=52){wall(x,440,1.25);wall(x,692,1.25)}
 for(let y=458;y<=686;y+=52)wall(1250,y,1.23);
 wall(916,489,39/29,{ns115Seam:true});
 wall(916,641,39/29,{ns115Seam:true});
 wall(1144,509,15/29);
 for(const [x,y] of [[1076,480],[1192,632]])add('torch',x,y,13,{},true);
 const pattern=EXP_CAVE_LAYOUTS[Math.abs(Math.trunc(layout||0))%3];
 for(const [x1,y1,x2,y2] of pattern)for(let t=0;t<8;t++){
  if(t===2||t===5)continue;
  const x=Math.round(x1+(x2-x1)*t/7),y=Math.round(y1+(y2-y1)*t/7);
  if(Math.hypot(x-110,y-130)<115||Math.hypot(x-852,y-718)<115)continue;
  wall(x,y,.85);
 }
 for(const [x,y,type] of [[180,175,'torch'],[700,170,'torch'],[844,690,'torch'],[498,694,'torch'],[330,535,'obelisk']])
  add(type,x,y,type==='torch'?13:34,{},type==='obelisk'||type==='torch');
 const destructs=[[300,165,'crate',1],[342,165,'barrel',2],[384,165,'crate',3],[490,315,'crate',2],[535,315,'barrel',1],[580,315,'crate',2],[706,508,'crate',3],[754,508,'barrel',2],[805,508,'crate',1],[813,634,'crate',3,true],[770,634,'barrel',2],[728,634,'crate',1],[540,554,'crate',3,false,'secret'],[560,598,'barrel',2],[607,593,'crate',1]];
 for(const [x,y,type,hits,stash,secret] of destructs)
  add(type,x,y,type==='crate'?17:16,{caveHits:hits,stash:!!stash,secret:secret||null},true);
 wall(916,565,82/29,{secretWall:true,ns115SealedPassage:true});
 add('caveRest',EXP_CAVE_REST.x,EXP_CAVE_REST.y,33);
 add('caveRelic',EXP_CAVE_RELIC.x,EXP_CAVE_RELIC.y,33);
 return {w:1280,h:860,layout:Math.abs(Math.trunc(layout||0))%3,classicProps,obstacles};
}
function expCaveSecretOpen(b){
 return !!b?.items.some(i=>b.baseProps[i.id]?.secret==='secret'&&i.hp<=0);
}
function expCaveStep(z,players,breakables){
 if(z?.id!==2)return false;
 const living=[...players.values()].filter(p=>p.online&&!p.background&&!p.knocked&&!p.finalDead&&p.hp>0);
 let changed=false;
 if(!z.restUsed&&living.some(p=>expNear(p,EXP_CAVE_REST,76))){
  z.restUsed=true;changed=true;
  for(const p of living)p.hp=Math.min(p.maxHp||100,p.hp+Math.round((p.maxHp||100)*.18));
 }
 if(!z.secretClaimed&&expCaveSecretOpen(breakables)&&living.some(p=>expNear(p,EXP_CAVE_RELIC,46))){
  z.secretClaimed=true;changed=true;
  // One server-authoritative, run-local shard reward. Never mint account gear.
  for(const p of living)p.arenaShards=Math.min(999,(p.arenaShards||0)+2);
 }
 return changed;
}
function expWorld(base,id,layout=0){
 if(!id)return {...base};
 if(id===2){const cave=expClassicCave241(layout);return {...base,w:cave.w,h:cave.h,decorSeed:241,classicProps:cave.classicProps,obstacles:cave.obstacles}}
 if(id===1){
  // V266: newly drawn maze based on the original V105 12x8 crypt layout.
  // The same seeded depth-first spanning tree is generated by SOLO and relay.
  const cols=12,rows=8,step=108,ox=245,oy=300;
  let seed=0x105AABB;
  const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
  const seen=new Uint8Array(cols*rows),stack=[0],open=new Set(),link=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
  seen[0]=1;
  while(stack.length){
   const cell=stack[stack.length-1],x=cell%cols,y=Math.floor(cell/cols),next=[];
   if(x+1<cols&&!seen[cell+1])next.push(cell+1);
   if(x>0&&!seen[cell-1])next.push(cell-1);
   if(y+1<rows&&!seen[cell+cols])next.push(cell+cols);
   if(y>0&&!seen[cell-cols])next.push(cell-cols);
   if(!next.length){stack.pop();continue}
   const to=next[Math.floor(random()*next.length)];
   open.add(link(cell,to));seen[to]=1;stack.push(to);
  }
  // The return gateway sits between the first two rooms: leave it open.
  open.add(link(0,cols));
  // One physical collider per complete wall, three visible carved blocks.
  // Far fewer collision checks than the old 200+ individual rock colliders.
  const obs=[],wall=(x,y,w,h)=>obs.push({x,y,w,h,kind:'templeWall'});
  const border=(x,y,w,h)=>obs.push({x,y,w,h,kind:'expWall'});
  border(150,150,1500,24);border(150,1276,1500,24);
  border(150,150,24,1150);border(1626,150,24,1150);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const id=y*cols+x,cx=ox+x*step,cy=oy+y*step;
   if(x+1<cols&&!open.has(link(id,id+1)))wall(cx+step/2-11,cy-step/2,22,step);
   if(y+1<rows&&!open.has(link(id,id+cols)))wall(cx-step/2,cy+step/2-11,step,22);
  }
  const types=['obelisk','coffin','brokenKnight','runePillar','chains','altar','torch','shards','arch','crown','bones','braziers','glyph','watcher'];
  const templeDecor=[],templeSleepers=[];
  for(let id=0;id<cols*rows;id++){
   const x=id%cols,y=Math.floor(id/cols),cx=ox+x*step,cy=oy+y*step;
   if(id>1&&id!==cols*5+11){
    templeDecor.push({id,x:cx+(random()-.5)*28,y:cy+(random()-.5)*25,kind:types[id%types.length],seed:id});
    if(id>5&&templeSleepers.length<21&&random()<.38){
     templeSleepers.push({id:300+templeSleepers.length,x:cx+(random()-.5)*15,y:cy+(random()-.5)*15,variant:id%4});
    }
   }
  }
  // Fill up to twenty guardians deterministically even if the RNG is sparse.
  for(let id=11;templeSleepers.length<20&&id<cols*rows-1;id+=3){
   if(templeSleepers.some(p=>Math.hypot(p.x-(ox+(id%cols)*step),p.y-(oy+Math.floor(id/cols)*step))<50))continue;
   templeSleepers.push({id:300+templeSleepers.length,x:ox+(id%cols)*step,y:oy+Math.floor(id/cols)*step,variant:id%4});
  }
  return {...base,w:1800,h:1450,decorSeed:266,classicProps:[],obstacles:obs,templeDecor,templeSleepers};
 }
 const obs=[],add=(x,y,w,h)=>obs.push({x,y,w,h,kind:'expWall'}),w=id===1?1500:1320,h=id===1?1150:920;
 add(150,150,w,24);add(150,150+h-24,w,24);add(150,150,24,h);add(150+w-24,150,24,h);
 for(const [x,y,len] of (id===1?[[475,174,470],[805,690,586],[1135,174,510]]:[[440,174,420],[740,610,436],[1030,174,385]]))add(x,y,30,len);
 return {...base,w:150+w,h:150+h,decorSeed:196+id,classicProps:[],obstacles:obs};
}
function expMobs(id,wave,tick,world=null,diamondTaken=false){
 // Before the diamond there are NO living Temple enemies to damage or farm.
 // The sleeping figures in the room are cosmetic statues, just like V105.
 if(id===1&&!diamondTaken)return [];
 const points=id===1?(world?.templeSleepers||[]):[[365,222],[615,410],[735,576],[520,620],[680,370],[360,505]];
 const mobs=points.map((q,i)=>{const x=Array.isArray(q)?q[0]:q.x,y=Array.isArray(q)?q[1]:q.y;
  const kind=id===1?(i%7===6?'brute':'skeleton'):['skeleton','goblin','skeleton','worm','caveSpider','caveThief'][i];
  return {...(arenaHeavyStats(kind,wave)||{kind,hp:55+wave*4,maxHp:55+wave*4,bodyRadius:14,moveSpeed:88}),id:300+i,x,y,sx:x,sy:y,prevX:x,prevY:y,vx:0,vy:0,targetId:'',attackAt:tick+45,attackTick:-100,hitTick:-100,retargetAt:0,heavyNext:tick+100,
   ...(id===1?{moveSpeed:34+i%4*3}:{}),expSleeping:id===1,labFrozen:id===1,expWakeAt:id===1?tick+24+i*10:0};
 });
 if(id===2&&world){
  // One-off, deterministic 3/4-view cave spawn clearance. Never adjust actors per frame.
  for(let i=0;i<mobs.length;i++){
   const m=mobs[i],r=Math.max(14,Math.min(35,m.bodyRadius||14)),x=m.x,y=m.y;
   const open=(xx,yy)=>arenaAcidClear(world,xx,yy,xx,yy,r)&&mobs.slice(0,i).every(q=>
    (q.x-xx)**2+(q.y-yy)**2>(r+Math.max(14,q.bodyRadius||14)+10)**2);
   if(open(x,y))continue;
   let found=false;
   for(let k=1;k<=120;k++){
    const ang=k*2.39996323+i*.23,dist=12+Math.floor((k-1)/10)*11;
    const xx=Math.round(x+Math.cos(ang)*dist),yy=Math.round(y+Math.sin(ang)*dist);
    if(!open(xx,yy))continue;
    m.x=m.sx=m.prevX=xx;m.y=m.sy=m.prevY=yy;found=true;break;
   }
   if(!found)throw Error('V241 cave map has no clear spawn for '+m.kind);
  }
 }
 return mobs;
}
function expNear(p,q,r=100){return !!(p&&q&&(p.x-q.x)**2+(p.y-q.y)**2<=r*r)}
function expParty(players,p,q){if(!p||!p.online||p.hp<=0||p.knocked||p.finalDead||p.background||p.paused||!expNear(p,q))return false;const live=[...players.values()].filter(a=>a.online&&!a.finalDead&&(a.hp>0||a.knocked));return live.length>0&&live.every(a=>a.hp>0&&!a.knocked&&!a.background&&!a.paused&&expNear(a,q,175))}
function expAllowed(z,players,p,id,mobs,tick=Infinity){if(!z||!Number.isInteger(id)||id<0||id>2||id===z.id)return false;if(z.id){if(z.id===2){const present=[...players.values()].filter(a=>a.online&&!a.finalDead&&(a.hp>0||a.knocked));return id===0&&expParty(players,p,EXP_CAVE_EXIT)&&present.every(a=>expNear(a,EXP_CAVE_EXIT,90))}return id===0&&!!(z.done&(1<<z.id))&&expParty(players,p,EXP_EXIT)}return !(id===2&&z.cavePressure&&(z.cavePressure.visits>=3||tick<z.cavePressure.nextEntry))&&!(z.done&(1<<id))&&(id===1?z.key:z.rope)&&expParty(players,p,z.portals.find(q=>q.id===id))}
function expPlace(players,point,tick){let i=0;for(const p of players.values()){const slot=i++,a=slot*Math.PI/3,cave=typeof EXP_CAVE_START!=='undefined'&&point===EXP_CAVE_START;p.x=cave?point.x+(slot%3)*29:point.x+Math.cos(a)*28;p.y=cave?point.y+Math.floor(slot/3)*38:point.y+(point.id===1?45:0)+Math.sin(a)*28;p.tx=p.x;p.ty=p.y;p.ax=p.ay=0;p.attack=false;p.dodgeUntil=0;p.reviveTarget='';p.motion=null;p.shield=Math.max(p.shield||0,tick+30);p.arenaBomb=null;p.arenaShuriken=null}}
function expWake(mobs,players,z,world,wave,tick){
 if(z?.id!==1)return false;
 const living=[...players.values()].filter(p=>p.online&&p.hp>0&&!p.knocked&&!p.finalDead&&!p.paused&&!p.background);
 // V105 behavior restored: the sleeping figures are purely scenery, not
 // combat entities. Even explosions and auto-attacks have nothing to damage.
 if(!z.core)for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].templePressure)mobs.splice(i,1);
 const collected=!z.core&&living.some(p=>expNear(p,EXP_CORE,36));
 if(collected){
  z.core=true;z.wakeTick=tick;z.templeSpawned=0;
  z.templeTotal=world?.templeSleepers?.length||0;
 }
 if(z.core&&!(z.done&2)){
  if(!Number.isInteger(z.wakeTick)||z.wakeTick<=0)z.wakeTick=tick;
  if(!Number.isInteger(z.templeSpawned)){
   // Legacy saved Temple run: start a safe new wave, never clone an old one.
   for(let i=mobs.length-1;i>=0;i--)if(!mobs[i].templePressure)mobs.splice(i,1);z.templeSpawned=0;
  }
  const template=world?.templeSleepers||[],total=template.length;
  z.templeTotal=total;
  const due=Math.max(0,Math.min(total,Math.floor((tick-z.wakeTick-24)/10)+1));
  if(due>z.templeSpawned){
   const guards=expMobs(1,wave,tick,world,true);
   for(let i=z.templeSpawned;i<due;i++){
    const m=guards[i];m.expSleeping=false;m.labFrozen=false;m.expWakeAt=0;
    mobs.push(m);
   }
   z.templeSpawned=due;
  }
 }
 return collected;
}
// V266 anti-camping: simulation tick, not wall time; same SOLO/relay rule.
function expTemplePressure(mobs,players,z,world,wave,tick){
 if(z?.id!==1)return 0;
 if(!Number.isInteger(z.templeEnteredAt))z.templeEnteredAt=tick;
 if(!Number.isInteger(z.templeNextPressure))z.templeNextPressure=z.templeEnteredAt+1800;
 if(tick<z.templeNextPressure)return 0;
 const seats=[...players.values()].filter(p=>p.online&&p.hp>0&&!p.finalDead);
 if(!seats.some(p=>!p.knocked&&!p.paused&&!p.background))return 0;
 const age=tick-z.templeEnteredAt,stage=age>=7200?2:age>=3600?1:0;
 const count=[3,5,6][stage],interval=[750,600,450][stage];
 // Recycle only expired corpses; 20 distinct slots, no stale interpolation.
 for(let i=mobs.length-1;i>=0;i--)if(mobs[i].templePressure&&mobs[i].hp<=0&&tick>(mobs[i].deadUntil||0)+30)mobs.splice(i,1);
 const ids=new Set(mobs.map(m=>m.id));
 const slots=[];for(let id=270;id<290;id++)if(!ids.has(id))slots.push(id);
 if(!slots.length){z.templeNextPressure=tick+interval;return 0}
 const candidates=[];
 for(let cell=0;cell<96;cell++){
  const x=245+(cell%12)*108,y=300+Math.floor(cell/12)*108;
  const dist=Math.min(...seats.map(p=>Math.hypot(x-p.x,y-p.y)));
  // Conservative envelope for every connected player's camera; never force a visible spawn.
  if(dist<650||!arenaAcidClear(world,x,y,x,y,18)||mobs.some(m=>m.hp>0&&Math.hypot(x-m.x,y-m.y)<55))continue;
  candidates.push({x,y,dist,cell});
 }
 candidates.sort((a,b)=>Math.abs(a.dist-780)-Math.abs(b.dist-780)||a.cell-b.cell);
 let added=0;
 for(const q of candidates){
  if(added>=Math.min(count,slots.length))break;
  if(mobs.some(m=>m.hp>0&&Math.hypot(q.x-m.x,q.y-m.y)<95))continue;
  const id=slots[added++],kind=id%3===0?'crawler':id%3===1?'goblin':'skeleton';
  const hp=Math.min(420,35+Math.max(0,wave-1)*9);
  const stat=arenaHeavyStats(kind,wave)||{kind,hp,maxHp:hp,moveSpeed:105,bodyRadius:14};
  const {x,y}=q;
  mobs.push({...stat,id,x,y,sx:x,sy:y,prevX:x,prevY:y,vx:0,vy:0,targetId:'',attackAt:tick+45,attackTick:-100,hitTick:-100,retargetAt:0,deadUntil:0,templePressure:true});
 }
 z.templeNextPressure=tick+(added?interval:150);
 return added;
}
// BEGIN V268 FINAL HUNT — bounded outdoor cleanup; authoritative tick and existing actors only.
function arenaFinalHuntStep(mobs,players,world,nav,tick,total,reserve,enabled){
 if(tick%30!==0)return 0;
 const live=mobs.filter(m=>m.hp>0),limit=Math.max(3,Math.min(8,Math.ceil((total||0)*.10)));
 const seats=[...players.values()].filter(p=>p.online!==false&&p.hp>0&&!p.knocked&&!p.finalDead&&!p.paused&&!p.background);
 const observers=[...players.values()].filter(p=>p.online!==false&&Number.isFinite(p.x)&&Number.isFinite(p.y));
 const ordinary=m=>!m.labFrozen&&!m.cageGuard&&!m.expSleeping&&!m.templePressure&&['goblin','crawler','skeleton','brute','worm','elephant','werewolf'].includes(m.kind);
 if(!enabled||reserve>0||!live.length||live.length>limit){for(const m of live){m.huntAge=0;m.huntStall=0;m.huntBoost=1;m.huntSample=null;m.huntCloseStall=0;m.huntCloseSample=null}return 0}
 if(!seats.length)return 0;
 let stage=0,moved=0;
 const nearest=(x,y,list)=>list.reduce((d,p)=>Math.min(d,Math.hypot(p.x-x,p.y-y)),Infinity);
 for(const m of live){
  const regular=ordinary(m),last=live.length===1&&!m.labFrozen&&!m.cageGuard&&!m.expSleeping&&!m.templePressure;
  if(!regular&&!last)continue;
  m.huntAge=Math.min(3600,(m.huntAge||0)+1);
  const age=m.huntAge,dist=nearest(m.x,m.y,seats),old=m.huntSample;
  const displacement=old?Math.hypot(m.x-old[0],m.y-old[1]):Infinity;
  m.huntStall=dist>220&&displacement<12?Math.min(120,(m.huntStall||0)+1):0;
  m.huntSample=[m.x,m.y];
  const level=age>=60?4:age>=45?3:age>=30?2:age>=15?1:0;stage=Math.max(stage,level);
  m.huntBoost=regular?(level>=3?1.4:level>=2?1.2:1):1;
  if(level>=1&&m.huntStall>=10){m.retargetAt=0;m.navSteered=false}
  // Last survivor rescue: an enemy can be stranded INSIDE the distant-warp exclusion radius.
  // Sample progress once per second. Preserve identity/HP, and never grant a free kill or spawn a replacement.
  if(last&&nav?.walkable&&nav?.clearPath){
   const p=seats.reduce((a,b)=>Math.hypot(a.x-m.x,a.y-m.y)<=Math.hypot(b.x-m.x,b.y-m.y)?a:b),r=Math.max(14,m.bodyRadius||14);
   const oldClose=m.huntCloseSample,blocked=!nav.walkable(m.x,m.y,r)||!nav.clearPath(m.x,m.y,p.x,p.y,r);
   const progress=oldClose&&oldClose[0]===p.id&&oldClose[1]-dist>=12;
   const targetMoved=oldClose&&Math.hypot(p.x-oldClose[2],p.y-oldClose[3])>80;
   m.huntCloseSample=[p.id,dist,p.x,p.y];
   m.huntCloseStall=dist>145&&(blocked||displacement<12)&&!progress&&!targetMoved?Math.min(120,(m.huntCloseStall||0)+1):0;
   if(m.huntCloseStall>=4){m.retargetAt=0;m.navSteered=false}
   if(!moved&&age>=15&&m.huntCloseStall>=12&&nearest(m.x,m.y,observers)>145&&!m.heavyCast&&!m.wormHold&&!(m.wormWindup>tick)){
    // A short, collision-safe recovery is allowed even inside the screen radius; attack grace protects every seat.
    for(let j=0;j<32;j++){
     const angle=m.id*2.399963+j*2.399963+Math.floor(age/3)*.31,rad=260+(j%4)*55;
     const x=Math.round(p.x+Math.cos(angle)*rad),y=Math.round(p.y+Math.sin(angle)*rad);
     if(nearest(x,y,observers)<240||Math.hypot(x-m.x,y-m.y)<90||!nav.walkable(x,y,r+3))continue;
     if(!nav.clearPath(x,y,p.x,p.y,r)){
      const d=Math.hypot(x-p.x,y-p.y),ax=p.x+(x-p.x)*75/d,ay=p.y+(y-p.y)*75/d;
      if(!nav.walkable(ax,ay,r)||!nav.clearPath(x,y,ax,ay,r)||!nav.clearPath(ax,ay,p.x,p.y,3))continue;
     }
     m.x=m.prevX=m.sx=x;m.y=m.prevY=m.sy=y;m.vx=m.vy=0;m.targetId=p.id;m.retargetAt=0;m.navSteered=false;
     m.attackAt=Math.max(m.attackAt||0,tick+90);m.heavyNext=Math.max(m.heavyNext||0,tick+90);
     m.huntStall=0;m.huntSample=[x,y];m.huntCloseStall=0;m.huntCloseSample=null;m.huntWarp=(m.huntWarp||0)+1;moved++;stage=Math.max(stage,1);break;
    }
   }
  }
  // Ordinary long-range recovery remains invisible; boss recovery is only for a genuinely blocked last survivor.
  if(!regular||moved||level<4||age%5!==0||m.heavyCast||m.wormHold||m.wormWindup>tick||(!nav?.walkable)||(!nav?.clearPath))continue;
  if(dist<1600&&m.huntStall<15)continue;
  if(nearest(m.x,m.y,observers)<1350)continue;
  const p=seats.reduce((a,b)=>Math.hypot(a.x-m.x,a.y-m.y)<=Math.hypot(b.x-m.x,b.y-m.y)?a:b);
  const r=Math.max(14,m.bodyRadius||14);
  // Deterministic bounded search; endpoints must be clear, distant from every observer
  // and have a collision-free route towards the selected player (or a clear approach waypoint).
  for(let j=0;j<24;j++){
   const a=(m.id*2.399963+j*2.399963+Math.floor(age/5)*.37),radius=1120+(j%3)*80;
   const x=Math.round(p.x+Math.cos(a)*radius),y=Math.round(p.y+Math.sin(a)*radius);
   if(nearest(x,y,observers)<1080||nearest(x,y,seats)>dist-220||!nav.walkable(x,y,r+3))continue;
   if(live.some(o=>o!==m&&Math.hypot(o.x-x,o.y-y)<Math.max(55,r+(o.bodyRadius||14)+8)))continue;
   const route=nav.clearPath(x,y,p.x,p.y,r)||[.35,.55,.75].some(f=>{
    const ax=x+(p.x-x)*f,ay=y+(p.y-y)*f;
    return nav.walkable(ax,ay,r)&&nav.clearPath(x,y,ax,ay,r)&&nav.clearPath(ax,ay,p.x,p.y,r);
   });
   if(!route)continue;
   m.x=m.prevX=m.sx=x;m.y=m.prevY=m.sy=y;m.vx=m.vy=0;m.targetId=p.id;m.retargetAt=0;m.navSteered=false;
   m.attackAt=Math.max(m.attackAt||0,tick+45);m.huntStall=0;m.huntSample=[x,y];m.huntWarp=(m.huntWarp||0)+1;moved++;break;
  }
 }
 return stage;
}
function arenaFinalHuntSpeed(m,players){
 if(!(m.huntBoost>1))return 1;
 let d=Infinity;for(const p of players.values())if(p.online!==false&&p.hp>0&&!p.knocked&&!p.finalDead)d=Math.min(d,Math.hypot(p.x-m.x,p.y-m.y));
 return 1+(m.huntBoost-1)*Math.max(0,Math.min(1,(d-300)/350));
}
// END V268 FINAL HUNT
// BEGIN V268 CAVE PRESSURE — identical 30 Hz SOLO/server state; no wall-clock or per-rock timers.
const CAVE268_LIMIT=3,CAVE268_REENTRY=600,CAVE268_WARN=75,CAVE268_CAP=12;
function expCavePressureState(z,visits=1){
 if(!z.cavePressure)z.cavePressure={age:0,visits,next:1350,nextEntry:0,broken:[],pending:[],bursts:[]};
 return z.cavePressure;
}
function expCaveInteriorRock(p){return p?.type==='rock'&&!p.secretWall&&Math.abs(p.r-29*.85)<.001}
function expCaveRockCollider(b,p){return b.baseObs.find(o=>o.kind==='caveWall'&&Math.abs(o.x+o.w/2-p.x)<=1&&Math.abs(o.y+o.h/2-p.y)<=1)}
function expCaveApplyRocks(z,b,world){
 if(z?.id!==2||!z.cavePressure||!b)return false;
 const broken=z.cavePressure.broken||[],key=broken.join(',');
 if(b.caveRockKey===key)return false;
 b.caveRockKey=key;b.caveBroken=new Set(broken);b.caveRemoved=new Set();
 for(const p of b.baseProps)if(expCaveInteriorRock(p)&&b.caveBroken.has(p.seed)){const o=expCaveRockCollider(b,p);if(o)b.caveRemoved.add(o)}
 arenaBreakRefresh(b,world);return true;
}
function expCavePressurePack(z){const c=z?.cavePressure;return c?[c.age,c.visits,c.nextEntry,c.broken,c.pending,c.bursts]:null}
function expCavePressureStep(mobs,players,z,world,b,wave,tick,idle=0){
 if(z?.id!==2||!z.cavePressure||!b)return false;
 const c=z.cavePressure;
 const seats=[...players.values()].filter(p=>p.online&&p.hp>0&&!p.finalDead&&!p.knocked&&!p.background);
 if(!seats.length)return false;
 c.age++;let changed=false;
 // Only dedicated pressure slots count against the performance budget, never ordinary enemies.
 if(c.age%30===0)for(let i=mobs.length-1;i>=0;i--)if(mobs[i].cavePressure&&mobs[i].hp<=0&&tick>(mobs[i].deadUntil||0)+30)mobs.splice(i,1);
 const fast=idle>=240;if(fast&&!c.campFast)c.next=Math.min(c.next,c.age);c.campFast=fast;
 if(c.age<1350&&!fast&&!c.pending.length)return false;
 const stage=Math.max(c.age>=4500?2:c.age>=2700?1:0,idle>=900?2:idle>=450?1:0);
 const near=p=>Math.min(...seats.map(a=>Math.hypot(a.x-p.x,a.y-p.y)));
 const rocks=b.baseProps.filter(expCaveInteriorRock);
 const used=new Set(mobs.map(m=>m.id));
 const slots=[];for(let id=270;id<270+CAVE268_CAP;id++)if(!used.has(id))slots.push(id);
 const canSpawn=p=>{
  const d=near(p);if(d<72||d>520)return false;
  const collider=expCaveRockCollider(b,p),w=collider?{...world,obstacles:world.obstacles.filter(o=>o!==collider)}:world;
  return arenaAcidClear(w,p.x,p.y,p.x,p.y,20)&&seats.some(a=>Math.hypot(a.x-p.x,a.y-p.y)<=520&&arenaAcidClear(w,p.x,p.y,a.x,a.y,16));
 };
 // Complete the shared warning. If a hero stands on the nest, defer rather than spawn on them.
 const pending=[];
 for(const row of c.pending){
  if(c.age<row[1]){pending.push(row);continue}
  const p=rocks.find(o=>o.seed===row[0]);if(!p||!slots.length)continue;
  if(!canSpawn(p))continue;
  const first=!c.broken.includes(p.seed);if(first){c.broken.push(p.seed);changed=expCaveApplyRocks(z,b,world)||changed}
  const id=slots.shift(),hp=Math.min(240,65+Math.max(0,wave-1)*9+stage*12);
  mobs.push({kind:'caveSpider',id,x:p.x,y:p.y,sx:p.x,sy:p.y,prevX:p.x,prevY:p.y,vx:0,vy:0,targetId:'',hp,maxHp:hp,bodyRadius:20,moveSpeed:85+stage*12,attackAt:tick+45,heavyNext:tick+90,attackTick:-100,hitTick:-100,retargetAt:0,deadUntil:0,cavePressure:true,templePressure:true});
  c.lastBirthAge=c.age;c.bursts.push([p.seed,c.age,id,first?1:0]);if(c.bursts.length>12)c.bursts.shift();
 }
 c.pending=pending;
 if(c.age>=c.next){
  c.next=c.age+(fast?[300,210,150]:[540,420,270])[stage];
  const reserved=new Set(c.pending.map(q=>q[0]));
  const candidates=rocks.filter(p=>!reserved.has(p.seed)&&canSpawn(p))
   .sort((a,b)=>Number(c.broken.includes(a.seed))-Number(c.broken.includes(b.seed))||Math.abs(near(a)-190)-Math.abs(near(b)-190)||a.seed-b.seed);
  const count=Math.max(0,Math.min([1,2,3][stage],slots.length-c.pending.length));
  for(const p of candidates.slice(0,count))c.pending.push([p.seed,c.age+CAVE268_WARN]);
 }
 return changed;
}
// END V268 CAVE PRESSURE
// BEGIN V269 COMBAT PRESSURE
// Sample real enemy damage once a second; healing, scenery, and empty swings do not reset inactivity.
function arenaCampDamage(p,m,damage,tick){
 if(p&&m?.hp>0&&!m.expSleeping&&!m.labFrozen&&damage>0){p.campDamageAt=tick;p.campIdle=0}
 return damage;
}
function arenaCampSample(players,z,tick,enabled){
 if(!z||!enabled)return null;
 const active=[...players.values()].filter(p=>p.online!==false&&p.hp>0&&!p.knocked&&!p.finalDead&&!p.paused&&!p.background&&!p.pendingWaveJoin);
 if(tick%30===0){
  for(const p of active){
   if(p.campZone!==z.rev||!Number.isSafeInteger(p.campSampleAt)){p.campZone=z.rev;p.campSampleAt=tick;p.campIdle=0;continue}
   if(tick-p.campSampleAt!==30){p.campSampleAt=tick;continue}
   p.campSampleAt=tick;p.campIdle=tick-(p.campDamageAt??-1000)<30?0:Math.min(3600,(p.campIdle||0)+30);
  }
 }
 return active.reduce((a,p)=>!a||(p.campIdle||0)>(a.campIdle||0)||((p.campIdle||0)===(a.campIdle||0)&&(p.campLastTarget||0)<(a.campLastTarget||0))?p:a,null);
}
function arenaCampSpawn(mobs,players,z,world,wave,tick,target){
 if(tick%30!==0||!target||target.campIdle<240||tick<(z.campNext||0))return 0;
 const zone=z.id||0,idle=target.campIdle,stage=idle>=900?2:idle>=450?1:0;
 // Prefer the animated stone nests in Cave. Fallback only if there is no pending warning/recent birth.
 if(zone===2&&(idle<450||z.cavePressure?.pending?.length||z.cavePressure?.age-(z.cavePressure?.lastBirthAge??-1000)<180))return 0;
 z.campNext=tick+[300,210,150][stage];
 const limit=zone===1?20:zone===2?12:6;
 for(let i=mobs.length-1;i>=0;i--)if(mobs[i].templePressure&&mobs[i].hp<=0&&tick>(mobs[i].deadUntil||0)+30)mobs.splice(i,1);
 const live=mobs.filter(m=>m.hp>0),used=new Set(mobs.map(m=>m.id)),observers=[...players.values()].filter(p=>p.online!==false&&Number.isFinite(p.x)&&Number.isFinite(p.y));
 const slots=[];for(let id=270;id<270+limit;id++)if(!used.has(id))slots.push(id);
 const available=zone?slots.length:Math.min(slots.length,Math.max(0,arenaIngressCap(wave)-live.length));
 const count=Math.min(available,[1,2,3][stage]);let added=0;
 for(let j=0;j<32&&added<count;j++){
  const angle=(tick/30)*.73+j*2.399963,dist=(zone===2?145:230)+(j%4)*45;
  const x=Math.round(target.x+Math.cos(angle)*dist),y=Math.round(target.y+Math.sin(angle)*dist);
  if(x<30||y<30||x>world.w-30||y>world.h-30||observers.some(p=>Math.hypot(p.x-x,p.y-y)<(zone===2?130:180))||live.some(m=>Math.hypot(m.x-x,m.y-y)<65))continue;
  if(!arenaAcidClear(world,x,y,x,y,23)||!arenaAcidClear(world,x,y,target.x,target.y,16))continue;
  const id=slots[added],kind=zone===2?'caveSpider':id%2?'crawler':'skeleton',hp=Math.min(260,40+Math.max(0,wave-1)*7+stage*12);
  const m={kind,id,x,y,sx:x,sy:y,prevX:x,prevY:y,vx:0,vy:0,targetId:target.id,hp,maxHp:hp,bodyRadius:zone===2?20:15,moveSpeed:105+stage*12,attackAt:tick+60,heavyNext:tick+90,webAt:tick+90,attackTick:-100,hitTick:-100,retargetAt:0,deadUntil:0,templePressure:true,cavePressure:zone===2,bornWave:-1};
  mobs.push(m);live.push(m);added++;
 }
 if(!added)z.campNext=tick+60;else target.campLastTarget=tick;
 return added;
}

// V269 pursuit and timed overlap. Distance is a server-safe viewport proxy, not a client claim.
function arenaPressureSeats(players){
 return [...players.values()].filter(p=>p.online!==false&&p.hp>0&&!p.knocked&&!p.finalDead&&!p.paused&&!p.background&&!p.pendingWaveJoin);
}
function arenaPressureIdle(players){
 const seats=arenaPressureSeats(players);
 return seats.length?Math.min(...seats.map(p=>p.campIdle||0)):0;
}
function arenaPressurePursuit(mobs,players,tick,enabled){
 if(!enabled||tick%30!==0)return;
 const seats=arenaPressureSeats(players);if(!seats.length)return;
 for(const m of mobs){
  if(m.hp<=0||m.labFrozen||m.expSleeping||(m.cageGuard&&!m.guardActive))continue;
  let d2=Infinity;for(const p of seats)d2=Math.min(d2,(p.x-m.x)**2+(p.y-m.y)**2);
  if(d2<650**2)continue;
  const size=m.bodyRadius||14,base=Math.max(1,m.moveSpeed||98);
  const target=size<=20?220:size<=30?185:150;
  const boost=Math.max(1.25,Math.min(3.5,target/base));
  m.huntBoost=Math.max(m.huntBoost||1,boost);
 }
}
function arenaPressureNext(mobs,players,z,reserve,wave,tick,enabled){
 if(!enabled||!z||z.id||reserve>0||tick%30!==0||tick<(z.pressureNextWave||0)||arenaPressureIdle(players)<240)return false;
 const alive=mobs.reduce((n,m)=>n+(m.hp>0?1:0),0);
 // Keep normal clear rewards intact. Allow bounded overlap of 4–10 survivors only.
 const room=Math.min(38,arenaIngressCap(wave+1)+2)-arenaIngressFirst(wave+1)-1;
 if(alive<4||alive>10||alive>room)return false;
 z.pressureNextWave=tick+450;return true;
}
// END V269 COMBAT PRESSURE

function expDrop(z,m,invalid){if(z&&!z.id&&!z.key&&!z.keyDrop&&!invalid&&m.kind==='troll')z.keyDrop={x:m.x,y:m.y}}
function expCollect(z,players){if(!z||z.id||!z.keyDrop)return false;for(const p of players.values())if(p.online&&p.hp>0&&!p.knocked&&!p.paused&&!p.background&&expNear(p,z.keyDrop,32)){z.key=true;z.keyDrop=null;return true}return false}
// V231: same chest eligibility in solo and authoritative MP.
function expChestRopeEligible(z,e,chestId,mode,lab=false){
 return !!(z&&!z.id&&!z.rope&&e&&!e.invalid&&!lab&&mode!=='defense'&&Number.isInteger(chestId)&&((chestId>=1&&chestId<=9&&chestId%3===0)||(chestId>=103&&chestId<=1099)));
}
function expChestRope(z,e,chestId,mode,lab=false){
 if(!expChestRopeEligible(z,e,chestId,mode,lab))return false;
 z.rope=true;return true;
}
function expRope(z,e,p){if(!z||z.id||z.rope||!arenaTradeNear(e,p,'guild')||(p.xp||0)<58||(!p.guildUnlocked&&!(p.arenaKeys>0)))return false;if(!p.guildUnlocked){p.arenaKeys--;p.guildUnlocked=true}p.xp-=58;z.rope=true;return true}
function expReward(z,mobs,players){if(!z?.id||(z.id===1&&(!z.core||(z.templeSpawned||0)<(z.templeTotal||21)))||(z.done&(1<<z.id))||mobs.some(m=>m.hp>0&&!m.templePressure))return false;z.done|=1<<z.id;for(const p of players.values())if(p.online&&p.hp>0&&!p.knocked&&!p.finalDead){p.arenaShards=Math.min(999,(p.arenaShards||0)+3);p.hp=Math.min(p.maxHp||100,p.hp+25)}return true}
function expPacket(z){return z?[z.id,z.rev,z.done,z.key?1:0,z.rope?1:0,z.keyDrop?[Math.round(z.keyDrop.x),Math.round(z.keyDrop.y)]:null,z.core?1:0,z.layout||0,z.restUsed?1:0,z.secretClaimed?1:0,z.id===1?(z.wakeTick||0):0]:[0,0,0,0,0,null,0,0,0,0,0]}
// END V196 EXPEDITIONS
// BEGIN V197 RULESETS
const arenaRuleMode=v=>['night','rush','campaign','defense'].includes(v)?v:'normal';
const ARENA_CAMPAIGN=[['Prva straža',3],['Opsada',6],['Poslednja odbrana',10]];
// V204: siege objectives, isolated from the peaceful Village.
function arenaDefenseSites(world){
 const out=[];for(let j=0;j<240&&out.length<3;j++){const a=j*2.39996323,d=140+(j%7)*70,x=Math.round(world.w/2+Math.cos(a)*d),y=Math.round(world.h/2+Math.sin(a)*d);if(!arenaAcidClear(world,x,y,x,y,55)||out.some(t=>(t.x-x)**2+(t.y-y)**2<210**2))continue;out.push({id:out.length+1,x,y,hp:180,kind:'defenseSite'})}return out;
}
function arenaDefenseGroups(rule,mobs,tick){
 if(rule?.mode!=='defense'||rule.victory||!rule.towers.some(t=>t.hp>0))return null;
 const targets=new Map(rule.towers.filter(t=>t.hp>0).map(t=>['p'+(6+t.id),{id:'p'+(6+t.id),x:t.x,y:t.y,hp:t.hp,online:true}]));
 const raid=[],normal=[];for(const m of mobs){if(m.hp>0&&!m.labFrozen&&m.kind==='goblin'&&m.id%3===0&&raid.length<12)raid.push(m);else{if(/^p[789]$/.test(m.targetId||'')){m.targetId='';m.retargetAt=0}normal.push(m)}}return {targets,raid,normal};
}
function arenaDefenseStep(rule,mobs,world,tick,wave){
 if(rule?.mode!=='defense'||rule.victory||tick%6!==0)return false;
 const sites=rule.towers.filter(t=>t.hp>0);if(!sites.length)return true;
 for(const t of sites){let hits=0;for(const m of mobs){if(m.hp<=0||m.labFrozen||m.targetId!=='p'+(6+t.id)||tick<(m.defenseAt||0)||(m.x-t.x)**2+(m.y-t.y)**2>65**2||!arenaAcidClear(world,m.x,m.y,t.x,t.y,3))continue;
  m.defenseAt=tick+45;m.attackTick=tick;t.hp=Math.max(0,t.hp-Math.min(12,3+Math.floor(wave/2)));if(++hits>=3||t.hp<=0)break}
 }
 if(tick%30===0)for(const t of sites.slice(0,2)){if(t.hp<=0)continue;let best=null,d2=145**2;for(const m of mobs){const d=(m.x-t.x)**2+(m.y-t.y)**2;if(m.hp>1&&!m.labFrozen&&d<d2&&arenaAcidClear(world,t.x,t.y,m.x,m.y,3)){best=m;d2=d}}if(best){best.hp=Math.max(1,best.hp-5);best.hitTick=tick}}
 return rule.towers.every(t=>t.hp<=0);
}
function arenaDefenseRepair(rule,world,p,id,expected){
 if(rule?.mode!=='defense'||rule.victory||!p?.online||p.hp<=0||p.knocked||p.finalDead||p.background||p.paused||!Number.isInteger(id)||!Number.isInteger(expected))return false;
 const t=rule.towers.find(t=>t.id===id);if(!t||t.hp!==expected||t.hp<=0||t.hp>=180||(p.x-t.x)**2+(p.y-t.y)**2>95**2||!arenaAcidClear(world,p.x,p.y,t.x,t.y,3)||(p.forgeScrap||0)<2)return false;
 p.forgeScrap-=2;t.hp=Math.min(180,t.hp+30);return true;
}
function arenaRuleInit(world,value){
 const mode=arenaRuleMode(value),towers=[],lights=(world.classicProps||[]).filter(o=>o.type==='torch').map(o=>[o.x,o.y]);
 if(mode==='night')for(let j=0;j<320&&towers.length<3;j++){
  const a=(j+31)*2.39996323,d=620+(j%12)*112,x=Math.round(world.w/2+Math.cos(a)*d),y=Math.round(world.h/2+Math.sin(a)*d);
  if(x<130||y<130||x>world.w-130||y>world.h-130||!arenaAcidClear(world,x,y,x,y,62)||towers.some(t=>(t.x-x)**2+(t.y-y)**2<650**2)||lights.some(t=>(t[0]-x)**2+(t[1]-y)**2<290**2))continue;
  towers.push({id:towers.length+1,x,y,hp:180,kind:'nightTower'});
 }
 if(mode==='defense')towers.push(...arenaDefenseSites(world));
 return {mode,elapsed:0,victory:false,towers,lights,stage:0,cleared:0};
}
function arenaRuleDark(r){return r?.mode==='night'&&r.elapsed%3600>=2400}
function arenaRuleDamage(r,p,m,d,inside){return inside||!arenaRuleDark(r)||(p.x-m.x)**2+(p.y-m.y)**2<68**2||r.lights.some(t=>(t[0]-m.x)**2+(t[1]-m.y)**2<235**2)?d:1}
function arenaRuleCount(r,n){return r?.mode==='rush'?Math.min(20000,Math.ceil(n*1.28)):n}
function arenaRuleRest(r,n){return r?.mode==='defense'?Math.max(n,20000):r?.mode==='rush'?Math.round(n*.72):n}
function arenaRuleWin(r,players,amount){if(!r||r.victory)return false;r.victory=true;for(const p of players.values())if(p.online&&p.hp>0&&!p.knocked&&!p.finalDead)p.arenaShards=Math.min(999,(p.arenaShards||0)+amount);return true}
function arenaRuleTower(r,world,p,d,reach,players){
 if(r?.mode!=='night'||r.victory||p.hp<=0||p.knocked||p.finalDead||p.paused||p.background)return null;
 let t=null,best=(reach+38)**2;for(const a of r.towers){const dist=(p.x-a.x)**2+(p.y-a.y)**2;if(a.hp>0&&dist<best&&arenaAcidClear(world,p.x,p.y,a.x,a.y,3)){t=a;best=dist}}
 if(!t)return null;t.hp=Math.max(0,t.hp-Math.max(1,Math.round(arenaRuleDamage(r,p,t,d,false))));if(r.towers.length===3&&r.towers.every(a=>a.hp===0))arenaRuleWin(r,players,2);return t
}
function arenaRuleWave(r,wave,players){
 if(r?.mode==='defense'){if(r.victory||wave<=r.cleared)return false;r.cleared=wave;return wave>=20&&r.towers.some(t=>t.hp>0)&&arenaRuleWin(r,players,2+r.towers.filter(t=>t.hp>0).length*2)}
 if(r?.mode!=='campaign'||r.victory||wave<=r.cleared)return false;
 r.cleared=wave;while(r.stage<ARENA_CAMPAIGN.length&&wave>=ARENA_CAMPAIGN[r.stage][1])r.stage++;
 return r.stage===ARENA_CAMPAIGN.length&&arenaRuleWin(r,players,5)
}
function arenaRulePacket(r){return r?[r.mode,r.elapsed,r.victory?1:0,r.towers.map(t=>[t.id,t.x,t.y,t.hp]),r.stage,r.cleared]:['normal',0,0,[],0,0]}
function arenaRuleRestore(r,v){if(!r||!v||r.mode!==v.mode)return;r.elapsed=Math.max(0,Math.floor(Number(v.elapsed)||0));r.victory=!!v.victory;r.stage=Math.min(3,Math.max(0,Math.floor(Number(v.stage)||0)));r.cleared=Math.max(0,Math.floor(Number(v.cleared)||0));for(const t of r.towers){const old=v.towers?.find(a=>a.id===t.id);if(old)t.hp=Math.max(0,Math.min(180,Number(old.hp)||0))}}
// END V197 RULESETS
// V199: identical combat rules for melee, spells, passives and evolved weapons.
function arenaCombatDamage(rule,world,inside,p,m,d){
 if(inside&&!arenaAcidClear(world,p.x,p.y,m.x,m.y,3))return 0;
 return arenaRuleDamage(rule,p,m,d,inside)
}

// BEGIN V198 CAVE SPECIALS
function caveSpecialStep(m,p,world,tick){
 if(m.kind==='caveThief'){
  if(!m.escapeAt&&expNear(p,m,520))m.escapeAt=tick+1350;
  if(m.escapeAt&&tick>=m.escapeAt){m.escaped=true;m.hp=0;m.wormHold=true;return true}
  if(!m.escapeAt){m.wormHold=true;return true}
  let a=Math.atan2(m.y-p.y,m.x-p.x),d=(m.moveSpeed||120)*.82*(m.spellSlowFactor||1)/30;
  for(const turn of [0,.55,-.55,1.15,-1.15,2,-2]){const x=m.x+Math.cos(a+turn)*d,y=m.y+Math.sin(a+turn)*d;if(arenaAcidClear(world,m.x,m.y,x,y,m.bodyRadius||14)){m.x=x;m.y=y;m.heavyAngle=a+turn;m.heavyGait=(m.heavyGait||0)+d/9;break}}
  m.wormHold=true;return true
 }
 if(m.kind==='caveSpider'&&!m.heavyCast&&tick>=(m.webAt||0)&&expNear(p,m,155)){
  m.webAt=tick+225;m.heavyCast={kind:2,x:m.x,y:m.y,r:155,start:tick,end:tick+30,phase:1};m.wormHold=true;return true
 }
 return false
}
// END V198 CAVE SPECIALS
// BEGIN V198 ACCOUNT REWARD PACKET
function arenaRewardCalendar(cache,ms){
 if(cache&&ms>=cache.at&&ms-cache.at<45000)return cache;
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Belgrade',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ms)),num=k=>Number(parts.find(p=>p.type===k)?.value)||1,y=num('year'),m=num('month'),d=num('day'),day=String(y)+String(m).padStart(2,'0')+String(d).padStart(2,'0'),mon=new Date(Date.UTC(y,m-1,d));
 mon.setUTCDate(mon.getUTCDate()-(mon.getUTCDay()+6)%7);const [daily,weekly]=arenaQuestPeriod(ms);return {at:ms,day,week:mon.toISOString().slice(0,10),daily,weekly}
}
function arenaAccountPacket(e,calendar){
 if(!e||e.invalid||!calendar)return null;
 const d=(e[calendar.daily[1]]||0)>=calendar.daily[2],w=(e[calendar.weekly[1]]||0)>=calendar.weekly[2];
 return [arenaRunMask(e),(d?1:0)|(w?2:0),calendar.day,calendar.week]
}
// END V198 ACCOUNT REWARD PACKET
// BEGIN V199 TACTICAL PINGS
// Fixed upper bound: one marker per player, six per room, no per-marker timers.
function arenaPingMark(list,p,world,tick,zone,rev,request){
 if(!Array.isArray(list)||!p||!/^p[1-6]$/.test(p.id)||!p.online||p.hp<=0||p.knocked||p.finalDead||p.background||!request||request.rev!==rev||!Number.isFinite(request.x)||!Number.isFinite(request.y)||request.x<0||request.y<0||request.x>world.w||request.y>world.h||tick<(p.pingReady||0))return false;
 p.pingReady=tick+45;
 const marker=[p.id,Math.round(request.x),Math.round(request.y),tick+240,zone,rev];
 const prior=list.findIndex(a=>a[0]===p.id);if(prior>=0)list[prior]=marker;else if(list.length<6)list.push(marker);else return false;
 return true
}
function arenaPingPacket(list,tick,zone,rev){return (list||[]).filter(a=>Array.isArray(a)&&a.length===6&&a[3]>tick&&a[4]===zone&&a[5]===rev).slice(0,6)}
// END V199 TACTICAL PINGS







// END V192 Loadout
// V192 original weapon drops: bounded world pool, sole owner accepts in reach.
const ARENA_WORLD_WEAPONS=['rapier','glaive','greataxe','scimitar','morningstar','longsword','falchion'];
function arenaMaybeWeaponDrop(drops,m,wave,tick,id){
 if(!m||m.hp>0||m.weaponDropChecked||drops.length>=6)return false;
 m.weaponDropChecked=true;if(m.kind==='caveSpider'||m.kind==='caveThief'){drops.push({id,x:m.x,y:m.y,weapon:m.kind==='caveSpider'?'axe':'sword'});return true}const h=(Math.imul((id+1)^((m.id+1)*313),1664525)+Math.imul(tick+wave,1013904223))>>>0,roll=(h%10000)/10000;
 const boss=m.kind==='boss'||m.kind==='werewolfAlpha'||m.kind==='dragon',troll=m.kind==='troll',chance=boss?1:troll?.11:wave>=3?(m.kind==='elephant'?.24:.014):0;
 if(roll>=chance)return false;
 const weapon=m.kind==='dragon'?'glaive':troll?['trollclub','trollmaul'][(h>>>16)%2]:ARENA_WORLD_WEAPONS[(h>>>16)%ARENA_WORLD_WEAPONS.length];
 drops.push({id,x:m.x,y:m.y,weapon});return true;
}
function arenaTakeWeapon(drops,p,id){
 if(!p||p.hp<=0||p.knocked||p.finalDead||!Number.isSafeInteger(id))return false;
 const i=drops.findIndex(d=>d.id===id);if(i<0)return false;const d=drops[i];
 if(!ARENA_CLASSIC_WEAPONS[d.weapon]||d.weapon===p.activeWeapon||(p.x-d.x)**2+(p.y-d.y)**2>135**2)return false;
 p.secondaryWeapon=ARENA_CLASSIC_WEAPONS[p.activeWeapon]?p.activeWeapon:'sword';p.activeWeapon=d.weapon;drops.splice(i,1);return true;
}
// END V192 Weapon loot
// V192 Classic dodge: fixed ticks, no client-controlled damage or immunity.
function arenaDodge(p,tick,x,y){
 if(!p||p.hp<=0||p.knocked||p.finalDead||p.paused||p.background||tick<(p.dodgeReady||0)||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return false;
 const mag=Math.hypot(x,y);if(mag<=.2)return false;
 p.dodgeX=x/mag;p.dodgeY=y/mag;p.dodgeUntil=tick+8;p.dodgeReady=tick+84;p.shield=Math.max(p.shield||0,tick+9);return true;
}
function arenaDodgeVector(p,tick,x,y){
 return tick<(p.dodgeUntil||0)?{x:p.dodgeX||0,y:p.dodgeY||0,speed:3.2}:{x,y,speed:1};
}
// END V192 Dodge
// V191 Classic heavy enemies, shared deterministic solo/relay calendar.
const ARENA_KINDS=['goblin','troll','worm','elephant','rotfiend','crawler','skeleton','brute','boss','werewolf','werewolfAlpha','caveSpider','caveThief','dragon'];
const arenaSpecial=m=>ARENA_KINDS.indexOf(m.kind)>=3;
function arenaHeavyStats(kind,wave){
 const n=Math.max(0,wave-1),spec={
 elephant:[240,12,75,1.2,28],rotfiend:[620,45,60,.5,48],
 crawler:[48,7,103,2,15],skeleton:[67,8,95,2,15],brute:[155,12,82,1.5,22],
 boss:[450,38,85,.8,52],werewolf:[130,10,120,1.1,19],werewolfAlpha:[1120,30,95,.7,65],caveSpider:[341,26,67,1.2,27],caveThief:[48,9,121,1.1,14],dragon:[2600,35,66,.35,60]}[kind];
 if(!spec)return null;const [base,growth,speed,rate,bodyRadius]=spec,hp=base+n*growth;
 return {kind,hp,maxHp:hp,moveSpeed:Math.min(kind==='werewolf'?165:kind==='rotfiend'?90:145,speed+n*rate),bodyRadius};
}
function arenaHeavyWave(mobs,wave,batch,world){
 const clear=(m,r)=>arenaAcidClear(world,m.x,m.y,m.x,m.y,r);
 for(const m of mobs){
  if(m.kind==='troll'||m.kind==='worm')continue;
  const roll=((m.id*37+batch*7)%100);
  const kind=wave>=8&&roll<14?'elephant':wave>=5&&roll<28?'brute':wave>=2&&roll<24?'brute':roll<49?'crawler':roll<72?'skeleton':null;
  const stat=arenaHeavyStats(kind,wave);if(stat&&clear(m,stat.bodyRadius))Object.assign(m,stat);
 }
 const replace=kind=>{const stat=arenaHeavyStats(kind,wave),m=mobs.find(m=>!['troll','rotfiend','boss','werewolfAlpha','werewolf'].includes(m.kind)&&clear(m,stat.bodyRadius));if(m)Object.assign(m,stat);return m};
 if(batch===0&&(wave===20||wave===30))replace('rotfiend');
 if(batch===0&&wave===40){replace('werewolfAlpha');for(let i=0;i<4;i++)replace('werewolf')}
 if(batch===0&&wave===50)replace('dragon');
 if(wave>40)for(const m of mobs)if(['crawler','skeleton','goblin'].includes(m.kind)&&(m.id*17+batch)%100<9&&clear(m,19))Object.assign(m,arenaHeavyStats('werewolf',wave));
 return mobs;
}
// V201 dragon: deterministic tick-based fire lanes and wing shockwaves.
function stepArenaDragon(m,p,alive,world,tick,damage){
 const phase=m.hp<=m.maxHp*.3?3:m.hp<=m.maxHp*.65?2:1;m.heavyPhase=phase;
 if(phase===3&&!m.heavyEnraged){m.heavyEnraged=true;m.moveSpeed=Math.min(145,m.moveSpeed*1.2)}
 m.heavyAngle=m.heavyCast?.angle??Math.atan2(p.y-m.y,p.x-m.x);
 if(m.heavyCast){m.wormHold=true;const c=m.heavyCast;if(tick<c.end)return;
  const u=Math.cos(c.angle||0),v=Math.sin(c.angle||0);
  for(const a of alive){if(a.hp<=0||a.knocked||!arenaAcidClear(world,c.x,c.y,a.x,a.y,3))continue;const x=a.x-c.x,y=a.y-c.y;
   const hit=c.kind===1?(x*u+y*v>=0&&x*u+y*v<=c.length&&Math.abs(-x*v+y*u)<=c.r+3):x*x+y*y<=(c.r+3)**2;
   if(hit)damage(a,c.kind===1?16+6*c.phase:12+5*c.phase);
  }
  m.heavyCast=null;m.attackTick=tick;m.heavyNext=tick+(phase===3?105:phase===2?150:195);return;
 }
 if(m.heavyNext===undefined)m.heavyNext=tick+105;
 const d2=(p.x-m.x)**2+(p.y-m.y)**2;if(tick<m.heavyNext||d2>660**2)return;
 const fire=(m.dragonCastCount||0)%3!==2||phase===1;m.dragonCastCount=(m.dragonCastCount||0)+1;m.wormHold=true;
 m.heavyCast={kind:fire?1:0,x:m.x,y:m.y,r:fire?44+phase*10:105+phase*24,length:fire?390+phase*55:0,angle:m.heavyAngle,start:tick,end:tick+(phase===3?34:phase===2?43:54),phase};
}
function stepArenaHeavy(mobs,players,world,tick,wave,damage){
 const alive=[...players.values()].filter(p=>p.online&&p.hp>0&&!p.knocked&&!p.finalDead);
 for(const m of mobs){
  if(!arenaSpecial(m)||m.hp<=0||m.labFrozen)continue;
  let p=alive.find(p=>p.id===m.targetId);if(!p){let d=Infinity;for(const q of alive){let n=(q.x-m.x)**2+(q.y-m.y)**2;if(n<d){p=q;d=n}}}
  m.wormHold=false;if(!p){m.heavyCast=null;continue}if(m.kind==='dragon'){stepArenaDragon(m,p,alive,world,tick,damage);continue}if(caveSpecialStep(m,p,world,tick))continue;
  const dx=p.x-m.x,dy=p.y-m.y,d2=dx*dx+dy*dy,boss=['rotfiend','boss','werewolfAlpha'].includes(m.kind),wolf=m.kind==='werewolf'||m.kind==='werewolfAlpha';
  const phase=boss?(m.hp<=m.maxHp*.3?3:m.hp<=m.maxHp*.65?2:1):1;m.heavyPhase=phase;
  if(boss&&phase===3&&!m.heavyEnraged){m.heavyEnraged=true;m.moveSpeed=Math.min(165,m.moveSpeed*1.25)}
  if(m.heavyCast){
   m.wormHold=true;const c=m.heavyCast;if(tick<c.end)continue;
   for(const a of alive){if(a.hp<=0||a.knocked)continue;const x=a.x-c.x,y=a.y-c.y;
    if(c.kind===1){const u=Math.cos(c.angle),v=Math.sin(c.angle),along=x*u+y*v,across=Math.abs(-x*v+y*u);if(along>=0&&along<=c.length&&across<=c.r+3)damage(a,12+5*c.phase)}
    else if(c.kind===2){if(x*x+y*y<=(c.r+3)**2)a.enemySlowUntil=Math.max(a.enemySlowUntil||0,tick+(m.kind==='caveSpider'?48:77))}
    else if(c.kind===3){if(a.id===c.victim&&x*x+y*y<=(c.r+3)**2&&arenaAcidClear(world,c.x,c.y,a.x,a.y,8)){const angle=Math.atan2(y,x)-c.angle;if(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<=1.2)damage(a,Math.round((m.kind==='werewolfAlpha'?19:12)*(1+Math.min(1,wave*.015))))}}
    else if(x*x+y*y<=(c.r+3)**2)damage(a,10+5*c.phase);
   }
   m.heavyCast=null;if(c.kind!==2)m.attackTick=tick;if(c.kind!==3)m.heavyNext=tick+(phase===3?132:phase===2?189:246);continue;
  }
  m.heavyAngle=Math.atan2(dy,dx);
  if(boss&&m.heavyNext===undefined)m.heavyNext=tick+114;
  if(m.kind==='werewolf'&&m.heavyNext===undefined)m.heavyNext=tick+174+(m.id%10)*9;
  if((boss||m.kind==='werewolf')&&tick>=m.heavyNext&&d2<(m.kind==='werewolf'?440:700)**2){
   if(m.kind==='boss')m.heavyCast={kind:1,x:m.x,y:m.y,r:phase===3?56:phase===2?47:39,length:phase===3?475:phase===2?425:380,angle:m.heavyAngle,start:tick,end:tick+(phase===3?33:phase===2?40:47),phase};
   else if(m.kind==='werewolfAlpha')m.heavyCast={kind:2,x:Math.round(p.x),y:Math.round(p.y),r:phase===3?163:phase===2?145:124,start:tick,end:tick+(phase===3?33:phase===2?39:47),phase};
   else if(m.kind==='werewolf'){m.heavyRageUntil=tick+112;m.heavyNext=tick+270+(m.id%9)*13;m.heavyCast={kind:2,x:m.x,y:m.y,r:0,start:tick,end:tick+28,phase:1};}
   else m.heavyCast={kind:0,x:Math.round(p.x),y:Math.round(p.y),r:phase===3?150:phase===2?131:112,start:tick,end:tick+(phase===3?30:phase===2?38:44),phase};
   m.wormHold=true;continue;
  }
  const range={boss:142,rotfiend:100,elephant:78,crawler:66,skeleton:66,brute:91,werewolf:53,werewolfAlpha:110,caveSpider:80}[m.kind]||78;
  if(d2<=range**2&&arenaAcidClear(world,m.x,m.y,p.x,p.y,8)){
   m.wormHold=true;if(tick<(m.attackAt||0))continue;
   m.attackAt=tick+({boss:38,rotfiend:63,brute:41,werewolf:tick<(m.heavyRageUntil||0)?28:41,werewolfAlpha:44}[m.kind]||37);
   m.attackTick=tick;
   if(wolf){m.heavyCast={kind:3,x:m.x,y:m.y,r:range,angle:m.heavyAngle,victim:p.id,start:tick,end:tick+(boss?13:10),phase};continue}
   damage(p,Math.min(60,Math.round(({boss:23,rotfiend:19,elephant:17,brute:15,crawler:8,skeleton:8,caveSpider:14}[m.kind]||8)*(1+.035*(wave-1))*(boss&&phase===3?1.16:1))));
  }
 }
}
// END V191 Classic heavy enemies
// V192 Classic boss summons, one pack per phase, bounded by the active horde cap.
function arenaBossSummons(mobs,players,world,tick,wave){
 let added=0,nextId=Math.max(160,...mobs.filter(m=>m.id<=255).map(m=>m.id),...mobs.map(m=>m.summonMax||0))+1;
 let alive=mobs.filter(m=>m.hp>0).length;
 const bosses=mobs.filter(m=>m.hp>0&&!m.labFrozen&&['boss','rotfiend','werewolfAlpha'].includes(m.kind));
 for(const boss of bosses){
  const phase=boss.hp<=boss.maxHp*.3?3:boss.hp<=boss.maxHp*.65?2:1;
  if(phase>=2&&!((boss.summonBits||0)&(1<<phase))){
   boss.summonBits=(boss.summonBits||0)|(1<<phase);boss.summonPending=(boss.summonPending||0)+(boss.kind==='werewolfAlpha'?(phase===3?3:2):(phase===3?4:3));
  }
  if(!boss.summonPending||alive>=160||nextId>255||tick<(boss.summonRetry||0))continue;
  boss.summonRetry=tick+12;
  for(let attempt=0;attempt<18&&boss.summonPending>0&&alive<160&&nextId<=255;attempt++){
   const k=boss.kind==='werewolfAlpha'?'werewolf':boss.kind==='rotfiend'?(nextId%3===0?'goblin':'crawler'):(nextId%2?'skeleton':'goblin');
   const stat=arenaHeavyStats(k,wave)||{kind:'goblin',hp:Math.min(420,35+(wave-1)*9),maxHp:Math.min(420,35+(wave-1)*9),moveSpeed:Math.min(145,98+(wave-1)*3.4),bodyRadius:14};
   const ang=(attempt+nextId)*2.39996323,dist=112+(attempt%4)*25,x=Math.round(boss.x+Math.cos(ang)*dist),y=Math.round(boss.y+Math.sin(ang)*dist),radius=stat.bodyRadius;
   if(!arenaAcidClear(world,x,y,x,y,radius+2)||mobs.some(m=>m.hp>0&&(m.x-x)**2+(m.y-y)**2<((m.bodyRadius||14)+radius+12)**2)||[...players.values()].some(p=>p.online&&p.hp>0&&(p.x-x)**2+(p.y-y)**2<90**2))continue;
   if(mobs.length>=160){const dead=mobs.findIndex(m=>m.hp<=0);if(dead<0)break;mobs.splice(dead,1)}
   const id=nextId++;boss.summonMax=id;boss.summonPending--;alive++;added++;
   mobs.push({...stat,id,x,y,sx:x,sy:y,prevX:x,prevY:y,vx:0,vy:0,attackAt:tick+24,attackTick:-100,hitTick:-100,targetId:boss.targetId||'',retargetAt:0,deadUntil:0});
  }
 }
 return added;
}
// END V192 Boss summons
// V192 Matriarch is triggered by party character level, not wave number.
function arenaLevelBoss(mobs,players,world,wave,tick,claimed){
 if(tick%15!==0||mobs.some(m=>m.kind==='boss'&&m.hp>0)||mobs.filter(m=>m.hp>0).length>=160)return 0;
 const living=[...players.values()].filter(p=>p.online&&!p.knocked&&!p.finalDead&&p.hp>0);
 if(!living.length)return 0;
 const maxLevel=Math.min(100,Math.max(...living.map(p=>p.level||1))),level=Array.from({length:10},(_,i)=>(i+1)*10).find(v=>v<=maxLevel&&!claimed.includes(v));
 if(!level)return 0;
 const p=living.reduce((a,b)=>(a.level||1)>=(b.level||1)?a:b),stat=arenaHeavyStats('boss',Math.max(level,wave)),radius=stat.bodyRadius;
 for(let i=0;i<56;i++){
  const a=(i+level)*2.39996323,d=480+(i%5)*45,x=Math.round(p.x+Math.cos(a)*d),y=Math.round(p.y+Math.sin(a)*d);
  if(!arenaAcidClear(world,x,y,x,y,radius+2)||living.some(q=>(q.x-x)**2+(q.y-y)**2<380**2)||mobs.some(m=>m.hp>0&&(m.x-x)**2+(m.y-y)**2<((m.bodyRadius||14)+radius+12)**2))continue;
  if(mobs.length>=160){const dead=mobs.findIndex(m=>m.hp<=0);if(dead<0)return 0;mobs.splice(dead,1)}
  mobs.push({...stat,id:256+level/10,x,y,sx:x,sy:y,prevX:x,prevY:y,vx:0,vy:0,attackAt:tick+30,attackTick:-100,hitTick:-100,targetId:p.id,retargetAt:0,deadUntil:0,heavyNext:tick+114,levelBoss:level});
  claimed.push(level);return level;
 }
 return 0;
}
// END V192 Level boss


const labDefaultCount=wave=>100+Math.max(0,wave-1)*20;
const arenaMobSpeed=(wave,id)=>Math.min(145,98+Math.max(0,wave-1)*3.4+(id%5)*4+(id%7===0?12:0));
// Matches Classic slow XP curve. Only RUN EXP is awarded: no account/paid XP.
const xpNeeded=(level)=>{let v=160;for(let n=1;n<Math.min(level,100);n++)v=Math.round(v*1.12+18);return v};
const XP_CAP=160;
const el=id=>document.getElementById(id);
let magicSupported=false,spellSlot=0,spellSeq=0,spellView=null,spellFx=[],spellSeen=new Map(),spellAim=null,spellHudAt=0,spellPendingAt=0;
function resetArenaMagic(){magicSupported=false;spellSeq=0;spellView=null;spellFx=[];spellSeen.clear();spellAim=null;spellHudAt=spellPendingAt=0;if(el('ns189Picker'))el('ns189Picker').hidden=true;if(el('ns189Magic'))el('ns189Magic').hidden=true}
function arenaMagicAvailable(){return !FORGE_SOLO_HOLD&&FORGE_STATE.phase!=='paused'&&N.phase==='running'&&(N.solo||(!N.netStalled&&magicSupported))&&N.me?.hp>0&&!N.me.knocked&&!N.paused&&el('ns158Menu')?.hidden!==false&&!LAB_PAUSE.paused&&!(N.solo?N.soloChoice||N.soloState!=='play':N.choice||N.waveState!=='play')}
function magicPoint(clientX,clientY){const r=el('ns140Canvas').getBoundingClientRect(),z=clamp(Math.max(r.width/750,r.height/760),.7,1.45);return{x:N.me.x+(clientX-r.left-r.width/2)/z,y:N.me.y+(clientY-r.top-r.height/2)/z}}
function spellTarget(slot){const s=ARENA_SPELLS[slot],p=N.me;if(s.heal)return{x:p.x,y:p.y};let best=null,dist=Math.min(250,s.range)**2;for(const m of (N.solo?N.soloMobs:N.mpMobs)){if(m.hp<=0)continue;const d=(m.x-p.x)**2+(m.y-p.y)**2;if(d<dist){best=m;dist=d}}const angle=p.facingAngle??p.attackAngle??0;return best?{x:best.x,y:best.y}:{x:p.x+Math.cos(angle)*105,y:p.y+Math.sin(angle)*105}}
// V223: bounded cosmetic events from actual HP loss, not client claims.
function arenaCombatBefore(mobs,players){
 const out=[];for(const m of mobs)if(m.hp>0)out.push([m,m.hp,0]);
 for(const p of players.values())if(p.hp>0&&p.online!==false)out.push([p,p.hp,2]);
 return out;
}
function arenaCombatEvents(old,before,tick){
 const out=(old||[]).filter(e=>Math.floor(e[0]/1024)>=tick-9);
 let seq=out.length&&Math.floor(out[out.length-1][0]/1024)===tick?out[out.length-1][0]%1024+1:0;
 for(const [p,hp,kind] of before){
  const damage=Math.round(hp-Math.max(0,p.hp));if(!(damage>0)||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
  const type=kind===2?2:p.hp>0?0:['troll','boss','rotfiend','werewolfAlpha','dragon'].includes(p.kind)?3:1;
  if(seq>=1024)break;out.push([tick*1024+seq++,Math.round(p.x),Math.round(p.y),damage,type]);
 }
 return out.slice(-48);
}

function clearArenaCombatFx(){N.combatFx=[];N.combatSeen=new Set();N.soloCombatEvents=[]}
function showArenaCombatEvents(events,now=performance.now()){
 if(!Array.isArray(events)||!N.me)return;
 const seen=N.combatSeen??=new Set(),fx=N.combatFx??=[];
 for(const e of events.slice(-48)){
  if(!Array.isArray(e)||e.length!==5||!e.every(Number.isFinite)||!Number.isSafeInteger(e[0])||e[3]<=0||e[3]>100000||e[4]<0||e[4]>3||seen.has(e[0]))continue;
  seen.add(e[0]);while(seen.size>512)seen.delete(seen.values().next().value);
  fx.push({e,at:now});if(fx.length>48)fx.shift();
  const opt={x:e[1],y:e[2],listenerX:N.me.x,listenerY:N.me.y,gain:.8};
  if(e[4]!==2)A()?.play('hit',opt);
  if(e[4]===1||e[4]===3)A()?.play(e[4]===3?'boss':'kill',opt);
 }
}
function showSoloCombatEvents(before){
 N.soloCombatEvents=arenaCombatEvents(N.soloCombatEvents,before,N.soloTick);
 showArenaCombatEvents(N.soloCombatEvents);
}
function drawArenaCombatFx(g,now,view){
 const list=N.combatFx;if(!list?.length)return;
 N.combatFx=list.filter(q=>now-q.at<600);
 for(const q of N.combatFx){
  const [id,x,y,damage,kind]=q.e;if(x<view.left-60||x>view.right+60||y<view.top-60||y>view.bottom+60)continue;
  const life=Math.max(0,1-(now-q.at)/600);g.save();g.translate(x,y);g.globalAlpha=life;
  g.fillStyle='#ffe2a1';g.font='bold 15px system-ui';g.textAlign='center';g.fillText('-'+damage,0,-15-25*(1-life));
  if(kind===1||kind===3){const p=Math.max(0,1-(now-q.at)/550);g.globalAlpha=p;g.fillStyle='#c1a1c4';for(let j=0;j<7;j++){const angle=j*6.283185307/7+id%17;g.beginPath();g.ellipse(Math.cos(angle)*25*(1-p),Math.sin(angle)*25*(1-p),Math.max(.01,7*p),Math.max(.01,6*p),0,0,6.283185307);g.fill()}}
  g.restore();
 }
}

function showArenaSpell(event){if(!Array.isArray(event)||event.length!==5||!Number.isSafeInteger(event[0])||spellSeen.has(event[0])||!ARENA_SPELLS[event[1]]||!event.slice(2).every(Number.isFinite))return;spellSeen.set(event[0],event[4]);for(const [id,t] of spellSeen)if(event[4]-t>120)spellSeen.delete(id);while(spellSeen.size>512)spellSeen.delete(spellSeen.keys().next().value);spellFx.push({event,at:performance.now()});if(spellFx.length>18)spellFx.shift();const me=N.me;if(me&&(event[2]-me.x)**2+(event[3]-me.y)**2<640**2)B().arenaSpellSound?.(ARENA_SPELLS[event[1]].id,event[2],event[3],me)}
function requestArenaSpell(slot,point){if(!arenaMagicAvailable()||!ARENA_SPELLS[slot])return false;const p=N.me,s=ARENA_SPELLS[slot],state=N.solo?arenaSpellState(p,N.soloTick):spellView;if(!state||state[0]<s.cost*10||state[2][slot]>0)return false;const q=point||spellTarget(slot);if(point&&(q.x<30||q.y<30||q.x>N.world.w-30||q.y>N.world.h-30))return false;const x=Math.round(clamp(q.x,30,N.world.w-30)),y=Math.round(clamp(q.y,30,N.world.h-30));if((x-p.x)**2+(y-p.y)**2>s.range**2)return false;if(N.solo){const combatBefore=arenaCombatBefore(N.soloMobs,N.players);const e=arenaSpellCast({p,players:N.players,mobs:N.soloMobs,world:N.world,tick:N.soloTick,cls:localArenaLook().heroClass,slot,x,y,damageRule:soloDamageRule,clearPath:N.expedition?.id?(a,b)=>arenaAcidClear(N.world,a.x,a.y,b.x,b.y,3):undefined,kill:m=>{m.deadUntil=N.soloTick+105;if(m.templePressure)return;N.soloKills++;p.kills++;spawnSoloXpCrystal(m)}});if(e){showSoloCombatEvents(combatBefore);showArenaSpell(e);spellHudAt=0;return true}return false}if(N.ws?.readyState!==1||N.ws.bufferedAmount>=4000||performance.now()-spellPendingAt<170)return false;spellPendingAt=performance.now();N.ws.send(JSON.stringify({t:'spell',seq:++spellSeq,slot,x,y,rev:N.expedition?.rev||0}));return true}
function refreshMagicHud(now){const dock=el('ns189Magic');if(!dock)return;const enabled=arenaMagicAvailable();if(dock.hidden===enabled)dock.hidden=!enabled;if(!enabled){spellAim=null;el('ns189Picker').hidden=true;return}if(now-spellHudAt<140)return;spellHudAt=now;const p=N.me,state=N.solo?arenaSpellState(p,N.soloTick):spellView;if(!state){el('ns189Cast').disabled=true;return}const s=ARENA_SPELLS[spellSlot],mana=state[0]/10,remaining=state[2][spellSlot]/30,b=el('ns189Cast');el('ns189Mana').textContent=Math.floor(mana)+' / '+state[1]+' MP';el('ns189ManaFill').style.width=Math.min(100,mana/state[1]*100)+'%';b.textContent=s.icon+' '+s.sr+(remaining>0?' · '+Math.ceil(remaining)+'s':' · '+s.cost+' MP');b.disabled=mana<s.cost||remaining>0;b.style.borderColor=s.color;const picker=el('ns189Picker');if(!picker.hidden&&picker.dataset.slot!==String(spellSlot)){picker.dataset.slot=String(spellSlot);picker.querySelectorAll('button').forEach((q,i)=>q.setAttribute('aria-pressed',String(i===spellSlot)))}}
function mountArenaMagic(root,style){style.textContent+='#ns189Magic{position:absolute;left:calc(10px + env(safe-area-inset-left));bottom:calc(12px + env(safe-area-inset-bottom));z-index:5;width:min(205px,42vw);font:700 11px system-ui;color:#e3f4ff;background:#152a35e8;border:1px solid #7196bf;border-radius:11px;padding:5px;touch-action:none}#ns189Magic[hidden],#ns189Picker[hidden]{display:none!important}#ns189Magic button{background:#243d50;color:#e8f6ff;border:1px solid #7698b8;border-radius:7px;min-height:34px;font:700 11px system-ui;touch-action:none}#ns189Magic button:disabled{opacity:.52}#ns189ManaTrack{height:5px;background:#14202f;border-radius:5px;overflow:hidden;margin:3px 0}#ns189ManaFill{height:100%;background:#58abeb}#ns189CastRow{display:flex;gap:4px}#ns189Cast{flex:1}#ns189Picker{position:absolute;bottom:100%;left:0;width:min(280px,75vw);display:grid;grid-template-columns:repeat(2,1fr);gap:4px;padding:6px;background:#142933f5;border:1px solid #83a1bc;border-radius:9px}#ns189Picker button[aria-pressed=true]{border-color:#ffe1a2;background:#3e4b5d}';const dock=document.createElement('div');dock.id='ns189Magic';dock.hidden=true;dock.innerHTML='<span id="ns189Mana">0 MP</span><div id="ns189ManaTrack"><div id="ns189ManaFill"></div></div><div id="ns189CastRow"><button id="ns189Cast" type="button" aria-label="Baci magiju">✦ Iskra</button><button id="ns189Swap" type="button" aria-label="Izaberi magiju">⇄</button></div><div id="ns189Picker" hidden></div>';root.append(dock);const picker=el('ns189Picker');for(const [i,s] of ARENA_SPELLS.entries()){const b=document.createElement('button');b.type='button';b.textContent=s.icon+' '+s.sr+' · '+s.cost+' MP';b.onclick=()=>{spellSlot=i;picker.hidden=true;spellHudAt=0;refreshMagicHud(performance.now())};picker.append(b)}el('ns189Swap').onclick=()=>{picker.hidden=!picker.hidden;spellHudAt=0;refreshMagicHud(performance.now())};const btn=el('ns189Cast');btn.addEventListener('pointerdown',e=>{if(!arenaMagicAvailable()||btn.disabled||e.button>0)return;e.preventDefault();e.stopPropagation();A()?.unlock();B().unlockSound?.();spellAim={id:e.pointerId,slot:spellSlot,x:e.clientX,y:e.clientY,moved:false,point:null};try{btn.setPointerCapture(e.pointerId)}catch{}});btn.addEventListener('pointermove',e=>{if(spellAim?.id!==e.pointerId)return;spellAim.moved=spellAim.moved||Math.hypot(e.clientX-spellAim.x,e.clientY-spellAim.y)>12;if(spellAim.moved)spellAim.point=magicPoint(e.clientX,e.clientY)});btn.addEventListener('pointerup',e=>{if(spellAim?.id!==e.pointerId)return;const a=spellAim;spellAim=null;requestArenaSpell(a.slot,a.moved?magicPoint(e.clientX,e.clientY):null)});for(const name of ['pointercancel','lostpointercapture'])btn.addEventListener(name,()=>{spellAim=null});btn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();requestArenaSpell(spellSlot)}})}
function drawArenaMagic(g,now,visible){if(spellAim?.point&&N.me){const p=spellAim.point,s=ARENA_SPELLS[spellAim.slot],valid=(p.x-N.me.x)**2+(p.y-N.me.y)**2<=s.range**2;g.save();g.strokeStyle=valid?s.color:'#f87878';g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,s.radius,0,Math.PI*2);g.stroke();g.restore()}if(!spellFx.length)return;spellFx=spellFx.filter(q=>now-q.at<720);for(const q of spellFx){const [id,slot,x,y]=q.event,s=ARENA_SPELLS[slot];if(x+s.radius<visible.left||x-s.radius>visible.right||y+s.radius<visible.top||y-s.radius>visible.bottom)continue;const life=1-clamp((now-q.at)/720,0,1);g.save();g.translate(x,y);g.globalAlpha=life;const classicDraw=B().arenaSpellDraw;if(classicDraw)classicDraw(g,{id,value:{id:s.id,radius:s.radius}},life);else{g.strokeStyle=s.color;g.lineWidth=2;g.beginPath();g.arc(0,0,s.radius*(1-life*.8),0,Math.PI*2);g.stroke()}g.restore()}}

function ui(){
 if(el('ns140Root'))return;
 const style=document.createElement('style');
 style.textContent='#ns140Root{position:fixed;inset:0;z-index:100000;background:#142c26;color:#f5e6ba;font-family:system-ui;touch-action:none}'+
 '#ns140Root[hidden]{display:none!important}#ns140Canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}'+
 '#ns140Bar{position:absolute;top:max(9px,env(safe-area-inset-top));left:9px;right:9px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#122922e9;border:1px solid #96b8a2;border-radius:10px;padding:9px;font-size:12px}'+
 '#ns140Stats{font:10px monospace;color:#b8d5c6}#ns140Close{background:#714837;color:white;border:1px solid #e9b69a;padding:7px;border-radius:7px}'+
 '#ns140Retry{background:#446447;color:#fff3d9;border:1px solid #d5bf83;border-radius:7px;padding:7px;font-weight:800}#ns140Retry[hidden]{display:none!important}'+
 '#ns140Pad{position:fixed;left:0;top:0;width:112px;height:112px;display:none;transform:translate(-50%,-50%);pointer-events:none;touch-action:none;z-index:4;border:2px solid #d9eee096;background:radial-gradient(circle,#9bccaa26,#1a413e77);border-radius:50%;box-shadow:inset 0 0 23px #061a2188}'+
 '#ns168XpHud{position:absolute;top:57px;left:12px;width:min(235px,53vw);padding:5px 8px;background:#132e30e8;border:1px solid #6cbad0a3;border-radius:10px;pointer-events:none;color:#b9e8fa;font:800 10px system-ui}#ns168XpHud[hidden]{display:none!important}#ns168XpTrack{height:7px;border-radius:8px;margin-top:4px;overflow:hidden;background:#152c3e}#ns168XpFill{height:100%;width:0;background:linear-gradient(90deg,#2388bc,#80e5ff);transition:width .12s linear}'+
 '#ns152Hud{position:absolute;right:12px;top:108px;background:#122b25de;border:1px solid #7d9c84;border-radius:11px;padding:9px 12px;text-align:right;pointer-events:none;min-width:106px}'+
 '#ns152Hud strong{font-size:14px;display:block;color:#fce7a9}#ns152Hud small{display:block;color:#c9dccc;font-size:10px}'+
 '#ns152Choice[hidden]{display:none!important}#ns152Choice{position:absolute;inset:0;background:#071c19b0;display:flex;align-items:center;justify-content:center;padding:18px;pointer-events:auto}'+
 '#ns152ChoiceCard{max-width:360px;width:100%;border:2px solid #ab9068;border-radius:14px;background:#1e352b;box-shadow:0 12px 32px #06100da0;padding:17px;text-align:center}'+
 '#ns152ChoiceCard h3{font-size:17px;margin:6px 0;color:#ffe0a0}#ns152ChoiceCard p{font-size:13px;color:#e5dfce;line-height:1.4}'+
 '#ns152Choices{display:grid;gap:9px;margin:12px 0}#ns152Choices button{padding:11px;border:1px solid #a9ae88;background:#38594b;color:#fff7d9;border-radius:9px;font-weight:800}'+
 '#ns152Choices button[hidden]{display:none}#ns152Timer{font-weight:900;color:#f6dc94;font-size:18px}'+
 // V243 thumb-safe shared revive HUD: percentage sits above the finger, never selectable.
 '#ns243ReviveDock{position:absolute;z-index:7;right:calc(12px + env(safe-area-inset-right));bottom:calc(132px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:10px;max-width:65vw;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#ns243ReviveDock *{user-select:none!important;-webkit-user-select:none!important;-webkit-touch-callout:none!important}'+
 '#ns243ReviveProgress{--revive-arc:0deg;display:flex;align-items:center;justify-content:center;gap:8px;min-width:108px;min-height:38px;padding:5px 10px;border:1px solid #d7d39a;border-radius:12px;background:#172e2cf5;color:#ffe7ab;font:900 16px system-ui;font-variant-numeric:tabular-nums;pointer-events:none;box-shadow:0 4px 14px #0009}#ns243ReviveProgress[hidden]{display:none!important}#ns243ReviveProgress .ring{width:22px;height:22px;flex:none;display:grid;place-items:center;border-radius:50%;background:conic-gradient(#b7efa7 var(--revive-arc),#56665d var(--revive-arc))}#ns243ReviveProgress .ring:after{content:"✚";width:15px;height:15px;display:grid;place-items:center;border-radius:50%;background:#203c34;color:#e8f9ce;font:900 11px system-ui}'+
 '#ns190Revive{position:relative;max-width:65vw;padding:12px 16px;background:#23594a;color:#fff;border:2px solid #b5e5ba;border-radius:11px;touch-action:none;font-weight:800;pointer-events:auto;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}#ns190Revive.holding{border-color:#f3d789;box-shadow:0 0 0 2px #9ac88b77}#ns190Revive[hidden]{display:none!important}'+
 '#ns152Hurt{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 50%,transparent 43%,#d5202970 100%);z-index:3}'+
 '#ns152Music,#ns152Sound{padding:5px;background:#304d40;border:1px solid #a4bb9b;color:#fff6d7;border-radius:7px}'+
 '#ns155Presence{position:absolute;left:10px;right:10px;top:clamp(95px,17vh,160px);display:flex;gap:6px;flex-wrap:wrap;z-index:2;pointer-events:none}'+
 '#ns155Presence:empty{display:none}#ns155Presence span{font:600 11px system-ui;color:#e6e8d5;background:#283d38db;border:1px solid #65766a;border-radius:10px;padding:3px 8px}'+
 '#ns155Presence .disconnected{color:#ffcfbd;border-color:#b66d55}'+
 '#ns155Presence .background{color:#dfd9af}'+
 '#ns157Events{position:absolute;top:clamp(140px,22vh,200px);left:10px;max-width:75vw;display:grid;gap:5px;z-index:5;pointer-events:none}'+
 '#ns157Events:empty{display:none}#ns157Events .event{font:600 12px system-ui;color:#ffebbe;background:#132d25e8;border-left:3px solid #94b38b;border-radius:7px;padding:7px 10px;max-width:320px}'+
 '#ns157Pause{padding:5px 9px;background:#395349;color:#fff4d0;border:1px solid #a4bb9b;border-radius:7px;font-weight:800}'+
 '#ns157PauseOverlay[hidden]{display:none!important}#ns157PauseOverlay{position:absolute;inset:0;z-index:14;background:#061710c9;display:flex;align-items:center;justify-content:center;padding:18px}'+
 '#ns157PauseCard{max-width:340px;width:100%;border:1px solid #c7b482;border-radius:14px;padding:18px;background:#1e382e;text-align:center}'+
 '#ns157PauseCard h2{margin:0 0 8px;font:800 22px system-ui;color:#f9e6b0}#ns157PauseCard p{font:13px/1.45 system-ui;color:#d2dfd0}'+
 '#ns157PauseCard button{display:block;width:100%;margin-top:12px;padding:12px;background:#426a56;color:white;border:1px solid #a9bf9d;border-radius:10px;font-weight:800}'+
 '#ns157PauseLeave{background:#6c473c!important}'+
 '#ns158MenuBtn{position:absolute;z-index:10;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));width:84px;height:44px;box-sizing:border-box;touch-action:manipulation;background:#42634e;border:1px solid #a6c5a2;color:#fff5ce;border-radius:8px;padding:7px 12px;font-weight:900;white-space:nowrap;min-height:36px}'+
 '#ns158Menu[hidden]{display:none!important}#ns158Menu{position:absolute;z-index:13;right:calc(12px + env(safe-area-inset-right));bottom:calc(64px + env(safe-area-inset-bottom));display:grid;gap:7px;width:min(250px,calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right)));padding:12px;background:#142f28f5;border:1px solid #abc39d;border-radius:13px;box-shadow:0 12px 30px #0009}'+
 '#ns158Menu button{padding:11px;border-radius:9px;border:1px solid #8da993;background:#2b4b3e;color:#fff4ce;text-align:left;font-weight:800;min-height:42px}#ns158Menu .danger{background:#6c453b;border-color:#c88d79}'+
 '#ns158Menu p{font:11px/1.4 system-ui;color:#c3d4ca;margin:2px 0 1px}'+
 '#ns192Dodge{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(64px + env(safe-area-inset-bottom));width:74px;height:58px;border-radius:16px;background:#284d46e8;border:1px solid #abc6a6;color:#fff0c9;font:bold 12px system-ui;z-index:6;touch-action:none}#ns192Dodge:disabled{opacity:.55}#ns192Dodge[hidden]{display:none}'+
 '#ns192MapBtn{position:absolute;right:12px;top:172px;z-index:5;width:90px;height:93px;padding:3px;background:#112b25e8;border:1px solid #8da891;border-radius:8px;color:#fff3cb;font:bold 9px system-ui;touch-action:none}#ns192Mini{width:78px;height:72px;display:block;margin:auto}#ns192MapPanel{position:absolute;inset:0;z-index:12;background:#071812eF;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:7px}#ns192MapPanel[hidden]{display:none!important}#ns192BigMap{width:min(78vw,75dvh);height:min(78vw,75dvh);border:1px solid #94b594;image-rendering:auto}#ns192MapClose{padding:8px 24px;border-radius:8px;border:1px solid #a9c4a4;background:#345d4b;color:white;font-weight:bold}'+
 '#ns192Swap{position:absolute;right:calc(96px + env(safe-area-inset-right));bottom:calc(70px + env(safe-area-inset-bottom));z-index:6;min-height:43px;max-width:132px;background:#294b39e8;border:1px solid #c6b98c;color:#ffeac0;border-radius:9px;font:bold 10px system-ui}#ns192Swap[hidden]{display:none}'+
 '#ns192SOS,#ns192Loot{position:absolute;z-index:8;border:1px solid #bea970;border-radius:9px;background:#503729ee;color:#fff4d1;padding:9px 14px;font:bold 11px system-ui;max-width:72vw}#ns192SOS{left:50%;bottom:25%;transform:translateX(-50%);background:#943f39ee}#ns192Loot{left:50%;bottom:88px;transform:translateX(-50%);white-space:pre-line;text-align:center}#ns192SOS[hidden],#ns192Loot[hidden]{display:none}#ns192Loot{width:min(248px,72vw);max-height:31dvh;overflow-y:auto;box-sizing:border-box;background:#142a27f2;border-color:#cfb875;box-shadow:0 5px 16px #0009;touch-action:manipulation;white-space:normal;padding:8px 10px}#ns192Loot .ns251LootTitle{display:block;font-weight:900;font-size:12px;color:#ffe5a5;margin-bottom:4px}#ns192Loot .ns251LootOld{display:block;font-size:9px;color:#b4cac3;margin-bottom:3px}#ns192Loot .ns251Stats{display:grid;grid-template-columns:1fr 1fr;gap:3px 5px;font-size:10px;line-height:1.35}#ns192Loot .ns251Up{color:#92f2a5}#ns192Loot .ns251Down{color:#ff9999}#ns192Loot .ns251Same{color:#becbc5}#ns192Loot:disabled{opacity:.96;border-color:#819b88;cursor:default}'+
 '#ns160Open{background:#315b53!important;border-color:#c9d099!important}'+
 '#ns158Menu{box-sizing:border-box;max-height:calc(100dvh - 76px - env(safe-area-inset-top) - env(safe-area-inset-bottom));overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}'+
 '#ns163VoiceSettings{display:grid;gap:6px;border:1px solid #5e9d82;padding:8px;border-radius:9px;background:#183b33}'+
 '#ns163VoiceSettings strong{font:800 11px system-ui;color:#c9efcc}'+
 '#ns163VoiceSettings p{margin:0;font:10px/1.3 system-ui;color:#c8dbce}'+
 '#ns163VoiceMic{touch-action:none;user-select:none;-webkit-user-select:none;background:#275a45!important}'+
 '#ns163VoiceMode{font-size:11px}'+
 '#ns140Root #ns159Voice,body:has(#ns140Root:not([hidden])) #ns159Voice{display:none!important}'+
 '#ns228Spectate{position:absolute;z-index:7;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(290px,58vw);padding:7px;background:#17352fee;border:1px solid #91ac96;border-radius:10px;text-align:center;color:#f5e3ba;font:700 12px system-ui}#ns228Spectate[hidden]{display:none!important}#ns228Spectate div{display:flex;gap:4px;margin-top:5px}#ns228Spectate button{flex:1;min-height:38px;padding:4px;background:#29453e;color:#fff0cb;border:1px solid #87a596;border-radius:7px;font-weight:700;touch-action:manipulation}'+
 '#ns140Root:has(#ns158Menu:not([hidden])) #ns159Voice{visibility:hidden}#ns140Root:has(#ns152Choice:not([hidden])) #ns158MenuBtn,#ns140Root:has(#ns192MapPanel:not([hidden])) #ns158MenuBtn{visibility:hidden}'+
 '@media(max-width:780px){#ns140Bar{flex-wrap:nowrap;min-height:47px;padding:5px 8px}#ns140Status{font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1}#ns140Stats{max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:0}#ns152Music,#ns152Sound,#ns157Pause,#ns140Close{display:none}}'+
 '#ns140Pad.active{display:block}'+
 '#ns140Knob{position:absolute;left:27px;top:27px;width:54px;height:54px;border:2px solid #c3e2d1b8;background:radial-gradient(circle at 34% 27%,#c1e4cfb5,#547c77bd);border-radius:50%;box-shadow:0 4px 11px #081c1a9a;will-change:transform}'+
 '';
 const root=document.createElement('section');root.id='ns140Root';root.hidden=true;
 root.innerHTML='<canvas id="ns140Canvas"></canvas><div id="ns140Bar"><b id="ns140Status">V168 NOVA ZONA</b><span id="ns140Stats"></span><button type="button" id="ns152Music" title="Muzika">♫</button><button type="button" id="ns152Sound" title="Efekti">🔊</button><button type="button" id="ns157Pause" aria-label="Pauza">⏸</button><button type="button" id="ns140Retry" hidden>↻ POKUŠAJ PONOVO</button><button type="button" id="ns140Close">← LOBBY</button></div><button type="button" id="ns158MenuBtn" aria-controls="ns158Menu" aria-expanded="false">☰ MENI</button>'+
 '<div id="ns158Menu" hidden role="group" aria-label="Meni tokom igre"><button id="ns158MenuPause" type="button">⏸ PAUZIRAJ</button><button id="ns265SaveExit" type="button">💾 SAVE & EXIT · GLASANJE</button><button id="ns267SaveExitNo" type="button" hidden>✕ PROTIV SAVE & EXIT</button><button id="ns265Invite" type="button">🔗 POZOVI U OVAJ RUN</button><button id="ns265OpenMp" type="button">⌁ OTVORI MULTIPLAYER</button><button id="ns229VoteNo" type="button" hidden>✕ PROTIV PAUZE</button><button id="ns158MenuMusic" type="button">♫ MUZIKA</button><button id="ns158MenuSound" type="button">🔊 EFEKTI</button><div id="ns163VoiceSettings"><strong>🎙 GLASOVNI CHAT · MULTIPLAYER</strong><button id="ns163VoiceMode" type="button">🎙 REŽIM: PTT · DRŽI</button><button id="ns163VoiceMic" type="button">🎙 DRŽI DA PRIČAŠ</button><button id="ns163VoiceOff" type="button">🔇 UGASI MIKROFON</button><p id="ns163VoiceHint">Drži dugme ili V · pusti da se utiša. Zvučnik je iznad heroja.</p></div><button id="ns160Open" type="button">🛠 SANDBOX / TEST LAB</button><button id="ns158MenuLeave" class="danger" type="button">← NAPUSTI PARTIJU</button><p>U MP igra teče dok svi povezani igrači ne izglasaju pauzu. Samo host uređuje Sandbox.</p></div>'+
 '<div id="ns155Presence" aria-live="polite"></div><div id="ns157Events" aria-live="polite"></div><div id="ns168XpHud" role="status" aria-label="EXP napredak" hidden><span id="ns168XpText">NIVO 1 · EXP 0/160</span><div id="ns168XpTrack"><div id="ns168XpFill"></div></div></div><div id="ns152Hud"><strong id="ns152Wave">TALAS 1</strong><small id="ns152Remaining">GOBLINI</small></div>'+
 '<button id="ns192MapBtn" type="button" aria-label="Otvori mapu"><canvas id="ns192Mini" width="96" height="96"></canvas>MAPA</button><div id="ns192MapPanel" hidden><canvas id="ns192BigMap" width="420" height="420"></canvas><span style="color:#dbe5cf;font:12px system-ui">Plavo: ti · zeleno: tim · žuto: sanduk · ljubičasto: lokacije · klik: oznaka za tim</span><button type="button" id="ns192MapClose">ZATVORI MAPU</button></div>'+
 '<button id="ns192SOS" type="button" hidden>⚑ POŠALJI SOS</button><button id="ns192Loot" type="button" hidden>UZMI ORUŽJE</button>'+
 '<button id="ns192Swap" type="button" hidden>⇄ ORUŽJE</button>'+
 '<button id="ns192Dodge" type="button" hidden>DODGE</button>'+
 '<div id="ns243ReviveDock"><div id="ns243ReviveProgress" aria-hidden="true" hidden><span class="ring"></span><strong id="ns243RevivePercent">0%</strong></div><button id="ns190Revive" type="button" aria-label="Drži da oživiš saigrača" hidden>✚ DRŽI ZA REVIVE</button></div><section id="ns228Spectate" hidden><span id="ns228WatchLabel">POSMATRAŠ</span><div><button id="ns228Prev" type="button" aria-label="Prethodni igrač">◀</button><button id="ns228Self" type="button">MOJ HEROJ</button><button id="ns228Next" type="button" aria-label="Sledeći igrač">▶</button></div></section>'+
 '<div id="ns152Hurt" aria-hidden="true"></div>'+
 '<div id="ns157PauseOverlay" hidden><div id="ns157PauseCard"><h2>⏸ PAUZA</h2><p id="ns157PauseText">Solo je zaustavljen. Pritisni NASTAVI kada želiš.</p><button type="button" id="ns157Resume">▶ NASTAVI</button><button type="button" id="ns157PauseLeave">← NAPUSTI PARTIJU</button></div></div>'+
 '<div id="ns140Pad" aria-hidden="true"><span id="ns140Knob"></span></div>'+
 '<div id="ns152Choice" hidden><div id="ns152ChoiceCard"><h3 id="ns152ChoiceTitle">OTVOREN SANDUK</h3><p id="ns152ChoiceText"></p><div id="ns152Choices"><button data-pick="edge">⚔ OŠTRIJA OŠTRICA · +20% ŠTETE</button><button data-pick="heart">♥ ČUVAROVO SRCE · +25 HP</button><button data-pick="boots">➤ BRŽE ČIZME · +10% BRZINE</button></div><span id="ns152Timer">7 s</span></div></div>';
 document.body.append(style,root);mountArenaMagic(root,style);mountArenaRun(root,style);mountCompactArenaHud(root,style);const eb=document.createElement('button');eb.id='ns196Exp';eb.type='button';eb.hidden=true;eb.style.cssText='position:absolute;z-index:8;left:50%;bottom:75px;transform:translateX(-50%);background:#18352f;color:#ffe9b7;border:1px solid #9dc9ae;border-radius:8px;padding:9px;font:bold 12px system-ui';root.append(eb);
 el('ns192SOS').onclick=()=>{if(N.sosSupported&&N.me?.knocked&&!N.me.sosUsed&&N.ws?.readyState===1){N.ws.send(JSON.stringify({t:'sos',rev:N.expedition?.rev||0}));el('ns192SOS').disabled=true}};el('ns192Loot').onclick=()=>requestArenaLoot();el('ns192Swap').onclick=()=>requestArenaSwap();el('ns192MapBtn').onclick=()=>setArenaMap(true);el('ns192MapClose').onclick=()=>setArenaMap(false);el('ns192BigMap').onclick=e=>requestMapPing(e);
 el('ns192Dodge').addEventListener('pointerdown',e=>{e.preventDefault();requestArenaDodge()});
 el('ns228Prev').onclick=()=>cycleArenaSpectate(-1);el('ns228Next').onclick=()=>cycleArenaSpectate(1);el('ns228Self').onclick=()=>{N.watchId=N.id;refreshArenaSpectate()};
 const reviveButton=el('ns190Revive');
 reviveButton.addEventListener('contextmenu',e=>e.preventDefault());
 reviveButton.addEventListener('pointerdown',e=>{const target=nearArenaRevive();if(!target||arenaRevivePointer!==null)return;e.preventDefault();arenaRevivePointer=e.pointerId;N.reviveHeld=target.id;N.reviveAt=0;try{reviveButton.setPointerCapture(e.pointerId)}catch{}});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])reviveButton.addEventListener(type,e=>{if(e.pointerId!==arenaRevivePointer)return;releaseArenaRevive()});
 window.addEventListener('blur',releaseArenaRevive);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseArenaRevive()});
 // Lazy-load independent voice client only when entering New Zone.
 if(!window.NS159_VOICE&&!document.getElementById('ns159VoiceScript')){
  const voiceScript=document.createElement('script');voiceScript.id='ns159VoiceScript';
  voiceScript.src='./v159-voice.js?v=249&release=266';voiceScript.async=true;
  document.head.append(voiceScript);
 }
 el('ns140Close').onclick=()=>stop(true);
 el('ns157Pause').onclick=()=>toggleArenaPause();
 el('ns157Resume').onclick=()=>toggleArenaPause(false);
 el('ns157PauseLeave').onclick=()=>stop(true);
 const menuButton=el('ns158MenuBtn'),menuPanel=el('ns158Menu');
 menuButton.onclick=()=>{
  if(window.NS160_LAB?.active)window.NS160_LAB.close();
  const opening=menuPanel.hidden;
  el('ns265SaveExit').hidden=N.solo;el('ns265Invite').hidden=N.solo;el('ns267SaveExitNo').hidden=N.solo||!N.ns267SaveBallot;
  const openMp=el('ns265OpenMp'),onlineCode=B().NET?.role==='host'&&B().NET?.phase==='lobby'?B().NET.code:'';
  openMp.hidden=!N.solo||N.phase!=='running';
  openMp.textContent=onlineCode?'✓ MP OTVOREN · '+onlineCode+' · KOPIRAJ POZIV':'⌁ OTVORI MULTIPLAYER';
  if(opening&&N.solo&&!N.paused){
   toggleArenaPause(true);LAB_AUTO_PAUSE=true;
  }else if(!opening&&LAB_AUTO_PAUSE){
   closeArenaMenu();return;
  }
  menuPanel.hidden=!opening;
  menuButton.setAttribute('aria-expanded',String(opening));
  if(opening&&el('ns157PauseOverlay'))el('ns157PauseOverlay').hidden=true;
  refreshArenaPauseVote();
  refreshVoiceMenu();
 };
 el('ns229VoteNo').onclick=()=>{if(!N.solo&&N.ws?.readyState===1)N.ws.send(JSON.stringify({t:'pauseVote',vote:false}));closeArenaMenu()};
 el('ns158MenuPause').onclick=()=>{
  if(N.solo){closeArenaMenu();if(N.paused)toggleArenaPause(false)}
  else {requestArenaTeamPause();closeArenaMenu()}
 };
 if(window.NS179_DIAGNOSTICS?.allowed()){
  const diag=document.createElement('button');diag.type='button';diag.textContent='⚙ DEVELOPER DIAGNOSTICS';diag.onclick=()=>window.NS179_DIAGNOSTICS?.open();el('ns158Menu').insertBefore(diag,el('ns158MenuLeave'));
 }
 el('ns160Open').onclick=()=>openSandbox();
 el('ns265SaveExit').onclick=()=>{if(!N.solo&&N.ws?.readyState===1){
  N.ws.send(JSON.stringify({t:'saveExitVote',yes:true}));closeArenaMenu(false);
  B().toast?.('ZAHTEV ZA SAVE & EXIT POSLAT');
 }};
 el('ns267SaveExitNo').onclick=()=>{if(!N.solo&&N.ws?.readyState===1){N.ws.send(JSON.stringify({t:'saveExitVote',yes:false}));closeArenaMenu(false)}};
 el('ns265Invite').onclick=()=>{closeArenaMenu(false);void ns265InviteMp()};
 el('ns265OpenMp').onclick=()=>{
  if(!N.solo||N.phase!=='running')return;
  const code=B().NET?.role==='host'&&B().NET?.phase==='lobby'?B().NET.code:'';
  if(code){
   const link=new URL(location.href);link.search='';link.hash='';link.searchParams.set('join',code);
   if(navigator.clipboard?.writeText)void navigator.clipboard.writeText(link.toString())
    .then(()=>B().toast?.('MP POZIV KOPIRAN · '+code))
    .catch(()=>window.prompt?.('MP poziv · pošalji prijateljima',link.toString()));
   else window.prompt?.('MP poziv · pošalji prijateljima',link.toString());
   closeArenaMenu();return;
  }
  if(window.NS252_SOLO_SHARE?.open?.())closeArenaMenu();
 };
 el('ns158MenuLeave').onclick=()=>{closeArenaMenu();stop(true)};
 const musicButton=el('ns152Music'),soundButton=el('ns152Sound');
 function refreshAudioButtons(){
  musicButton.textContent=A()?.music?'♫':'♫̸';
  soundButton.textContent=A()?.sound?'🔊':'🔇';
  musicButton.setAttribute('aria-label',A()?.music?'Isključi muziku':'Uključi muziku');
  soundButton.setAttribute('aria-label',A()?.sound?'Isključi efekte':'Uključi efekte');
  el('ns158MenuMusic').textContent=A()?.music?'♫ ISKLJUČI MUZIKU':'♫ UKLJUČI MUZIKU';
  el('ns158MenuSound').textContent=A()?.sound?'🔊 ISKLJUČI EFEKTE':'🔇 UKLJUČI EFEKTE';
 }
 musicButton.onclick=()=>{A()?.unlock();A()?.set('music',!A()?.music);refreshAudioButtons()};
 soundButton.onclick=()=>{A()?.unlock();A()?.set('sound',!A()?.sound);refreshAudioButtons()};
 el('ns158MenuMusic').onclick=()=>{A()?.unlock();A()?.set('music',!A()?.music);refreshAudioButtons()};
 el('ns158MenuSound').onclick=()=>{A()?.unlock();A()?.set('sound',!A()?.sound);refreshAudioButtons()};
 refreshAudioButtons();
 const pttMode=el('ns163VoiceMode'),pttMic=el('ns163VoiceMic'),pttOff=el('ns163VoiceOff');
 function refreshVoiceMenu(){
  const voice=window.NS159_VOICE,disabled=N.solo||N.phase==='idle';
  const kind=voice?.mode||'ptt';
  pttMode.textContent=kind==='ptt'?'🎙 REŽIM: PTT · DRŽI':'🎙 REŽIM: TOGGLE · KLIK';
  pttMode.disabled=disabled||!voice;
  pttMic.textContent=kind==='ptt'?(voice?.transmitting?'🟢 GOVORIŠ — PUSTI':'🎙 DRŽI DA PRIČAŠ (V)'):
   (voice?.microphoneOn?'🎙 UGASI MIC':'🎙 UKLJUČI MIC');
  pttMic.disabled=disabled||!voice?.connected;
  pttOff.disabled=disabled||!voice?.microphoneOn;
  el('ns163VoiceHint').textContent=disabled?'Glasovni chat radi u multiplayer Novoj Zoni.':
   !voice?.connected?'Povezujem glasovni server…':
   kind==='ptt'?'Drži na telefonu ili slovo V na PC-ju. Ikonica iznad glave svetli dok govoriš.':
   'Jedan klik uključi mikrofon, sledeći ga isključi. Zvučnik je iznad heroja.';
 }
 pttMode.onclick=()=>{
  const voice=window.NS159_VOICE;if(!voice)return;
  voice.setMode(voice.mode==='ptt'?'toggle':'ptt');refreshVoiceMenu();
 };
 pttOff.onclick=()=>{window.NS159_VOICE?.disableMic();refreshVoiceMenu()};
 window.NS159_VOICE?.bindControl(pttMic);
 window.addEventListener('ns159VoiceReady',()=>{window.NS159_VOICE?.bindControl(pttMic);refreshVoiceMenu()});
 window.addEventListener('nsVoiceChanged',refreshVoiceMenu);
 refreshVoiceMenu();
 for(const btn of root.querySelectorAll('[data-pick]')){
  btn.onclick=()=>{
   A()?.unlock();
   const option=btn.dataset.pick;
   if(N.solo){resolveSoloChest(option);return}
   if(N.choice?.owner!==N.id||N.ws?.readyState!==1)return;
   N.ws.send(JSON.stringify({t:'chestPick',option,seq:N.choice.seq,rev:N.expedition?.rev||0}));
   btn.disabled=true;
  };
 }
 el('ns140Retry').onclick=()=>{
  if(B().NET?.role!=='host'||B().NET?.phase!=='lobby')return;
  stop();B().startLobbyMatch?.(); // retry SAME new arena, never legacy
 };
 // Same free-position pointer joystick as the normal game: it appears
 // where the player touches the arena, not in a fixed bottom-left spot.
 const pad=el('ns140Pad'),knob=el('ns140Knob'),canvas=el('ns140Canvas');
 const moveStick=e=>{
  const dx=e.clientX-N.stick.startX,dy=e.clientY-N.stick.startY,dist=Math.hypot(dx,dy);
  if(dist<N.stick.deadZone){N.stick.x=N.stick.y=0}
  else{
   const power=Math.min(1,(dist-N.stick.deadZone)/(N.stick.radius-N.stick.deadZone));
   N.stick.x=dx/dist*power;N.stick.y=dy/dist*power;
  }
  knob.style.transform='translate('+(N.stick.x*39).toFixed(1)+'px,'+(N.stick.y*39).toFixed(1)+'px)';
 };
 canvas.addEventListener('pointerdown',e=>{
  if(!el('ns158Menu')?.hidden){closeArenaMenu();return}
  if(N.phase!=='running'||N.paused||N.stick.ptr!==null)return;
  if(e.pointerType==='mouse')return; // Desktop steers with WASD; auto-attack never needs clicks.
  e.preventDefault();A()?.unlock();N.stick.ptr=e.pointerId;
  N.stick.startX=e.clientX;N.stick.startY=e.clientY;
  pad.style.left=e.clientX+'px';pad.style.top=e.clientY+'px';
  pad.classList.add('active');knob.style.transform='translate(0px,0px)';
  try{canvas.setPointerCapture(e.pointerId)}catch{}
 });
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===N.stick.ptr){e.preventDefault();moveStick(e)}
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])
  canvas.addEventListener(type,e=>{if(e.pointerId===N.stick.ptr)resetStick()});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   resetRenderSamples();N.keys.clear();resetStick();N.delta={x:0,y:0};
   if(!N.solo&&N.ws?.readyState===1)try{N.ws.send(JSON.stringify({t:'presence',state:'background'}))}catch{}
   return;
  }
  N.keys.clear();resetStick();resetRenderSamples();
  if(!N.solo&&N.ws?.readyState===1)try{N.ws.send(JSON.stringify({t:'presence',state:'active'}))}catch{}
  if(N.phase==='reconnecting'&&N.match&&N.ticket){
   if(N.retryTimer){clearTimeout(N.retryTimer);N.retryTimer=null}
   if(!N.ws){if(N.lostSince&&Date.now()-N.lostSince>=120000){N.phase='error';status('ISTEKAO ROK ZA POVRATAK · LOBBY')}else connect(N.match,N.id,N.ticket,true)}
  }
 });
 window.addEventListener('keydown',e=>{
  if(N.phase!=='running'||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;
  const k=e.key.toLowerCase();
  if(k==='escape'&&!el('ns192MapPanel').hidden){e.preventDefault();setArenaMap(false);return}
  if(k==='escape'&&!el('ns158Menu')?.hidden){e.preventDefault();closeArenaMenu();return}
  if((k==='escape'||k==='p')&&!e.repeat){e.preventDefault();e.stopImmediatePropagation?.();toggleArenaPause();return}
  if(k==='q'&&!e.repeat){e.preventDefault();requestArenaSwap();return}
  if(k==='m'&&!e.repeat){e.preventDefault();setArenaMap(el('ns192MapPanel').hidden);return}
  if(N.paused)return;
  if(k===' '||k==='shift'||k==='k'){e.preventDefault();if(!e.repeat)requestArenaDodge();return}
  if(/^[1-8]$/.test(k)){e.preventDefault();if(!e.repeat){spellSlot=Number(k)-1;spellHudAt=0;requestArenaSpell(spellSlot)}return}
  A()?.unlock();N.keys.add(k);if(k.startsWith('arrow'))e.preventDefault();
 });
 window.addEventListener('keyup',e=>N.keys.delete(e.key.toLowerCase()));
 window.addEventListener('blur',()=>{N.keys.clear();resetStick()});
}
function sandboxState(){
 const t=N.solo?LAB:LAB_REMOTE||{},mobs=N.solo?N.soloMobs:N.mpMobs;
 return {wave:N.solo?N.soloWave:N.wave,defaultCount:labDefaultCount(N.solo?N.soloWave:N.wave),
  alive:mobs.filter(m=>m.hp>0).length,total:mobs.length,trollAlive:mobs.some(m=>m.kind==='troll'&&m.hp>0),enabled:!!t.enabled,
  freezeAI:!!t.freezeAI,godMode:!!t.godMode,customCount:t.customCount??null,
  allies:t.allies||[],props:t.props||[],globalPaused:N.solo?N.paused:LAB_PAUSE.paused,
  votes:LAB_PAUSE.votes,needed:LAB_PAUSE.needed,damage:N.me?.damage||22,
  weapon:LAB_WEAPON||localArenaLook().weapon||'sword',
  skin:localArenaLook().skin,visualSize:localArenaLook().visualSize,
  heroClass:localArenaLook().heroClass,bodyStyle:localArenaLook().bodyStyle,
  bossAvailable:N.solo||LAB_SERVER_BUILD>=162,rosterAvailable:N.solo||N.rosterSupported};
}
function openSandbox(){
 if(N.phase!=='running')return;
 const activate=()=>{
  if(!window.NS160_LAB){announceArena('Sandbox modul nije dostupan');return}
  if(N.solo){N.soloRewardBlocked=true;if(N.explore)N.explore.invalid=true}
  closeArenaMenu(false);
  // MENU initially pauses SOLO; entering Test Lab resumes to allow live movement.
  if(N.solo&&N.paused)toggleArenaPause(false);
  LAB_AUTO_PAUSE=false;
  if(el('ns157PauseOverlay'))el('ns157PauseOverlay').hidden=true;
  window.NS160_LAB.open({
   solo:N.solo,host:N.solo||(N.id==='p1'&&LAB_SUPPORTED),
   getState:sandboxState,
   command:packet=>{
    if(N.solo){soloLabAction(packet);return}
    if(LAB_SUPPORTED&&N.id==='p1'&&N.ws?.readyState===1&&N.ws.bufferedAmount<8000){
     if(packet.action==='weapon'&&LAB_WEAPONS.has(packet.value))LAB_WEAPON=packet.value;
     if(packet.action==='heroLook'&&packet.look)LAB_LOOK={...(LAB_LOOK||{}),...packet.look};
     if(packet.action==='resetLab'||packet.action==='undo'){LAB_LOOK=null;LAB_WEAPON=null}
     N.ws.send(JSON.stringify({t:'lab',...packet}));
    }else announceArena('Sandbox zahteva server V160; promena nije poslata');
   },
   vote:()=>{if(LAB_SUPPORTED&&N.ws?.readyState===1)N.ws.send(JSON.stringify({t:'pauseVote',vote:true}));else announceArena('Pauza zahteva server V160')},
   resumeAll:()=>{if(LAB_SUPPORTED&&N.ws?.readyState===1)N.ws.send(JSON.stringify({t:'globalResume'}))},
   onClose:()=>{
    // Closing the Lab returns to live gameplay; MENU still pauses on click.
    if(N.phase==='running')closeArenaMenu(false);
   }
  });
  if(!N.solo&&!LAB_SUPPORTED)announceArena('Čeka se objava V160 servera; izmene nisu dostupne');
 };
 if(window.NS160_LAB){activate();return}
 let script=el('ns160LabScript');
 if(!script){
  script=document.createElement('script');script.id='ns160LabScript';
  script.src='./v162-sandbox.js?v=162&release=190';script.async=true;
  document.head.append(script);
 }
 script.addEventListener('load',activate,{once:true});
 script.addEventListener('error',()=>announceArena('Sandbox modul nije učitan'),{once:true});
}
function closeArenaMenu(resumeAuto=true){
 if(el('ns158Menu'))el('ns158Menu').hidden=true;
 el('ns158MenuBtn')?.setAttribute('aria-expanded','false');
 const auto=LAB_AUTO_PAUSE;LAB_AUTO_PAUSE=false;
 if(auto&&resumeAuto&&N.solo&&N.phase==='running'&&N.paused)toggleArenaPause(false);
 else if(el('ns157PauseOverlay')&&!window.NS160_LAB?.active)
  el('ns157PauseOverlay').hidden=!(N.solo?N.paused:LAB_PAUSE.paused);
}
function announceArena(message){
 const container=el('ns157Events');if(!container||!message)return;
 const chip=document.createElement('span');chip.className='event';
 chip.textContent=String(message).slice(0,110);container.append(chip);
 while(container.children.length>2)container.firstElementChild?.remove();
 setTimeout(()=>chip.remove(),3600);
}
function refreshArenaPauseVote(){
 const button=el('ns158MenuPause'),no=el('ns229VoteNo'),overlay=el('ns157PauseOverlay');
 if(button){button.textContent=N.solo?'▶ NASTAVI':LAB_PAUSE.paused?'▶ NASTAVI SVIMA':LAB_PAUSE.expires?'🗳 GLASAJ ZA PAUZU · '+LAB_PAUSE.votes.length+'/'+LAB_PAUSE.needed:'🗳 GLASAJ ZA PAUZU';button.disabled=!N.solo&&!LAB_PAUSE.paused&&LAB_PAUSE.votes.includes(N.id)}
 if(no)no.hidden=N.solo||LAB_PAUSE.paused||!LAB_PAUSE.expires;
 if(N.solo||N.phase!=='running')return;
 if(overlay)overlay.hidden=!LAB_PAUSE.paused||!el('ns158Menu')?.hidden||!!window.NS160_LAB?.active;
 if(el('ns157PauseText'))el('ns157PauseText').textContent='TIMSKA PAUZA · izglasana jednoglasno. Pritisni NASTAVI za nastavak.';
 if(el('ns157Pause'))el('ns157Pause').textContent=LAB_PAUSE.paused?'▶':'⏸';
}
function requestArenaTeamPause(){
 if(N.solo||N.phase!=='running'||document.hidden)return false;
 if(!LAB_SUPPORTED||N.ws?.readyState!==1){announceArena('Glasanje trenutno nije dostupno');return false}
 if(!LAB_PAUSE.paused&&LAB_PAUSE.votes.includes(N.id))return false;
 N.ws.send(JSON.stringify({t:LAB_PAUSE.paused?'globalResume':'pauseVote',vote:true}));return true;
}
function toggleArenaPause(force){
 if(N.phase!=='running')return false;
 if(!N.solo)return requestArenaTeamPause();
 const paused=typeof force==='boolean'?force:!N.paused;
 if(N.paused===paused)return paused;
 if(N.solo&&N.paused&&!paused){
  const spent=Date.now()-(N.pausedAt||Date.now());
  if(N.soloChoice)N.soloChoice.until+=spent;
  if(N.soloState==='between')N.soloBetweenUntil+=spent;
 }
 // Keep isolated pause tests independent of menu-UI helpers.
 closeArenaMenu(false);
 N.paused=paused;N.pausedAt=paused?Date.now():0;N.delta={x:0,y:0};N.pending.length=0;
 N.keys.clear();N.stick.x=N.stick.y=0;N.stick.ptr=null;
 el('ns140Pad')?.classList.remove('active');
 if(el('ns140Knob'))el('ns140Knob').style.transform='translate(0px,0px)';
 if(el('ns157PauseOverlay'))el('ns157PauseOverlay').hidden=!paused;
 if(el('ns157Pause'))el('ns157Pause').textContent=paused?'▶':'⏸';
 if(el('ns157PauseText'))el('ns157PauseText').textContent=N.solo?
  'Solo je zaustavljen. Talas i vreme se nastavljaju tek kada pritisneš NASTAVI.':
  'Pauza važi samo za tebe. Ostali nastavljaju, a tvoj stražar ostaje na mapi i može da primi štetu.';
 return paused;
}
function renderPresence(){
 const root=el('ns155Presence');if(!root)return;
 root.replaceChildren();
 if(N.solo)return;
 for(const [id,state] of N.presence){
  if(id===N.id||state==='online')continue;
  const look=N.looks.get(id)?.look;
  const name=String(look?.name||id.toUpperCase()).slice(0,17);
  const label=state==='paused'?'PAUZA':state==='disconnected'?'DISCONNECTED':state==='background'?'U POZADINI':
   state==='reconnecting'?'VRAĆA SE':'ČEKA';
  const chip=document.createElement('span');chip.className=state;
  chip.textContent=name+' · '+label;root.append(chip);
 }
}
function status(note){
 ui();el('ns140Root').hidden=false;const label=el('ns140Status');label.title=note;label.textContent=N.phase==='running'?'V'+(document.querySelector('meta[name="ns-release"]')?.content||'230')+' · '+(N.solo?'SOLO':'MP'):note;
 el('ns140Retry').hidden=!(N.phase==='error'&&B().NET?.role==='host'&&B().NET?.phase==='lobby');
}
/* V250: result-only promotion. Manual host exit during an active Arena run
   is a lobby-host handoff, never evidence that the server match has ended. */
function ns250ExitPlan({solo=false,phase='',mpResult=null,notify=false,host=false,roomLobby=false,transfer=()=>false}={}){
 const verifiedEnd=!solo&&phase==='ended'&&!!mpResult;
 const earlyHostQuit=!solo&&notify&&phase==='running'&&host&&roomLobby;
 const handoff=earlyHostQuit&&transfer()===true;
 return {releaseWaiters:verifiedEnd||(earlyHostQuit&&!handoff),handoff,verifiedEnd};
}
function stop(notify=false){
 // Leaving a live New Zone SOLO run saves exact current progress first.
 if(N.solo&&N.phase==='running')ns264PersistSolo(true);
 const exitPlan=ns250ExitPlan({
  solo:N.solo,phase:N.phase,mpResult:N.mpResult,notify,
  host:B().NET?.role==='host',roomLobby:B().NET?.phase==='lobby',
  transfer:()=>B().ns250TransferLobbyHost?.()===true
 });
 forgeReset();resetGuardVoice();teamAudioKey='';teamAudioState.clear();teamAudioTimes.clear();teamAudioStep.clear();
 if(N.mpProgressToken)B().arenaMpCancel?.(N.mpProgressToken);N.mpProgressToken=null;
 arenaHeroVoiceState=null;N.watchId='';N.mpResult=null;if(el('ns228Spectate'))el('ns228Spectate').hidden=true;
 if(N.soloResultToken)B().arenaSoloCancel?.(N.soloResultToken);N.soloResultToken=null;N.soloResult=null;el('ns140Root')?.classList.remove('ns206Ended');if(el('ns206Results'))el('ns206Results').hidden=true;
 resetArenaMagic();resetArenaMap();N.prepareAttempt=(N.prepareAttempt||0)+1;
 window.NS179_DIAGNOSTICS?.close();
 if(!ns249SharedClassicVoice())window.NS159_VOICE?.stop();
 const wasSolo=N.solo;
 if(notify&&N.ws?.readyState===1)try{N.ws.send(JSON.stringify({t:'leave'}))}catch{}
 if(N.timeout)clearTimeout(N.timeout);N.timeout=null;
 const ws=N.ws;N.ws=null;if(ws){ws.onopen=ws.onmessage=ws.onclose=ws.onerror=null;try{ws.close()}catch{}}
 if(N.retryTimer)clearTimeout(N.retryTimer);N.retryTimer=null;N.lostSince=0;
 A()?.stop();window.NS160_LAB?.close();LAB_AUTO_PAUSE=false;closeArenaMenu(false);N.paused=false;N.pausedAt=0;if(el('ns157PauseOverlay'))el('ns157PauseOverlay').hidden=true;
 if(el('ns157Events'))el('ns157Events').replaceChildren();
 N.breakState=null;N.breakSupported=false;N.expedition=null;N.expSupported=false;N.rule=null;N.ruleSupported=false;N.defenseSupported=false;N.legendSupported=false;N.accountSupported=false;N.pingSupported=false;N.rescueSupported=false;N.forgeSupported=false;N.rescue=null;N.rescueVisual=null;N.pings=[];N.lastPingMark=0;N.rewardProfile=null;N.rewardPacket=null;N.rewardApplied='';N.expBase=null;N.expOutdoorCrowd=null;N.expOutdoorWorld=null;if(el('ns196Exp'))el('ns196Exp').hidden=true;N.explore=null;N.exploreSupported=false;N.tradeUiKey='';N.runUiKey='';N.questPeriod=null;N.questPeriodAt=0;if(el('ns195Quest'))el('ns195Quest').hidden=true;if(el('ns195Trade'))el('ns195Trade').hidden=true;N.choice=null;N.soloChoice=null;N.hurtUntil=0;N.hitMarkers.clear();clearArenaCombatFx();N.chests=[];N.soloChests=[];N.drops=[];N.soloDrops=[];N.weaponDrops=[];N.levelBossDone=[];N.dropSeq=0;N.soloUpgradeSeq=0;
 LAB={enabled:false,freezeAI:false,godMode:false,customCount:null,allies:[],props:[],rev:0};LAB_REMOTE=null;LAB_PAUSE={paused:false,votes:[],needed:1,expires:0};LAB_WEAPON=null;LAB_SUPPORTED=false;LAB_LOOK=null;LAB_UNDO=null;LAB_SERVER_BUILD=0;
 N.finalHuntStage=0;N.phase='idle';N.solo=false;N.soloCrowd=null;N.soloMobs=[];N.mpMobs=[];N.mobHistory=[];N.mobRenderTick=null;N.ticket='';N.retry=0;N.players.clear();N.looks.clear();N.presence.clear();N.lastLookSignature='';N.lastLookCheck=0;N.lookSyncEnabled=false;N.me=null;N.pending.length=0;N.keys.clear();N.stick.x=N.stick.y=0;N.stick.ptr=null;
 if(el('ns140Pad')){el('ns140Pad').classList.remove('active');el('ns140Knob').style.transform='translate(0px,0px)'};
 if(el('ns140Root'))el('ns140Root').hidden=true;
 if(wasSolo)try{if(!window.NS252_SOLO_SHARE?.onSoloEnd?.())window.__nightWatch?.showPreRun?.();queueMicrotask(()=>window.NS252_NOTICE?.maybeDeferred?.())}catch{}
 else if(B().NET?.phase==='lobby')try{if(exitPlan.releaseWaiters)B().ns249ArenaFinished?.();B().renderLobby?.()}catch{}
 return true;
}
// V153: cosmetics are rare reliable metadata, not frame-by-frame movement packets.
function localArenaLook(){
 const game=window.__nightWatch;
 const base=game?.networkHeroStyle?.(game.heroStyle)||B().getVillageHeroLook?.(B().NET?.localId)||B().heroStyle||{};
 return {...base,...(LAB_LOOK||{}),...(LAB_WEAPON?{weapon:LAB_WEAPON}:{}),voiceEnabled:B().heroStyle?.voiceEnabled!==false,voiceRate:clamp(Number(B().heroStyle?.rate)||.95,.82,1.14),voicePitch:clamp(Number(B().heroStyle?.pitch)||.93,.78,1.1)};
}
function rememberLook(id,revision,look){
 if(!/^p[1-6]$/.test(id)||!look||typeof look!=='object'||Array.isArray(look)||
  !Number.isSafeInteger(revision)||revision<0)return false;
 const old=N.looks.get(id);if(old&&revision<old.revision)return false;
 N.looks.set(id,{revision,look});return true;
}
// Local fog-of-war uses a bounded bitset; teammate positions are already replicated.
const ARENA_MAP_CELLS=42;
function revealArenaMap(seen,x,y,w,h,radius=3){
 const cx=Math.floor(x/w*ARENA_MAP_CELLS),cy=Math.floor(y/h*ARENA_MAP_CELLS);
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const xx=cx+dx,yy=cy+dy;if(dx*dx+dy*dy<=radius*radius&&xx>=0&&xx<ARENA_MAP_CELLS&&yy>=0&&yy<ARENA_MAP_CELLS)seen[yy*ARENA_MAP_CELLS+xx]=1}
}
let arenaMapWorld=null,arenaMapSeen=new Uint8Array(ARENA_MAP_CELLS**2),arenaMapBase=null,arenaMapAt=0,arenaFogByZone=new Map(),arenaMapZone=0;
function resetArenaMap(keep=false){if(keep)arenaFogByZone.set(arenaMapZone,arenaMapSeen);else arenaFogByZone.clear();arenaMapZone=keep?(N.expedition?.id||0):0;arenaMapSeen=arenaFogByZone.get(arenaMapZone)||new Uint8Array(ARENA_MAP_CELLS**2);arenaMapWorld=null;arenaMapBase=null;arenaMapAt=0;setArenaMap(false)}
const resetStick=()=>{
 N.stick.ptr=null;N.stick.x=0;N.stick.y=0;
 el('ns140Pad')?.classList.remove('active');const knob=el('ns140Knob');if(knob)knob.style.transform='translate(0px,0px)';
};
function setArenaMap(open){const p=el('ns192MapPanel');if(!p)return;p.hidden=!open;N.keys.clear();resetStick();arenaMapAt=0}
function requestMapPing(e){
 if(N.phase!=='running'||!N.me||(!N.solo&&!N.pingSupported)||N.me.hp<=0||N.me.knocked)return false;
 const r=el('ns192BigMap').getBoundingClientRect();if(!r.width||!r.height)return false;
 const msg={t:'mapPing',x:Math.round(clamp((e.clientX-r.left)/r.width,0,1)*N.world.w),y:Math.round(clamp((e.clientY-r.top)/r.height,0,1)*N.world.h),rev:N.expedition?.rev||0};
 if(N.solo){const ok=arenaPingMark(N.pings??=[],N.me,N.world,N.soloTick,N.expedition?.id||0,msg.rev,msg);if(ok)arenaMapAt=0;return ok}
 if(N.ws?.readyState!==1||N.ws.bufferedAmount>=4000||performance.now()-(N.lastPingMark||-2000)<1500)return false;
 N.lastPingMark=performance.now();N.ws.send(JSON.stringify(msg));return true
}
function visibleArenaPings(){return arenaPingPacket(N.pings,N.solo?N.soloTick:N.tick,N.expedition?.id||0,N.expedition?.rev||0)}
function drawMapPings(g,v,now){for(const a of visibleArenaPings()){const x=a[1],y=a[2];if(x<v.left-40||x>v.right+40||y<v.top-45||y>v.bottom+45)continue;g.save();g.strokeStyle='#63e3ff';g.fillStyle='#63e3ff';g.lineWidth=2.5;g.beginPath();g.arc(x,y,13+4*Math.sin(now/180),0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(x,y-27);g.lineTo(x-7,y-38);g.lineTo(x+7,y-38);g.closePath();g.fill();g.restore()}}

function refreshArenaMap(now){
 if(!N.me||now-arenaMapAt<180)return;arenaMapAt=now;
 const w=N.world;if(arenaMapWorld!==w){arenaMapWorld=w;arenaMapBase=null}
 if(!arenaMapBase){const cv=document.createElement('canvas');cv.width=cv.height=420;const g=cv.getContext('2d');if(!g)return;g.fillStyle='#36503b';g.fillRect(0,0,420,420);for(const o of w.obstacles||[]){g.fillStyle=o.kind==='tree'?'#1c342a':o.kind==='pond'?'#948879':o.kind==='house'||!o.kind?'#ae9470':'#66746a';g.fillRect(o.x/w.w*420,o.y/w.h*420,Math.max(2,o.w/w.w*420),Math.max(2,o.h/w.h*420))}arenaMapBase=cv}
 if(N.me.hp>0)revealArenaMap(arenaMapSeen,N.me.x,N.me.y,w.w,w.h);
 const seen=(x,y)=>arenaMapSeen[Math.floor(y/w.h*ARENA_MAP_CELLS)*ARENA_MAP_CELLS+Math.floor(x/w.w*ARENA_MAP_CELLS)];
 function draw(cv){if(!cv)return;const g=cv.getContext('2d'),s=cv.width,cell=s/ARENA_MAP_CELLS;if(!g)return;g.drawImage(arenaMapBase,0,0,s,s);g.fillStyle='#0b1715ee';
 for(let y=0;y<ARENA_MAP_CELLS;y++)for(let x=0;x<ARENA_MAP_CELLS;x++)if(!arenaMapSeen[y*ARENA_MAP_CELLS+x])g.fillRect(x*cell,y*cell,cell+.25,cell+.25);
 const dot=(x,y,color,r)=>{g.fillStyle=color;g.beginPath();g.arc(x/w.w*s,y/w.h*s,r,0,Math.PI*2);g.fill()};
 for(const c of N.solo?N.soloChests:N.chests)if(!c.opened&&seen(c.x,c.y))dot(c.x,c.y,'#f0c872',s>100?3.6:1.6);
 const z=N.expedition,marks=z?.id?[{...EXP_EXIT},...(z.id===1&&!z.core?[EXP_CORE]:[])]:[...(z?.portals||[]),...(N.explore?.landmarks||[]),...(N.rule?.towers||[]).filter(t=>t.hp>0),...(z?.keyDrop?[z.keyDrop]:[])];for(const a of marks)if(Number.isFinite(a.x)&&Number.isFinite(a.y)&&seen(a.x,a.y))dot(a.x,a.y,'#c9a5ff',s>100?4:2);for(const a of visibleArenaPings())dot(a[1],a[2],'#65e3ff',s>100?6:3);if(rescueVisible()){const r=N.rescue;dot(r.safeX,r.safeY,'#8fdb9f',s>100?5:2.5);if(r.phase<3||(r.phase===3&&r.companion))dot(r.x,r.y,'#f0bc65',s>100?5:2.5)}
 if(!N.expedition?.id&&N.rule?.mode==='normal'&&!N.explore?.invalid&&!N.explore?.field?.next)for(const o of N.explore?.field?.objects||[])if(!o.taken)dot(o.x,o.y,'#f7d793',s>100?4:2);
 if(!N.expedition?.id&&N.finalHuntStage>0)for(const m of N.solo?N.soloMobs:N.mpMobs)if(m.hp>0)dot(m.x,m.y,'#ff6363',s>100?4:2);
 for(const p of N.players.values())if(p.online&&!p.finalDead)dot(p.x,p.y,p.id===N.id?'#77d9ff':p.knocked?'#ffb25a':'#7ee69c',s>100?5:2.5);
 }
 draw(el('ns192Mini'));if(!el('ns192MapPanel')?.hidden)draw(el('ns192BigMap'));
}
const arenaRewardLabel=k=>({edge:'⚔ OŠTRIJA OŠTRICA · +20% ŠTETE',heart:'♥ ČUVAROVO SRCE · +25 HP',boots:'➤ BRŽE ČIZME · +10% BRZINE',regen:'❤ TRAVARSKI MELEM · 5 HP/12s',leech:'ŽIVOTNI TALISMAN · 3 HP/7 ubistava',crit:'PRECIZAN ZAMAH · 10% kritičnih',armor:'OJAČANI OKLOP · -2 štete',swift:'LAKI KORACI · +5% brzine',haste:'BRŽI NAPADI · -7% cooldown',aegis:'TRENUTAK ČELIKA · zaštita/7s',aura:'OTROVNI OBLAK · 4 DMG/1,6s',shock:'VARNO KOPLJE · 13 DMG/9s',bombs:'NEBESKE BOMBE · 22 DMG/5s',shuriken:'MALI ŠURIKEN · 12 DMG/3s',frost:'LEDENI UDAH · usporavanje/12s',magnet:'MAGNET ZA XP · +60 domet',thorns:'BODLJIKAVI PRSLUK · 7 DMG'}[k]||'⚔ '+k.toUpperCase()+' · DRUGI SLOT');
const ARENA_GROUND_WEAPON_NAMES=Object.freeze({sword:'MAČ',longsword:'DUGI MAČ',axe:'SEKIRA',spear:'KOPLJE',halberd:'HELEBARDA',warhammer:'RATNI ČEKIĆ',mace:'BUZDOVAN',dagger:'BODEŽ',falchion:'FALČION',flail:'BOJNI MLAT',rapier:'RAPIR',glaive:'GLEJVA',greataxe:'VELIKA SEKIRA',scimitar:'SKIMITAR',morningstar:'JUTARNJA ZVEZDA',trollclub:'TROLOV TOLJAG',trollmaul:'TROLOV MALJ'});
const arenaGroundName=k=>ARENA_GROUND_WEAPON_NAMES[k]||'ORUŽJE';
function arenaWeaponComparison(current,next){
 const o=ARENA_CLASSIC_WEAPONS[current]||ARENA_CLASSIC_WEAPONS.sword,n=ARENA_CLASSIC_WEAPONS[next];if(!n)return [];
 const pct=(a,b)=>Math.round((a/b-1)*100),fmt=(n,suffix='%')=>(n>0?'+':'')+n+suffix;
 return [['Šteta',pct(n.damage,o.damage),'%'],['Domet',n.range-o.range,''],['Brzina',pct(o.speed||1,n.speed||1),'%'],['Zamah',pct(n.arc,o.arc),'%']].map(([name,v,suffix])=>({name,delta:fmt(v,suffix),level:v>0?'ns251Up':v<0?'ns251Down':'ns251Same'}));
}
function nearArenaLoot(){
 if(!(N.solo||N.lootSupported)||!N.me||N.me.hp<=0||N.me.knocked||N.choice||N.soloChoice||N.paused||LAB_PAUSE.paused||!el('ns192MapPanel')?.hidden)return null;
 let best=null,dist=230**2;for(const d of N.weaponDrops||[]){if(d.weapon===N.me.activeWeapon)continue;const n=(d.x-N.me.x)**2+(d.y-N.me.y)**2;if(n<=dist){dist=n;best=d}}return best;
}
function arenaLootTakeable(d){return !!(d&&N.me&&(d.x-N.me.x)**2+(d.y-N.me.y)**2<=135**2)}
function requestArenaLoot(){
 const d=nearArenaLoot();if(!d||!arenaLootTakeable(d))return false;
 if(N.solo){if(arenaTakeWeapon(N.weaponDrops,N.me,d.id)){A()?.play('choose');return true}return false}
 if(N.ws?.readyState===1&&N.ws.bufferedAmount<4000){N.ws.send(JSON.stringify({t:'weaponLoot',id:d.id,rev:N.expedition?.rev||0}));return true}return false;
}
function refreshArenaLoot(){
 const b=el('ns192Loot'),d=nearArenaLoot();if(!b)return;
 b.hidden=!d;
 b.disabled=!!d&&!arenaLootTakeable(d);
 if(d){
  const mine=N.me.activeWeapon||'sword',key=d.id+'|'+d.weapon+'|'+mine;
  if(b.dataset.compareKey!==key){
   b.dataset.compareKey=key;
   const head=document.createElement('span');head.className='ns251LootTitle';head.textContent='✦ '+arenaGroundName(d.weapon);
   const old=document.createElement('span');old.className='ns251LootOld';old.textContent='Sada: '+arenaGroundName(mine)+' · Novo: '+arenaGroundName(d.weapon);
   const stats=document.createElement('span');stats.className='ns251Stats';
   for(const stat of arenaWeaponComparison(mine,d.weapon)){const item=document.createElement('span');item.className=stat.level;item.textContent=stat.name+' '+stat.delta;stats.append(item)}
   b.replaceChildren(head,old,stats);b.setAttribute('aria-label','Uporedi '+arenaGroundName(d.weapon)+' sa svojim oružjem.');
  }
  const head=b.querySelector('.ns251LootTitle');if(head)head.textContent=arenaLootTakeable(d)?'✦ UZMI '+arenaGroundName(d.weapon):'✦ '+arenaGroundName(d.weapon)+' · PRIĐI BLIŽE';
 }else delete b.dataset.compareKey;
 const sos=el('ns192SOS');if(sos){sos.hidden=N.solo||!N.sosSupported||!N.me?.knocked||N.me.finalDead||N.me.sosUsed;sos.disabled=false}
}
function drawArenaWeaponLoot(g,view,now){
 const me=N.me,light=now||0;
 for(const d of N.weaponDrops||[]){
  if(d.x<view.left-34||d.x>view.right+34||d.y<view.top-34||d.y>view.bottom+34)continue;
  const type=d.weapon,pole=['spear','halberd','glaive'].includes(type),axe=['axe','greataxe'].includes(type);
  const hammer=['warhammer','trollmaul'].includes(type),club=['trollclub','mace','morningstar'].includes(type),flail=type==='flail';
  g.save();g.translate(d.x,d.y);g.rotate(-.6+((d.id%5)-2)*.12);
  // One cheap canvas silhouette per drop, no animation sprites or new textures.
  g.lineCap='round';g.lineJoin='round';g.strokeStyle='#30291d';g.lineWidth=5;
  g.beginPath();g.moveTo(0,15);g.lineTo(0,pole?-15:-7);g.stroke();
  g.strokeStyle='#956c43';g.lineWidth=pole?2.8:3.6;g.stroke();
  g.fillStyle='#b2c3c4';g.strokeStyle='#40565a';g.lineWidth=1.2;
  g.beginPath();
  if(type==='glaive'){g.moveTo(-2,-15);g.quadraticCurveTo(-10,-23,-7,-30);g.quadraticCurveTo(0,-28,8,-17);g.lineTo(3,-6);g.lineTo(2,-17);g.closePath()}
  else if(pole){g.moveTo(0,-30);g.lineTo(type==='halberd'?-8:-4,-18);g.lineTo(-3,-12);g.lineTo(0,-8);g.lineTo(4,-17);g.closePath()}
  else if(axe){g.moveTo(-2,-9);g.quadraticCurveTo(-17,-23,-15,-4);g.lineTo(-10,2);g.lineTo(-2,-2);g.lineTo(2,-8);g.closePath()}
  else if(hammer){g.rect(-12,-12,24,8)}
  else if(club){g.ellipse(0,-12,type==='trollclub'?6:8,type==='trollclub'?10:7,0,0,Math.PI*2)}
  else if(flail){g.moveTo(0,-7);g.lineTo(-6,-19);g.lineTo(-11,-17);g.lineTo(-8,-10);g.closePath()}
  else{const narrow=['rapier','dagger'].includes(type);g.moveTo(0,narrow?-22:-28);g.lineTo(narrow?-2:-5,-12);g.lineTo(-4,-6);g.lineTo(4,-6);g.lineTo(narrow?2:5,-12);g.closePath()}
  g.fill();g.stroke();
  if(!pole&&!axe&&!hammer&&!club&&!flail){g.strokeStyle='#d1af74';g.lineWidth=2;g.beginPath();g.moveTo(-8,-5);g.lineTo(8,-5);g.stroke()}
  // Sparse deterministic glint, no gradients, shadows or extra draw calls off-screen.
  if(Math.sin(light*.003+(d.id%23)*1.9)>.88){
   const tipY=pole?-28:-21;g.strokeStyle='#fff8d8';g.lineWidth=1.3;g.beginPath();g.moveTo(-4,tipY);g.lineTo(4,tipY);g.moveTo(0,tipY-4);g.lineTo(0,tipY+4);g.stroke()
  }
  g.restore();
  if(me&&(me.x-d.x)**2+(me.y-d.y)**2<155**2){g.save();g.textAlign='center';g.font='bold 10px system-ui';g.lineWidth=2.5;g.strokeStyle='#142421';g.fillStyle='#fbe4a9';g.strokeText(arenaGroundName(type),d.x,d.y-35);g.fillText(arenaGroundName(type),d.x,d.y-35);g.restore()}
 }
}
function requestArenaSwap(){
 if(!N.me||N.me.hp<=0||N.me.knocked||!N.me.secondaryWeapon||N.phase!=='running'||N.paused||N.choice||N.soloChoice||LAB_PAUSE.paused||!el('ns158Menu')?.hidden)return false;
 if(N.solo)return arenaSwapWeapon(N.me,N.soloTick);
 if(N.loadoutSupported&&N.ws?.readyState===1&&N.ws.bufferedAmount<4000){N.ws.send(JSON.stringify({t:'weaponSwap',rev:N.expedition?.rev||0}));return true}return false;
}
function requestArenaDodge(){
 if(N.phase!=='running'||!N.me||N.me.hp<=0||N.me.knocked||N.me.finalDead||N.paused||LAB_PAUSE.paused||N.reviveHeld||N.choice||N.soloChoice||el('ns158Menu')?.hidden===false||(N.solo?N.soloState:N.waveState)!=='play')return false;
 const v=input(),tick=N.solo?N.soloTick:N.tick,now=performance.now();if(Math.hypot(v.x,v.y)<=.2||tick<(N.me.dodgeReady||0))return false;
 if(N.solo){if(!arenaDodge(N.me,tick,v.x,v.y))return false;N.soloInvul=Math.max(N.soloInvul,N.me.shield);A()?.play('step',{gain:1});return true}
 if(!N.dodgeSupported||N.ws?.readyState!==1||N.ws.bufferedAmount>=4000||now-(N.lastDashRequest||-1000)<350)return false;
 N.lastDashRequest=now;N.ws.send(JSON.stringify({t:'dodge',x:v.x,y:v.y,rev:N.expedition?.rev||0}));return true;
}
function refreshArenaDodge(){
 const b=el('ns192Dodge');if(!b)return;
 b.hidden=!(N.solo||N.dodgeSupported);const t=N.solo?N.soloTick:N.tick,cd=Math.max(0,(N.me?.dodgeReady||0)-t);
 b.disabled=!N.me||N.me.hp<=0||N.me.knocked||cd>0;b.textContent=cd?'DODGE '+(cd/30).toFixed(1)+'s':'DODGE';
}
function input(){
 const k=N.keys;let x=N.stick.x+(k.has('d')||k.has('arrowright')?1:0)-(k.has('a')||k.has('arrowleft')?1:0);
 let y=N.stick.y+(k.has('s')||k.has('arrowdown')?1:0)-(k.has('w')||k.has('arrowup')?1:0);
 const d=Math.hypot(x,y);if(d>1){x/=d;y/=d}
 return {x,y};
}
// V180: static world collision buckets. The exact circle-vs-rectangle test
// is still applied to every possible collider; no offscreen physics is skipped.
let obstacleGridCache=null;
function nearbyObstacles(world,x,y,r){
 const obstacles=world.obstacles||[],size=128;
 if(!obstacleGridCache||obstacleGridCache.world!==world||obstacleGridCache.source!==obstacles||obstacleGridCache.count!==obstacles.length){
  const cells=new Map();
  for(const o of obstacles){
   for(let cy=Math.floor(o.y/size);cy<=Math.floor((o.y+o.h)/size);cy++)
    for(let cx=Math.floor(o.x/size);cx<=Math.floor((o.x+o.w)/size);cx++){
     const key=cx+','+cy;let list=cells.get(key);if(!list)cells.set(key,list=[]);list.push(o);
    }
  }
  obstacleGridCache={world,source:obstacles,count:obstacles.length,cells};
 }
 const cells=obstacleGridCache.cells,ax=Math.floor((x-r)/size),bx=Math.floor((x+r)/size),ay=Math.floor((y-r)/size),by=Math.floor((y+r)/size);
 if(ax===bx&&ay===by)return cells.get(ax+','+ay)||[];
 const out=[];
 for(let cy=ay;cy<=by;cy++)for(let cx=ax;cx<=bx;cx++){
  const list=cells.get(cx+','+cy);if(list)for(const o of list)if(!out.includes(o))out.push(o);
 }
 return out;
}
const FIELD_LABELS={slay:'Pobedi neprijatelje',carrot:'Divlje šargarepe',mushroom:'Mesečeve pečurke',rune:'Probudi rune',firefly:'Spasi svitce',supplies:'Izgubljene zalihe',wormhunt:'Lov na crve',collect:'Skupi plave kristale',hold:'Odbrani kontrolnu tačku'};
const FIELD_COLORS={carrot:'#f6a354',mushroom:'#dca8ff',rune:'#b3e0ff',firefly:'#fff195',supplies:'#d3a46c',hold:'#73d7a2'};
function refreshFieldObjective(){
 const box=el('ns208Objective');if(!box)return;const q=N.explore?.field,p=N.me,z=N.expedition;
 box.hidden=!(N.phase==='running'&&N.rule?.mode==='normal'&&p&&q&&!N.explore.invalid&&!z?.id);if(box.hidden)return;
 const [type,target]=fieldObjectiveSpec(q),bits=[q.next?'✓ Zadatak završen':'⚔ '+FIELD_LABELS[type]+' · '+Math.min(q.progress,target)+'/'+target+(type==='hold'?' s':'')];
 const dist=o=>Math.round(Math.hypot(o.x-p.x,o.y-p.y)/10)+'m';let targetPoint=null,d=Infinity;for(const o of q.objects||[]){if(o.taken||q.next)continue;const ds=(o.x-p.x)**2+(o.y-p.y)**2;if(ds<d){targetPoint=o;d=ds}}
 if(targetPoint)bits.push('◆ '+dist(targetPoint)+' · '+(targetPoint.y<p.y?'↑':'↓')+(targetPoint.x<p.x?'←':'→'));
 if(rescueVisible()&&N.rescue.phase<3)bits.push('⛓ '+dist(N.rescue)+' · '+(N.rescue.phase===1?'ČUVARI':'SPASI'));
 const portal=z?.portals?.find(o=>o.id===2);if(portal)bits.push('◇ PEĆINA '+dist(portal)+' · '+(z.rope?'KANAP SPREMAN':'KANAP: SANDUK / KOVNICA'));
 const temple=z?.portals?.find(o=>o.id===1);if(temple)bits.push('◇ TEMPLE '+dist(temple)+' · '+(z.key?'KLJUČ SPREMAN':'KLJUČ TROLA'));if(z?.keyDrop)bits.push('🔑 '+dist(z.keyDrop)+' · KLJUČ TROLA');const text=bits.join('\n');if(box.textContent!==text)box.textContent=text;
}
function drawFieldObjectives(g,v){
 const q=N.explore?.field;if(!q||q.next||N.explore.invalid||N.expedition?.id||N.rule?.mode!=='normal')return;const [type]=fieldObjectiveSpec(q);const color=FIELD_COLORS[type]||'#f4dda2';
 for(const o of q.objects||[]){if(o.taken||o.x<v.left-140||o.x>v.right+140||o.y<v.top-140||o.y>v.bottom+140)continue;g.save();g.translate(o.x,o.y);if(type==='carrot'){g.fillStyle='#10201999';g.beginPath();g.ellipse(0,9,10,4,0,0,Math.PI*2);g.fill();g.rotate(.23);g.fillStyle='#db8d39';g.strokeStyle='#b56828';g.lineWidth=1.4;g.beginPath();g.moveTo(-7,-2);g.quadraticCurveTo(-9,4,0,14);g.quadraticCurveTo(8,6,7,-2);g.closePath();g.fill();g.stroke();g.strokeStyle='#f5ba68';g.beginPath();g.moveTo(-4,4);g.lineTo(2,3);g.moveTo(-1,9);g.lineTo(3,8);g.stroke();g.fillStyle='#7eb76b';for(const a of [-.65,0,.65]){g.save();g.rotate(a);g.beginPath();g.ellipse(0,-7,3,8,0,0,Math.PI*2);g.fill();g.restore()}}else if(type==='mushroom'){g.fillStyle='#c8b78d';g.fillRect(-3,0,6,10);g.fillStyle='#a85f4d';g.beginPath();g.ellipse(0,-3,11,7,0,Math.PI,Math.PI*2);g.lineTo(11,0);g.lineTo(-11,0);g.closePath();g.fill();g.fillStyle='#f1d9ad';g.fillRect(-5,-5,3,2);g.fillRect(4,-3,2,2)}else{g.strokeStyle=color;g.fillStyle=color;g.lineWidth=2;g.beginPath();g.arc(0,0,type==='hold'?135:12,0,Math.PI*2);g.stroke();g.font='bold 15px system-ui';g.textAlign='center';g.fillText(({rune:'✧',firefly:'✦',supplies:'🎒',hold:'⚑'})[type]||'◆',0,5);}g.restore()}
}

function mountArenaRun(root,style){
 style.textContent+='#ns240ForgeVote{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:15;width:min(340px,84vw);max-height:70vh;overflow:auto;padding:12px;background:#182720f7;color:#f9e7bb;border:2px solid #c2a276;border-radius:12px;box-shadow:0 14px 45px #000b;display:grid;gap:9px;text-align:center;font:700 12px/1.35 system-ui;touch-action:pan-y}#ns240ForgeVote[hidden]{display:none!important}#ns240ForgeVote .ns240Buttons{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}#ns240ForgeVote button{flex:1;min-width:105px;border:1px solid #a9a07b;background:#315442;color:#fff2cd;padding:10px;border-radius:8px;font:700 11px system-ui}#ns240ForgeVote button.warn{background:#593a30}#ns240ForgeVote button:disabled{opacity:.48}#ns195Trade .ns240Back{background:#5d4733!important;color:#fff0ca!important;border-color:#c9aa78!important}#ns195Run{position:absolute;left:10px;top:116px;z-index:5;background:#182b24e8;color:#ffedc8;border:1px solid #829884;border-radius:8px;padding:5px 8px;font:bold 10px system-ui;max-width:36vw;text-align:left;touch-action:none}#ns195Trade{position:absolute;bottom:calc(114px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:7;width:min(320px,75vw);max-height:45vh;overflow:auto;background:#182922f7;color:#ffe9b7;border:1px solid #9db38e;border-radius:10px;padding:7px;display:grid;gap:4px;touch-action:pan-y}#ns195Trade[hidden],#ns195Run[hidden],#ns195Quest[hidden]{display:none!important}#ns195Trade button,#ns195Quest button{background:#33493a;color:#f7e9c6;border:1px solid #829884;border-radius:6px;font:bold 11px system-ui;padding:7px}#ns195Trade button:disabled{opacity:.45}#ns195Quest{position:absolute;left:10px;top:157px;width:min(255px,78vw);max-height:48vh;overflow:auto;padding:8px;background:#152620f5;color:#f7e9c7;border:1px solid #819980;border-radius:9px;z-index:7;font:11px system-ui;touch-action:pan-y}';
 const run=document.createElement('button'),trade=document.createElement('section'),quest=document.createElement('section');run.type='button';run.id='ns195Run';run.hidden=true;trade.id='ns195Trade';trade.hidden=true;quest.id='ns195Quest';quest.hidden=true;root.append(run,trade,quest);
 const forgeVote=document.createElement('section');forgeVote.id='ns240ForgeVote';forgeVote.hidden=true;
 const forgeText=document.createElement('div');forgeText.id='ns240ForgeText';
 const forgeBtns=document.createElement('div');forgeBtns.className='ns240Buttons';
 const forgeYes=document.createElement('button');forgeYes.id='ns240ForgeYes';forgeYes.textContent='✓ ODOBRI PAUZU';
 const forgeNo=document.createElement('button');forgeNo.id='ns240ForgeNo';forgeNo.className='warn';forgeNo.textContent='✕ ODBIJ / BACK';
 forgeBtns.append(forgeYes,forgeNo);forgeVote.append(forgeText,forgeBtns);root.append(forgeVote);
 forgeYes.onclick=()=>forgeCastVote(true);forgeNo.onclick=()=>{if(FORGE_STATE.phase==='vote')forgeCastVote(false);else forgeBack()};
 const repair=document.createElement('button');repair.id='ns204Repair';repair.type='button';repair.hidden=true;repair.style.cssText='position:absolute;left:50%;bottom:84px;transform:translateX(-50%);z-index:7;padding:8px;background:#25452e;color:#fff;border:1px solid #98b98c;border-radius:8px';root.append(repair);
 const objective=document.createElement('div');objective.id='ns208Objective';objective.hidden=true;objective.style.cssText='position:absolute;left:10px;top:158px;max-width:55vw;white-space:pre-line;background:#172c25e8;color:#f4e1bb;border:1px solid #849d86;border-radius:8px;padding:6px 8px;font:700 10px/1.45 system-ui;z-index:4;pointer-events:none';root.append(objective);
 run.onclick=()=>{quest.hidden=!quest.hidden;N.runUiKey='';refreshArenaRun()};
}
// V240: explicit shop interaction and a strictly finite cooperative pause.
function forgeReset(){FORGE_SHOP_OPEN=false;FORGE_SOLO_HOLD=false;FORGE_STATE={phase:'idle',owner:'',votes:[],needed:0,until:0};FORGE_SERVER_READY=false;FORGE_REJECT_UNTIL=0;N.tradeUiKey='';const o=el('ns240ForgeVote');if(o)o.hidden=true}
function forgeAtShop(){return !!(N.me&&N.explore&&!N.expedition?.id&&!N.rule?.victory&&arenaTradeNear(N.explore,N.me,'guild')&&!N.choice&&!N.soloChoice&&!LAB_PAUSE.paused&&!N.paused&&(N.solo?!LAB.enabled:!LAB_REMOTE?.enabled))}
function forgeReady(){return FORGE_SHOP_OPEN&&forgeAtShop()&&(N.solo?FORGE_SOLO_HOLD:FORGE_STATE.phase==='paused'&&FORGE_STATE.owner===N.id)}
function requestForgeOpen(){
 if(N.phase!=='running'||!forgeAtShop()||(!N.me.guildUnlocked&&!N.me.arenaKeys))return false;
 if(N.solo){FORGE_SHOP_OPEN=true;FORGE_SOLO_HOLD=true;N.tradeUiKey='';refreshArenaRun();return true}
 if(!FORGE_SERVER_READY||FORGE_STATE.phase!=='idle'||N.netStalled||N.ws?.readyState!==1||Date.now()<FORGE_REJECT_UNTIL){announceArena('KOVNICA · SAČEKAJ PAUZU / COOLDOWN');return false}
 FORGE_SHOP_OPEN=true;N.tradeUiKey='';N.ws.send(JSON.stringify({t:'forgePauseRequest',rev:N.expedition?.rev||0}));refreshArenaRun();return true;
}
function forgeCastVote(yes){
 if(N.solo||FORGE_STATE.phase!=='vote'||N.ws?.readyState!==1)return false;
 N.ws.send(JSON.stringify({t:'forgePauseVote',yes:!!yes,rev:N.expedition?.rev||0}));return true;
}
function forgeBack(){
 if(N.solo){FORGE_SHOP_OPEN=false;FORGE_SOLO_HOLD=false;N.tradeUiKey='';refreshArenaRun();return true}
 if(FORGE_STATE.phase!=='idle'&&N.ws?.readyState===1){N.ws.send(JSON.stringify({t:'forgePauseClose',rev:N.expedition?.rev||0}))}
 FORGE_SHOP_OPEN=false;N.tradeUiKey='';refreshArenaRun();return true;
}
function refreshForgeVote(){
 const o=el('ns240ForgeVote'),label=el('ns240ForgeText'),yes=el('ns240ForgeYes'),no=el('ns240ForgeNo');
 if(!o||!label||!yes||!no)return;
 const f=FORGE_STATE,active=!N.solo&&N.phase==='running'&&(f.phase==='vote'||f.phase==='paused');
 const owner=f.owner===N.id,seconds=Math.max(0,Math.ceil((f.until-Date.now())/1000));
 o.hidden=!active||(owner&&f.phase==='paused');
 if(!active)return;
 if(f.phase==='vote'){
  label.textContent='⚒ STARA KOVNICA · '+(owner?'ČEKAM ODOBRENJE SAIGRAČA':'SAIGRAČ TRAŽI TIMSKU PAUZU')+' · '+seconds+' s · '+f.votes.length+'/'+f.needed+' ✓';
  yes.hidden=owner;yes.disabled=f.votes.includes(N.id);
  no.textContent=owner?'← BACK / ODUSTANI':'✕ ODBIJ';
 }else{
  label.textContent='⏸ TIMSKA PAUZA · KOVNICA · '+seconds+' s · automatski nastavak';
  yes.hidden=true;no.textContent='▶ NASTAVI SVIMA';
 }
}
// V230: one compact top HUD; existing IDs, click handlers and update cadence preserved.
// V268: local display preference only; authoritative simulation time never depends on UI.
function arenaRunTime(seconds){const n=Math.max(0,Math.floor(Number(seconds)||0));return String(Math.floor(n/3600)).padStart(2,'0')+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function arenaTimerVisible(){try{return localStorage.getItem('ns268ShowTimer')!=='0'}catch{return true}}
function mountCompactArenaHud(root,style){
 const get=id=>root.querySelector('#'+id),wrap=document.createElement('div'),bar=get('ns140Bar');
 wrap.id='ns230TopHud';root.insertBefore(wrap,bar);wrap.append(bar,get('ns192MapBtn'));
 const line=(id,...ids)=>{const row=document.createElement('div');row.id=id;for(const key of ids){const node=get(key);if(node)row.append(node)}bar.append(row);return row};
 line('ns230StatusRow','ns140Status','ns140Stats','ns152Music','ns152Sound','ns157Pause','ns140Retry','ns140Close');
 // Small manual release probe right next to the loaded version/FPS text.
 // It only checks metadata: the shared updater defers navigation during any live run.
 const versionRefresh=document.createElement('button');
 versionRefresh.id='ns266ArenaRefresh';versionRefresh.type='button';versionRefresh.textContent='↻';
 versionRefresh.title='Proveri novu verziju';
 versionRefresh.setAttribute('aria-label','Proveri da li postoji novija verzija igre');
 versionRefresh.onclick=event=>{event.preventDefault();event.stopPropagation();
  window.NS257_LIVE_REFRESH?.manualCheck(versionRefresh)};
 const statusStats=get('ns140Stats');
 if(statusStats?.insertAdjacentElement)statusStats.insertAdjacentElement('afterend',versionRefresh);
 else get('ns230StatusRow')?.appendChild(versionRefresh);
 line('ns230WaveRow','ns152Hud','ns195Run');
 line('ns230ProgressRow','ns168XpHud');
 const statRow=document.createElement('div');statRow.id='ns268RunStats';statRow.style.cssText='display:flex;gap:10px;flex-wrap:wrap;font:700 11px system-ui;color:#d6e6d4;font-variant-numeric:tabular-nums';
 const timer=document.createElement('span');timer.id='ns268Timer';timer.textContent='◷ 00:00:00';timer.hidden=!arenaTimerVisible();
 const kills=document.createElement('span');kills.id='ns268Kills';kills.textContent='⚔ 0 KILLS';statRow.append(timer,kills);bar.append(statRow);
 const toggle=document.createElement('button');toggle.id='ns268TimerToggle';toggle.type='button';
 const refresh=()=>{const visible=arenaTimerVisible();toggle.textContent=visible?'◷ SAKRIJ TAJMER':'◷ PRIKAŽI TAJMER';toggle.setAttribute('aria-pressed',String(visible));timer.hidden=!visible};
 toggle.onclick=()=>{try{localStorage.setItem('ns268ShowTimer',arenaTimerVisible()?'0':'1')}catch{}refresh()};refresh();get('ns158Menu')?.append(toggle);
 const objective=get('ns208Objective');objective.removeAttribute('style');bar.append(objective);
 wrap.append(get('ns155Presence'),get('ns157Events'),get('ns195Quest'));
 style.textContent+=`
 #ns230TopHud{position:absolute;top:calc(5px + env(safe-area-inset-top));left:calc(5px + env(safe-area-inset-left));right:calc(5px + env(safe-area-inset-right));display:grid;grid-template-columns:minmax(0,1fr) clamp(58px,17vw,82px);gap:4px;align-items:start;z-index:5;pointer-events:none}
 #ns230TopHud #ns140Bar{position:relative;inset:auto;min-width:0;min-height:0;display:grid;gap:2px;box-sizing:border-box;padding:4px 6px;border-radius:8px;background:#122922d9;pointer-events:none}
 #ns230StatusRow,#ns230WaveRow,#ns230ProgressRow{display:flex;align-items:center;min-width:0;gap:5px}
 #ns230StatusRow{flex-wrap:wrap}
 #ns230StatusRow #ns140Status{flex:1 1 65px;min-width:0;font:700 10px/1.25 system-ui;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #ns230StatusRow #ns140Stats{flex:0 0 auto;max-width:none;font:10px/1.25 monospace;color:#c9ded2;white-space:nowrap}
 #ns230StatusRow #ns266ArenaRefresh{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-width:21px;height:21px;padding:0;border:1px solid #789787;border-radius:5px;background:#294c3e;color:#e2fae9;font:700 15px/1 system-ui;cursor:pointer;touch-action:manipulation;pointer-events:auto}
 #ns230StatusRow button{pointer-events:auto}
 #ns230TopHud #ns152Hud{position:static;display:flex;align-items:baseline;gap:4px;flex:1 1 auto;min-width:0;padding:0;border:0;background:transparent;text-align:left;flex-wrap:wrap}
 #ns230TopHud #ns152Hud strong{font:800 11px/1.2 system-ui;display:inline;color:#ffe5a0}
 #ns230TopHud #ns152Hud small{font:600 10px/1.25 system-ui;display:inline;color:#d5e2d8;overflow-wrap:anywhere}
 #ns230TopHud #ns195Run{position:static;max-width:none;min-width:0;flex:0 1 auto;white-space:normal;background:#294338;border:1px solid #829884;border-radius:5px;padding:2px 4px;font:700 10px/1.25 system-ui;pointer-events:auto;touch-action:manipulation}
 #ns230TopHud #ns168XpHud{position:static;min-width:0;width:100%;background:none;border:0;border-radius:0;padding:0;display:flex;gap:6px;align-items:center;font:700 10px/1.25 system-ui}
 #ns230TopHud #ns168XpText{white-space:nowrap}
 #ns230TopHud #ns168XpTrack{height:4px;flex:1;min-width:16px;margin:0}
 #ns230TopHud #ns208Objective{position:static;min-width:0;white-space:pre-line;overflow-wrap:anywhere;color:#f4e1bb;font:600 10px/1.3 system-ui;pointer-events:none;border-top:1px solid #82988445;padding-top:2px}
 #ns230TopHud #ns192MapBtn{position:static;box-sizing:border-box;width:100%;height:auto;aspect-ratio:1/1.12;padding:3px;pointer-events:auto;touch-action:manipulation;font:700 9px/1.15 system-ui}
 #ns230TopHud #ns192Mini{width:100%;height:auto;aspect-ratio:1;display:block}
 #ns230TopHud #ns155Presence,#ns230TopHud #ns157Events{position:static;grid-column:1/-1;max-width:100%;margin:0;gap:3px}
 #ns230TopHud #ns195Quest{position:absolute;left:0;top:100%;pointer-events:auto;margin-top:3px}
 @media(max-width:780px){#ns230StatusRow{flex-wrap:nowrap}#ns230StatusRow #ns140Retry:not([hidden]){padding:2px;font-size:9px}#ns230TopHud #ns230WaveRow{flex-wrap:wrap}}
 @media(max-height:450px) and (min-width:520px){#ns230TopHud{grid-template-columns:minmax(0,1fr) 60px}#ns230TopHud #ns140Bar{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center}#ns230StatusRow,#ns230WaveRow{grid-column:1/-1}#ns230TopHud #ns208Objective{white-space:normal;border:0;padding:0}}
 `;
}
function captureArenaAccount(){let id=B().getActiveAccount?.()?.id;N.rewardProfile=typeof id==='string'?{id,uid:window.NS82_CLOUD?.user||null}:null;N.rewardApplied='';N.rewardAt=0;N.rewardCalendar=null;N.rewardPacket=null}
function syncArenaAccount(){
 if(N.phase!=='running'||!N.rewardProfile||!N.explore||N.explore.invalid||!N.me||(N.solo?LAB.enabled:!N.accountSupported||LAB_REMOTE?.enabled))return false;
 const id=B().getActiveAccount?.()?.id,uid=window.NS82_CLOUD?.user||null;if(id!==N.rewardProfile.id||uid!==N.rewardProfile.uid)return false;
 const now=Date.now();if(N.solo)N.rewardCalendar=arenaRewardCalendar(N.rewardCalendar,now);
 const p=N.solo?arenaAccountPacket(N.explore,N.rewardCalendar):N.rewardPacket;if(!Array.isArray(p)||p.length!==4||!Number.isInteger(p[0])||p[0]<0||p[0]>4095||!Number.isInteger(p[1])||p[1]<0||p[1]>3||!/^\d{8}$/.test(p[2])||!/^\d{4}-\d{2}-\d{2}$/.test(p[3]))return false;
 const sparta=(N.me.kills||0)>=300,key=p.join('|')+'|'+(sparta?1:0);if(N.rewardApplied===key||now-(N.rewardAt||0)<1500)return false;
 N.rewardAt=now;const applied=B().arenaAccountAward?.(p,sparta,N.rewardProfile.id);
 if(applied!==undefined){N.rewardApplied=key;return !!applied}return false
}

function applyArenaForge(p,v){
 if(!p||!Array.isArray(v)||v.length!==3||!Array.isArray(v[2]))return;
 p.forgeScrap=arenaForgeCount(v[0],99);p.forgeEssence=arenaForgeCount(v[1],30);const tiers={};
 for(let i=0;i+1<v[2].length&&i<34;i+=2){const w=ARENA_FORGE_WEAPONS[v[2][i]],n=v[2][i+1];if(w&&Number.isInteger(n)&&n>=1&&n<=3)tiers[w]=n}p.forgeTiers=tiers;
}
function requestArenaCraft(weapon,tier){
 if(!forgeReady()||!(N.solo||N.forgeSupported)||N.expedition?.id||N.paused||LAB_PAUSE.paused||N.choice||N.soloChoice||N.netStalled&&!N.solo||(N.solo?LAB.enabled||N.soloState!=='play':LAB_REMOTE?.enabled||N.waveState!=='play'))return false;
 const info=arenaForgeInfo(N.explore,N.me,weapon,tier);if(!info?.affordable)return false;
 if(N.solo){if(!arenaForgeUpgrade(N.explore,N.me,weapon,tier))return false;announceArena('ORUŽJE UNAPREĐENO · +'+(tier+1));A()?.play('choose');N.tradeUiKey='';refreshArenaRun();return true}
 if(N.ws?.readyState===1&&N.ws.bufferedAmount<4000){N.ws.send(JSON.stringify({t:'arenaCraft',weapon,tier,rev:N.expedition?.rev||0}));return true}return false;
}
function requestArenaLegend(weapon){if(!forgeReady()||!(N.solo||N.legendSupported)||N.rule?.victory||N.expedition?.id||N.paused||LAB_PAUSE.paused||N.choice||N.soloChoice||(!N.solo&&N.netStalled)||(N.solo?LAB.enabled||N.soloState!=='play':LAB_REMOTE?.enabled||N.waveState!=='play')||!arenaLegendInfo(N.explore,N.me,weapon)?.affordable)return false;
 if(N.solo){if(!arenaLegendCraft(N.explore,N.me,weapon))return false;announceArena('LEGENDARNO ORUŽJE');A()?.play('choose');N.tradeUiKey='';refreshArenaRun();return true}if(N.ws?.readyState===1&&N.ws.bufferedAmount<4000){N.ws.send(JSON.stringify({t:'legendCraft',weapon,rev:N.expedition?.rev||0}));return true}return false}
function refreshDefenseRepair(){const b=el('ns204Repair');if(!b)return;const p=N.me,r=N.rule,between=N.solo?N.soloState==='between':N.waveState==='between';const t=r?.mode==='defense'&&!r.victory&&between&&p?.hp>0&&p.online&&!p.knocked&&!N.expedition?.id&&!N.choice&&!N.soloChoice&&!N.paused&&!LAB_PAUSE.paused&&!N.netStalled&&!(N.solo?LAB.enabled:LAB_REMOTE?.enabled)?r.towers.find(t=>t.hp>0&&t.hp<180&&(p.x-t.x)**2+(p.y-t.y)**2<=95**2):null;b.hidden=!t||N.phase!=='running';if(b.hidden)return;b.textContent='POPRAVI +30 HP · 2 METALA ('+(p.forgeScrap||0)+')';b.disabled=(p.forgeScrap||0)<2;b.onclick=()=>{if(N.solo){if(arenaDefenseRepair(r,N.world,p,t.id,t.hp)){announceArena('POPRAVLJENO');refreshDefenseRepair()}}else if(N.defenseSupported&&N.ws?.readyState===1&&N.ws.bufferedAmount<4000){N.ws.send(JSON.stringify({t:'defenseRepair',id:t.id,hp:t.hp,rev:N.expedition?.rev||0}));b.disabled=true}}}
function refreshArenaRun(){
 refreshDefenseRepair();
 const run=el('ns195Run'),trade=el('ns195Trade'),quest=el('ns195Quest');if(!run||!trade||!quest)return;
 const e=N.explore,p=N.me,allowed=!!(e&&p&&(N.solo||N.exploreSupported)&&N.phase==='running');
 run.hidden=!allowed;if(!allowed){trade.hidden=true;quest.hidden=true;return}syncArenaAccount();
 run.title='Kovnica (najviše 1 ključ) · dijamanti · trofeji';run.textContent='🔑 '+(p.arenaKeys||0)+' · ◇ '+(p.arenaShards||0)+' · 🏆 '+(e.invalid?'EDITOR':(arenaRunMask(e).toString(2).match(/1/g)||[]).length+'/12')+(rescueVisible()?' · '+(N.rescue.phase===1?'⛓':(N.rescue.phase===2||N.rescue.companion)?'🛡 '+N.rescue.hp+' HP':N.rescue.phase===3?'✓':'✕'):'');
 const t=N.solo?N.soloTick:N.tick;
 const near=(!N.expedition?.id&&!N.paused&&!LAB_PAUSE.paused&&!N.choice&&!N.soloChoice&&el('ns158Menu')?.hidden!==false&&el('ns192MapPanel')?.hidden!==false&&(N.solo?!LAB.enabled:!LAB_REMOTE?.enabled))?arenaTradeNear(e,p):null;
 if(near?.type!=='guild'){if(FORGE_SOLO_HOLD)FORGE_SOLO_HOLD=false;FORGE_SHOP_OPEN=false}
 const shopReady=near?.type==='guild'&&forgeReady();
 const remain=FORGE_STATE.phase==='idle'?0:Math.max(0,Math.ceil((FORGE_STATE.until-Date.now())/1000));
 trade.hidden=!near;
 const key=near?near.type+'|'+(FORGE_SHOP_OPEN?'open':'closed')+'|'+FORGE_STATE.phase+'|'+FORGE_STATE.owner+'|'+remain+'|'+(p.arenaKeys||0)+'|'+(p.guildMask||0)+'|'+(p.guildUnlocked?1:0)+'|'+(p.xp||0)+'|'+(p.hp||0)+'|'+Math.max(0,Math.ceil(((p.burgerUntil||0)-t)/30))+'|'+e.vow+'|'+(N.expedition?.rope?1:0)+'|'+(p.activeWeapon||'sword')+'|'+arenaForgeTier(p)+'|'+(p.forgeScrap||0)+'|'+(p.forgeEssence||0)+'|'+arenaLegendMask(p)+'|'+(N.solo?N.soloState:N.waveState):'';
 if(key!==N.tradeUiKey){N.tradeUiKey=key;trade.textContent='';if(near){
  const title=document.createElement('b');title.textContent=near.type==='market'?'BURGER BAR · plaćaš XP':near.type==='guild'?'STARA KOVNICA · potreban ključ':'OBELISK · jedan zavet za tim';trade.append(title);
  if(near.type==='guild'){
   if(!shopReady){
    const info=document.createElement('div');info.textContent=N.solo?'SOLO · igra miruje dok kupuješ':FORGE_STATE.phase==='vote'?'GLASANJE ZA PAUZU · '+remain+' s · '+FORGE_STATE.votes.length+'/'+FORGE_STATE.needed:FORGE_STATE.phase==='paused'?'TIMSKA PAUZA · '+remain+' s':!FORGE_SERVER_READY?'Server nije ažuriran za zajedničku pauzu':'MP · 7 s glasanje · 28 s kupovina · limit 2/talas';trade.append(info);
    const b=document.createElement('button');b.type='button';b.textContent=FORGE_STATE.phase==='vote'&&FORGE_STATE.owner===N.id?'← BACK / ODUSTANI':'⚒ OTVORI STARU KOVNICU';
    b.disabled=!N.solo&&(FORGE_STATE.phase!=='idle'||!FORGE_SERVER_READY||Date.now()<FORGE_REJECT_UNTIL)||(!p.guildUnlocked&&!p.arenaKeys);
    b.onclick=()=>FORGE_STATE.phase==='vote'&&FORGE_STATE.owner===N.id?forgeBack():requestForgeOpen();
    trade.append(b);
   }else{
    const back=document.createElement('button');back.type='button';back.className='ns240Back';
    back.textContent=N.solo?'← BACK · NASTAVI SOLO':'← BACK · NASTAVI SVIMA';back.onclick=forgeBack;trade.append(back);
    const countdown=document.createElement('div');countdown.textContent=N.solo?'⏸ SOLO PAUZIRANO':'⏸ TIMSKA PAUZA · još '+remain+' s';trade.append(countdown);
   }
  }
  for(const row of ARENA_SHOP_ITEMS.filter(x=>x[3]===near.type&&(near.type!=='guild'||shopReady))){const b=document.createElement('button');b.type='button';b.textContent=row[1]+(row[2]?' · '+row[2]+' XP':'');b.disabled=!arenaTradeInfo(e,p,row[0],t);b.onclick=()=>requestArenaTrade(row[0]);trade.append(b)}
  if(shopReady&&(N.solo||N.forgeSupported)){
   const weapon=p.activeWeapon||'sword',tier=arenaForgeTier(p,weapon),info=arenaForgeInfo(e,p,weapon,tier);const label=document.createElement('div');label.textContent='KOVANJE · '+weapon.toUpperCase()+' +'+tier+' · metal '+(p.forgeScrap||0)+' · esencija '+(p.forgeEssence||0);trade.append(label);
   const b=document.createElement('button');b.type='button';b.textContent=tier===3?'MAKSIMALNO +3':'UNAPREDI +'+(tier+1)+' · '+ARENA_FORGE_COST[tier][0]+' metal / '+ARENA_FORGE_COST[tier][1]+' esencija';b.disabled=!info?.affordable||(N.solo?N.soloState!=='play':N.waveState!=='play');b.onclick=()=>{if(requestArenaCraft(weapon,tier))b.disabled=true};trade.append(b);
   const legend=ARENA_LEGENDS.find(l=>l.weapon===weapon);if(legend&&(N.solo||N.legendSupported)){const owned=arenaLegend(p,weapon),info=arenaLegendInfo(e,p,weapon),name=document.createElement('div');name.textContent='★ '+legend.name+' · '+legend.desc;name.style.color='#ffd47a';trade.append(name);const craft=document.createElement('button');craft.type='button';craft.textContent=owned?'LEGENDARNO · OTKLJUČANO':tier<3?'POTREBNO +3':'ISKOVAJ LEGENDU · 30 METALA / 4 ESENCIJE';craft.disabled=!info?.affordable||(N.solo?N.soloState!=='play':N.waveState!=='play');craft.onclick=()=>{if(requestArenaLegend(weapon))craft.disabled=true};trade.append(craft)}
  }
  if(shopReady&&N.expSupported){const b=document.createElement('button');b.type='button';b.textContent=N.expedition?.rope?'KANAP NABAVLJEN':'KANAP ZA PEĆINU · 58 XP';b.disabled=!!N.expedition?.rope||p.xp<58||(!p.guildUnlocked&&!p.arenaKeys);b.onclick=()=>{if(N.solo){if(expRope(N.expedition,e,p)){N.tradeUiKey=''}}else if(N.ws?.readyState===1)N.ws.send(JSON.stringify({t:'arenaTrade',id:'ropeKey',rev:N.expedition?.rev||0}))};trade.append(b)}
 }}
 const periodAt=N.solo?Date.now():(N.serverNow||Date.now());if(!N.questPeriod||Math.abs(periodAt-(N.questPeriodAt||0))>=45000){N.questPeriod=arenaQuestPeriod(periodAt);N.questPeriodAt=periodAt}
 const qkey=[e.kills,e.trolls,e.worms,e.chests,e.revives,e.wave,e.invalid,p.kills,N.rescue?.phase,N.rescue?.hp,...N.questPeriod.map(a=>a[0])].join(':');
 if(!quest.hidden&&N.runUiKey!==qkey){N.runUiKey=qkey;quest.textContent='';const h=document.createElement('b');h.textContent=e.invalid?'EDITOR · nema napretka':'ZADACI I DOSTIGNUĆA · ova partija';quest.append(h);if(rescueVisible()){const d=document.createElement('div');d.textContent=arenaRescueLabel(N.rescue);d.style.cssText='padding:5px 0;color:#f5da9c';quest.append(d)}
  for(const [i,a] of N.questPeriod.entries()){const d=document.createElement('div'),v=e[a[1]]||0;d.textContent=(i?'NEDELJNI: ':'DNEVNI: ')+a[0]+' · '+Math.min(v,a[2])+'/'+a[2]+(v>=a[2]&&!e.invalid?' ✓':'');d.style.padding='4px 0';quest.append(d)}
  for(const a of ARENA_RUN_ACHIEVEMENTS){const d=document.createElement('div'),v=e[a[1]]||0;d.textContent=(v>=a[2]&&!e.invalid?'✓ ':'')+a[0]+' · '+Math.min(v,a[2])+'/'+a[2];d.style.padding='3px 0';quest.append(d)}
  const sp=document.createElement('div');sp.textContent='SPARTA · '+Math.min(p.kills||0,300)+'/300 · zlatni oklop';quest.append(sp);
 }
}
function requestArenaTrade(id){
 const p=N.me,e=N.explore,t=N.solo?N.soloTick:N.tick;if(ARENA_SHOP_ITEMS.some(row=>row[0]===id&&row[3]==='guild')&&!forgeReady())return false;if(!arenaTradeInfo(e,p,id,t)||N.paused||LAB_PAUSE.paused||N.choice||N.soloChoice)return false;
 if(N.solo){if(!arenaTrade(e,p,id,t,N.players))return false;announceArena('RAZMENA USPEŠNA');A()?.play('choose');N.tradeUiKey='';refreshArenaRun();return true}
 if(N.exploreSupported&&N.ws?.readyState===1&&N.ws.bufferedAmount<4000){N.ws.send(JSON.stringify({t:'arenaTrade',id,rev:N.expedition?.rev||0}));return true}return false;
}
// Original verified character catalog cc-mwmurfo8-i81d. Shared public asset, no account reads.
const RESCUE_GUARD_SPEC=Object.freeze({"id":"cc-mwmurfo8-i81d","name":"Noćni stražar","role":"enemy","race":"human","helmet":"iron","torso":"plate","shoulders":"round","arms":"bracers","legs":"leather","boots":"heavy","weapon":"sword","offhand":"shield","gait":"natural","behavior":"melee","skin":"#cfaa85","armor":"#647b77","accent":"#d5b173","size":0.95,"leg":1,"arm":1,"width":0.85,"head":1,"hp":140,"speed":145,"damage":24,"armorPoints":5,"growth":7,"attackRate":0.85,"mana":100,"manaRegen":7,"abilities":[{"type":"none","name":"","mana":22,"cooldown":5,"power":35,"range":165,"duration":3,"unlock":1},{"type":"none","name":"","mana":22,"cooldown":5,"power":35,"range":165,"duration":3,"unlock":1}],"ai":{"v":1,"mode":"hunt","reaction":"hostile","radius":120,"vision":650,"leash":650,"wait":1.3,"pace":0.55,"flee":0},"boss":{"v":1,"enabled":false,"phase2":70,"phase3":35,"rage":25,"special":"slam","power":28,"radius":85,"windup":1.3,"cooldown":9},"classicModel":""});
const RESCUE_PRISONER_SPEC=Object.freeze({...RESCUE_GUARD_SPEC,offhand:'none'});
function arenaRescueLabel(r){return !r||!r.phase?'':r.phase===1?'OSLOBODI NOĆNOG STRAŽARA · PORAZI 4 GOBLINA I PRIĐI KAVEZU':r.phase===2?(r.leader?'PRATI DO SEOSKE STRAŽE':'PRIĐI ZAROBLJENIKU')+' · '+r.hp+' HP':r.phase===3?'NOĆNI STRAŽAR · SAVEZNIK · '+r.hp+' HP':'NOĆNI STRAŽAR JE PAO'}
function applyArenaRescue(v,guard){
 const prev=N.rescue;
 if(!N.rescueSupported||!Array.isArray(v)||v.length!==7||!v.slice(0,6).every(Number.isFinite)||!Number.isInteger(v[0])||v[0]<0||v[0]>4||v[5]<0||v[5]>100||typeof v[6]!=='string'){N.rescue=null;N.rescueVisual=null;return}
 const next={phase:v[0],x:v[1]/10,y:v[2]/10,safeX:v[3],safeY:v[4],hp:Array.isArray(guard)&&guard.length===4&&Number.isFinite(guard[0])?clamp(guard[0],0,140):v[5],leader:v[6],companion:guard?.[1]===1,attackTick:Number.isFinite(guard?.[2])?guard[2]:-100,face:guard?.[3]===-1?-1:1};
 const now=performance.now(),old=N.rescueVisual;const t=old?clamp((now-old.at)/100,0,1):1;
 if(!prev||prev.phase!==next.phase||!old||Math.hypot(next.x-prev.x,next.y-prev.y)>100)N.rescueVisual={x:next.x,y:next.y,tx:next.x,ty:next.y,at:now};
 else if(next.x!==old.tx||next.y!==old.ty)N.rescueVisual={x:old.x+(old.tx-old.x)*t,y:old.y+(old.ty-old.y)*t,tx:next.x,ty:next.y,at:now};
 N.rescue=next;if(next.phase&&prev?.phase!==next.phase)announceArena(arenaRescueLabel(next));
}
function rescueVisible(){return N.rule?.mode!=='defense'&&N.rescue&&N.rescue.phase>0&&!N.expedition?.id&&!N.explore?.invalid&&!(N.solo?LAB.enabled:LAB_REMOTE?.enabled)}
function drawArenaRescue(g,view,now){
 if(!rescueVisible())return;const r=N.rescue,near=(x,y)=>x>=view.left-100&&x<=view.right+100&&y>=view.top-100&&y<=view.bottom+100;
 if(r.phase<3&&near(r.safeX,r.safeY)){g.save();g.translate(r.safeX,r.safeY);g.strokeStyle='#9bd2a6';g.fillStyle='#588b6830';g.lineWidth=3;g.beginPath();g.arc(0,0,92,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#d4f4d6';g.font='bold 12px system-ui';g.textAlign='center';g.fillText('SEOSKA STRAŽA',0,-98);g.restore()}
 if(r.phase===4||(r.phase===3&&!r.companion))return;
 if(N.solo){const old=N.rescueVisual,t=old?clamp((now-old.at)/100,0,1):1;
  if(!old||old.phase!==r.phase||Math.hypot(r.x-old.tx,r.y-old.ty)>100)N.rescueVisual={x:r.x,y:r.y,tx:r.x,ty:r.y,at:now,phase:r.phase};
  else if(r.x!==old.tx||r.y!==old.ty)N.rescueVisual={x:old.x+(old.tx-old.x)*t,y:old.y+(old.ty-old.y)*t,tx:r.x,ty:r.y,at:now,phase:r.phase};
 }
 const a=N.rescueVisual,t=a?clamp((now-a.at)/100,0,1):1,x=a?a.x+(a.tx-a.x)*t:r.x,y=a?a.y+(a.ty-a.y)*t:r.y;
 if(!near(x,y))return;
 const prisoner=r.phase===1,elapsed=(N.solo?N.soloTick:N.tick)-(r.attackTick??-100);
 const attack=prisoner||elapsed<0||elapsed>11?0:Math.sin(Math.PI*(elapsed+1)/13);
 const moving=!prisoner&&!!a&&now-a.at<130&&Math.abs(a.tx-a.x)+Math.abs(a.ty-a.y)>.4;
 window.NS171_CREATOR?.draw(g,prisoner?RESCUE_PRISONER_SPEC:RESCUE_GUARD_SPEC,x,y,{scale:.95,phase:now*.014,moving,attack,side:r.face||1,unarmed:prisoner,now});
 g.save();g.translate(x,y);
 if(prisoner){g.strokeStyle='#a58c63';g.lineWidth=3;g.strokeRect(-26,-75,52,88);for(let i=-16;i<=16;i+=8){g.beginPath();g.moveTo(i,-75);g.lineTo(i,13);g.stroke()}}
 g.fillStyle='#241e18';g.fillRect(-24,-86,48,5);g.fillStyle='#9dd7a3';g.fillRect(-23,-85,46*clamp(r.hp/GUARD_RESCUE_STATS.hp,0,1),3);g.fillStyle='#f5da9c';g.font='bold 11px system-ui';g.textAlign='center';g.fillText(prisoner?'NOĆNI STRAŽAR · KAVEZ':'NOĆNI STRAŽAR',0,-91);g.restore();
}
function drawArenaExplore(g,view){
 const e=N.explore;if(!e)return;
 for(const land of e.landmarks){if(land.type!=='relic'||land.x<view.left-35||land.x>view.right+35||land.y<view.top-35||land.y>view.bottom+35)continue;g.save();g.translate(land.x,land.y);g.fillStyle='#576461';g.strokeStyle=e.vow?'#73837a':'#dfc477';g.lineWidth=2;g.beginPath();g.moveTo(-13,9);g.lineTo(-9,-26);g.lineTo(0,-39);g.lineTo(9,-26);g.lineTo(13,9);g.closePath();g.fill();g.stroke();g.restore()}
 for(const d of e.drops){if(d.x<view.left||d.x>view.right||d.y<view.top||d.y>view.bottom)continue;g.save();g.translate(d.x,d.y);g.strokeStyle=d.type==='key'?'#ffe0a1':'#9be5ef';g.lineWidth=3;g.beginPath();if(d.type==='key'){g.arc(-4,-3,4,0,Math.PI*2);g.moveTo(0,0);g.lineTo(10,10);g.lineTo(13,7)}else{g.moveTo(0,-9);g.lineTo(7,0);g.lineTo(0,9);g.lineTo(-7,0);g.closePath()}g.stroke();g.restore()}
}
function applyArenaExplorePacket(v){
 if(!N.exploreSupported||!v||!Array.isArray(v.stats)||!Array.isArray(v.drops)||!Array.isArray(v.landmarks))return;
 const [kills,trolls,worms,chests,revives,wave,invalid]=v.stats;
 N.explore={forgeKeyIssued:!!v.forgeKeyIssued,field:v.field?fieldObjectiveRestore(v.field):null,vow:['blood','harvest','putnik'].includes(v.vow)?v.vow:'',kills,trolls,worms,chests,revives,wave,invalid:!!invalid,landmarks:v.landmarks.filter(o=>o&&['guild','market','relic'].includes(o.type)&&[o.x,o.y,o.r].every(Number.isFinite)).slice(0,8),drops:v.drops.filter(d=>Array.isArray(d)&&d.length===4&&d.every(Number.isFinite)).slice(0,24).map(d=>({id:d[0],type:d[1]===0?'key':'shard',x:d[2]/10,y:d[3]/10}))};
}

function applyRule(v){if(!N.ruleSupported||!Array.isArray(v)||!['normal','night','rush','campaign','defense'].includes(v[0])||!Number.isFinite(v[1])||!Array.isArray(v[3]))return;N.rule={mode:v[0],elapsed:v[1],victory:v[2]===1,towers:v[3].filter(t=>Array.isArray(t)&&t.length===4&&t.every(Number.isFinite)).slice(0,3).map(t=>({id:t[0],x:t[1],y:t[2],hp:t[3]})),stage:Math.max(0,Math.min(3,Number(v[4])||0)),cleared:Number(v[5])||0}}
function drawDefenseSites(g,v){if(N.rule?.mode!=='defense'||N.expedition?.id)return;for(const t of N.rule.towers){if(t.x<v.left-65||t.x>v.right+65||t.y<v.top-85||t.y>v.bottom+65)continue;g.save();g.translate(t.x,t.y);g.fillStyle=t.hp>0?'#8a7255':'#4b4540';g.fillRect(-32,-18,64,t.hp>0?45:15);if(t.hp>0){g.fillStyle='#4e4238';g.beginPath();g.moveTo(-38,-18);g.lineTo(0,-46);g.lineTo(38,-18);g.closePath();g.fill();g.fillStyle='#e6d1a1';g.fillRect(-8,0,16,25);if(t.id<=2){g.fillStyle='#a2b9ce';g.fillRect(35,8,9,17);g.fillStyle='#d6b08a';g.beginPath();g.arc(40,3,5,0,Math.PI*2);g.fill()}}g.fillStyle='#212524';g.fillRect(-32,-58,64,6);g.fillStyle='#85cc83';g.fillRect(-32,-58,64*t.hp/180,6);g.fillStyle='#fff0be';g.font='bold 11px system-ui';g.textAlign='center';g.fillText(['KUĆA','KAPIJA','SKLONIŠTE'][t.id-1]+' '+t.hp+' HP',0,-63);g.restore()}}
function drawRuleTowers(g,v){if(N.expedition?.id||N.rule?.mode!=='night')return;for(const t of N.rule.towers){if(t.hp<=0||t.x<v.left-60||t.x>v.right+60||t.y<v.top-85||t.y>v.bottom+60)continue;g.save();g.translate(t.x,t.y);g.fillStyle='#48534f';g.fillRect(-28,-25,56,55);g.fillStyle='#737d75';g.beginPath();g.moveTo(-37,-25);g.lineTo(-23,-58);g.lineTo(23,-58);g.lineTo(37,-25);g.closePath();g.fill();g.fillStyle='#202824';g.fillRect(-33,-69,66,7);g.fillStyle='#da7b56';g.fillRect(-33,-69,66*t.hp/180,7);g.restore()}}
let nightCanvas197=null,nightDraw197=0;
function drawRuleNight(g,w,h,zoom,me,now){if(N.expedition?.id||!arenaRuleDark(N.rule))return;
 const scale=Math.min(1,400/Math.max(w,h)),ww=Math.max(1,Math.round(w*scale)),hh=Math.max(1,Math.round(h*scale));
 if(!nightCanvas197)nightCanvas197=document.createElement('canvas');const fresh=nightCanvas197.width!==ww||nightCanvas197.height!==hh;if(fresh){nightCanvas197.width=ww;nightCanvas197.height=hh}
 if(fresh||now-nightDraw197>=70){nightDraw197=now;const z=nightCanvas197.getContext('2d');if(!z)return;z.setTransform(1,0,0,1,0,0);z.globalCompositeOperation='source-over';z.clearRect(0,0,ww,hh);z.fillStyle='rgba(4,9,15,.68)';z.fillRect(0,0,ww,hh);z.globalCompositeOperation='destination-out';
 const lights=[...(N.world.classicProps||[]).filter(o=>o.type==='torch').map(o=>({x:o.x,y:o.y,r:235})),...[...N.players.values()].filter(p=>p.online&&p.hp>0&&!p.knocked).map(p=>({x:p.x,y:p.y,r:68}))];
 for(const a of lights){const x=ww/2+(a.x-me.x)*zoom*scale,y=hh/2+(a.y-me.y)*zoom*scale,r=a.r*zoom*scale;if(x+r<0||y+r<0||x-r>ww||y-r>hh)continue;const gr=z.createRadialGradient(x,y,r*.35,x,y,r);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.65,'rgba(0,0,0,.9)');gr.addColorStop(1,'rgba(0,0,0,0)');z.fillStyle=gr;z.beginPath();z.arc(x,y,r,0,Math.PI*2);z.fill()}z.globalCompositeOperation='source-over'}
 g.drawImage(nightCanvas197,0,0,w,h)
}
function ruleTitle(wave){const r=N.rule;if(!r)return 'TALAS '+wave;if(r.mode==='defense')return (r.victory?'SELO ODBRANJENO':'ODBRANA '+wave+'/20')+' · '+r.towers.filter(t=>t.hp>0).length+'/3 OBJEKTA';if(r.victory)return 'POBEDA · '+(r.mode==='campaign'?'KAMPANJA':'TRI KULE');if(r.mode==='rush')return 'TALAS '+wave+' · OPSADA';if(r.mode==='campaign')return 'TALAS '+wave+' · '+(ARENA_CAMPAIGN[r.stage]?.[0]||'KAMPANJA');if(r.mode==='night'){const dark=arenaRuleDark(r),left=Math.ceil(((dark?3600:2400)-r.elapsed%3600)/30);return 'TALAS '+wave+' · '+(dark?'MRAK':'SVETLO')+' '+left+'s · KULE '+r.towers.filter(t=>t.hp<=0).length+'/3'}return 'TALAS '+wave}

function resetExp(base){N.pickupHudState=null;N.expedition=expInit(base);if(N.solo)installTempleCollider(base,N.expedition);N.expBase={...base};N.expSupported=false}
function applyCavePressurePacket(z,row){
 if(!Array.isArray(row)||row.length!==6)return;
 const [age,visits,nextEntry,broken,pending,bursts]=row;
 if(!Number.isSafeInteger(age)||age<0||!Number.isInteger(visits)||visits<1||visits>3||!Number.isSafeInteger(nextEntry)||!Array.isArray(broken)||!Array.isArray(pending)||!Array.isArray(bursts))return;
 const seed=v=>Number.isSafeInteger(v)&&v>0&&v<20000;
 z.cavePressure={age,visits,nextEntry,broken:broken.filter(seed).slice(0,32),pending:pending.filter(q=>Array.isArray(q)&&seed(q[0])&&Number.isSafeInteger(q[1])).slice(0,3),bursts:bursts.filter(q=>Array.isArray(q)&&seed(q[0])&&Number.isSafeInteger(q[1])&&Number.isInteger(q[2])&&q[2]>=270&&q[2]<282).slice(-12)};
 if(expCaveApplyRocks(z,N.breakState,N.world))arenaMapBase=null;
}
function applyExp(v){if(!N.expSupported||!N.expedition||!Array.isArray(v)||![0,1,2].includes(v[0])||!Number.isSafeInteger(v[1]))return;
 const z=N.expedition,changed=z.id!==v[0]||z.rev!==v[1];z.id=v[0];z.rev=v[1];z.done=Number(v[2])||0;z.key=v[3]===1;z.rope=v[4]===1;z.keyDrop=Array.isArray(v[5])?{x:v[5][0],y:v[5][1]}:null;const coreWas=z.core;z.core=v[6]===1;z.layout=Number.isInteger(v[7])?Math.abs(v[7])%3:0;z.restUsed=v[8]===1;z.secretClaimed=v[9]===1;z.wakeTick=Number.isInteger(v[10])?Math.max(0,v[10]):0;if(z.id===1&&z.core&&!coreWas&&!changed)announceArena('DIJAMANT UZET · ČUVARI SE BUDE');
 if(changed){N.world=expWorld(N.expBase,z.id,z.layout||0);resetArenaBreakables(N.world);N.breakSupported=true;N.mobHistory=[];N.mpMobs=[];N.mobRenderTick=null;N.players.clear();N.pending=[];N.delta={x:0,y:0};N.rejoinCorrection=true;resetArenaMap(true);N.tradeUiKey='';spellFx=[];clearArenaCombatFx();announceArena(z.id===1?'TEMPLE':z.id===2?'PEĆINA':'POVRATAK NA MAPU')}
 applyCavePressurePacket(z,v[11]);
}
function soloExp(id){const z=N.expedition,p=N.me;if(N.rule?.mode==='defense'||LAB.enabled||N.explore?.invalid||N.soloChoice||N.paused||N.soloState!=='play')return false;if(!expAllowed(z,N.players,p,id,N.soloMobs,N.soloTick))return false;
 if(id){N.expOutdoorCrowd=N.soloCrowd;N.expOutdoorWorld=N.world;z.saved={mobs:N.soloMobs,chests:N.soloChests,drops:N.soloDrops,weaponDrops:N.weaponDrops,breakables:arenaBreakPacket(N.breakState),exploreDrops:N.explore.drops,total:N.soloTotal,reserve:N.soloReserve,batch:N.soloBatch,at:N.soloTick,portal:z.portals.find(q=>q.id===id)};
  z.id=id;z.core=false;if(id===1){z.templeEnteredAt=N.soloTick;z.templeNextPressure=N.soloTick+1800}if(id===2){const c=expCavePressureState(z,0);if(c.visits===0)z.layout=N.soloWave%3;c.visits++;}N.world=expWorld(N.expBase,id,z.layout||0);resetArenaBreakables(N.world);N.soloMobs=expMobs(id,N.soloWave,N.soloTick,N.world);N.soloChests=[];N.soloDrops=[];N.weaponDrops=[];N.explore.drops=[];N.soloTotal=N.soloMobs.length;N.soloReserve=0;N.soloBatch=0;if(id===2&&z.cavePressure){const prev=z.caveSaved;if(prev){N.soloMobs=prev.mobs;N.soloChests=prev.chests;N.soloDrops=prev.drops;N.weaponDrops=prev.weaponDrops;N.explore.drops=prev.exploreDrops;N.soloTotal=prev.total;arenaBreakRestore(N.breakState,N.world,prev.breakables);for(const d of [...N.soloDrops,...N.weaponDrops])if(Number.isFinite(d.expires))d.expires+=N.soloTick-prev.at;z.caveSaved=null}expCaveApplyRocks(z,N.breakState,N.world)}expPlace(N.players,id===2?EXP_CAVE_START:EXP_START,N.soloTick)
 }else{const old=z.saved;if(!old)return false;if(z.id===2&&z.cavePressure){z.cavePressure.nextEntry=N.soloTick+600;z.caveSaved={mobs:N.soloMobs,chests:N.soloChests,drops:N.soloDrops,weaponDrops:N.weaponDrops,exploreDrops:N.explore.drops,total:N.soloTotal,breakables:arenaBreakPacket(N.breakState),at:N.soloTick}}z.id=0;const base=expWorld(N.expBase,0);N.world=N.expOutdoorWorld||base;Object.assign(N.world,base);N.expOutdoorWorld=null;resetArenaBreakables(N.world);arenaBreakRestore(N.breakState,N.world,old.breakables);N.soloMobs=old.mobs;N.soloChests=old.chests;N.soloDrops=old.drops;N.weaponDrops=old.weaponDrops;N.explore.drops=old.exploreDrops;N.soloTotal=old.total;N.soloReserve=old.reserve;N.soloBatch=old.batch;for(const d of [...N.soloDrops,...N.weaponDrops])if(Number.isFinite(d.expires))d.expires+=N.soloTick-old.at;expPlace(N.players,old.portal,N.soloTick);z.saved=null}
 z.rev++;N.breakSupported=true;N.acidShots=[];spellFx=[];clearArenaCombatFx();if(!id&&N.expOutdoorCrowd){N.soloCrowd=N.expOutdoorCrowd;N.expOutdoorCrowd=null;N.soloCrowd.clear()}else N.soloCrowd=createArenaCrowdSteering(N.world,(p,x,y,dt)=>moveLocal(p,x*N.world.speed*dt*(p.spellSlowFactor||1),y*N.world.speed*dt*(p.spellSlowFactor||1)));resetArenaMap(true);N.tradeUiKey='';announceArena(z.id===1?'TEMPLE':z.id===2?'PEĆINA':'POVRATAK NA MAPU');return true
}
function requestExp(id){if(N.rule?.mode==='defense')return false;if(N.solo)return soloExp(id);if(N.expSupported&&N.ws?.readyState===1&&N.ws.bufferedAmount<4000){N.ws.send(JSON.stringify({t:'expedition',id,rev:N.expedition?.rev||0}));return true}return false}
function expHud(){const b=el('ns196Exp'),z=N.expedition,p=N.me;if(!b)return;const point=z?.id?(z.id===2?EXP_CAVE_EXIT:EXP_EXIT):z?.portals.find(o=>expNear(p,o));b.hidden=!(N.phase==='running'&&N.rule?.mode!=='defense'&&z&&(N.solo||N.expSupported)&&point&&expNear(p,point)&&p?.hp>0&&!p.knocked&&!N.choice&&!N.soloChoice&&!N.paused&&!LAB_PAUSE.paused&&el('ns158Menu')?.hidden!==false&&(N.solo?!LAB.enabled:!LAB_REMOTE?.enabled));if(b.hidden)return;const id=z.id?0:point.id;b.textContent=z.id?(z.id===2?'↩ IZLAZ IZ PEĆINE':z.done&(1<<z.id)?'↩ IZLAZ':z.id===1&&!z.core?'PRONAĐI DIJAMANT':'POBEDI ČUVARE ZA IZLAZ'):id===1?(z.done&2?'TEMPLE · ZAVRŠEN':z.key?'ULAZ U TEMPLE':'TEMPLE · potreban ključ trola'):(z.done&4?'PEĆINA · ZAVRŠENA':z.rope?'ULAZ U PEĆINU':'PEĆINA · kanap iz kovnice');b.disabled=!!N.explore?.invalid||!expAllowed(z,N.players,p,id,N.solo?N.soloMobs:N.mpMobs,N.solo?N.soloTick:N.tick);if(!z.id&&id===2&&z.cavePressure){const c=z.cavePressure;if(c.visits>=3)b.textContent='PEĆINA · 3/3 ULASKA';else if((N.solo?N.soloTick:N.tick)<c.nextEntry)b.textContent='PEĆINA · SAČEKAJ '+Math.ceil((c.nextEntry-(N.solo?N.soloTick:N.tick))/30)+'s';else if(!(z.done&4)&&z.rope)b.textContent='ULAZ U PEĆINU · '+(3-c.visits)+' PREOSTALO'}b.onclick=()=>requestExp(id)}
// V220 original temple illustration: orthographic 3/4 façade, front stairs and stone roof.
// Build the full-resolution sprite once per key state. Render only when its bounds are visible.
const templeArtCache=new Map(),TEMPLE_ART_W=144,TEMPLE_ART_H=156;
function templeEntranceSprite(open){
 const key=open?1:0;if(templeArtCache.has(key))return templeArtCache.get(key);
 const canvas=document.createElement('canvas');canvas.width=TEMPLE_ART_W*2;canvas.height=TEMPLE_ART_H*2;
 const c=canvas.getContext('2d');if(!c)return null;c.scale(2,2);c.translate(72,121);
 const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
 const poly=(points,fill,edge)=>{c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.closePath();c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1.2;c.stroke()}};
 const line=(x,y,xx,yy,col,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const oval=(x,y,rx,ry,col)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()};
 // Low stone platforms read as the original game's cottage foundations.
 oval(5,12,64,19,'#101b1599');
 poly([[-54,-13],[51,-13],[62,12],[-59,12]],'#77796a','#444b41');
 rect(-59,12,121,6,'#4b5046');
 poly([[-49,-23],[48,-23],[54,-7],[-54,-7]],'#a19e84','#585b4e');
 // The footprint is at the original portal; the upper silhouette is visual elevation.
 rect(-46,-72,92,64,'#514f45');rect(-43,-69,86,60,'#76796a');
 for(let row=0;row<5;row++){const y=-68+row*12;line(-43,y,43,y,'#4b5148');for(let x=-40+(row%2)*12;x<43;x+=24)line(x,y,x,y+12,'#55594e')}
 // Two side wings with slabs, weathered blocks and roof caps.
 for(const side of [-1,1]){
  const x=side*43-13;
  rect(x,-67,26,57,'#5c6055');rect(x+2,-66,22,49,side<0?'#888b76':'#737969');
  poly([[x-3,-68],[x+21,-68],[x+29,-77],[x+5,-77]],'#b1ab8e','#52564c');
  rect(x-3,-68,32,5,'#535a4e');
  line(x+3,-49,x+22,-49,'#4c5449');line(x+3,-33,x+22,-33,'#4c5449');
  line(x+14,-64,x+14,-49,'#596052');line(x+8,-49,x+8,-33,'#596052');
  rect(x+3,-15,20,6,'#a39e83');
 }
 // Tiered top and a shallow triangular pediment, aligned to the screen's axes.
 poly([[-49,-77],[49,-77],[44,-99],[-42,-99]],'#999d86','#4d5449');
 poly([[-42,-99],[0,-113],[44,-99],[0,-90]],'#b3ad91','#686b5a');
 poly([[-42,-99],[0,-90],[0,-108]],'#888c77');
 poly([[0,-108],[0,-90],[44,-99]],'#c1b99a');
 poly([[-53,-77],[0,-98],[53,-77]],'#bcb59b','#555b4d');
 poly([[-40,-79],[0,-94],[40,-79]],'#727b6a');
 rect(-53,-77,106,7,'#d0c5a3');rect(-50,-70,100,5,'#656c5b');
 // Medallion: the temple's carved sun, not a modern portal circle.
 oval(0,-83,7.5,6,'#555c4d');oval(0,-83,4.4,3.4,'#c5aa69');
 for(const side of [-1,1]){line(side*11,-83,side*17,-83,'#9f936c');line(side*9,-86,side*12,-89,'#9f936c')}
 // Recessed arched gate. Lock and unlocked glow are separate cached variants.
 c.beginPath();c.moveTo(-22,-12);c.lineTo(-22,-44);c.arc(0,-44,22,Math.PI,0);c.lineTo(22,-12);c.closePath();
 c.fillStyle='#a8a58b';c.fill();c.strokeStyle='#4a5145';c.lineWidth=2;c.stroke();
 c.beginPath();c.moveTo(-16,-12);c.lineTo(-16,-43);c.arc(0,-43,16,Math.PI,0);c.lineTo(16,-12);c.closePath();
 c.fillStyle=open?'#253d31':'#242b27';c.fill();
 for(let j=0;j<=6;j++){const a=Math.PI+j*Math.PI/6;line(Math.cos(a)*17,-43+Math.sin(a)*17,Math.cos(a)*22,-43+Math.sin(a)*22,'#575e51',1.2)}
 if(open){const light=c.createLinearGradient(0,-56,0,-12);light.addColorStop(0,'#1e342b');light.addColorStop(1,'#73977b');rect(-12,-39,24,26,light);poly([[0,-40],[4,-33],[0,-26],[-4,-33]],'#c5edb0')}
 else {rect(-13,-38,26,25,'#564537');for(let x=-10;x<=10;x+=5)line(x,-38,x,-13,'#322c24');line(-13,-18,13,-18,'#8b7657',2);rect(-3,-29,6,6,'#ccaa65');c.strokeStyle='#ccaa65';c.lineWidth=1.5;c.beginPath();c.arc(0,-29,3,Math.PI,0);c.stroke()}
 // Front columns with plinths, carved capitals and warm braziers.
 for(const side of [-1,1]){
  const x=side*31;
  rect(x-8,-13,16,7,'#5f6658');rect(x-9,-17,18,4,'#b6ae90');
  rect(x-5,-57,10,39,'#b3ad90');rect(x+2,-57,3,39,'#7e816b');line(x-2,-55,x-2,-20,'#d0c5a5',1);
  rect(x-9,-63,18,6,'#aaa78d');rect(x-7,-60,14,3,'#c5ba98');
  rect(x-3,-48,6,9,'#6b6450');oval(x,-49,5,3,'#d4aa64');poly([[x-3,-49],[x,-58],[x+3,-49]],'#e8c47a');
 }
 // Wide, shallow stair treads, no new blocking geometry.
 for(let i=0;i<4;i++){const y=-10+i*7,w=38+i*8;rect(-w/2,y,w,7,i%2?'#9b9a83':'#a6a48b');rect(-w/2,y+5,w,2,'#6f7463');line(-w/2+2,y+1,w/2-2,y+1,'#c3bca0')}
 // Hand-placed moss and chipped edges: deterministic, no per-frame random work.
 for(const [x,y] of [[-47,-12],[44,-18],[-40,-68],[43,-74],[-31,8],[51,3],[-48,-39],[19,-99]]){
  oval(x,y,5,2.4,'#607650');oval(x+3,y-1,3,1.5,'#84926a');
 }
 templeArtCache.set(key,canvas);return canvas;
}
function templePortalVisible(p,view){return p.x>=view.left-72&&p.x<=view.right+72&&p.y>=view.top-35&&p.y<=view.bottom+121}
function arenaTemplePortal(view){
 const z=N.expedition;if(!z||z.id||(!N.solo&&!N.expSupported))return null;
 const p=z.portals.find(o=>o.id===1);return p&&templePortalVisible(p,view)?p:null;
}
function drawArenaTempleEntrance(g,p){
 const sprite=templeEntranceSprite(!!N.expedition?.key);if(sprite)g.drawImage(sprite,p.x-72,p.y-121,TEMPLE_ART_W,TEMPLE_ART_H);
 g.save();g.textAlign='center';g.font='bold 11px system-ui';g.strokeStyle='#172822';g.lineWidth=3;g.strokeText('TEMPLE',p.x,p.y-116);g.fillStyle='#fff1cb';g.fillText('TEMPLE',p.x,p.y-116);g.restore();
}
function drawExp(g,view){const z=N.expedition;if(!z||(!N.solo&&!N.expSupported))return;if(z.id===1){g.fillStyle='#303b40';g.strokeStyle='#87918c';g.lineWidth=2;for(const o of N.world.obstacles){if(o.x>view.right||o.y>view.bottom||o.x+o.w<view.left||o.y+o.h<view.top)continue;g.fillRect(o.x,o.y,o.w,o.h);g.strokeRect(o.x,o.y,o.w,o.h)}}
 if(z.id===2){
  // Original fixed exit arch, rest alcove and hidden cracked-wall clue.
  const mark=(p,r,render)=>{
   if(p.x+r<view.left||p.x-r>view.right||p.y+r<view.top||p.y-r>view.bottom)return;
   g.save();g.translate(p.x,p.y);render();g.restore();
  };
  mark(EXP_CAVE_EXIT,55,()=>{
   g.fillStyle='#12374685';g.beginPath();g.ellipse(0,7,40,23,0,0,Math.PI*2);g.fill();
   g.strokeStyle='#8dddf0';g.lineWidth=3;g.beginPath();g.ellipse(0,3,34,21,0,0,Math.PI*2);g.stroke();
   g.fillStyle='#c4f4ff';g.font='bold 12px system-ui';g.textAlign='center';g.fillText('IZLAZ',0,-31);
  });
  if(!z.restUsed)mark(EXP_CAVE_REST,85,()=>{
   g.strokeStyle='#81bba6';g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.arc(0,0,57,0,Math.PI*2);g.stroke();g.setLineDash([]);
   g.fillStyle='#c2f5d7';g.font='bold 11px system-ui';g.textAlign='center';g.fillText('ODMOR · +18% HP',0,-60);
  });
  if(!expCaveSecretOpen(N.breakState))mark({x:540,y:554},55,()=>{
   g.fillStyle='#d9d0ff';g.font='bold 15px system-ui';g.textAlign='center';g.fillText('?',0,-35);
  });
 }
 const marks=z.id?(z.id===2?[]:[{...EXP_EXIT,id:0},...(z.id===1&&!z.core?[{...EXP_CORE,id:4}]:[])]):[...z.portals];if(z.keyDrop&&!z.id)marks.push({...z.keyDrop,id:3});for(const p of marks){if(p.id===1&&!z.id)continue;if(p.x<view.left-40||p.x>view.right+40||p.y<view.top-40||p.y>view.bottom+40)continue;g.save();g.translate(p.x,p.y);
 if(p.id===2&&!z.id){
  // Original Classic cave silhouette, without coupling to Classic's separate save state.
  g.fillStyle='#0b1114b8';g.beginPath();g.ellipse(0,35,69,20,0,0,Math.PI*2);g.fill();
  g.fillStyle='#303839';g.strokeStyle='#788786';g.lineWidth=5;g.beginPath();g.moveTo(-61,20);g.lineTo(-55,-22);g.lineTo(-37,-58);g.lineTo(-9,-77);g.lineTo(29,-60);g.lineTo(57,-20);g.lineTo(64,20);g.closePath();g.fill();g.stroke();
  g.fillStyle='#090e13';g.beginPath();g.ellipse(0,3,38,48,0,0,Math.PI*2);g.fill();g.strokeStyle='#756b49';g.lineWidth=3;g.beginPath();for(let i=0;i<3;i++){const y=12+i*9;g.moveTo(-17,y);g.lineTo(17,y)}g.stroke();g.fillStyle='#e0d4a3';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText('CAVE',0,-82);if(!z.rope){g.fillStyle='#d7b775';g.font='bold 17px sans-serif';g.fillText('⌁',0,-28)}g.restore();continue;
 }
 g.fillStyle=p.id===3?'#f7d77e':'#90c9c6';g.strokeStyle='#102725';g.lineWidth=3;g.beginPath();g.arc(0,0,p.id===3?9:24,0,Math.PI*2);g.fill();g.stroke();g.font='bold 11px system-ui';g.textAlign='center';g.fillStyle='#fff1cb';g.fillText(['IZLAZ','TEMPLE','PEĆINA','KLJUČ TROLA','DIJAMANT'][p.id],0,-30);g.restore()}}

function resetArenaBreakables(world){N.breakState=arenaBreakInit(world);N.breakRevision=-1;N.breakSupported=false;N.woodFx=[]}
function arenaWoodBurst(i){if(!N.woodFx)N.woodFx=[];N.woodFx.push({id:i.id,x:i.x,y:i.y,at:performance.now()});if(N.woodFx.length>24)N.woodFx.shift()}
function drawArenaWoodFx(g,view,now){const fx=N.woodFx;if(!fx?.length)return;N.woodFx=fx.filter(p=>now-p.at<420);g.save();
 for(const p of N.woodFx){if(p.x<view.left-50||p.x>view.right+50||p.y<view.top-50||p.y>view.bottom+50)continue;const t=Math.max(0,(now-p.at)/420);g.globalAlpha=1-t;
  for(let i=0;i<6;i++){const a=(i*2.399963+p.id*.73),d=8+t*38;g.save();g.translate(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d);g.rotate(a+t*3);g.fillStyle=i%2?'#9c7952':'#6f4f32';g.fillRect(-4,-2,8,4);g.restore()}
 }g.restore()}
function applyArenaBreakPacket(packet){if(!N.breakSupported||!N.breakState||!Array.isArray(packet)||packet[0]===N.breakRevision)return;
 const prior=N.breakRevision>=0?new Set(N.breakState.items.filter(i=>i.hp<=0).map(i=>i.id)):null,oldObs=N.world.obstacles;
 if(arenaBreakRestore(N.breakState,N.world,packet)){if(prior)for(const i of N.breakState.items)if(i.hp===0&&!prior.has(i.id))arenaWoodBurst(i);N.breakRevision=packet[0];if(oldObs!==N.world.obstacles)arenaMapBase=null}}
function drawArenaFieldKits(g,view){
 for(const k of N.breakState?.kits||[]){if(k.x<view.left||k.x>view.right||k.y<view.top||k.y>view.bottom)continue;
  g.save();g.translate(k.x,k.y);g.fillStyle='#e7dbb9';g.strokeStyle='#57483b';g.lineWidth=2;g.fillRect(-10,-8,20,16);g.strokeRect(-10,-8,20,16);g.fillStyle='#b34b48';g.fillRect(-2,-6,4,12);g.fillRect(-6,-2,12,4);g.restore()}
}
function moveLocal(p,dx,dy){
 if(N.solo&&N.explore?.vow==='harvest'&&typeof p.id==='number'){dx*=1.08;dy*=1.08}
 const oldX=p.x,oldY=p.y,w=N.world,r=p.bodyRadius||w.r||14,free=(x,y)=>nearbyObstacles(w,x,y,r).every(o=>{
  if(x+r<o.x||x-r>o.x+o.w||y+r<o.y||y-r>o.y+o.h)return true;
  const qx=clamp(x,o.x,o.x+o.w),qy=clamp(y,o.y,o.y+o.h);
  return (x-qx)**2+(y-qy)**2>=r*r;
 });
 const steps=Math.max(1,Math.min(40,Math.ceil(Math.hypot(dx,dy)/(w.r*.55))));
 for(let i=0;i<steps;i++){const x=clamp(p.x+dx/steps,r,w.w-r);if(free(x,p.y))p.x=x;const y=clamp(p.y+dy/steps,r,w.h-r);if(free(p.x,y))p.y=y;}
 if(p.bodyRadius)p.heavyGait=(p.heavyGait||0)+Math.hypot(p.x-oldX,p.y-oldY)/9;
}
// Network health is separate from FPS; WebSocket gaps are missed snapshots, not raw UDP loss.
function arenaMemoryStats(){const history=N.mobHistory||[];return {historyFrames:history.length,historyEntries:history.reduce((n,h)=>n+h.positions.size+h.heroes.size,0),pendingInputs:N.pending?.length||0,spellDedupe:spellSeen.size,spellEffects:spellFx.length,pathFields:N.soloCrowd?.cachedFields??null,heapBytes:Number.isFinite(performance.memory?.usedJSHeapSize)?performance.memory.usedJSHeapSize:null}}
function arenaNetHealth(age,rtt,jitter){return age>=8000?'reconnect':age>=3000?'stalled':age>=500||(rtt??0)>=250||jitter>=80?'unstable':'ok'}
function arenaNetWatch(now){
 if(N.solo||N.phase!=='running'||!N.ws||N.ws.readyState!==1)return 'ok';
 // V240: unchanged authoritative tick is intentional during forge freeze; no false reconnect.
 if(FORGE_STATE.phase==='paused'){N.netStalled=false;N.lastState=now;N.pending=[];N.delta={x:0,y:0};return 'ok'}
 const age=Math.max(0,now-(N.lastState||N.netStartedAt||now)),health=arenaNetHealth(age,N.diagRtt,N.arrivalJitter||0);
 if(age>=3000&&!N.netStalled){N.netStalled=true;N.pending=[];N.delta={x:0,y:0};N.reviveHeld='';spellAim=null;N.rejoinCorrection=true;}
 if(health==='reconnect'&&now-(N.netResyncAt??-30000)>=30000){N.netResyncAt=now;N.netRecoveries=(N.netRecoveries||0)+1;try{N.ws.close(4001,'snapshot timeout')}catch{}}
 return health;
}
function snapshot(m){
 if(!Number.isInteger(m.tick)||m.tick<=N.tick||!Array.isArray(m.players))return;
 const arrived=performance.now(),previousTick=N.tick;
 if(previousTick>=0){const missing=Math.max(0,Math.floor((m.tick-previousTick)/2)-1);N.netMissing=(N.netMissing||0)+missing;if(m.tick-previousTick>=16||N.netStalled){N.pending=[];N.delta={x:0,y:0};N.mobHistory=[];N.mobRenderTick=null;N.rejoinCorrection=true;N.netCorrections=(N.netCorrections||0)+1;}}
 N.netStalled=false;if(Number.isSafeInteger(m.netSkipped)&&m.netSkipped>=0)N.netServerSkipped=m.netSkipped;if(Number.isSafeInteger(m.checkpointErrors)&&m.checkpointErrors>=0)N.checkpointErrors=m.checkpointErrors;
 // A checkpoint rollback can reuse earlier effect IDs; reset the dedupe only then.
 if(Number.isInteger(N.rejoinPreviousTick)){if(m.tick<N.rejoinPreviousTick){spellSeen.clear();clearArenaCombatFx()}N.rejoinPreviousTick=null;}
 if(previousTick>=0&&N.lastState&&m.tick-previousTick<=30){
  const variation=Math.min(250,Math.abs((arrived-N.lastState)-(m.tick-previousTick)*1000/30));
  N.arrivalJitter=(N.arrivalJitter||0)*.85+variation*.15;
  N.interpolationTicks=clamp(3+Math.ceil(N.arrivalJitter/34),3,7);
 }
 N.tick=m.tick;N.runElapsedTicks=Number.isSafeInteger(m.runElapsedTicks)&&m.runElapsedTicks>=0?m.runElapsedTicks:Math.max(0,m.tick);N.lastState=arrived;if(magicSupported&&Array.isArray(m.spell)&&Number.isFinite(m.spell[0])&&Number.isFinite(m.spell[1])&&Array.isArray(m.spell[2])&&m.spell[2].length===8){spellView=m.spell;spellSeq=Math.max(spellSeq,Number(m.spell[3])||0)}N.serverMs=Number(m.ms)||0;
 if(Number.isFinite(m.serverNow))N.serverNow=m.serverNow;
 if(typeof m.globalPaused==='boolean'&&LAB_PAUSE.paused!==m.globalPaused){LAB_PAUSE.paused=m.globalPaused;refreshArenaPauseVote()}
 if(Array.isArray(m.allies))LAB_REMOTE={...(LAB_REMOTE||{}),allies:m.allies.slice(0,3).map(a=>({id:a[0],x:a[1]/10,y:a[2]/10,hp:a[3],lastAttack:a[4]}))};
 N.diagSnapshots=(N.diagSnapshots||0)+1;
 const priorWave=N.wave,priorChoice=N.choice?.seq;
 const weaponHits=new Map();
 for(const row of m.players){
  if(Array.isArray(row)&&/^p[1-6]$/.test(row[0])&&Number.isInteger(row[8])&&row[8]>=0)
   weaponHits.set(row[8],ARENA_CLASSIC_WEAPONS[row[24]]?row[24]:(row[0]===N.id?localArenaLook().weapon:N.looks.get(row[0])?.look?.weapon||'sword'));
 }
 if(Number.isInteger(m.wave)&&m.wave>0&&m.wave<1000)N.wave=m.wave;
 if(m.waveState==='play'||m.waveState==='between')N.waveState=m.waveState;
 if(Number.isFinite(m.waveAt))N.waveAt=m.waveAt;
 N.choice=m.choice&&Number.isInteger(m.choice.seq)&&typeof m.choice.owner==='string'?
  {id:m.choice.id,kind:m.choice.kind==='xp'?'xp':'chest',level:Number(m.choice.level)||1,owner:m.choice.owner,ropeBonus:m.choice.kind==='chest'&&m.choice.ropeBonus===true,options:Array.isArray(m.choice.options)?m.choice.options.filter(k=>ARENA_CORE_REWARDS.includes(k)||ARENA_EXTRA_REWARDS.includes(k)).slice(0,3):ARENA_CORE_REWARDS,seq:m.choice.seq,until:m.choice.until}:null;
 if(LAB_SERVER_BUILD>=168&&Array.isArray(m.drops))N.drops=m.drops.slice(0,85)
  .filter(d=>Array.isArray(d)&&Number.isInteger(d[0])&&Number.isFinite(d[1])&&Number.isFinite(d[2]))
  .map(d=>({id:d[0],x:d[1]/10,y:d[2]/10,value:Number(d[3])||7}));
 N.rewardPacket=N.accountSupported?m.awards:null;applyExp(m.expedition);applyRule(m.rule);N.pings=N.pingSupported&&Array.isArray(m.pings)?m.pings.filter(a=>Array.isArray(a)&&a.length===6&&/^p[1-6]$/.test(a[0])&&a.slice(1).every(Number.isFinite)).slice(0,6):[];applyArenaBreakPacket(m.breakables);applyArenaExplorePacket(m.arenaExplore);applyArenaRescue(m.rescue,m.rescueGuard);
 N.weaponDrops=Array.isArray(m.weaponDrops)?m.weaponDrops.slice(0,6).filter(d=>Array.isArray(d)&&Number.isSafeInteger(d[0])&&Number.isFinite(d[1])&&Number.isFinite(d[2])&&ARENA_CLASSIC_WEAPONS[d[3]]).map(d=>({id:d[0],x:d[1]/10,y:d[2]/10,weapon:d[3]})):[];
 if(Array.isArray(m.chests))N.chests=m.chests.slice(0,16)
  .filter(c=>Array.isArray(c)&&Number.isInteger(c[0])&&Number.isFinite(c[1])&&Number.isFinite(c[2]))
  .map(c=>({id:c[0],x:c[1],y:c[2],opened:!!c[3],style:c[4]===1?'arena':'classic'}));
 if(N.wave>priorWave)A()?.play('wave');
 if(N.choice&&N.choice.seq!==priorChoice){A()?.play('chest');N.choiceUiId=''}
 if(!N.choice&&priorChoice!==undefined)A()?.play('choose');
 if(Number.isInteger(m.totalMobs)&&m.totalMobs>=0&&m.totalMobs<=160)N.hordeTotal=m.totalMobs;
 N.waveTotal=Number.isInteger(m.waveTotal)&&m.waveTotal>=0&&m.waveTotal<=20100?m.waveTotal:N.hordeTotal;
 const prevAcid=new Set((N.acidShots||[]).map(s=>s.id));N.acidShots=Array.isArray(m.acid)?m.acid.slice(0,60).filter(s=>Array.isArray(s)&&s.length===5&&s.every(Number.isFinite)).map(s=>({id:s[0],x:s[1]/10,y:s[2]/10,vx:s[3],vy:s[4]})):[];if(N.me&&N.acidShots.some(s=>!prevAcid.has(s.id)&&(s.x-N.me.x)**2+(s.y-N.me.y)**2<550**2))B().arenaWormSound?.();
 N.finalHuntStage=Number.isInteger(m.finalHunt)&&m.finalHunt>=0&&m.finalHunt<=4?m.finalHunt:0;
 N.waveReserve=Number.isInteger(m.waveReserve)&&m.waveReserve>=0&&m.waveReserve<=N.waveTotal?m.waveReserve:0;
 const batch=Number.isInteger(m.waveBatch)?m.waveBatch:0,batchChanged=N.waveBatch!==batch;N.waveBatch=batch;
 if(Array.isArray(m.mobs)){
  // Normal ingress appends mobs; keep the shared render clock and hero history.
  const progressive=N.rule?.mode==='normal'&&!LAB_REMOTE?.enabled;
  const waveChanged=N.wave!==priorWave||(!progressive&&batchChanged);
  if(waveChanged){for(const sample of N.mobHistory)sample.positions.clear();}
  const previous=new Map(waveChanged?[]:N.mpMobs.map(q=>[q.id,q]));
  N.mpMobs=m.mobs.filter(q=>Array.isArray(q)&&Number.isInteger(q[0])&&q[0]>=0&&(q[0]<267||(N.expSupported&&((N.expedition?.id===1&&q[0]>=270&&q[0]<290)||(N.expedition?.id===2&&q[0]>=270&&q[0]<282)))||(N.expSupported&&N.expedition?.id&&q[0]>=300&&q[0]<=332))&&
   Number.isFinite(q[1])&&Number.isFinite(q[2])&&Number.isFinite(q[3])).map(q=>{
   const prev=previous.get(q[0]),x=q[1]/10,y=q[2]/10,attackTick=Number(q[5])||-100;
   if(prev&&attackTick>0&&attackTick!==prev.attackTick)
    A()?.play('enemy',{sourceId:q[0],x,y,listenerX:N.me?.x??x,listenerY:N.me?.y??y,gain:.4});
   const hitTick=Number(q[4])||0;
   if(!Array.isArray(m.combatFx)&&prev&&hitTick>0&&hitTick!==prev.hitTick)
    A()?.play('hit',{weapon:weaponHits.get(q[0])||'sword',variant:hitTick,x,y,listenerX:N.me?.x??x,listenerY:N.me?.y??y,gain:.48});
   const mob=prev||{id:q[0],x,y,animDistance:0,animX:x,animY:y,facing:1,movingUntil:0};
   if(Number.isSafeInteger(q[15])&&q[15]>0&&mob.huntWarp!==q[15]){for(const sample of N.mobHistory)sample.positions.delete(mob.id);mob.x=x;mob.y=y;mob.animX=x;mob.animY=y;mob.huntWarp=q[15]}
   mob.tx=x;mob.ty=y;mob.hp=q[3];mob.maxHp=Number(q[6])||35;
   mob.hitTick=Number(q[4])||0;mob.attackTick=attackTick;mob.labFrozen=q[7]===1;mob.kind=ARENA_KINDS[q[8]]||'goblin';mob.heavyAngle=(Number(q[10])||0)/100;mob.heavyCast=Array.isArray(q[11])&&q[11].length>=5&&q[11].every(Number.isFinite)?{x:q[11][0],y:q[11][1],r:q[11][2],start:q[11][3],end:q[11][4],kind:q[11][5]||0,angle:q[11][6]||0,length:q[11][7]||0}:null;mob.heavyPhase=Number(q[12])||1;mob.heavyGait=Number.isFinite(q[13])?q[13]/100:0;mob.wormWindup=m.tick+(Number(q[9])||0);mob.wormAngle=(Number(q[10])||0)/100;mob.wormFaceTarget=Number.isInteger(q[14])&&q[14]>=1&&q[14]<=6?'p'+q[14]:'';
   return mob;
  });
  // Fixed-size position history: up to 80 goblins, six small network snapshots.
  // Render two network frames behind to hide 15Hz arrivals and mild jitter.
  N.mobHistory.push({tick:m.tick,positions:new Map(N.mpMobs.map(q=>[q.id,[q.tx,q.ty,q.heavyGait||0,q.heavyAngle||0]])),heroes:new Map(m.players.filter(row=>Array.isArray(row)&&/^p[1-6]$/.test(row[0])&&Number.isFinite(row[1])&&Number.isFinite(row[2])).map(row=>[row[0],[row[1]/10,row[2]/10,!!row[5]]]))});
  if(N.mobHistory.length>12)N.mobHistory.shift();
 }
 for(const row of m.players){
  if(!Array.isArray(row)||!/^p[1-6]$/.test(row[0]))continue;
  const [id,xx,yy,hp,attackTick,online,knocked,attackDir,attackTarget]=row;
  if(!Number.isFinite(xx)||!Number.isFinite(yy))continue;
  const x=xx/10,y=yy/10;let p=N.players.get(id);
  if(!p){p={id,x,y,tx:x,ty:y};N.players.set(id,p)}
  const previousAttack=p.attackTick,previousCollected=p.xpCollected,previousLevel=p.level;
  p.tx=x;p.ty=y;p.hp=hp;p.maxHp=Number(row[9])||100;p.kills=Number(row[10])||0;
  if(LAB_SERVER_BUILD>=168){
   p.level=Math.max(1,Number(row[11])||1);p.xp=Math.max(0,Number(row[12])||0);
   p.xpNeed=Math.max(1,Number(row[13])||160);p.xpCollected=Math.max(0,Number(row[14])||0);
   if(id===N.id&&Number.isInteger(previousCollected)&&p.xpCollected>previousCollected)
    A()?.play('xp',{gain:.6});
   if(id===N.id&&Number.isInteger(previousLevel)&&p.level>previousLevel){
    A()?.play('level',{gain:.7});
    announceArena('✦ NIVO '+p.level+' · IZABERI NADOGRADNJU');
   }
  }
  p.attackTick=attackTick;p.online=!!online;p.knocked=!!knocked;
   p.revivesUsed=Number(row[15])||0;p.reviveProgress=Number(row[16])||0;p.finalDead=row[17]===1;p.downedUntil=Number(row[18])||0;p.enemySlowUntil=Number(row[19])||0;const oldDash=p.dodgeUntil||0;p.dodgeUntil=Number(row[20])||0;p.dodgeReady=Number(row[21])||0;p.dodgeX=(Number(row[22])||0)/1000;p.dodgeY=(Number(row[23])||0)/1000;p.activeWeapon=ARENA_CLASSIC_WEAPONS[row[24]]?row[24]:undefined;p.secondaryWeapon=ARENA_CLASSIC_WEAPONS[row[25]]?row[25]:null;if(Number.isFinite(row[26]))p.speedMult=clamp(row[26],1,1.5);p.sosUsed=row[27]===1;if(Array.isArray(row[28])){const a=row[28];p.arenaKeys=Number(a[0])||0;p.arenaShards=Number(a[1])||0;p.guildMask=Number(a[2])||0;p.guildUnlocked=a[3]===1;p.burgerUntil=Number(a[4])||0;}if(id===N.id&&N.forgeSupported)applyArenaForge(p,m.forge);if(id===N.id&&N.legendSupported)p.legendMask=arenaLegendMask({legendMask:m.legend});if(id===N.id&&p.dodgeUntil>oldDash&&p.dodgeUntil>N.tick)A()?.play('step',{gain:1});
  if(Number.isInteger(attackTick)&&attackTick>0&&previousAttack!==undefined&&previousAttack!==attackTick){
   const myPosition=N.me||N.players.get(N.id)||p;
   A()?.play('swing',{weapon:p.activeWeapon||(id===N.id?localArenaLook().weapon:N.looks.get(id)?.look?.weapon)||B().getVillageHeroLook?.(id)?.weapon||'sword',variant:attackTick,
    x,y,listenerX:myPosition.x,listenerY:myPosition.y,sourceId:id,gain:id===N.id?1:.95,heroRemote:id!==N.id});
  }
  if(id===N.id){
   if(N.lastMyHp!==null&&hp<N.lastMyHp){
    N.hurtUntil=performance.now()+290;
    A()?.play('hurt',{gain:1});
   }
   N.lastMyHp=hp;
  }
  // Quantized angle and attack start tick come ONLY from the server.
  // No independent "nearest enemy" target choices per phone.
  if(Number.isInteger(attackDir)&&attackDir>=0&&attackDir<=255){
   p.attackAngle=attackDir/255*2*Math.PI-Math.PI;
   p.attackTarget=Number.isInteger(attackTarget)?attackTarget:-1;
  }
  if(id===N.id){
   N.me=p;const ack=Number(m.ack)||0;
   if(p.knocked||p.finalDead){N.pending=[];N.delta={x:0,y:0};p.x=x;p.y=y;N.stick.x=N.stick.y=0;}else N.watchId='';
   if(N.rejoinCorrection){N.rejoinCorrection=false;N.pending=[];N.delta={x:0,y:0};N.seq=Math.max(N.seq,ack);N.ack=ack;p.x=x;p.y=y;p.motion=null;}
   if(ack>N.ack){N.ack=ack;N.pending=N.pending.filter(e=>e.seq>ack)}
   let dx=N.delta.x,dy=N.delta.y;for(const item of N.pending){dx+=item.dx;dy+=item.dy}
   const n=Math.hypot(dx,dy);if(n>105){dx*=105/n;dy*=105/n}
   const targetX=x+dx,targetY=y+dy,err=Math.hypot(targetX-p.x,targetY-p.y);N.correction=err;
   if(err>170){p.x=targetX;p.y=targetY}
   else if(err>3){const t=clamp(err/135,.07,.24);p.x+=(targetX-p.x)*t;p.y+=(targetY-p.y)*t}
  }
 }
 arenaTeamAudioPulse(m.tick,arrived);
 // Process effect positions only after the authoritative zone and player positions.
 showArenaCombatEvents(m.combatFx,arrived);
 if(magicSupported&&Array.isArray(m.spellFx))for(const event of m.spellFx.slice(-18))showArenaSpell(event);
}

/* Local-only entry for the SAME V140 arena. Never creates a lobby, WebSocket or
   a Cloudflare request. Practice goblins are temporary test content (0 XP). */
// V154 solo stress-preview uses the SAME seed, safe grid and 60-80 creeps as server.
// V157 mirror the server's safe spawn grid and distance ranking.
function soloHordePoints(){
 if(N.soloSpawnCache)return N.soloSpawnCache;
 const points=[],inside=(x,y,r)=>N.world.obstacles.some(o=>{
  const px=clamp(x,o.x,o.x+o.w),py=clamp(y,o.y,o.y+o.h);
  return (x-px)**2+(y-py)**2<r*r;
 });
 for(let row=0;row<24;row++)for(let col=0;col<24;col++){
  const x=98+col*174,y=98+row*174;
  if(inside(x,y,33)||
   [[1790,2025],[2220,2140],[2730,2380]].some(([cx,cy])=>(cx-x)**2+(cy-y)**2<70**2))continue;
  points.push([x,y]);
 }
 let seed=1572026;
 for(let i=points.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=seed%(i+1);[points[i],points[j]]=[points[j],points[i]];
 }
 return N.soloSpawnCache=points;
}
// BEGIN V211 STAGGERED INGRESS — bounded, deterministic, shared by Solo and relay.
// V232: approach the Classic opening tempo while retaining kill-based waves.
function arenaIngressTotal(wave){return Math.min(180,12+Math.max(0,wave-1)*8)}
function arenaIngressCap(wave){return Math.min(38,12+Math.floor(Math.max(0,wave-1)*1.5))}
function arenaIngressFirst(wave){return Math.min(9,4+Math.floor((wave-1)/4)+(wave%10===0?3:0))}
function arenaIngressInterval(wave){return Math.max(36,96-6*Math.max(0,wave-1))}
function arenaIngressBatch(wave){return Math.min(4,1+Math.floor(Math.max(0,wave-1)/3))}
function arenaIngressSpeed(m,wave){if(!['troll','boss','rotfiend','werewolfAlpha','dragon'].includes(m.kind))m.moveSpeed=Math.round((m.moveSpeed||98)*Math.min(1,.67+Math.max(0,wave-1)*.018));return m}
function arenaIngressPick(points,count,players,mobs,world,batch){
 const living=[...players.values()].filter(p=>p.hp>0&&!p.knocked&&!p.finalDead&&p.online!==false);
 if(!living.length)for(const p of players.values())if(p.hp>0&&!p.knocked)living.push(p);
 if(!living.length)return [];
 const sectors=Array.from({length:8},()=>[]),used=mobs.filter(m=>m.hp>0);
 for(let i=0;i<points.length;i++){const pt=points[i],x=pt[0],y=pt[1];if(x<1020&&y<1020)continue;
  let nearest=null,ds=Infinity;for(const p of living){const d=(x-p.x)**2+(y-p.y)**2;if(d<ds){ds=d;nearest=p}}
  if(ds<620**2||ds>1500**2||used.some(m=>(m.x-x)**2+(m.y-y)**2<96**2))continue;
  const angle=Math.atan2(y-nearest.y,x-nearest.x),sector=(Math.floor((angle+Math.PI)/(Math.PI/4))+8)%8;
  sectors[sector].push({pt,dist:Math.sqrt(ds),rank:Math.abs(Math.sqrt(ds)-690),i});
 }
 for(const group of sectors)group.sort((a,b)=>a.rank-b.rank||a.i-b.i);
 const out=[];for(let pass=0;pass<3&&out.length<count;pass++)for(let i=0;i<8&&out.length<count;i++){
  const group=sectors[(batch*3+i*3)%8];while(group.length){const q=group.shift(),[x,y]=q.pt;if(!arenaAcidClear(world,x,y,x,y,35)||out.some(a=>(a.pt[0]-x)**2+(a.pt[1]-y)**2<100**2))continue;out.push(q);break}
 }
 return out;
}
function arenaIngressReinforce(mobs,reserve,wave,batch,tick,make,urgent=false){
 if(reserve<=0||tick%(urgent?30:arenaIngressInterval(wave))!==0)return 0;
 const alive=mobs.reduce((n,m)=>n+(m.hp>0?1:0),0);
 // Recycle expired corpses only after their interpolation history can no longer reference them.
 for(let i=mobs.length-1;i>=0;i--)if(mobs[i].hp<=0&&tick>(mobs[i].deadUntil||0)+30)mobs.splice(i,1);
 const n=Math.min(reserve,Math.max(0,arenaIngressCap(wave)-alive),urgent?Math.max(3,arenaIngressBatch(wave)):arenaIngressBatch(wave));
 if(n<=0)return 0;
 const slots=new Set(mobs.map(m=>m.id)),free=[];for(let i=0;i<160;i++)if(i!==95&&!slots.has(i))free.push(i);
 const fresh=make(Math.min(n,free.length),batch+1),added=Math.min(fresh.length,free.length);
 for(let i=0;i<added;i++){const m=fresh[i];m.id=free[i];m.bornWave=wave;m.attackAt=tick+30+(i%3)*7;m.prevX=m.x;m.prevY=m.y;m.vx=m.vy=0;m.deadUntil=0;mobs.push(m)}
 return added;
}
// END V211 STAGGERED INGRESS
// BEGIN V268 CONTINUOUS WAVE
function arenaCarryReady(mobs,reserve,wave){
 if(reserve>0)return false;
 let current=0,total=0;for(const m of mobs)if(m.hp>0){total++;if(!m.bornWave||m.bornWave===wave)current++}
 return current<=3&&total<=Math.max(3,arenaIngressCap(wave+1)-arenaIngressFirst(wave+1));
}
function arenaCarryMerge(old,fresh,wave,tick){
 const carry=old.filter(m=>m.hp>0);for(const m of carry){m.bornWave=m.bornWave||Math.max(1,wave-1);m.huntBoost=1;m.huntAge=0;m.huntStall=0;m.huntSample=null;m.huntCloseStall=0;m.huntCloseSample=null}
 const used=new Set(carry.map(m=>m.id));for(const m of fresh){
  if(used.has(m.id)){let id=0;while(id<160&&(id===95||used.has(id)))id++;if(id>=160)throw Error('carry slots exhausted');m.id=id}
  used.add(m.id);m.bornWave=wave;m.attackAt=Math.max(m.attackAt||0,tick+30);
 }
 return carry.concat(fresh);
}
// END V268 CONTINUOUS WAVE

function buildSoloWave(wave,requested=LAB.customCount===null?labDefaultCount(wave):LAB.customCount,batch=0,ingress=false,carry=[]){
 const points=soloHordePoints(),count=Math.min(160,requested,points.length);
 const alive=[...N.players.values()].filter(p=>p.hp>0&&!p.knocked);
 const shift=(Math.max(1,wave)*17+batch*31)%points.length;
 const ranked=(ingress?[]:points).map((pt,i)=>({
  pt,i,dist:alive.length?Math.min(...alive.map(p=>Math.hypot(pt[0]-p.x,pt[1]-p.y))):9999
 }));
 const safe=ranked.filter(item=>item.dist>=470&&!(item.pt[0]<1020&&item.pt[1]<1020));
 safe.sort((a,b)=>Math.abs(a.dist-740)-Math.abs(b.dist-740)||
  ((a.i+shift)%points.length)-((b.i+shift)%points.length));
 const spawnList=(ingress?arenaIngressPick(points,count,N.players,batch?N.soloMobs:carry,N.world,batch):safe.slice(0,count)).map(({pt,dist},i)=>{
  const hp=Math.min(420,35+(wave-1)*9);
  return {id:i>=95?i+1:i,x:pt[0],y:pt[1],sx:pt[0],sy:pt[1],hp,maxHp:hp,
   moveSpeed:arenaMobSpeed(wave,i>=95?i+1:i),spawnDistance:Math.round(dist),attackAt:(i%4)*7,attackTick:-100,deadUntil:0,
   hitTick:-100,vx:0,vy:0,targetId:'',retargetAt:0,
   animDistance:0,animX:pt[0],animY:pt[1],facing:1,movingUntil:0};
 });
 if(batch===0&&wave===10&&spawnList.length){
  const pos=spawnList.pop();
  spawnList.push({...pos,id:95,kind:'troll',hp:900,maxHp:900,moveSpeed:98,
   attackAt:0,attackTick:-100,hitTick:-100,targetId:''});
 }
 const list=arenaHeavyWave(spawnList.map(m=>arenaWormVariant(m,wave,batch)),wave,batch,N.world);return ingress?list.map(m=>arenaIngressSpeed(m,wave)):list;
}

// Test-only actions: use the existing New Zone simulation, not legacy editor logic.
function nearSoloPoint(offset=0){
 const me=N.me||{x:250,y:250},world=N.world;
 const free=(x,y)=>{
  if(x<40||x>world.w-40||y<40||y>world.h-40)return false;
  return (world.obstacles||[]).every(o=>{
   const px=clamp(x,o.x,o.x+o.w),py=clamp(y,o.y,o.y+o.h);
   return (x-px)**2+(y-py)**2>=34*34
  });
 };
 for(let i=0;i<32;i++){
  const a=(i+offset)*2.39996,r=150+Math.floor(i/8)*40;
  const x=Math.round(me.x+Math.cos(a)*r),y=Math.round(me.y+Math.sin(a)*r);
  if(free(x,y))return {x,y};
 }
 return {x:450,y:450};
}
function soloLabAction(m){
 if(N.expedition?.id)return false;
 if(!N.solo||N.phase!=='running')return false;
 const a=m.action,int=(x,min,max,d)=>Number.isFinite(Number(x))?clamp(Math.round(Number(x)),min,max):d;
 const resetWave=()=>{startSoloHorde(N.soloWave);N.soloState='play';N.soloChoice=null;N.soloBetweenUntil=0;N.choiceUiId='';N.soloCrowd.clear()};
 const allowed=new Set(['wave','count','resetCount','resetWave','spawnMob','clearMobs','setMob','removeMob','toggleMobFreeze','freezeAI','godMode','enemyHp','spawnChest','clearChests','spawnAlly','clearAllies','spawnProp','clearProps','heal','damage','weapon','heroLook','undo','resetLab']);
 if(!allowed.has(a))return false;
 N.soloRewardBlocked=true;if(N.explore)N.explore.invalid=true;
 if(a==='undo'){
  if(!LAB_UNDO)return false;
  const old=LAB_UNDO;LAB_UNDO=null;
  LAB=old.lab;LAB_WEAPON=old.weapon;LAB_LOOK=old.look;
  N.soloWave=old.wave;N.soloState=old.state;N.soloMobs=old.mobs;N.soloTotal=old.total;N.soloReserve=old.reserve;N.soloBatch=old.batch;
  N.soloChests=old.chests;N.soloChoice=old.choice;N.soloBetweenUntil=old.between;
  N.me.hp=old.hp;N.me.maxHp=old.maxHp;N.me.damage=old.damage;N.me.speedMult=old.speedMult;
  N.soloCrowd.clear();N.soloAcc=0;N.uiAt=0;
  rememberLook('p1',(N.looks.get('p1')?.revision||0)+1,localArenaLook());
  window.NS160_LAB?.refresh();return true;
 }
 const previous=JSON.parse(JSON.stringify({lab:LAB,weapon:LAB_WEAPON,look:LAB_LOOK,
  wave:N.soloWave,state:N.soloState,mobs:N.soloMobs,total:N.soloTotal,reserve:N.soloReserve,batch:N.soloBatch,chests:N.soloChests,choice:N.soloChoice,
  between:N.soloBetweenUntil,hp:N.me.hp,maxHp:N.me.maxHp,damage:N.me.damage,speedMult:N.me.speedMult}));
 if(a==='wave'){N.soloWave=int(m.value,1,99,1);resetWave()}
 else if(a==='count'||a==='resetCount'){LAB.customCount=a==='resetCount'?null:int(m.value,1,80,60);resetWave()}
 else if(a==='resetWave')resetWave();
 else if(a==='spawnMob'){
  const kind=ARENA_KINDS.includes(m.kind)?m.kind:'goblin';
  if(kind==='troll')N.soloMobs=N.soloMobs.filter(m=>!(m.kind==='troll'&&m.hp<=0));
  const qty=kind==='troll'?1:int(m.quantity,1,10,1),ids=new Set(N.soloMobs.map(x=>x.id));
  if(kind==='troll'&&N.soloMobs.some(x=>x.kind==='troll'&&x.hp>0))return false;
  for(let i=0;i<qty&&N.soloMobs.filter(q=>q.hp>0).length<160;i++){
   let id=kind==='troll'?95:0;
   if(kind==='troll'&&ids.has(95))break;
   while(kind!=='troll'&&(ids.has(id)||id===95)&&id<161)id++;
   if(id>=161)break;
   const stat=arenaHeavyStats(kind,N.soloWave),p=nearSoloPoint(i+LAB.rev*7),hp=int(m.hp,1,10000,kind==='troll'?900:stat?.hp||(kind==='worm'?81:35));if(!arenaAcidClear(N.world,p.x,p.y,p.x,p.y,stat?.bodyRadius||20))continue;
   N.soloMobs.push({...stat,id,kind,moveSpeed:stat?.moveSpeed||(kind==='worm'?72:kind==='troll'?98:112),x:p.x,y:p.y,sx:p.x,sy:p.y,prevX:p.x,prevY:p.y,hp,maxHp:hp,
    attackAt:0,attackTick:-100,deadUntil:0,hitTick:-100,vx:0,vy:0,targetId:'',
    retargetAt:0,animDistance:0,animX:p.x,animY:p.y,facing:1,movingUntil:0});
   ids.add(id);
  }
  N.soloState='play';N.soloChoice=null;N.soloCrowd.clear();
 }else if(a==='clearMobs'){N.soloMobs=[];N.soloState='play';N.soloChoice=null;N.soloCrowd.clear()}
 else if(a==='setMob'){const mob=N.soloMobs.find(q=>q.id===int(m.id,0,160,-1));if(mob){mob.hp=mob.maxHp=int(m.hp,1,mob.kind==='troll'?2000:500,35)}}
 else if(a==='removeMob'){const id=int(m.id,0,160,-1);N.soloMobs=N.soloMobs.filter(q=>q.id!==id);N.soloCrowd.clear()}
 else if(a==='toggleMobFreeze'){const mob=N.soloMobs.find(q=>q.id===int(m.id,0,160,-1));if(mob){mob.labFrozen=!mob.labFrozen;mob.vx=mob.vy=0}}
 else if(a==='freezeAI')LAB.freezeAI=!!m.value;
 else if(a==='godMode')LAB.godMode=!!m.value;
 else if(a==='enemyHp'){const hp=int(m.value,1,500,35);for(const mob of N.soloMobs)if(mob.hp>0){mob.hp=hp;mob.maxHp=hp}}
 else if(a==='spawnChest'){
  if(N.soloChests.length>=12)return false;
  const p=nearSoloPoint();N.soloChests.push({id:1000+LAB.rev,x:p.x,y:p.y,opened:false,style:m.style==='arena'?'arena':'classic'});
 }else if(a==='clearChests'){N.soloChests=[];N.soloChoice=null}
 else if(a==='spawnAlly'){
  if(LAB.allies.length>=3)return false;
  const p=nearSoloPoint(LAB.allies.length);LAB.allies.push({id:++LAB.rev,x:p.x,y:p.y,hp:100,maxHp:100,lastAttack:-100});
 }else if(a==='clearAllies')LAB.allies=[];
 else if(a==='spawnProp'){
  if(LAB.props.length>=20||!['torch','banner','target'].includes(m.kind))return false;
  const p=nearSoloPoint(LAB.props.length);LAB.props.push({id:++LAB.rev,x:p.x,y:p.y,kind:m.kind});
 }else if(a==='clearProps')LAB.props=[];
 else if(a==='heal'){N.me.hp=N.me.maxHp}
 else if(a==='damage')N.me.damage=int(m.value,1,250,22);
 else if(a==='weapon'){
  if(!LAB_WEAPONS.has(m.value))return false;
  LAB_WEAPON=m.value;rememberLook('p1',(N.looks.get('p1')?.revision||0)+1,localArenaLook());
 }else if(a==='heroLook'){
  const appearance=m.look||{},skin=/^#[a-fA-F0-9]{6}$/.test(appearance.skin||'')?appearance.skin:'#d7b28f';
  LAB_LOOK={...LAB_LOOK,skin,
   heroClass:['warrior','ranger','mage','support'].includes(appearance.heroClass)?appearance.heroClass:'warrior',
   bodyStyle:['classic','slim','strong'].includes(appearance.bodyStyle)?appearance.bodyStyle:'classic',
   visualSize:clamp(Number(appearance.visualSize)||.79,.7,1.12)};
  rememberLook('p1',(N.looks.get('p1')?.revision||0)+1,localArenaLook());
 }else if(a==='resetLab'){
  LAB={enabled:false,freezeAI:false,godMode:false,customCount:null,allies:[],props:[],rev:LAB.rev+1};
  LAB_WEAPON=null;rememberLook('p1',(N.looks.get('p1')?.revision||0)+1,localArenaLook());resetWave();
 }
 if(a!=='resetLab')LAB.enabled=true;
 LAB_UNDO=previous;LAB.rev++;N.uiAt=0;window.NS160_LAB?.refresh();return true;
}
function stepSoloAllies(){
 for(const ally of LAB.allies){
  let nearest=null,best=380**2;
  for(const mob of N.soloMobs)if(mob.hp>0){
   const d=(mob.x-ally.x)**2+(mob.y-ally.y)**2;
   if(d<best){best=d;nearest=mob}
  }
  const target=nearest||N.me;if(!target)continue;
  const dx=target.x-ally.x,dy=target.y-ally.y,d=Math.hypot(dx,dy);
  if(d>(nearest?65:90))moveLocal(ally,dx/d*2.9,dy/d*2.9);
  if(nearest&&d<85&&N.soloTick-ally.lastAttack>=23){
   ally.lastAttack=N.soloTick;nearest.hitTick=N.soloTick;
   nearest.hp=Math.max(0,nearest.hp-14);
   if(nearest.hp===0)nearest.deadUntil=N.soloTick+105;
  }
 }
}
function startSoloHorde(wave,keep=false){
 const carry=keep?N.soloMobs.filter(m=>m.hp>0):[];
 N.finalHuntStage=0;
 N.acidShots=[];N.soloBatch=0;const progressive=!LAB.enabled&&LAB.customCount===null&&N.rule?.mode==='normal';N.soloTotal=progressive?arenaIngressTotal(wave):arenaRuleCount(N.rule,labDefaultCount(wave));N.soloMobs=buildSoloWave(wave,progressive?arenaIngressFirst(wave):LAB.customCount===null?arenaRuleCount(LAB.enabled?null:N.rule,labDefaultCount(wave)):LAB.customCount,0,progressive,carry);if(!LAB.enabled&&N.rule?.mode!=='defense'&&!N.expedition?.id)arenaCageGuardsPlace(N.soloMobs,N.rescue,N.world,wave);if(LAB.enabled||LAB.customCount!==null)N.soloTotal=N.soloMobs.length;N.soloReserve=Math.max(0,N.soloTotal-N.soloMobs.length);if(keep&&progressive){N.soloMobs=arenaCarryMerge(carry,N.soloMobs,wave,N.soloTick);N.soloTotal+=carry.length}
}
function nextSoloHorde(){
 if(!(N.soloReserve>0))return false;const next=buildSoloWave(N.soloWave,N.soloReserve,(N.soloBatch||0)+1);if(!next.length)return false;N.soloBatch=(N.soloBatch||0)+1;N.soloReserve-=next.length;N.acidShots=[];N.soloMobs=next;N.soloCrowd.clear();announceArena('STIŽE POJAČANJE · '+next.length);return true;
}
function soloWaveDone(){
 if(!LAB.enabled&&!N.explore?.invalid&&arenaRuleWave(N.rule,N.soloWave,N.players)){announceArena(N.rule.mode==='defense'?'SELO ODBRANJENO':'KAMPANJA ZAVRŠENA');return}
 N.soloState='between';const me=N.me;
 const chest={id:100+N.soloWave,x:clamp(me.x+62,35,N.world.w-35),
  y:clamp(me.y+62,35,N.world.h-35),opened:true};
 N.soloChests.push(chest);
 if(N.soloChests.length>12)N.soloChests=N.soloChests.slice(-12);
 N.soloChoice={id:chest.id,kind:'chest',options:arenaRewardOptions(N.me,N.soloChestSeq+1),ropeBonus:expChestRopeEligible(N.expedition,N.explore,chest.id,N.rule?.mode,LAB.enabled),seq:++N.soloChestSeq,owner:'p1',until:Date.now()+7000};
 N.choiceUiId='';A()?.play('chest');
}


 // BEGIN V263 NEW ZONE INDEPENDENT SOLO CHECKPOINT
 // This save belongs ONLY to the New Zone, never to Classic V259/V262.
 // Snapshot once per wave boundary, not during combat (no duplicate rewards).
 const NS263_SOLO_PREFIX='ns140_v263_solo_';
 function ns263SoloKey(){
  const id=String(B().getActiveAccount?.()?.id||'');
  return /^[a-zA-Z0-9_-]{1,40}$/.test(id)?NS263_SOLO_PREFIX+id:'';
 }
 function ns263SavedSolo(){
  const key=ns263SoloKey();if(!key)return null;
  let d;try{d=JSON.parse(localStorage.getItem(key)||'null')}catch{return null}
  if(!d||(d.schema!==1&&d.schema!==2)||d.account!==B().getActiveAccount?.()?.id||
     !/^[a-zA-Z0-9_-]{8,100}$/.test(String(d.runNonce||''))||
     !Number.isInteger(d.wave)||d.wave<1||d.wave>100||
     !Number.isFinite(d.tick)||d.tick<0||d.tick>100000000||
     !Number.isFinite(d.savedAt)||d.savedAt>Date.now()+60000||
     !['normal','rush','night','campaign','defense'].includes(d.mode)||
     d.hero?.id!=='p1'||!Number.isFinite(d.hero?.hp)||d.hero.hp<=0||
     !Number.isFinite(d.hero?.x)||!Number.isFinite(d.hero?.y)||
     (d.schema===2&&(!Array.isArray(d.mobs)||d.mobs.length>200||
       !['play','between'].includes(d.soloState)||
       !Number.isInteger(d.soloTotal)||d.soloTotal<0||d.soloTotal>20000)))return null;
  return d;
 }
 function ns263NotifySolo(){try{window.dispatchEvent(new Event('ns263-solo-saved'))}catch{}}
 function ns263PersistSolo(){
  if(!N.solo||N.phase!=='running'||!N.me||N.me.hp<=0||
     N.soloState!=='play'||N.expedition?.id||LAB.enabled||
     N.explore?.invalid||N.soloRewardBlocked||!N.soloRunNonce||
     N.rewardProfile?.id!==B().getActiveAccount?.()?.id)return false;
  const key=ns263SoloKey();if(!key)return false;
  try{
   const d={schema:1,account:N.rewardProfile.id,runNonce:N.soloRunNonce,
    savedAt:Date.now(),release:Number(NS140_RELEASE)||263,mode:arenaRuleMode(N.rule?.mode),
    wave:N.soloWave,tick:N.soloTick,hero:N.me,
    soloKills:N.soloKills,soloChestSeq:N.soloChestSeq,soloUpgradeSeq:N.soloUpgradeSeq,
    dropSeq:N.dropSeq,resultActiveTicks:N.resultActiveTicks||0,runElapsedTicks:N.runElapsedTicks||0,resultBosses:N.resultBosses||0,
    rule:N.rule,explore:N.explore,expedition:N.expedition,rescue:N.rescue,
    chests:N.soloChests,drops:N.soloDrops,weaponDrops:N.weaponDrops,
    levelBossDone:N.levelBossDone,breakables:arenaBreakPacket(N.breakState)};
   const raw=JSON.stringify(d);if(raw.length>180000)return false;
   localStorage.setItem(key,raw);
   window.NS82_CLOUD?.markDirty?.();void window.NS82_CLOUD?.flush?.(true);
   ns263NotifySolo();return true;
  }catch{return false}
 }
 function ns263DeleteFinishedSolo(){
  const key=ns263SoloKey(),saved=ns263SavedSolo();
  if(!key||!saved||saved.runNonce!==N.soloRunNonce)return false;
  try{localStorage.removeItem(key);window.NS82_CLOUD?.markDirty?.();void window.NS82_CLOUD?.flush?.(true);ns263NotifySolo();return true}catch{return false}
 }
 function ns263RestoreSolo(d){
  if(!d||d.account!==B().getActiveAccount?.()?.id||
     !Number.isInteger(d.wave)||d.wave<1||d.wave>100||!N.me)return false;
  N.soloRunNonce=d.runNonce;
  N.soloWave=d.wave;N.soloTick=d.tick;N.tick=d.tick;
  N.soloKills=Math.max(0,Number(d.soloKills)||0);
  N.soloChestSeq=Math.max(0,Number(d.soloChestSeq)||0);
  N.soloUpgradeSeq=Math.max(0,Number(d.soloUpgradeSeq)||0);
  N.dropSeq=Math.max(0,Number(d.dropSeq)||0);
  N.resultActiveTicks=Math.max(0,Number(d.resultActiveTicks)||0);N.runElapsedTicks=Math.max(0,Number(d.runElapsedTicks??d.tick)||0);
  N.resultBosses=Math.max(0,Number(d.resultBosses)||0);
  if(d.rule&&d.rule.mode===d.mode&&!d.rule.victory)N.rule={...N.rule,...d.rule};
  if(d.explore&&typeof d.explore==='object')arenaExploreRestore(N.explore,d.explore);
  if(d.expedition?.id===0)N.expedition={...N.expedition,...d.expedition,saved:null,id:0};
  if(d.schema===2&&[1,2].includes(d.expedition?.id)){
   N.expedition={...N.expedition,...d.expedition};
   N.world=expWorld(N.expBase,d.expedition.id,d.expedition.layout||0);
   resetArenaBreakables(N.world);N.breakSupported=true;
   N.soloCrowd=createArenaCrowdSteering(N.world,(p,x,y,dt)=>moveLocal(p,x*N.world.speed*dt*(p.spellSlowFactor||1),y*N.world.speed*dt*(p.spellSlowFactor||1)));
  }
  if(d.rescue&&typeof d.rescue==='object')N.rescue=d.rescue;
  if(Array.isArray(d.chests))N.soloChests=d.chests.slice(-18);
  if(Array.isArray(d.drops))N.soloDrops=d.drops.slice(0,160);
  if(Array.isArray(d.weaponDrops))N.weaponDrops=d.weaponDrops.slice(-40);
  if(Array.isArray(d.levelBossDone))N.levelBossDone=d.levelBossDone.filter(x=>Number.isInteger(x)&&x>=1&&x<=100);
  if(d.breakables)arenaBreakRestore(N.breakState,N.world,d.breakables);
  if(expCaveApplyRocks(N.expedition,N.breakState,N.world)){N.soloCrowd?.refreshObstacles?.([...N.breakState.removed]);arenaMapBase=null}
  Object.assign(N.me,d.hero,{id:'p1',online:true,knocked:false,finalDead:false,paused:false,background:false});
  N.me.hp=clamp(Number(N.me.hp)||1,1,Math.max(1,Number(N.me.maxHp)||100));
  const px=Number(N.me.x),py=Number(N.me.y);
  const inBounds=Number.isFinite(px)&&Number.isFinite(py)&&px>=30&&py>=30&&px<=N.world.w-30&&py<=N.world.h-30;
  if(inBounds&&arenaAcidClear(N.world,px,py,px,py,18)){N.me.x=px;N.me.y=py}
  else{
   // The outdoor spawn is outside the smaller Temple and Cave maps.
   const safe=N.expedition?.id===1?EXP_START:N.expedition?.id===2?EXP_CAVE_START:{x:2030,y:2070};
   N.me.x=safe.x;N.me.y=safe.y;
  }
  N.me.tx=N.me.x;N.me.ty=N.me.y;
  N.me.queuedUpgrades=Math.max(0,Math.min(30,Number(N.me.queuedUpgrades)||0));
  arenaSpellInit(N.me,localArenaLook().heroClass);
  N.players.set('p1',N.me);N.soloState='play';N.soloChoice=null;
  N.soloAcc=0;N.soloSwing=N.soloTick-100;N.soloInvul=N.soloTick+40;
  N.soloBetweenUntil=0;N.choiceUiId='';N.tradeUiKey='';N.runUiKey='';
  // V264 restores the exact living/dead enemies and unclaimed drops.
  // Never respawn an already defeated mob or duplicate XP mid-wave.
  if(d.schema===2){
   N.soloMobs=d.mobs;
   N.soloTotal=d.soloTotal;
   N.soloReserve=Math.max(0,Number(d.soloReserve)||0);
   N.soloBatch=Math.max(0,Number(d.soloBatch)||0);
   N.soloState=d.soloState;
   N.soloChoice=d.soloChoice&&Array.isArray(d.soloChoice.options)?
    {...d.soloChoice,until:Date.now()+Math.max(1500,Math.min(7000,(d.soloChoice.until||d.savedAt)-d.savedAt))}:null;
   N.soloBetweenUntil=d.soloBetweenUntil?Date.now()+Math.max(200,Math.min(10000,d.soloBetweenUntil-d.savedAt)):0;
   N.soloSwing=Number.isFinite(d.soloSwing)?d.soloSwing:N.soloTick-100;
   N.soloInvul=Math.max(N.soloTick+20,Number(d.soloInvul)||0);
   N.acidShots=Array.isArray(d.acidShots)?d.acidShots.slice(0,60):[];
   N.acidSeq=Math.max(0,Number(d.acidSeq)||0);
   N.pings=Array.isArray(d.pings)?d.pings.slice(-20):[];
  }else startSoloHorde(N.soloWave);
  N.soloCrowd.clear();resetArenaMap();
  return true;
 }
 function ns263ResumeSolo(){
  const d=ns263SavedSolo();
  return d&&!B().NET?.role&&['idle','error'].includes(N.phase)?startSolo(d.mode,d):false;
 }
 // END V263 NEW ZONE INDEPENDENT SOLO CHECKPOINT

 // BEGIN V264 PRECISE NEW ZONE SOLO RESUME
 // V263 still provides the first checkpoint. V264 adds bounded full-state
 // snapshots every eight seconds, and at app background / explicit exit.
 function ns264PersistSolo(forceCloud=false){
  if(!N.solo||N.phase!=='running'||N.soloResult||N.me?.hp<=0||
     N.rule?.victory||LAB.enabled||N.explore?.invalid||N.soloRewardBlocked||
     N.rewardProfile?.id!==B().getActiveAccount?.()?.id||!N.soloRunNonce||
     !Array.isArray(N.soloMobs)||N.soloMobs.length>200)return false;
  const key=ns263SoloKey();if(!key)return false;
  const now=Date.now();
  try{
   const data={schema:2,account:N.rewardProfile.id,runNonce:N.soloRunNonce,
    savedAt:now,release:Number(NS140_RELEASE)||264,mode:arenaRuleMode(N.rule?.mode),
    wave:N.soloWave,tick:N.soloTick,hero:N.me,
    soloState:N.soloState,soloChoice:N.soloChoice,soloBetweenUntil:N.soloBetweenUntil,
    soloTotal:N.soloTotal||0,soloReserve:N.soloReserve||0,soloBatch:N.soloBatch||0,
    mobs:N.soloMobs,soloSwing:N.soloSwing,soloInvul:N.soloInvul,
    acidShots:N.acidShots||[],acidSeq:N.acidSeq||0,pings:N.pings||[],
    soloKills:N.soloKills,soloChestSeq:N.soloChestSeq,soloUpgradeSeq:N.soloUpgradeSeq,
    dropSeq:N.dropSeq,resultActiveTicks:N.resultActiveTicks||0,runElapsedTicks:N.runElapsedTicks||0,resultBosses:N.resultBosses||0,
    rule:N.rule,explore:N.explore,expedition:N.expedition,rescue:N.rescue,
    chests:N.soloChests,drops:N.soloDrops,weaponDrops:N.weaponDrops,
    levelBossDone:N.levelBossDone,breakables:arenaBreakPacket(N.breakState)};
   const raw=JSON.stringify(data);
   // Keep below the Firestore single-document limit. Preserve previous save on overflow.
   if(raw.length>660000)return false;
   localStorage.setItem(key,raw);
   N.ns264LastSavedAt=now;
   window.NS82_CLOUD?.markDirty?.();
   if(forceCloud)void window.NS82_CLOUD?.flush?.(true);
   ns263NotifySolo();
   return true;
  }catch{return false}
 }
 // END V264 PRECISE NEW ZONE SOLO RESUME

function startSolo(){
 forgeReset();resetGuardVoice();
 arenaHeroVoiceState=null;
 const mode=arenaRuleMode(arguments[0]),resumeSnapshot=arguments[1]||null;
 if(B().currentProfileLevel?.()<NS140_TEMP_UNLOCK_LEVEL||B().NET?.role||!['idle','error'].includes(N.phase))return false;
 if(N.ws){try{N.ws.close()}catch{}N.ws=null}
 LAB={enabled:false,freezeAI:false,godMode:false,customCount:null,allies:[],props:[],rev:0};LAB_WEAPON=null;LAB_LOOK=null;LAB_UNDO=null;LAB_PAUSE={paused:false,votes:[],needed:1,expires:0};
 resetArenaMagic();resetArenaMap();magicSupported=true;N.solo=true;N.phase='running';N.soloResult=null;N.soloRewardBlocked=false;N.resultActiveTicks=0;N.runElapsedTicks=0;N.resultBosses=0;N.soloResultToken=B().arenaSoloBegin?.()||null;if(el('ns206Results'))el('ns206Results').hidden=true;N.pings=[];N.pingSupported=true;captureArenaAccount();N.paused=false;N.id='p1';N.match='offline';N.ticket='';
 N.world={"w":4200,"h":4200,"r":14,"speed":156,"decorSeed":168,"classicProps":[{"type":"rock","x":3660,"y":3286,"r":40,"seed":41202},{"type":"rock","x":3938,"y":923,"r":21,"seed":31271},{"type":"rock","x":880,"y":1379,"r":32,"seed":19345},{"type":"tree","x":3496,"y":183,"r":31,"seed":93981},{"type":"tree","x":169,"y":3375,"r":38,"seed":97915},{"type":"tree","x":862,"y":2271,"r":30,"seed":49565},{"type":"rock","x":491,"y":3300,"r":25,"seed":94322},{"type":"tree","x":1612,"y":2949,"r":18,"seed":11729},{"type":"tree","x":3689,"y":2660,"r":23,"seed":35604},{"type":"tree","x":2264,"y":2466,"r":24,"seed":62456},{"type":"tree","x":735,"y":1736,"r":28,"seed":77837},{"type":"rock","x":2458,"y":1332,"r":29,"seed":99574},{"type":"rock","x":3077,"y":3972,"r":39,"seed":90708},{"type":"tree","x":2864,"y":2642,"r":34,"seed":60664},{"type":"tree","x":2124,"y":236,"r":35,"seed":92972},{"type":"tree","x":2768,"y":2324,"r":19,"seed":18890},{"type":"rock","x":1603,"y":1086,"r":42,"seed":56216},{"type":"rock","x":2038,"y":1817,"r":35,"seed":98055},{"type":"tree","x":3206,"y":3066,"r":24,"seed":98791},{"type":"rock","x":757,"y":1396,"r":38,"seed":62833},{"type":"rock","x":3869,"y":3922,"r":33,"seed":32},{"type":"rock","x":3743,"y":2650,"r":24,"seed":12134},{"type":"tree","x":4005,"y":838,"r":23,"seed":58370},{"type":"tree","x":747,"y":1594,"r":24,"seed":95038},{"type":"rock","x":200,"y":1857,"r":32,"seed":26801},{"type":"rock","x":1427,"y":3316,"r":20,"seed":86034},{"type":"rock","x":1255,"y":3489,"r":21,"seed":66679},{"type":"rock","x":3297,"y":2102,"r":30,"seed":55608},{"type":"tree","x":2712,"y":3926,"r":23,"seed":97248},{"type":"rock","x":1849,"y":1896,"r":30,"seed":59828},{"type":"tree","x":2790,"y":501,"r":24,"seed":64896},{"type":"tree","x":2102,"y":2631,"r":28,"seed":4700},{"type":"rock","x":990,"y":3121,"r":21,"seed":44104},{"type":"tree","x":2324,"y":1641,"r":25,"seed":23970},{"type":"rock","x":3615,"y":2246,"r":31,"seed":92711},{"type":"tree","x":2095,"y":794,"r":24,"seed":99020},{"type":"tree","x":2694,"y":1604,"r":37,"seed":48671},{"type":"tree","x":652,"y":2542,"r":33,"seed":52672},{"type":"rock","x":3689,"y":1365,"r":40,"seed":55172},{"type":"rock","x":3987,"y":3480,"r":40,"seed":21540},{"type":"rock","x":1708,"y":609,"r":20,"seed":67105},{"type":"tree","x":1008,"y":714,"r":27,"seed":60037},{"type":"rock","x":184,"y":2238,"r":36,"seed":5657},{"type":"rock","x":2819,"y":4035,"r":42,"seed":9754},{"type":"rock","x":2093,"y":188,"r":22,"seed":20452},{"type":"rock","x":3414,"y":2496,"r":32,"seed":86764},{"type":"rock","x":1096,"y":2301,"r":28,"seed":71510},{"type":"rock","x":2303,"y":2816,"r":22,"seed":52774},{"type":"tree","x":891,"y":339,"r":26,"seed":87532},{"type":"tree","x":487,"y":2608,"r":20,"seed":50223},{"type":"rock","x":2739,"y":1105,"r":38,"seed":73920},{"type":"rock","x":888,"y":1473,"r":27,"seed":52597},{"type":"rock","x":1517,"y":3802,"r":37,"seed":64708},{"type":"tree","x":2263,"y":1513,"r":24,"seed":15729},{"type":"rock","x":3333,"y":838,"r":34,"seed":18604},{"type":"rock","x":3981,"y":3671,"r":38,"seed":69833},{"type":"rock","x":1721,"y":2328,"r":29,"seed":81616},{"type":"tree","x":1638,"y":1591,"r":28,"seed":71814},{"type":"tree","x":1069,"y":2047,"r":35,"seed":58849},{"type":"tree","x":696,"y":1371,"r":18,"seed":99227},{"type":"rock","x":2506,"y":3248,"r":36,"seed":86909},{"type":"tree","x":655,"y":714,"r":39,"seed":17320},{"type":"rock","x":4022,"y":3132,"r":34,"seed":57479},{"type":"rock","x":515,"y":821,"r":22,"seed":45275},{"type":"rock","x":3444,"y":2094,"r":37,"seed":43096},{"type":"tree","x":448,"y":2776,"r":22,"seed":93117},{"type":"tree","x":2230,"y":1497,"r":25,"seed":99316},{"type":"rock","x":3894,"y":3016,"r":40,"seed":93250},{"type":"rock","x":1512,"y":2970,"r":30,"seed":94507},{"type":"rock","x":2926,"y":3325,"r":38,"seed":16267},{"type":"rock","x":1471,"y":2986,"r":34,"seed":30685},{"type":"tree","x":235,"y":2554,"r":34,"seed":95953},{"type":"tree","x":3755,"y":2145,"r":30,"seed":97482},{"type":"rock","x":3035,"y":2995,"r":41,"seed":99437},{"type":"tree","x":808,"y":430,"r":36,"seed":27536},{"type":"rock","x":1812,"y":3483,"r":26,"seed":21495},{"type":"tree","x":2638,"y":3429,"r":26,"seed":26821},{"type":"tree","x":2150,"y":1035,"r":31,"seed":63382},{"type":"tree","x":3672,"y":4000,"r":33,"seed":18742},{"type":"rock","x":2326,"y":1001,"r":32,"seed":32429},{"type":"tree","x":447,"y":2269,"r":28,"seed":97563},{"type":"rock","x":3878,"y":191,"r":23,"seed":75304},{"type":"tree","x":1113,"y":317,"r":22,"seed":16132},{"type":"tree","x":3220,"y":3683,"r":35,"seed":91544},{"type":"tree","x":2351,"y":1255,"r":22,"seed":66169},{"type":"tree","x":1378,"y":574,"r":30,"seed":70907},{"type":"tree","x":3332,"y":2981,"r":22,"seed":27832},{"type":"rock","x":2285,"y":231,"r":39,"seed":14632},{"type":"tree","x":4036,"y":3721,"r":20,"seed":157},{"type":"rock","x":1327,"y":4032,"r":40,"seed":42950},{"type":"rock","x":1585,"y":3225,"r":22,"seed":56460},{"type":"rock","x":3837,"y":1967,"r":27,"seed":15531},{"type":"rock","x":767,"y":3306,"r":27,"seed":30252},{"type":"tree","x":1980,"y":805,"r":36,"seed":4120},{"type":"rock","x":909,"y":885,"r":28,"seed":8753},{"type":"rock","x":1535,"y":725,"r":37,"seed":13780},{"type":"tree","x":2850,"y":3890,"r":19,"seed":24128},{"type":"tree","x":3617,"y":934,"r":31,"seed":57034},{"type":"rock","x":3821,"y":461,"r":39,"seed":68179},{"type":"rock","x":2887,"y":2607,"r":32,"seed":172},{"type":"tree","x":494,"y":3915,"r":37,"seed":45785},{"type":"tree","x":2336,"y":2596,"r":25,"seed":55283},{"type":"tree","x":1667,"y":636,"r":26,"seed":63093},{"type":"rock","x":1390,"y":633,"r":27,"seed":21152},{"type":"rock","x":1444,"y":1941,"r":30,"seed":52925},{"type":"rock","x":1678,"y":1296,"r":38,"seed":7897},{"type":"tree","x":1514,"y":3301,"r":19,"seed":99756},{"type":"tree","x":2603,"y":1876,"r":21,"seed":81450},{"type":"tree","x":1537,"y":2797,"r":19,"seed":51836},{"type":"tree","x":2830,"y":1291,"r":26,"seed":86236},{"type":"tree","x":772,"y":1358,"r":32,"seed":5570},{"type":"tree","x":2724,"y":1415,"r":39,"seed":17817},{"type":"tree","x":1340,"y":782,"r":19,"seed":92503},{"type":"rock","x":3992,"y":3661,"r":24,"seed":55231},{"type":"tree","x":653,"y":1304,"r":31,"seed":47100},{"type":"tree","x":2974,"y":2000,"r":34,"seed":22781},{"type":"rock","x":1306,"y":1603,"r":20,"seed":66026},{"type":"tree","x":309,"y":1553,"r":38,"seed":1892},{"type":"tree","x":853,"y":4024,"r":30,"seed":1368},{"type":"rock","x":1458,"y":762,"r":41,"seed":65296},{"type":"tree","x":2758,"y":1723,"r":25,"seed":34643},{"type":"rock","x":2330,"y":1605,"r":41,"seed":14540},{"type":"tree","x":2543,"y":1224,"r":37,"seed":86719},{"type":"rock","x":3331,"y":3256,"r":36,"seed":73735},{"type":"crystal","x":4073,"y":3770,"r":13,"seed":24750},{"type":"crystal","x":1352,"y":583,"r":13,"seed":575},{"type":"crystal","x":589,"y":501,"r":13,"seed":42009},{"type":"crystal","x":3467,"y":1034,"r":13,"seed":88224},{"type":"crystal","x":651,"y":1504,"r":13,"seed":37142},{"type":"crystal","x":289,"y":167,"r":13,"seed":91330},{"type":"crystal","x":1057,"y":2517,"r":13,"seed":96533},{"type":"crystal","x":977,"y":2340,"r":13,"seed":12170},{"type":"crystal","x":284,"y":2916,"r":13,"seed":47069},{"type":"crystal","x":1521,"y":631,"r":13,"seed":72127},{"type":"crystal","x":3005,"y":1504,"r":13,"seed":73626},{"type":"crystal","x":388,"y":1461,"r":13,"seed":21862},{"type":"crystal","x":3724,"y":2395,"r":13,"seed":68941},{"type":"crystal","x":3919,"y":1061,"r":13,"seed":70746},{"type":"crystal","x":921,"y":3885,"r":13,"seed":37182},{"type":"crystal","x":2730,"y":873,"r":13,"seed":6807},{"type":"crystal","x":1815,"y":806,"r":13,"seed":40232},{"type":"crystal","x":2064,"y":1738,"r":13,"seed":12190},{"type":"crystal","x":1498,"y":2459,"r":13,"seed":45699},{"type":"crystal","x":2499,"y":2484,"r":13,"seed":61979},{"type":"crystal","x":1726,"y":348,"r":13,"seed":39291},{"type":"crystal","x":210,"y":805,"r":13,"seed":82663},{"type":"crystal","x":1915,"y":2305,"r":13,"seed":82644},{"type":"crystal","x":3148,"y":3141,"r":13,"seed":46580},{"type":"crystal","x":1503,"y":1000,"r":13,"seed":62245},{"type":"crystal","x":2848,"y":2399,"r":13,"seed":46779},{"type":"crystal","x":2783,"y":110,"r":13,"seed":1512},{"type":"crystal","x":1657,"y":821,"r":13,"seed":78382},{"type":"crystal","x":3403,"y":2165,"r":13,"seed":59532},{"type":"crystal","x":499,"y":1772,"r":13,"seed":83731},{"type":"crystal","x":3301,"y":2390,"r":13,"seed":41894},{"type":"house","x":1810,"y":183,"r":57,"seed":40676},{"type":"house","x":3750,"y":144,"r":53,"seed":46000},{"type":"house","x":1074,"y":2818,"r":62,"seed":57213},{"type":"house","x":1010,"y":1742,"r":59,"seed":40263},{"type":"house","x":617,"y":2249,"r":49,"seed":6398},{"type":"house","x":309,"y":606,"r":55,"seed":89778},{"type":"house","x":2119,"y":3857,"r":62,"seed":5178},{"type":"house","x":3595,"y":1602,"r":49,"seed":47443},{"type":"house","x":4047,"y":2230,"r":57,"seed":36201},{"type":"bush","x":607,"y":1386,"r":24,"seed":32660},{"type":"bush","x":3140,"y":3795,"r":14,"seed":75999},{"type":"bush","x":3284,"y":1946,"r":26,"seed":38306},{"type":"bush","x":121,"y":3867,"r":14,"seed":86670},{"type":"bush","x":752,"y":2854,"r":16,"seed":88402},{"type":"bush","x":3382,"y":966,"r":18,"seed":84036},{"type":"bush","x":2602,"y":2344,"r":17,"seed":46370},{"type":"bush","x":1343,"y":201,"r":16,"seed":89603},{"type":"bush","x":3085,"y":2083,"r":26,"seed":17630},{"type":"bush","x":2437,"y":404,"r":20,"seed":25566},{"type":"bush","x":1142,"y":2169,"r":19,"seed":93546},{"type":"bush","x":2290,"y":3108,"r":20,"seed":36882},{"type":"bush","x":3839,"y":2309,"r":25,"seed":1621},{"type":"bush","x":1647,"y":3954,"r":18,"seed":19585},{"type":"bush","x":1351,"y":1272,"r":25,"seed":61941},{"type":"bush","x":3026,"y":377,"r":15,"seed":52375},{"type":"bush","x":2696,"y":2323,"r":27,"seed":65007},{"type":"bush","x":842,"y":2709,"r":26,"seed":92316},{"type":"bush","x":3433,"y":3705,"r":20,"seed":6356},{"type":"bush","x":593,"y":3219,"r":14,"seed":83750},{"type":"bush","x":916,"y":1156,"r":15,"seed":53796},{"type":"bush","x":2140,"y":322,"r":20,"seed":21667},{"type":"bush","x":2479,"y":3043,"r":19,"seed":55766},{"type":"bush","x":3391,"y":1560,"r":20,"seed":53312},{"type":"bush","x":3126,"y":881,"r":16,"seed":23208},{"type":"bush","x":1144,"y":2882,"r":23,"seed":50252},{"type":"bush","x":2835,"y":209,"r":20,"seed":29768},{"type":"bush","x":3065,"y":1836,"r":17,"seed":86697},{"type":"bush","x":3312,"y":2230,"r":22,"seed":18238},{"type":"bush","x":3291,"y":1098,"r":22,"seed":24071},{"type":"bush","x":839,"y":2355,"r":14,"seed":1828},{"type":"bush","x":1388,"y":1823,"r":26,"seed":40231},{"type":"bush","x":1445,"y":2419,"r":21,"seed":34529},{"type":"bush","x":3180,"y":397,"r":22,"seed":50580},{"type":"bush","x":2812,"y":3437,"r":23,"seed":15160},{"type":"bush","x":2453,"y":2318,"r":26,"seed":53130},{"type":"bush","x":2878,"y":1583,"r":24,"seed":24697},{"type":"bush","x":2294,"y":3349,"r":22,"seed":51836},{"type":"bush","x":3380,"y":1725,"r":16,"seed":47934},{"type":"bush","x":210,"y":2756,"r":27,"seed":89723},{"type":"bush","x":802,"y":2645,"r":21,"seed":95551},{"type":"bush","x":3440,"y":528,"r":17,"seed":99077},{"type":"bush","x":328,"y":331,"r":22,"seed":32429},{"type":"bush","x":3943,"y":790,"r":20,"seed":57898},{"type":"bush","x":1349,"y":1403,"r":20,"seed":12230},{"type":"bush","x":148,"y":1605,"r":17,"seed":52584},{"type":"bush","x":2011,"y":3145,"r":26,"seed":18207},{"type":"bush","x":2134,"y":2833,"r":16,"seed":46889},{"type":"bush","x":3032,"y":3465,"r":27,"seed":10282},{"type":"bush","x":417,"y":390,"r":21,"seed":57109},{"type":"bush","x":2851,"y":1222,"r":18,"seed":78363},{"type":"bush","x":1323,"y":2524,"r":16,"seed":33530},{"type":"bush","x":3916,"y":2720,"r":20,"seed":1916},{"type":"bush","x":2210,"y":809,"r":25,"seed":48126},{"type":"bush","x":2392,"y":2729,"r":14,"seed":15781},{"type":"bush","x":1600,"y":2755,"r":21,"seed":88501},{"type":"bush","x":881,"y":3360,"r":22,"seed":82250},{"type":"bush","x":631,"y":3298,"r":26,"seed":58085},{"type":"bush","x":602,"y":3493,"r":14,"seed":69379},{"type":"bush","x":3787,"y":2063,"r":23,"seed":82579},{"type":"bush","x":754,"y":2312,"r":25,"seed":35564},{"type":"bush","x":1087,"y":1108,"r":22,"seed":20358},{"type":"bush","x":777,"y":810,"r":17,"seed":92891},{"type":"bush","x":3735,"y":3346,"r":20,"seed":41546},{"type":"bush","x":515,"y":254,"r":21,"seed":86978},{"type":"bush","x":2429,"y":1124,"r":22,"seed":98458},{"type":"bush","x":546,"y":3417,"r":26,"seed":9159},{"type":"bush","x":2896,"y":2138,"r":23,"seed":11922},{"type":"ruin","x":1405,"y":3431,"r":45,"seed":88200},{"type":"ruin","x":1988,"y":3019,"r":44,"seed":44822},{"type":"ruin","x":163,"y":530,"r":42,"seed":35143},{"type":"ruin","x":422,"y":265,"r":41,"seed":18944},{"type":"ruin","x":3914,"y":3221,"r":43,"seed":3247},{"type":"ruin","x":1519,"y":3521,"r":40,"seed":52131},{"type":"ruin","x":2070,"y":4078,"r":46,"seed":11146},{"type":"ruin","x":2676,"y":549,"r":39,"seed":75294},{"type":"ruin","x":1915,"y":1508,"r":32,"seed":26223},{"type":"ruin","x":298,"y":766,"r":32,"seed":25541},{"type":"ruin","x":173,"y":3671,"r":33,"seed":19174},{"type":"ruin","x":2388,"y":3680,"r":43,"seed":21538},{"type":"ruin","x":3640,"y":1721,"r":40,"seed":89489},{"type":"ruin","x":1309,"y":1484,"r":34,"seed":64333},{"type":"ruin","x":236,"y":1440,"r":46,"seed":92321},{"type":"ruin","x":331,"y":2487,"r":36,"seed":18651},{"type":"ruin","x":4053,"y":3856,"r":34,"seed":75647},{"type":"ruin","x":2986,"y":2347,"r":38,"seed":99148},{"type":"ruin","x":3792,"y":2807,"r":40,"seed":82372},{"type":"ruin","x":3928,"y":2472,"r":31,"seed":83500},{"type":"ruin","x":4049,"y":2703,"r":46,"seed":85878},{"type":"ruin","x":1244,"y":2950,"r":37,"seed":27738},{"type":"ruin","x":3520,"y":3626,"r":44,"seed":85930},{"type":"ruin","x":2321,"y":708,"r":37,"seed":36170},{"type":"ruin","x":3659,"y":1920,"r":37,"seed":33644},{"type":"pond","x":3038,"y":1367,"r":46,"seed":28508},{"type":"pond","x":3071,"y":966,"r":52,"seed":58361},{"type":"pond","x":1407,"y":1718,"r":52,"seed":40142},{"type":"pond","x":1457,"y":299,"r":47,"seed":4929},{"type":"pond","x":3378,"y":3378,"r":42,"seed":1979},{"type":"pond","x":2743,"y":2625,"r":54,"seed":26066},{"type":"pond","x":3710,"y":1027,"r":58,"seed":89454},{"type":"pond","x":223,"y":3533,"r":51,"seed":70102},{"type":"pond","x":1330,"y":3597,"r":41,"seed":81014},{"type":"cart","x":940,"y":2284,"r":17,"seed":38650},{"type":"cart","x":1062,"y":1187,"r":18,"seed":3537},{"type":"cart","x":2920,"y":3539,"r":19,"seed":36174},{"type":"cart","x":1851,"y":1075,"r":19,"seed":24702},{"type":"cart","x":988,"y":2184,"r":20,"seed":22149},{"type":"cart","x":1963,"y":1318,"r":18,"seed":62861},{"type":"cart","x":207,"y":3173,"r":21,"seed":25547},{"type":"cart","x":1400,"y":2194,"r":17,"seed":55703},{"type":"cart","x":134,"y":1447,"r":20,"seed":18296},{"type":"cart","x":3101,"y":1690,"r":21,"seed":47316},{"type":"cart","x":2920,"y":3614,"r":21,"seed":13305},{"type":"torch","x":412,"y":200,"r":12,"seed":89430},{"type":"torch","x":370,"y":2850,"r":13,"seed":80151},{"type":"torch","x":1939,"y":3314,"r":11,"seed":1550},{"type":"torch","x":1080,"y":1965,"r":11,"seed":39909},{"type":"torch","x":1876,"y":2630,"r":12,"seed":49587},{"type":"torch","x":258,"y":2318,"r":12,"seed":72659},{"type":"torch","x":193,"y":3612,"r":13,"seed":80718},{"type":"torch","x":2732,"y":2457,"r":13,"seed":61316},{"type":"torch","x":2934,"y":1447,"r":11,"seed":53658},{"type":"torch","x":3661,"y":2970,"r":11,"seed":48461},{"type":"torch","x":1031,"y":4063,"r":13,"seed":66040},{"type":"torch","x":232,"y":3922,"r":12,"seed":51676},{"type":"torch","x":2621,"y":371,"r":12,"seed":52324},{"type":"torch","x":1463,"y":1176,"r":12,"seed":62110},{"type":"torch","x":3034,"y":2263,"r":12,"seed":59109},{"type":"torch","x":3409,"y":1154,"r":13,"seed":6535},{"type":"market","x":3526,"y":726,"r":70,"seed":24307},{"type":"market","x":396,"y":1951,"r":61,"seed":40431},{"type":"crate","x":3219,"y":2266,"r":19,"seed":30276},{"type":"crate","x":791,"y":2759,"r":15,"seed":24191},{"type":"crate","x":497,"y":171,"r":13,"seed":47784},{"type":"crate","x":2852,"y":3033,"r":18,"seed":94062},{"type":"crate","x":3963,"y":1210,"r":16,"seed":9623},{"type":"crate","x":1695,"y":114,"r":19,"seed":90316},{"type":"crate","x":761,"y":3202,"r":16,"seed":25432},{"type":"crate","x":1137,"y":2540,"r":19,"seed":54503},{"type":"crate","x":3231,"y":3240,"r":15,"seed":10430},{"type":"crate","x":3856,"y":2569,"r":14,"seed":26543},{"type":"crate","x":2455,"y":534,"r":19,"seed":90279},{"type":"crate","x":3291,"y":2636,"r":18,"seed":44377},{"type":"crate","x":847,"y":4089,"r":14,"seed":27174},{"type":"crate","x":289,"y":1004,"r":14,"seed":50593},{"type":"crate","x":3461,"y":1075,"r":14,"seed":6348},{"type":"crate","x":3515,"y":1771,"r":15,"seed":39436},{"type":"crate","x":426,"y":2462,"r":18,"seed":52981},{"type":"crate","x":2874,"y":1090,"r":17,"seed":33477},{"type":"crate","x":2874,"y":546,"r":14,"seed":10520},{"type":"crate","x":2488,"y":369,"r":15,"seed":25253},{"type":"crate","x":2699,"y":1234,"r":17,"seed":13990},{"type":"crate","x":1956,"y":1626,"r":13,"seed":37123},{"type":"crate","x":3401,"y":1343,"r":17,"seed":76494},{"type":"crate","x":2407,"y":663,"r":15,"seed":40399},{"type":"crate","x":898,"y":3053,"r":16,"seed":69019},{"type":"shed","x":1969,"y":3626,"r":42,"seed":42110},{"type":"shed","x":3512,"y":1848,"r":47,"seed":76697},{"type":"shed","x":3915,"y":612,"r":47,"seed":63554},{"type":"shed","x":1676,"y":435,"r":57,"seed":51913},{"type":"shed","x":2032,"y":1274,"r":50,"seed":38461},{"type":"shed","x":2615,"y":715,"r":48,"seed":872},{"type":"shed","x":2542,"y":969,"r":53,"seed":93068},{"type":"shed","x":4049,"y":1787,"r":52,"seed":16017},{"type":"bin","x":2985,"y":441,"r":17,"seed":85254},{"type":"bin","x":1269,"y":2258,"r":17,"seed":34263},{"type":"bin","x":2043,"y":3280,"r":14,"seed":2315},{"type":"bin","x":2762,"y":3793,"r":20,"seed":45863},{"type":"bin","x":2456,"y":1067,"r":16,"seed":37510},{"type":"bin","x":575,"y":2148,"r":17,"seed":41661},{"type":"bin","x":1676,"y":3047,"r":17,"seed":80881},{"type":"bin","x":1382,"y":1045,"r":17,"seed":32042},{"type":"bin","x":1092,"y":426,"r":19,"seed":72118},{"type":"bin","x":2040,"y":281,"r":18,"seed":24908},{"type":"bin","x":2484,"y":2867,"r":18,"seed":93183},{"type":"bin","x":403,"y":2726,"r":19,"seed":94450},{"type":"bin","x":1170,"y":3010,"r":20,"seed":16765},{"type":"bin","x":236,"y":1922,"r":19,"seed":2555},{"type":"dumpster","x":3492,"y":2792,"r":33,"seed":24102},{"type":"dumpster","x":241,"y":1790,"r":26,"seed":65361},{"type":"dumpster","x":3786,"y":3385,"r":25,"seed":35464},{"type":"dumpster","x":3662,"y":2546,"r":31,"seed":20482},{"type":"dumpster","x":2031,"y":2489,"r":30,"seed":58413},{"type":"dumpster","x":1078,"y":175,"r":33,"seed":37050},{"type":"dumpster","x":1234,"y":1156,"r":30,"seed":77252},{"type":"dumpster","x":984,"y":2976,"r":33,"seed":884},{"type":"wreck","x":1424,"y":2731,"r":51,"seed":13299},{"type":"wreck","x":4085,"y":507,"r":40,"seed":37578},{"type":"wreck","x":2157,"y":2540,"r":45,"seed":76982},{"type":"wreck","x":240,"y":3265,"r":51,"seed":44698},{"type":"wreck","x":3586,"y":3879,"r":50,"seed":54386},{"type":"wreck","x":2423,"y":2182,"r":49,"seed":27831},{"type":"wreck","x":3053,"y":213,"r":39,"seed":7744},{"type":"wreck","x":2436,"y":1707,"r":44,"seed":23733},{"type":"wreck","x":2822,"y":2000,"r":35,"seed":59679},{"type":"haystack","x":2259,"y":1710,"r":44,"seed":49381},{"type":"haystack","x":3549,"y":2462,"r":33,"seed":20227},{"type":"haystack","x":675,"y":2767,"r":32,"seed":86845},{"type":"haystack","x":1179,"y":1091,"r":36,"seed":71162},{"type":"haystack","x":1277,"y":696,"r":34,"seed":97117},{"type":"haystack","x":1470,"y":2069,"r":39,"seed":70236},{"type":"haystack","x":2910,"y":1709,"r":32,"seed":892},{"type":"haystack","x":2211,"y":596,"r":43,"seed":8871},{"type":"haystack","x":2441,"y":1508,"r":43,"seed":88762},{"type":"haystack","x":2099,"y":3071,"r":37,"seed":47780},{"type":"haystack","x":1230,"y":2041,"r":31,"seed":19187},{"type":"haystack","x":2571,"y":3955,"r":36,"seed":60296},{"type":"bale","x":1682,"y":3604,"r":21,"seed":10779},{"type":"bale","x":3052,"y":3328,"r":23,"seed":11346},{"type":"bale","x":2929,"y":4079,"r":22,"seed":97683},{"type":"bale","x":3371,"y":2708,"r":26,"seed":12676},{"type":"bale","x":3719,"y":306,"r":25,"seed":35559},{"type":"bale","x":1125,"y":3040,"r":20,"seed":8053},{"type":"bale","x":3451,"y":2642,"r":27,"seed":96521},{"type":"bale","x":658,"y":3129,"r":27,"seed":72803},{"type":"bale","x":1196,"y":2302,"r":27,"seed":20713},{"type":"bale","x":2155,"y":2929,"r":27,"seed":92206},{"type":"bale","x":1803,"y":2422,"r":26,"seed":10818},{"type":"bale","x":3706,"y":3677,"r":19,"seed":36117},{"type":"bale","x":770,"y":2940,"r":28,"seed":84397},{"type":"bale","x":3887,"y":2187,"r":21,"seed":16133},{"type":"bale","x":954,"y":198,"r":26,"seed":61812},{"type":"bale","x":1789,"y":1299,"r":19,"seed":83058},{"type":"bale","x":297,"y":1647,"r":25,"seed":13337},{"type":"bale","x":2317,"y":2751,"r":23,"seed":93235},{"type":"bale","x":2120,"y":1184,"r":25,"seed":99779},{"type":"bale","x":2096,"y":1343,"r":24,"seed":23397},{"type":"tractor","x":1108,"y":3762,"r":43,"seed":11490},{"type":"tractor","x":1061,"y":3601,"r":43,"seed":45826},{"type":"tractor","x":2813,"y":1839,"r":44,"seed":95218},{"type":"tractor","x":3732,"y":725,"r":41,"seed":28787},{"type":"tractor","x":541,"y":3743,"r":41,"seed":99615},{"type":"flower","x":3324,"y":2000,"r":12,"seed":34339},{"type":"flower","x":2860,"y":2165,"r":10,"seed":36871},{"type":"flower","x":1210,"y":2242,"r":10,"seed":13246},{"type":"flower","x":4034,"y":998,"r":10,"seed":48368},{"type":"flower","x":485,"y":1816,"r":12,"seed":81503},{"type":"flower","x":1596,"y":2189,"r":9,"seed":94419},{"type":"flower","x":1494,"y":2903,"r":11,"seed":85913},{"type":"flower","x":2438,"y":202,"r":11,"seed":44284},{"type":"flower","x":395,"y":2487,"r":9,"seed":28527},{"type":"flower","x":1305,"y":1374,"r":11,"seed":68601},{"type":"flower","x":370,"y":2609,"r":11,"seed":84437},{"type":"flower","x":3973,"y":1146,"r":12,"seed":82854},{"type":"flower","x":2865,"y":1503,"r":8,"seed":33877},{"type":"flower","x":1499,"y":2873,"r":11,"seed":89058},{"type":"flower","x":3000,"y":2676,"r":10,"seed":10826},{"type":"flower","x":1838,"y":2697,"r":9,"seed":76934},{"type":"flower","x":3267,"y":1212,"r":11,"seed":19700},{"type":"flower","x":2613,"y":1351,"r":10,"seed":76162},{"type":"flower","x":3198,"y":2532,"r":9,"seed":46152},{"type":"flower","x":297,"y":2314,"r":11,"seed":13592},{"type":"flower","x":2254,"y":3671,"r":11,"seed":18975},{"type":"flower","x":2183,"y":1173,"r":8,"seed":83255},{"type":"flower","x":3629,"y":2072,"r":9,"seed":19319},{"type":"flower","x":2011,"y":3776,"r":11,"seed":20137},{"type":"flower","x":2786,"y":2523,"r":9,"seed":20882},{"type":"flower","x":1954,"y":3477,"r":10,"seed":24895},{"type":"flower","x":2326,"y":3954,"r":9,"seed":21935},{"type":"flower","x":3666,"y":769,"r":10,"seed":26041},{"type":"flower","x":3667,"y":2924,"r":9,"seed":33725},{"type":"flower","x":3288,"y":3369,"r":8,"seed":34863},{"type":"flower","x":3810,"y":287,"r":11,"seed":65878},{"type":"flower","x":3882,"y":330,"r":11,"seed":69266},{"type":"flower","x":1833,"y":861,"r":11,"seed":48534},{"type":"flower","x":1601,"y":933,"r":10,"seed":88791},{"type":"flower","x":2896,"y":900,"r":11,"seed":48282},{"type":"shovel","x":1791,"y":1890,"r":15,"seed":33403},{"type":"shovel","x":1342,"y":1172,"r":13,"seed":512},{"type":"shovel","x":1099,"y":2200,"r":12,"seed":37721},{"type":"shovel","x":2686,"y":3581,"r":14,"seed":40895},{"type":"shovel","x":978,"y":3579,"r":13,"seed":44478},{"type":"shovel","x":3075,"y":3146,"r":15,"seed":63790},{"type":"shovel","x":1537,"y":1735,"r":12,"seed":14300},{"type":"shovel","x":4082,"y":1347,"r":13,"seed":203},{"type":"shovel","x":1392,"y":1521,"r":13,"seed":46061},{"type":"shovel","x":3264,"y":530,"r":17,"seed":73234},{"type":"shovel","x":452,"y":582,"r":12,"seed":93877},{"type":"shovel","x":2725,"y":3029,"r":14,"seed":39416},{"type":"shovel","x":1240,"y":636,"r":12,"seed":62553},{"type":"pickaxe","x":2786,"y":2777,"r":15,"seed":76873},{"type":"pickaxe","x":1900,"y":3084,"r":15,"seed":23109},{"type":"pickaxe","x":592,"y":3036,"r":16,"seed":76134},{"type":"pickaxe","x":3389,"y":2994,"r":14,"seed":31729},{"type":"pickaxe","x":301,"y":3773,"r":13,"seed":72906},{"type":"pickaxe","x":995,"y":2902,"r":13,"seed":1123},{"type":"pickaxe","x":1422,"y":1593,"r":13,"seed":18403},{"type":"pickaxe","x":3679,"y":2150,"r":13,"seed":58084},{"type":"pickaxe","x":2655,"y":1960,"r":17,"seed":47068},{"type":"pickaxe","x":1626,"y":981,"r":16,"seed":37120},{"type":"pickaxe","x":1954,"y":1115,"r":13,"seed":92527},{"type":"ruin","x":4039,"y":2508,"r":40,"seed":23156},{"type":"ruin","x":1914,"y":2808,"r":38,"seed":76990},{"type":"ruin","x":2643,"y":2430,"r":33,"seed":31200},{"type":"ruin","x":3163,"y":3943,"r":32,"seed":45814},{"type":"ruin","x":1516,"y":2667,"r":28,"seed":69042},{"type":"ruin","x":2388,"y":3339,"r":37,"seed":6193},{"type":"ruin","x":1134,"y":973,"r":33,"seed":49087},{"type":"ruin","x":3423,"y":889,"r":36,"seed":22524},{"type":"guild","x":1712,"y":2596,"r":83,"seed":96576},{"type":"barrel","x":2350,"y":2100,"r":16,"seed":279602},{"type":"barrel","x":1846,"y":2333,"r":17,"seed":928777},{"type":"barrel","x":2139,"y":1657,"r":18,"seed":161394},{"type":"barrel","x":2383,"y":2469,"r":16,"seed":127147},{"type":"barrel","x":1824,"y":2051,"r":17,"seed":536048},{"type":"barrel","x":2416,"y":1899,"r":18,"seed":805321},{"type":"barrel","x":1872,"y":1661,"r":17,"seed":404663},{"type":"barrel","x":1809,"y":2220,"r":16,"seed":602586},{"type":"barrel","x":2364,"y":2660,"r":17,"seed":308034},{"type":"barrel","x":2989,"y":1773,"r":16,"seed":110120},{"type":"barrel","x":1591,"y":3087,"r":17,"seed":403920},{"type":"barrel","x":1766,"y":870,"r":18,"seed":364256},{"type":"barrel","x":3316,"y":2869,"r":16,"seed":891764},{"type":"barrel","x":522,"y":2384,"r":17,"seed":7937},{"type":"barrel","x":3171,"y":695,"r":18,"seed":116462},{"type":"barrel","x":2274,"y":4023,"r":16,"seed":281104},{"type":"barrel","x":1652,"y":2022,"r":16,"seed":637272},{"type":"barrel","x":2621,"y":1766,"r":17,"seed":216225},{"type":"barrel","x":923,"y":2590,"r":18,"seed":203114},{"type":"barrel","x":2706,"y":795,"r":16,"seed":690422},{"type":"fence","x":960,"y":33,"r":34,"orientation":"v","seed":20800},{"type":"fence","x":33,"y":960,"r":34,"orientation":"h","seed":20801},{"type":"fence","x":960,"y":99,"r":34,"orientation":"v","seed":20802},{"type":"fence","x":99,"y":960,"r":34,"orientation":"h","seed":20803},{"type":"fence","x":165,"y":960,"r":34,"orientation":"h","seed":20804},{"type":"fence","x":231,"y":960,"r":34,"orientation":"h","seed":20805},{"type":"fence","x":960,"y":297,"r":34,"orientation":"v","seed":20806},{"type":"fence","x":960,"y":363,"r":34,"orientation":"v","seed":20807},{"type":"fence","x":363,"y":960,"r":34,"orientation":"h","seed":20808},{"type":"fence","x":960,"y":429,"r":34,"orientation":"v","seed":20809},{"type":"fence","x":429,"y":960,"r":34,"orientation":"h","seed":20810},{"type":"fence","x":960,"y":495,"r":34,"orientation":"v","seed":20811},{"type":"fence","x":960,"y":561,"r":34,"orientation":"v","seed":20812},{"type":"fence","x":960,"y":627,"r":34,"orientation":"v","seed":20813},{"type":"fence","x":960,"y":693,"r":34,"orientation":"v","seed":20814},{"type":"fence","x":693,"y":960,"r":34,"orientation":"h","seed":20815},{"type":"fence","x":960,"y":759,"r":34,"orientation":"v","seed":20816},{"type":"fence","x":759,"y":960,"r":34,"orientation":"h","seed":20817},{"type":"fence","x":960,"y":825,"r":34,"orientation":"v","seed":20818},{"type":"fence","x":825,"y":960,"r":34,"orientation":"h","seed":20819},{"type":"fence","x":960,"y":891,"r":34,"orientation":"v","seed":20820},{"type":"fence","x":891,"y":960,"r":34,"orientation":"h","seed":20821},{"type":"fence","x":960,"y":957,"r":34,"orientation":"v","seed":20822},{"type":"fence","x":957,"y":960,"r":34,"orientation":"h","seed":20823},{"type":"fence","x":902,"y":33,"r":34,"orientation":"v","seed":20824},{"type":"fence","x":33,"y":902,"r":34,"orientation":"h","seed":20825},{"type":"fence","x":902,"y":99,"r":34,"orientation":"v","seed":20826},{"type":"fence","x":99,"y":902,"r":34,"orientation":"h","seed":20827},{"type":"fence","x":902,"y":165,"r":34,"orientation":"v","seed":20828},{"type":"fence","x":165,"y":902,"r":34,"orientation":"h","seed":20829},{"type":"fence","x":902,"y":231,"r":34,"orientation":"v","seed":20830},{"type":"fence","x":231,"y":902,"r":34,"orientation":"h","seed":20831},{"type":"fence","x":297,"y":902,"r":34,"orientation":"h","seed":20832},{"type":"fence","x":363,"y":902,"r":34,"orientation":"h","seed":20833},{"type":"fence","x":902,"y":429,"r":34,"orientation":"v","seed":20834},{"type":"fence","x":902,"y":495,"r":34,"orientation":"v","seed":20835},{"type":"fence","x":902,"y":561,"r":34,"orientation":"v","seed":20836},{"type":"fence","x":902,"y":627,"r":34,"orientation":"v","seed":20837},{"type":"fence","x":902,"y":693,"r":34,"orientation":"v","seed":20838},{"type":"fence","x":693,"y":902,"r":34,"orientation":"h","seed":20839},{"type":"fence","x":902,"y":759,"r":34,"orientation":"v","seed":20840},{"type":"fence","x":759,"y":902,"r":34,"orientation":"h","seed":20841},{"type":"fence","x":902,"y":825,"r":34,"orientation":"v","seed":20842},{"type":"fence","x":825,"y":902,"r":34,"orientation":"h","seed":20843},{"type":"fence","x":960,"y":165,"r":34,"orientation":"v","seed":21528,"zone":"cornerGateZone"},{"type":"fence","x":960,"y":231,"r":34,"orientation":"v","seed":21529,"zone":"cornerGateZone"},{"type":"fence","x":902,"y":297,"r":34,"orientation":"v","seed":21530,"zone":"cornerGateZone"},{"type":"fence","x":902,"y":363,"r":34,"orientation":"v","seed":21531,"zone":"cornerGateZone"},{"type":"fence","x":478,"y":960,"r":19,"orientation":"h","seed":21532,"zone":"cornerGateZone"},{"type":"fence","x":631,"y":960,"r":30,"orientation":"h","seed":21533,"zone":"cornerGateZone"},{"type":"gate","x":548,"y":960,"r":70,"orientation":"h","seed":21534,"zone":"cornerGateZone"},{"type":"fence","x":297,"y":960,"r":34,"orientation":"h","seed":22401}],"obstacles":[{"x":3627,"y":3253,"w":66,"h":66,"kind":"rock","classic":1},{"x":3921,"y":906,"w":34,"h":34,"kind":"rock","classic":1},{"x":853,"y":1352,"w":54,"h":54,"kind":"rock","classic":1},{"x":3470,"y":157,"w":52,"h":52,"kind":"tree","classic":1},{"x":137,"y":3343,"w":64,"h":64,"kind":"tree","classic":1},{"x":837,"y":2246,"w":50,"h":50,"kind":"tree","classic":1},{"x":470,"y":3279,"w":42,"h":42,"kind":"rock","classic":1},{"x":1597,"y":2934,"w":30,"h":30,"kind":"tree","classic":1},{"x":3670,"y":2641,"w":38,"h":38,"kind":"tree","classic":1},{"x":2244,"y":2446,"w":40,"h":40,"kind":"tree","classic":1},{"x":712,"y":1713,"w":46,"h":46,"kind":"tree","classic":1},{"x":2434,"y":1308,"w":48,"h":48,"kind":"rock","classic":1},{"x":3045,"y":3940,"w":64,"h":64,"kind":"rock","classic":1},{"x":2836,"y":2614,"w":56,"h":56,"kind":"tree","classic":1},{"x":2095,"y":207,"w":58,"h":58,"kind":"tree","classic":1},{"x":2752,"y":2308,"w":32,"h":32,"kind":"tree","classic":1},{"x":1568,"y":1051,"w":70,"h":70,"kind":"rock","classic":1},{"x":2009,"y":1788,"w":58,"h":58,"kind":"rock","classic":1},{"x":3186,"y":3046,"w":40,"h":40,"kind":"tree","classic":1},{"x":725,"y":1364,"w":64,"h":64,"kind":"rock","classic":1},{"x":3842,"y":3895,"w":54,"h":54,"kind":"rock","classic":1},{"x":3723,"y":2630,"w":40,"h":40,"kind":"rock","classic":1},{"x":3986,"y":819,"w":38,"h":38,"kind":"tree","classic":1},{"x":727,"y":1574,"w":40,"h":40,"kind":"tree","classic":1},{"x":173,"y":1830,"w":54,"h":54,"kind":"rock","classic":1},{"x":1410,"y":3299,"w":34,"h":34,"kind":"rock","classic":1},{"x":1238,"y":3472,"w":34,"h":34,"kind":"rock","classic":1},{"x":3272,"y":2077,"w":50,"h":50,"kind":"rock","classic":1},{"x":2693,"y":3907,"w":38,"h":38,"kind":"tree","classic":1},{"x":1824,"y":1871,"w":50,"h":50,"kind":"rock","classic":1},{"x":2770,"y":481,"w":40,"h":40,"kind":"tree","classic":1},{"x":2079,"y":2608,"w":46,"h":46,"kind":"tree","classic":1},{"x":973,"y":3104,"w":34,"h":34,"kind":"rock","classic":1},{"x":2303,"y":1620,"w":42,"h":42,"kind":"tree","classic":1},{"x":3589,"y":2220,"w":52,"h":52,"kind":"rock","classic":1},{"x":2075,"y":774,"w":40,"h":40,"kind":"tree","classic":1},{"x":2663,"y":1573,"w":62,"h":62,"kind":"tree","classic":1},{"x":625,"y":2515,"w":54,"h":54,"kind":"tree","classic":1},{"x":3656,"y":1332,"w":66,"h":66,"kind":"rock","classic":1},{"x":3954,"y":3447,"w":66,"h":66,"kind":"rock","classic":1},{"x":1691,"y":592,"w":34,"h":34,"kind":"rock","classic":1},{"x":986,"y":692,"w":44,"h":44,"kind":"tree","classic":1},{"x":154,"y":2208,"w":60,"h":60,"kind":"rock","classic":1},{"x":2784,"y":4000,"w":70,"h":70,"kind":"rock","classic":1},{"x":2075,"y":170,"w":36,"h":36,"kind":"rock","classic":1},{"x":3387,"y":2469,"w":54,"h":54,"kind":"rock","classic":1},{"x":1073,"y":2278,"w":46,"h":46,"kind":"rock","classic":1},{"x":2285,"y":2798,"w":36,"h":36,"kind":"rock","classic":1},{"x":869,"y":317,"w":44,"h":44,"kind":"tree","classic":1},{"x":470,"y":2591,"w":34,"h":34,"kind":"tree","classic":1},{"x":2707,"y":1073,"w":64,"h":64,"kind":"rock","classic":1},{"x":866,"y":1451,"w":44,"h":44,"kind":"rock","classic":1},{"x":1486,"y":3771,"w":62,"h":62,"kind":"rock","classic":1},{"x":2243,"y":1493,"w":40,"h":40,"kind":"tree","classic":1},{"x":3305,"y":810,"w":56,"h":56,"kind":"rock","classic":1},{"x":3949,"y":3639,"w":64,"h":64,"kind":"rock","classic":1},{"x":1697,"y":2304,"w":48,"h":48,"kind":"rock","classic":1},{"x":1615,"y":1568,"w":46,"h":46,"kind":"tree","classic":1},{"x":1040,"y":2018,"w":58,"h":58,"kind":"tree","classic":1},{"x":681,"y":1356,"w":30,"h":30,"kind":"tree","classic":1},{"x":2476,"y":3218,"w":60,"h":60,"kind":"rock","classic":1},{"x":623,"y":682,"w":64,"h":64,"kind":"tree","classic":1},{"x":3994,"y":3104,"w":56,"h":56,"kind":"rock","classic":1},{"x":497,"y":803,"w":36,"h":36,"kind":"rock","classic":1},{"x":3413,"y":2063,"w":62,"h":62,"kind":"rock","classic":1},{"x":430,"y":2758,"w":36,"h":36,"kind":"tree","classic":1},{"x":2209,"y":1476,"w":42,"h":42,"kind":"tree","classic":1},{"x":3861,"y":2983,"w":66,"h":66,"kind":"rock","classic":1},{"x":1487,"y":2945,"w":50,"h":50,"kind":"rock","classic":1},{"x":2894,"y":3293,"w":64,"h":64,"kind":"rock","classic":1},{"x":1443,"y":2958,"w":56,"h":56,"kind":"rock","classic":1},{"x":207,"y":2526,"w":56,"h":56,"kind":"tree","classic":1},{"x":3730,"y":2120,"w":50,"h":50,"kind":"tree","classic":1},{"x":3001,"y":2961,"w":68,"h":68,"kind":"rock","classic":1},{"x":778,"y":400,"w":60,"h":60,"kind":"tree","classic":1},{"x":1790,"y":3461,"w":44,"h":44,"kind":"rock","classic":1},{"x":2616,"y":3407,"w":44,"h":44,"kind":"tree","classic":1},{"x":2124,"y":1009,"w":52,"h":52,"kind":"tree","classic":1},{"x":3645,"y":3973,"w":54,"h":54,"kind":"tree","classic":1},{"x":2299,"y":974,"w":54,"h":54,"kind":"rock","classic":1},{"x":424,"y":2246,"w":46,"h":46,"kind":"tree","classic":1},{"x":3859,"y":172,"w":38,"h":38,"kind":"rock","classic":1},{"x":1095,"y":299,"w":36,"h":36,"kind":"tree","classic":1},{"x":3191,"y":3654,"w":58,"h":58,"kind":"tree","classic":1},{"x":2333,"y":1237,"w":36,"h":36,"kind":"tree","classic":1},{"x":1353,"y":549,"w":50,"h":50,"kind":"tree","classic":1},{"x":3314,"y":2963,"w":36,"h":36,"kind":"tree","classic":1},{"x":2253,"y":199,"w":64,"h":64,"kind":"rock","classic":1},{"x":4019,"y":3704,"w":34,"h":34,"kind":"tree","classic":1},{"x":1294,"y":3999,"w":66,"h":66,"kind":"rock","classic":1},{"x":1567,"y":3207,"w":36,"h":36,"kind":"rock","classic":1},{"x":3815,"y":1945,"w":44,"h":44,"kind":"rock","classic":1},{"x":745,"y":3284,"w":44,"h":44,"kind":"rock","classic":1},{"x":1950,"y":775,"w":60,"h":60,"kind":"tree","classic":1},{"x":886,"y":862,"w":46,"h":46,"kind":"rock","classic":1},{"x":1504,"y":694,"w":62,"h":62,"kind":"rock","classic":1},{"x":2834,"y":3874,"w":32,"h":32,"kind":"tree","classic":1},{"x":3591,"y":908,"w":52,"h":52,"kind":"tree","classic":1},{"x":3789,"y":429,"w":64,"h":64,"kind":"rock","classic":1},{"x":2860,"y":2580,"w":54,"h":54,"kind":"rock","classic":1},{"x":463,"y":3884,"w":62,"h":62,"kind":"tree","classic":1},{"x":2315,"y":2575,"w":42,"h":42,"kind":"tree","classic":1},{"x":1645,"y":614,"w":44,"h":44,"kind":"tree","classic":1},{"x":1368,"y":611,"w":44,"h":44,"kind":"rock","classic":1},{"x":1419,"y":1916,"w":50,"h":50,"kind":"rock","classic":1},{"x":1646,"y":1264,"w":64,"h":64,"kind":"rock","classic":1},{"x":1498,"y":3285,"w":32,"h":32,"kind":"tree","classic":1},{"x":2586,"y":1859,"w":34,"h":34,"kind":"tree","classic":1},{"x":1521,"y":2781,"w":32,"h":32,"kind":"tree","classic":1},{"x":2808,"y":1269,"w":44,"h":44,"kind":"tree","classic":1},{"x":745,"y":1331,"w":54,"h":54,"kind":"tree","classic":1},{"x":2692,"y":1383,"w":64,"h":64,"kind":"tree","classic":1},{"x":1324,"y":766,"w":32,"h":32,"kind":"tree","classic":1},{"x":3972,"y":3641,"w":40,"h":40,"kind":"rock","classic":1},{"x":627,"y":1278,"w":52,"h":52,"kind":"tree","classic":1},{"x":2946,"y":1972,"w":56,"h":56,"kind":"tree","classic":1},{"x":1289,"y":1586,"w":34,"h":34,"kind":"rock","classic":1},{"x":277,"y":1521,"w":64,"h":64,"kind":"tree","classic":1},{"x":828,"y":3999,"w":50,"h":50,"kind":"tree","classic":1},{"x":1424,"y":728,"w":68,"h":68,"kind":"rock","classic":1},{"x":2737,"y":1702,"w":42,"h":42,"kind":"tree","classic":1},{"x":2296,"y":1571,"w":68,"h":68,"kind":"rock","classic":1},{"x":2512,"y":1193,"w":62,"h":62,"kind":"tree","classic":1},{"x":3301,"y":3226,"w":60,"h":60,"kind":"rock","classic":1},{"x":1763,"y":136,"w":94,"h":94,"kind":"house","classic":1},{"x":3706,"y":100,"w":88,"h":88,"kind":"house","classic":1},{"x":1023,"y":2767,"w":102,"h":102,"kind":"house","classic":1},{"x":961,"y":1693,"w":98,"h":98,"kind":"house","classic":1},{"x":576,"y":2208,"w":82,"h":82,"kind":"house","classic":1},{"x":263,"y":560,"w":92,"h":92,"kind":"house","classic":1},{"x":2068,"y":3806,"w":102,"h":102,"kind":"house","classic":1},{"x":3554,"y":1561,"w":82,"h":82,"kind":"house","classic":1},{"x":4000,"y":2183,"w":94,"h":94,"kind":"house","classic":1},{"x":1368,"y":3394,"w":74,"h":74,"kind":"ruin","classic":1},{"x":1951,"y":2982,"w":74,"h":74,"kind":"ruin","classic":1},{"x":128,"y":495,"w":70,"h":70,"kind":"ruin","classic":1},{"x":388,"y":231,"w":68,"h":68,"kind":"ruin","classic":1},{"x":3878,"y":3185,"w":72,"h":72,"kind":"ruin","classic":1},{"x":1486,"y":3488,"w":66,"h":66,"kind":"ruin","classic":1},{"x":2032,"y":4040,"w":76,"h":76,"kind":"ruin","classic":1},{"x":2644,"y":517,"w":64,"h":64,"kind":"ruin","classic":1},{"x":1888,"y":1481,"w":54,"h":54,"kind":"ruin","classic":1},{"x":271,"y":739,"w":54,"h":54,"kind":"ruin","classic":1},{"x":146,"y":3644,"w":54,"h":54,"kind":"ruin","classic":1},{"x":2352,"y":3644,"w":72,"h":72,"kind":"ruin","classic":1},{"x":3607,"y":1688,"w":66,"h":66,"kind":"ruin","classic":1},{"x":1281,"y":1456,"w":56,"h":56,"kind":"ruin","classic":1},{"x":198,"y":1402,"w":76,"h":76,"kind":"ruin","classic":1},{"x":301,"y":2457,"w":60,"h":60,"kind":"ruin","classic":1},{"x":4025,"y":3828,"w":56,"h":56,"kind":"ruin","classic":1},{"x":2954,"y":2315,"w":64,"h":64,"kind":"ruin","classic":1},{"x":3759,"y":2774,"w":66,"h":66,"kind":"ruin","classic":1},{"x":3902,"y":2446,"w":52,"h":52,"kind":"ruin","classic":1},{"x":4011,"y":2665,"w":76,"h":76,"kind":"ruin","classic":1},{"x":1213,"y":2919,"w":62,"h":62,"kind":"ruin","classic":1},{"x":3483,"y":3589,"w":74,"h":74,"kind":"ruin","classic":1},{"x":2290,"y":677,"w":62,"h":62,"kind":"ruin","classic":1},{"x":3628,"y":1889,"w":62,"h":62,"kind":"ruin","classic":1},{"x":3000,"y":1329,"w":76,"h":76,"kind":"pond","classic":1},{"x":3028,"y":923,"w":86,"h":86,"kind":"pond","classic":1},{"x":1364,"y":1675,"w":86,"h":86,"kind":"pond","classic":1},{"x":1418,"y":260,"w":78,"h":78,"kind":"pond","classic":1},{"x":3343,"y":3343,"w":70,"h":70,"kind":"pond","classic":1},{"x":2698,"y":2580,"w":90,"h":90,"kind":"pond","classic":1},{"x":3662,"y":979,"w":96,"h":96,"kind":"pond","classic":1},{"x":181,"y":3491,"w":84,"h":84,"kind":"pond","classic":1},{"x":1296,"y":3563,"w":68,"h":68,"kind":"pond","classic":1},{"x":3468,"y":668,"w":116,"h":116,"kind":"market","classic":1},{"x":345,"y":1900,"w":102,"h":102,"kind":"market","classic":1},{"x":3203,"y":2250,"w":32,"h":32,"kind":"crate","classic":1},{"x":779,"y":2747,"w":24,"h":24,"kind":"crate","classic":1},{"x":486,"y":160,"w":22,"h":22,"kind":"crate","classic":1},{"x":2837,"y":3018,"w":30,"h":30,"kind":"crate","classic":1},{"x":3950,"y":1197,"w":26,"h":26,"kind":"crate","classic":1},{"x":1679,"y":98,"w":32,"h":32,"kind":"crate","classic":1},{"x":748,"y":3189,"w":26,"h":26,"kind":"crate","classic":1},{"x":1121,"y":2524,"w":32,"h":32,"kind":"crate","classic":1},{"x":3219,"y":3228,"w":24,"h":24,"kind":"crate","classic":1},{"x":3844,"y":2557,"w":24,"h":24,"kind":"crate","classic":1},{"x":2439,"y":518,"w":32,"h":32,"kind":"crate","classic":1},{"x":3276,"y":2621,"w":30,"h":30,"kind":"crate","classic":1},{"x":835,"y":4077,"w":24,"h":24,"kind":"crate","classic":1},{"x":277,"y":992,"w":24,"h":24,"kind":"crate","classic":1},{"x":3449,"y":1063,"w":24,"h":24,"kind":"crate","classic":1},{"x":3503,"y":1759,"w":24,"h":24,"kind":"crate","classic":1},{"x":411,"y":2447,"w":30,"h":30,"kind":"crate","classic":1},{"x":2860,"y":1076,"w":28,"h":28,"kind":"crate","classic":1},{"x":2862,"y":534,"w":24,"h":24,"kind":"crate","classic":1},{"x":2476,"y":357,"w":24,"h":24,"kind":"crate","classic":1},{"x":2685,"y":1220,"w":28,"h":28,"kind":"crate","classic":1},{"x":1945,"y":1615,"w":22,"h":22,"kind":"crate","classic":1},{"x":3387,"y":1329,"w":28,"h":28,"kind":"crate","classic":1},{"x":2395,"y":651,"w":24,"h":24,"kind":"crate","classic":1},{"x":885,"y":3040,"w":26,"h":26,"kind":"crate","classic":1},{"x":1934,"y":3591,"w":70,"h":70,"kind":"shed","classic":1},{"x":3473,"y":1809,"w":78,"h":78,"kind":"shed","classic":1},{"x":3876,"y":573,"w":78,"h":78,"kind":"shed","classic":1},{"x":1629,"y":388,"w":94,"h":94,"kind":"shed","classic":1},{"x":1990,"y":1232,"w":84,"h":84,"kind":"shed","classic":1},{"x":2575,"y":675,"w":80,"h":80,"kind":"shed","classic":1},{"x":2498,"y":925,"w":88,"h":88,"kind":"shed","classic":1},{"x":4006,"y":1744,"w":86,"h":86,"kind":"shed","classic":1},{"x":2971,"y":427,"w":28,"h":28,"kind":"bin","classic":1},{"x":1255,"y":2244,"w":28,"h":28,"kind":"bin","classic":1},{"x":2031,"y":3268,"w":24,"h":24,"kind":"bin","classic":1},{"x":2745,"y":3776,"w":34,"h":34,"kind":"bin","classic":1},{"x":2443,"y":1054,"w":26,"h":26,"kind":"bin","classic":1},{"x":561,"y":2134,"w":28,"h":28,"kind":"bin","classic":1},{"x":1662,"y":3033,"w":28,"h":28,"kind":"bin","classic":1},{"x":1368,"y":1031,"w":28,"h":28,"kind":"bin","classic":1},{"x":1076,"y":410,"w":32,"h":32,"kind":"bin","classic":1},{"x":2025,"y":266,"w":30,"h":30,"kind":"bin","classic":1},{"x":2469,"y":2852,"w":30,"h":30,"kind":"bin","classic":1},{"x":387,"y":2710,"w":32,"h":32,"kind":"bin","classic":1},{"x":1153,"y":2993,"w":34,"h":34,"kind":"bin","classic":1},{"x":220,"y":1906,"w":32,"h":32,"kind":"bin","classic":1},{"x":3465,"y":2765,"w":54,"h":54,"kind":"dumpster","classic":1},{"x":219,"y":1768,"w":44,"h":44,"kind":"dumpster","classic":1},{"x":3765,"y":3364,"w":42,"h":42,"kind":"dumpster","classic":1},{"x":3636,"y":2520,"w":52,"h":52,"kind":"dumpster","classic":1},{"x":2006,"y":2464,"w":50,"h":50,"kind":"dumpster","classic":1},{"x":1051,"y":148,"w":54,"h":54,"kind":"dumpster","classic":1},{"x":1209,"y":1131,"w":50,"h":50,"kind":"dumpster","classic":1},{"x":957,"y":2949,"w":54,"h":54,"kind":"dumpster","classic":1},{"x":1382,"y":2689,"w":84,"h":84,"kind":"wreck","classic":1},{"x":4052,"y":474,"w":66,"h":66,"kind":"wreck","classic":1},{"x":2120,"y":2503,"w":74,"h":74,"kind":"wreck","classic":1},{"x":198,"y":3223,"w":84,"h":84,"kind":"wreck","classic":1},{"x":3544,"y":3837,"w":84,"h":84,"kind":"wreck","classic":1},{"x":2382,"y":2141,"w":82,"h":82,"kind":"wreck","classic":1},{"x":3021,"y":181,"w":64,"h":64,"kind":"wreck","classic":1},{"x":2399,"y":1670,"w":74,"h":74,"kind":"wreck","classic":1},{"x":2793,"y":1971,"w":58,"h":58,"kind":"wreck","classic":1},{"x":2222,"y":1673,"w":74,"h":74,"kind":"haystack","classic":1},{"x":3522,"y":2435,"w":54,"h":54,"kind":"haystack","classic":1},{"x":648,"y":2740,"w":54,"h":54,"kind":"haystack","classic":1},{"x":1149,"y":1061,"w":60,"h":60,"kind":"haystack","classic":1},{"x":1249,"y":668,"w":56,"h":56,"kind":"haystack","classic":1},{"x":1438,"y":2037,"w":64,"h":64,"kind":"haystack","classic":1},{"x":2883,"y":1682,"w":54,"h":54,"kind":"haystack","classic":1},{"x":2175,"y":560,"w":72,"h":72,"kind":"haystack","classic":1},{"x":2405,"y":1472,"w":72,"h":72,"kind":"haystack","classic":1},{"x":2068,"y":3040,"w":62,"h":62,"kind":"haystack","classic":1},{"x":1204,"y":2015,"w":52,"h":52,"kind":"haystack","classic":1},{"x":2541,"y":3925,"w":60,"h":60,"kind":"haystack","classic":1},{"x":1665,"y":3587,"w":34,"h":34,"kind":"bale","classic":1},{"x":3033,"y":3309,"w":38,"h":38,"kind":"bale","classic":1},{"x":2911,"y":4061,"w":36,"h":36,"kind":"bale","classic":1},{"x":3349,"y":2686,"w":44,"h":44,"kind":"bale","classic":1},{"x":3698,"y":285,"w":42,"h":42,"kind":"bale","classic":1},{"x":1108,"y":3023,"w":34,"h":34,"kind":"bale","classic":1},{"x":3429,"y":2620,"w":44,"h":44,"kind":"bale","classic":1},{"x":636,"y":3107,"w":44,"h":44,"kind":"bale","classic":1},{"x":1174,"y":2280,"w":44,"h":44,"kind":"bale","classic":1},{"x":2133,"y":2907,"w":44,"h":44,"kind":"bale","classic":1},{"x":1781,"y":2400,"w":44,"h":44,"kind":"bale","classic":1},{"x":3690,"y":3661,"w":32,"h":32,"kind":"bale","classic":1},{"x":747,"y":2917,"w":46,"h":46,"kind":"bale","classic":1},{"x":3870,"y":2170,"w":34,"h":34,"kind":"bale","classic":1},{"x":932,"y":176,"w":44,"h":44,"kind":"bale","classic":1},{"x":1773,"y":1283,"w":32,"h":32,"kind":"bale","classic":1},{"x":276,"y":1626,"w":42,"h":42,"kind":"bale","classic":1},{"x":2298,"y":2732,"w":38,"h":38,"kind":"bale","classic":1},{"x":2099,"y":1163,"w":42,"h":42,"kind":"bale","classic":1},{"x":2076,"y":1323,"w":40,"h":40,"kind":"bale","classic":1},{"x":1072,"y":3726,"w":72,"h":72,"kind":"tractor","classic":1},{"x":1025,"y":3565,"w":72,"h":72,"kind":"tractor","classic":1},{"x":2776,"y":1802,"w":74,"h":74,"kind":"tractor","classic":1},{"x":3698,"y":691,"w":68,"h":68,"kind":"tractor","classic":1},{"x":507,"y":3709,"w":68,"h":68,"kind":"tractor","classic":1},{"x":4006,"y":2475,"w":66,"h":66,"kind":"ruin","classic":1},{"x":1882,"y":2776,"w":64,"h":64,"kind":"ruin","classic":1},{"x":2616,"y":2403,"w":54,"h":54,"kind":"ruin","classic":1},{"x":3136,"y":3916,"w":54,"h":54,"kind":"ruin","classic":1},{"x":1493,"y":2644,"w":46,"h":46,"kind":"ruin","classic":1},{"x":2357,"y":3308,"w":62,"h":62,"kind":"ruin","classic":1},{"x":1107,"y":946,"w":54,"h":54,"kind":"ruin","classic":1},{"x":3393,"y":859,"w":60,"h":60,"kind":"ruin","classic":1},{"x":1643,"y":2527,"w":138,"h":138,"kind":"guild","classic":1},{"x":2337,"y":2087,"w":26,"h":26,"kind":"barrel","classic":1},{"x":1832,"y":2319,"w":28,"h":28,"kind":"barrel","classic":1},{"x":2124,"y":1642,"w":30,"h":30,"kind":"barrel","classic":1},{"x":2370,"y":2456,"w":26,"h":26,"kind":"barrel","classic":1},{"x":1810,"y":2037,"w":28,"h":28,"kind":"barrel","classic":1},{"x":2401,"y":1884,"w":30,"h":30,"kind":"barrel","classic":1},{"x":1858,"y":1647,"w":28,"h":28,"kind":"barrel","classic":1},{"x":1796,"y":2207,"w":26,"h":26,"kind":"barrel","classic":1},{"x":2350,"y":2646,"w":28,"h":28,"kind":"barrel","classic":1},{"x":2976,"y":1760,"w":26,"h":26,"kind":"barrel","classic":1},{"x":1577,"y":3073,"w":28,"h":28,"kind":"barrel","classic":1},{"x":1751,"y":855,"w":30,"h":30,"kind":"barrel","classic":1},{"x":3303,"y":2856,"w":26,"h":26,"kind":"barrel","classic":1},{"x":508,"y":2370,"w":28,"h":28,"kind":"barrel","classic":1},{"x":3156,"y":680,"w":30,"h":30,"kind":"barrel","classic":1},{"x":2261,"y":4010,"w":26,"h":26,"kind":"barrel","classic":1},{"x":1639,"y":2009,"w":26,"h":26,"kind":"barrel","classic":1},{"x":2607,"y":1752,"w":28,"h":28,"kind":"barrel","classic":1},{"x":908,"y":2575,"w":30,"h":30,"kind":"barrel","classic":1},{"x":2693,"y":782,"w":26,"h":26,"kind":"barrel","classic":1},{"x":1980,"y":2290,"w":116,"h":100},{"x":953,"y":0,"w":14,"h":66,"kind":"fence","classic":1},{"x":0,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":66,"w":14,"h":66,"kind":"fence","classic":1},{"x":66,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":132,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":198,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":264,"w":14,"h":66,"kind":"fence","classic":1},{"x":953,"y":330,"w":14,"h":66,"kind":"fence","classic":1},{"x":330,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":396,"w":14,"h":66,"kind":"fence","classic":1},{"x":396,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":462,"w":14,"h":66,"kind":"fence","classic":1},{"x":953,"y":528,"w":14,"h":66,"kind":"fence","classic":1},{"x":953,"y":594,"w":14,"h":66,"kind":"fence","classic":1},{"x":953,"y":660,"w":14,"h":66,"kind":"fence","classic":1},{"x":660,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":726,"w":14,"h":66,"kind":"fence","classic":1},{"x":726,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":792,"w":14,"h":66,"kind":"fence","classic":1},{"x":792,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":858,"w":14,"h":66,"kind":"fence","classic":1},{"x":858,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":924,"w":14,"h":66,"kind":"fence","classic":1},{"x":924,"y":953,"w":66,"h":14,"kind":"fence","classic":1},{"x":895,"y":0,"w":14,"h":66,"kind":"fence","classic":1},{"x":0,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":895,"y":66,"w":14,"h":66,"kind":"fence","classic":1},{"x":66,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":895,"y":132,"w":14,"h":66,"kind":"fence","classic":1},{"x":132,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":895,"y":198,"w":14,"h":66,"kind":"fence","classic":1},{"x":198,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":264,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":330,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":895,"y":396,"w":14,"h":66,"kind":"fence","classic":1},{"x":895,"y":462,"w":14,"h":66,"kind":"fence","classic":1},{"x":895,"y":528,"w":14,"h":66,"kind":"fence","classic":1},{"x":895,"y":594,"w":14,"h":66,"kind":"fence","classic":1},{"x":895,"y":660,"w":14,"h":66,"kind":"fence","classic":1},{"x":660,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":895,"y":726,"w":14,"h":66,"kind":"fence","classic":1},{"x":726,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":895,"y":792,"w":14,"h":66,"kind":"fence","classic":1},{"x":792,"y":895,"w":66,"h":14,"kind":"fence","classic":1},{"x":953,"y":132,"w":14,"h":66,"kind":"fence","classic":1},{"x":953,"y":198,"w":14,"h":66,"kind":"fence","classic":1},{"x":895,"y":264,"w":14,"h":66,"kind":"fence","classic":1},{"x":895,"y":330,"w":14,"h":66,"kind":"fence","classic":1},{"x":460,"y":953,"w":36,"h":14,"kind":"fence","classic":1},{"x":602,"y":953,"w":58,"h":14,"kind":"fence","classic":1},{"x":496,"y":953,"w":104,"h":14,"kind":"gate","classic":1},{"x":264,"y":953,"w":66,"h":14,"kind":"fence","classic":1}]};
 N.acidShots=[];N.acidSeq=0;N.seq=N.ack=N.soloTick=N.soloKills=N.dropSeq=N.soloUpgradeSeq=0;N.tick=-1;N.soloDrops=arenaSeedMapXp(N.world);N.dropSeq=N.soloDrops.length;N.drops=[];N.weaponDrops=[];N.levelBossDone=[];
 N.soloAcc=0;N.soloSwing=-100;N.soloInvul=0;N.mobHistory=[];N.mobRenderTick=null;N.soloSpawnCache=null;N.hordeTotal=100;
 N.soloRunNonce='r'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,13);N.soloWave=1;N.soloState='play';N.soloChoice=null;N.soloChestSeq=0;N.soloBetweenUntil=0;
 N.soloChests=[[603,2368],[291,1379],[3119,2452],[2506,2256],[3460,3116],[930,1524],[2922,602],[3601,527],[624,876]].map((p,i)=>({id:i+1,x:p[0],y:p[1],opened:false,style:'classic'}));
 N.choiceUiId='';N.hurtUntil=0;N.lastMyHp=null;A()?.unlock();B().unlockSound?.();
 resetExp(N.world);N.expSupported=true;N.rule=arenaRuleInit(N.world,mode);N.ruleSupported=true;N.defenseSupported=true;N.legendSupported=true;resetArenaBreakables(N.world);N.breakSupported=true;N.explore=arenaExploreInit(N.world);N.exploreSupported=true;N.rescue=arenaRescueInit(N.world);N.rescueSupported=true;N.forgeSupported=true;N.rescueVisual=null;N.tradeUiKey='';N.runUiKey='';
 N.soloCrowd=createArenaCrowdSteering(N.world,(p,x,y,dt)=>moveLocal(p,x*N.world.speed*dt*(p.spellSlowFactor||1),y*N.world.speed*dt*(p.spellSlowFactor||1)));
 N.lastFrame=N.lastState=N.lastPing=N.lastInput=0;resetRenderQuality();
 N.delta={x:0,y:0};N.pending=[];N.players.clear();N.looks.clear();N.presence.clear();N.lastLookSignature='';N.lastLookCheck=0;N.lookSyncEnabled=false;N.stick.ptr=null;N.stick.x=N.stick.y=0;
 if(el('ns140Pad'))el('ns140Pad').classList.remove('active');
 N.me={id:'p1',activeWeapon:localArenaLook().weapon||'sword',x:2030,y:2070,tx:2030,ty:2070,hp:100,maxHp:100,damage:22,speedMult:1,kills:0,attackTick:-100,online:true,knocked:false,xp:0,xpNeed:160,level:1,xpCollected:0,queuedUpgrades:0};
 B().arenaSoloTalent?.(N.soloResultToken,N.me);arenaSpellInit(N.me,localArenaLook().heroClass);N.players.set('p1',N.me);rememberLook('p1',0,localArenaLook());
 startSoloHorde(1);
 if(resumeSnapshot){if(!ns263RestoreSolo(resumeSnapshot))return false;}
 else if(!ns263PersistSolo())B().toast?.('Nova zona: lokalni checkpoint nije sačuvan.');
 N.ns264LastSavedAt=Date.now();
 window.NS154_GOBLINS?.prewarm();window.NS157_SCENERY?.prewarm();
 status('V'+(document.querySelector('meta[name="ns-release"]')?.content||'207')+' · SOLO · PLAVI EXP KRISTALI');
 return true;
}

// BEGIN V207 MAP XP
// Map gems use the same run-local XP pool and packet format as enemy drops.
// Seed once per new round. Keep static gems until pickup; never respawn on reconnect.
function arenaSeedMapXp(world){
 const out=[],clear=(x,y)=>x>=24&&y>=24&&x<=world.w-24&&y<=world.h-24&&!(world.obstacles||[]).some(o=>{const dx=x-Math.max(o.x,Math.min(x,o.x+o.w)),dy=y-Math.max(o.y,Math.min(y,o.y+o.h));return dx*dx+dy*dy<28*28});
 for(const p of world.classicProps||[]){if(p.type!=='crystal')continue;
  let x=p.x,y=p.y,found=clear(x,y);
  for(let d=24;!found&&d<=144;d+=24)for(let i=0;i<16&&!found;i++){const a=i*Math.PI/8,xx=Math.round(p.x+Math.cos(a)*d),yy=Math.round(p.y+Math.sin(a)*d);if(clear(xx,yy)){x=xx;y=yy;found=true}}
  if(found)out.push({id:out.length+1,x,y,value:5,expires:1000000000000,mapXp:true});
 }
 return out;
}
function arenaPushXp(drops,drop,cap){
 if(!drop)return;
 if(drops.length>=cap){const i=drops.findIndex(d=>!d.mapXp);if(i<0)return;drops.splice(i,1)}
 drops.push(drop);
}
// END V207 MAP XP

// V265: match server XP balancing for stronger enemies and higher waves.
function ns265SoloXpKillValue(kind,wave=1){
 const base=kind==='dragon'?120:kind==='werewolfAlpha'?75:kind==='boss'?65:
  kind==='rotfiend'?55:kind==='troll'?45:kind==='elephant'?14:
  kind==='worm'?11:kind==='spider'||kind==='crawler'?10:7;
 const w=Math.max(1,Math.min(999,Math.floor(Number(wave)||1)));
 return Math.min(200,Math.round(base*(1+Math.min(1,(w-1)*.05))));
}
function spawnSoloXpCrystal(mob){
 if(mob.templePressure)return;
 if(!mob.exploreCounted&&['troll','rotfiend','boss','werewolfAlpha','dragon'].includes(mob.kind))N.resultBosses=(N.resultBosses||0)+1;
 arenaExploreKill(N.explore,N.me,mob,N.soloTick,LAB.enabled);expDrop(N.expedition,mob,LAB.enabled||N.explore?.invalid);
 const d={id:++N.dropSeq,x:mob.x,y:mob.y,value:ns265SoloXpKillValue(mob.kind,N.soloWave),expires:N.soloTick+1800,readyAt:N.soloTick+12};
 arenaPushXp(N.soloDrops,d,XP_CAP);arenaMaybeWeaponDrop(N.weaponDrops,mob,N.soloWave,N.soloTick,d.id);
}
function addSoloRunXp(amount){
 const p=N.me;if(!p)return;
 p.xp=(p.xp||0)+amount;p.xpCollected=(p.xpCollected||0)+1;
 let levels=0;
 while(p.level<100&&p.xp>=p.xpNeed&&levels++<3){
  p.xp-=p.xpNeed;p.level++;p.xpNeed=Math.ceil(xpNeeded(p.level)*(p.xpTax||1));
  p.hp=Math.min(p.maxHp,p.hp+12);
  p.queuedUpgrades=Math.min(10,(p.queuedUpgrades||0)+1);
  A()?.play('level',{gain:.75});
  announceArena('✦ NOVI NIVO '+p.level+' · IZABERI NADOGRADNJU');
 }
 if(p.level>=100)p.xp=0;
}
function stepSoloXpCrystals(){
 const p=N.me;if(!p)return;
 const out=[];
 for(const d of N.soloDrops){
  if(d.expires<=N.soloTick)continue;
  // V222: kill crystals visibly land before proximity attraction; map/old drops remain compatible.
  if((d.readyAt||0)>N.soloTick||p.hp<=0||p.knocked||p.finalDead||p.background||p.paused){out.push(d);continue}
  const dx=p.x-d.x,dy=p.y-d.y,dist=Math.hypot(dx,dy);
  const attract=120+(p.perks?.magnet?60:0);
  if(dist<attract&&dist>0.00001){
   const pull=Math.min(dist,(200+(attract-dist)*2.2)/30);
   d.x+=dx/dist*pull;d.y+=dy/dist*pull;
  }
  if((p.x-d.x)**2+(p.y-d.y)**2<=25**2){
   addSoloRunXp(d.value);
   A()?.play('xp',{gain:.55});
  }else out.push(d);
 }
 N.soloDrops=out;
 if(!N.soloChoice&&(p.queuedUpgrades||0)>0){
  p.queuedUpgrades--;
  N.soloChoice={id:10000+ ++N.soloUpgradeSeq,kind:'xp',level:p.level,
   owner:'p1',seq:++N.soloChestSeq,until:Date.now()+6500};
  N.choiceUiId='';
 }
}

function soloDamageRule(p,m,d){return arenaCampDamage(p,m,arenaCombatDamage(N.rule,N.world,N.expedition?.id,p,m,d),N.soloTick)}
// V206: one-shot Solo results; no per-frame DOM, no separate progression wallet.
function arenaSoloResultStats(me,wave,ticks,bosses,chests,mode,blocked,reason){
 const count=(v,max,min=0)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):min;
 return {kills:count(me?.kills,1000000),seconds:count(ticks/30,86400),wave:count(wave,10000,1),level:count(me?.level,1000,1),crystals:count(me?.xpCollected,1000000),bosses:count(bosses,10000),chests:count(chests,10000),mode:arenaRuleMode(mode),blocked:!!blocked,reason:['victory','defeat','dead'].includes(reason)?reason:'dead'};
}
function finishSoloRun(reason){
 if(!N.solo||N.phase!=='running'||N.soloResult)return false;
 const stats=arenaSoloResultStats(N.me,N.soloWave,N.resultActiveTicks||0,N.resultBosses||0,N.explore?.chests||0,N.rule?.mode,LAB.enabled||!!N.explore?.invalid||!!N.soloRewardBlocked,reason);
 stats.elapsedSeconds=Math.floor((N.runElapsedTicks||0)/30);stats.downs=0;stats.deaths=reason==='dead'?1:0;stats.revives=0;stats.rescues=0;
 N.soloResult={stats,reward:null}; // latch BEFORE any callback can award again
 ns263DeleteFinishedSolo();
 try{if(!stats.blocked)syncArenaAccount()}catch{}
 try{N.soloResult.reward=B().arenaSoloFinish?.(N.soloResultToken,stats)||null}catch(e){console.warn('Solo reward settlement failed',e)}
 N.soloResultToken=null;N.phase='solo_ended';N.paused=false;N.keys.clear();N.stick.ptr=null;N.stick.x=N.stick.y=0;
 try{closeArenaMenu(false);window.NS160_LAB?.close();A()?.stop()}catch{}
 status(reason==='victory'?'POBEDA':'KRAJ PARTIJE');
 showSoloResults(N.soloResult);return true;
}
function finishArenaMp(message){
 if(N.solo||N.mpResult||N.phase!=='running')return false;
 const raw=message?.stats,rows=Array.isArray(raw?.players)?raw.players:[...N.players.values()].map(p=>({id:p.id,name:N.looks.get(p.id)?.look?.name||p.id,kills:p.kills,level:p.level,crystals:p.xpCollected,revives:p.revivesUsed}));
 const count=(v,max=1000000)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
 const team=rows.filter(q=>q&&/^p[1-6]$/.test(q.id)).slice(0,6).map(q=>({id:q.id,name:String(q.name||q.id).slice(0,24),kills:count(q.kills),level:Math.max(1,count(q.level,1000)),crystals:count(q.crystals),revives:count(q.revives,3),downs:count(q.downs??q.revives),deaths:count(q.deaths,1),rescues:count(q.rescues)}));
 const own=team.find(p=>p.id===N.id)||{},reason=message.reason==='victory'?'victory':message.reason==='village_destroyed'?'defeat':'dead';
 N.mpResult={mp:true,team,stats:{kills:own.kills||0,seconds:count(raw?.seconds??N.tick/30,86400),wave:Math.max(1,count(raw?.wave??N.wave,10000)),level:own.level||1,crystals:own.crystals||0,bosses:N.explore?.trolls||0,chests:N.explore?.chests||0,mode:arenaRuleMode(N.rule?.mode),reason}};
 Object.assign(N.mpResult.stats,{elapsedSeconds:count(raw?.elapsedSeconds??(N.runElapsedTicks||0)/30,Number.MAX_SAFE_INTEGER),downs:own.downs||0,deaths:own.deaths||0,revives:own.revives||0,rescues:own.rescues||0});
 // Only an explicit new relay end packet is eligible; never settle a guessed fallback.
 if(raw?.progression===233&&raw.blocked===false&&raw.players?.find(q=>q.id===N.id)?.eligible===true&&['team_wipe','village_destroyed','victory'].includes(message.reason)){try{N.mpResult.reward=B().arenaMpFinish?.(N.mpProgressToken,N.match,N.id,{...N.mpResult.stats,mode:arenaRuleMode(raw.mode),bosses:0,chests:0,blocked:false})||null}catch(e){console.warn('MP reward settlement failed',e)}}
 if(N.mpProgressToken)B().arenaMpCancel?.(N.mpProgressToken);N.mpProgressToken=null;
 releaseArenaRevive();N.phase='ended';N.paused=false;N.pending=[];N.keys.clear();N.stick.ptr=null;N.stick.x=N.stick.y=0;
 try{if(!ns249SharedClassicVoice())window.NS159_VOICE?.stop();closeArenaMenu(false);window.NS160_LAB?.close();A()?.stop()}catch{}
 if(el('ns228Spectate'))el('ns228Spectate').hidden=true;if(el('ns152Choice'))el('ns152Choice').hidden=true;if(el('ns157PauseOverlay'))el('ns157PauseOverlay').hidden=true;setArenaMap(false);
 status(reason==='victory'?'POBEDA · MP':'KRAJ PARTIJE · MP');showSoloResults(N.mpResult);return true;
}
function showSoloResults(result){
 const root=el('ns140Root');if(!root)return;
 let overlay=el('ns206Results');if(!overlay){
  const css=document.createElement('style');css.textContent='#ns206Results{position:absolute;inset:0;z-index:80;background:linear-gradient(160deg,#081411f7,#17291ff7);display:grid;place-items:center;padding:max(10px,env(safe-area-inset-top)) 12px max(10px,env(safe-area-inset-bottom));overflow:auto;touch-action:pan-y;color:#f4e7ca}#ns206Results[hidden]{display:none!important}#ns206Results .ns206Card{width:min(430px,100%);max-height:100%;overflow:auto;padding:18px;border:1px solid #9a8056;border-radius:16px;background:#182820;box-shadow:0 14px 48px #0008;box-sizing:border-box;touch-action:pan-y}#ns206Results h2{font:700 clamp(24px,5vw,34px) Georgia,serif;margin:6px 0;color:#f0d298}#ns206Results p{font:13px/1.4 system-ui;margin:6px 0;color:#bfcfc1}#ns206Results .ns206Grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:12px 0}#ns206Results .ns206Tile{padding:10px;border:1px solid #536b58;border-radius:9px;background:#20352a}#ns206Results .ns206Tile small{display:block;font-size:10px;color:#b1c2b2}#ns206Results .ns206Tile b{display:block;font-size:20px;margin-top:2px;color:#fff0cb}#ns206Results .ns206Reward{border-top:1px solid #8f7854;padding-top:8px}#ns206Results .ns206Track{height:8px;border-radius:8px;background:#10232a;overflow:hidden;margin:7px 0}#ns206Results .ns206Fill{height:100%;background:#7cc9ca}#ns206Results .ns206Buttons{display:grid;gap:7px;margin-top:13px}#ns206Results button{min-height:43px;padding:9px;border-radius:9px;border:1px solid #9caa85;background:#304a3c;color:#f9efd6;font-weight:800;touch-action:manipulation}#ns206Results button:first-child{background:#e1bb76;color:#1b2922}#ns140Root.ns206Ended{touch-action:pan-y}#ns206Results .ns206Card{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}@media(max-height:520px) and (orientation:landscape){#ns206Results .ns206Card{width:min(680px,100%);padding:10px 14px}#ns206Results .ns206Grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:6px 0}#ns206Results .ns206Tile{padding:5px 8px}#ns206Results .ns206Tile b{font-size:16px}#ns206Results .ns206Buttons{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:7px}#ns206Results h2{font-size:24px;margin:2px 0}#ns206Results button{font-size:12px}}';root.append(css);
  overlay=document.createElement('section');overlay.id='ns206Results';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Rezultati partije');root.append(overlay);
 }
 root.classList.add('ns206Ended');overlay.replaceChildren();overlay.hidden=false;
 const card=document.createElement('div');card.className='ns206Card';overlay.append(card);
 const add=(parent,tag,value,cls)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=value;parent.append(node);return node};
 const s=result.stats,r=result.reward||{},duration=arenaRunTime(s.elapsedSeconds??s.seconds);
 add(card,'small','NOVA ZONA · '+(result.mp?'MULTIPLAYER · ':'')+s.mode.toUpperCase());add(card,'h2',s.reason==='victory'?'POBEDA':s.reason==='defeat'?'SELO JE PALO':result.mp?'TIM JE PAO':'STRAŽAR JE PAO');add(card,'p','Rezultati završene partije');
 const grid=add(card,'div',undefined,'ns206Grid');for(const [label,v] of [['UBISTVA',s.kills],['VREME BORBE',duration],['TALAS',s.wave],['NIVO U PARTIJI',s.level],['BOSSOVI',s.bosses],['XP KRISTALI',s.crystals],['OBARANJA',s.downs||0],['SMRTI',s.deaths||0],['PRIMLJENI REVIVE',s.revives||0],['SPAŠENI SAIGRAČI',s.rescues||0],['SANDUCI',s.chests||0]]){const t=add(grid,'div',undefined,'ns206Tile');add(t,'small',label);add(t,'b',String(v))}
 if(result.mp){const team=add(card,'div',undefined,'ns206Reward');add(team,'strong','STATISTIKA TIMA');for(const p of result.team){add(team,'p',p.name+(p.id===N.id?' (TI)':'')+' · '+p.kills+' kill · lvl '+p.level+' · '+p.crystals+' XP · revive '+p.revives+'/3 · oboren '+p.downs+' · smrti '+p.deaths+' · spasao '+p.rescues)}const buttons=add(card,'div',undefined,'ns206Buttons');const b=add(buttons,'button','PONOVO IGRAJ · LOBBY');b.type='button';b.onclick=()=>{if(b.disabled)return;b.disabled=true;stop(false)};if(result.reward)add(team,'p','✦ +'+(r.honor||0)+' Honor Points · +'+(r.heroXp||0)+' XP heroja · +'+(r.points||0)+' talenata');else add(team,'p','Trajna nagrada nije potvrđena za ovu partiju.');const base=add(buttons,'button','✦ GUARDIAN BASE');base.type='button';base.onclick=()=>showArenaBaseResults(result,card);add(team,'p','Vratite se u istu sobu i pokrenite novu partiju.');return}
 const rewards=add(card,'div',undefined,'ns206Reward');add(rewards,'strong','TRAJNI NAPREDAK HEROJA');add(rewards,'p','✦ +'+(r.honor||0)+' HONOR POINTS · UKUPNO '+(r.honorBalance??B().meta?.points??0));
 add(rewards,'p','+'+(r.heroXp||0)+' XP heroja · +'+(r.points||0)+' poena za talente · +'+(r.coins||0)+' profilnih poena');
 if(r.level){add(rewards,'p',(r.heroName||'STRAŽAR')+' · NIVO '+r.level+(r.free?' · '+r.free+' slobodnih poena':''));const track=add(rewards,'div',undefined,'ns206Track'),fill=add(track,'div',undefined,'ns206Fill');fill.style.width=(r.need?clamp(100*r.inside/r.need,0,100):100)+'%'}
 add(rewards,'p',s.blocked?'Sandbox / izmenjena partija — bez trajnih nagrada.':!result.reward?'Nagrada nije potvrđena za ovaj profil.':r.coins?'Napredak je obračunat jednom za ovu partiju.':'Za nagradu je potrebno najmanje 60 s aktivne borbe i 10 ubistava.');
 const buttons=add(card,'div',undefined,'ns206Buttons');const button=(label,fn)=>{const b=add(buttons,'button',label);b.type='button';b.onclick=()=>{if(b.disabled)return;for(const x of buttons.children)x.disabled=true;fn()}};
 button('PONOVO IGRAJ',()=>{stop(false);startSolo(s.mode)});button('NADOGRADI HEROJA',()=>stop(false));const base=add(buttons,'button','✦ GUARDIAN BASE');base.type='button';base.onclick=()=>showArenaBaseResults(result,card);button('GLAVNI MENI',()=>{stop(false);window.__nightWatch?.showMenu?.()});
}

// Reuse the existing base data and purchase method without changing menu/lobby state.
function showArenaBaseResults(result,card){
 const view=B().arenaBaseView?.();if(!view)return;
 card.replaceChildren();
 const add=(tag,value,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;x.textContent=value;card.append(x);return x};
 const back=add('button','← NAZAD');back.type='button';back.onclick=()=>showSoloResults(result);
 add('h2','GUARDIAN BASE');add('p','✦ '+view.points+' HONOR POINTS');
 for(const item of view.items){const btn=add('button',item.name+' · '+item.rank+'/3 · '+(item.rank===3?'MAKSIMALNO':item.cost+' ✦'));btn.type='button';btn.style.cssText='display:block;width:100%;margin-top:6px;text-align:left';btn.disabled=item.rank>=3||view.points<item.cost;btn.onclick=()=>{if(B().arenaBuyBase?.(item.id))showArenaBaseResults(result,card)};add('p',item.desc)}
}
function stepSolo(dt){
 if(!N.solo||!N.me||N.rule?.victory)return;
 N.soloAcc=Math.min(.15,N.soloAcc+dt);
 let iterations=0;
 while(N.soloAcc>=1/30&&iterations++<5){
  N.soloAcc-=1/30;N.soloTick++;N.tick=N.soloTick;N.runElapsedTicks=(N.runElapsedTicks||0)+1;
  const me=N.me;
  if(N.explore){N.explore.wave=Math.max(N.explore.wave,N.soloWave);if(LAB.enabled)N.explore.invalid=true}
  if(me.hp<=0){finishSoloRun('dead');return}
  if(N.soloChoice){
   if(Date.now()>=N.soloChoice.until)resolveSoloChest('edge');
   continue;
  }
  if(N.rule&&!N.expedition?.id&&!LAB.enabled)N.rule.elapsed++;
  if(N.soloState==='between'){
   stepSoloXpCrystals();if(N.soloChoice)continue;
   if(Date.now()>=N.soloBetweenUntil){
    N.soloWave++;startSoloHorde(N.soloWave,N.rule?.mode==='normal'&&!LAB.enabled);
    N.soloState='play';N.soloCrowd.clear();ns263PersistSolo();N.ns264LastSavedAt=Date.now();A()?.play('wave');
   }
   continue;
  }
  if(!LAB.enabled&&!N.soloRewardBlocked)N.resultActiveTicks=(N.resultActiveTicks||0)+1;
  const combatBefore=arenaCombatBefore(N.soloMobs,N.players);
  const extraKill=m=>{m.deadUntil=N.soloTick+105;if(m.templePressure)return;N.soloKills++;me.kills++;spawnSoloXpCrystal(m)};
  if(N.expedition?.id&&expWake(N.soloMobs,N.players,N.expedition,N.world,N.soloWave,N.soloTick)){N.soloTotal=N.expedition.templeTotal||N.soloMobs.length;announceArena('DIJAMANT UZET · ČUVARI SE BUDE');A()?.play('boss')}
  const campEnabled=Number(NS140_RELEASE)>=269&&!LAB.enabled&&!LAB.freezeAI&&!N.explore?.invalid;
  const camper=arenaCampSample(N.players,N.expedition,N.soloTick,campEnabled);
  if(!campEnabled&&N.expedition?.id===1)expTemplePressure(N.soloMobs,N.players,N.expedition,N.world,N.soloWave,N.soloTick);
  if(N.expedition?.id===2){expCavePressureState(N.expedition);if(expCavePressureStep(N.soloMobs,N.players,N.expedition,N.world,N.breakState,N.soloWave,N.soloTick,camper?.campIdle||0)){N.soloCrowd?.refreshObstacles?.([...N.breakState.removed]);arenaMapBase=null;ns264PersistSolo()}}
  if(campEnabled){const added=arenaCampSpawn(N.soloMobs,N.players,N.expedition,N.world,N.soloWave,N.soloTick,camper);if(added){N.soloTotal+=added;announceArena('NEPRIJATELJI PRILAZE')}}
  arenaCombatExtras(me,N.soloMobs,N.world,N.soloTick,extraKill,showArenaSpell,soloDamageRule);
  arenaPerkTick(me,N.soloTick);N.soloInvul=Math.max(N.soloInvul,me.shield||0);arenaSpellTick(me,N.looks.get('p1')?.look?.heroClass||'warrior');arenaSpellExpire(N.soloMobs,N.soloTick);
  // Fixed physics 30Hz, steering only at 15Hz, interpolation at display FPS.
  for(const mob of N.soloMobs){mob.prevX=mob.x;mob.prevY=mob.y}
  if(!LAB.freezeAI){
   if(!LAB.enabled&&!N.expedition?.id)arenaCageGuardsStep(N.soloMobs,N.players,N.world,N.soloTick);
   if(N.soloTick%30===0){const stage=arenaFinalHuntStep(N.soloMobs,N.players,N.world,N.soloCrowd,N.soloTick,N.soloTotal,N.soloReserve,!LAB.enabled&&!N.expedition?.id&&N.rule?.mode==='normal'&&!N.explore?.invalid);if(stage&&!N.finalHuntStage)announceArena('POSLEDNJI LOV · neprijatelji prilaze');N.finalHuntStage=stage}
   arenaPressurePursuit(N.soloMobs,N.players,N.soloTick,campEnabled);
   const goblins=N.soloMobs.filter(m=>!m.cageGuard||m.guardActive);
   const locked=goblins.filter(m=>m.labFrozen).map(m=>[m,m.x,m.y]);
   const siege=!LAB.enabled&&!N.expedition?.id?arenaDefenseGroups(N.rule,goblins,N.soloTick):null;
   if(N.soloTick%2===0){N.soloCrowd.step(siege?siege.normal:goblins,N.players,N.soloTick,{pursuit:!LAB.enabled&&!N.expedition?.id&&N.rule?.mode==='normal'&&!N.explore?.invalid});if(siege)N.soloCrowd.step(siege.raid,siege.targets,N.soloTick)}
    const acid=stepArenaWorms(N.soloMobs,N.players,N.world,N.soloTick,N.soloWave,N.acidShots||[],N.acidSeq||0,(p,d)=>{if(LAB.godMode||N.soloTick<=N.soloInvul)return;p.hp=Math.max(0,p.hp-arenaIncoming(p,d));N.hurtUntil=performance.now()+290;N.soloInvul=N.soloTick+28;A()?.play('hurt')});if(acid.seq>(N.acidSeq||0)&&acid.shots.some(s=>s.id>(N.acidSeq||0)&&(s.x-me.x)**2+(s.y-me.y)**2<550**2))B().arenaWormSound?.();N.acidShots=acid.shots;N.acidSeq=acid.seq;
   stepArenaHeavy(N.soloMobs,N.players,N.world,N.soloTick,N.soloWave,(p,d)=>{if(LAB.godMode||N.soloTick<=N.soloInvul)return;p.hp=Math.max(0,p.hp-arenaIncoming(p,d));N.hurtUntil=performance.now()+290;N.soloInvul=N.soloTick+28;A()?.play('hurt')});
   N.soloCrowd.advance(siege?siege.normal:goblins,N.players);if(siege)N.soloCrowd.advance(siege.raid,siege.targets);
   const summoned=arenaBossSummons(N.soloMobs,N.players,N.world,N.soloTick,N.soloWave);if(summoned){N.soloTotal=(N.soloTotal||N.soloMobs.length-summoned)+summoned;announceArena('BOSS DOZIVA POJAČANJE · '+summoned)}
   for(const [m,x,y] of locked){m.x=x;m.y=y;m.prevX=x;m.prevY=y;m.vx=m.vy=0}
   // V224 trolls follow the shared flow field above.
  }
  if(!LAB.freezeAI&&!LAB.enabled&&!N.expedition?.id&&arenaDefenseStep(N.rule,N.soloMobs,N.world,N.soloTick,N.soloWave)){showSoloCombatEvents(combatBefore);finishSoloRun('defeat');return}
  if(LAB.allies.length)stepSoloAllies();
  if(!LAB.freezeAI)for(const mob of N.soloMobs){
   if(mob.hp<=0||mob.labFrozen||(mob.cageGuard&&!mob.guardActive)||(mob.kind==='worm'||arenaSpecial(mob)))continue; // no individual respawns during a wave
   const d2=(me.x-mob.x)**2+(me.y-mob.y)**2;
   if(!LAB.godMode&&d2<=(mob.kind==='troll'?65:34)**2&&N.soloTick>mob.attackAt&&N.soloTick>N.soloInvul&&arenaAcidClear(N.world,mob.x,mob.y,me.x,me.y,3)){
    me.hp=Math.max(0,me.hp-arenaIncoming(me,Math.min(mob.kind==='troll'?60:30,Math.round((mob.kind==='troll'?17:7)*(1+.06*(N.soloWave-1))))));N.hurtUntil=performance.now()+290;
    A()?.play('hurt');
    mob.attackTick=N.soloTick;mob.attackAt=N.soloTick+(mob.kind==='troll'?77:39+(mob.id%5)*4);
    arenaThorns(me,mob,N.soloTick,extraKill,showArenaSpell,soloDamageRule);
    N.soloInvul=N.soloTick+28;
   }
  }
  // Auto-attack the nearest living enemy only when in 83px weapon range.
  if(N.soloTick-N.soloSwing>=Math.max(9,Math.round(arenaAttackPeriod(me)*(N.soloTick<(me.fieldRushUntil||0)?.92:1)))){
   let target=null,distSq=160**2;
   for(const mob of N.soloMobs){
    if(mob.hp<=0)continue;
    const dx=mob.x-me.x,dy=mob.y-me.y,d=dx*dx+dy*dy;
    if(d<distSq&&d<arenaAttackReach(me,mob)**2&&(!N.expedition?.id||arenaAcidClear(N.world,me.x,me.y,mob.x,mob.y,3))){target=mob;distSq=d}
   }
   if(target){
    N.soloSwing=N.soloTick;me.attackTick=N.soloTick;
    me.attackAngle=Math.atan2(target.y-me.y,target.x-me.x);
    me.facingAngle=me.attackAngle;
    target.hitTick=N.soloTick;
    target.hp=Math.max(0,target.hp-arenaCampDamage(me,target,arenaRuleDamage(N.rule,me,target,arenaAttackDamage(me,N.soloTick),N.expedition?.id),N.soloTick));
    A()?.play('swing',{weapon:N.me?.activeWeapon||localArenaLook().weapon||'sword'});
    // Hit audio comes from confirmed HP-loss event.
    if(target.hp===0)extraKill(target);
    arenaEvolutionStrike(me,target,N.soloMobs,N.soloTick,extraKill,showArenaSpell,soloDamageRule);
     if(!LAB.enabled&&!N.explore?.invalid)arenaLegendStrike(me,target,N.soloMobs,N.world,N.soloTick,extraKill,showArenaSpell,soloDamageRule);
   }else if(!LAB.enabled){const tower=!N.expedition?.id&&!N.explore?.invalid?arenaRuleTower(N.rule,N.world,me,arenaAttackDamage(me,N.soloTick),arenaAttackReach(me,{kind:'goblin'}),N.players):null;const hit=tower||arenaBreakHit(N.breakState,N.world,me,N.soloTick,N.soloWave,arenaAttackDamage(me,N.soloTick),arenaAttackReach(me,{kind:'goblin'}));if(hit){N.soloSwing=N.soloTick;me.attackTick=N.soloTick;me.attackAngle=Math.atan2(hit.y-me.y,hit.x-me.x);me.facingAngle=me.attackAngle;arenaMapBase=null;A()?.play('hit',{weapon:me.activeWeapon||'sword',gain:.4});if(hit.hp===0){if(hit.collider)N.soloCrowd?.refreshObstacles?.([hit.collider]);if(hit.kind==='crate'){arenaPushXp(N.soloDrops,arenaCrateDrop(hit,++N.dropSeq,N.soloTick),XP_CAP);arenaWoodBurst(hit)}else if(hit.kind==='barrel')arenaWoodBurst(hit);announceArena(hit.kind==='nightTower'?(N.rule.victory?'POBEDA · TRI KULE UNIŠTENE':'KULA UNIŠTENA'):hit.kind==='barrel'?'BURE RAZBIJENO':'KUTIJA RAZBIJENA')}}}
  }
   if(!N.expedition?.id&&!LAB.enabled&&!N.explore?.invalid&&!LAB.freezeAI){const old=N.rescue?.phase;if(N.rule?.mode!=='defense'&&arenaRescueStep(N.rescue,N.players,N.soloMobs,N.world,N.soloTick,N.soloWave,extraKill)&&old!==N.rescue.phase)announceArena(arenaRescueLabel(N.rescue));}
  showSoloCombatEvents(combatBefore);
  arenaExplorePickup(N.explore,N.players);expCollect(N.expedition,N.players);
  if(expCaveStep(N.expedition,N.players,N.breakState))announceArena(N.expedition.secretClaimed?'LEDENA RELIKVIJA · +2 ČVORIŠTA':'BEZBEDNA NIŠA · +18% HP');

  arenaFieldKits(N.breakState,N.players,N.soloTick,(_,hp)=>{announceArena('ZAVOJ · +'+hp+' HP');A()?.play('choose')});
  stepSoloXpCrystals();
  if(!N.expedition?.id&&!LAB.enabled&&!N.explore?.invalid&&N.rule?.mode==='normal'&&fieldObjectiveStep(N.explore,N.players,N.world,N.soloTick,(p,n)=>{const c=p.xpCollected;addSoloRunXp(n);p.xpCollected=c}))announceArena('✓ ZADATAK ZAVRŠEN');
  if(!N.expedition?.id&&!LAB.enabled&&!LAB.freezeAI){const level=arenaLevelBoss(N.soloMobs,N.players,N.world,N.soloWave,N.soloTick,N.levelBossDone);if(level){N.soloTotal=(N.soloTotal||N.soloMobs.length-1)+1;announceArena('MATRIJARH · NIVO '+level)}if(arenaGateMaybeOpen(N.breakState,N.world,N.soloMobs,level)){N.soloCrowd?.refreshObstacles?.([N.breakState.gateCollider]);arenaMapBase=null;announceArena('SEVEROZAPADNA KAPIJA OTVORENA')}}
  // As in the regular game, chest proximity opens a timed reward choice.
  if(!N.soloChoice){
   const chest=N.soloChests.find(c=>!c.opened&&(c.x-me.x)**2+(c.y-me.y)**2<=64**2);
   if(chest){
    chest.opened=true;if(N.explore&&!N.explore.invalid)N.explore.chests++;N.soloChoice={id:chest.id,kind:'chest',options:arenaRewardOptions(N.me,N.soloChestSeq+1),ropeBonus:expChestRopeEligible(N.expedition,N.explore,chest.id,N.rule?.mode,LAB.enabled),seq:++N.soloChestSeq,owner:'p1',until:Date.now()+7000};
    N.choiceUiId='';A()?.play('chest');
   }
  }
  if(N.expedition?.id){if(expReward(N.expedition,N.soloMobs,N.players))announceArena('ZONA OČIŠĆENA · +3 ČVORIŠTA')}else if(!LAB.enabled&&N.soloState==='play'){if(N.rule?.mode==='normal'&&!LAB.freezeAI){const n=arenaIngressReinforce(N.soloMobs,N.soloReserve,N.soloWave,N.soloBatch,N.soloTick,(count,batch)=>buildSoloWave(N.soloWave,count,batch,true),campEnabled&&arenaPressureIdle(N.players)>=150);if(n){N.soloReserve-=n;N.soloBatch++}}if(N.soloMobs.every(m=>m.hp<=0)||(!LAB.freezeAI&&N.rule?.mode==='normal'&&arenaCarryReady(N.soloMobs,N.soloReserve,N.soloWave))){if(N.soloReserve>0){if(N.rule?.mode!=='normal')nextSoloHorde()}else soloWaveDone();}else if(!N.soloChoice&&arenaPressureNext(N.soloMobs,N.players,N.expedition,N.soloReserve,N.soloWave,N.soloTick,campEnabled&&N.rule?.mode==='normal')){N.soloWave++;startSoloHorde(N.soloWave,true);N.soloCrowd.clear();ns263PersistSolo();N.ns264LastSavedAt=Date.now();announceArena('NOVI TALAS · NEPRIJATELJI PRILAZE');A()?.play('wave');}}
  if(N.me.hp<=0||N.rule?.victory){finishSoloRun(N.me.hp<=0?'dead':'victory');return}
 }
}
// V151: interpolate authoritative positions on a stable tick timeline,
// not exponential easing toward each 15Hz packet (which caused visible jolts).
function sampleOnlineMobs(now,dt){
 const history=N.mobHistory;
 if(!history.length)return;
 const latest=history[history.length-1];
 const elapsed=clamp((now-N.lastState)/33.333,0,5);
 const desired=latest.tick-(N.interpolationTicks||3)+elapsed;
 if(N.mobRenderTick===null){
  N.mobRenderTick=desired;
 }else{
  const oldTick=N.mobRenderTick;
  if(desired-oldTick>15)N.mobRenderTick=desired;
  else N.mobRenderTick=oldTick+Math.min(dt,.05)*30*clamp(1+(desired-oldTick)*.12,0,1.35);
 }
 N.mobRenderTick=clamp(N.mobRenderTick,history[0].tick,latest.tick);
 let before=history[0],after=latest;
 for(let i=1;i<history.length;i++){
  if(history[i].tick>=N.mobRenderTick){after=history[i];before=history[i-1];break}
 }
 const fraction=after.tick===before.tick?1:clamp((N.mobRenderTick-before.tick)/(after.tick-before.tick),0,1);
 for(const mob of N.mpMobs){
  const old=before.positions.get(mob.id),next=after.positions.get(mob.id);
  if(!next)continue;
  if(!old||(next[0]-old[0])**2+(next[1]-old[1])**2>90**2){
   mob.x=next[0];mob.y=next[1];mob.heavyRenderGait=next[2]||0;mob.heavyRenderAngle=next[3]||0;continue;
  }
  mob.x=old[0]+(next[0]-old[0])*fraction;
  mob.y=old[1]+(next[1]-old[1])*fraction;
  mob.heavyRenderGait=(old[2]||0)+((next[2]||0)-(old[2]||0))*fraction;
  const from=old[3]||0,turn=(next[3]||0)-from;mob.heavyRenderAngle=from+Math.atan2(Math.sin(turn),Math.cos(turn))*fraction;
 }
 // Remote heroes share the same render timeline; local prediction stays immediate.
 if(N.players)for(const p of N.players.values()){
  if(p.id===N.id||!p.online)continue;
  const a=before.heroes?.get(p.id),b=after.heroes?.get(p.id);
  if(!b)continue;
  if(!a||!a[2]||!b[2]||(b[0]-a[0])**2+(b[1]-a[1])**2>120**2){p.x=b[0];p.y=b[1];p.motion=null;continue}
  p.x=a[0]+(b[0]-a[0])*fraction;p.y=a[1]+(b[1]-a[1])*fraction;
 }
}
function drawClassicArenaWorm(ctx,e,model){function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}const r=e.r,phase=e.frame||0,alive=e.dead?clamp(e.deathT/.39,0,1):1;
 ctx.save();ctx.globalAlpha*=alive;ctx.translate(e.x,e.y);ctx.rotate((e.angle||0)+Math.PI/2);
 ellipse(0,17,r*.94,r*.46,'#06160d9c');
 for(let i=5;i>=0;i--){let z=i/5,undulation=Math.sin(phase*.9-i*1.1)*4.4;
  const x=undulation*(.38+z*.5),y=17-i*8,sz=r*(.52+Math.sin(z*Math.PI)*.26);
  ellipse(x,y,sz,sz*.75,i%2?'#37543a':model.color);
  ctx.strokeStyle='#b0d26977';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,sz*.72,Math.PI*.13,Math.PI*.86);ctx.stroke();
 }
 ellipse(0,-13,r*.9,r*.64,e.flash>0?'#e2ffd2':'#61814d');
 for(const side of [-1,1]){ctx.fillStyle='#d3c59a';ctx.beginPath();ctx.moveTo(side*7,-15);ctx.lineTo(side*11,-24);ctx.lineTo(side*1,-19);ctx.closePath();ctx.fill();ellipse(side*6,-15,2.2,2.8,'#f4b558')}
 const opens=e.spitWindup>0?4+Math.sin(phase*3)*2:1.8;
 ellipse(0,-8,4.8,opens+2,'#181714');ellipse(0,-9,2.7,opens,'#bcf26d');
 if(e.spitWindup>0){ellipse(0,-5,3+Math.sin(phase*6)*1.2,3,'#d0ff83')}
 ctx.restore();if(e.hp<e.maxHp){ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle='#17241b';ctx.fillRect(-r,-r*2.3,r*2,4);ctx.fillStyle='#9bc56c';ctx.fillRect(-r,-r*2.3,r*2*clamp(e.hp/Math.max(1,e.maxHp),0,1),4);ctx.restore()}
}
// V218: render toward the server-selected target, never the movement vector.
function arenaWormFace(m,players,x,y){
 const valid=p=>p?.online&&p.hp>0&&!p.knocked&&!p.finalDead;
 let target=players.get(m.wormFaceTarget);
 if(!valid(target)){target=null;let count=0;for(const p of players.values())if(valid(p)){target=p;count++}if(count!==1)target=null}
 if(target){const dx=target.x-x,dy=target.y-y;if(dx*dx+dy*dy>0.0001)return Math.atan2(dy,dx)}
 return Number.isFinite(m.wormAngle)?m.wormAngle:0;
}
function drawArenaWorm(g,m,now,visible){
 if(m.hp<=0||m.x<visible.left-45||m.x>visible.right+45||m.y<visible.top-55||m.y>visible.bottom+55)return;
 const tick=N.solo?N.soloTick:N.tick,alpha=N.solo?clamp(N.soloAcc*30,0,1):1;
 const x=N.solo?(m.prevX??m.x)+(m.x-(m.prevX??m.x))*alpha:m.x,y=N.solo?(m.prevY??m.y)+(m.y-(m.prevY??m.y))*alpha:m.y;
 const winding=m.wormWindup>tick;
 drawClassicArenaWorm(g,{x,y,r:18.9,angle:arenaWormFace(m,N.players,x,y),frame:now/105+m.id,spitWindup:winding?1:0,flash:tick-(m.hitTick||-100)<5?1:0,hp:m.hp,maxHp:m.maxHp},{color:'#638a67'});
}
function drawArenaAcid(g,now,visible){
 for(const s of N.acidShots||[]){const lead=N.solo?0:clamp((now-N.lastState)/1000,0,.07),x=s.x+s.vx*lead,y=s.y+s.vy*lead;if(x<visible.left||x>visible.right||y<visible.top||y>visible.bottom)continue;
 g.save();g.translate(x,y);g.rotate(Math.atan2(s.vy,s.vx));g.fillStyle='#a1cb4477';g.beginPath();g.ellipse(-11,0,16,4,0,0,Math.PI*2);g.fill();g.fillStyle='#6fc94c';g.beginPath();g.ellipse(0,0,9+Math.sin(now/55+s.id)*1.3,6,0,0,Math.PI*2);g.fill();g.fillStyle='#d9ff8f';g.beginPath();g.ellipse(1,-2,4,2.6,0,0,Math.PI*2);g.fill();g.restore();}
}
// Dragon art uses fixed vector silhouettes, culled outside the viewport.
function drawArenaDragon(g,m,x,y,angle,tick){
 g.save();g.translate(x,y);g.rotate(angle);
 g.fillStyle='#090b1088';g.beginPath();g.ellipse(-14,12,76,48,0,0,Math.PI*2);g.fill();
 const flap=Math.sin(tick/8+m.id)*8;
 g.fillStyle='#633131';g.strokeStyle='#b47c45';g.lineWidth=2.5;
 for(const side of [-1,1]){g.beginPath();g.moveTo(-6,side*12);g.lineTo(-48,side*(91+flap));g.lineTo(-75,side*54);g.lineTo(-41,side*48);g.lineTo(-42,side*23);g.closePath();g.fill();g.stroke()}
 g.fillStyle=m.heavyPhase===3?'#a7432b':'#514d35';g.beginPath();g.ellipse(-9,0,53,25,0,0,Math.PI*2);g.fill();g.beginPath();g.moveTo(-48,-12);g.quadraticCurveTo(-96,-20,-112,5);g.quadraticCurveTo(-74,0,-50,14);g.fill();
 g.fillStyle='#766342';g.beginPath();g.ellipse(40,0,27,18,0,0,Math.PI*2);g.fill();g.fillStyle='#ead7a4';for(const side of [-1,1]){g.beginPath();g.moveTo(28,side*13);g.lineTo(12,side*29);g.lineTo(45,side*12);g.fill()}
 g.fillStyle='#ffc34d';g.fillRect(52,-9,7,4);g.fillRect(52,5,7,4);if(m.heavyCast?.kind===1){g.fillStyle='#ff9d39';g.beginPath();g.arc(67,0,8,0,Math.PI*2);g.fill()}
 g.restore();g.save();g.translate(x,y-112);g.fillStyle='#1b1717';g.fillRect(-59,0,118,8);g.fillStyle='#db6a39';g.fillRect(-57,2,114*clamp(m.hp/m.maxHp,0,1),4);g.fillStyle='#ffd9ae';g.font='bold 11px system-ui';g.textAlign='center';g.fillText('DRAGON · '+(m.heavyPhase||1),0,-4);g.restore();
}
function drawArenaHeavy(g,m,now,visible){
 if(m.hp<=0||m.x<visible.left-110||m.x>visible.right+110||m.y<visible.top-145||m.y>visible.bottom+100)return;
 const tick=N.solo?N.soloTick:(N.mobRenderTick??N.tick),alpha=N.solo?clamp(N.soloAcc*30,0,1):1;
 const x=N.solo?(m.prevX??m.x)+(m.x-(m.prevX??m.x))*alpha:m.x,y=N.solo?(m.prevY??m.y)+(m.y-(m.prevY??m.y))*alpha:m.y;
 if(m.kind==='dragon'){drawArenaDragon(g,m,x,y,N.solo?(m.heavyAngle||0):(m.heavyRenderAngle??m.heavyAngle??0),tick);return}
 const caveBirth=N.expedition?.id===2&&N.expedition.cavePressure?.bursts?.findLast(e=>e[2]===m.id),rise=caveBirth?Math.max(.45,Math.min(1,(N.expedition.cavePressure.age-caveBirth[1]+5)/24)):1;
 B().arenaClassicEnemy?.(g,m.kind,{x,y,angle:N.solo?(m.heavyAngle||0):(m.heavyRenderAngle??m.heavyAngle??0),frame:N.solo?(m.heavyGait||0):(m.heavyRenderGait??m.heavyGait??0),bossPhase:m.heavyPhase||1,bossCast:m.heavyCast?.kind===2?{kind:'howlSlow'}:null,attackT:Math.max(0,(m.kind.startsWith('werewolf')?.66:.36)-(tick-m.attackTick)/30),flash:tick-m.hitTick<5?1:0,hp:m.hp,maxHp:m.maxHp,scale:rise});
}
function drawArenaHeavyWarnings(g,visible){
 const tick=N.solo?N.soloTick:(N.mobRenderTick??N.tick);
 for(const m of N.solo?N.soloMobs:N.mpMobs){const c=m.heavyCast;if(!c||m.hp<=0||c.end<=tick)continue;const extent=c.r+(c.kind===1?(c.length||0):0);if(c.x+extent<visible.left||c.x-extent>visible.right||c.y+extent<visible.top||c.y-extent>visible.bottom)continue;
 const k=clamp((tick-c.start)/Math.max(1,c.end-c.start),0,1);g.save();g.strokeStyle=k>.76?'#fff0a5':'#ff5752';g.fillStyle='#f14a4b24';g.lineWidth=3.5;if(c.kind===1){g.translate(c.x,c.y);g.rotate(c.angle);g.fillRect(0,-c.r,c.length,c.r*2);g.strokeRect(0,-c.r,c.length,c.r*2);g.fillRect(0,-2,c.length*k,4)}else if(c.kind!==3&&c.r>0){if(c.kind===2){g.strokeStyle='#81c6ba';g.fillStyle='#68aaa629'}g.beginPath();g.arc(c.x,c.y,c.r,0,Math.PI*2);g.fill();g.stroke();g.beginPath();g.arc(c.x,c.y,c.r*(1-k),0,Math.PI*2);g.stroke()}g.restore();
 }
}
function drawArenaMobs(g,now,dt,visible){
 const mobs=(N.solo?N.soloMobs:N.mpMobs).filter(m=>m.kind!=='troll'&&m.kind!=='worm'&&!arenaSpecial(m)&&!(N.expedition?.id===1&&m.id>=300)),tick=N.solo?N.soloTick:N.tick;
 if(!N.solo)sampleOnlineMobs(now,dt);
 // V154: cached sprite sheet + viewport culling; fallback retains old graphics in isolated QA.
 if(window.NS154_GOBLINS){
  N.visibleMobs=window.NS154_GOBLINS.draw(g,mobs,{solo:N.solo,tick,now,
   lastState:N.lastState,alpha:N.solo?clamp(N.soloAcc*30,0,1):1,visible});
  return;
 }
 const alpha=N.solo?clamp(N.soloAcc*30,0,1):1;
 for(const mob of mobs){
  if(mob.hp<=0)continue;
  const drawX=N.solo?(mob.prevX??mob.x)+(mob.x-(mob.prevX??mob.x))*alpha:mob.x;
  const drawY=N.solo?(mob.prevY??mob.y)+(mob.y-(mob.prevY??mob.y))*alpha:mob.y;
  if(drawX<visible.left-35||drawX>visible.right+35||drawY<visible.top-40||drawY>visible.bottom+30)continue;
  const pulse=Math.sin(now/250+mob.id)*1.4;
  const attackAge=(N.tick-mob.attackTick)+(N.solo?0:clamp((now-N.lastState)/33.333,0,2));
  const lunge=attackAge>=0&&attackAge<10?Math.sin(attackAge/10*Math.PI)*2.5:0;
  g.save();g.translate(drawX,drawY+pulse-lunge);
  g.fillStyle=tick-(mob.hitTick||-100)>0&&tick-(mob.hitTick||-100)<6?'#506b39':'#2c3e29';g.beginPath();g.ellipse(0,6,17,13,0,0,Math.PI*2);g.fill();
  g.fillStyle='#6a8954';g.beginPath();g.moveTo(-13,0);g.lineTo(-15,-13);g.lineTo(-6,-8);
  g.quadraticCurveTo(0,-22,8,-8);g.lineTo(15,-14);g.lineTo(12,0);
  g.quadraticCurveTo(0,14,-13,0);g.fill();
  g.fillStyle='#efc269';g.fillRect(-7,-6,4,3);g.fillRect(5,-6,4,3);
  g.fillStyle='#473a2a';g.fillRect(-16,-29,32,4);
  g.fillStyle='#a6d49a';g.fillRect(-15,-28,30*(mob.hp/35),2);
  g.restore();
 }
}

// V152: tiny, cached canvas houses. Same collision rectangles as the
// original plain blocks; artwork is pre-rendered once, not rebuilt at 60 FPS.
const cottageCache=new Map();
function cottageSprite(o,index){
 const key=(o.kind||'legacy')+':'+index+':'+o.w+':'+o.h;
 if(cottageCache.has(key))return cottageCache.get(key);
 const canvas=document.createElement('canvas'),w=o.w,h=o.h;
 canvas.width=Math.ceil(w+26);canvas.height=Math.ceil(h+32);
 const g=canvas.getContext('2d');if(!g)return null;
 g.translate(13,16);
 // Small legacy colliders are supply crates, never scaled-down buildings.
 if(Math.min(w,h)<72){g.fillStyle='#0b191366';g.fillRect(-3,4,w+6,h+5);g.fillStyle='#785334';g.fillRect(0,0,w,h);g.fillStyle='#ac8050';g.fillRect(2,2,w-4,h*.28);g.strokeStyle='#4e3521';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);g.strokeStyle='#bc9864';g.beginPath();g.moveTo(3,3);g.lineTo(w-3,h-3);g.moveTo(w-3,3);g.lineTo(3,h-3);g.stroke();if(cottageCache.size>=160)cottageCache.delete(cottageCache.keys().next().value);cottageCache.set(key,canvas);return canvas}
 // Shadows and stone foundations.
 g.fillStyle='#0b1913a0';g.fillRect(-7,9,w+17,h+11);
 g.fillStyle='#a58e71';g.fillRect(0,0,w,h);
 g.fillStyle='#6e5c49';g.fillRect(2,3,w-4,h-6);
 g.fillStyle='#b8a182';g.fillRect(2,h-12,w-4,10);
 for(let x=7;x<w-6;x+=18){g.fillStyle=x%3?'#d0b998':'#887761';g.fillRect(x,h-10,12,2);}
 // A heavy timber door and two tiny windows along the visible wall.
 const doorX=Math.round(w*.56)-9;
 g.fillStyle='#34271e';g.fillRect(doorX,h-15,18,15);
 g.fillStyle='#805a3a';g.fillRect(doorX+2,h-13,14,13);
 g.strokeStyle='#442e22';g.lineWidth=2;g.beginPath();g.moveTo(doorX+9,h-13);g.lineTo(doorX+9,h);g.stroke();
 g.fillStyle='#dbb56e';g.fillRect(doorX+12,h-7,2,2);
 for(const px of [Math.round(w*.15),Math.round(w*.80)]){
  g.fillStyle='#422e25';g.fillRect(px-5,h-15,10,8);
  g.fillStyle='#9eb8ac';g.fillRect(px-3,h-13,6,4);
  g.fillStyle='#d3bc90';g.fillRect(px-1,h-14,2,6);
 }
 // Pitched tiled roof, two distinct slopes and a ridge.
 const roof=index%3===1?['#73513f','#956b4b']:index%3===2?['#64604f','#837a61']:['#70483c','#935a40'];
 g.fillStyle=roof[0];g.beginPath();g.moveTo(-5,-5);g.lineTo(w/2,4);g.lineTo(w/2,h-16);g.lineTo(-5,h-8);g.closePath();g.fill();
 g.fillStyle=roof[1];g.beginPath();g.moveTo(w/2,4);g.lineTo(w+5,-5);g.lineTo(w+5,h-8);g.lineTo(w/2,h-16);g.closePath();g.fill();
 g.strokeStyle='#d0ad7b';g.lineWidth=3;g.beginPath();g.moveTo(w/2,4);g.lineTo(w/2,h-16);g.stroke();
 g.strokeStyle='#b28f68';g.lineWidth=2;g.beginPath();g.moveTo(-5,-5);g.lineTo(w/2,4);g.lineTo(w+5,-5);g.moveTo(-5,h-8);g.lineTo(w/2,h-16);g.lineTo(w+5,h-8);g.stroke();
 // Rows of hand-cut roof tiles and wooden braces.
 g.strokeStyle='#33261f70';g.lineWidth=1;
 for(let y=13;y<h-17;y+=11){
  g.beginPath();g.moveTo(-2,y-6);g.lineTo(w/2-3,y+1);g.moveTo(w/2+3,y+1);g.lineTo(w+2,y-6);g.stroke();
 }
 for(let x=10;x<w-7;x+=17){
  g.beginPath();g.moveTo(x,6);g.lineTo(x+6,h-21);g.stroke();
 }
 // Stone chimney (solid roof ornament).
 const cx=index%2===0?w*.70:w*.23;
 g.fillStyle='#3b372e';g.fillRect(cx-7,9,15,15);
 g.fillStyle='#c8b596';g.fillRect(cx-9,7,18,5);
 g.fillStyle='#272b24';g.fillRect(cx-5,8,10,3);
 // Modest door lamp, rendered onto the wall rather than as a pop-up.
 g.fillStyle='#f8d68b';g.fillRect(doorX+21,h-12,4,4);
 if(cottageCache.size>=160)cottageCache.delete(cottageCache.keys().next().value);cottageCache.set(key,canvas);return canvas;
}
function drawArenaBuildings(g,obstacles,visible){
 for(let i=0;i<obstacles.length;i++){
  const o=obstacles[i];
  if(o.classic||o.kind==='tree'||o.kind==='rock'||o.kind==='expWall'||o.kind==='templeWall'||(N.expedition?.id===2&&['caveWall','caveSecret','crate','barrel','obelisk'].includes(o.kind)))continue;
  if(o.x>visible.right||o.x+o.w<visible.left||o.y>visible.bottom||o.y+o.h<visible.top)continue;
  const sprite=cottageSprite(o,i);
  if(sprite)g.drawImage(sprite,o.x-13,o.y-16);
 }
}

function ns249SharedClassicVoice(){
 return !N.solo&&!!B().NET?.code&&window.NS165_CLASSIC_VOICE?.room===B().NET.code;
}
function attachVoiceToArena(){
 // All participants share ONE authenticated voice room with Village waiters.
 if(ns249SharedClassicVoice())return;
 const expectedMatch=N.match,expectedId=N.id;
 const start=()=>{
  if(N.match!==expectedMatch||N.id!==expectedId||!['waiting','running'].includes(N.phase))return;
  window.NS159_VOICE?.mount({
   match:N.match,id:N.id,ticket:N.ticket,
   position:seat=>seat===N.id?(N.me||N.players.get(seat)):N.players.get(seat)
  });
 };
 if(window.NS159_VOICE)start();
 else window.addEventListener('ns159VoiceReady',start,{once:true});
}
// V196: explicitly opt in to isolated Cloudflare preview; guests inherit the same relay.
const EXP_PREVIEW_RELAY='https://feature-v269-combat-pressure-nocna-straza-relay.stefanstevic1996.workers.dev';
function arenaPreviewRequested(){
 try{
  const host=String(location.hostname||'').toLowerCase();
  const live='nocna-straza-v77.stefanstevic1996.workers.dev';
  // Any Cloudflare Preview of THIS game must use the isolated Preview relay,
  // even if Cloudflare generates a different branch or PR hostname.
  const branchPreview=host!==live&&host.endsWith('.stefanstevic1996.workers.dev')&&host.includes('nocna-straza-v77');
  return branchPreview||new URLSearchParams(location.search).get('arenaPreview')==='1';
 }catch{return false}
}
// BEGIN V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT
const NS265_MP_RELAY='https://nocna-straza-relay.stefanstevic1996.workers.dev';
function ns265MpAccount(){
 const uid=String(window.NS82_CLOUD?.user||'');
 return /^[A-Za-z0-9_-]{1,128}$/.test(uid)?uid:'';
}
function ns265MpPrefix(){return arenaPreviewRequested()?'ns265_mp_preview_':'ns265_mp_'}
function ns265MpKey(match){return /^[a-f0-9]{24}$/.test(match||'')?ns265MpPrefix()+match:''}
function ns265MpRecord(match){
 const key=ns265MpKey(match),account=ns265MpAccount();if(!key||!account)return null;
 try{
  const row=JSON.parse(localStorage.getItem(key)||'null');
  return row?.schema===265&&row.account===account&&row.match===match&&/^p[1-6]$/.test(row.seat||'')&&Number.isFinite(row.savedAt)?row:null;
 }catch{return null}
}
function ns265SavedMpRuns(){
 if(!ns265MpAccount())return [];
 const rows=[],now=Date.now();
 try{for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);if(!key?.startsWith(ns265MpPrefix())||!(/^[a-f0-9]{24}$/.test(key.slice(ns265MpPrefix().length))))continue;
  const row=ns265MpRecord(key.slice(ns265MpPrefix().length));
  if(row&&row.active!==false&&(!row.expiresAt||row.expiresAt>now)&&now-row.savedAt<7*86400000)
   rows.push({...row,at:row.savedAt});
 }}catch{}
 return rows.sort((a,b)=>b.savedAt-a.savedAt).slice(0,12);
}
function ns265RememberMp(match,seat,wave=1,expiresAt=0){
 const key=ns265MpKey(match),account=ns265MpAccount();
 if(!key||!account||!/^p[1-6]$/.test(seat||''))return;
 const old=ns265MpRecord(match),now=Date.now(),level=Math.max(1,Math.floor(Number(wave)||1));
 if(old?.active===false)return; // Completed runs cannot be revived by stale callbacks.
 if(old&&old.wave===level&&now-old.savedAt<30000&&!expiresAt&&!old.expiresAt)return;
 const row={schema:265,account,match,seat,wave:Math.max(level,old?.wave||1),
  // Once a frozen run is resumed, its old seven-day deadline no longer applies.
  expiresAt:Math.max(0,Number(expiresAt)||0),savedAt:now,active:true,runNonce:match};
 try{
  localStorage.setItem(key,JSON.stringify(row));window.NS82_CLOUD?.markDirty?.();
  window.dispatchEvent(new Event('ns265-mp-runs'));
 }catch{}
}
function ns265ForgetMp(match){
 const key=ns265MpKey(match),old=ns265MpRecord(match);if(!key||!old)return;
 try{
  // A tombstone syncs to other devices and blocks resurrection by stale cloud saves.
  localStorage.setItem(key,JSON.stringify({...old,active:false,savedAt:Date.now()}));
  window.NS82_CLOUD?.markDirty?.();window.dispatchEvent(new Event('ns265-mp-runs'));
 }catch{}
}
async function ns265AuthToken(){if(!window.NS82_CLOUD?.arenaToken)throw Error('PRIJAVI SE I POTVRDI EMAIL ZA MP.');return window.NS82_CLOUD.arenaToken()}
async function ns265MpCall(action,input={}){
 const authToken=await ns265AuthToken();
 const res=await fetch((arenaPreviewRequested()?EXP_PREVIEW_RELAY:NS265_MP_RELAY)+'/arena/'+action,{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...input,authToken}),
  signal:typeof AbortSignal?.timeout==='function'?AbortSignal.timeout(15000):undefined});
 const d=await res.json().catch(()=>null);
 if(!res.ok||!d?.ok)throw Error(String(d?.error||'SERVER NEDOSTUPAN'));
 return d;
}
async function ns265ResumeMp(match){
 if(!['idle','error'].includes(N.phase)||B().NET?.role)return false;
 try{
  const d=await ns265MpCall('resume',{match});
  N.relayPreview=arenaPreviewRequested();
  return connect(match,d.seat,d.ticket,false);
 }catch(e){
  const reason=String(e?.message||'MP nastavak nije dostupan');
  if(/expired|not_a_member/.test(reason))ns265ForgetMp(match);
  B().toast?.('MP RUN: '+reason.slice(0,90));return false;
 }
}
async function ns265InviteMp(){
 if(!N.match||N.solo||N.phase!=='running')return false;
 try{
  const d=await ns265MpCall('invite',{match:N.match});
  // Keep the actual game path (GitHub Pages subpaths and Cloudflare routes),
  // rather than sending friends to the domain root where the game may not exist.
  const link=new URL(location.href);link.search='';link.hash='';
  if(arenaPreviewRequested())link.searchParams.set('arenaPreview','1');
  link.searchParams.set('mp_invite',N.match+'.'+d.invite);
  const url=link.toString();
  if(navigator.share){try{await navigator.share({title:'Noćna straža — priključi se run-u',url});return true}catch{}}
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
  else if(window.prompt)window.prompt('Pošalji link prijatelju',url);
  B().toast?.('POZIVNICA ZA OVAJ RUN JE KOPIRANA');
  return true;
 }catch(e){B().toast?.('POZIVNICA: '+String(e?.message||e).slice(0,75));return false}
}
async function ns265AcceptMpInvite(value){
 let raw=String(value||new URLSearchParams(location.search).get('mp_invite')||'');
 if(raw.includes('://')){try{raw=new URL(raw).searchParams.get('mp_invite')||''}catch{}}
 const m=/^([a-f0-9]{24})\.([a-f0-9]{36})$/.exec(raw);
 if(!m||!['idle','error'].includes(N.phase)||B().NET?.role)return false;
 try{
  const d=await ns265MpCall('accept',{match:m[1],invite:m[2]});
  N.relayPreview=arenaPreviewRequested();
  return connect(m[1],d.seat,d.ticket,false);
 }catch(e){B().toast?.('MP POZIV: '+String(e?.message||e).slice(0,90));return false}
}
// END V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT

function ns265RefreshSavedMpMenu(){
 const panel=document.getElementById('ns265MpRuns'),select=document.getElementById('ns265MpSelect');
 if(!panel||!select)return;
 const runs=ns265SavedMpRuns();
 panel.classList.toggle('hidden',!runs.length);
 const previous=select.value;select.replaceChildren();
 for(const run of runs){
  const option=document.createElement('option');option.value=run.match;
  option.textContent='TALAS '+run.wave+' · '+run.seat.toUpperCase()+' · RUN '+run.match.slice(0,6).toUpperCase();
  select.append(option);
 }
 if(runs.some(r=>r.match===previous))select.value=previous;
 const invite=document.getElementById('ns265JoinInviteBtn');
 if(invite&&new URLSearchParams(location.search).has('mp_invite'))invite.textContent='🔗 PRIHVATI MP POZIVNICU';
}
function ns265AttachMpMenu(){
 const resume=document.getElementById('ns265ResumeMpBtn'),join=document.getElementById('ns265JoinInviteBtn');
 if(resume)resume.addEventListener('click',()=>{
  const match=document.getElementById('ns265MpSelect')?.value;
  if(match)void ns265ResumeMp(match);
 });
 if(join)join.addEventListener('click',()=>{
  let value=new URLSearchParams(location.search).get('mp_invite');
  if(!value&&typeof window.prompt==='function')value=window.prompt('Nalepi MP pozivnicu ili link:', '');
  if(value)void ns265AcceptMpInvite(value);
 });
 window.addEventListener('ns82-account-ready',ns265RefreshSavedMpMenu);
 window.addEventListener('ns265-mp-runs',ns265RefreshSavedMpMenu);
 window.addEventListener('pageshow',ns265RefreshSavedMpMenu);
 ns265RefreshSavedMpMenu();
}

function connect(match,id,ticket,rejoin=false){
 if(!rejoin){forgeReset();N.ns267SaveBallot=false;}
 if(rejoin?(N.phase!=='reconnecting'||!!N.ws):(!['idle','error'].includes(N.phase)||!!N.ws))return false;
 if(B().currentProfileLevel?.()<NS140_TEMP_UNLOCK_LEVEL){N.phase='error';status('NOVA ZONA privremeno dostupna od nivoa 0');return false}
 if(!rejoin){
  arenaHeroVoiceState=null;
  resetArenaMagic();resetArenaMap();LAB_REMOTE=null;LAB_PAUSE={paused:false,votes:[],needed:1,expires:0};LAB_SUPPORTED=false;LAB_WEAPON=null;LAB_LOOK=null;LAB_SERVER_BUILD=0;
  resetRenderQuality();N.diagSnapshots=0;N.diagChars=0;N.diagRtt=null;N.seq=N.ack=0;N.tick=-1;N.runElapsedTicks=0;N.rejoinPreviousTick=null;N.netMissing=0;N.netCorrections=0;N.netRecoveries=0;N.netServerSkipped=null;N.checkpointErrors=null;N.netStalled=false;N.netResyncAt=null;N.netStartedAt=0;N.delta={x:0,y:0};N.pending=[];
  N.players.clear();N.looks.clear();N.presence.clear();N.lastLookSignature='';N.lastLookCheck=0;N.lookSyncEnabled=false;N.mpMobs=[];N.mobHistory=[];N.mobRenderTick=null;N.me=null;N.retry=0;N.lostSince=0;
  N.arrivalJitter=0;N.interpolationTicks=3;N.rejoinCorrection=false;
  N.wave=1;N.waveState='play';N.choice=null;N.choiceUiId='';N.chests=[];N.drops=[];N.lastMyHp=null;N.hurtUntil=0;
 }
 N.match=match;N.id=id;N.ticket=ticket;if(!rejoin){captureArenaAccount();N.paused=false;N.mpProgressToken=B().arenaMpBegin?.(match,id)||null;N.mpBaseRanks=B().arenaBaseRanks?.()||[0,0,0,0,0];}
 N.phase=rejoin?'reconnecting':'connecting';
 resetGuardVoice();
 status('V168 · '+(rejoin?'VRAĆAM ISTOG IGRAČA':'POVEZIVANJE NA NOVI SERVER')+'...');
 let ws;
 try{ws=new WebSocket(N.relayPreview?EXP_PREVIEW_RELAY.replace(/^https:/,'wss:')+'/arena/'+match:'wss://nocna-straza-relay.stefanstevic1996.workers.dev/arena/'+match)}
 catch{N.phase='error';status('Server Nove Zone nije dostupan');return false}
 N.ws=ws;
 if(N.timeout)clearTimeout(N.timeout);
 N.timeout=setTimeout(()=>{
  if(N.ws!==ws||!['connecting','reconnecting'].includes(N.phase))return;
  try{ws.close(4000,'handshake timeout')}catch{}
 },18000);
 ws.onopen=async()=>{
  if(N.ws!==ws)return;
  // Legacy V152 rejects >500-byte hello packets. Negotiate before sending looks.
  N.lookSyncEnabled=false;N.lastLookSignature=JSON.stringify(localArenaLook());
  N.lastLookCheck=performance.now();rememberLook(id,0,localArenaLook());
  let authToken;
  try{authToken=await ns265AuthToken()}catch(e){
   N.errorCode='verified_account_required';status('ZA MP POTREBAN POTVRĐEN NALOG');
   if(N.ws===ws){N.phase='error';try{ws.close(4001,'verified account required')}catch{}}
   return;
  }
  if(N.ws!==ws||ws.readyState!==1)return;
  ws.send(JSON.stringify({t:'hello',id,ticket,protocol:140,startAck:1,
   baseRanks:N.mpBaseRanks||[0,0,0,0,0],clientRelease:Number(NS140_RELEASE),authToken}));
 };
 ws.onmessage=e=>{
  if(N.ws!==ws)return;let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.t==='versionMismatch')return ns262VersionMismatch();
  if(m.t==='joinQueued'){status('ČEKAŠ SLEDEĆI TALAS · '+Math.max(1,Number(m.wave)||1));B().toast?.('ULAZIŠ NA SLEDEĆEM TALASU');window.NS109_VILLAGE?.open?.();return}
  if(m.t==='runSaved'){N.ns267SaveBallot=false;ns265RememberMp(N.match,N.id,m.wave,m.expiresAt);N.ns265SavedExit=true;
   B().toast?.('MP RUN SAČUVAN · TALAS '+Math.round(m.wave||1));return}
  if(m.t==='saveVote'){N.ns267SaveBallot=m.phase==='vote';const veto=document.getElementById('ns267SaveExitNo');if(veto)veto.hidden=!N.ns267SaveBallot;announceArena(m.phase==='vote'?'SAVE & EXIT · '+(m.votes?.length||0)+'/'+(m.needed||1):'SAVE GLASANJE ZAVRŠENO');return}
  if(m.t==='ruleVictory'){announceArena(m.mode==='defense'?'SELO ODBRANJENO':m.mode==='campaign'?'KAMPANJA ZAVRŠENA':'POBEDA · TRI KULE UNIŠTENE');return}
  if(m.t==='expeditionResult'&&m.id===N.id){if(!m.ok)announceArena('OKUPI ŽIVE SAIGRAČE KOD ULAZA');return}if(m.t==='expeditionClear'){announceArena('ZONA OČIŠĆENA · +3 ČVORIŠTA');return}
  if(m.t==='legendCraftResult'){announceArena(m.ok?'LEGENDARNO ORUŽJE':'KOVANJE NIJE DOSTUPNO');if(m.ok)A()?.play('choose');N.tradeUiKey='';return}
   if(m.t==='defenseRepairResult'){announceArena(m.ok?'POPRAVLJENO':'POPRAVKA NEDOSTUPNA');return}
   if(m.t==='arenaCraftResult'){announceArena(m.ok?'ORUŽJE UNAPREĐENO':'KOVANJE NIJE DOSTUPNO');if(m.ok)A()?.play('choose');N.tradeUiKey='';return}
   if(m.t==='arenaTradeResult'&&m.id===N.id){if(m.ok){announceArena('RAZMENA USPEŠNA');A()?.play('choose')}else announceArena('RAZMENA NIJE DOSTUPNA');return}
  if(m.t==='fieldKit'&&m.id===N.id){announceArena('ZAVOJ · +'+Math.max(0,Math.min(18,Number(m.hp)||0))+' HP');A()?.play('choose');return}
  if(m.t==='sos'&&/^p[1-6]$/.test(m.id)){announceArena(m.id===N.id?'SOS POSLAT':'SOS · '+(N.looks.get(m.id)?.look?.name||m.id));return}
  if(m.t==='levelBoss'){announceArena('MATRIJARH · NIVO '+Math.max(10,Math.min(100,Number(m.level)||10)));return}
  if(m.t==='bossSummon'){announceArena('BOSS DOZIVA POJAČANJE · '+Math.max(0,Math.min(7,Number(m.count)||0)));return}
  if(m.t==='labState'){LAB_REMOTE={...m};if(!m.enabled){LAB_WEAPON=null;LAB_LOOK=null}window.NS160_LAB?.refresh();return}
  if(m.t==='forgePauseState'){
   if(!['idle','vote','paused'].includes(m.phase))return;
   FORGE_STATE={phase:m.phase,owner:/^p[1-6]$/.test(m.owner||'')?m.owner:'',votes:Array.isArray(m.votes)?m.votes.filter(id=>/^p[1-6]$/.test(id)):[],needed:Math.max(0,Math.min(6,Number(m.needed)||0)),until:Number(m.until)||0};
   if(m.phase==='idle')FORGE_SHOP_OPEN=false;if(m.phase==='paused'&&m.owner===N.id)FORGE_SHOP_OPEN=true;
   N.tradeUiKey='';refreshForgeVote();refreshArenaRun();return;
  }
  if(m.t==='forgePauseRejected'){FORGE_SHOP_OPEN=false;FORGE_REJECT_UNTIL=Date.now()+4500;N.tradeUiKey='';announceArena('KOVNICA · PAUZA NIJE ODOBRENA / COOLDOWN');refreshArenaRun();return}
  if(m.t==='forgeReceipt'){
   if(!N.me)return;const p=N.me;
   for(const [key,value] of [['xp',m.xp],['hp',m.hp],['maxHp',m.maxHp],['damage',m.damage],['speedMult',m.speedMult],['arenaKeys',m.keys],['guildMask',m.mask]])if(Number.isFinite(value))p[key]=value;
   p.guildUnlocked=m.unlocked===true;applyArenaForge(p,m.forge);if(Number.isInteger(m.legend))p.legendMask=m.legend;
   if(m.rope===true&&N.expedition)N.expedition.rope=true;
   N.tradeUiKey='';refreshArenaRun();return;
  }
  if(m.t==='pauseState'){const previous=LAB_PAUSE;LAB_PAUSE={paused:!!m.paused,votes:Array.isArray(m.votes)?m.votes:[],needed:m.needed||1,expires:m.expires||0};refreshArenaPauseVote();if(N.phase==='running'&&LAB_PAUSE.expires&&LAB_PAUSE.expires!==previous.expires)announceArena('GLASANJE ZA PAUZU · MENI · '+LAB_PAUSE.votes.length+'/'+LAB_PAUSE.needed);window.NS160_LAB?.refresh();return}
  if(m.t==='welcome'){
   if(m.protocol!==140||(m.clientRelease!=null&&m.clientRelease!==Number(NS140_RELEASE)))return ns262VersionMismatch();
   ns265RememberMp(N.match,N.id,N.wave);
   if(N.timeout)clearTimeout(N.timeout);N.timeout=null;
   N.world=m.world||N.world;resetExp(N.world);N.expSupported=m.arenaExpedition===196;N.ruleSupported=m.arenaRules===197;N.defenseSupported=m.arenaDefense===204;N.legendSupported=m.arenaLegend===205;N.accountSupported=m.arenaAccount===198;N.pingSupported=m.arenaPings===199;N.rescueSupported=m.arenaRescue===202;N.forgeSupported=m.arenaForge===203;FORGE_SERVER_READY=m.arenaForgePause===240;N.rescue=null;N.rescueVisual=null;N.rule=null;resetArenaBreakables(N.world);N.breakSupported=m.arenaBreakables===194;N.exploreSupported=m.arenaExplore===195;N.explore=null;N.tradeUiKey='';N.phase='waiting';
   if(rejoin){N.rejoinPreviousTick=N.tick;N.tick=-1;N.lastState=0;N.rejoinCorrection=true;N.pending=[];N.delta={x:0,y:0};N.players.clear();N.me=null;N.mpMobs=[];N.mobHistory=[];N.mobRenderTick=null;N.lastMyHp=null;N.reviveHeld='';spellFx=[];spellAim=null;N.arrivalJitter=0;N.interpolationTicks=3;}
   attachVoiceToArena();
    window.NS154_GOBLINS?.prewarm();window.NS157_SCENERY?.prewarm();
    N.lookSyncEnabled=Number(m.serverBuild)>=153;
    LAB_SERVER_BUILD=Number(m.serverBuild)||0;LAB_SUPPORTED=LAB_SERVER_BUILD>=160;magicSupported=m.arenaSpells===189;N.reviveSupported=m.arenaRevive===190;N.noBleed=m.arenaNoBleed===228;N.spectateSupported=m.arenaSpectate===228;N.rosterSupported=m.arenaRoster===191;N.dodgeSupported=m.arenaDodge===192;N.loadoutSupported=m.arenaLoadout===192;N.lootSupported=m.arenaLoot===192;N.sosSupported=m.arenaSOS===192;N.reviveHeld='';
    if(Array.isArray(m.looks))for(const item of m.looks){
     if(Array.isArray(item)&&item.length===3)rememberLook(item[0],item[1],item[2]);
    }
    if(N.lookSyncEnabled&&ws.readyState===1){
     const look=localArenaLook();
     N.lastLookSignature=JSON.stringify(look);
     N.lastLookCheck=performance.now();
     // Skin/size metadata is sent once after the server confirms support.
     ws.send(JSON.stringify({t:'look',look}));
    }
   status('V168 · POVEZAN · ČEKAM OSTALE IGRAČE');return;
  }
  if(m.t==='look'){
   rememberLook(m.id,m.revision,m.look);
   if(LAB_SUPPORTED&&m.id===N.id&&(LAB_WEAPON||LAB_LOOK)&&m.look){
    LAB_WEAPON=m.look.weapon||null;
    LAB_LOOK={skin:m.look.skin,heroClass:m.look.heroClass,bodyStyle:m.look.bodyStyle,visualSize:m.look.visualSize};
   }
   renderPresence();return}
   if(m.t==='presence'&&Array.isArray(m.players)){
    N.presence.clear();
    for(const row of m.players)if(Array.isArray(row)&&/^p[1-6]$/.test(row[0])&&
       ['online','joining','background','reconnecting','disconnected','paused'].includes(row[1]))
      N.presence.set(row[0],row[1]);
    renderPresence();return;
   }
   if(m.t==='event'&&/^p[1-6]$/.test(m.id)){
    if(m.id!==N.id||['returned','downed','revived','eliminated'].includes(m.kind)){
     const who=String(N.looks.get(m.id)?.look?.name||m.id.toUpperCase()).slice(0,24);
     const words={downed:who+' je oboren — priđi za REVIVE',revived:who+' je podignut',eliminated:who+' je eliminisan',joined:who+' has joined the game',returned:who+' se vratio u partiju',
      left:who+' has left the game',paused:who+' je na pauzi',resumed:who+' se vratio iz pauze'};
     if(words[m.kind])announceArena(words[m.kind]);
    }
    return;
   }
   if(m.t==='waveStart'){ns265RememberMp(N.match,N.id,m.wave);announceArena(m.wave===10?'🧌 TALAS 10 — TROL BOSS DOLAZI':'TALAS '+m.wave+' — neprijatelji dolaze iz daljine');return}
   if(m.t==='waveEnd'){announceArena('TALAS '+m.wave+' očišćen · pripremi se za novi');return}
   if(m.t==='roster'){
   status('V'+(document.querySelector('meta[name="ns-release"]')?.content||'207')+' · NOVA ZONA: '+m.ready.length+'/'+m.total+' POVEZANIH');return;
  }
  if(m.t==='start'||m.t==='s'&&N.phase==='waiting'&&Number.isFinite(m.startedAt)&&m.startedAt>0&&Array.isArray(m.players)&&m.players.some(q=>q[0]===N.id&&q[5]===1)){
   if(ws.readyState===1)try{ws.send(JSON.stringify({t:'startAck'}))}catch{}
   if(N.phase==='waiting'){
    window.NS109_VILLAGE?.close?.();
    N.phase='running';N.retry=0;N.lostSince=0;N.netStartedAt=performance.now();N.netStalled=false;
    if(N.retryTimer)clearTimeout(N.retryTimer);N.retryTimer=null;
    if(N.timeout)clearTimeout(N.timeout);N.timeout=null;
    N.lastFrame=0;
    // V229: reconnect never sends a personal/global pause command.
    status('V'+(document.querySelector('meta[name="ns-release"]')?.content||'207')+' · NOVA ZONA · AUTO NAPAD');
   }
   if(m.t==='start')return;
  }
  if(m.t==='s'){if(N.phase!=='running')return;const before=N.diagSnapshots||0;snapshot(m);if((N.diagSnapshots||0)>before&&typeof e.data==='string')N.diagChars=(N.diagChars||0)+e.data.length;return}
  if(m.t==='pong'&&Number.isFinite(m.sent)){N.ping=Math.max(0,performance.now()-m.sent);N.diagRtt=N.ping;}
  if(m.t==='end'){ns265ForgetMp(N.match);finishArenaMp(m);return}
 };
 ws.onclose=e=>{
  if(N.ws!==ws)return;
  if(N.ns265SavedExit){N.ns265SavedExit=false;stop(false);B().toast?.('MP SAČUVAN · NASTAVI KAD POŽELIŠ');return}
  if(['idle','ended'].includes(N.phase))return;
  if(!ns249SharedClassicVoice())window.NS159_VOICE?.stop();
  if(N.timeout)clearTimeout(N.timeout);N.timeout=null;
  N.ws=null;
  if(e?.code===4409)return ns262VersionMismatch();
  if(e?.code===1008){N.phase='error';status('NOVA ZONA: nevažeći pristup sobi. Vrati se u lobby.');return}
  if(!N.lostSince)N.lostSince=Date.now();
  if(Date.now()-N.lostSince>=120000){
   N.phase='error';status('V168 · ISKORIŠĆENO 2 MINUTA ZA POVRATAK · LOBBY');return;
  }
  N.retry++;N.phase='reconnecting';
  status('V168 · VRAĆAM ISTOG IGRAČA ('+N.retry+') · NE NAPUŠTAJ SOBU');
  if(N.retryTimer)clearTimeout(N.retryTimer);
  N.retryTimer=setTimeout(()=>{
   N.retryTimer=null;
   if(N.phase==='reconnecting'&&!document.hidden)connect(match,id,ticket,true);
  },Math.min(4000,650+N.retry*380));
 };
 ws.onerror=()=>{
  if(N.ws===ws)status('V168 · MREŽNA GREŠKA · POKUŠAVAM PONOVO');
 };
 return true;
}
// V179: validate the exact relay contract before any budget claim or ticket offer.
function arenaRosterIssue(net,roster,minLevel=NS140_TEMP_UNLOCK_LEVEL){
 if(!Array.isArray(roster)||roster.length<1||roster.length>6)return 'roster_count';
 const ids=roster.map(p=>p?.id);
 if(ids.some(id=>typeof id!=='string'||!/^p[1-6]$/.test(id)))return 'roster_seat';
 if(new Set(ids).size!==ids.length)return 'roster_duplicate';
 if(ids[0]!==net?.localId)return 'roster_host';
 if(typeof net.code!=='string'||!/^[A-HJ-NP-Z2-9]{6}$/.test(net.code))return 'roster_code';
 if(roster.some(p=>!Number.isFinite(Number(p.level))||Number(p.level)<minLevel))return 'roster_level';
 if(ids.slice(1).some(id=>!net.clients?.get(id)?.open))return 'guest_disconnected';
 return '';
}
function arenaRosterLabel(code){
 return ({roster_count:'Potrebno je 1–6 igrača',roster_seat:'Nevažeće mesto igrača',roster_duplicate:'Duplirano mesto igrača',roster_host:'Host nije u rosteru',roster_code:'Nevažeći kod sobe',roster_level:'Nivo igrača nije dovoljan',roster_changed:'Sastav sobe se promenio; pokušaj ponovo',invalid_tickets:'Server nije izdao sve ulaznice',guest_disconnected:'Igrač je izgubio vezu',invalid_roster:'Server je odbio roster'})[code]||code;
}
async function startHost(){
 const mode=arenaRuleMode(arguments[0]);
 const b=B(),net=b.NET,roster=b.ns249ReadyRoster?.()||b.currentLobbyRoster?.()||[];
 N.errorCode='';
 if(net?.role!=='host'||net.phase!=='lobby'||N.phase!=='idle')return false;
 const issue=arenaRosterIssue(net,roster);
 if(issue){N.errorCode=issue;N.phase='error';status('NOVA ZONA: '+arenaRosterLabel(issue));return false}
 const code=net.code,hostId=net.localId,seats=roster.map(p=>p.id);
 const attempt=(N.prepareAttempt||0)+1;N.prepareAttempt=attempt;
 N.phase='preparing';status('V168 · PRIPREMAM ZASEBAN MP SERVER...');
 try{
  N.relayPreview=arenaPreviewRequested();if(N.relayPreview||location.hostname==='nocna-straza-v77.stefanstevic1996.workers.dev'){const health=await fetch((N.relayPreview?EXP_PREVIEW_RELAY:'https://nocna-straza-relay.stefanstevic1996.workers.dev')+'/health?clientRelease='+encodeURIComponent(NS140_RELEASE),{cache:'no-store',signal:AbortSignal.timeout(10000)});const proof=await health.json();if(!health.ok||proof.arenaRelease!==Number(NS140_RELEASE)||proof.arenaQa?.ok!==true||proof.arenaQa?.temple266!==true||proof.serverRelease!==Number(NS140_RELEASE)||proof.persistentMp!==true)throw Error('relay_version_mismatch');}const req=await fetch(N.relayPreview?EXP_PREVIEW_RELAY+'/arena/create':'https://nocna-straza-relay.stefanstevic1996.workers.dev/arena/create',{
   method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify({code,seats,mode,clientRelease:Number(NS140_RELEASE),authToken:await ns265AuthToken()}),signal:typeof globalThis.AbortSignal?.timeout==='function'?globalThis.AbortSignal.timeout(15000):undefined});
  const data=await req.json().catch(()=>null);
  if(N.prepareAttempt!==attempt||N.phase!=='preparing')return false;
  if(!req.ok||data?.protocol!==140||!data.ok||!data.tickets)throw Error(data?.error||'server_not_deployed');
  const latest=b.ns249ReadyRoster?.()||b.currentLobbyRoster?.()||[];
  if(net.role!=='host'||net.phase!=='lobby'||net.code!==code||net.localId!==hostId||latest.length!==seats.length||latest.some((p,i)=>p.id!==seats[i])||arenaRosterIssue(net,latest))throw Error('roster_changed');
  if(!/^[a-f0-9]{24}$/.test(data.match||'')||seats.some(id=>typeof data.tickets[id]!=='string'||!data.tickets[id]))throw Error('invalid_tickets');
  for(const peer of roster){
   if(peer.id===net.localId)continue;
   const c=net.clients.get(peer.id);
   if(!c?.open)throw Error('guest_disconnected');
   c.send({t:'arena140Offer',match:data.match,id:peer.id,ticket:data.tickets[peer.id],protocol:140,clientRelease:Number(NS140_RELEASE),...(N.relayPreview?{previewRelay:1}:{})});
  }
  N.phase='idle';const joined=connect(data.match,net.localId,data.tickets[net.localId]);
   if(joined)b.ns249MoveUnreadyToVillage?.(roster);
   return joined;
 }catch(err){
  if(N.prepareAttempt!==attempt||N.phase!=='preparing')return false;
  N.errorCode=String(err?.message||err);
  // Never redirect players to the legacy MP. Host can retry this room in-place.
  N.phase='error';status('NOVA ZONA NIJE SPREMNA: '+arenaRosterLabel(N.errorCode).slice(0,70)+' · POKUŠAJ PONOVO');return false;
 }
}
// V262 (3A): refuse a mismatched Arena connection, but keep the existing
// Classic lobby / Voice room alive. Stay in the shared Village until next run.
function ns262VersionMismatch(){
 stop(false);
 const b=B(),inLobby=b.NET?.phase==='lobby'&&!!b.NET?.role;
 if(inLobby){
  const entered=window.NS109_VILLAGE?.open?.();
  if(entered){
   const hint=document.getElementById('ns109Hint');
   if(hint)hint.textContent='Različite verzije igre · ostaješ u Village-u do sledeće kompatibilne partije.';
  }
 }
 const notice=document.getElementById('ns262VersionNotice');
 if(notice){notice.classList.remove('hidden');notice.textContent='Verzije nisu kompatibilne. Čekaš sledeću partiju u Village-u.';}
 b.toast?.('Različite verzije · sačekaj sledeću partiju u Village-u.');
 return false;
}
function acceptOffer(d){
 const b=B(),net=b.NET;
 if(net?.role!=='guest'||net.phase!=='lobby'||!/^[a-f0-9]{24}$/.test(d?.match)||d.id!==net.localId||typeof d.ticket!=='string')return false;
 if(d.protocol!==140||d.clientRelease!==Number(NS140_RELEASE))return ns262VersionMismatch();
 if(N.phase!=='idle')return N.match===d.match;
 N.relayPreview=d.previewRelay===1;if(arenaPreviewRequested()&&!N.relayPreview)return ns262VersionMismatch();return connect(d.match,d.id,d.ticket);
}
// V152: movement phase is frozen when idle; a light breathing bob remains.
// This avoids the old permanently-walking character pose in the test arena.
function updateHeroMotion(p,dt){
 if(!p.motion)p.motion={lastX:p.x,lastY:p.y,phase:0,side:1,angle:0,walking:false};
 const m=p.motion,dx=p.x-m.lastX,dy=p.y-m.lastY,speed=Math.hypot(dx,dy);
 m.walking=speed>.22;
 if(m.walking){
  m.phase+=Math.min(dt,.05)*8.5;
  if(Math.abs(dx)>.12)m.side=dx<0?-1:1;
  m.angle=Math.atan2(dy,dx);
  p.facingAngle=m.angle;
 }
 m.lastX=p.x;m.lastY=p.y;
 return m;
}
function slashHeading(p,m){
 if(Number.isFinite(p.attackAngle))return p.attackAngle;
 const candidates=(N.solo?N.soloMobs:N.mpMobs).filter(q=>q.hp>0);
 let angle=Number.isFinite(p.facingAngle)?p.facingAngle:(m?.angle||0),nearest=115;
 for(const q of candidates){
  const d=Math.hypot(q.x-p.x,q.y-p.y);
  if(d<nearest){nearest=d;angle=Math.atan2(q.y-p.y,q.x-p.x)}
 }
 return angle;
}
// All clients render the attack pose from the same server attack tick.
function swordAge(p,now){
 if(!Number.isFinite(p.attackTick))return Infinity;
 // Remote weapon animation follows buffered world position; local pose stays responsive.
 if(!N.solo&&p.id!==N.id&&Number.isFinite(N.mobRenderTick))return N.mobRenderTick-p.attackTick;
 return N.tick-p.attackTick+(N.solo?0:clamp((now-N.lastState)/33.333,0,2));
}
function drawTargetedSlash(g,p,m,age){
 if(age<0||age>11)return;
 const original=B().arenaClassicSlash;if(original){if(age<=8.7){g.save();g.translate(p.x,p.y);original(g,slashHeading(p,m),p.activeWeapon||'sword',1-age/8.7);g.restore()}return}
 const t=clamp(age/11,0,1),alpha=Math.pow(1-t,1.25),a=slashHeading(p,m);
 const from=a-1.03+t*.52,to=from+.34+t*1.35;
 g.save();g.translate(p.x,p.y);g.globalAlpha*=alpha;
 // Oriented crescent and sharp leading edge, never a fixed right-facing ring.
 g.strokeStyle='#f5df9c';g.lineWidth=4.5;g.lineCap='round';
 g.beginPath();g.arc(0,0,53,from,to);g.stroke();
 g.strokeStyle='#fff8db';g.lineWidth=2;
 g.beginPath();g.arc(0,0,58,to-.29,to+.08);g.stroke();
 const sx=Math.cos(to)*56,sy=Math.sin(to)*56;
 g.strokeStyle='#f7c775';g.lineWidth=1.5;
 g.beginPath();g.moveTo(sx-Math.cos(a)*13,sy-Math.sin(a)*13);g.lineTo(sx+Math.cos(a)*7,sy+Math.sin(a)*7);g.stroke();
 g.restore();
}
// Original chest artwork cached once; no sprite downloads or per-frame texture builds.
const chestSprites={};
function drawArenaChests(g,chests,view){
 for(const chest of chests){
  if(view&&(chest.x<view.left-30||chest.x>view.right+30||
    chest.y<view.top-30||chest.y>view.bottom+30))continue;
  const classic=chest.style!=='arena'&&typeof B().arenaClassicProp==='function';
  const key=(classic?'classic-':'arena-')+(chest.opened?'open':'closed');
  let sprite=chestSprites[key];
  if(!sprite){
   sprite=document.createElement('canvas');sprite.width=52;sprite.height=46;
   const c=sprite.getContext('2d');
   if(!c)continue;
   if(classic){B().arenaClassicProp(c,{type:'chest',x:26,y:25,r:17,opened:chest.opened,locked:false,seed:0});chestSprites[key]=sprite;g.drawImage(sprite,chest.x-26,chest.y-25);continue;}
   c.fillStyle='#12251f9a';c.beginPath();c.ellipse(26,34,22,7,0,0,Math.PI*2);c.fill();
   c.fillStyle='#78502e';c.fillRect(8,16,36,21);
   c.strokeStyle='#e0be78';c.lineWidth=3;c.strokeRect(8,16,36,21);
   c.fillStyle='#b48246';c.fillRect(10,19,32,3);
   c.fillStyle='#e8d18b';c.fillRect(24,20,5,12);
   if(chest.opened){
    c.save();c.translate(8,16);c.rotate(-.40);c.fillStyle='#4b3028';
    c.fillRect(0,-13,36,13);c.strokeStyle='#e2bc6f';c.strokeRect(0,-13,36,13);c.restore();
   }else{
    c.fillStyle='#5e3627';c.fillRect(7,9,38,12);
    c.strokeStyle='#efcd8a';c.strokeRect(7,9,38,12);
   }
   chestSprites[key]=sprite;
  }
  g.drawImage(sprite,chest.x-26,chest.y-25);
 }
}
function resolveSoloChest(option){
 if(!N.soloChoice||!(N.soloChoice.options||ARENA_CORE_REWARDS).includes(option))return false;
 const me=N.me,pick=option;arenaGrantReward(me,pick,N.soloTick);
 const isXp=N.soloChoice.kind==='xp';if(!isXp&&N.soloChoice.ropeBonus)expChestRope(N.expedition,N.explore,N.soloChoice.id,N.rule?.mode,LAB.enabled);N.soloChoice=null;N.choiceUiId='';
 if(!isXp)N.soloBetweenUntil=Date.now()+arenaRuleRest(N.rule,1750);
 A()?.play('choose');return true;
}
// Two pre-rendered blue crystal variants; retain individual pulse, depth and culling.
const xpCrystalSprites=new Map();
function xpCrystalSprite(r){
 if(xpCrystalSprites.has(r))return xpCrystalSprites.get(r);
 const canvas=document.createElement('canvas');canvas.width=40;canvas.height=44;
 const g=canvas.getContext('2d');if(!g)return null;g.translate(20,22);
 g.fillStyle='#153c5a88';g.beginPath();g.ellipse(1,8,r+5,4,0,0,Math.PI*2);g.fill();
 g.fillStyle='#62d5f8';g.strokeStyle='#c4f0ff';g.lineWidth=1.2;
 g.beginPath();g.moveTo(0,-r*1.5);g.lineTo(r,0);g.lineTo(1,r*1.2);g.lineTo(-r,0);g.closePath();g.fill();g.stroke();
 g.fillStyle='#2285b4';g.beginPath();g.moveTo(0,-r*1.5);g.lineTo(1,r*1.2);g.lineTo(-r,0);g.closePath();g.fill();
 xpCrystalSprites.set(r,canvas);return canvas;
}
function drawArenaXpCrystals(g,now,view){
 const drops=N.solo?N.soloDrops:N.drops;g.save();const alpha=g.globalAlpha;
 for(const d of drops){
  if(d.x<view.left-24||d.x>view.right+24||d.y<view.top-24||d.y>view.bottom+24)continue;
  const r=d.value>=40?10:7,sprite=xpCrystalSprite(r);
  if(sprite){
   const phase=RENDER_Q.fxLevel===1?Math.floor(now/120)*120:now;
   g.globalAlpha=alpha*(RENDER_Q.fxLevel===0?.9:.82+.18*Math.sin(phase/250+d.id));
   g.drawImage(sprite,d.x-20,d.y-22)
  }
 }
 g.restore();
}
// V228: spectating is camera-only; the actual player stays at the downed position.
function arenaWatchChoices(){return [N.me,...[...N.players.values()].filter(p=>p.id!==N.id&&p.online&&p.hp>0&&!p.knocked&&!p.finalDead)].filter(Boolean)}
function arenaWatchTarget(){const me=N.me;if(!me||N.solo||(!me.knocked&&!me.finalDead)){N.watchId='';return me}const choices=arenaWatchChoices();if(!N.watchId)N.watchId=N.id;const p=choices.find(p=>p.id===N.watchId)||me;N.watchId=p.id;return p}
function cycleArenaSpectate(delta){const options=arenaWatchChoices();if(!N.me||(!N.me.knocked&&!N.me.finalDead)||options.length<2)return;const idx=Math.max(0,options.findIndex(p=>p.id===N.watchId));N.watchId=options[(idx+delta+options.length)%options.length].id;refreshArenaSpectate()}
function refreshArenaSpectate(){const elPanel=el('ns228Spectate');if(!elPanel)return;const p=arenaWatchTarget(),available=!N.solo&&N.phase==='running'&&!!(N.me?.knocked||N.me?.finalDead)&&el('ns158Menu')?.hidden!==false;elPanel.hidden=!available;if(!available)return;el('ns228WatchLabel').textContent=p?.id===N.id?'MOJ HEROJ · '+(N.me.finalDead?'ELIMINISAN':'ČEKA REVIVE'):'POSMATRAŠ · '+String(N.looks.get(p?.id)?.look?.name||p?.id||'');el('ns228Prev').disabled=el('ns228Next').disabled=arenaWatchChoices().length<2;}
function nearArenaRevive(){
 const me=N.me;if(N.solo||!N.reviveSupported||N.phase!=='running'||!me||me.hp<=0||me.knocked||me.finalDead||N.paused||LAB_PAUSE.paused||N.choice||!['play','between'].includes(N.waveState)||el('ns158Menu')?.hidden===false)return null;
 let best=null,d2=78**2;for(const p of N.players.values()){if(p.id===N.id||!p.online||!p.knocked||p.finalDead)continue;const d=(p.x-me.x)**2+(p.y-me.y)**2;if(d<=d2&&arenaAcidClear(N.world,me.x,me.y,p.x,p.y,3)){best=p;d2=d}}return best;
}
function releaseArenaRevive(){
 const target=N.reviveHeld;N.reviveHeld='';N.reviveAt=0;arenaRevivePointer=null;
 const progress=el('ns243ReviveProgress');if(progress)progress.hidden=true;
 const button=el('ns190Revive');if(button)button.classList.remove('holding');
 if(target&&N.ws?.readyState===1)try{N.ws.send(JSON.stringify({t:'revive',target,hold:0,rev:N.expedition?.rev||0}))}catch{}
}
function tickArenaRevive(now){
 const button=el('ns190Revive'),progress=el('ns243ReviveProgress');if(!button||!progress)return;
 const near=nearArenaRevive();if(N.reviveHeld&&(!near||near.id!==N.reviveHeld))releaseArenaRevive();
 button.hidden=!near;
 progress.hidden=!near||!N.reviveHeld;
 button.classList.toggle('holding',!!N.reviveHeld);
 if(near&&now-(N.reviveHudAt||0)>100){
  N.reviveHudAt=now;
  const percent=N.reviveHeld?Math.round(100*clamp(near.reviveProgress||0,0,75)/75):0;
  button.textContent=N.reviveHeld?'✚ PODIŽEM…':'✚ DRŽI ZA REVIVE';
  el('ns243RevivePercent').textContent=percent+'%';
  progress.style.setProperty('--revive-arc',percent*3.6+'deg');
 }
 if(N.reviveHeld&&N.ws?.readyState===1&&now-(N.reviveAt||0)>=100&&N.ws.bufferedAmount<4000){N.reviveAt=now;N.ws.send(JSON.stringify({t:'revive',target:N.reviveHeld,hold:1,rev:N.expedition?.rev||0}))}
}
// Screen-space arrows reuse existing snapshot positions.
function arenaEdgePoint(dx,dy,w,h){
 const left=18,right=w-18,top=Math.min(148,h*.29),bottom=h-Math.min(118,h*.23),cx=w/2,cy=h/2;
 if(cx+dx>=0&&cx+dx<=w&&cy+dy>=0&&cy+dy<=h)return null;
 const t=Math.min(dx>0?(right-cx)/dx:dx<0?(left-cx)/dx:Infinity,dy>0?(bottom-cy)/dy:dy<0?(top-cy)/dy:Infinity);
 return {x:cx+dx*t,y:cy+dy*t,a:Math.atan2(dy,dx)};
}
function drawArenaDirections(g,w,h,zoom,me){
 const draw=(p,color,label)=>{const q=arenaEdgePoint((p.x-me.x)*zoom,(p.y-me.y)*zoom,w,h);if(!q)return;g.save();g.translate(q.x,q.y);g.rotate(q.a);g.beginPath();g.moveTo(10,0);g.lineTo(-7,-7);g.lineTo(-4,0);g.lineTo(-7,7);g.closePath();g.fillStyle=color;g.strokeStyle='#10221e';g.lineWidth=2;g.stroke();g.fill();g.restore();if(label){g.save();g.textAlign='center';g.font='bold 10px system-ui';g.fillStyle=color;g.strokeStyle='#10221e';g.lineWidth=3;const x=clamp(q.x,36,w-36),y=q.y+(q.y<h/2?16:-12);g.strokeText(label,x,y);g.fillText(label,x,y);g.restore()}};
 const mobs=N.solo?N.soloMobs:N.mpMobs;let alive=0;for(const m of mobs)if(m.hp>0)alive++;
 if(alive>0&&alive<10&&!(N.solo?N.soloReserve:N.waveReserve))for(const m of mobs)if(m.hp>0)draw(m,'#ff6363','');
 for(const p of N.players.values())if(p.id!==me.id&&p.online&&!p.finalDead&&(p.id!==N.id||p.knocked))draw(p,p.knocked?'#ff6868':'#62dcff',p.knocked?'✚ '+String(N.looks.get(p.id)?.look?.name||p.id).slice(0,12)+' · '+Math.round(Math.hypot(p.x-me.x,p.y-me.y)/10)+'m':String(N.looks.get(p.id)?.look?.name||p.id).slice(0,10));
}
// Existing state is the source of truth; no new recurring packets or timers.
function arenaPickupLabels(previous,current,solo){
 if(!previous||!current)return [];
 const out=[],keys=current.keys-previous.keys,shards=current.shards-previous.shards;
 if(keys>0)out.push(solo?'🔑 KLJUČ STARE KOVNICE · 1 PO PARTIJI':'🔑 TIM JE DOBIO KLJUČ STARE KOVNICE');
 if(shards>0)out.push('◇ +' + shards + ' DIJAMANT');
 if(current.key&&!previous.key)out.push(solo?'🔑 KLJUČ TROLA · OTVARA TEMPLE':'🔑 TIM JE POKUPIO KLJUČ TROLA · TEMPLE');
 if(current.rope&&!previous.rope)out.push(solo?'KANAP NABAVLJEN · OTVARA PEĆINU':'TIM JE NABAVIO KANAP · PEĆINA OTKLJUČANA');
 return out;
}
function refreshArenaPickupNotice(){
 if(!N.me||!N.expedition||N.phase!=='running')return;
 const current={keys:Number(N.me.arenaKeys)||0,shards:Number(N.me.arenaShards)||0,key:!!N.expedition.key,rope:!!N.expedition.rope};
 const messages=arenaPickupLabels(N.pickupHudState,current,N.solo);N.pickupHudState=current;
 if(messages.length){announceArena(messages.join(' · '));A()?.play('choose',{gain:.65})}
}
function sessionHud(now){
 const wave=N.solo?N.soloWave:N.wave,state=N.solo?N.soloState:N.waveState;
 const mobs=N.solo?N.soloMobs:N.mpMobs,choice=N.solo?N.soloChoice:N.choice;
 const holder=el('ns152Choice'),hud=el('ns152Wave'),remaining=el('ns152Remaining');
 if(!holder||!hud||!remaining)return;
 if(now-N.uiAt>=140||N.choiceUiId!==(choice?(choice.seq+':'+choice.owner):'')){
  N.uiAt=now;refreshForgeVote();refreshArenaPickupNotice();refreshArenaDodge();refreshArenaSpectate();refreshArenaLoot();refreshArenaRun();refreshFieldObjective();expHud();const swap=el('ns192Swap');if(swap){swap.hidden=!(N.solo||N.loadoutSupported)||!N.me?.secondaryWeapon||N.me.hp<=0;swap.textContent='⇄ '+(arenaLegend(N.me)?.name||N.me?.activeWeapon||'sword')+' / '+(arenaLegend(N.me,N.me?.secondaryWeapon)?.name||N.me?.secondaryWeapon||'')}
  hud.textContent=ruleTitle(wave);
   const clock=el('ns268Timer'),killHud=el('ns268Kills');if(clock&&!clock.hidden){const v='◷ '+arenaRunTime((N.runElapsedTicks||0)/30);if(clock.textContent!==v)clock.textContent=v}if(killHud){const v='⚔ '+(N.me?.kills||0)+' KILLS';if(killHud.textContent!==v)killHud.textContent=v}
  const xpHud=el('ns168XpHud'),xpText=el('ns168XpText'),xpFill=el('ns168XpFill');
  const xpEnabled=N.solo||LAB_SERVER_BUILD>=168;
  if(xpHud)xpHud.hidden=!xpEnabled;
  if(xpEnabled&&N.me){
   const level=Math.max(1,N.me.level||1),current=Math.max(0,N.me.xp||0),needed=Math.max(1,N.me.xpNeed||160);
   if(xpText)xpText.textContent='✦ NIVO '+level+' · EXP '+Math.floor(current)+' / '+needed;
   if(xpFill)xpFill.style.width=Math.min(100,current/needed*100).toFixed(1)+'%';
  }
  const count=mobs.filter(m=>m.hp>0).length+(N.solo?(LAB.enabled?0:N.soloReserve||0):(N.waveReserve||0));
  const bosses=mobs.filter(m=>m.kind==='troll'&&m.hp>0).length;
  remaining.textContent=state==='between'?'ODMOR · NOVI TALAS USKORO':
   (bosses?'🧌 BOSS TROL · ':'')+'NEPRIJATELJI '+count+'/'+(N.solo?(LAB.enabled?mobs.length:N.soloTotal||mobs.length):N.waveTotal||N.hordeTotal);
  if(!N.solo&&N.reviveSupported&&N.me?.knocked)remaining.textContent=N.noBleed?'OBORAN · REVIVE '+Math.max(0,3-N.me.revivesUsed)+'/3 · BEZ KRVARENJA':'OBORAN · '+Math.max(0,Math.ceil((N.me.downedUntil-N.tick)/30))+' s · čekaš REVIVE';
  if(!N.solo&&N.me?.finalDead)remaining.textContent='ELIMINISAN · POSMATRAŠ';
  const key=choice?(choice.seq+':'+choice.owner):'';
  if(!choice){holder.hidden=true;N.choiceUiId=''}
  else{
   holder.hidden=false;
   const mine=choice.owner===N.id;
   if(N.choiceUiId!==key){
    N.choiceUiId=key;
    el('ns152ChoiceTitle').textContent=choice.kind==='xp'?
      (mine?'✦ NIVO '+choice.level+' · NADOGRADNJA':'✦ IGRAČ BIRA NADOGRADNJU'):
      (mine?'OTVORIO SI SANDUK':'IGRAČ OTVARA SANDUK');
    el('ns152ChoiceText').textContent=mine?
     'Izaberi nadogradnju. Ako ne stigneš, automatski se bira OŠTRICA.':
     'Čeka se '+choice.owner.toUpperCase()+' · izbor se automatski završava.';
    if(choice.kind==='chest'&&choice.ropeBonus)el('ns152ChoiceText').textContent+=' · BONUS: KANAP ZA PEĆINU ZA CEO TIM.';
    const options=choice.options?.length?choice.options:ARENA_CORE_REWARDS;let i=0;for(const btn of holder.querySelectorAll('[data-pick]')){const k=options[i++];btn.hidden=!mine||!k;btn.disabled=false;if(k){btn.dataset.pick=k;btn.textContent=arenaRewardLabel(k)}}
   }
   const rest=N.solo?choice.until-Date.now():
    (choice.until-N.serverNow)-(now-N.lastState);
   el('ns152Timer').textContent=Math.max(0,Math.ceil(rest/1000))+' s';
  }
 }
 const hit=el('ns152Hurt');
 if(hit)hit.style.opacity=N.hurtUntil>now?String(Math.min(.9,(N.hurtUntil-now)/310*.84)):'0';
}


// V156: the physical feet/shadow determine depth, not sprite drawing order.
// Static buildings, chests, goblins and heroes share ONE painter queue.
function drawArenaPlayerBody(g,p,now,dt){
 g.save();if(p.hp<=0){g.globalAlpha=p.knocked?.8:.38;g.translate(p.x,p.y);g.rotate(-Math.PI/2);g.translate(-p.x,-p.y);}
 const motion=updateHeroMotion(p,dt),age=swordAge(p,now);
 const b=B(),baseLook=N.looks.get(p.id)?.look||(p.id===N.id?localArenaLook():b.getVillageHeroLook?.(p.id));const look=p.activeWeapon?{...baseLook,weapon:p.activeWeapon}:baseLook;
 if(typeof b.drawVillageHero==='function'){
  if(!motion.walking)g.translate(0,Math.sin(now/900+(p.id==='p1'?0:1))*.85);
  b.drawVillageHero(g,p.x,p.y,{id:p.id,look:look||b.heroStyle,netArena:true,
   frame:motion.phase,walking:motion.walking,visualSide:motion.side,
   attackT:age>=0&&age<=9?Math.max(.005,.30-age/30):0,
   headFacing:Number.isFinite(p.attackAngle)?p.attackAngle:motion.angle});
 }else{g.fillStyle=p.id===N.id?'#b2ddb6':'#d5b591';g.beginPath();g.arc(p.x,p.y,17,0,7);g.fill()}
 drawTargetedSlash(g,p,motion,age);
 g.restore();
}
// V161: one tiny cached-Canvas overlay per visible hero; no DOM nodes or game packets.
function drawArenaVoiceBadge(g,id,x,y){
 const mode=window.NS159_VOICE?.badgeState?.(id);
 if(!mode)return;
 // Muted speech activity = grey-green; real voice frames = bright green with waves.
 g.save();
 g.translate(x,y);
 g.fillStyle=mode===2?'#1e613f':'#273c34';
 g.strokeStyle=mode===2?'#b7f1a8':'#7faaa0';g.lineWidth=1.5;
 g.beginPath();g.rect(-11,-9,22,18);g.fill();g.stroke();
 g.fillStyle=mode===2?'#f3ffe3':'#b1c7bd';
 g.beginPath();g.moveTo(-7,-3);g.lineTo(-4,-3);g.lineTo(0,-7);
 g.lineTo(0,7);g.lineTo(-4,3);g.lineTo(-7,3);g.closePath();g.fill();
 g.strokeStyle=mode===2?'#ecffbb':'#8eaea3';g.lineWidth=1.5;g.lineCap='round';
 g.beginPath();g.arc(0,0,4.5,-.85,.85);g.stroke();
 if(mode===2){g.beginPath();g.arc(0,0,7,-.85,.85);g.stroke()}
 g.restore();
}
function drawArenaPlayerLabel(g,p){
 const look=N.looks.get(p.id)?.look||(p.id===N.id?localArenaLook():B().getVillageHeroLook?.(p.id));
 const visualSize=clamp(Number(look?.visualSize)||.79,.7,1.12),labelY=p.y-72-(visualSize-.79)*35;
 g.save();
 g.fillStyle='#17251c';g.fillRect(p.x-23,labelY+7,46,5);
 g.fillStyle='#a8e2a6';g.fillRect(p.x-22,labelY+8,44*clamp(p.hp/(p.maxHp||100),0,1),3);
 g.fillStyle='#f0dfb6';g.font='bold 11px sans-serif';g.textAlign='center';
 g.fillText(p.knocked?'✚ '+(p.id===N.id?'TI':look?.name||p.id)+' · REVIVE '+Math.max(0,3-(p.revivesUsed||0))+'/3':p.finalDead?'ELIMINISAN':p.id===N.id?'TI':(look?.name||p.id),p.x,labelY);
 drawArenaVoiceBadge(g,p.id,p.x+38,labelY-2);
 g.restore();
}
// V241: completely redrawn Classic cave art from its original coordinate blueprint.
// Build floor once at 1280x860 (4.2 MiB), cull and LRU-cache individual cave props.
// No procedural animation, shadow passes or texture requests during gameplay.
let caveFloor241=null;
function buildCaveFloor241(){
 if(caveFloor241)return caveFloor241;
 const cv=document.createElement('canvas');cv.width=1280;cv.height=860;const c=cv.getContext('2d');if(!c)return null;
 let seed=2410860;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 c.fillStyle='#1b1c1e';c.fillRect(0,0,1280,860);
 // Broad non-repeating rock strata, washed-out earth and narrow trodden trails.
 for(let i=0;i<170;i++){
  const x=rnd()*1280,y=rnd()*860,r=22+rnd()*106;
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  const rgb=i%4===0?'79,73,60':i%4===1?'70,73,72':i%4===2?'29,45,48':'49,48,48';
  grad.addColorStop(0,'rgba('+rgb+',.19)');grad.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
 }
 // Deterministic cracked shale and scratches; drawn once, never in the render loop.
 for(let i=0;i<610;i++){
  const x=rnd()*1280,y=rnd()*860,len=2+rnd()*13;
  c.strokeStyle=i%5===0?'#8583773a':i%3===0?'#11141688':'#62615d36';
  c.lineWidth=.5+rnd()*.85;c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y-len*(.15+rnd()*.5));c.stroke();
 }
 for(let i=0;i<240;i++){
  const x=rnd()*1280,y=rnd()*860,r=1+rnd()*3;
  c.fillStyle=i%3===0?'#77756864':i%3===1?'#323b3b9a':'#5a5e5b88';
  c.beginPath();c.ellipse(x,y,r,r*.45,rnd()*2,0,Math.PI*2);c.fill();
 }
 c.strokeStyle='#45443e50';c.lineWidth=2;
 for(const [x1,y1,x2,y2] of [[90,130,310,140],[348,190,515,320],[650,480,820,710],[820,710,915,560],[965,562,1180,556]]){
  c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2-19,(y1+y2)/2+22,x2,y2);c.stroke();
 }
 caveFloor241=cv;return cv;
}
function drawClassicCaveGround(g,world,view){
 const cv=buildCaveFloor241();if(!cv)return false;
 const left=Math.max(0,view.left),top=Math.max(0,view.top),right=Math.min(world.w,view.right),bottom=Math.min(world.h,view.bottom);
 if(right>left&&bottom>top)g.drawImage(cv,left,top,right-left,bottom-top,left,top,right-left,bottom-top);
 return true;
}
function drawClassicCaveProp241(ctx,p){
 if(!ctx||!p)return false;
 const {x,y,r,type}=p,phase=Math.max(0,Math.min(3,p.damagePhase||0));
 const oval=(xx,yy,rx,ry,fill)=>{ctx.beginPath();ctx.ellipse(xx,yy,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()};
 const line=(coords,color,width=1)=>{ctx.beginPath();ctx.moveTo(...coords[0]);for(let i=1;i<coords.length;i++)ctx.lineTo(...coords[i]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
 ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.lineCap='round';
 if(type==='rock'){
  oval(3,r*.29,r*1.09,r*.43,'#05090b9c');
  ctx.beginPath();for(let i=0;i<9;i++){
   const a=-Math.PI/2+i*Math.PI*2/9,k=.85+(((p.seed+i*113)%11)/44);
   const xx=Math.cos(a)*r*k,yy=Math.sin(a)*r*.85*k;
   if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
  }ctx.closePath();ctx.fillStyle=p.secretWall?'#444448':'#464b4c';ctx.fill();ctx.strokeStyle='#1a2324';ctx.lineWidth=2.5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(-r*.67,-r*.22);ctx.lineTo(-r*.4,-r*.66);ctx.lineTo(r*.08,-r*.77);
  ctx.lineTo(r*.5,-r*.5);ctx.lineTo(r*.16,-r*.12);ctx.lineTo(-r*.58,r*.17);
  ctx.closePath();ctx.fillStyle=p.secretWall?'#777c83':'#747b79';ctx.fill();
  ctx.beginPath();ctx.moveTo(r*.16,-r*.12);ctx.lineTo(r*.5,-r*.5);ctx.lineTo(r*.76,r*.14);
  ctx.lineTo(r*.28,r*.54);ctx.closePath();ctx.fillStyle='#303d3f';ctx.fill();
  line([[-r*.5,-r*.1],[-r*.22,-r*.04],[-r*.04,r*.27],[r*.18,r*.17]],'#191e219c',1.5);
  line([[-r*.55,-r*.48],[-r*.21,-r*.58],[r*.04,-r*.52]],'#c1bb9b4f',1.2);
  if(p.secretWall){
   ctx.strokeStyle='#a9d8d6';ctx.lineWidth=2.6;ctx.shadowColor='#68d9d1';ctx.shadowBlur=8;
   line([[-r*.22,-r*.42],[r*.17,-r*.16],[-r*.1,r*.11],[r*.29,r*.37]],'#8cdddb',2.3);
   ctx.shadowBlur=0;
  }else if(p.seed%4===0){oval(-r*.6,r*.08,r*.11,r*.05,'#556d57');oval(-r*.45,r*.14,r*.07,r*.045,'#8e9471')}
 }else if(type==='crate'){
  oval(0,r*.5,r*.99,r*.27,'#09100c80');
  ctx.fillStyle='#684b37';ctx.fillRect(-r*.8,-r*.66,r*1.6,r*1.32);
  ctx.fillStyle='#9b7750';ctx.fillRect(-r*.73,-r*.59,r*1.46,r*.51);
  ctx.fillStyle='#80603f';ctx.fillRect(-r*.73,-r*.02,r*1.46,r*.6);
  ctx.strokeStyle='#342820';ctx.lineWidth=2;ctx.strokeRect(-r*.8,-r*.66,r*1.6,r*1.32);
  line([[-r*.64,-r*.52],[r*.64,r*.48]],'#dbc49a',2.5);
  line([[r*.62,-r*.52],[-r*.63,r*.48]],'#4f3526',2.7);
  ctx.fillStyle='#40474a';for(const xx of [-r*.61,r*.61])for(const yy of [-r*.46,r*.44])oval(xx,yy,1.8,1.8,'#b3aa91');
  if(p.secret==='secret'){ctx.fillStyle='#a2daf0';ctx.font='bold '+Math.round(r*.8)+'px sans-serif';ctx.textAlign='center';ctx.fillText('✦',0,r*.18)}
  if(phase>0)for(let i=0;i<phase;i++)line([[-r*.4+i*r*.22,-r*.42],[r*.04+i*r*.13,r*.19],[r*.2+i*r*.12,r*.36]],'#241b1e',1.4);
 }else if(type==='barrel'){
  oval(1,r*.5,r*.69,r*.25,'#070c1088');ctx.fillStyle='#715439';
  ctx.beginPath();ctx.moveTo(-r*.54,-r*.47);ctx.lineTo(r*.54,-r*.47);ctx.lineTo(r*.49,r*.49);
  ctx.quadraticCurveTo(0,r*.77,-r*.49,r*.49);ctx.closePath();ctx.fill();ctx.strokeStyle='#30231f';ctx.lineWidth=2;ctx.stroke();
  for(const xx of [-r*.27,0,r*.27])line([[xx,-r*.42],[xx*.95,r*.53]],'#ad8964',1.5);
  oval(0,-r*.48,r*.55,r*.18,'#a07b53');oval(0,-r*.5,r*.4,r*.10,'#69452e');
  for(const yy of [-r*.2,r*.35]){ctx.strokeStyle='#697173';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,yy,r*.55,r*.15,0,0,Math.PI);ctx.stroke()}
  if(phase>0)line([[-r*.2,-r*.17],[r*.13,r*.07],[r*.08,r*.34]],'#2f2622',1.3+phase*.5);
 }else if(type==='torch'){
  oval(0,r*.6,r*.44,r*.17,'#080c0ca1');
  ctx.strokeStyle='#493b31';ctx.lineWidth=5;line([[0,r*.45],[0,-r*.58]],'#584535',5);
  oval(0,-r*.66,r*.24,r*.13,'#504238');
  ctx.shadowColor='#ffb65b';ctx.shadowBlur=14;
  ctx.beginPath();ctx.moveTo(0,-r*1.33);ctx.quadraticCurveTo(r*.25,-r*1.02,r*.22,-r*.75);
  ctx.quadraticCurveTo(0,-r*.52,-r*.21,-r*.78);ctx.quadraticCurveTo(-r*.29,-r*1.05,0,-r*1.33);ctx.fillStyle='#ffb14e';ctx.fill();
  oval(0,-r*.79,r*.093,r*.21,'#ffedb0');ctx.shadowBlur=0;
 }else if(type==='obelisk'){
  oval(2,r*.48,r*.68,r*.28,'#090d0db3');
  ctx.fillStyle='#3e4143';ctx.beginPath();ctx.moveTo(-r*.34,r*.44);ctx.lineTo(-r*.3,-r*.76);
  ctx.lineTo(0,-r*1.28);ctx.lineTo(r*.34,-r*.76);ctx.lineTo(r*.37,r*.44);ctx.closePath();ctx.fill();ctx.strokeStyle='#9d9b8b';ctx.lineWidth=2;ctx.stroke();
  line([[0,-r*1.22],[0,r*.33]],'#858982',1.8);
  ctx.shadowColor='#b5c9dd';ctx.shadowBlur=8;
  line([[-r*.15,-r*.52],[r*.08,-r*.4],[-r*.08,-r*.18],[r*.14,-r*.06]],'#a3c1c9',2.3);ctx.shadowBlur=0;
 }else if(type==='caveRest'){
  oval(0,r*.43,r*.95,r*.29,'#101f1a88');
  oval(0,r*.18,r*.75,r*.3,'#31453a');
  for(const [xx,yy,rad] of [[-r*.4,-r*.23,.35],[r*.18,-r*.31,.4],[r*.49,r*.13,.24]]){
   ctx.fillStyle='#bbcfb5';ctx.fillRect(xx-rad*r*.08,yy,rad*r*.16,r*.48);
   ctx.shadowColor='#91e0c1';ctx.shadowBlur=6;oval(xx,yy,rad*r,rad*r*.35,'#8fc4aa');ctx.shadowBlur=0;
   oval(xx-rad*r*.25,yy-r*.07,rad*r*.14,rad*r*.09,'#ebf5c8');
  }
 }else if(type==='caveRelic'){
  oval(0,r*.37,r*.82,r*.27,'#1639498c');ctx.strokeStyle='#76c6d0';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(0,r*.12,r*.65,r*.23,0,0,Math.PI*2);ctx.stroke();
  ctx.shadowColor='#74e2ff';ctx.shadowBlur=15;
  ctx.beginPath();ctx.moveTo(0,-r*1.2);ctx.lineTo(r*.48,-r*.38);ctx.lineTo(r*.21,r*.38);
  ctx.lineTo(-r*.21,r*.38);ctx.lineTo(-r*.48,-r*.38);ctx.closePath();
  ctx.fillStyle='#9be8ff';ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#398bb5';ctx.beginPath();ctx.moveTo(0,-r*1.2);ctx.lineTo(0,r*.32);
  ctx.lineTo(-r*.48,-r*.38);ctx.closePath();ctx.fill();
  ctx.fillStyle='#e2fbff';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText('LEDENA RELIKVIJA',0,-r*1.41);
 }
 ctx.restore();return true;
}
// Classic map visuals: local immutable spatial index; no additional network traffic.
const classicSceneryCache=new Map(),classicPropIndexes=new WeakMap();
let classicSpriteBytes=0,classicGround=null;
// Warm during browser idle outside combat, with synchronous fallback on early start.
if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(()=>{if(!classicGround)classicGround=buildClassicGroundTexture()},{timeout:2500});
function visibleClassicProps(props,v){
 if(!props?.length)return [];
 const size=256;let idx=classicPropIndexes.get(props);
 if(!idx){idx=new Map();for(let i=0;i<props.length;i++){
  const p=props[i];if(p.type==='crystal')continue;const pad=p.r*2;
  for(let y=Math.floor((p.y-pad)/size);y<=Math.floor((p.y+pad)/size);y++)
   for(let x=Math.floor((p.x-pad)/size);x<=Math.floor((p.x+pad)/size);x++){
    const k=x+','+y;if(!idx.has(k))idx.set(k,[]);idx.get(k).push(i);
   }
 }classicPropIndexes.set(props,idx)}
 const ids=new Set(),out=[];
 for(let y=Math.floor(v.top/size);y<=Math.floor(v.bottom/size);y++)
  for(let x=Math.floor(v.left/size);x<=Math.floor(v.right/size);x++)
   for(const id of idx.get(x+','+y)||[]){
    if(ids.has(id))continue;ids.add(id);const p=props[id],pad=p.r*2;
    if(p.x+pad>=v.left&&p.x-pad<=v.right&&p.y+pad>=v.top&&p.y-pad<=v.bottom)out.push({id,p});
   }
 return out;
}
// V234: deterministic organic outdoor floor. One cached seamless 768px tile,
// no colliders, sprites, game objects or network messages.
// V235: unique baked outdoor map, rather than a periodically repeated tile.
// Fixed 1536² RGBA texture (9 MiB); one cropped drawImage per frame.
function buildClassicGroundTexture(){
 const cv=document.createElement('canvas'),size=1536;cv.width=cv.height=size;
 const ctx=cv.getContext('2d');if(!ctx)return null;
 let seed=2352026;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const range=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
 const palette=[['#4b5738','#414a32','#566044'],['#66533d','#544b37','#5c503b'],['#454d49','#55584c','#363d37'],['#384632','#465435','#313e2c']];
 const zones=Array.from({length:23},(_,i)=>({x:range(0,size),y:range(0,size),r:range(125,340),type:i%4}));
 ctx.fillStyle='#2c3129';ctx.fillRect(0,0,size,size);
 function patch(x,y,rx,ry,color,alpha){
  ctx.save();ctx.translate(x,y);ctx.rotate(range(-Math.PI,Math.PI));ctx.scale(rx,ry);
  const grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,color+alpha);grad.addColorStop(.48,color+'38');grad.addColorStop(1,color+'00');
  ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 for(const q of zones)patch(q.x,q.y,q.r,q.r*range(.55,1.15),palette[q.type][0],'a0');
 for(let i=0;i<130;i++){const q=pick(zones),r=range(12,64);patch(q.x+range(-q.r*.85,q.r*.85),q.y+range(-q.r*.85,q.r*.85),r,r*range(.5,1.25),pick(palette[q.type]),'56')}
 // Smooth, irregular worn trails. They are cosmetic: no movement or terrain rules.
 for(let i=0;i<3;i++){
  const x=range(100,size-100),y=range(100,size-100),ang=range(0,Math.PI*2),len=range(220,540),bend=range(-140,140);
  for(let j=0;j<=12;j++){const t=j/12,xx=x+Math.cos(ang)*len*t+Math.sin(ang)*Math.sin(t*Math.PI)*bend,yy=y+Math.sin(ang)*len*t-Math.cos(ang)*Math.sin(t*Math.PI)*bend;patch(xx,yy,range(12,25),range(12,24),'#63513c','53')}
 }
 for(let i=0;i<3500;i++){const x=range(0,size),y=range(0,size);ctx.fillStyle=pick(['#3e413133','#242b2455','#82735928','#57624a38']);ctx.fillRect(x,y,range(.5,1.6),range(.4,1.2))}
 function stone(x,y,r){
  ctx.save();ctx.translate(x,y);ctx.rotate(range(-Math.PI,Math.PI));ctx.fillStyle='#18201970';ctx.beginPath();ctx.ellipse(.6,.8,r*1.2,r*.73,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=pick(['#626458','#54594f','#716c5b','#4c5548','#73776b']);ctx.beginPath();
  const n=5+Math.floor(rand()*3);for(let j=0;j<n;j++){const t=j/n*Math.PI*2,rr=r*range(.75,1.15);const xx=Math.cos(t)*rr,yy=Math.sin(t)*rr*.66;if(!j)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)}ctx.closePath();ctx.fill();
  ctx.strokeStyle='#b0b19860';ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(-r*.65,-r*.1);ctx.lineTo(-r*.22,-r*.48);ctx.lineTo(r*.36,-r*.38);ctx.stroke();ctx.restore();
 }
 function leaf(x,y){
  const len=range(2.1,5.1),wid=len*range(.18,.38);ctx.save();ctx.translate(x,y);ctx.rotate(range(-Math.PI,Math.PI));
  ctx.fillStyle=pick(['#817047','#94724b','#56643c','#71523b','#a17a4a','#485b36']);
  ctx.beginPath();ctx.moveTo(-len*.5,0);ctx.quadraticCurveTo(-len*.1,-wid,len*.5,0);ctx.quadraticCurveTo(len*.1,wid,-len*.5,0);ctx.fill();
  ctx.strokeStyle='#c3a66a55';ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(-len*.43,0);ctx.lineTo(len*.42,0);ctx.stroke();ctx.restore();
 }
 function grass(x,y){
  const h=range(1.4,4.5);ctx.strokeStyle=pick(['#677448','#596941','#43583a','#788153']);ctx.lineWidth=.65;ctx.beginPath();
  for(let j=0;j<3;j++){ctx.moveTo(x+j*.65,y);ctx.quadraticCurveTo(x+range(-1,2),y-h*.55,x+range(-2.4,3),y-h*range(.6,1.2))}ctx.stroke();
 }
 // Cluster types and density vary locally. Long quiet spaces keep enemies readable.
 for(let i=0;i<165;i++){
  const q=pick(zones),x=q.x+range(-q.r*.9,q.r*.9),y=q.y+range(-q.r*.9,q.r*.9);
  if(x<12||y<12||x>size-12||y>size-12)continue;
  const count=2+Math.floor(rand()*(q.type===1?9:6)),spread=range(4,20);
  for(let j=0;j<count;j++){const xx=x+range(-spread,spread),yy=y+range(-spread,spread),v=rand();
   if(q.type===2?v<.78:v<.19)stone(xx,yy,range(1.5,4.5));
   else if(q.type===1?v<.94:v<.45)leaf(xx,yy);
   else grass(xx,yy);
  }
 }
 for(let i=0;i<50;i++){const x=range(8,size-8),y=range(8,size-8);if(rand()<.55)stone(x,y,range(1.2,3.4));else leaf(x,y)}
 return {cv};
}
function drawClassicGround(g,w,visible){
 if(!classicGround)classicGround=buildClassicGroundTexture();
 if(!classicGround)return false;
 const left=Math.max(0,visible.left),top=Math.max(0,visible.top),right=Math.min(w.w,visible.right),bottom=Math.min(w.h,visible.bottom);
 if(right>left&&bottom>top){const cv=classicGround.cv,sx=cv.width/w.w,sy=cv.height/w.h;g.save();g.imageSmoothingEnabled=true;g.drawImage(cv,left*sx,top*sy,(right-left)*sx,(bottom-top)*sy,left,top,right-left,bottom-top);g.restore()}
 return true;
}
// V268: bounded canvas-only effects. Shared tick/seed controls all peers; no particle timers.
function drawCavePressureFx(g,view){
 const c=N.expedition?.id===2&&N.expedition.cavePressure;if(!c||!N.breakState)return;
 for(const p of N.breakState.baseProps){
  if(!expCaveInteriorRock(p)||!c.broken.includes(p.seed)||p.x<view.left-45||p.x>view.right+45||p.y<view.top-45||p.y>view.bottom+45)continue;
  g.save();g.translate(p.x,p.y);g.fillStyle='#0c1012';g.beginPath();g.ellipse(0,4,p.r*.65,p.r*.37,0,0,Math.PI*2);g.fill();g.strokeStyle='#535b58';g.lineWidth=2;g.stroke();g.restore();
 }
 for(const e of c.bursts){const age=c.age-e[1];if(age<0||age>32)continue;
  const p=N.breakState.baseProps.find(o=>o.seed===e[0]&&expCaveInteriorRock(o));if(!p||p.x<view.left-75||p.x>view.right+75||p.y<view.top-75||p.y>view.bottom+75)continue;
  const t=age/32;g.save();g.translate(p.x,p.y);g.globalAlpha=(1-t)*.4;g.fillStyle='#91958a';g.beginPath();g.ellipse(0,0,14+t*48,8+t*22,0,0,Math.PI*2);g.fill();g.globalAlpha=1-t;
  if(e[3])for(let i=0;i<8;i++){const a=(p.seed%71)*.09+i*Math.PI/4,dist=8+t*(30+i%3*11);g.save();g.translate(Math.cos(a)*dist,Math.sin(a)*dist*.65-Math.sin(t*Math.PI)*18);g.rotate(a+t*2.5);g.fillStyle=i%2?'#6b7472':'#414d4d';g.fillRect(-3-i%3,-3,7+i%3,6);g.restore()}
  g.restore();
 }
}
function drawCaveCracks(g,p,c,row){
 const t=Math.max(0,Math.min(1,1-(row[1]-c.age)/75));g.save();g.translate(p.x,p.y);g.lineCap='round';g.lineJoin='round';g.strokeStyle='#131719';g.lineWidth=2.5+t*1.8;
 g.beginPath();g.moveTo(-p.r*.7,-p.r*.45);g.lineTo(-p.r*.15,-p.r*.21);g.lineTo(-p.r*.28,p.r*.12);g.lineTo(p.r*.12,p.r*.3);g.lineTo(p.r*.5,p.r*.63);g.stroke();
 if(t>.35){g.beginPath();g.moveTo(-p.r*.15,-p.r*.21);g.lineTo(p.r*.18,-p.r*.43);g.lineTo(p.r*.62,-p.r*.35);g.moveTo(p.r*.12,p.r*.3);g.lineTo(p.r*.64,p.r*.08);g.stroke()}
 g.strokeStyle='rgba(173,193,169,'+(.22+t*.45)+')';g.lineWidth=1;g.beginPath();g.moveTo(-p.r*.69,-p.r*.48);g.lineTo(-p.r*.12,-p.r*.25);g.lineTo(-p.r*.23,p.r*.1);g.stroke();g.restore();
}
function drawClassicScenery(g,p){
 if(p.type==='crystal')return;const cave=N.expedition?.id===2;
 if(cave&&p.type==='caveRelic'&&(!expCaveSecretOpen(N.breakState)||N.expedition?.secretClaimed))return;
 const bridge=cave?drawClassicCaveProp241:B().arenaClassicProp;if(!bridge)return;
 const item=N.breakState?.byProp?.get(p),phase=arenaCrackPhase(item);const key=(cave?'v241-cave:':'')+p.type+':'+p.r+':'+p.seed+':'+(p.orientation||'')+':'+phase;let sprite=classicSceneryCache.get(key);
 const pad=Math.ceil(p.r*2+12),bytes=pad*pad*16;
 if(sprite){classicSceneryCache.delete(key);classicSceneryCache.set(key,sprite)}
 else{sprite=document.createElement('canvas');sprite.width=sprite.height=pad*2;const ctx=sprite.getContext('2d');
  if(!ctx||!bridge(ctx,{...p,x:pad,y:pad,damagePhase:phase}))return;
  while(classicSpriteBytes+bytes>24*1024*1024&&classicSceneryCache.size){const first=classicSceneryCache.keys().next().value,old=classicSceneryCache.get(first);classicSpriteBytes-=old.width*old.height*4;classicSceneryCache.delete(first)}
  classicSceneryCache.set(key,sprite);classicSpriteBytes+=bytes;
 }
 const pressure=cave&&expCaveInteriorRock(p)&&N.expedition.cavePressure,row=pressure&&pressure.pending.find(q=>q[0]===p.seed);const shake=row?Math.sin(pressure.age*2.1)*(1+Math.max(0,75-row[1]+pressure.age)/30):0;
 g.drawImage(sprite,p.x-pad+shake,p.y-pad);if(row)drawCaveCracks(g,p,pressure,row);
}
function drawDepthSortedWorld(g,now,dt,visible){
 const templeArt=N.expedition?.id===1?window.NS266_TEMPLE:null;
 const sprites=window.NS154_GOBLINS;
 if(!sprites?.prepare||!sprites?.drawOne){
  drawArenaBuildings(g,N.world.obstacles.filter(o=>!o.classic&&!(N.expedition?.id===1&&['templeWall','expWall'].includes(o.kind))&&!(N.expedition?.id===2&&['caveWall','caveSecret','crate','barrel','obelisk'].includes(o.kind))),visible);
  const temple=arenaTemplePortal(visible);if(temple)drawArenaTempleEntrance(g,temple);
  for(const {p} of visibleClassicProps(N.world.classicProps,visible))drawClassicScenery(g,p);
  drawArenaChests(g,N.solo?N.soloChests:N.chests,visible);
  drawArenaMobs(g,now,dt,visible);
  if(templeArt){
   for(const o of N.world.obstacles)if(o.kind==='templeWall')templeArt.wall(g,o,visible);
   for(const d of N.world.templeDecor||[])templeArt.decor(g,d,visible);
   const active=N.solo?N.soloMobs:N.mpMobs,at=N.solo?N.soloTick:(N.mobRenderTick??N.tick),coreTick=N.expedition?.wakeTick||0;
   const awakeCount=N.expedition?.core&&coreTick>0?Math.max(0,Math.floor((at-coreTick-24)/10)+1):0;
   for(const d of N.world.templeSleepers||[])if(!N.expedition?.core||d.id-300>=awakeCount)templeArt.sleeper(g,d,visible,coreTick,at);
   for(const m of active)if(m.id>=300&&m.hp>0)templeArt.guardianPose(g,m,{tick:at,coreTick,now,visible});
  }
  for(const m of (N.solo?N.soloMobs:N.mpMobs))if(m.kind==='worm')drawArenaWorm(g,m,now,visible);else if(arenaSpecial(m)&&!(templeArt&&m.id>=300))drawArenaHeavy(g,m,now,visible);
  for(const p of N.players.values())if(p.online)drawArenaPlayerBody(g,p,now,dt);
  for(const p of N.players.values())if(p.online)drawArenaPlayerLabel(g,p);
  for(const boss of (N.solo?N.soloMobs:N.mpMobs))if(boss.kind==='troll')window.NS162_TROLL?.drawOne(g,boss,{now,tick:N.solo?N.soloTick:N.tick,visible});
  return;
 }
 if(!N.solo)sampleOnlineMobs(now,dt);
 const mobs=(N.solo?N.soloMobs:N.mpMobs).filter(m=>m.kind!=='troll'&&m.kind!=='worm'&&!arenaSpecial(m)&&!(N.expedition?.id===1&&m.id>=300));
 const bufferedTick=N.solo?N.soloTick:(N.mobRenderTick??N.tick);
 const opt={solo:N.solo,tick:bufferedTick,now,lastState:N.solo?N.lastState:now,
  alpha:N.solo?clamp(N.soloAcc*30,0,1):1,visible};
 // Precompute visible goblins in ONE scan. They are never re-animated in sorting.
 const prepared=sprites.prepare(mobs,opt);N.visibleMobs=prepared.length;
 const jobs=[];
 const temple=arenaTemplePortal(visible);if(temple)jobs.push({depth:temple.y+12,kind:9,id:temple.id,temple});
 const obs=N.world.obstacles||[];
 for(let i=0;i<obs.length;i++){
  const o=obs[i];
  if(o.classic||o.kind==='tree'||o.kind==='rock'||o.kind==='expWall'||o.kind==='templeWall'||(N.expedition?.id===2&&['caveWall','caveSecret','crate','barrel','obelisk'].includes(o.kind)))continue;
  if(o.x>visible.right+14||o.x+o.w<visible.left-14||
     o.y>visible.bottom+17||o.y+o.h<visible.top-17)continue;
  jobs.push({depth:o.y+o.h+12,kind:0,id:i,o});
 }
 const chests=N.solo?N.soloChests:N.chests;
 for(const chest of chests)if(chest.x>=visible.left-35&&chest.x<=visible.right+35&&
   chest.y>=visible.top-35&&chest.y<=visible.bottom+35)
  jobs.push({depth:chest.y+13,kind:1,id:chest.id,chest});
 const classicProps=N.world.classicProps;
 if(classicProps)for(const {id,p} of visibleClassicProps(classicProps,visible))jobs.push({depth:p.y+p.r*.45,kind:8,id,p});
 const decor=classicProps?[]:window.NS157_SCENERY?.generate(N.world)||[];
 for(const item of decor){
  if(item.x<visible.left-66||item.x>visible.right+66||
     item.y<visible.top-148||item.y>visible.bottom+26)continue;
  jobs.push({depth:item.depth,kind:4,id:item.id,item});
 }
 const people=[];
 for(const p of N.players.values()){
  if(!p.online)continue;
  // All remote heroes were sampled together with mobs above; no second easing pass.
  if(p.x<visible.left-75||p.x>visible.right+75||
     p.y<visible.top-95||p.y>visible.bottom+50)continue;
  people.push(p);
  jobs.push({depth:p.y+13,kind:2,id:Number(p.id.slice(1)),p});
 }
 for(const entry of prepared)jobs.push({depth:entry.depth,kind:3,id:entry.mob.id,entry});
 for(const m of N.solo?N.soloMobs:N.mpMobs)if(arenaSpecial(m)&&!(templeArt&&m.id>=300)&&m.hp>0&&m.x>=visible.left-110&&m.x<=visible.right+110&&m.y>=visible.top-145&&m.y<=visible.bottom+100)jobs.push({depth:m.y+15,kind:7,id:m.id,m});
 for(const m of (N.solo?N.soloMobs:N.mpMobs))if(m.kind==='worm'&&m.hp>0&&m.x>=visible.left-45&&m.x<=visible.right+45&&m.y>=visible.top-55&&m.y<=visible.bottom+55)jobs.push({depth:m.y+12,kind:6,id:m.id,m});
 for(const boss of (N.solo?N.soloMobs:N.mpMobs)){
  if(boss.kind!=='troll'||boss.hp<=0||boss.x<visible.left-80||boss.x>visible.right+80||boss.y<visible.top-160||boss.y>visible.bottom+40)continue;
  jobs.push({depth:boss.y+14,kind:5,id:boss.id,boss});
 }
 // V266: cached crypt walls, original tomb details and waking guards.
 if(templeArt){
  for(let i=0;i<N.world.obstacles.length;i++){
   const o=N.world.obstacles[i];
   if(o.kind!=='templeWall'||o.x>visible.right+20||o.x+o.w<visible.left-20||o.y>visible.bottom+20||o.y+o.h<visible.top-20)continue;
   jobs.push({depth:o.y+o.h,kind:11,id:i,o});
  }
  for(const d of N.world.templeDecor||[])if(d.x>=visible.left-65&&d.x<=visible.right+65&&d.y>=visible.top-65&&d.y<=visible.bottom+65)
   jobs.push({depth:d.y+25,kind:12,id:d.id,d});
  const active=N.solo?N.soloMobs:N.mpMobs,coreTick=N.expedition?.wakeTick||0,awakeCount=N.expedition?.core&&coreTick>0?Math.max(0,Math.floor((bufferedTick-coreTick-24)/10)+1):0;
  for(const d of N.world.templeSleepers||[])if((!N.expedition?.core||d.id-300>=awakeCount)&&d.x>=visible.left-55&&d.x<=visible.right+55&&d.y>=visible.top-55&&d.y<=visible.bottom+55)
   jobs.push({depth:d.y+15,kind:13,id:d.id,d});
  for(const m of active)if(m.id>=300&&m.hp>0&&m.x>=visible.left-65&&m.x<=visible.right+65&&m.y>=visible.top-100&&m.y<=visible.bottom+35)
   jobs.push({depth:m.y+15,kind:14,id:m.id,m});
 }
 // 80 goblins + ~12 props + six players: deterministic O(n log n),
 // far cheaper than multiple complete canvas render passes.
 jobs.sort((a,b)=>a.depth-b.depth||a.kind-b.kind||a.id-b.id);
 for(const item of jobs){
  if(item.kind===0){const sprite=cottageSprite(item.o,item.id);
   if(sprite)g.drawImage(sprite,item.o.x-13,item.o.y-16)}
  else if(item.kind===1)drawArenaChests(g,[item.chest],visible);
  else if(item.kind===2)drawArenaPlayerBody(g,item.p,now,dt);
  else if(item.kind===4)window.NS157_SCENERY?.drawOne(g,item.item);
  else if(item.kind===5)window.NS162_TROLL?.drawOne(g,item.boss,opt);
  else if(item.kind===6)drawArenaWorm(g,item.m,now,visible);
  else if(item.kind===7)drawArenaHeavy(g,item.m,now,visible);
  else if(item.kind===8)drawClassicScenery(g,item.p);
  else if(item.kind===9)drawArenaTempleEntrance(g,item.temple);
  else if(item.kind===11)templeArt?.wall(g,item.o,visible);
  else if(item.kind===12)templeArt?.decor(g,item.d,visible);
  else if(item.kind===13)templeArt?.sleeper(g,item.d,visible,N.expedition?.wakeTick||0,bufferedTick);
  else if(item.kind===14)templeArt?.guardianPose(g,item.m,{tick:bufferedTick,coreTick:N.expedition?.wakeTick||0,now,visible});
  else sprites.drawOne(g,item.entry,opt);
 }
 // Names and HP remain legible above a large horde, even when bodies are occluded.
 for(const p of people)drawArenaPlayerLabel(g,p);
}
// V160 lightweight synchronized stick-figure ally + decorative test props.
function drawLabThings(g,now,visible){
 const frozen=N.solo?N.soloMobs:N.mpMobs;
 for(const mob of frozen)if(mob.labFrozen&&mob.hp>0&&
   mob.x>=visible.left-20&&mob.x<=visible.right+20&&mob.y>=visible.top-55&&mob.y<=visible.bottom+20){
  g.save();g.fillStyle='#a7d7ff';g.font='bold 12px system-ui';
  g.textAlign='center';g.fillText('❄',mob.x,mob.y-35);g.restore();
 }
 const allies=N.solo?LAB.allies:LAB_REMOTE?.allies||[];
 const props=N.solo?LAB.props:LAB_REMOTE?.props||[];
 for(const p of props){
  if(p.x<visible.left-28||p.x>visible.right+28||p.y<visible.top-50||p.y>visible.bottom+28)continue;
  g.save();g.translate(p.x,p.y);
  g.fillStyle='#13271d99';g.beginPath();g.ellipse(0,5,13,5,0,0,7);g.fill();
  if(p.kind==='torch'){
   g.fillStyle='#70482c';g.fillRect(-2,-26,4,30);
   g.fillStyle='#ffbb56';g.beginPath();g.moveTo(0,-37);g.quadraticCurveTo(-13,-25,0,-18);g.quadraticCurveTo(13,-25,0,-37);g.fill();
  }else if(p.kind==='banner'){
   g.strokeStyle='#bda17a';g.lineWidth=3;g.beginPath();g.moveTo(-4,3);g.lineTo(-4,-39);g.stroke();
   g.fillStyle='#9c5153';g.fillRect(-3,-37,20,19);
  }else{
   g.fillStyle='#6e4f36';g.fillRect(-3,-26,6,30);
   g.fillStyle='#d1aa71';g.beginPath();g.arc(0,-29,12,0,7);g.fill();
   g.strokeStyle='#873a32';g.lineWidth=2;g.beginPath();g.arc(0,-29,6,0,7);g.stroke();
  }
  g.restore();
 }
 for(const ally of allies){
  if(ally.hp<=0||ally.x<visible.left-40||ally.x>visible.right+40||ally.y<visible.top-70||ally.y>visible.bottom+40)continue;
  g.save();g.translate(ally.x,ally.y);
  const swing=now/500+ally.id;
  g.fillStyle='#11261b99';g.beginPath();g.ellipse(0,9,16,6,0,0,7);g.fill();
  g.strokeStyle='#b2c8aa';g.lineWidth=5;g.lineCap='round';
  g.beginPath();g.moveTo(-5,-13);g.lineTo(-7,5);g.moveTo(5,-13);g.lineTo(8,5);g.stroke();
  g.fillStyle='#718e86';g.fillRect(-10,-35,20,23);
  g.fillStyle='#c8d4bd';g.fillRect(-8,-35,16,4);
  g.fillStyle='#e0bf93';g.beginPath();g.arc(0,-45,10,0,7);g.fill();
  g.fillStyle='#4d6b5f';g.fillRect(-11,-52,22,6);
  g.strokeStyle='#9fc0af';g.lineWidth=4;g.beginPath();g.moveTo(-10,-27);g.lineTo(-20,-14);g.moveTo(10,-27);g.lineTo(19,-16);g.stroke();
  g.fillStyle='#769f86';g.beginPath();g.ellipse(-20,-13,9,13,-.1,0,7);g.fill();
  g.strokeStyle='#dedbd1';g.lineWidth=3;
  g.beginPath();g.moveTo(19,-16);g.lineTo(25+Math.sin(swing)*6,-41);g.stroke();
  g.fillStyle='#9fefab';g.font='bold 10px system-ui';g.textAlign='center';
  g.fillText('SAVEZNIK '+ally.id,0,-64);
  g.restore();
 }
}
// V181 visual fidelity constraint: keep the established canvas DPR and every
// hero/enemy shape, size, skin, animation and cosmetic effects intact.
function newRenderBudget(cap=1.5){
 cap=Math.max(.5,Math.min(1.5,Number(cap)||1));
 return {cap,dpr:cap,fxLevel:2,slow:0,fast:0,p95Ms:null,frameCostMs:null,windows:0,changes:0};
}
function tuneRenderBudget(q,fps,p95Ms,costMs){
 if(![fps,p95Ms,costMs].every(Number.isFinite))return q;
 q.p95Ms=p95Ms;q.frameCostMs=costMs;q.windows++;
 // Fixed visual quality: record measurements without changing DPR or effects.
 return q;
}
let RENDER_Q=newRenderBudget(window.devicePixelRatio||1),renderIntervals=[],renderCostSum=0,renderCostCount=0;
function resetRenderSamples(now=0){
 renderIntervals.length=0;renderCostSum=0;renderCostCount=0;
 N.frames=0;N.fpsAt=now;N.lastFrame=0;
}
function resetRenderQuality(){RENDER_Q=newRenderBudget(window.devicePixelRatio||1);N.fps=0;resetRenderSamples()}
// V237: observe the existing authoritative guard state. No new packet or per-enemy voice loop.
let guardVoiceState=null,guardVoiceObservedAt=0;
function guardVoiceCue(old,next){
 if(!old||!next||next.tick<old.tick||old.phase===4)return null;
 if(old.phase===1&&next.phase===2)return 'release';
 if(old.phase!==2&&old.phase!==3)return null;
 if(next.phase===4&&old.hp>0&&next.hp===0)return 'death';
 if(next.phase!==2&&next.phase!==3)return null;
 if(next.hp<old.hp)return 'hurt';
 if(next.attackTick>=0&&next.attackTick>old.attackTick&&next.tick-next.attackTick<=12)return 'attack';
 return null;
}
function resetGuardVoice(){guardVoiceState=null;guardVoiceObservedAt=0;A()?.stopGuardVoice?.(true)}
function arenaGuardVoicePulse(now){
 const r=N.rescue,p=N.me,tick=N.solo?N.soloTick:N.tick;
 if(!r||!p||!rescueVisible()||N.paused||LAB_PAUSE.paused||!Number.isFinite(tick)){guardVoiceState=null;guardVoiceObservedAt=0;return}
 if(guardVoiceState&&guardVoiceState.tick===tick&&guardVoiceState.phase===r.phase&&guardVoiceState.hp===r.hp&&guardVoiceState.attackTick===r.attackTick){if(now-guardVoiceObservedAt>1000){guardVoiceState=null;guardVoiceObservedAt=0}return}
 const next={phase:r.phase,hp:r.hp,attackTick:r.attackTick??-100,tick};
 const cue=now-guardVoiceObservedAt<=1000?guardVoiceCue(guardVoiceState,next):null;
 guardVoiceState=next;guardVoiceObservedAt=now;
 if(!cue)return;
 const dx=r.x-p.x,distance=Math.hypot(dx,r.y-p.y);
 if(cue==='release'){if(distance<=700)A()?.play?.('choose');return} // no original release recording in the export
 A()?.playGuardVoice?.(cue,distance,dx);
}
// BEGIN V269 TEAM HERO CUES
function arenaTeamCue(old,next){
 if(!old||!next||next.tick<=old.tick||next.tick-old.tick>90||!old.online||!next.online)return null;
 if(!old.finalDead&&next.finalDead)return 'dead';
 if(!old.knocked&&next.knocked)return 'dead';
 if(old.knocked&&!next.knocked&&next.hp>0)return 'revive';
 if(next.hp<=0||next.knocked)return null;
 if(old.hp>next.hp)return next.hp/next.maxHp<=.35&&old.hp/old.maxHp>.35?'lowHp':'hurt';
 if(next.kills>old.kills)return 'kill';
 if(next.level>old.level)return 'level';
 if(next.wave>old.wave)return 'wave';
 if(next.attackTick>old.attackTick&&next.tick-next.attackTick<=12)return 'attack';
 return null;
}
function arenaTeamSnapshot(p,tick,wave){return {tick,wave,online:!!p.online,hp:p.hp,maxHp:p.maxHp||100,knocked:!!p.knocked,finalDead:!!p.finalDead,kills:p.kills||0,level:p.level||1,attackTick:p.attackTick??-100,x:p.tx??p.x,y:p.ty??p.y}}
const teamAudioState=new Map(),teamAudioTimes=new Map(),teamAudioStep=new Map();
let teamAudioKey='',teamAudioLast=-Infinity;
function arenaTeamAudioPulse(tick,now){
 if(N.solo||!N.me||!Number.isFinite(tick))return;
 const key=N.match+':'+(N.expedition?.rev||0);
 if(teamAudioKey!==key){teamAudioKey=key;teamAudioState.clear();teamAudioTimes.clear();teamAudioStep.clear();teamAudioLast=-Infinity}
 const listener=N.me, candidates=[];
 for(const p of N.players.values()){
  if(p.id===N.id)continue;
  const next=arenaTeamSnapshot(p,tick,N.wave),old=teamAudioState.get(p.id);teamAudioState.set(p.id,next);
  if(!old||!next.online||!old.online||tick<=old.tick||tick-old.tick>90||N.paused||N.netStalled||document.hidden)continue;
  const distance=Math.hypot(next.x-listener.x,next.y-listener.y);
  const opt={x:next.x,y:next.y,listenerX:listener.x,listenerY:listener.y,sourceId:p.id,gain:.92,heroRemote:true};
  const moved=Math.hypot(next.x-old.x,next.y-old.y);
  if(next.hp>0&&!next.knocked&&moved>1&&moved<100&&now-(teamAudioStep.get(p.id)??-Infinity)>=320){teamAudioStep.set(p.id,now);A()?.play('step',{...opt,gain:.68})}
  const cue=arenaTeamCue(old,next);if(!cue)continue;
  if(cue==='hurt'||cue==='lowHp')A()?.play('hurt',opt);
  else if(cue==='dead'||cue==='revive'||cue==='kill'||cue==='level')A()?.play(cue==='dead'?'death':cue,opt);
  const look=N.looks.get(p.id)?.look||{};
  if(look.voiceEnabled===false)continue;
  const ck=p.id+':'+cue,cool={attack:8500,hurt:6500,lowHp:14000,kill:7500,level:3000,wave:3000,dead:2000,revive:2000}[cue]||4000;
  if(now-(teamAudioTimes.get(ck)??-Infinity)<cool||(!['dead','revive'].includes(cue)&&now-(teamAudioTimes.get(p.id)??-Infinity)<2300))continue;
  candidates.push({p,look,cue,ck,distance,priority:{dead:9,revive:8,lowHp:7,hurt:6,kill:5,level:4,wave:3,attack:2}[cue]||1});
 }
 candidates.sort((a,b)=>b.priority-a.priority||a.distance-b.distance);
 const c=candidates[0];if(c&&now-teamAudioLast>=1250){
  if(B().arenaTeammateVoice?.(c.cue,c.look,c.distance,(c.p.tx??c.p.x)-listener.x)===true){teamAudioLast=now;teamAudioTimes.set(c.ck,now);teamAudioTimes.set(c.p.id,now)}
 }
}
// END V269 TEAM HERO CUES
let arenaHeroVoiceState=null;
const arenaHeroVoiceTimes=new Map();
function arenaHeroVoicePulse(){
 const p=N.me;if(!p)return;
 const wave=N.solo?N.soloWave:N.wave,level=p.level||1,hp=p.hp||0,kills=p.kills||0;
 const low=hp>0&&hp/(p.maxHp||100)<=.35,attackTick=Number.isFinite(p.attackTick)?p.attackTick:-100;
 const next={wave,level,hp,low,kills,attackTick,match:N.match};
 const old=arenaHeroVoiceState;
 if(!old||old.match!==N.match){
  arenaHeroVoiceState=next;arenaHeroVoiceTimes.clear();
  B().voiceLine?.('start',true,true);return;
 }
 arenaHeroVoiceState=next;
 let cue=null;
 if(old.hp>0&&hp<=0)cue='dead';
 else if(low&&!old.low)cue='lowHp';
 else if(wave>old.wave)cue='wave';
 else if(level>old.level)cue='level';
 else if(hp<old.hp&&hp>0)cue='hurt';
 else if(kills>old.kills)cue='kill';
 else if(hp>0&&attackTick>old.attackTick&&attackTick>=0)cue='attack';
 if(!cue)return;
 const now=performance.now(),cool={attack:8500,hurt:6500,kill:7500,lowHp:14000,wave:1000,level:1000,dead:1000}[cue]||3000;
 if(now-(arenaHeroVoiceTimes.get(cue)??-1e9)<cool)return;
 const prev=arenaHeroVoiceTimes.get('_all')??-1e9;
 if(['attack','hurt','kill'].includes(cue)&&now-prev<2300)return;
 arenaHeroVoiceTimes.set(cue,now);arenaHeroVoiceTimes.set('_all',now);
 // Local hero only: no unconsented recorded audio on gameplay channels.
 B().voiceLine?.(cue,true,true);
}

function frame(now){
 if(N.phase!=='running'||document.hidden)return;
 arenaHeroVoicePulse();
 arenaGuardVoicePulse(now);
 if(N.solo&&N.me&&(N.me.hp<=0||N.rule?.victory)){finishSoloRun(N.me.hp<=0?'dead':'victory');return}
 const canvas=el('ns140Canvas'),g=canvas?.getContext('2d');if(!g)return;
 const frameStart=performance.now();
 const elapsed=N.lastFrame?now-N.lastFrame:0;
 if(elapsed>1000||elapsed<0)resetRenderSamples(now);
 const dt=clamp((now-(N.lastFrame||now))/1000,0,.035);N.lastFrame=now;
 if(elapsed>0&&elapsed<=1000&&renderIntervals.length<300)renderIntervals.push(elapsed);
 if(!N.fpsAt)N.fpsAt=now;N.frames++;
 if(now-N.fpsAt>=1000){
  N.fps=Math.round(N.frames*1000/(now-N.fpsAt));
  if(renderIntervals.length&&renderCostCount){const sorted=renderIntervals.slice().sort((a,b)=>a-b);tuneRenderBudget(RENDER_Q,N.fps,sorted[Math.ceil(sorted.length*.95)-1],renderCostSum/renderCostCount)}
  N.frames=0;N.fpsAt=now;renderIntervals.length=0;renderCostSum=0;renderCostCount=0;
 }
 const netHealth=arenaNetWatch(now);
 const v=input();
 const selecting=(!N.solo&&N.netStalled)||FORGE_SOLO_HOLD||FORGE_STATE.phase==='paused'||(FORGE_SHOP_OPEN&&FORGE_STATE.phase==='vote')||N.paused||!el('ns192MapPanel')?.hidden||!el('ns158Menu')?.hidden||LAB_PAUSE.paused||(N.solo?!!N.soloChoice:!!N.choice);
 if(selecting||N.reviveHeld||N.me?.knocked||N.me?.finalDead){v.x=0;v.y=0}
 if(N.me&&N.me.hp>0){
  const oldX=N.me.x,oldY=N.me.y;
  const dash=selecting?{x:0,y:0,speed:1}:N.rule?.mode==='defense'&&(N.solo?N.soloState==='between':N.waveState==='between')?{x:v.x,y:v.y,speed:1}:arenaDodgeVector(N.me,N.solo?N.soloTick:N.tick,v.x,v.y),speed=N.world.speed*dt*dash.speed*(N.me.speedMult||1)*((N.me.enemySlowUntil||0)>(N.solo?N.soloTick:N.tick)?.58:1);
  moveLocal(N.me,dash.x*speed,dash.y*speed);
  if(N.solo){if(!N.paused&&!FORGE_SOLO_HOLD&&!LAB_PAUSE.paused)stepSolo(dt);if(N.phase!=='running')return;if(N.me.hp<=0||N.rule?.victory){finishSoloRun(N.me.hp<=0?'dead':'victory');return}
   if(Date.now()-(N.ns264LastSavedAt||0)>=8000)ns264PersistSolo();}
  else {N.delta.x+=N.me.x-oldX;N.delta.y+=N.me.y-oldY;}
  const away=Math.hypot(N.me.x-N.me.tx,N.me.y-N.me.ty);
  if(!N.solo&&away>105){N.me.x=N.me.tx+(N.me.x-N.me.tx)*105/away;N.me.y=N.me.ty+(N.me.y-N.me.ty)*105/away}
 }
 if(!selecting&&N.me&&N.me.hp>0&&Math.hypot(v.x,v.y)>.25&&now-N.lastStepSound>285){
  N.lastStepSound=now;A()?.play('step',{gain:.8});
 }
 if(!N.solo&&N.lookSyncEnabled&&N.ws?.readyState===1&&now-N.lastLookCheck>=850){
   N.lastLookCheck=now;
   const look=localArenaLook(),signature=JSON.stringify(look);
   if(signature!==N.lastLookSignature&&N.ws.bufferedAmount<4000){
    N.lastLookSignature=signature;
    // Update my own drawing without waiting for the server round-trip.
    rememberLook(N.id,N.looks.get(N.id)?.revision||0,look);
    N.ws.send(JSON.stringify({t:'look',look}));
   }
  }
  if(!N.solo&&!N.netStalled&&!N.rejoinCorrection&&N.tick>=0&&N.ws?.readyState===1&&now-N.lastInput>=(N.paused?500:50)+(FORGE_STATE.phase==='paused'&&!N.paused?450:0)&&N.ws.bufferedAmount<4000){
  const seq=++N.seq;if(FORGE_STATE.phase==='paused')N.pending.length=0;else N.pending.push({seq,dx:N.delta.x,dy:N.delta.y});
  if(N.pending.length>26)N.pending.shift();
  N.delta={x:0,y:0};N.lastInput=now;
  // Compatibility: old arena server also auto-attacks when this flag is set.
  // Server still validates the 83px enemy hitbox; no client damage accepted.
  const autoTarget=N.me&&N.mpMobs.some(m=>m.hp>0&&
   (m.x-N.me.x)**2+(m.y-N.me.y)**2<83**2);
  N.ws.send(JSON.stringify({t:'i',seq,ax:Math.round(v.x*127),ay:Math.round(v.y*127),attack:autoTarget&&!N.me?.knocked&&!N.me?.finalDead?1:0,rev:N.expedition?.rev||0,...(N.spectateSupported&&(N.me?.knocked||N.me?.finalDead)?{watch:N.watchId||N.id}:{})}));
 }
 if(N.ws?.readyState===1&&now-N.lastPing>2000){N.lastPing=now;N.ws.send(JSON.stringify({t:'ping',sent:now}))}
 const r=canvas.getBoundingClientRect(),dpr=RENDER_Q.dpr;
 const ww=Math.round(r.width*dpr),hh=Math.round(r.height*dpr);if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh}
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#192e29';g.fillRect(0,0,r.width,r.height);
 const zoom=clamp(Math.max(r.width/750,r.height/760),.7,1.45),me=arenaWatchTarget()||{x:N.world.w/2,y:N.world.h/2};
 g.setTransform(dpr*zoom,0,0,dpr*zoom,dpr*(r.width/2-me.x*zoom),dpr*(r.height/2-me.y*zoom));
 // Draw only lines covering the current camera, never all 4,200 world pixels.
 const visible={left:me.x-r.width/2/zoom-90,right:me.x+r.width/2/zoom+90,
  top:me.y-r.height/2/zoom-90,bottom:me.y+r.height/2/zoom+90};
 if(!(N.expedition?.id===2&&drawClassicCaveGround(g,N.world,visible))&&!(!N.expedition?.id&&N.world.classicProps?.length&&drawClassicGround(g,N.world,visible))){
 g.fillStyle=N.expedition?.id?'#20282a':'#395443';g.fillRect(Math.max(0,visible.left),Math.max(0,visible.top),
  Math.min(N.world.w,visible.right)-Math.max(0,visible.left),
  Math.min(N.world.h,visible.bottom)-Math.max(0,visible.top));
 g.strokeStyle='#536b55';g.beginPath();
 for(let x=Math.max(0,Math.floor(visible.left/55)*55);x<=Math.min(N.world.w,visible.right);x+=55){
  g.moveTo(x,Math.max(0,visible.top));g.lineTo(x,Math.min(N.world.h,visible.bottom));
 }
 for(let y=Math.max(0,Math.floor(visible.top/55)*55);y<=Math.min(N.world.h,visible.bottom);y+=55){
  g.moveTo(Math.max(0,visible.left),y);g.lineTo(Math.min(N.world.w,visible.right),y);
 }
 g.stroke();
 }
 if(N.expedition?.id===1)window.NS266_TEMPLE?.floor(g,visible);
 drawExp(g,visible);drawCavePressureFx(g,visible);drawRuleTowers(g,visible);drawDefenseSites(g,visible);drawDepthSortedWorld(g,now,dt,visible);drawMapPings(g,visible,now);
 drawArenaXpCrystals(g,now,visible);drawArenaWeaponLoot(g,visible,now);drawArenaFieldKits(g,visible);drawArenaWoodFx(g,visible,now);drawArenaExplore(g,visible);drawFieldObjectives(g,visible);drawArenaRescue(g,visible,now);drawArenaAcid(g,now,visible);drawArenaHeavyWarnings(g,visible);
 drawLabThings(g,now,visible);drawArenaMagic(g,now,visible);drawArenaCombatFx(g,now,visible);
 // Grouped horde steps. One sound per nearby crowd per 720ms, not 80 voices.
 if(N.visibleMobs>1&&N.me&&now-N.hordeStepAt>=720){
  N.hordeStepAt=now;
  let nearest=null,distSq=155*155;
  const nearby=N.solo?N.soloMobs:N.mpMobs;
  for(const mob of nearby){
   if(mob.hp<=0)continue;
   const dx=mob.x-N.me.x,dy=mob.y-N.me.y,d2=dx*dx+dy*dy;
   if(d2<distSq){nearest=mob;distSq=d2}
  }
  if(nearest)A()?.play('goblinStep',{x:nearest.x,y:nearest.y,
   listenerX:N.me.x,listenerY:N.me.y,gain:.38});
 }
 g.setTransform(dpr,0,0,dpr,0,0);drawRuleNight(g,r.width,r.height,zoom,me,now);
 refreshArenaMap(now);tickArenaRevive(now);drawArenaDirections(g,r.width,r.height,zoom,me);sessionHud(now);refreshMagicHud(now);
 // Avoid updating live DOM HUD sixty times per second on mid-range phones.
 if(now-(N.statsAt||0)>=320){
  N.statsAt=now;
  const stats=el('ns140Stats');stats.title=N.solo?
   ('VERZIJA V'+NS140_RELEASE+' | FPS '+N.fps+' | SOLO · GOBLINI '+N.soloMobs.filter(m=>m.hp>0).length+' | VIDLJIVO '+N.visibleMobs+' | NIVO '+(N.me?.level||1)+' · EXP '+Math.floor(N.me?.xp||0)+ '/'+(N.me?.xpNeed||160)):
   ('VERZIJA V'+NS140_RELEASE+' | FPS '+N.fps+' | '+Math.round(N.ping)+'ms | GOBLINI '+N.mpMobs.length+'/'+N.hordeTotal+
    ' | VIDLJIVO '+N.visibleMobs+(LAB_SERVER_BUILD>=168?' | NIVO '+(N.me?.level||1)+' · EXP '+Math.floor(N.me?.xp||0):'')+' | CPU '+N.serverMs+'ms'+(netHealth==='ok'?'':netHealth==='unstable'?' | NESTABILNA VEZA':' | SINHRONIZACIJA…'));
   const compact='V'+NS140_RELEASE+' · FPS '+N.fps+(N.solo?'':' · '+Math.round(N.ping)+'ms'+(netHealth==='ok'?'':' !'));if(stats.textContent!==compact)stats.textContent=compact;
 }
 renderCostSum+=performance.now()-frameStart;renderCostCount++;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)ns264PersistSolo(true)});
 window.addEventListener('pagehide',()=>ns264PersistSolo(true));
 ns265AttachMpMenu();
 window.NS140_ARENA={startHost,startSolo,acceptOffer,frame,stop,
 savedMpRuns:ns265SavedMpRuns,resumeMpRun:ns265ResumeMp,inviteMp:ns265InviteMp,acceptMpInvite:ns265AcceptMpInvite,saveExitVote(yes=true){if(!N.solo&&N.ws?.readyState===1){N.ws.send(JSON.stringify({t:'saveExitVote',yes:!!yes}));return true}return false},
 savedSolo:ns263SavedSolo,resumeSolo:ns263ResumeSolo,
 voicePosition(id){if(!['running','waiting','reconnecting','ended'].includes(N.phase))return null;
  const p=id===N.id?N.me:N.players.get(id);return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;
 },get errorCode(){return N.errorCode},get active(){return N.phase==='running'},get solo(){return N.phase==='running'&&N.solo===true},
 get busy(){return N.phase!=='idle'},get stabilityDiagnostics(){return {phase:N.phase, fps:N.fps||null, jitterMs:N.arrivalJitter??null, interpolationDelayMs:(N.interpolationTicks||3)*1000/30, renderDpr:RENDER_Q.dpr,cosmeticFxLevel:RENDER_Q.fxLevel,characterQualityLocked:true, frameP95Ms:RENDER_Q.p95Ms, meanFrameCostMs:RENDER_Q.frameCostMs, qualityChanges:RENDER_Q.changes, rttMs:N.diagRtt??null, snapshots:N.diagSnapshots||0, avgSnapshotChars:N.diagSnapshots?Math.round(N.diagChars/N.diagSnapshots):null, snapshotAgeMs:N.lastState?Math.max(0,Math.round(performance.now()-N.lastState)):null,networkHealth:N.solo?'solo':arenaNetHealth(N.lastState?Math.max(0,performance.now()-N.lastState):0,N.diagRtt,N.arrivalJitter||0),missedSnapshots:N.netMissing||0,serverSkippedSnapshots:N.netServerSkipped??null,automaticResyncs:N.netCorrections||0,watchdogReconnects:N.netRecoveries||0,checkpointErrors:N.checkpointErrors??null,memory:arenaMemoryStats(),visualQualityFixed:true, reconnectAttempts:N.retry, connected:[...N.presence.values()].filter(p=>p==='online'||p==='paused').length, serverBuild:LAB_SERVER_BUILD||null,error:N.errorCode||null,voiceConnected:!!window.NS159_VOICE?.connected}},get diagnostics(){return {magicSupported:N.solo||magicSupported,magicMana:N.solo?N.me?.spellMana:spellView?.[0]/10,magicCooldown:N.solo&&N.me?arenaSpellState(N.me,N.soloTick)[2]:spellView?.[2],phase:N.phase,mode:N.solo?'solo':'multiplayer',paused:N.paused,globalPaused:LAB_PAUSE.paused,labSupported:LAB_SUPPORTED,soloWave:N.soloWave,labEnabled:LAB.enabled,labCustomCount:LAB.customCount,labAllies:LAB.allies.length,labProps:LAB.props.length,seq:N.seq,ack:N.ack,correction:N.correction,fps:N.fps,ping:N.ping,serverMs:N.serverMs,soloMobCount:N.soloMobs.filter(m=>m.hp>0).length,soloBossCount:N.soloMobs.filter(m=>m.kind==='troll'&&m.hp>0).length,soloBossHp:N.soloMobs.find(m=>m.kind==='troll')?.hp||0,soloGoblinHp:N.soloMobs.map(m=>m.hp),soloMobsPos:N.soloMobs.map(m=>[m.x,m.y]),mobBufferSize:N.mobHistory.length,mobRenderTick:N.mobRenderTick,crowdFields:N.soloCrowd?.cachedFields||0,soloKills:N.soloKills,soloHp:N.solo?N.me?.hp:null,
 joystickActive:N.stick.ptr!==null,stickX:N.stick.x,stickY:N.stick.y,autoAttack:true,
 treeColliderCount:N.world.obstacles.filter(o=>o.kind==='tree').length,
 rockColliderCount:N.world.obstacles.filter(o=>o.kind==='rock').length,menuVisible:!el('ns158Menu')?.hidden,
 worldWidth:N.world.w,worldHeight:N.world.h,runLevel:N.me?.level||1,runXp:N.me?.xp||0,runXpNeed:N.me?.xpNeed||160,runXpCollected:N.me?.xpCollected||0,xpCrystals:(N.solo?N.soloDrops:N.drops).length,
  playerX:N.me?.x,playerY:N.me?.y,walking:!!N.me?.motion?.walking,
 facing:N.me?.motion?.side||1,attackAngle:N.me?.attackAngle??null}}};
window.dispatchEvent?.(new Event('ns263-solo-saved'));
})();

/* Lazy development handoff entry point, main menu only; no per-frame work. */
(function(){const home=document.getElementById('home');if(!home||document.getElementById('nsDevLogOpen'))return;const release=document.querySelector('meta[name="ns-release"]')?.content;if(/^\d+$/.test(release||''))document.title='Night Watch v'+release+' — Noćna Straža';const b=document.createElement('button');b.id='nsDevLogOpen';b.type='button';b.textContent='⌕ DEVELOPMENT LOG / RAZVOJ IGRE';b.style.cssText='font-size:11px;min-height:28px;padding:4px 8px;margin:4px auto 0;display:block;max-width:100%';const version=document.getElementById('ns102MenuVersion');if(version&&home.contains(version))version.insertAdjacentElement('afterend',b);else home.append(b);const report=document.createElement('button');report.type='button';report.textContent='IZVEZI DIJAGNOSTIKU / DIAGNOSTICS';report.style.cssText=b.style.cssText;report.onclick=()=>{const data=window.NS179_DIAGNOSTICS?.localReport?.();if(!data){report.textContent='DIJAGNOSTIKA NIJE DOSTUPNA';return}const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='Nocna_Straza_Diagnostics_V'+(release||'200')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)};b.insertAdjacentElement('afterend',report);let loading=false;b.onclick=()=>{if(window.NS_DEVLOG){window.NS_DEVLOG.open();return}if(loading)return;loading=true;b.disabled=true;const s=document.createElement('script');s.src='./v199-development-log.js?v=208';s.onload=()=>{loading=false;b.disabled=false;window.NS_DEVLOG?.open()};s.onerror=()=>{loading=false;b.disabled=false;b.textContent='RAZVOJ IGRE · POKUŠAJ PONOVO';s.remove()};document.head.append(s)}})();
