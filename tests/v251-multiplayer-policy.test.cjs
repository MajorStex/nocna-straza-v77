'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('public/index.html','utf8'),arena=fs.readFileSync('public/v140-net-mode.js','utf8'),voice=fs.readFileSync('public/v159-voice.js','utf8');
assert.equal(Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]),251,'release marker');
for(const script of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi))if(!/\bsrc=/.test(script[1]))new vm.Script(script[2]);
new vm.Script(arena);new vm.Script(voice);
for(const [src,label,needle] of [
 [html,'120s Classic reconnect',"(NET.phase==='lobby'?300000:120000)"],
 [html,'explicit READY START','function ns251RequestStart()'],
 [html,'host authenticates guest START',"if(data.t==='ns251StartRequest')"],
 [html,'host checks READY',"NET.readyPlayers.get(assigned)===true&&NET.localReady===true"],
 [html,'Village watch button','function ns251RenderSpectateButton()'],
 [html,'authenticated watch ticket',"NET.ns251Spectator=/^[a-f0-9]{24}$/"],
 [html,'fighter then Village host',"NET.clients.get(id)?.open||NET.waitingPeers.get(id)?.conn?.open"],
 [html,'priority active fighter','Number(b.inGame===true)-Number(a.inGame===true)'],
 [arena,'read-only viewer','function spectate(access)'],
 [arena,'read-only handshake',"t:'spectateHello'"],
 [arena,'no view commands','!N.spectating&&!N.netStalled'],
 [arena,'no view awards','N.solo||N.spectating||N.mpResult'],
 [arena,'server-end only waiter promotion','return {releaseWaiters:verifiedEnd,handoff,verifiedEnd};'],
 [voice,'unified voice gain','return session&&testSeat(id)?.86:0;']
])assert.ok(src.includes(needle),'missing '+label);
const auto=html.slice(html.indexOf('function scheduleLobbyAutoStart(){'),html.indexOf('function broadcastLobby(){'));
assert.doesNotMatch(auto,/startLobbyMatch\(/,'two READY players must not auto-start');
assert.ok(html.includes("const access=selectedMode==='arena140'?window.NS140_ARENA?.spectatorAccess:null"));
assert.ok(html.includes("if(NET.role==='host')return startLobbyMatch()"));
console.log('V251 MULTIPLAYER POLICY PASS: manual READY START, viewers, host priority, 120s recovery, global voice');
