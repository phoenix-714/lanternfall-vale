from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(offline=True,viewport={'width':960,'height':540})
 issues=[]
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=f=>{window.nextFrame=f;return 1}')
 url=Path(sys.argv[1]).resolve().as_uri()
 p.goto(url)
 p.locator('#btnStart').evaluate('b=>b.click()')
 p.evaluate("""()=>{window.now=performance.now();window.framesN=n=>{while(n--)nextFrame(now+=50)};
 THREE.Scene.prototype.onBeforeRender=function(r,s,c){window.ren=r;window.cam=c};framesN(1)}""")
 p.screenshot(path='/tmp/'+sys.argv[2]+'-start.jpg',quality=94)
 p.evaluate('window.draw=ren.render;ren.render=()=>{};window.pos=__lanternfall.player.pos;window.x0=pos.x')
 p.keyboard.down('d');p.evaluate('framesN(20)');p.keyboard.up('d')
 assert p.evaluate('pos.x>x0+4')
 p.keyboard.press('Escape')
 assert p.locator('#pauseOverlay').is_visible()
 p.keyboard.press('Escape')
 key='localStorage.getItem("lanternfall-save-v2")'
 save=p.evaluate(key)
 assert save
 p.goto(url+'?shot=village')
 p.evaluate('nextFrame(performance.now()+50)')
 assert p.evaluate(key)==save
 p.screenshot(path='/tmp/'+sys.argv[2]+'-village.jpg',quality=94)
 assert not issues,issues
 print('desktop strafe, pause, screenshot save isolation passed')
 b.close()
