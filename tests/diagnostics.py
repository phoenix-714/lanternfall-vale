"""Failure paths in disposable browser contexts, leaving game files intact."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    url=Path('game/index.html').resolve().as_uri()
    b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl'])
    p=b.new_page(offline=True,locale='zh-CN')
    p.goto(url)
    assert p.locator('#diagnostic').is_visible()
    assert 'WebGL' in p.locator('#diagnostic p').text_content()
    p=b.new_page(offline=True,locale='en-US')
    p.route('**/three.min.js',lambda r:r.abort())
    p.goto(url)
    assert p.locator('#diagnostic').is_visible()
    assert 'Extract' in p.locator('#diagnostic p').text_content()
    b.close()
    print('Missing library and WebGL fallback passed')
