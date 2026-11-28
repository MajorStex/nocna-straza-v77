/* Noćna straža V266 — original hand-drawn procedural Temple crypt.
 * Based on the V105 maze/sentinel composition; no old artwork or downloaded
 * textures. All poses, runes and walls are cached canvas tiles. Authoritative
 * server gait/tick determines the same awakening animation on every client.
 */
(()=>{
 'use strict';
 if(window.NS266_TEMPLE)return;
 const TAU=Math.PI*2,FW=64,FH=92,FRAMES=9,FORMS=4,art={walls:[],decor:new Map(),floor:[]},motion=new WeakMap();
 const colors=[['#879e92','#445e58','#b0c1a4'],['#9c9d87','#535e59','#d7c18c'],['#749aa2','#3d5c68','#c8e4d1'],['#91a18a','#516650','#debf85']];
 let guards=null;
 function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function stroke(g,x,y,x2,y2,color,width){g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()}
 function body(g,variant,frame){
  const [armor,shadow,accent]=colors[variant],walk=frame>0,phase=walk?(frame-1)/8*TAU:0;
  const sway=walk?Math.sin(phase)*2.2:0,bob=walk?Math.abs(Math.sin(phase))*1.3:0;
  g.save();g.translate(FW/2,FH-8);
  g.fillStyle='#091a1e91';g.beginPath();g.ellipse(0,1,18,5.5,0,0,TAU);g.fill();
  for(const side of [-1,1]){
   const stride=walk?Math.sin(phase+(side>0?Math.PI:0)):0;
   const kneeX=side*9+stride*3,kneeY=-19-bob;
   const footX=side*10+stride*7,footY=-4-Math.max(0,stride)*6;
   stroke(g,side*9,-32,kneeX,kneeY,shadow,8);
   stroke(g,kneeX,kneeY,footX,footY,armor,6.5);
   g.fillStyle=shadow;g.fillRect(footX-6,footY-2,12,5);
  }
  g.save();g.translate(sway,bob);
  g.fillStyle=shadow;g.fillRect(-16,-56,32,30);
  g.fillStyle=armor;g.beginPath();g.moveTo(-17,-55);g.lineTo(0,-61);g.lineTo(17,-55);g.lineTo(14,-30);g.lineTo(-14,-30);g.closePath();g.fill();
  g.fillStyle=accent;g.fillRect(-3,-54,6,17);
  g.strokeStyle=accent;g.lineWidth=1.7;g.strokeRect(-12,-52,24,19);
  for(const side of [-1,1]){
   const armSwing=walk?-Math.sin(phase+(side>0?Math.PI:0)):0;
   stroke(g,side*17,-52,side*22+armSwing*5,-33+armSwing*7,shadow,9);
   stroke(g,side*22+armSwing*5,-33+armSwing*7,side*23+armSwing*8,-24+armSwing*10,armor,7);
   if(side>0&&variant===2){stroke(g,side*22+armSwing*5,-24+armSwing*10,side*26+armSwing*6,-62+armSwing*6,accent,3);}
  }
  g.fillStyle=shadow;g.beginPath();g.ellipse(0,-67,14.5,13,0,0,TAU);g.fill();
  g.fillStyle=armor;g.fillRect(-12,-73,24,14);
  g.fillStyle='#1b3034';g.fillRect(-10,-66,20,6);
  g.fillStyle=accent;g.fillRect(-8,-64,5,3);g.fillRect(3,-64,5,3);
  if(variant===1){g.fillStyle='#cfc8ad';g.fillRect(-10,-59,4,5);g.fillRect(6,-59,4,5)}
  if(variant===3){stroke(g,-18,-53,-24,-60,accent,3);stroke(g,18,-53,24,-60,accent,3)}
  g.restore();g.restore();
 }
 function prewarm(){
  if(guards)return;
  guards=canvas(FW*FRAMES,FH*FORMS);const g=guards.getContext('2d');
  if(!g){guards=null;return}
  for(let variant=0;variant<FORMS;variant++)for(let frame=0;frame<FRAMES;frame++){
   g.save();g.translate(frame*FW,variant*FH);body(g,variant,frame);g.restore();
  }
 }
 function sprite(g,variant,frame,x,y){
  prewarm();
  if(!guards)return;
  g.drawImage(guards,frame*FW,variant*FH,FW,FH,Math.round(x)-FW/2,Math.round(y)-FH+8,FW,FH);
 }
 function guardianPose(g,m,opt={}){
  if(!m||m.hp<=0)return;
  const {tick=0,coreTick=0,now=0,visible}=opt,x=m.x,y=m.y;
  if(visible&&(x<visible.left-45||x>visible.right+45||y<visible.top-95||y>visible.bottom+32))return;
  const variant=(m.id-300)%FORMS;
  const wake=coreTick+24+(m.id-300)*10;
  const stand=coreTick>0?Math.max(0,Math.min(1,(tick-(wake-20))/20)):0;
  if(m.labFrozen||stand<1){
   g.save();g.translate(x,y);
   g.globalAlpha=.55+.45*stand;
   g.rotate(-Math.PI*(1-stand)/2);
   sprite(g,variant,0,0,7);
   g.restore();
   return;
  }
  const gait=Number.isFinite(m.heavyRenderGait)?m.heavyRenderGait:m.heavyGait;
  let state=motion.get(m);
  if(!state){state={gait:Number.isFinite(gait)?gait:null,until:0,x,y};motion.set(m,state)}
  if(Number.isFinite(gait)){
   const delta=state.gait===null?0:gait-state.gait;
   if(delta>.008&&delta<7)state.until=now+110;
   if(delta<-.5||delta>7)state.until=0;
   state.gait=gait;
  }else{
   const d=Math.hypot(x-state.x,y-state.y);if(d>.2&&d<30)state.until=now+110;
   state.x=x;state.y=y;
  }
  const frame=state.until>now?1+(Math.floor(((((Number.isFinite(gait)?gait:0)/7)%1)+1)%1*8))%8:0;
  sprite(g,variant,frame,x,y);
  if(tick-(m.hitTick??-100)<5){g.save();g.globalAlpha=.22;g.fillStyle='#e9ffcb';g.fillRect(x-19,y-74,38,60);g.restore()}
 }
 function sleeper(g,m,visible,coreTick=0,tick=0){
  const {x,y}=m;if(visible&&(x<visible.left-55||x>visible.right+55||y<visible.top-55||y>visible.bottom+55))return;
  const wake=coreTick+24+(m.id-300)*10;
  const rise=coreTick>0?Math.max(0,Math.min(1,(tick-(wake-20))/20)):0;
  g.save();g.translate(x,y);g.rotate(-Math.PI*(1-rise)/2);g.globalAlpha=.65+.35*rise;
  sprite(g,(m.id-300)%FORMS,0,0,5);
  g.restore();
 }
 function makeWall(vertical,variant){
  const w=vertical?27:114,h=vertical?114:27,c=canvas(w,h),g=c.getContext('2d');if(!g)return c;
  g.fillStyle='#081e23';g.fillRect(0,0,w,h);
  g.fillStyle=variant===0?'#334e50':variant===1?'#465e5a':'#3b5557';g.fillRect(2,2,w-4,h-4);
  const count=3;
  for(let i=0;i<count;i++){
   const pos=i*(vertical?h:w)/count;
   const x=vertical?4:pos+2,y=vertical?pos+2:4,bw=vertical?w-8:w/count-4,bh=vertical?h/count-4:h-8;
   g.fillStyle=i%2===0?'#5f7874':'#526967';g.fillRect(x+1,y+1,bw-2,bh-2);
   g.strokeStyle='#82988a';g.lineWidth=1;g.strokeRect(x+2,y+2,bw-4,bh-4);
   g.fillStyle='#224941';g.fillRect(x+4,y+bh-5,Math.max(2,bw/2),2);
   if((i+variant)%3===0){stroke(g,x+5,y+bh*.5,x+bw-5,y+bh*.5,'#8da98d',1.5)}
  }
  return c;
 }
 function wall(g,o,visible){
  if(visible&&(o.x>visible.right+4||o.x+o.w<visible.left-4||o.y>visible.bottom+4||o.y+o.h<visible.top-4))return;
  const vertical=o.h>o.w,variant=Math.abs(Math.floor((o.x*.3+o.y*.7)/108))%3;
  const index=(vertical?0:3)+variant;
  if(!art.walls[index])art.walls[index]=makeWall(vertical,variant);
  g.drawImage(art.walls[index],o.x-2,o.y-2,o.w+4,o.h+4);
 }
 function makeDecor(kind){
  const c=canvas(74,84),g=c.getContext('2d');if(!g)return c;
  g.translate(37,45);
  const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const gem=(x,y,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x,y-15);g.lineTo(x+9,y);g.lineTo(x,y+17);g.lineTo(x-9,y);g.closePath();g.fill()};
  if(kind==='coffin'){box(-22,-28,44,56,'#465b59');box(-17,-23,34,46,'#202f34');box(-3,-18,6,35,'#8ca08d');}
  else if(kind==='obelisk'||kind==='runePillar'){box(-14,-35,28,62,'#344c53');box(-10,-31,20,52,'#657e75');gem(0,-5,'#a6e2b1')}
  else if(kind==='brokenKnight'){box(-13,-21,26,30,'#516c65');box(-15,12,12,15,'#7b8f81');box(3,10,13,12,'#5e736d');box(-9,-36,20,13,'#9ba896')}
  else if(kind==='altar'||kind==='arch'){box(-30,-18,60,15,'#4d6864');box(-25,-5,50,26,'#647875');gem(0,3,'#97d8ac')}
  else if(kind==='torch'||kind==='braziers'){box(-10,3,20,28,'#46514b');g.fillStyle='#efbe72';g.beginPath();g.ellipse(0,-4,8,16,0,0,TAU);g.fill()}
  else if(kind==='shards'||kind==='crown'){for(let i=-1;i<=1;i++)gem(i*16,i*5,'#7ac5a2')}
  else if(kind==='chains'){for(let i=-1;i<=1;i+=2){stroke(g,i*14,-32,i*14,25,'#82928b',3);for(let j=0;j<5;j++){g.strokeStyle='#b4baab';g.strokeRect(i*14-3,-26+j*10,6,7)}}}
  else if(kind==='bones'){for(let j=0;j<4;j++)stroke(g,-25+j*13,-17+j*4,12+j*5,20-j*4,'#b8b7a3',5)}
  else if(kind==='glyph'){box(-23,-25,46,50,'#374f57');for(let j=0;j<5;j++)stroke(g,-16,-19+j*9,17,-19+j*9,'#93bdab',2)}
  else if(kind==='watcher'){g.fillStyle='#4c6567';g.beginPath();g.ellipse(0,0,29,16,0,0,TAU);g.fill();gem(0,0,'#a7eeb7')}
  return c;
 }
 function decor(g,d,visible){
  const x=d.x,y=d.y;if(visible&&(x<visible.left-52||x>visible.right+52||y<visible.top-60||y>visible.bottom+60))return;
  let c=art.decor.get(d.kind);
  if(!c){c=makeDecor(d.kind);art.decor.set(d.kind,c)}
  g.drawImage(c,Math.round(x)-37,Math.round(y)-43);
 }
 function floor(g,visible){
  if(!art.floor[0]){
   for(let j=0;j<2;j++){
    const c=canvas(108,108),t=c.getContext('2d');if(!t)return;
    t.fillStyle=j?'#172a30':'#192f34';t.fillRect(0,0,108,108);
    t.strokeStyle='#3a5c5b';t.lineWidth=1;t.strokeRect(4,4,100,100);
    for(let k=0;k<4;k++){t.strokeStyle='#466e6550';t.strokeRect(13+k*20,10+(k%2)*20,17,12)}
    art.floor.push(c);
   }
  }
  const minX=Math.max(0,Math.floor(visible.left/108)),maxX=Math.min(17,Math.ceil(visible.right/108));
  const minY=Math.max(0,Math.floor(visible.top/108)),maxY=Math.min(13,Math.ceil(visible.bottom/108));
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++)
   g.drawImage(art.floor[(x*11+y*7)&1],x*108,y*108);
 }
 window.NS266_TEMPLE={floor,wall,decor,sleeper,guardianPose,prewarm,get cachedTiles(){return art.decor.size+art.walls.filter(Boolean).length+art.floor.length+(guards?1:0)}};
})();
