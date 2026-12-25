"""Play the marked path with keyboard and orbit events. Render selected stops."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(locale='zh-CN',offline=True,viewport={'width':768,'height':432})
    p.set_default_timeout(180000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.add_init_script('window.requestAnimationFrame=cb=>{window.tick=cb;return 1}')
    p.goto(Path('game/index.html').resolve().as_uri())
    p.screenshot(path=out/'title.jpg',quality=88)
    p.locator('.go').evaluate('el=>el.click()')
    p.evaluate("""()=>{
      THREE.Scene.prototype.onBeforeRender=function(r,s,c){window.cam=c;window.world=this;window.renderer=r};
      THREE.Clock.prototype.getDelta=()=>.05;
      tick();
      window.drawFrame=renderer.render;
      renderer.render=()=>{};
      window.cat=world.children.find(o=>o.isGroup&&o.position.z===105);
      window.key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      window.raised=0;
      window.gripError=0;
      const paw=cat.getObjectByName('lantern-paw');
      const lantern=cat.getObjectByName('courier-lantern');
      window.measure=()=>{
        const result=[];
        for(let i=0;i<3;i++){
          drawFrame.call(renderer,world,cam);
          result.push(renderer.info.render.triangles);
          if(i<2){
            key('Escape');key('Escape',false);
            document.querySelector('#quality').click();
            document.querySelector('#resume').click();
          }
        }
        return result;
      };
      window.framesN=n=>{while(n--)tick()};
      window.orbit=dx=>{
        scene.dispatchEvent(new PointerEvent('pointerdown',{clientX:0}));
        dispatchEvent(new PointerEvent('pointermove',{clientX:dx}));
        dispatchEvent(new PointerEvent('pointerup'));
      };
      const pts=Vale.routePoints(),pos=cat.position;
      const stops=Vale.ROUTE_ORDER.slice(1).map((_,j)=>pts[44*(j+1)]);
      window.detours=()=>{
        const [a,b]=Vale.sidePaths();
        if(window.visitShelf)b.splice(13,5,...Vale.overlookPath().slice(1));
        pts.splice(98,27,...b);
        pts.splice(56,24,...a);
      };
      let yaw=Math.atan2(cam.position.x-pos.x,cam.position.z-pos.z),i=0;
      window.goTo=stop=>{
        key('KeyW');key('ShiftLeft');
        for(;i<=stop;i++){
          let n=0;
          const q=pts[i];
          while(Math.hypot(q.x-pos.x,q.z-pos.z)>.42){
            const aim=Math.atan2(pos.x-q.x,pos.z-q.z);
            orbit((yaw-aim)/.0052);yaw=aim;tick();raised=Math.max(raised,lantern.position.y);
            const handle=lantern.localToWorld(new THREE.Vector3(0,.4,0));
            gripError=Math.max(gripError,handle.distanceTo(paw.getWorldPosition(new THREE.Vector3())));
            if(++n>40)throw Error('trail blocked '+i);
          }
          if(stops.includes(q)){key('KeyE');key('KeyE',false)}
        }
        key('ShiftLeft',false);key('KeyW',false);framesN(6);
      };
    }""")
    def shot(name):
        print(name,p.evaluate("""()=>{
          renderer.render=drawFrame;tick();renderer.render=()=>{};
          return [document.querySelector('#target').textContent,document.querySelector('#star-count').textContent,
            document.querySelectorAll('#towers .lit').length,Math.round(cam.position.distanceTo(cat.position))]
        }"""),flush=True)
        p.evaluate("document.querySelector('#toast').style.transition='none'; document.querySelector('#toast').style.opacity=0")
        p.screenshot(path=out/(name+'.jpg'),quality=88)
    shot('start')
    triangles=p.evaluate("measure()")
    print("triangles",triangles,flush=True)
    assert triangles[0]==triangles[2] and triangles[1]<triangles[0]*.7
    if os.getenv("LIGHT"):
        p.evaluate("""()=>{
            key('Escape');key('Escape',false);
            document.querySelector('#quality').click();
            document.querySelector('#resume').click();
            framesN(5);
        }""")
        assert p.locator('#quality').text_content().endswith('轻量')
        shot('light')
    sides=os.getenv("SIDES")
    shelf=os.getenv("SHELF")
    if sides:
        p.evaluate("v=>{window.visitShelf=v;detours()}",bool(shelf))
    for stop in ([62,68,105,111,125,129,250] if shelf else [62,68,105,111,219] if sides else [5,18,36,42,44,76,120,132,170,207,220]):
        p.evaluate('n=>goTo(n)',stop)
        shot('path'+str(stop))
        if stop==129:
            assert p.evaluate("world.getObjectByName('wind-post').children.filter(o=>o.visible&&o.geometry.type==='OctahedronGeometry').length===2")
            p.evaluate("key('KeyM');key('KeyM',false)")
            assert p.locator('#places button').count()==11
            p.screenshot(path=out/'map.jpg',quality=88)
            p.locator('#places button').first.focus()
            p.keyboard.press('Shift+Tab')
            assert p.evaluate('document.activeElement===document.querySelector("#places").lastElementChild')
            p.keyboard.press('Tab')
            assert p.evaluate('document.activeElement===document.querySelector("#places button")')
            p.evaluate("key('KeyM');key('KeyM',false)")
        if stop==44:
            assert p.evaluate("world.getObjectByName('bloom-0').count") in range(1,200)
            p.evaluate("framesN(40)")
            assert p.evaluate("world.getObjectByName('bloom-0').count===470&&world.getObjectByName('bloom-1').count===0")
            shot('garden')
    assert p.evaluate("raised")>1.34
    assert p.evaluate("gripError")<.001
    assert p.locator('#towers .lit').count()==5
    if sides:
        assert p.evaluate("JSON.parse(localStorage.getItem('lanternfall.vale.journey.v1')).gifts")==[True,True]
        p.evaluate("key('KeyB');key('KeyB',false)")
        for i,phrase in [(2,'自己的树枝'),(3,'多烤一个')]:
            p.locator('#letters nav button').evaluate_all('(els,i)=>els.find(el=>+el.value===i).click()',i)
            assert phrase in p.locator('#letters p').inner_text()
        p.screenshot(path=out/'letter.jpg',quality=88)
        p.evaluate("key('Escape');key('Escape',false)")
    journey=Path('tests/journey.js').read_text()
    p.evaluate(journey[:journey.index('  walk(Brook.bridge')] + """
      const stars=world.children.filter(o=>o.geometry?.type==='OctahedronGeometry' && o.geometry.parameters.radius===.42);
      for(const m of stars.reverse())if(m.visible&&+document.querySelector('#star-count').textContent<12)walk(m.position.x,m.position.z,1);
      if(!world.getObjectByName('mail-flight').visible)throw Error('missing flock');
      walk(99,51,2);walk(82,41,2);walk(60,32,2);walk(42,25,2);walk(27,20,1);
      orbit((yaw-Math.PI/2)/.0052);framesN(10);
    }""")
    shot('bridge')
    assert p.evaluate('cam.position.distanceTo(cat.position)>12'), 'bridge camera compressed'
    p.evaluate(journey[:journey.index('  walk(Brook.bridge')] + """
      walk(Brook.bridge.x,20,.8);walk(10,20,1);walk(-7.5,20,.65);
      orbit((yaw-Math.PI/2)/.0052);framesN(10);
    }""")
    shot('court')
    assert '旧驿站' in p.locator('#prompt').inner_text()
    p.evaluate("""()=>{
      key('KeyE');key('KeyE',false);framesN(62);
      if(!world.getObjectByName('rescued-letters').visible)throw Error('letters');
    }""")
    shot('mail')
    p.evaluate(journey[:journey.index('  walk(Brook.bridge')] + """
      walk(10,20,1);walk(-7.5,20,.65);walk(-8,5,.8);walk(-5,-4,1);
      framesN(160);
      if(!JSON.parse(localStorage.getItem('lanternfall.vale.journey.v1')).post)throw Error('lost mail');
      if(world.getObjectByName('rescued-letters').visible)throw Error('letters never settle');
      key('KeyB');key('KeyB',false);
      document.querySelector('#letters nav button[value="4"]').click();
      if(!document.querySelector('#letters p').textContent.includes('小爪印'))throw Error('paw print');
      key('Escape');key('Escape',false);
      walk(0,-18,8);
      key('KeyE');key('KeyE',false);framesN(210);
      if(world.getObjectByName('mail-flight').visible)throw Error('flock after delivery');
      if(world.getObjectByName('sky').material.uniforms.aurora.value<.97)throw Error('finale');
    }""")
    shot('last')
    p.evaluate("key('KeyB');key('KeyB',false)")
    assert '给那个' in p.locator('#letters h2').inner_text()
    assert '小爪印' in p.locator('#letters p').inner_text()
    if sides:assert '留了个座位' in p.locator('#letters p').inner_text()
    p.screenshot(path=out/'reply.jpg',quality=90)
    p.evaluate("key('Escape');key('Escape',false)")
    assert p.evaluate('cat.position.clone().project(cam).y>-.94'), 'feet clipped'
    p.evaluate('''()=>{
      key('Escape');key('Escape',false);document.querySelector('#home').click();framesN(90);
      const houses=world.children.filter(o=>o.name==='cottage');
      if(!houses.length||houses.some(o=>o.userData.glass.color.r<.9))throw Error('dark window');
    }''')
    shot('home')
    assert not errors,errors
    b.close()
