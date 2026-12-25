"""Run from repo root with Playwright, CHROME set to a Chromium executable."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(locale="en-US",offline=True, viewport={'width': 640, 'height': 400})
    errors = []
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame = cb => { window.tick = cb; return 1 }')
    page.goto(Path('game/index.html').resolve().as_uri(), timeout=120000)
    assert not errors, errors
    page.locator('#language').evaluate('(el)=>el.click()')
    assert '西岸灯塔' in page.locator('#target').text_content()
    assert page.locator('.go').text_content()=='踏上旅程'
    page.locator('#language').evaluate('(el)=>el.click()')
    page.mouse.click(320,200)
    assert not page.locator('#title').is_visible()
    if os.getenv("PREVIEW"):
        page.screenshot(path=os.environ["PREVIEW"],timeout=120000)
    print('offline title passed',flush=True)
    # Capture a real render, then accelerate simulation by skipping GPU work.
    page.evaluate("""() => {
      THREE.Scene.prototype.onBeforeRender = function(r,s,c){
        window.cam=c; window.world=this; window.renderer=r;
      };
      THREE.Clock.prototype.getDelta = () => .05;
      tick();
      let lights=0;world.traverse(o=>{if(o.isPointLight)lights++});
      if(lights!==4)throw Error('point lights '+lights);
      window.drawFrame = renderer.render;
      renderer.render = () => {};
      window.cat = world.children.find(o => o.isGroup && o.position.z === 105);
      window.key = (code,down=true) => dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      window.framesN = n => {while(n--) tick()};
      window.orbit = dx => {
        scene.dispatchEvent(new PointerEvent('pointerdown',{clientX:0}));
        dispatchEvent(new PointerEvent('pointermove',{clientX:dx}));
        dispatchEvent(new PointerEvent('pointerup'));
      };
      // Equal elapsed time at 10, 30, 60 and 120 fps should cover equal distance.
      for(const fps of [10,30,60,120]){
        THREE.Clock.prototype.getDelta=()=>1/fps;
        const start=cat.position.clone();
        key('KeyW');framesN(fps/2);key('KeyW',false);
        if(Math.abs(cat.position.distanceTo(start)-3.6)>.01)throw Error('speed '+fps);
        key('KeyS');framesN(fps/2);key('KeyS',false);
        if(cat.position.distanceTo(start)>.01)throw Error('return '+fps);
      }
      THREE.Clock.prototype.getDelta=()=>.05;
      const y0=cat.position.y;
      key('Space');key('Space',false);framesN(5);
      if(cat.position.y<y0+1)throw Error('short press');
      framesN(14);key('Space');framesN(25);
      if(Math.abs(cat.position.y-y0)>.01)throw Error('auto jump');
      key('Space',false);
      key('KeyI');framesN(30);key('KeyI',false);
      if(cam.getWorldDirection(new THREE.Vector3()).y<.5)throw Error('sky view');
      if(cam.position.y<Vale.heightAt(cam.position.x,cam.position.z)+.25)throw Error('camera underground');
      key('KeyJ');framesN(5);key('KeyJ',false);
      key('KeyR');key('KeyR',false);tick();
      const ahead=new THREE.Vector3(0,0,1).applyQuaternion(cat.quaternion);
      const view=cam.getWorldDirection(new THREE.Vector3());view.y=0;
      if(view.normalize().dot(ahead)<.999)throw Error('recenter');
      orbit((Math.atan2(cam.position.x-cat.position.x,cam.position.z-cat.position.z)-.35)/.0052);tick();
      key('KeyP');key('KeyP',false);
      if(getComputedStyle(document.querySelector('#quest')).display!=='none')throw Error('photo');
      key('KeyP');key('KeyP',false);
      key('KeyM');key('KeyM',false);
      if(document.querySelectorAll('#places button').length!==9)throw Error('map');
      document.querySelectorAll('#places button')[1].click();
      if(!document.querySelector('#target').textContent.includes('Great Tree'))throw Error('pin');
      key('KeyM');key('KeyM',false);
      document.querySelectorAll('#places button')[7].click();
      if(!document.querySelector('#target').textContent.includes('Westshore'))throw Error('quest');
      for(let i=0;i<8;i++){
        const prev=cat.position.clone();
        const f=cam.getWorldDirection(new THREE.Vector3());f.y=0;f.normalize();
        key('KeyW');tick();key('KeyW',false);
        const v=cat.position.clone().sub(prev);v.y=0;
        if(v.normalize().dot(f)<.999) throw Error('heading '+i);
        orbit(-Math.PI/4/.0052);tick();
      }
      key('KeyW');dispatchEvent(new Event('blur'));
      const z=cat.position.z;tick();if(cat.position.z!==z)throw Error('blur');
      orbit(.35/.0052);key('KeyW');framesN(40);key('KeyW',false);
      if(cat.position.z<98.5 || cat.position.z>98.6)throw Error('well '+cat.position.z);
      // A low well should not block a raised camera. Look through a house instead.
      const home=Vale.solids.find(o=>o.w && o.x>0);
      orbit(-Math.atan2(home.x-cat.position.x,home.z-cat.position.z)/.0052);
      scene.dispatchEvent(new PointerEvent('pointerdown',{clientY:100}));
      dispatchEvent(new PointerEvent('pointermove',{clientY:0}));
      dispatchEvent(new PointerEvent('pointerup'));
      dispatchEvent(new WheelEvent('wheel',{deltaY:10}));
      framesN(30);
      if(cam.position.distanceTo(cat.position)>=Math.hypot(home.x-cat.position.x,home.z-cat.position.z))throw Error('camera');
    }""")
    print('8 headings, focus loss, well and camera passed',flush=True)
    assert not errors, errors
    print(page.evaluate(Path("tests/journey.js").read_text()),flush=True)
    assert not errors,errors
    if os.getenv('FINALE'):
        page.screenshot(path=os.environ['FINALE'],timeout=120000)
    page.evaluate("""() => {
      key('Escape');key('Escape',false);
      if(document.querySelector('#pause').hidden)throw Error('pause');
      document.querySelector('#quality').click();
      document.querySelector('#motion').click();
      if(!document.querySelector('#motion').textContent.includes('Reduced'))throw Error('effects');
      document.querySelector('#home').click();
      framesN(3);
      if(cat.position.z!==105)throw Error('home');
    }""")
    page.evaluate("key('Escape');key('Escape',false)")
    with page.expect_download() as download:
        page.locator('#export').evaluate('(el)=>el.click()')
    exported=download.value.path().read_bytes()
    import json
    data=json.loads(exported)
    assert all(data['lights']) and all(data['stars']) and data['delivered']
    page.reload(timeout=120000)
    assert page.locator('.go').inner_text() == 'CONTINUE'
    bad=dict(data,x=9999999)
    page.locator('#save-file').set_input_files(dict(name='bad.json',mimeType='application/json',buffer=json.dumps(bad).encode()))
    page.wait_for_function("document.querySelector('#save-info').textContent.includes('Invalid')",polling=100)
    assert page.evaluate('JSON.parse(localStorage.getItem("lanternfall.vale.journey.v1")).x')==0
    page.locator('#save-file').set_input_files(dict(name='copy.json',mimeType='application/json',buffer=exported))
    page.wait_for_function("document.querySelector('#save-info').textContent.includes('Continue to import')",polling=100)
    page.locator('.go').evaluate('(el)=>el.click()')
    assert page.locator('#towers .lit').count()==5
    assert page.locator('#star-count').inner_text()=='30'
    assert 'restored' in page.locator('#target').text_content()
    assert page.locator('#quality').text_content().endswith('Light')
    assert page.locator('#motion').text_content().endswith('Reduced')
    print('pause, home, graphics and reload passed')
    assert not errors,errors
    browser.close()
