from playwright.sync_api import sync_playwright
U='http://localhost:8123/index.html'
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    cx=b.new_context(viewport={'width':393,'height':760},has_touch=True,is_mobile=True); pg=cx.new_page()
    errs=[]
    pg.on('console',lambda m: errs.append(m.text[:400]) if m.type=='error' and 'ERR_FAILED' not in m.text else None); pg.on('pageerror',lambda e:errs.append('PE '+str(e)[:600]))
    pg.add_init_script("window.__pad=null;navigator.getGamepads=()=>[window.__pad];")
    pg.route('https://**',lambda r:r.abort()); pg.goto(U,wait_until='commit'); pg.wait_for_function('window.__game',timeout=90000); pg.evaluate('__game.scale=0.7')
    pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/u0.png',timeout=90000)
    S=lambda i:pg.evaluate(f'__game.S[{i}]')
    pg.tap('#menu [data-g="0"]'); pg.wait_for_timeout(1500); pg.tap('#aBuild')
    s0=S(0); pg.tap('#items button:nth-child(1)'); pg.wait_for_timeout(400); pg.touchscreen.tap(196,330); pg.wait_for_timeout(700); print('gun nest cost',s0,'->',S(0), pg.inner_text('#toast'))
    pg.screenshot(path='/tmp/u1.png',timeout=90000)
    pg.tap('#act'); pg.tap('#aBuild'); pg.tap('#tabs button:nth-child(4)'); pg.tap('#items button:nth-child(1)'); s0=S(0); ver=S(18)
    pg.evaluate("""()=>{const c=document.querySelector('#view'),f=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:5,pointerType:'touch',clientX:x,clientY:y,bubbles:true,button:0,buttons:1}));c.setPointerCapture=()=>{};f('pointerdown',130,250);for(let i=0;i<=12;i++)f('pointermove',130+i*10,250);f('pointerup',250,250)}""")
    pg.wait_for_timeout(700); print('wall drag',s0,'->',S(0),'buildings changed',S(18)-ver)
    pg.tap('#act'); pg.tap('#go'); pg.wait_for_timeout(700); print('night',S(9)); 
    s0=S(0); pg.evaluate('__game.cmd(0)'); pg.tap('#aStrike'); pg.tap('#strikes button:nth-child(1)'); pg.wait_for_timeout(300); pg.touchscreen.tap(196,300); pg.wait_for_timeout(600); print('mortar',s0,'->',S(0),'cooldown',S(21))
    pg.tap('#bMenu'); pg.wait_for_timeout(400); pg.tap('#pRow button:nth-child(2)'); pg.wait_for_timeout(500); print('upgrades from pause',pg.is_visible('#lab')); pg.screenshot(path='/tmp/u2.png',timeout=90000); pg.tap('#labX')
    pg.tap('#bMenu'); pg.wait_for_timeout(400); print('paused', pg.is_visible('#pause')); pg.tap('#pRow button:nth-child(1)')
    # Controller
    pg.evaluate("window.press=(i,ax)=>{window.__pad={connected:true,axes:ax||[0,0,0,0],buttons:Array.from({length:18},(_,j)=>({pressed:j===i,value:j===i?1:0}))}};press(5)"); pg.wait_for_timeout(500); pg.evaluate('press(-1)'); pg.wait_for_timeout(500)
    pg.evaluate('press(-1,[0.9,0.4,0,0])'); pg.wait_for_timeout(900); pg.evaluate('press(-1)'); pg.wait_for_timeout(300); s0=S(0); pg.evaluate('press(0)'); pg.wait_for_timeout(500); pg.evaluate('press(-1)'); print('pad place',s0,'->',S(0),pg.inner_text('#keys'),'|',pg.inner_text('#info')); pg.screenshot(path='/tmp/u3.png',timeout=90000)
    pg.evaluate('press(9)'); pg.wait_for_timeout(500); pg.evaluate('press(-1)'); print('pad pause',pg.is_visible('#pause')); pg.wait_for_timeout(300); pg.evaluate('press(0)'); pg.wait_for_timeout(400); pg.evaluate('press(-1);'); print('resumed',not pg.is_visible('#pause'))
    # Dawn save and reload
    pg.evaluate("""()=>{const g=__game;}"""); 
    for i in range(20):
        pg.evaluate('__game.step(300)'); pg.wait_for_timeout(700)
        if S(8)>1: break
    pg.wait_for_timeout(800)
    print('day',S(8),'kills',S(14),'saved',pg.evaluate("(localStorage.getItem('floodlight-save')||'').length"))
    pg.reload(wait_until='commit'); pg.wait_for_function('window.__game',timeout=90000); pg.wait_for_timeout(1000); print(pg.inner_text('#menu')); 
    if pg.query_selector('[data-g="load"]'): pg.tap('[data-g="load"]'); pg.wait_for_timeout(1200); print('loaded day',S(8),'sup',S(0),'crew',S(3),S(2))
    pg.screenshot(path='/tmp/u4.png',timeout=90000)
    print('errors',errs[:6]); b.close()
