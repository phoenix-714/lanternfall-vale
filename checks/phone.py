from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(offline=True,locale='zh-CN',has_touch=True,is_mobile=True,viewport={'width':780,'height':390})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=cb=>{window.step=cb;return 1}')
 p.goto(Path(sys.argv[1]).resolve().as_uri())
 print(errors)
 p.touchscreen.tap(**p.eval_on_selector('#btnStart','e=>{let r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}'))
 p.evaluate("""()=>{THREE.Scene.prototype.onBeforeRender=function(r,s,c){window.ren=r;window.cam=c};
 window.now=performance.now();window.run=n=>{while(n--)step(now+=50)};run(2)}""")
 p.screenshot(path='/tmp/'+sys.argv[2]+'.jpg',quality=93)
 print(errors,p.evaluate('getComputedStyle(stick).pointerEvents'))
 if sys.argv[2]=='before':exit()
 p.evaluate('window.draw=ren.render;ren.render=()=>{};run(40)')
 c=p.context.new_cdp_session(p)
 def send(kind,x=0,y=0):
  c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[] if kind in ['End','Cancel'] else [dict(x=x,y=y,id=1)]))
 r=p.locator('#stick').bounding_box()
 x,y=r['x']+r['width']/2,r['y']+r['height']/2
 p.evaluate('window.prev=cam.position.clone();window.right=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion)')
 send('Start',x,y);send('Move',x+65,y)
 assert p.evaluate('LV.Touch.move.x')>.8
 p.evaluate('run(20)')
 send('Cancel')
 assert p.evaluate('LV.Touch.move.x')==0
 print('rightward',p.evaluate('run(25);cam.position.clone().sub(prev).dot(right)'))
 assert p.evaluate('cam.position.clone().sub(prev).dot(right)')>1
 def tap(q):
  r=p.locator(q).bounding_box()
  p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
 tap('#btnAct');assert p.evaluate('__lanternfall.player.lanternRaised')
 tap('#btnJump');assert p.evaluate('run(2);!__lanternfall.player.grounded')
 p.evaluate('run(30)')
 tap('#openPause');assert p.locator('#pauseOverlay').is_visible()
 tap('#btnResume');tap('#openMap');assert p.locator('#atlasOverlay').is_visible()
 tap('#btnAtlasClose')
 p.set_viewport_size({'width':375,'height':760})
 p.evaluate('dispatchEvent(new Event("resize"));ren.render=draw;run(1)')
 p.screenshot(path='/tmp/'+sys.argv[2]+'-portrait.jpg',quality=92)
 assert not errors,errors
 print('PASS')
