import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8123','-d',__import__('os').path.dirname(__file__)+'/../web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    pg=b.new_context(viewport={'width':393,'height':760},has_touch=True,is_mobile=True).new_page();errs=[]
    pg.on('console',lambda m: errs.append(m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None);pg.on('pageerror',lambda e:errs.append('PE '+str(e)[:500]))
    pg.route('https://**',lambda r:r.abort());pg.goto('http://localhost:8123/index.html',wait_until='commit');pg.wait_for_function('window.__game',timeout=90000);pg.evaluate('__game.scale=0.5')
    st=lambda l:print(l,pg.evaluate('JSON.stringify(Sound.state)'))
    st('before tap');pg.touchscreen.tap(200,300);pg.wait_for_timeout(2500);st('title')
    pg.tap('#menu [data-g="0"]');pg.wait_for_timeout(2600);st('campaign')
    pg.evaluate('__game.cmd(4)');pg.wait_for_timeout(3500);st('night 1')
    pg.evaluate('__game.step(700)');pg.wait_for_timeout(2500);st('contact')
    pg.evaluate('__game.cmd(2,0,150,150)');pg.wait_for_timeout(900);st('mortar')
    pg.tap('#bMenu');pg.wait_for_timeout(600);print(pg.inner_text('#pRow').replace('\n',' | '));pg.get_by_role('button',name='Settings').last.tap();pg.wait_for_timeout(200);pg.evaluate("(()=>{const i=document.querySelector('#opts input');i.value=35;i.dispatchEvent(new Event('input'))})()");print('music now',pg.evaluate('Sound.vol.music'));pg.screenshot(path='/tmp/p.png',timeout=90000);pg.tap('#set [data-x]');pg.tap('#pRow button:nth-child(1)')
    for i in range(16):
        pg.evaluate('__game.step(300)');pg.wait_for_timeout(300)
        if pg.evaluate('__game.S[8]')>1:break
    pg.wait_for_timeout(3200);st('dawn')
    pg.evaluate('__game.title()');pg.wait_for_timeout(500);pg.tap('#menu [data-g="1"]');pg.wait_for_timeout(7000);st('siege')
    pg.evaluate('__game.cmd(2,3,60,150)');pg.wait_for_timeout(1000);st('hellfire')
    pg.evaluate('''()=>{const C=AudioContext.prototype;}''');print('errors',errs[:5]);b.close()
finally: srv.terminate()
