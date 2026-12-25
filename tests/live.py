"""Smoke-test the player's untouched animation loop and physical keyboard events."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(offline=True,locale='zh-CN',viewport={'width':720,'height':450})
    page.set_default_timeout(180000)
    issues=[]
    page.on('pageerror',lambda error:issues.append(str(error)))
    page.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
    page.goto(Path('game/index.html').resolve().as_uri())
    assert page.locator('.go').inner_text()=='踏上旅程'
    page.locator('.go').click()
    start=page.locator('#target').text_content()
    page.mouse.move(360,250)
    page.mouse.down()
    page.mouse.move(215,250)
    page.mouse.up()
    page.keyboard.down('Shift')
    page.keyboard.down('w')
    page.wait_for_function("s=>document.querySelector('#target').textContent.split('·').pop()!==s",arg=start.split('·')[-1])
    page.keyboard.up('w')
    page.keyboard.up('Shift')
    print(start,page.locator('#target').inner_text(),flush=True)
    page.keyboard.press('m')
    page.locator('#atlas').wait_for()
    page.screenshot(path='playtest/map.jpg',quality=90)
    page.keyboard.press('Escape')
    page.keyboard.press('p')
    assert not page.locator('#quest').is_visible()
    page.keyboard.press('Escape')
    assert page.locator('#pause').is_visible()
    assert not issues,issues
    print('live offline input, map, photo and pause passed')
    browser.close()
