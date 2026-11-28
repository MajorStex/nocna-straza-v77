/* Noćna Straža V165 · Classic lobby/Village/legacy co-op voice coordinator.
   Per-seat secret received over the existing authenticated game connection.
   Opus-independent small codec in V159 engine on its OWN WebSocket/DO.
   No PCM on the movement, room state or lobby transport. */
(()=>{
'use strict';
if(window.NS165_CLASSIC_VOICE)return;
const API=globalThis.location?.hostname==='feature-v266-temple-maze-revival-nocna-straza-v77.stefanstevic1996.workers.dev'?'https://feature-v266-temple-maze-revival-nocna-straza-relay.stefanstevic1996.workers.dev':'https://nocna-straza-relay.stefanstevic1996.workers.dev';
const SEAT=/^p[1-6]$/,ROOM=/^[A-HJ-NP-Z2-9]{6}$/,MATCH=/^[a-f0-9]{24}$/,TOKEN=/^[a-f0-9]{48}$/;
let config=null,sessionCode='',mode='toggle',suspended=false,busy=false,hostContext=null,enginePromise=null,generation=0;
let status='Nije povezan',ticker=0;
const ownVoice=()=>!!config&&window.NS159_VOICE?.classic===true&&
 window.NS159_VOICE?.activeMatch===config.match;
const $=id=>document.getElementById(id);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function engine(){
 if(window.NS159_VOICE)return Promise.resolve(window.NS159_VOICE);
 if(enginePromise)return enginePromise;
 enginePromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='./v159-voice.js?v=249&release=266';script.async=true;
  script.addEventListener('load',()=>window.NS159_VOICE?resolve(window.NS159_VOICE):reject(Error('Voice engine unavailable')),{once:true});
  script.addEventListener('error',()=>reject(Error('Voice script unavailable')),{once:true});
  document.head.append(script);
 }).catch(err=>{enginePromise=null;throw err});
 return enginePromise;
}
function position(id){return hostContext?.position?.(id)||config?.position?.(id)||null}
function attach(){
 if(!config||suspended||document.hidden)return;
 const me=config;
 engine().then(voice=>{
  if(config!==me||suspended||document.hidden)return;
  voice.mount({match:me.match,ticket:me.ticket,id:me.id,classic:true,position});
  voice.setMode(mode);
  install();bind();refresh();
 }).catch(()=>{status='Glas nije dostupan; igra nastavlja normalno';refresh()});
}
function host({code,id,peers,sendTo,position:getPosition}={}){
 if(!ROOM.test(code||'')||!SEAT.test(id||'')||typeof sendTo!=='function')return false;
 if(hostContext?.code===code&&config?.host&&config.id===id){
  hostContext={code,id,peers,sendTo,position:getPosition};attach();syncAll();return true;
 }
 leave();const token=++generation;busy=true;sessionCode=code;
 hostContext={code,id,peers,sendTo,position:getPosition};
 status='Povezujem privatnu glasovnu sobu…';install();refresh();
 (async()=>{
  let data=null;
  for(let attempt=0;attempt<3;attempt++){
   if(generation!==token)return;
   try{
    const response=await fetch(API+'/classic-voice/create',{
     method:'POST',headers:{'content-type':'application/json'},
     body:JSON.stringify({code}),cache:'no-store',credentials:'omit'
    });
    const json=await response.json();
    if(response.ok&&json.ok===true&&MATCH.test(json.match)&&json.tickets&&
       Object.values(json.tickets).every(t=>TOKEN.test(t))) {data=json;break}
    if(response.status!==409||json.error!=='host_offline')break;
   }catch{}
   await delay((attempt+1)*450);
  }
  if(generation!==token)return;
  busy=false;
  if(!data){status='Glasovni server nije objavljen/povezan; klasična igra nastavlja bez glasa';refresh();return}
  config={match:data.match,ticket:data.tickets[id],tickets:data.tickets,host:true,id,code};
  if(!TOKEN.test(config.ticket)){status='Nije pronađen glasovni token';return}
  status='Glasovna soba spremna · odaberi Toggle ili PTT';attach();syncAll();refresh();
 })();
 return true;
}
function syncGuest(id,send){
 if(!config?.host||!SEAT.test(id||'')||id===config.id||!TOKEN.test(config.tickets[id]))return false;
 const packet={t:'ns165VoiceRoom',id,code:config.code,match:config.match,ticket:config.tickets[id]};
 try{
  if(typeof send==='function')return send(packet)!==false;
  return hostContext?.sendTo?.(id,packet)!==false;
 }catch{return false}
}
function syncAll(){
 if(!config?.host||!hostContext?.peers)return;
 for(const id of hostContext.peers())if(SEAT.test(id)&&id!==config.id)syncGuest(id);
}
function guest({code,id,match,ticket,position:getPosition}={}){
 if(!ROOM.test(code||'')||!SEAT.test(id||'')||!MATCH.test(match||'')||!TOKEN.test(ticket||''))return false;
 if(config?.host)return false;
 const same=config&&config.id===id&&config.match===match&&config.ticket===ticket;
 if(!same){leave();sessionCode=code;config={code,id,match,ticket,host:false,position:getPosition}}
 else config.position=getPosition;
 status='Povezujem glas sa drugarima…';install();attach();return true;
}
function receive(packet,{code,id,position:getPosition}={}){
 if(packet?.t!=='ns165VoiceRoom'||packet.code!==code||packet.id!==id)return false;
 return guest({code,id,match:packet.match,ticket:packet.ticket,position:getPosition});
}
function suspend(){
 hideVillagePopup();
 suspended=true;
 if(ownVoice())try{window.NS159_VOICE?.stop()}catch{}
 refresh();
}
function resume(){suspended=false;if(config)attach();refresh()}
function leave(){
 hideVillagePopup();
 generation++;busy=false;
 if(ownVoice())try{window.NS159_VOICE?.stop()}catch{}
 config=null;hostContext=null;sessionCode='';suspended=false;status='Nije povezan';
 refresh();
}
function toggleMode(){
 mode=mode==='toggle'?'ptt':'toggle';
 if(ownVoice()&&!suspended)window.NS159_VOICE?.setMode(mode);
 refresh();
}
function micOff(){if(ownVoice())window.NS159_VOICE?.disableMic();refresh()}
function hideVillagePopup(){
 const pop=$('ns165VillagePopup');
 if(pop){pop.hidden=true;pop.setAttribute('aria-hidden','true')}
 const trigger=$('ns165VillageVoice');if(trigger)trigger.setAttribute('aria-expanded','false');
}
function showVillagePopup(show){
 const pop=$('ns165VillagePopup'),button=$('ns165VillageVoice');
 if(!pop||!button)return;
 if(!show){hideVillagePopup();return}
 if($('ns109Village')?.classList.contains('ns109Hidden')||!config)return;
 const more=$('ns169Menu'),shade=$('ns169Scrim'),menuBtn=$('ns169More');
 if(more)more.hidden=true;if(shade)shade.hidden=true;
 if(menuBtn)menuBtn.setAttribute('aria-expanded','false');
 pop.hidden=false;pop.setAttribute('aria-hidden','false');button.setAttribute('aria-expanded','true');
 bind();refresh();
}
let villageDismissInstalled=false;
function bind(){
 const voice=window.NS159_VOICE;
 if(!voice)return;
 for(const node of document.querySelectorAll('.ns165Mic'))voice.bindControl(node);
}
function install(){
 if(!$('ns165VoiceStyle')){
  const st=document.createElement('style');st.id='ns165VoiceStyle';
  st.textContent='.ns165VoiceCard{display:grid;gap:6px;padding:10px;background:#193c32;border:1px solid #729d87;border-radius:10px;margin:10px 0;color:#e7edd8;font:12px system-ui}'+
   '.ns165VoiceCard strong{font-size:12px;color:#f9e5ad}.ns165VoiceCard button,.ns165VoiceVillageButton{min-height:38px;background:#285b48;color:#f4eccc;border:1px solid #98b79e;border-radius:8px;touch-action:none;user-select:none;-webkit-user-select:none;padding:7px;cursor:pointer}'+
   '.ns165VoiceCard small{font:11px/1.35 system-ui;color:#c9e0d2}.ns165VoiceCard .ns165VoiceActions{display:flex;gap:6px;flex-wrap:wrap}.ns165VoiceCard .ns165VoiceActions>*{flex:1;min-width:85px}'+
   '.ns165LobbySpeaker{display:inline-block;min-width:15px;margin-left:6px;font:11px system-ui;color:#9eaea1}.ns165LobbySpeaker.speaking{color:#b4ffad;text-shadow:0 0 6px #a7f18b}'+
   '#ns165VillagePopup{position:fixed;z-index:100085;right:10px;top:56px;width:min(290px,87vw);max-height:70dvh;overflow:auto;box-shadow:0 14px 30px #0009}'+
   '#ns165VillageVoice{min-height:32px;padding:5px 7px;font:700 10px system-ui}';

  st.textContent += "\n/* V169 Village microphone popover, presentation-only */\n#ns165VillagePopup[hidden]{display:none!important}\n#ns165VillagePopup{position:fixed;z-index:100085;right:10px;top:100px;width:min(306px,calc(100vw - 20px));max-height:50dvh;overflow:auto;overscroll-behavior:contain;padding:8px;border-radius:15px;background:#102824f4;border:1px solid #9ab7a0;box-shadow:0 16px 30px #000b;touch-action:pan-y}\n#ns165VillagePopup .ns165VoiceCard{margin:0;border:0;padding:5px;background:transparent;box-shadow:none}\n#ns165VillagePopup .ns165VoiceActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}\n#ns165VillagePopup .ns165VoiceActions>*{min-width:0!important;font-size:11px!important;white-space:normal!important;line-height:1.25}\n#ns165VillagePopup .ns165Mic{grid-column:1/-1;min-height:42px!important;background:#287052}\n#ns165VillageVoiceHeader{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:2px 4px 6px;color:#f6d69d;font:800 12px system-ui}\n#ns165VillageVoiceClose{min-width:34px;min-height:32px!important;padding:3px 8px!important}\n@media(max-width:600px){#ns165VillagePopup{top:calc(104px + env(safe-area-inset-top));right:8px;max-height:min(48dvh,310px)}#ns165VillageVoice{min-height:38px!important;padding:6px!important}}\n";
  // V166 mobile lobby width fix: constrain nested CSS grid min-content sizing.
  // Never scale the game's viewport or alter networking/audio semantics.
  st.textContent+=`@media (max-width:600px){
   #coopPanel{min-width:0;max-width:100dvw;overflow-x:hidden}
   #coopPanel .lobbyBox{min-width:0!important;width:100%!important;max-width:100%!important;grid-template-columns:minmax(0,1fr)!important;padding:14px 12px!important;overflow-x:hidden!important}
   #coopPanel .lobbyBox>*,#coopPanel #lobbyArea>*{min-width:0!important;max-width:100%!important;box-sizing:border-box}
   #coopPanel #lobbyArea,#coopPanel #coopSetup{min-width:0!important;width:100%;grid-template-columns:minmax(0,1fr)!important}
   #coopPanel .settingRow{display:grid!important;grid-template-columns:minmax(92px,.85fr) minmax(0,1.35fr)!important;gap:8px!important;align-items:center}
   #coopPanel .settingRow select{min-width:0!important;width:100%!important;max-width:100%!important;overflow:hidden;text-overflow:ellipsis}
   #coopPanel .ns142MpModes{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;padding:0!important;margin:8px 0!important}
   #coopPanel .ns142MpModes button{min-width:0!important;width:100%;max-width:100%;white-space:normal!important;overflow-wrap:anywhere;font-size:11px!important;padding:9px 7px!important;line-height:1.25}
   #coopPanel button:not(.navBack){max-width:100%;white-space:normal;overflow-wrap:anywhere}
   #coopPanel .ns165VoiceCard{min-width:0!important;max-width:100%;width:100%;padding:10px 8px!important;overflow:hidden}
   #coopPanel .ns165VoiceCard .ns165VoiceActions{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px!important}
   #coopPanel .ns165VoiceCard .ns165VoiceActions>*{min-width:0!important;width:100%;flex:none!important;font-size:11px!important;line-height:1.2;overflow-wrap:anywhere}
   #coopPanel .ns165VoiceCard .ns165Off{grid-column:1/-1}
  }
  @media (max-width:340px){#coopPanel .ns142MpModes{grid-template-columns:minmax(0,1fr)!important}}`;
  // V245: blank/title/description and toggle controls in the lobby must scroll its parent.
  // Keep microphone PTT on touch-action:none so finger hold remains uninterrupted.
  st.textContent+=`
  #ns165LobbyVoice{touch-action:pan-y;overscroll-behavior-y:auto;-webkit-user-select:none;user-select:none}
  #ns165LobbyVoice strong,#ns165LobbyVoice small,#ns165LobbyVoice .ns165VoiceActions{touch-action:pan-y;-webkit-user-select:none;user-select:none}
  #ns165LobbyVoice .ns165VoiceMode,#ns165LobbyVoice .ns165Off{touch-action:pan-y}
  #ns165LobbyVoice.ns165ToggleMode .ns165Mic{touch-action:pan-y}
  /* V247: one compact row; no third OFF button in the lobby, no duplicated floating panel. */
  #ns165LobbyVoice{gap:5px;padding:8px 9px;margin:6px 0 8px}
  #ns165LobbyVoice>strong{font-size:11px;line-height:1.2}
  #ns165LobbyVoice .ns165VoiceActions{display:grid!important;grid-template-columns:minmax(0,1fr) 66px!important;gap:8px!important;align-items:stretch}
  #coopPanel #ns165LobbyVoice .ns165VoiceActions>*{width:100%!important;min-width:0!important;min-height:48px!important;font-size:12px!important;line-height:1.15}
  #ns165LobbyVoice .ns165VoiceMode{padding:6px 8px;white-space:nowrap}
  #ns165LobbyVoice .ns165Mic{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:3px 2px}
  #ns165LobbyVoice .ns247MicGlyph{font-size:20px;line-height:22px;pointer-events:none}
  #ns165LobbyVoice .ns247MicState{font:900 10px/12px system-ui;letter-spacing:.07em;color:#bfc4c2;pointer-events:none}
  #ns165LobbyVoice.ns247MicOn .ns165Mic{border-color:#a4e2a9;background:#27674a}
  #ns165LobbyVoice.ns247MicOn .ns247MicState{color:#c7ffc9}
  #ns165LobbyVoice.ns247VoiceReady .ns165VoiceNote{display:none}
  #ns165LobbyVoice .ns165VoiceNote{font-size:10px;line-height:1.25}
  #ns165LobbyVoice .ns165Off{display:none!important}
  body:has(#coopPanel:not(.hidden) #lobbyArea:not(.hidden)) #ns159Voice{display:none!important}
  `;
  document.head.append(st);
 }
 const create=(parent,id)=>{
  if(!parent||$(id))return;
  const card=document.createElement('div');card.id=id;card.className='ns165VoiceCard';
  const title=document.createElement('strong');title.textContent='🎙 GLASOVNI CHAT · KLASIČNI MP';
  const row=document.createElement('div');row.className='ns165VoiceActions';
  const modeBtn=document.createElement('button');modeBtn.type='button';modeBtn.className='ns165VoiceMode';
  modeBtn.onclick=toggleMode;
  const mic=document.createElement('button');mic.type='button';mic.className='ns165Mic';
  // Reuse the original audio-engine click/PTT handlers; the spans are presentation only.
  if(id==='ns165LobbyVoice'){
   title.textContent='🎙 GLASOVNI CHAT';
   const glyph=document.createElement('span');glyph.className='ns247MicGlyph';glyph.textContent='🎙';
   const state=document.createElement('span');state.className='ns247MicState';state.textContent='OFF';
   mic.append(glyph,state);
  }
  const off=id==='ns165LobbyVoice'?null:document.createElement('button');
  if(off){off.type='button';off.className='ns165Off';off.textContent='🔇 UGASI';off.onclick=micOff;}
  const note=document.createElement('small');note.className='ns165VoiceNote';
  row.append(modeBtn,mic);if(off)row.append(off);card.append(title,row,note);
  parent.append(card);
 };
 create($('lobbyArea'),'ns165LobbyVoice');
 create($('pausePanel')?.querySelector('.modalBox'),'ns165PauseVoice');
 const villageTop=$('ns109Top');
 if(villageTop&&!$('ns165VillageVoice')){
  const button=document.createElement('button');button.id='ns165VillageVoice';button.type='button';
  button.className='ns165VoiceVillageButton';button.textContent='🎙 GLAS';
  button.setAttribute('aria-controls','ns165VillagePopup');
  button.setAttribute('aria-expanded','false');
  button.onclick=()=>showVillagePopup(!!$('ns165VillagePopup')?.hidden);
  villageTop.append(button);
 }
 if(!$('ns165VillagePopup')){
  const pop=document.createElement('div');pop.id='ns165VillagePopup';pop.hidden=true;
  pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Glas u selu');pop.setAttribute('aria-hidden','true');
  const head=document.createElement('div');head.id='ns165VillageVoiceHeader';
  const label=document.createElement('strong');label.textContent='🎙 MIKROFON';
  const close=document.createElement('button');close.id='ns165VillageVoiceClose';close.type='button';
  close.textContent='✕';close.setAttribute('aria-label','Zatvori mikrofon');close.onclick=hideVillagePopup;
  head.append(label,close);pop.append(head);
  document.body.append(pop);create(pop,'ns165VillageVoiceCard');
 }
 if(!villageDismissInstalled){
  villageDismissInstalled=true;
  document.addEventListener('pointerdown',e=>{
   const pop=$('ns165VillagePopup');
   if(pop&&!pop.hidden&&!pop.contains(e.target)&&!$('ns165VillageVoice')?.contains(e.target))hideVillagePopup();
  },true);
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!$('ns165VillagePopup')?.hidden){
    hideVillagePopup();e.stopImmediatePropagation();e.preventDefault();
   }
  },true);
 }
 bind();
 if(!ticker)ticker=setInterval(()=>{if(config)refresh();else if(ticker){clearInterval(ticker);ticker=0}},350);
}
function refresh(){
 const voice=window.NS159_VOICE;
 const live=ownVoice()&&!suspended&&voice?.connected;
 for(const card of document.querySelectorAll('.ns165VoiceCard')){
  if(card.id==='ns165LobbyVoice')card.classList.toggle('ns165ToggleMode',mode==='toggle');
  const modeBtn=card.querySelector('.ns165VoiceMode'),mic=card.querySelector('.ns165Mic'),
   off=card.querySelector('.ns165Off'),note=card.querySelector('.ns165VoiceNote');
  if(card.id==='ns165LobbyVoice'){
   const on=!!(live&&(mode==='toggle'?voice?.microphoneOn:voice?.transmitting));
   card.classList.toggle('ns247MicOn',on);card.classList.toggle('ns247VoiceReady',live);
   modeBtn.textContent=mode==='toggle'?'MODE · TOGGLE':'MODE · PTT';
   const state=mic.querySelector('.ns247MicState');if(state)state.textContent=on?'ON':'OFF';
   mic.setAttribute('aria-pressed',String(on));
   mic.setAttribute('aria-label',mode==='toggle'?(on?'Isključi mikrofon':'Uključi mikrofon'):'Drži za razgovor, pusti za utišavanje');
   mic.disabled=!live;
   note.textContent=live?'':(!config?status:suspended?'Glas za Novu zonu je odvojen':'Povezujem glas…');
   continue;
  }
  modeBtn.textContent=mode==='toggle'?'🎙 REŽIM: TOGGLE · KLIK':'🎙 REŽIM: PTT · DRŽI';
  mic.textContent=mode==='toggle'?(voice?.microphoneOn?'🟢 MIC UKLJUČEN · UGASI':'🎙 UKLJUČI MIKROFON'):
   voice?.transmitting?'🟢 GOVORIŠ — PUSTI':'🎙 DRŽI ZA PRIČU (V)';
  mic.disabled=!live;off.disabled=!live||!voice?.microphoneOn;
  note.textContent=!config?status:suspended?'Glas za Novu Zonu je odvojen':!live?
   'Povezujem glas · igra radi i bez mikrofona':
   mode==='toggle'?'Klik uključi/isključi. Zvučnik se vidi iznad heroja.':
   'Drži dugme na telefonu ili V na PC-ju; puštanjem se utišava.';
 }
 const lobby=$('ns165LobbyVoice');
 if(lobby)lobby.hidden=!!($('lobbyArea')?.classList.contains('hidden')||!sessionCode);
 const menu=$('ns165PauseVoice');if(menu)menu.hidden=!config;
 const village=$('ns165VillageVoice');if(village)village.hidden=!config;
 if(!config||$('ns109Village')?.classList.contains('ns109Hidden'))hideVillagePopup();
 const badge=$('ns165VillageVoice');if(badge)badge.textContent=voice?.transmitting?'🟢 GLAS':'🎙 GLAS';
 for(const el of document.querySelectorAll('[data-ns165-voice-seat]')){
  const state=live?voice?.badgeState?.(el.dataset.ns165VoiceSeat):0;
  el.textContent=state===2?'🔊':state===1?'🎙':'';
  el.classList.toggle('speaking',state===2);
 }
}
function decorateLobby(row,id){
 if(!row||!SEAT.test(id||''))return;
 let node=row.querySelector('[data-ns165-voice-seat]');
 if(!node){node=document.createElement('span');node.className='ns165LobbySpeaker';
  node.dataset.ns165VoiceSeat=id;node.title='Status glasovnog razgovora';row.append(node)}
}
function drawBadge(g,id,x,y){
 if(!config||suspended)return;
 const type=window.NS159_VOICE?.badgeState?.(id);
 if(!type)return;
 g.save();g.translate(x,y);
 g.fillStyle=type===2?'#267d4a':'#375c50';
 g.strokeStyle=type===2?'#b6ffc7':'#91aeb1';
 g.lineWidth=1.5;g.beginPath();g.rect(-9,-8,18,16);g.fill();g.stroke();
 g.fillStyle='#efffe6';g.beginPath();g.moveTo(-5,-2);g.lineTo(-2,-2);g.lineTo(1,-5);
 g.lineTo(1,5);g.lineTo(-2,2);g.lineTo(-5,2);g.closePath();g.fill();
 g.strokeStyle=type===2?'#efffc3':'#c2d7d2';g.beginPath();g.arc(1,0,4,-.85,.85);g.stroke();
 if(type===2){g.beginPath();g.arc(1,0,7,-.85,.85);g.stroke()}
 g.restore();
}
window.addEventListener('nsVoiceChanged',refresh);
window.addEventListener('ns159VoiceReady',()=>{bind();refresh()});
window.addEventListener('pagehide',()=>{if(ownVoice())window.NS159_VOICE?.disableMic()});
window.NS165_CLASSIC_VOICE={host,guest,receive,syncGuest,syncAll,suspend,resume,leave,install,refresh,hideVillagePopup,decorateLobby,drawBadge,
 get active(){return ownVoice()&&!suspended},get room(){return sessionCode},get mode(){return mode},
 get status(){return status},get match(){return config?.match||''}};
})();
