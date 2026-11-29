'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const git = (...args) => execFileSync('git', args, {encoding:'utf8',maxBuffer:16*1024*1024}).trim();
const read = p => fs.readFileSync(p,'utf8');
const manifestPath = 'docs/release-control.json';
const m = JSON.parse(read(manifestPath));
const sha = /^[0-9a-f]{40}$/;
const validVersion = v => Number.isSafeInteger(v) && v >= 266;
function validateManifest(x) {
  assert(['client','relay'].includes(x.role),'unknown role');
  assert(validVersion(x.version) && x.peerVersion === x.version,'client / relay release mismatch');
  assert(validVersion(x.publishedVersion) && x.publishedVersion <= x.version,'invalid published version');
  for(const k of ['publishedClient','publishedRelay','backupClient','backupRelay']) assert(sha.test(x[k]),'missing full SHA: '+k);
  assert(Array.isArray(x.changes) && x.changes.length,'missing change register');
  assert(x.changes.every(c=>validVersion(c.version)&&c.version<=x.version&&typeof c.description==='string'&&c.description.trim().length>=12),'invalid change entry');
  assert.equal(x.changes.at(-1).version,x.version,'current candidate not registered');
}
validateManifest(m);
if(m.role==='client'){
  const h=read('public/index.html'), log=read('public/development-log.md'), reg=read('docs/RELEASE-REGISTER.md');
  for(const [name,re] of [['title',/<title>Night Watch v(\d+)\b/],['menu',/id="ns102MenuVersion"[^>]*>[^<]*VERZIJA V(\d+)\b/],['meta',/name="ns-release" content="(\d+)"/]]) assert.equal(Number(h.match(re)?.[1]),m.version,name+' release mismatch');
  assert.equal(Number(log.match(/current-release:\s*(\d+)/)?.[1]),m.version,'development log version mismatch');
  assert(new RegExp('^### V'+m.version+'\\b','m').test(log),'candidate missing from development history');
  for(const key of ['publishedClient','publishedRelay','backupClient','backupRelay']) assert(reg.includes(m[key]),'published or rollback pair missing from release register: '+key);
  assert(new RegExp('^## V'+m.publishedVersion+'\\b','m').test(reg),'published version missing from register');
}else{
  const index=read('index.js');
  assert.equal(Number(index.match(/\barenaRelease\s*:\s*(\d+)\b/)?.[1]),m.version,'relay health release mismatch');
}
const base=process.env.VERSION_BASE;
const head=process.env.VERSION_HEAD || 'HEAD';
const isRuntime = p => m.role==='client' ? p.startsWith('public/') && p!=='public/development-log.md' : /^(?:[^/]+\.(?:js|mjs|cjs|json|jsonc|toml)|src\/)/.test(p) && p!=='package-lock.json';
if(base && !/^0+$/.test(base)){
  assert(sha.test(base),'invalid base ref');
  const commits=git('rev-list','--no-merges',base+'..'+head).split('\n').filter(Boolean);
  for(const c of commits){
    const msg=git('show','-s','--format=%B',c);
    assert(/\bv\d+\b/i.test(msg),'commit missing version: '+c);
  }
  const paths=git('diff','--name-only',base,head).split('\n').filter(Boolean);
  let old=null;
  try{old=JSON.parse(git('show',base+':'+manifestPath));}catch(e){if(!String(e.stderr||'').includes('does not exist')&&!String(e.stderr||'').includes('exists on disk')) throw e;}
  if(old){
    validateManifest(old);
    assert(m.version>=old.version,'release downgrade');
    assert(m.publishedVersion>=old.publishedVersion,'published release downgrade');
    assert.deepEqual(m.changes.slice(0,old.changes.length),old.changes,'existing release history modified');
    if(paths.some(isRuntime)){
      assert(m.version>old.publishedVersion,'runtime changes require a new candidate version');
      assert(m.changes.length>old.changes.length,'runtime changes must be recorded');
      if(m.role==='client') assert(paths.includes('public/development-log.md'),'update development log');
    }
    if(m.publishedVersion>old.publishedVersion) assert(m.publishedClient!==old.publishedClient && m.publishedRelay!==old.publishedRelay,'new published version needs a new artifact pair');
  }else if(paths.some(isRuntime)){
    throw Error('Initial version control adoption must not include runtime changes');
  }
}
if(process.env.VERSION_TAG){
  assert.equal(process.env.VERSION_TAG,'V'+m.version,'release tag differs from candidate version');
  const registered=JSON.parse(git('show','refs/remotes/origin/main:'+manifestPath));
  validateManifest(registered);
  assert.equal(registered.role,m.role,'registry role mismatch');
  assert.equal(m.version,registered.publishedVersion,'cannot tag an unregistered or unpublished candidate');
  const target=git('rev-parse',head+'^{commit}');
  assert.equal(target,m.role==='client'?registered.publishedClient:registered.publishedRelay,'tag must target registered published artifact');
}
console.log('PASS release control: '+m.role+' V'+m.version+' / peer V'+m.peerVersion);
