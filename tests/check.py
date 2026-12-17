import os,json,threading,subprocess,tempfile
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/docs/'
errors=[]
def click(a):
 p.locator('[data-action="'+a+'"]').first.click()
def download(a):
 with p.expect_download() as dl: click(a)
 return json.loads(dl.value.path().read_text())
def upload(a,data):
 with p.expect_file_chooser() as f:click(a)
 f.value.set_files(dict(name='data.json',mimeType='application/json',buffer=json.dumps(data).encode()))
def start(ctx,url):
 page=ctx.new_page()
 page.set_default_timeout(3500)
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.goto(url)
 page.wait_for_selector('.phrase')
 return page
with sync_playwright() as pw,tempfile.TemporaryDirectory() as profile:
 opt=dict(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 ctx=pw.chromium.launch_persistent_context(profile,**opt)
 p=start(ctx,url)
 p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 for d,score in [('de','good'),('uk','again')]:
  click(d)
  p.wait_for_selector(".phrase[lang="+d+"]")
  for t in ['Phrase','Dialog','Wort']:
   assert t in p.locator('.meta').inner_text()
   assert p.locator('.phrase').get_attribute('lang')==d
   click('show');click(score)
   p.wait_for_selector('[data-action=show]')
 click('p4');saved=download('backup')
 assert len(saved['history'])==len(saved['progress'])==6
 assert saved['progress']['de:praxis-001']['reps']==1
 subprocess.run(['node','--input-type=module','-e',"""
 import {createEmptyCard,fsrs} from 'ts-fsrs'
 import {readFileSync} from 'node:fs'
 import assert from 'node:assert/strict'
 const db=JSON.parse(readFileSync(0,'utf8'))
 for(const {id,dir,log} of db.history){
 const t=new Date(log.review)
 const expected=fsrs({enable_fuzz:false}).next(createEmptyCard(t),t,dir==='de'?3:1)
 assert.deepEqual(JSON.parse(JSON.stringify(expected.card)),db.progress[dir+':'+id])
 }"""],input=json.dumps(saved).encode(),check=True)
 print('Both directions, 3 types and direct FSRS match')
 ctx.close()
 ctx=pw.chromium.launch_persistent_context(profile,**opt)
 ctx.set_offline(True)
 p=start(ctx,url);click('p4');assert download('backup')==saved
 print('Offline browser restart OK')
 p.clock.install()
 p.clock.fast_forward(61000)
 click('p1');assert 'Beim Arzt' in p.locator('.meta').inner_text()
 click('show');click('good');click('p4')
 after=download('backup');assert after['progress']['uk:praxis-001']['reps']==2
 assert after['progress']['de:praxis-001']==saved['progress']['de:praxis-001']
 print('Due queue and isolated second review OK')
 cards=download('export');cards['cards'][0]['topic']='Praxis'
 upload('import',cards);click('skip');assert download('backup')==after
 upload('import',cards);click('merge');updated=download('backup')
 assert updated['cards']==cards['cards'] and updated['progress']==after['progress']
 click('p2');p.locator('[data-action=edit0]').click()
 p.locator('[name=topic]').fill('Arzt')
 p.locator('form .primary').click();p.wait_for_selector('dialog',state='hidden')
 click('p4');after=download('backup')
 assert after['progress']==updated['progress'] and after['cards'][0]['topic']=='Arzt'
 ctx.close()
 print('Import and editing OK')
 b=pw.chromium.launch(**opt)
 ctx=b.new_context(viewport=dict(width=360,height=740))
 p=start(ctx,Path('Deutsche-Sprache-v0.1.html').resolve().as_uri())
 for n in range(5):
  click('p'+str(n));assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 msgs=[]
 def dialog(d):
  msgs.append(d.type);d.accept()
 p.on('dialog',dialog)
 upload('restore',after);p.wait_for_selector('aside')
 assert download('backup')==after
 broken=json.loads(json.dumps(after));broken['progress']={}
 upload('restore',broken);p.wait_for_timeout(200)
 assert msgs==['confirm','alert'] and download('backup')==after
 click('add');p.locator('[name=de]').fill('Hallo!')
 p.locator('form .primary').click();p.wait_for_selector('dialog',state='hidden')
 click('p2');assert 'Чернетка' in p.locator('article').first.text_content()
 p.reload();p.wait_for_selector('.phrase');click('p4');assert len(download('backup')['cards'])==13
 assert not errors,errors
 print('Standalone, mobile, new card, restore and corruption checks OK')
 click('new-deck')
 p.locator('[name=deckname]').fill('Мовний курс')
 p.locator('form .primary').click();p.wait_for_selector('dialog',state='hidden')
 assert p.locator('#deck').input_value()=='Мовний курс'
 click('add');p.locator('[name=de]').fill('Guten Abend');p.locator('[name=uk]').fill('Добрий вечір')
 p.locator('form .primary').click();p.wait_for_selector('dialog',state='hidden')
 click('p0');assert p.locator('.phrase').inner_text() in ['Guten Abend','Добрий вечір']
 click('card-menu');p.locator('dialog [data-action^=edit]').click()
 p.locator('[name=topic]').fill('Kurs');p.locator('form .primary').click()
 p.wait_for_selector('dialog',state='hidden')
 click('card-menu');p.locator('dialog [data-action^=delete]').click()
 p.wait_for_selector('dialog',state='hidden')
 assert p.locator('.phrase').count()==0
 p.locator('#deck').select_option('');p.wait_for_selector('.phrase')
 click('p4');final=download('backup')
 assert 'Мовний курс' in final['decks'] and len(final['cards'])==13
 assert not errors,errors
 print('Deck switching, creation, study edit and deletion OK')
