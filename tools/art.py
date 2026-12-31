# Draws the app icon and captures the install and share pictures from the running game.
import subprocess,time,random,math,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));I=R+'/web/icons/'
random.seed(8)
def body(x,y,s,c,lean=0):
    return f'<g transform="translate({x:.1f} {y:.1f}) scale({s:.3f}) rotate({lean:.1f})" fill="{c}"><path d="M-9 -74q0 -13 11 -13t11 13v9q0 9 -8 11l22 7q9 3 13 -4l12 -19 9 5 -11 25q-5 9 -16 8l-13 -2 1 34 7 40h-13l-10 -34 -8 34h-14l4 -42 -3 -38q-1 -12 9 -16l3 -2q-6 -4 -6 -11z"/></g>'
def icon(pad):
    k=512;z=1-pad*2;crowd=''
    for row,(y,s,n,c) in enumerate([(372,.62,11,'#6d5a2c'),(420,.86,9,'#3f3519'),(484,1.18,7,'#12130c')]):
        for i in range(n): crowd+=body((i+.5)/n*640-50+random.uniform(-14,14),y+random.uniform(-6,6),s*random.uniform(.92,1.08),c,random.uniform(-7,7))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="n" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#1c2f3d"/><stop offset="1" stop-color="#070b0c"/></linearGradient><linearGradient id="b" gradientUnits="userSpaceOnUse" x1="150" y1="120" x2="350" y2="470"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#ffd878" stop-opacity=".92"/><stop offset="1" stop-color="#f0a838" stop-opacity=".62"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="#fff8dc"/><stop offset=".25" stop-color="#ffdf90" stop-opacity=".75"/><stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient></defs>
<rect width="512" height="512" fill="url(#n)"/><g transform="translate({k*pad} {k*pad}) scale({z})"><path d="M128 146L182 96L760 420V760H60z" fill="url(#b)"/>{crowd}<circle cx="152" cy="122" r="150" fill="url(#g)"/>
<g transform="rotate(-49 128 104)"><rect x="70" y="62" width="116" height="84" rx="12" fill="#20292b"/><rect x="60" y="78" width="16" height="52" rx="5" fill="#0d1213"/><rect x="82" y="146" width="92" height="13" rx="4" fill="#fffdf0"/></g><path d="M96 96L-90 330" stroke="#20292b" stroke-width="26"/></g></svg>'''
srv=subprocess.Popen(['python3','-m','http.server','8131','-d',R+'/web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    for n,s,pad in [('icon-512',512,0),('icon-192',192,0),('icon-180',180,0),('maskable-512',512,.1)]:
        random.seed(8);pg=b.new_page(viewport={'width':s,'height':s});pg.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{s}px;height:{s}px}}</style>'+icon(pad));pg.screenshot(path=I+n+'.png');pg.close()
    def shot(w,h,dpr,js,out,wait,title=False):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,service_workers='block');pg=c.new_page();pg.goto('http://localhost:8131/',wait_until='commit');pg.wait_for_function('window.__game',timeout=90000);pg.evaluate('__game.scale=.35');pg.evaluate(js);pg.wait_for_timeout(wait)
        pg.evaluate(f"__game.scale={dpr};document.querySelector('#toast').style.display='none'");pg.wait_for_timeout(6000);pg.screenshot(path=I+out,type='jpeg',quality=84,timeout=120000);c.close()
    cam="const c=__game.cam;"
    shot(393,760,2,"__game.play(1)",'shot-tall.jpg',9000)
    shot(1280,720,1,"__game.play(1);"+cam+"c.d=104;c.x-=(c.x-128)*.35;c.z-=(c.z-128)*.35;setTimeout(()=>__game.cmd(2,1,c.x+(c.x-128)*.9,c.z+(c.z-128)*.9),8600)",'shot-wide.jpg',9000)
    shot(1200,630,1,"__game.play(1);"+cam+"c.d=92;document.querySelector('#hud').style.display='none';document.querySelector('#marks').style.display='none';const h=document.createElement('div');h.innerHTML='Floodlight';h.style.cssText='position:fixed;left:46px;bottom:22px;font:800 150px/1 Saira Condensed;color:#fff6dc;text-shadow:0 0 34px #ffc861aa,0 4px 18px #000';document.body.append(h)",'share.jpg',9000)
    b.close()
finally:srv.terminate()
