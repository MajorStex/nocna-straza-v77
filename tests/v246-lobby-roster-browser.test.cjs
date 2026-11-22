'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const binary=['/usr/bin/google-chrome','/usr/bin/chromium','/opt/google/chrome/chrome'].find(fs.existsSync);
 if(!binary)throw Error('Chromium needed for V246 mobile swipe test');
 const browser=await chromium.launch({headless:true,executablePath:binary,args:['--no-sandbox','--allow-file-access-from-files','--disable-dev-shm-usage']});
 let checks=0;
 try{
  for(const [width,height] of [[393,844],[844,393]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   try{
    await page.goto('file://'+path.join(__dirname,'../public/index.html'),{waitUntil:'domcontentloaded'});
    for(const count of [1,2,6]){
     await page.evaluate(count=>{
      // Direct fixture setup skips normal auth flow: hide its full-screen login overlay.
      // Otherwise CDP touches hit #ns84AuthBack, NOT the visible roster avatar.
      document.querySelector('#ns82-auth')?.style.setProperty('display','none','important');
      document.querySelector('#coopPanel').classList.remove('hidden');
      document.querySelector('#coopSetup').classList.add('hidden');
      document.querySelector('#lobbyArea').classList.remove('hidden');
      const roster=document.querySelector('#lobbyRoster');roster.replaceChildren();
      for(let i=1;i<=count;i++){
       const row=document.createElement('div');row.className='lobbyPlayer'+(i===1?' you':'');
       const face=document.createElement('span');face.className='ns72AvatarFace';face.textContent='🛡';
       const who=document.createElement('span');who.className='lobbyPerson';
       const name=document.createElement('strong');name.textContent='⚔ GUARDIAN '+i;
       const rank=document.createElement('small');rank.textContent='PLAYER '+i+' · ACCOUNT LEVEL 10 · HERO LOVKINJA';
       const state=document.createElement('span');state.className='lobbyState ready';state.textContent='✓ READY';
       who.append(name,rank);row.append(face,who,state);
       if(i>1){const friend=document.createElement('button');friend.className='ns74-lobby-friend';friend.textContent='+ PRIJATELJ';friend.addEventListener('click',()=>{window.__rosterTap=(window.__rosterTap||0)+1});row.append(friend);}
       if(i>1){const kick=document.createElement('button');kick.className='ns106KickBtn';kick.textContent='IZBACI';row.append(kick);}
       roster.append(row);
      }
     },count);
     const cs=await page.evaluate(()=>{
      const x=document.querySelector('#lobbyRoster'),panel=document.querySelector('#coopPanel .lobbyBox');
      return {maxHeight:getComputedStyle(x).maxHeight,overflow:getComputedStyle(x).overflowY,touch:getComputedStyle(x).touchAction,
       rows:x.children.length,scrollHeight:panel.scrollHeight,clientHeight:panel.clientHeight};
     });
     assert.equal(cs.rows,count,'roster has exactly '+count+' players');
     assert.equal(cs.maxHeight,'none','roster must not have a max-height');
     assert.equal(cs.overflow,'visible','roster must never trap scroll on '+count+' players');
     assert.equal(cs.touch,'pan-y','roster accepts vertical gestures');
     assert(cs.scrollHeight>cs.clientHeight+50,'whole lobby must overflow naturally');
     checks+=5;
     for(const targetKind of ['avatar','name',...(count>1?['friend','kick']:[])]){
      await page.evaluate(()=>{
       const panel=document.querySelector('#coopPanel .lobbyBox'),roster=document.querySelector('#lobbyRoster');
       panel.scrollTop=0;
       // Leave room for a real upward swipe; otherwise a short 1-player modal could start at maximum scroll.
       panel.scrollTop=Math.max(0,Math.min(Math.max(0,panel.scrollHeight-panel.clientHeight-170),roster.getBoundingClientRect().top-panel.getBoundingClientRect().top-75));
      });
      const css=targetKind==='avatar'?'#lobbyRoster .ns72AvatarFace':targetKind==='name'?'#lobbyRoster .lobbyPerson':targetKind==='friend'?'#lobbyRoster .ns74-lobby-friend':'#lobbyRoster .ns106KickBtn';
      // V256: test the finger gesture over a *visible* control, not over an
      // offscreen descendant clipped by the landscape modal scroll viewport.
      // scrollIntoView only positions the fixture; the swipe still uses real CDP touches.
      await page.locator(css).first().evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest'}));
      const box=await page.locator(css).first().boundingBox();
      assert(box,'target exists: '+targetKind);
      const hit=await page.evaluate(({x,y,css})=>{
       const el=document.elementFromPoint(x,y),target=document.querySelector(css);
       return !!(el&&(el===target||target?.contains(el)));
      },{x:Math.round(box.x+box.width*.55),y:Math.round(box.y+box.height*.5),css});
      assert(hit,'swipe fixture must hit visible '+targetKind+' control');
      if(!(box.x>=-1&&box.x+box.width<=width+1)){
       const layout=await page.evaluate(()=>{
        const ids=['#coopPanel .lobbyBox','#lobbyArea','#lobbyRoster','#lobbyRoster .lobbyPlayer','#lobbyRoster .lobbyPerson'];
        return ids.map(id=>{const e=document.querySelector(id),r=e?.getBoundingClientRect();return {id,x:r?.x,width:r?.width,right:r?.right,display:e?getComputedStyle(e).display:null,columns:e?getComputedStyle(e).gridTemplateColumns:null}});
       });
       console.error('V256 MOBILE ROSTER OVERFLOW',JSON.stringify({targetKind,width,box,layout}));
      }
      assert(box.x>=-1&&box.x+box.width<=width+1,
       'roster control must remain inside viewport: '+targetKind+' '+JSON.stringify(box));
      const sc=page.locator('#coopPanel .lobbyBox');
      const metrics=await sc.evaluate(el=>({before:el.scrollTop,max:Math.max(0,el.scrollHeight-el.clientHeight)}));
      const before=metrics.before;
      // At the maximum scroll offset an upward swipe CANNOT move the page.
      // Swipe in whichever direction has available scroll; test gesture ownership, not a boundary.
      const goUp=metrics.max-before>24;
      assert(goUp||before>24,'lobby must be scrollable in at least one direction');
      const cdp=await page.context().newCDPSession(page);
      const x=Math.round(box.x+box.width*.55),y=Math.round(box.y+box.height*.5);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let j=1;j<=8;j++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+(goUp?-1:1)*j*13}]});await page.waitForTimeout(16)}
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForTimeout(120);
      const after=await sc.evaluate(el=>el.scrollTop);
      if(!(goUp?after>before+12:after<before-12)){
       const trace=await page.evaluate(({x,y})=>{
        const hit=document.elementFromPoint(x,y),el=document.querySelector('#coopPanel .lobbyBox');
        const stack=[];for(let a=hit,n=0;a&&n<9;n++,a=a.parentElement){const st=getComputedStyle(a);stack.push({id:a.id,cls:String(a.className).slice(0,50),tag:a.tagName,touch:st.touchAction,overflow:st.overflowY})}
        return {hit:hit?.outerHTML.slice(0,220),stack,panelScroll:el.scrollTop};
       },{x,y});
       console.error('LOBBY_TOUCH_TRACE',JSON.stringify({targetKind,count,point:[x,y],box,trace}));
      }
            assert(goUp?after>before+12:after<before-12,width+'x'+height+': '+count+' players, swipe over '+targetKind+' must scroll lobby ('+before+' -> '+after+', max '+metrics.max+')');
      checks++;
      await cdp.detach();
     }
     if(count>1){
      await page.locator('#lobbyRoster .ns74-lobby-friend').first().click();
      assert((await page.evaluate(()=>window.__rosterTap||0))>0,'tapping Add Friend still triggers its handler');
      checks++;
     }
    }
   }finally{await page.close()}
  }
 }finally{await browser.close()}
 console.log('V246 MOBILE CHROMIUM ROSTER SWIPE PASS',JSON.stringify({checks,players:[1,2,6],viewports:['393x844','844x393']}));
})().catch(e=>{console.error(e);process.exitCode=1});
