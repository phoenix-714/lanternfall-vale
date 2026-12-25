"""Import an actual completed legacy export, then exercise a low-spark variant."""
from pathlib import Path
import json,os,sys
from playwright.sync_api import sync_playwright
file=Path(sys.argv[1]).resolve()
data=json.loads(file.read_text())
assert data['delivered'] and all(data['stars']) and all(data['lights'])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 for short in [False,True]:
    p=b.new_page(offline=True,locale='zh-CN',viewport={'width':768,'height':432})
    p.set_default_timeout(180000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("window.requestAnimationFrame=cb=>{window.tick=cb;return 1}")
    p.goto(Path('game/index.html').resolve().as_uri())
    if short:
        data.update(delivered=False,stars=[False]+[True]*11+[False]*18)
    p.locator('#save-file').set_input_files(dict(name='old.json',mimeType='application/json',buffer=json.dumps(data).encode()) if short else str(file))
    p.wait_for_function("document.querySelector('#save-info').innerText.includes('导入')",polling=100)
    p.locator('.go').evaluate('el=>el.click()')
    p.evaluate("tick()")
    assert p.locator('#towers .lit').count()==5
    assert '轻量' in p.locator('#quality').inner_text()
    if short:
        assert '11/12' in p.locator('#target').text_content()
        p.evaluate("""()=>{
          THREE.Clock.prototype.getDelta=()=>.05;
          const key=(code,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
          scene.dispatchEvent(new PointerEvent('pointerdown',{clientX:0}));
          dispatchEvent(new PointerEvent('pointermove',{clientX:(.94-Math.atan2(3.6,7))/.0052}));
          dispatchEvent(new PointerEvent('pointerup'));
          key('KeyW',true);
          for(let i=0;i<23;i++)tick();
          key('KeyW',false);
        }""")
        assert '巨树' in p.locator('#target').text_content()
        assert p.locator('#star-count').inner_text()=='12'
        p.keyboard.press('m')
        p.locator('#places button').filter(has_text='寻找最近').evaluate('el=>el.click()')
        assert '星火' in p.locator('#target').text_content()
        print('short-route guide',p.locator('#target').text_content(),flush=True)
    else:
        assert p.locator('#star-count').inner_text()=='30'
        p.keyboard.press('b')
        assert '给那个' in p.locator('#letters h2').inner_text()
        assert '小木凳' in p.locator('#letters p').inner_text()
    assert not errors,errors
    p.close()
 b.close()
 print('legacy import and short-route guidance passed')
