'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('public/index.html','utf8');
const arena=fs.readFileSync('public/v140-net-mode.js','utf8');
const auth=fs.readFileSync('public/auth-v82.js','utf8');
const version=Number(html.match(/name="ns-release" content="(\d+)"/)?.[1]);
const manifest=JSON.parse(fs.readFileSync('docs/release-control.json','utf8'));
assert([268,270].includes(version),'supported release');assert.equal(version,manifest.version);
assert(html.includes('<title>Night Watch v'+version));
assert(html.includes('v140-net-mode.js?v='+version+'&amp;release='+version));
assert(html.includes('v165-classic-voice.js?v='+version+'&amp;ui='+version));
assert(html.includes('v115-village.js?v='+version+'&amp;ui='+version));
for(const id of ['ns265MpRuns','ns265MpSelect','ns265ResumeMpBtn','ns265JoinInviteBtn'])
 assert(html.includes('id="'+id+'"'),id);
for(const text of ['ns265AttachMpMenu()','ns265RefreshSavedMpMenu()','ns265ResumeMp(match)',
 'ns265AcceptMpInvite(value)','ns265RememberMp(N.match,N.id',
 "if(m.t==='joinQueued')","if(m.t==='runSaved')","if(m.t==='saveVote')",
 'ns265InviteMp()', "t:'saveExitVote'", "await ns265AuthToken()"])
 assert(arena.includes(text),text);
assert.match(auth,/async arenaToken\(\)/,'Firebase token exposed via dedicated cloud API');
assert.match(auth,/currentUser\.emailVerified/,'verified sign-in required before persistent MP');
assert.match(auth,/currentUser\.getIdToken\(\)/,'short-lived signed Firebase ID token forwarded');
assert.match(arena,/N\.ws!==ws\|\|ws\.readyState!==1/,'stale async auth handshakes never send data');
const start=arena.indexOf('// BEGIN V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT');
const end=arena.indexOf('// END V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT',start);
assert(start>0&&end>start);
const client=arena.slice(start,end);
new vm.Script(client);
assert.match(client,/ns265_mp_/,'each persistent multiplayer run has its own cloud pointer');
assert.match(client,/schema:265,account,match,seat/,'per-run records bind the owning account');
assert.match(client,/active:false,savedAt:Date.now\(\)/,'finished runs write terminal tombstones');
assert.match(client,/old\?\.active===false/,'late packets cannot resurrect completed runs');
assert.doesNotMatch(client,/localStorage\.setItem\([^\n]*(?:authToken|ticket)/,'no account tokens or room tickets persisted');
assert.match(client,/ns265MpCall\('resume'/,'resume obtains server-revalidated ticket');
assert.match(client,/ns265MpCall\('accept'/,'invitation revalidated by server');
assert.match(client,/const link=new URL\(location\.href\);link\.search='';link\.hash='';/,
 'invite URL must preserve the exact deployed game subpath and drop stale query/hash');
assert.doesNotMatch(client,/revivesUsed\s*=|\.xp\s*\+=|N\.soloMobs\s*=/,
 'MP helper must not modify authoritative health, kills, XP or mobs');
assert.match(arena,/savedSolo:ns263SavedSolo,resumeSolo:ns263ResumeSolo/,
 'older New Zone SOLO save remains separate');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
 .filter(m=>!/\bsrc=/.test(m[1]));
for(const match of scripts)new vm.Script(match[2]);
// V267 preview never falls back to production when Cloudflare changes branch names.
const previewStart=arena.indexOf('const EXP_PREVIEW_RELAY=');
const previewEnd=arena.indexOf('// BEGIN V265 AUTHENTICATED PERSISTENT MULTIPLAYER CLIENT',previewStart);
assert(previewStart>0&&previewEnd>previewStart,'preview routing function available');
const previewSnippet=arena.slice(previewStart,previewEnd);
const previewCtx={location:{hostname:'nocna-straza-v77.stefanstevic1996.workers.dev',search:''},URLSearchParams};
vm.createContext(previewCtx);
vm.runInContext(previewSnippet+';this.isPreview=arenaPreviewRequested();',previewCtx);
assert.equal(previewCtx.isPreview,false,'canonical LIVE domain uses production relay');
previewCtx.location.hostname='feature-v267-persistent-mp-nocna-straza-v77.stefanstevic1996.workers.dev';
assert.equal(vm.runInContext('arenaPreviewRequested()',previewCtx),true,'named V267 Preview uses isolated relay');
previewCtx.location.hostname='feature-v268-cave-pressure-nocna-straza-v77.stefanstevic1996.workers.dev';
assert.equal(vm.runInContext('arenaPreviewRequested()',previewCtx),true,'named V268 Preview uses isolated relay');
previewCtx.location.hostname='pr-75-nocna-straza-v77.stefanstevic1996.workers.dev';
assert.equal(vm.runInContext('arenaPreviewRequested()',previewCtx),true,'new PR Preview uses isolated relay even if URL changes');
previewCtx.location.hostname='nocna-straza-v77-qa-branch.stefanstevic1996.workers.dev';
assert.equal(vm.runInContext('arenaPreviewRequested()',previewCtx),true,'alternative Preview hostname uses isolated relay');
previewCtx.location.hostname='some-other-game.stefanstevic1996.workers.dev';
assert.equal(vm.runInContext('arenaPreviewRequested()',previewCtx),false,'unrelated site is not treated as Noćna Straža Preview');
previewCtx.location.hostname='nocna-straza-v77.stefanstevic1996.workers.dev';
previewCtx.location.search='?arenaPreview=1';
assert.equal(vm.runInContext('arenaPreviewRequested()',previewCtx),true,'explicit staging opt-in remains possible');
previewCtx.location.search='';
console.log('V265 MP CLIENT PASS: signed identity, saved-run list, 6-seat invite actions, vote, exact version and Classic/SOLO isolation');
