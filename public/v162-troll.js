/* Noćna Straža V162 — new-world boss art and matching spawn thumbnails.
 * Cached 8-frame tiny canvas atlas, 1 boss per instance, zero image downloads.
 * Never imports any legacy monster or animated HTML elements.
 */
(()=>{
 'use strict';
 if(window.NS162_TROLL)return;
 const FW=116,FH=136,STEPS=16,FRAMES=STEPS+1,TAU=Math.PI*2;
 // A single 1.07 MiB cached atlas replaces per-frame vector path rendering.
 // Distance/gait is authored by the SAME 30 Hz authoritative movement simulation
 // for SOLO and MP; no frame-rate animation clock or additional network fields.
 const gaitTrack=new WeakMap();
 let atlas=null;
 function frameFor(gait,moving){
  if(!moving||!Number.isFinite(gait))return 0;
  const part=((gait/10)%1+1)%1; // 90 world units per full left/right cycle
  return 1+Math.min(STEPS-1,Math.floor(part*STEPS));
 }
 function leg(g,side,phase,walking,bob){
  const hipX=side*18,offset=side===1?Math.PI:0;
  const cycle=((phase+offset)/TAU)%1;
  // The planted foot travels behind the body for 60% of a stride;
  // the opposite foot lifts during its short return swing.
  const stance=cycle<.60,t=stance?cycle/.60:(cycle-.60)/.40;
  const travel=walking*(stance?1-2*t:-1+2*t);
  const lift=walking*(stance?0:Math.sin(t*Math.PI));
  const kneeX=hipX+side*(4+2*lift)+travel*2.2,kneeY=-21+bob*.36-3.2*lift;
  const footX=hipX+side*4+travel*3.2,footY=-5-travel*7.7-lift*10.5;
  g.strokeStyle=side>0?'#314b38':'#3d5d45';g.lineWidth=13;g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(hipX,-39+bob);g.lineTo(kneeX,kneeY);g.lineTo(footX,footY);g.stroke();
  // Knee armor + shaded shin provide a readable actual knee bend, not two sticks.
  g.fillStyle=side>0?'#5d765d':'#748b67';g.beginPath();g.ellipse(kneeX,kneeY,8,6,0,0,TAU);g.fill();
  g.strokeStyle='#75906c';g.lineWidth=2.4;g.beginPath();g.moveTo(kneeX+side*2,kneeY+4);g.lineTo(footX+side*2,footY-3);g.stroke();
  g.fillStyle=side>0?'#233629':'#2b4030';g.beginPath();g.ellipse(footX+side*1.5,footY+2,13,5.6,-side*.08,0,TAU);g.fill();
  g.fillStyle='#899478';g.fillRect(footX-8,footY,16,2);
 }
 function trollSprite(g,step=-1){
  const walking=step>=0?1:0,phase=walking?step/STEPS*TAU:0;
  const bob=walking*(1-Math.cos(2*phase))*1.45,sway=walking*Math.sin(phase)*1.9;
  g.save();g.translate(58,111);
  // Ground stays put during torso weight transfer; legs alternate in actual stance.
  g.fillStyle='#14241cae';g.beginPath();g.ellipse(0,4,38,12,0,0,TAU);g.fill();
  leg(g,1,phase,walking,bob);leg(g,-1,phase,walking,bob);
  g.save();g.translate(sway,bob);
  // A heavy pelvis and moss-green cuirass follow the planted leg.
  g.fillStyle='#2a4234';g.beginPath();g.ellipse(0,-41,28,14,0,0,TAU);g.fill();
  g.fillStyle='#345847';g.beginPath();g.moveTo(-34,-78);g.quadraticCurveTo(-49,-60,-35,-33);
  g.quadraticCurveTo(0,-18,35,-33);g.quadraticCurveTo(48,-62,33,-78);g.closePath();g.fill();
  g.fillStyle='#62866a';g.beginPath();g.ellipse(0,-65,31,25,0,0,TAU);g.fill();
  g.fillStyle='#3c4a35';g.fillRect(-27,-44,54,9);g.fillStyle='#c6a16b';g.fillRect(-4,-46,8,12);
  // Each arm counter-swings opposite its same-side leg; the club arm is heavier.
  for(const side of [-1,1]){
   const legSwing=Math.sin(phase+(side>0?Math.PI:0))*walking;
   const armSwing=-legSwing*(side>0?.72:1);
   const shoulderX=side*32,elbowX=side*40+armSwing*4,elbowY=-47-armSwing*5;
   const handX=side*45+armSwing*6,handY=-32-armSwing*11;
   g.strokeStyle=side>0?'#466a54':'#547c63';g.lineWidth=15;g.lineCap='round';
   g.beginPath();g.moveTo(shoulderX,-72);g.lineTo(elbowX,elbowY);g.lineTo(handX,handY);g.stroke();
   g.fillStyle='#7d9777';g.beginPath();g.ellipse(elbowX,elbowY,7,6,0,0,TAU);g.fill();
   if(side>0){
    g.save();g.translate(handX,handY);g.rotate(armSwing*.12);
    g.fillStyle='#806343';g.fillRect(-5,-22,10,34);
    g.fillStyle='#5f6254';g.beginPath();g.moveTo(-15,-39);g.lineTo(12,-43);g.lineTo(19,-20);g.lineTo(-12,-15);g.closePath();g.fill();
    g.strokeStyle='#aeb39b';g.lineWidth=2;g.beginPath();g.moveTo(-8,-35);g.lineTo(7,-38);g.stroke();g.restore();
   }
  }
  // The head follows the torso with a slight delayed counter-sway.
  g.save();g.translate(walking*Math.sin(phase-.38)*.8,0);
  g.fillStyle='#466855';g.beginPath();g.ellipse(0,-93,30,27,0,0,TAU);g.fill();
  g.fillStyle='#668a6b';g.beginPath();g.ellipse(0,-100,25,14,0,0,TAU);g.fill();
  g.fillStyle='#334d43';g.beginPath();g.moveTo(-31,-106);g.lineTo(-36,-129);g.lineTo(-14,-115);g.moveTo(31,-106);g.lineTo(37,-129);g.lineTo(14,-115);g.fill();
  g.fillStyle='#2a382f';g.fillRect(-22,-102,44,8);
  g.fillStyle='#e0bd68';g.fillRect(-17,-100,10,4);g.fillRect(7,-100,10,4);
  g.fillStyle='#2b342a';g.fillRect(-11,-80,23,8);
  g.fillStyle='#e0d6af';g.beginPath();g.moveTo(-16,-82);g.lineTo(-12,-69);g.lineTo(-8,-82);g.moveTo(16,-82);g.lineTo(12,-69);g.lineTo(8,-82);g.fill();
  g.restore();g.restore();g.restore();
 }
 function prewarm(){
  if(atlas||!document.createElement)return;
  const canvas=document.createElement('canvas');canvas.width=FW*FRAMES;canvas.height=FH;
  const g=canvas.getContext('2d');if(!g)return;
  // Frame zero is idle; frames 1..16 are a full two-foot locomotion cycle.
  for(let i=0;i<FRAMES;i++){g.save();g.translate(FW*i,0);trollSprite(g,i===0?-1:i-1);g.restore()}
  atlas=canvas;
 }
 function poseFor(m,now,x,y){
  const gait=Number.isFinite(m.heavyRenderGait)?m.heavyRenderGait:m.heavyGait;
  let state=gaitTrack.get(m);
  if(!state){state={gait:Number.isFinite(gait)?gait:null,x,y,distance:0,moveUntil:0};gaitTrack.set(m,state)}
  if(Number.isFinite(gait)){
   // Read the server/solo authoritative distance, not render frame cadence.
   // Small reverse corrections and teleport/rejoin reset cleanly, never run the feet.
   const diff=state.gait===null?0:gait-state.gait;
   if(diff>.006&&diff<8)state.moveUntil=now+115;
   else if(diff<-.5||diff>8)state.moveUntil=0;
   state.gait=gait;
   return frameFor(gait,state.moveUntil>now);
  }
  // Compatibility with older game snapshots without the trailing gait field.
  const traveled=Math.hypot(x-state.x,y-state.y);
  if(traveled>.14&&traveled<32){state.distance+=traveled;state.moveUntil=now+115}
  state.x=x;state.y=y;
  return frameFor(state.distance/9,state.moveUntil>now);
 }
 function drawOne(g,m,options={}){
  if(m.hp<=0)return;
  const {now=0,tick=0,visible}=options,alpha=Number.isFinite(options.alpha)?Math.max(0,Math.min(1,options.alpha)):1;
  // SOLO and multiplayer use their existing visual interpolation without
  // changing any hitbox, authoritative movement, attack tick or snapshot.
  const x=options.solo?(m.prevX??m.x)+(m.x-(m.prevX??m.x))*alpha:m.x;
  const y=options.solo?(m.prevY??m.y)+(m.y-(m.prevY??m.y))*alpha:m.y;
  if(visible&&(x<visible.left-75||x>visible.right+75||y<visible.top-145||y>visible.bottom+35))return;
  prewarm();
  const pose=poseFor(m,now,x,y),attacked=tick-(m.attackTick??-100),attack=attacked>=0&&attacked<11;
  g.save();g.translate(Math.round(x),Math.round(y));
  if(atlas)g.drawImage(atlas,pose*FW,0,FW,FH,-FW/2,-FH+18,FW,FH);
  else{g.translate(-58,-118);trollSprite(g,pose?pose-1:-1)}
  if(attack){g.strokeStyle='#ecbe64';g.lineWidth=4;g.beginPath();g.arc(35,-56,25,-1,1.1);g.stroke()}
  const wounded=tick-(m.hitTick??-100);
  if(wounded>=0&&wounded<5){g.globalAlpha=.24;g.fillStyle='#fff6ad';g.fillRect(-32,-104,64,70)}
  const ratio=Math.max(0,Math.min(1,m.hp/(m.maxHp||900)));
  g.fillStyle='#132b22';g.fillRect(-43,-129,86,8);
  g.fillStyle='#d78b57';g.fillRect(-42,-128,84*ratio,6);
  g.strokeStyle='#f2d2a0';g.lineWidth=1;g.strokeRect(-43,-129,86,8);
  g.fillStyle='#ffe6ad';g.font='bold 10px system-ui';g.textAlign='center';
  g.fillText('BOSS TROL',0,-136);g.restore();
 }
 function drawIcon(canvas,kind){
  const ctx=canvas?.getContext?.('2d');if(!ctx)return;
  const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#142b26';ctx.fillRect(0,0,w,h);
  if(kind==='troll'){
   prewarm();
   if(atlas)ctx.drawImage(atlas,0,0,FW,FH,3,0,w-6,h-1);
   else{ctx.save();ctx.scale(w/FW,h/FH);trollSprite(ctx,0);ctx.restore()}
  }else{
   // Goblin preview echoes the existing V154 goblin's helmet, boots and eyes.
   ctx.fillStyle='#1c3427';ctx.beginPath();ctx.ellipse(w/2,h*.82,w*.32,h*.08,0,0,7);ctx.fill();
   ctx.fillStyle='#5b8c55';ctx.beginPath();ctx.moveTo(w*.3,h*.42);ctx.lineTo(w*.1,h*.24);
   ctx.lineTo(w*.24,h*.64);ctx.quadraticCurveTo(w*.5,h*.9,w*.75,h*.64);
   ctx.lineTo(w*.9,h*.24);ctx.lineTo(w*.7,h*.42);ctx.closePath();ctx.fill();
   ctx.fillStyle='#414f3d';ctx.fillRect(w*.2,h*.23,w*.6,h*.14);
   ctx.fillStyle='#e6b85d';ctx.fillRect(w*.3,h*.48,w*.12,h*.075);
   ctx.fillRect(w*.59,h*.48,w*.12,h*.075);
   ctx.fillStyle='#769465';ctx.fillRect(w*.3,h*.77,w*.12,h*.12);ctx.fillRect(w*.57,h*.77,w*.12,h*.12);
  }
 }
 window.NS162_TROLL={drawOne,drawIcon,prewarm,frameFor,get ready(){return !!atlas}};
})();
