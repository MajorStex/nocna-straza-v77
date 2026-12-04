'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const srcs=Object.fromEntries(['public/v140-net-mode.js','public/v152-arena-audio.js','public/index.html'].map(p=>[p,fs.readFileSync(p,'utf8')]));

const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
const net=srcs['public/v140-net-mode.js'],audio=srcs['public/v152-arena-audio.js'],html=srcs['public/index.html'];
const gain=new Function(part(audio,'function teamAudioGain(','// Bounded fallback')+';return teamAudioGain')();
assert.equal(gain(0),1);assert(gain(100)>gain(500));assert(gain(500)>gain(4000));assert(gain(6000)>=.12);
const cue=new Function(part(net,'function arenaTeamCue(','const teamAudioState')+';return arenaTeamCue')();
const p={tick:100,wave:5,online:true,hp:100,maxHp:100,knocked:false,finalDead:false,kills:0,level:1,attackTick:80};
const next=extra=>({...p,tick:102,...extra});
assert.equal(cue(p,next({attackTick:101})),'attack');assert.equal(cue(p,next({hp:90})),'hurt');assert.equal(cue(p,next({hp:20})),'lowHp');assert.equal(cue(p,next({kills:1})),'kill');assert.equal(cue(p,next({knocked:true,hp:0})),'dead');assert.equal(cue({...p,knocked:true,hp:0},next({hp:50})),'revive');assert.equal(cue(p,next({tick:100,hp:10})),null);assert.equal(cue(p,next({tick:200,hp:10})),null);assert.equal(cue(p,next({online:false,hp:10})),null);
const utterances=[],fallback=[];const speech={speaking:false,pending:false,getVoices:()=>[],speak:u=>utterances.push(u)};
const window={speechSynthesis:speech,SpeechSynthesisUtterance:class{},NS152_AUDIO:{sound:true,teamAudioGain:gain,playTeamBark:(...x)=>{fallback.push(x);return true}}};
const cfgSettings={voice:true,sfxVolume:.8},CoopVoice={hear:true},doc={hidden:false};
const voice=new Function('window','SpeechSynthesisUtterance','cfgSettings','CoopVoice','document','VOICE_PROMPTS','clamp',part(html,'function arenaTeammateVoice(','function voiceSetNotice')+';return arenaTeammateVoice')(window,window.SpeechSynthesisUtterance,cfgSettings,CoopVoice,doc,{attack:'For the guard!',hurt:'Ouch'},(v,a,b)=>Math.max(a,Math.min(b,v)));
assert(voice('attack',{},0,0));assert(voice('attack',{},4000,4000));assert(utterances[0].volume>utterances[1].volume);assert(utterances[1].volume>=.096);
assert.equal(voice('attack',{voiceEnabled:false},0,0),false);CoopVoice.hear=false;assert.equal(voice('attack',{},0,0),false);CoopVoice.hear=true;
speech.speaking=true;assert(voice('hurt',{},100,50));assert.equal(fallback.length,1);
window.speechSynthesis=null;assert(voice('attack',{},5000,1000));assert.equal(fallback.length,2);
assert(net.includes('arenaTeamAudioPulse(m.tick,arrived)'));assert(net.includes('heroRemote:id!==N.id'));assert(audio.includes("options.heroRemote===true?teamAudioGain(d)"));assert(html.includes('v152-arena-audio.js?v=269'));

console.log('V269 teammate audio PASS');
