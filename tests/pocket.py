"""Run normal frames, without any injected clocks, on the mobile file entry."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(locale='zh-CN',offline=True,is_mobile=True,has_touch=True,viewport={'width':360,'height':740})
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto(Path(sys.argv[1]).resolve().as_uri())
    p.screenshot(path='/tmp/pocket-title.jpg')
    p.locator('.go').tap()
    stick=p.locator('#stick')
    stick.wait_for()
    target=p.locator('#target')
    start=target.inner_text()
    session=p.context.new_cdp_session(p)
    def send(phase,*pts):
        session.send('Input.dispatchTouchEvent',dict(type='touch'+phase,touchPoints=[dict(x=x,y=y,id=i) for i,x,y in pts]))
    r=stick.bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    send('Start',(1,x,y))
    send('Move',(1,x,y-52))
    p.wait_for_function("s=>document.querySelector('#target').innerText!==s",arg=start)
    send('Start',(1,x,y-52),(2,140,290))
    send('Move',(1,x,y-52),(2,220,305))
    send('Cancel')
    p.wait_for_function("!document.querySelector('#stick i').style.transform")
    print('live movement',start,target.inner_text())
    p.set_viewport_size({'width':740,'height':360})
    p.locator('#menu').tap()
    p.screenshot(path='/tmp/pocket-pause.jpg')
    p.locator('#resume').tap()
    p.locator('#chart').tap()
    p.locator('#places button:last-child').tap()
    stick.wait_for()
    p.reload()
    p.locator('.go').tap()
    stick.wait_for()
    assert not errors,errors
    print('Live touch, interrupt, resume and reload passed')
    b.close()
