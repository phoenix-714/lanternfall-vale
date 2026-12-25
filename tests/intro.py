"""Check the playable offline title and the transition to player control."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(locale='zh-CN',offline=True,viewport={'width':768,'height':432})
    p.set_default_timeout(180000)
    p.add_init_script('window.requestAnimationFrame=cb=>{window.tick=cb;return 1}')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(Path('game/index.html').resolve().as_uri())
    p.screenshot(path=out/'title.jpg',quality=92)
    for width,height in [(1280,720),(610,380),(480,680),(768,432)]:
        p.set_viewport_size({'width':width,'height':height})
        p.evaluate('dispatchEvent(new Event("resize"));tick()')
        box=p.locator('.go').bounding_box()
        assert box['y']>0 and box['y']+box['height']<=height
    p.locator('.go').evaluate('e=>e.click()')
    p.evaluate('tick()')
    assert '西岸' in p.locator('#target').text_content()
    assert not errors,errors
    print('title layout and start passed')
    b.close()
