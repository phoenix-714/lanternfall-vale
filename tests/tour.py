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
    p.locator('.go').evaluate('el=>el.click()')
    p.evaluate("""()=>{
      THREE.Scene.prototype.onBeforeRender=function(r,s,c){window.cam=c;window.world=this;window.renderer=r};
      THREE.Clock.prototype.getDelta=()=>.05;
      tick();
      window.drawFrame=renderer.render;
      renderer.render=()=>{};
      window.cat=world.children.find(o=>o.isGroup&&o.position.z===105);
      window.key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      window.framesN=n=>{while(n--)tick()};
      window.orbit=dx=>{
        scene.dispatchEvent(new PointerEvent('pointerdown',{clientX:0}));
        dispatchEvent(new PointerEvent('pointermove',{clientX:dx}));
        dispatchEvent(new PointerEvent('pointerup'));
      };
      const pts=Vale.routePoints(),pos=cat.position;
      let yaw=Math.atan2(cam.position.x-pos.x,cam.position.z-pos.z),i=0;
      window.goTo=stop=>{
        key('KeyW');key('ShiftLeft');
        for(;i<=stop;i++){
          let n=0;
          const q=pts[i];
          while(Math.hypot(q.x-pos.x,q.z-pos.z)>.42){
            const aim=Math.atan2(pos.x-q.x,pos.z-q.z);
            orbit((yaw-aim)/.0052);yaw=aim;tick();
            if(++n>40)throw Error('trail blocked '+i);
          }
          if(i && i%44===0){key('KeyE');key('KeyE',false)}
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
        p.screenshot(path=out/(name+'.jpg'),quality=88)
    shot('start')
    for stop in [18,36,44,76,132,170,220]:
        p.evaluate('n=>goTo(n)',stop)
        shot('path'+str(stop))
    assert p.locator('#towers .lit').count()==5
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
      walk(Brook.bridge.x,20,.8);walk(10,20,1);walk(4,3,2);
      walk(0,-18,8);
      key('KeyE');key('KeyE',false);framesN(210);
      if(world.getObjectByName('mail-flight').visible)throw Error('flock after delivery');
      if(world.getObjectByName('sky').material.uniforms.aurora.value<.97)throw Error('finale');
    }""")
    shot('last')
    assert not errors,errors
    b.close()
