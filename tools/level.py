import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8124','-d',__import__('os').path.dirname(__file__)+'/../web'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page(viewport={'width':393,'height':600})
    # Tap the mix at the speaker so we can measure it.
    pg.add_init_script("""const c0=AudioNode.prototype.connect;window.__m={};AudioNode.prototype.connect=function(d,...r){if(d instanceof AudioDestinationNode){const a=this.context.createAnalyser();a.fftSize=8192;c0.call(this,a);window.__m.a=a}return c0.call(this,d,...r)};window.meas=async s=>{const a=window.__m.a,b=new Float32Array(8192);let pk=0,sum=0,n=0;const t=performance.now();while(performance.now()-t<s*1000){a.getFloatTimeDomainData(b);for(const v of b){pk=Math.max(pk,Math.abs(v));sum+=v*v;n++}await new Promise(r=>setTimeout(r,150))}return 'peak '+(20*Math.log10(pk)).toFixed(1)+' dBFS, rms '+(10*Math.log10(sum/n)).toFixed(1)}""")
    pg.route('https://**',lambda r:r.abort());pg.goto('http://localhost:8124/index.html',wait_until='commit');pg.wait_for_function('window.__game',timeout=90000);pg.evaluate('__game.scale=0.3');pg.mouse.click(200,250);pg.wait_for_timeout(5000)
    print('title',pg.evaluate('meas(3)'));pg.evaluate('__game.play(1)');pg.wait_for_timeout(6500);print('siege',pg.evaluate('meas(5)'))
    for k in ('music','effects'):
        pg.evaluate(f"(()=>{{for(const q of ['music','effects','radio'])while(Sound.vol[q]!==(q==='{k}'?1:0))Sound.level(q)}})()");pg.wait_for_timeout(700);print(' only',k,pg.evaluate('meas(4)'))
    pg.evaluate("for(const q of ['music','effects','radio'])while(Sound.vol[q]!==1)Sound.level(q)")
    pg.evaluate('[0,1,2,3].forEach((k,i)=>__game.cmd(2,k,128+i*4,185,1,0))');print('all strikes',pg.evaluate('meas(4.5)'));b.close()
finally:srv.terminate()
