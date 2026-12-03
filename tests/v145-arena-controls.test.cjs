'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright-core');
const html=fs.readFileSync(path.resolve(__dirname,'../public/index.html'),'utf8');
const source=fs.readFileSync(path.resolve(__dirname,'../public/v140-net-mode.js'),'utf8');
assert.match(html,/<title>Night Watch v(?:16[6-9]|1[7-9][0-9]|[2-9][0-9]{2}) — Noćna Straža<\/title>/);
assert.match(html,/v140-net-mode\.js\?v=(?:16[8-9]|1[7-9][0-9]|[2-9][0-9]{2})(?:[&"'])/);
assert.match(source,/const resetStick=\(\)=>/);
assert.match(source,/canvas\.addEventListener\('pointerdown'/);
assert.match(source,/pad\.style\.left=e\.clientX\+'px'/);
assert.match(source,/pad\.style\.top=e\.clientY\+'px'/);
assert.match(source,/canvas\.setPointerCapture\(e\.pointerId\)/);
assert.match(source,/function updateHeroMotion\(p,dt\)/);
assert.match(source,/walking:motion\.walking/);
assert.doesNotMatch(source,/frame:now\/110,walking:true,visualSide:1/);
assert.match(source,/me\.attackAngle=Math\.atan2\(target\.y-me\.y,target\.x-me\.x\)/);
assert.match(source,/function drawTargetedSlash\(g,p,m,age\)/);
assert.match(source,/function swordAge\(p,now\)/);
assert.match(source,/attackT:age>=0&&age<=9/);
assert.match(html,/attackT:Math\.max\(0,Math\.min\(\.30,Number\(options\.attackT\)\|\|0\)\)/);
assert.match(source,/g\.arc\(0,0,53,from,to\)/);
assert.doesNotMatch(source,/g\.arc\(p\.x,p\.y,54,-\.8,\.7\)/);
assert.doesNotMatch(source,/coopXP|awardMP/);
const pointer=source.match(/\/\/ BEGIN V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT[\s\S]*?\/\/ END V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT/)?.[0]||'';
const timerWrite="localStorage.setItem('ns268ShowTimer',arenaTimerVisible()?'0':'1')";assert(source.includes(timerWrite));
assert.equal((source.replace(pointer,'').replace(timerWrite,'').match(/localStorage\.setItem\(/g)||[]).length,2,'only the two established solo checkpoint writers may save outside MP pointer helpers');
if(pointer){
 assert.equal((pointer.match(/localStorage\.setItem\(/g)||[]).length,2,'only MP index and tombstone may write');
 assert.match(pointer,/localStorage\.setItem\(key,JSON\.stringify\(row\)\)/);
 assert.match(pointer,/localStorage\.setItem\(key,JSON\.stringify\(\{\.\.\.old,active:false,savedAt:Date\.now\(\)\}\)\)/);
 assert.match(pointer,/row\.account===account/);
}
for(const name of ['ns263PersistSolo','ns264PersistSolo']){
 const start=source.indexOf('function '+name+'('),end=source.indexOf('\n function ',start+10),writer=source.slice(start,end<0?undefined:end);
 assert(start>=0);assert.match(writer,/if\(!N\.solo/);assert.match(writer,/LAB\.enabled/);
 assert.match(writer,/rewardProfile/);assert.match(writer,/ns263SoloKey\(/);
 assert.equal((writer.match(/localStorage\.setItem\(key,raw\)/g)||[]).length,1);
}
new Function(source);
(async()=>{
 const bin=['/usr/bin/google-chrome','/usr/bin/chromium','/opt/google/chrome/chrome'].find(fs.existsSync);
 assert.ok(bin,'Chrome required for mobile touch test');
 const browser=await chromium.launch({headless:true,executablePath:bin,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [w,h] of [[360,844],[412,844],[832,394]]){
   const page=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;height:100vh"></body></html>');
   await page.evaluate(()=>{
    window.__draws=[];
    window.__NS110_BRIDGE={currentProfileLevel:()=>7,NET:{role:'',phase:'idle'},drawVillageHero:(g,x,y,o)=>{
     window.__draws.push({walking:o.walking,side:o.visualSide,frame:o.frame,attackT:o.attackT,headFacing:o.headFacing});
     g.fillRect(x-5,y-10,10,20);
    }};
   });
   const fixture="window.__v145NearMob=()=>{const m=N.soloMobs[0];m.x=N.me.x+58;m.y=N.me.y;m.prevX=m.animX=m.x;m.prevY=m.animY=m.y;};";
   await page.addScriptTag({content:source.replace('window.NS140_ARENA={startHost',fixture+'\nwindow.NS140_ARENA={startHost')});
   const out=await page.evaluate(()=>{
    const api=window.NS140_ARENA;
    if(!api.startSolo())throw Error('solo arena could not start');
    const canvas=document.getElementById('ns140Canvas');
    const pad=document.getElementById('ns140Pad');
    const ev=(node,name,id,x,y,pointerType='touch')=>node.dispatchEvent(new PointerEvent(name,{
     bubbles:true,cancelable:true,pointerId:id,pointerType,clientX:x,clientY:y,isPrimary:id===21
    }));
    const started={visible:!pad.classList.contains('active'),display:getComputedStyle(pad).display};
    api.frame(1000);api.frame(1017); // idle before player input
    const idle=window.__draws.at(-1);
    const px=Math.round(innerWidth*.29),py=Math.round(innerHeight*.49);
    ev(canvas,'pointerdown',21,px,py);
    const down={active:api.diagnostics.joystickActive,left:pad.style.left,top:pad.style.top,
      display:getComputedStyle(pad).display};
    ev(canvas,'pointermove',21,px+80,py+9);
    const moved={x:api.diagnostics.stickX,y:api.diagnostics.stickY,
      knob:document.getElementById('ns140Knob').style.transform};
    window.__v145NearMob();api.frame(1052);api.frame(1086);
    const walking={x:api.diagnostics.playerX,flag:api.diagnostics.walking,render:window.__draws.at(-1),autoHit:api.diagnostics.soloGoblinHp.some(h=>h<35),auto:api.diagnostics.autoAttack,angle:api.diagnostics.attackAngle,animatedSword:window.__draws.some(x=>x.attackT>0&&Number.isFinite(x.headFacing))};
    ev(canvas,'pointerup',21,px+80,py+9);
    api.frame(1102);
    const release={active:api.diagnostics.joystickActive,flag:api.diagnostics.walking,render:window.__draws.at(-1),
      display:getComputedStyle(pad).display};
    // A second gesture at an unrelated position must anchor a new pad.
    const x2=Math.round(innerWidth*.62),y2=Math.round(innerHeight*.72);
    ev(canvas,'pointerdown',23,x2,y2);
    const respawn={left:pad.style.left,top:pad.style.top,active:api.diagnostics.joystickActive};
    ev(canvas,'pointermove',23,x2-75,y2);
    api.frame(1136);api.frame(1170);
    const left={direction:api.diagnostics.stickX,side:window.__draws.at(-1).side};
    ev(canvas,'pointerup',23,x2-75,y2);
    // Auto-attack is always enabled near goblins; there is NO Attack control.
    const attack={buttonAbsent:!document.getElementById('ns140Hit'),
      automatic:api.diagnostics.autoAttack,
      angle:api.diagnostics.attackAngle};
    // Mouse click cannot start an attack or create the touch joystick.
    ev(canvas,'pointerdown',77,55,240,'mouse');
    const mouse={joystick:api.diagnostics.joystickActive,buttonAbsent:!document.getElementById('ns140Hit')};
    ev(canvas,'pointerup',77,55,240,'mouse');
    api.stop();
    const stopped={active:api.diagnostics.joystickActive,padVisible:pad.classList.contains('active')};
    return {started,idle,down,moved,walking,release,respawn,left,attack,mouse,stopped,draws:window.__draws.length};
   });
   console.log('V145_ARENA_TOUCH',w,h,JSON.stringify(out));
   assert.equal(out.started.display,'none','no fixed joystick at idle');
   assert.equal(out.idle.walking,false,'hero must NOT animate walking while idle');
   assert.equal(out.down.active,true,'touch must activate pad');
   assert.equal(out.down.left,Math.round(w*.29)+'px','pad starts at touch location');
   assert.equal(out.down.top,Math.round(h*.49)+'px','pad y follows touch');
   assert.notEqual(out.down.display,'none','active pad visible');
   assert.ok(out.moved.x>.85&&Math.abs(out.moved.y)<.3,'joystick analog input');
   assert.ok(out.walking.x>130&&out.walking.flag&&out.walking.render.walking,'walking phase only while moving');
   assert.equal(out.release.active,false,'stick clears when released');
   assert.equal(out.release.display,'none','stick hides on release');
   assert.equal(out.release.render.walking,false,'idle animation returns immediately');
   assert.equal(out.respawn.left,Math.round(w*.62)+'px','next gesture reanchors pad anywhere on arena');
   assert.ok(out.left.direction<-.85&&out.left.side===-1,'walking left flips the character');
   assert.ok(out.walking.auto&&out.walking.autoHit&&Number.isFinite(out.walking.angle),'moving near goblins automatically attacks and aims at them');
   assert.ok(out.walking.animatedSword,'same upright hero gets an actual moving sword, not only a slash particle');
   assert.ok(out.attack.buttonAbsent&&out.attack.automatic,'New Zone has no Attack button');
   assert.ok(!out.mouse.joystick&&out.mouse.buttonAbsent,'desktop has automatic attack and no click controls');
   assert.equal(out.stopped.padVisible,false,'cleanup removes floating joystick');
   assert.deepEqual(errors.filter(e=>/SyntaxError|ReferenceError|TypeError/.test(e)),[],'no runtime exceptions');
   await page.close();
  }
 }finally{await browser.close()}
 console.log('PASS V150: synchronized hero sword animation, no Attack button, mobile joystick and 3 viewports.');
})().catch(e=>{console.error(e);process.exit(1)});
