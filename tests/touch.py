"""Offline touchscreen smoke test. Run from root with CHROME set."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(locale='zh-CN',offline=True,has_touch=True,is_mobile=True,viewport={'width':740,'height':360})
    p.set_default_timeout(90000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=cb=>{window.tick=cb;return 1}')
    p.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'game/index.html').resolve().as_uri())
    def tap(q):
        r=p.locator(q).bounding_box()
        assert r,q
        p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
    tap('.go')
    p.evaluate("""()=>{
      THREE.Scene.prototype.onBeforeRender=function(r,s,c){window.cam=c;window.world=this;window.ren=r};
      THREE.Clock.prototype.getDelta=()=>.05;tick();
      window.cat=world.children.find(o=>o.isGroup&&o.position.z===105);
      window.run=n=>{while(n--)tick();return cat.position.toArray()};
    }""")
    p.screenshot(path='/tmp/touch-wide.jpg')
    p.evaluate('window.draw=ren.render;ren.render=()=>{}')
    session=p.context.new_cdp_session(p)
    def send(phase,*pts):
        session.send('Input.dispatchTouchEvent',dict(type='touch'+phase,touchPoints=[dict(x=x,y=y,id=i) for i,x,y in pts]))
    r=p.locator('#stick').bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    send('Start',(1,x,y))
    j=p.locator('#jump').bounding_box()
    jump=(2,j['x']+26,j['y']+26)
    send('Start',(1,x,y),jump)
    send('End',jump)
    assert p.evaluate('run(3)[1]-run(25)[1]')>.1
    send('Move',(1,x,y-50))
    assert p.evaluate('run(10)[2]')<102
    send('Start',(1,x,y-50),(2,420,150))
    yaw=p.evaluate('cam.quaternion.y')
    send('Move',(1,x,y-50),(2,530,150))
    pos=p.evaluate('run(8)')
    assert abs(p.evaluate('cam.quaternion.y')-yaw)>.05
    send('End',(2,530,150))
    assert p.evaluate('run(6)')!=pos
    send('End')
    assert p.evaluate('JSON.stringify(run(4))===JSON.stringify(run(6))')
    tap('#jump')
    assert p.evaluate('run(2)[1] > run(30)[1]+.1')
    p.evaluate('run(35)')
    tap('#use')
    tap('#chart')
    assert p.locator('#atlas').is_visible()
    p.locator('#places button:last-child').tap()
    tap('#menu')
    assert p.locator('#pause').is_visible()
    tap('#resume')
    p.set_viewport_size({'width':360,'height':740})
    p.evaluate('dispatchEvent(new Event("resize"));ren.render=draw;tick()')
    p.screenshot(path='/tmp/touch-tall.jpg')
    assert '轻量' in p.locator('#quality').text_content()
    p.evaluate("""()=>{
      ren.render=()=>{};
      window.framesN=run;
      window.key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      window.orbit=clientX=>{
        scene.dispatchEvent(new PointerEvent('pointerdown'));
        dispatchEvent(new PointerEvent('pointermove',{clientX}));
        dispatchEvent(new PointerEvent('pointerup'));
      };
    }""")
    path=Path('tests/journey.js').read_text().split('  walk(Brook.bridge')[0]
    p.evaluate(path+'const t=Vale.TOWERS[Vale.ROUTE_ORDER[1]];walk(t.x,t.z,7);}')
    tap('#use')
    assert p.locator('#towers .lit').count()==1
    assert not errors,errors
    print('touch passed')
    b.close()
