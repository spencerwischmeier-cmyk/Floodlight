import subprocess,time,shutil,os,tempfile
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=tempfile.mkdtemp();W=T+'/web';shutil.copytree(R+'/web',W);shutil.copytree(R+'/tools',T+'/tools')
def serve():return subprocess.Popen(['python3','-m','http.server','8140','-d',W],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
srv=serve();time.sleep(1);A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'];U='http://localhost:8140/'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A);c=b.new_context(viewport={'width':393,'height':760},has_touch=True,is_mobile=True);pg=c.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:300]));pg.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' else None)
    up=lambda:(pg.wait_for_function('window.__game',timeout=90000),pg.evaluate('__game.scale=.4'))
    pg.goto(U,wait_until='commit');up();pg.wait_for_function('navigator.serviceWorker.controller',timeout=60000);pg.wait_for_timeout(500);print('first visit:',pg.inner_text('#toast'))
    print('font',pg.evaluate("document.fonts.check('700 20px \"Saira Condensed\"')"),'cached',pg.evaluate("caches.keys().then(async k=>k[0]+' '+(await (await caches.open(k[0])).keys()).length)"))
    cdp=c.new_cdp_session(pg);m=cdp.send('Page.getAppManifest');print('manifest errors',m['errors']);print('install blockers',cdp.send('Page.getInstallabilityErrors')['installabilityErrors'])
    srv.terminate();srv.wait();pg.reload(wait_until='commit');up();pg.wait_for_timeout(800);pg.tap('#menu [data-g="1"]');pg.wait_for_timeout(6000);print('OFFLINE siege running, zombies',pg.evaluate('__game.S[11]'),pg.evaluate('JSON.stringify([Sound.state.buf,Sound.state.playing])'))
    # Ship an update while a game is running.
    srv=serve();time.sleep(1);open(W+'/game.js','a').write('\nwindow.__v2 = true;\n');subprocess.run(['node',T+'/tools/pwa.mjs'],check=True,stdout=subprocess.DEVNULL)
    pg.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update())');pg.wait_for_timeout(4000);print('mid-game:',pg.inner_text('#toast'),'| still playing',pg.evaluate('__game.playing'),'| v2',pg.evaluate('!!window.__v2'))
    pg.evaluate('__game.title()');pg.wait_for_timeout(4000);up();print('back at menu, v2 loaded:',pg.evaluate('!!window.__v2'));print('errors',[e for e in errs if 'ERR_CONNECTION' not in e][:4]);c.close()
    c=b.new_context(viewport={'width':393,'height':852},has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1');pg=c.new_page();pg.goto(U,wait_until='commit');up();pg.wait_for_timeout(600);print(pg.inner_text('#menu').replace('\n',' | '));pg.screenshot(path='/tmp/i1.png',timeout=90000);pg.tap('#menu .slim');pg.wait_for_timeout(500);pg.screenshot(path='/tmp/i2.png',timeout=90000);pg.tap('#pRow button');print('sheet closed',not pg.is_visible('#pause'));b.close()
finally:srv.terminate();shutil.rmtree(T)
