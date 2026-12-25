"""Exercise real file-origin title controls with a throwaway browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(offline=True,locale='zh-CN',viewport={'width':768,'height':432})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("window.requestAnimationFrame=cb=>{window.tick=cb;return 1};window.k='lanternfall.vale.journey.v1'")
    p.set_default_timeout(180000)
    p.goto(Path('game/index.html').resolve().as_uri())
    def click(selector):
        p.locator(selector).evaluate("el=>el.click()")
    def read():
        return p.evaluate("JSON.parse(localStorage.getItem(k))")
    click('.go')
    first=read()
    assert first['gifts']==[False,False]
    p.reload()
    p.evaluate("""()=>{
        const old=JSON.parse(localStorage.getItem(k));
        delete old.gifts;delete old.post;
        old.lights[0]=true;
        localStorage.setItem(k,JSON.stringify(old));
    }""")
    p.reload()
    click('.go')
    assert read()['lights'][0] and read()['gifts']==[False,False]
    p.reload()
    p.evaluate("""()=>{
        const run=JSON.parse(localStorage.getItem(k));
        run.gifts=[true,true];run.post=true;
        localStorage.setItem(k,JSON.stringify(run));
    }""")
    p.reload()
    click('#restart')
    assert read()['lights'][0]
    click('#restart')
    assert not any(read()['lights'])
    p.reload()
    click('#recover')
    assert '恢复备份' in p.locator('#save-info').inner_text()
    assert not any(read()['lights'])
    click('.go')
    assert read()['lights'][0] and all(read()['gifts']) and read()['post']
    p.reload()
    p.evaluate("localStorage.setItem(k,'{')")
    p.reload()
    assert '恢复备份' in p.locator('#save-info').inner_text()
    click('.go')
    assert not any(read()['lights'])
    assert not errors,errors
    print('Legacy saves, double restart, gifts, backup swap and corrupt primary passed')
    browser.close()
