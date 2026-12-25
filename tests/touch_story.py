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
    # Keep the one-metre route planner. Drive the actual captured stick, never keys.
    path=Path('tests/journey.js').read_text().split('  walk(Brook.bridge')[0]
    path=path.replace("key('ShiftLeft');key('KeyW');",'').replace("key('ShiftLeft',false);key('KeyW',false);framesN(5);",'')
    path=path.replace('orbit((yaw-desired)/.0052);yaw=desired;tick();',"""
        const a0=yaw-desired;
        stick.dispatchEvent(new PointerEvent('pointermove',{pointerId:contact,pointerType:'touch',
          clientX:cx+Math.sin(a0)*66,clientY:cy-Math.cos(a0)*66}));
        tick();""")
    p.evaluate(path+"""
      window.travel=walk;
      stick.addEventListener('pointerdown',e=>{window.contact=e.pointerId;window.cx=e.clientX;window.cy=e.clientY});
      window.sparks=world.children.filter(o=>o.geometry?.type==='OctahedronGeometry'&&o.geometry.parameters.radius===.42);
    }""")
    def walk(dest):
        r=p.locator('#stick').bounding_box()
        send('Start',(1,r['x']+r['width']/2,r['y']+r['height']/2))
        p.evaluate(dest)
        send('End')
        p.evaluate('run(5)')
    def shoot(name):
        p.evaluate('ren.render=draw;tick();ren.render=()=>{}')
        p.screenshot(path='/tmp/story-'+name+'.jpg',quality=93)
    for i in range(1,6):
        if i==3:
            p.set_viewport_size({'width':360,'height':740})
            p.evaluate("dispatchEvent(new Event('resize'));run(2)")
            tap('#chart')
            shoot('map')
            p.locator('#places button:last-child').tap()
        if i==5:
            p.set_viewport_size({'width':740,'height':360})
            p.evaluate("dispatchEvent(new Event('resize'));run(2)")
        walk('()=>{let t=Vale.TOWERS[Vale.ROUTE_ORDER[%d]];travel(t.x,t.z,7)}'%i)
        assert p.locator('#use').text_content()=='点灯'
        tap('#use')
        p.evaluate('run(10)')
        assert p.locator('#towers .lit').count()==i
        assert p.evaluate("world.getObjectByName('letter-blossoms').count")==i*30
        print('tower',i)
    walk('()=>{for(const m of sparks.slice().reverse())if(m.visible)travel(m.position.x,m.position.z,1.1)}')
    assert p.locator('#star-count').text_content()=='30'
    walk('travel(Vale.GREAT_TREE.x,Vale.GREAT_TREE.z,9)')
    tap('#use')
    p.evaluate('run(210)')
    assert '已送达' in p.locator('#target').text_content()
    shoot('end')
    assert p.locator('#use').text_content()=='读信'
    tap('#use')
    assert '给那个' in p.locator('#letters h2').text_content()
    p.locator('#fold').tap()
    tap('#menu')
    p.locator('#photo').tap()
    assert not p.locator('#stick').is_visible()
    shoot('postcard')
    p.touchscreen.tap(370,180)
    assert p.locator('#stick').is_visible()
    assert not errors,errors
    print('Five beacons, thirty sparks and reply passed')
    b.close()
