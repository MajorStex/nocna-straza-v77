'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const arena=fs.readFileSync(path.join(__dirname,'../public/v140-net-mode.js'),'utf8');
const begin=html.indexOf('const NS252_SOLO_SHARE=(()=>{');
const end=html.indexOf('window.NS252_SOLO_SHARE=NS252_SOLO_SHARE;',begin);
assert(begin>0&&end>begin,'solo share controller exists');
const source=html.slice(begin,end)+'\nNS252_SOLO_SHARE;';
assert.match(arena,/<button id="ns265OpenMp" type="button">⌁ OTVORI MULTIPLAYER<\/button>/);
assert.match(arena,/openMp.hidden=!N.solo\|\|N.phase!=='running'/);
assert.match(arena,/window.NS252_SOLO_SHARE\?\.open\?\.\(\)/);
assert.match(arena,/if\(window.NS252_SOLO_SHARE\?\.open\?\.\(\)\)closeArenaMenu\(\)/);
assert.match(arena,/link.searchParams.set\('join',code\)/);
let notifications=[],hostClicks=0,stops=0,lobbyShows=0,socialSends=0,rendered=0;
const NET={role:null,phase:'idle',code:'',clients:new Map()};
const controls=Object.fromEntries(['ns92Public','ns92Locked','ns92Max','mpNameInput','hostBtn','roomCode'].map(id=>[id,{checked:true,value:'',disabled:false,textContent:'',click(){hostClicks++;NET.role='host';NET.phase='connecting';}}]));
const window={NS140_ARENA:{solo:true,active:true}};
const ctx={
 window,NET,G:{mode:'play'},SOCIAL:{pendingInvite:null},selectedMode:'normal',
 $:id=>controls[id]||null,
 toast:s=>notifications.push(s),
 socialFriend:id=>id==='friend-1',
 getActiveAccount:()=>({name:'Test Hero'}),
 NS92_DIR:{publish:()=>{}},
 sendSocialStatus:()=>socialSends++,
 NS96_INVITES:{render:()=>rendered++,invite:()=>true},
 NS252_NOTICE:{show:()=>{}},
 sendFriendInvite:()=>true,
 showLobbyUI:()=>lobbyShows++,
 ns249ArenaFinished:()=>{},
 closeNet:()=>{stops++;NET.role=null;NET.phase='idle';}
};
const share=vm.runInNewContext(source,ctx);
assert.equal(share.open(),true,'SOLO creates background room directly');
assert.equal(hostClicks,1,'only one host creation');
assert.equal(window.NS140_ARENA.active,true,'solo engine not stopped');
assert.equal(share.active,true);
assert.equal(share.open(),false,'no duplicate room while connecting');
assert.equal(hostClicks,1);
NET.role='host';NET.phase='lobby';NET.code='ABC234';
assert.equal(share.onLobbyUi(),true,'solo is not moved to lobby early');
assert.equal(controls.roomCode.textContent,'ABC234');
assert.equal(socialSends,1);assert.equal(rendered,1);
assert.equal(lobbyShows,0,'combat stays visible until run ends');
assert.equal(share.open(),true,'already-open room is idempotent');
assert.equal(hostClicks,1);
assert.equal(share.onSoloEnd(),true,'end moves waiting room to lobby');
assert.equal(lobbyShows,1);
assert.equal(share.active,false);
NET.role=null;NET.phase='idle';NET.code='';
assert.equal(share.open(),true,'new solo room can be created after end');
share.failed();
assert.equal(stops,1,'failed room creation releases online connection');
assert.equal(share.active,false);
assert.equal(window.NS140_ARENA.active,true,'failed room does not kill solo');
assert.equal(share.invite('wrong'),false,'unknown friend cannot be invited');
console.log('V265 solo Open Multiplayer QA: PASS');
