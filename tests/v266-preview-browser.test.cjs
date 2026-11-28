'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const production=process.env.NS_V266_PRODUCTION==='1';
const base=production?'https://nocna-straza-v77.stefanstevic1996.workers.dev/':'https://feature-v266-temple-maze-revival-nocna-straza-v77.stefanstevic1996.workers.dev/';
const relay=production?'https://nocna-straza-relay.stefanstevic1996.workers.dev':'https://feature-v266-temple-maze-revival-nocna-straza-relay.stefanstevic1996.workers.dev';
const files=['index.html','v140-net-mode.js','v171-character-creator.js','v159-voice.js','v165-classic-voice.js','v266-temple-art.js'];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let matched=false;
 for(let i=0;i<18&&!matched;i++){
  try{matched=(await Promise.all(files.map(async f=>{const r=await fetch(base+(f==='index.html'?'':f)+'?qa='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(5000)});return r.ok&&(await r.text())===fs.readFileSync(path.join(__dirname,'../public',f),'utf8')}))).every(Boolean)}catch{}
  if(!matched)await sleep(4000);
 }
 assert(matched,'Preview must serve exact checked-out game assets');
 const health=await (await fetch(relay+'/health',{signal:AbortSignal.timeout(10000)})).json();
 assert.equal(health.arenaRelease,266);assert.equal(health.arenaQa?.temple266,true);assert.equal(health.arenaQa?.ok,true);
 assert.equal(health.arenaQa?.commit,'f0cbc6851732daaa4772305ab6d956afe05cb705');
 assert(["tests/v266-temple-maze.test.mjs","tests/v168-world-xp.test.mjs","tests/arena-spells-v189.test.mjs","tests/v249-host-alias.test.mjs","tests/v248-waitlist.test.mjs","tests/v154-horde.test.mjs","tests/v266-temple-pressure.test.mjs","tests/v140-arena.test.mjs","tests/v150-crowd.test.mjs","tests/v152-session.test.mjs","tests/v153-appearance.test.mjs","tests/v166-classic-frame-gate.test.mjs"].every(t=>health.arenaQa?.passed?.includes(t)),'complete relay proof');
 const bin=['/usr/bin/google-chrome','/usr/bin/chromium','/opt/google/chrome/chrome'].find(fs.existsSync);assert(bin);
 const browser=await chromium.launch({headless:true,executablePath:bin,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [label,viewport,isMobile] of [['mobile',{width:412,height:844},true],['desktop',{width:1440,height:900},false]]){
  const page=await browser.newPage({viewport,isMobile,hasTouch:isMobile});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'?qa='+Date.now(),{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>window.NS140_ARENA&&window.NS266_TEMPLE&&window.__NS110_BRIDGE,null,{timeout:15000});
  const boot=await page.evaluate(()=>{
   const api=window.NS140_ARENA;
   const release=document.querySelector('meta[name="ns-release"]')?.content,menu=document.querySelector('#ns102MenuVersion')?.textContent;
   const started=api.startSolo()===true;
   if(started)for(let i=0;i<10;i++)api.frame(performance.now()+i*34);
   const canvas=document.querySelector('#ns140Canvas'),d=api.diagnostics;
   return {release,menu,title:document.title,started,world:[d.worldWidth,d.worldHeight],canvas:[canvas?.width,canvas?.height]};
  });
  assert.equal(boot.release,'266');assert.match(boot.title,/v266/);assert.match(boot.menu,/V266/);
  assert(boot.started);assert.deepEqual(boot.world,[4200,4200]);assert(boot.canvas.every(x=>x>0));
  await page.waitForFunction(()=>window.NS140_ARENA.diagnostics.soloMobCount>3,null,{timeout:10000});
  await page.evaluate(()=>window.NS140_ARENA.stop());
  assert(!errors.some(e=>/SyntaxError|ReferenceError|TypeError/.test(e)),errors.join('; '));
  console.log(production?'V266 PRODUCTION CHROMIUM PASS':'V266 LIVE PREVIEW CHROMIUM PASS',JSON.stringify({...boot,viewport:label}));
  await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
