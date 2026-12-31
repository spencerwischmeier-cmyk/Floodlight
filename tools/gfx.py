# Cycles the Graphics setting in a running game and checks that the renderer comes back each time, also after a reload: python3 tools/gfx.py (real GPU; PORT as in look.py).
import subprocess,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));port=int(os.environ.get('PORT','8156'));srv=subprocess.Popen(['python3','-m','http.server',str(port),'-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--ignore-gpu-blocklist','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--enable-gpu'])
    w=b.new_page();w.goto(f'http://localhost:{port}/',wait_until='commit');w.wait_for_timeout(2500);w.close()
    g=b.new_context(viewport={'width':900,'height':600},service_workers='block').new_page();g.on('pageerror',lambda e:print('PE',str(e)[:600]));g.on('console',lambda m:m.type=='error' and print(m.text[:500]))
    g.goto(f'http://localhost:{port}/',wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.evaluate('__game.play(1)');g.wait_for_timeout(1500)
    look=lambda:g.evaluate("[__game.gfx,__game.lite,+__game.scale.toFixed(2),document.querySelector('#view').getContext('webgl2').isContextLost(),document.querySelector('#fail').hidden]")
    print('start',look())
    for i in range(3):
        g.click('#bMenu');g.wait_for_timeout(200);k=g.locator('#pRow button',has_text='Graphics');k.click();g.wait_for_timeout(2500);print(k.inner_text(),look());g.click('#pRow button:nth-child(1)');g.wait_for_timeout(800)
    g.click('#bMenu');k=g.locator('#pRow button',has_text='Graphics');k.click();k.click();g.wait_for_timeout(2500);print('two quick taps',look());g.reload(wait_until='commit');g.wait_for_function('window.__game',timeout=60000);g.wait_for_timeout(800);print('after reload',look());b.close()
finally: srv.terminate()
