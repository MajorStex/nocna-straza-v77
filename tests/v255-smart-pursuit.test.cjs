'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('public/index.html','utf8');
const src=fs.readFileSync('public/v140-net-mode.js','utf8');
new vm.Script(src);
const release=Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]);
assert(release>=255,'HTML release must be V255 or newer');
assert(html.includes('v140-net-mode.js?v='+release+'&amp;release='+release),'mobile APK must invalidate Arena script cache for the loaded release');
assert(src.includes("pursuit:!LAB.enabled&&!N.expedition?.id&&N.rule?.mode==='normal'&&!N.explore?.invalid"),'normal outdoors only');
const a=src.indexOf('function createArenaCrowdSteering(world,move){'),b=src.indexOf('\n}\n\nconst N=',a);
assert(a>0&&b>a,'shared steering function embedded in SOLO');
const create=new Function('return ('+src.slice(a,b+2)+')')();
const world={w:4200,h:4200,r:14,speed:156,obstacles:[]};
const f=create(world,(m,x,y,dt)=>{m.x+=x*world.speed*dt;m.y+=y*world.speed*dt});
const p={id:'p1',x:1100,y:1400,hp:100,online:true};
const mobs=Array.from({length:30},(_,i)=>({id:i+1,kind:i===2?'troll':'goblin',hp:50,x:p.x-225-(i%3)*11,y:p.y+(i%5-2)*27,moveSpeed:99,bodyRadius:14}));
const players=new Map([[p.id,p]]),count=mobs.length;
for(let sec=0;sec<=12;sec++){
 p.x+=84;
 for(const m of mobs){m.x=p.x-225-(m.id%3)*11;m.y=p.y+(m.id%5-2)*27}
 f.step(mobs,players,sec*30,{pursuit:true});
}
assert(f.pursuitDebug[0].seconds>=10,'SOLO detects lengthy unproductive pursuit');
const left=mobs.find(m=>m.id===17),right=mobs.find(m=>m.id===18);
assert(left.vy*right.vy<0,'SOLO flankers separate to opposite sides');
assert.equal(mobs.length,count,'no new spawns');
f.step(mobs,players,420,{pursuit:false});
assert.deepEqual(f.pursuitDebug,[],'other modes do not maintain escalation');
assert.equal(mobs.length,count,'no XP or population inflation');
console.log('V255 SOLO SMART PURSUIT PASS',{players:1,mobs:count,noSpawns:true});
