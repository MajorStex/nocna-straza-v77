import hashlib,json,os,re,subprocess,urllib.request
from pathlib import Path
suffix='.stefanstevic1996.workers.dev'
backup='backup-pre-v266-2026-11-28-'
old_client='44d3bd4dd69502519b47fd998ad7de1f5e5cb4fb'
old_relay='d68cf139719a3686b626c9234d7ca83c60dfb711'
def read(url):
    req=urllib.request.Request(url+('?qa='+os.environ.get('GITHUB_SHA','manual')),headers={'Cache-Control':'no-cache','User-Agent':'NocturnaRollbackReadOnly/1.0'})
    with urllib.request.urlopen(req,timeout=20) as response: return response.read()
def sha(data): return hashlib.sha256(data).hexdigest()
for prefix in ['',backup]:
    client='https://'+prefix+'nocna-straza-v77'+suffix+'/'
    relay='https://'+prefix+'nocna-straza-relay'+suffix+'/health'
    for name in ['index.html','v140-net-mode.js','v159-voice.js','v165-classic-voice.js','v171-character-creator.js','v178-workshop-social.js']:
        expected=subprocess.check_output(['git','show',old_client+':public/'+name])
        actual=read(client+('' if name=='index.html' else name))
        assert sha(expected)==sha(actual),(prefix,name,'old assets differ from backup')
        if name=='index.html': assert b'<meta name="ns-release" content="264"' in actual
    h=json.loads(read(relay))
    assert h.get('ok') and h.get('arenaRelease')==255 and h.get('arenaBuild')==168,(prefix,h)
    assert h.get('arenaQa',{}).get('ok') is True,(prefix,h)
    assert h.get('arenaQa',{}).get('commit')==old_relay,(prefix,h)
    print('ROLLBACK BASELINE PASS',prefix or 'production',old_client,old_relay,flush=True)
print('Rollback baseline and backup Preview verified; no production write or actual rollback performed.')
