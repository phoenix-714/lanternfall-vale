"""Render original in-game scenes locally. Does not replace the original screenshots."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(offline=True,viewport={'width':960,'height':540})
    errors = []
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>1')
    out=Path('playtest')
    out.mkdir(exist_ok=True)
    for name in (sys.argv[1:] or ['brook','gate','tower','vale']):
        assert name in ('brook','gate','tower','vale','village','snow')
        page.goto(Path('game/index.html').resolve().as_uri()+'?shot='+name+'&photo',timeout=180000)
        assert not errors, errors
        assert not page.locator('#quest').is_visible()
        page.screenshot(path=out/(name+'.jpg'),quality=90,timeout=180000)
        print(name,flush=True)
    browser.close()
