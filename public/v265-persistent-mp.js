// V265 - server-owned multiplayer persistence and safe cross-device room pointers.
// Save only match IDs + seat labels; Firebase tokens/tickets must never be persisted.
(()=>{'use strict';
if(window.NS265_MP)return;
const MATCH=/^[a-f0-9]{24}$/, INVITE=/^[a-f0-9]{36}$/, KEY=/^ns265_mp_[a-f0-9]{24}$/;
const RELAY='https://nocna-straza-relay.stefanstevic1996.workers.dev';
const cloud=()=>window.NS82_CLOUD||null,game=()=>window.NS140_ARENA||null;
const uid=()=>cloud()?.user||'';
const key=id=>'ns265_mp_'+id;
function read(id){
 if(!MATCH.test(id)||!uid())return null;
 try{const r=JSON.parse(localStorage.getItem(key(id))||'null');
  return r?.match===id&&r.account===uid()&&/^p[1-6]$/.test(r.seat)&&r.active!==false?r:null;
 }catch{return null}
}
function savedRuns(){
 const arr=[];if(!uid())return arr;
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(KEY.test(k)){
  const item=read(k.slice(9));if(item)arr.push(item);
 }}}catch{}
 return arr.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)).slice(0,25);
}
function remember(match,seat,wave=1){
 if(!MATCH.test(match)||!/^p[1-6]$/.test(seat)||!uid())return false;
 const old=read(match),level=Math.max(1,Math.floor(Number(wave)||1));
 if(old&&old.wave===level&&Date.now()-old.savedAt<7000)return true;
 try{
  localStorage.setItem(key(match),JSON.stringify({schema:1,account:uid(),match,seat,wave:level,active:true,savedAt:Date.now()}));
  cloud()?.markDirty?.();refresh();return true;
 }catch{return false}
}
function finish(match){
 const old=read(match);if(!old)return false;
 try{
  localStorage.setItem(key(match),JSON.stringify({...old,active:false,savedAt:Date.now()}));
  cloud()?.markDirty?.();refresh();return true;
 }catch{return false}
}
async function api(method,match,extra={}){
 if(!MATCH.test(match))throw Error('Nevažeća MP partija');
 const authToken=await cloud()?.idToken?.();
 if(!authToken)throw Error('Potrebno je da se prijaviš na potvrđen nalog');
 const response=await fetch(RELAY+'/arena/'+method,{method:'POST',
  headers:{'content-type':'application/json'},body:JSON.stringify({match,authToken,...extra}),
  signal:typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):undefined});
 const result=await response.json().catch(()=>({}));
 if(!response.ok||result.ok!==true){const err=Error(result.error||'Server nije dostupan');err.status=response.status;throw err}
 return result;
}
function notice(message){window.__NS110_BRIDGE?.toast?.(message);window.NS252_NOTICE?.show?.(message);}
async function resume(match){
 if(!read(match)||(game()?.busy&&game()?.mpPhase!=='error'))return false;
 try{
  const result=await api('resume',match);
  const old=read(match);
  if(result.seat!==old?.seat||typeof result.ticket!=='string')throw Error('Nalog ne odgovara sačuvanoj partiji');
  if(result.finalDead||result.downed)notice('Tvoj lik je oboren ili mrtav. Ostali mogu nastaviti partiju.');
  return game()?.connectSaved?.(match,result.seat,result.ticket)===true;
 }catch(e){
  if(e.status===403||e.status===410||e.message==='run_not_started')finish(match);
  notice('Nije moguće nastaviti MP: '+String(e.message||e).slice(0,70));return false;
 }
}
async function accept(match,invite){
 if(!MATCH.test(match)||!INVITE.test(invite)||(game()?.busy&&game()?.mpPhase!=='error'))return false;
 try{
  const result=await api('accept',match,{invite});
  if(!/^p[1-6]$/.test(result.seat)||typeof result.ticket!=='string')throw Error('Nevažeće novo mesto');
  remember(match,result.seat,result.wave);
  const connected=game()?.connectSaved?.(match,result.seat,result.ticket)===true;
  if(connected&&result.waitForWave)notice('Pridružio si se sobi. Čekaš sledeći talas.');
  return connected;
 }catch(e){notice('Poziv nije prihvaćen: '+String(e.message||e).slice(0,68));return false}
}
async function invite(){
 const session=game()?.mpSession;
 if(!game()?.active||game()?.solo||!MATCH.test(session?.match||''))return null;
 try{
  const result=await api('invite',session.match);
  const url=new URL(location.href);
  url.searchParams.set('mpInvite',session.match+'.'+result.invite);url.hash='';
  const link=url.toString();
  if(navigator.share)await navigator.share({title:'Noćna straža · MP poziv',url:link}).catch(()=>{});
  else if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(link).catch(()=>window.prompt('Kopiraj MP pozivnicu:',link));
  else window.prompt('Kopiraj MP pozivnicu:',link);
  return link;
 }catch(e){notice('Poziv nije poslat: '+String(e.message||e).slice(0,70));return null}
}
function refresh(){
 const original=document.getElementById('ns259ResumeNewBtn'),root=original?.parentElement;
 if(root){
  let btn=document.getElementById('ns265ResumeMpBtn');
  if(!btn){btn=document.createElement('button');btn.id='ns265ResumeMpBtn';btn.type='button';btn.className=original.className;
   original.insertAdjacentElement('afterend',btn);
   btn.addEventListener('click',async()=>{
    const runs=savedRuns();if(!runs.length)return;
    let ix=0;
    if(runs.length>1){
     const options=runs.map((r,i)=>(i+1)+'. Talas '+r.wave+' · '+r.match.slice(0,8)).join('\n');
     const value=window.prompt('Izaberi multiplayer partiju:\n'+options,'1');
     if(value===null)return;ix=Number(value)-1;
     if(!Number.isInteger(ix)||ix<0||ix>=runs.length)return;
    }
    await resume(runs[ix].match);
   });
  }
  const runs=savedRuns();btn.hidden=!runs.length;
  if(runs.length)btn.textContent='CONTINUE RUN · MULTIPLAYER · TALAS '+runs[0].wave+(runs.length>1?' (+'+(runs.length-1)+')':'');
 }
 const menu=document.getElementById('ns158Menu');
 if(menu){
  let save=document.getElementById('ns265MpSaveExit'),add=document.getElementById('ns265MpInvite');
  if(!save){save=document.createElement('button');save.id='ns265MpSaveExit';save.type='button';
   save.textContent='SAČUVAJ MP I IZAĐI · GLASANJE';
   save.addEventListener('click',()=>{if(game()?.saveExitVote?.(true))notice('Predloženo čuvanje · svi prisutni moraju potvrditi')});menu.appendChild(save)}
  if(!add){add=document.createElement('button');add.id='ns265MpInvite';add.type='button';
   add.textContent='POZOVI IGRAČA U MP';add.addEventListener('click',()=>void invite());menu.appendChild(add)}
  const active=game()?.active&&!game()?.solo;
  save.hidden=!active;add.hidden=!active;
 }
}
let pendingLink=null;
function checkLink(){
 if(pendingLink||!uid()||!cloud()?.online||game()?.busy)return;
 const value=new URLSearchParams(location.search).get('mpInvite')||'';
 const match=/^([a-f0-9]{24})\.([a-f0-9]{36})$/.exec(value);
 if(!match)return;
 pendingLink=value;
 const url=new URL(location.href);url.searchParams.delete('mpInvite');
 history.replaceState(null,'',url.pathname+url.search+url.hash);
 if(window.confirm('Pridružiš se sačuvanoj multiplayer partiji?'))void accept(match[1],match[2]);
}
window.NS265_MP={savedRuns,remember,finish,resume,invite,accept,refresh};
function init(){refresh();checkLink();setInterval(()=>{refresh();checkLink()},7000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();