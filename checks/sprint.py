"""Offline keyboard + touch release regression. CHROME=/path/to/chromium python checks/sprint.py [file]"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


entry = Path(sys.argv[1] if len(sys.argv) > 1 else 'game/index.html').resolve()
errors = []
with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    p = browser.new_page(offline=True, has_touch=True, is_mobile=True, locale='zh-CN',
                         viewport={'width': 780, 'height': 390})
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.add_init_script('window.requestAnimationFrame=cb=>{window.frame=cb;return 1}')
    p.goto(entry.as_uri(), timeout=120000)

    def center(selector, ident=1):
        rect = p.locator(selector).bounding_box()
        return dict(x=rect['x']+rect['width']/2, y=rect['y']+rect['height']/2, id=ident)

    def tap(selector):
        pt = center(selector)
        p.touchscreen.tap(pt['x'], pt['y'])

    tap('#btnStart')
    # Real WebGL startup, controlled 50 ms ticks thereafter. Distances are measured
    # from the actual player, not from the raw key or pointer flags.
    p.evaluate("""()=>{
      THREE.Scene.prototype.onBeforeRender=function(r){window.renderer=r};
      window.now=performance.now();
      frame(now+=50);
      renderer.render=()=>{};
      window.hero=__lanternfall.player;
      window.travel=n=>{
        let d=0;
        while(n--){
          const {x,z}=hero.pos;
          frame(now+=50);
          d+=Math.hypot(hero.pos.x-x,hero.pos.z-z);
        }
        return d;
      };
      window.pointers={};
      addEventListener('pointerdown',e=>pointers[e.target.id]=e.pointerId,true);
    }""")
    cdp = p.context.new_cdp_session(p)
    key = p.keyboard
    stick, run = center('#stick'), center('#btnRun', 2)
    forward = dict(stick, y=stick['y']-64)

    def contact(kind, *points):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': list(points)})

    def sprint():
        contact('Start', stick)
        contact('Move', forward)
        contact('Start', forward, run)

    def check(label, expected=0):
        distance = p.evaluate('travel(4)')
        # Four 50 ms frames cover 1.64 m walking, 2.70 m sprinting on flat land.
        ok = abs(distance-expected) <= (.08 if expected else .001)
        if not expected:
            ok &= p.evaluate('travel(15)<.001 && hero.speedNorm<.01')
        print('PASS' if ok else 'FAIL', label, round(distance, 3))
        if not ok:
            errors.append(label)

    def reset():
        p.evaluate("dispatchEvent(new Event('blur'));travel(18)")

    for shift in ('ShiftLeft', 'ShiftRight'):
        key.down(shift)
        key.down('w')
        check(shift, 2.7)
        key.up(shift)
        check('Shift release', 1.64)
        key.up('w')
        check('W release')

    # The browser updates its actual modifier state but the game's keyup listener
    # misses this event. The next repeat carries shiftKey=false.
    key.down('Shift')
    key.down('w')
    p.evaluate("addEventListener('keyup',e=>e.stopImmediatePropagation(),{capture:true,once:true})")
    key.up('Shift')
    key.down('w')
    check('missing Shift keyup', 1.64)
    key.up('w')
    reset()

    sprint()
    check('two fingers', 2.7)
    contact('End', run)
    check('release run only', 1.64)
    contact('Move', dict(stick, x=stick['x']+3))
    check('stick dead zone')
    contact('End')

    sprint()
    contact('Cancel')
    check('pointercancel')

    extra = dict(run, id=3, x=run['x']+8)
    sprint()
    contact('Start', forward, run, extra)
    contact('End', extra)
    check('second run finger released first', 2.7)
    contact('Start', forward, run, extra)
    contact('End', run)
    check('original run finger released first', 1.64)
    contact('Cancel')
    check('all fingers released')

    sprint()
    contact('Move', forward, dict(run, x=run['x']-85))
    check('slide off run button', 1.64)
    contact('Move', forward, run)
    check('re-entry requires a new press', 1.64)
    contact('Cancel')

    for button in ('btnRun', 'stick'):
        sprint()
        # Flush pending capture, then force loss while the finger remains inside.
        contact('Move', dict(forward, y=forward['y']+2), dict(run, x=run['x']+2))
        p.evaluate("""id=>{
          const el=document.getElementById(id), finger=pointers[id];
          if(!el.hasPointerCapture(finger))throw Error('capture missing: '+id);
          el.releasePointerCapture(finger);
        }""", button)
        contact('Move', dict(forward, y=forward['y']+4), dict(run, x=run['x']+4))
        check('lost capture '+button, 1.64 if button=='btnRun' else 0)
        contact('Cancel')
        reset()

    key.down('Shift')
    key.down('w')
    contact('Start', stick)
    contact('Move', forward)
    contact('End')
    check('keyboard to touch')
    key.up('w')
    key.up('Shift')
    reset()

    sprint()
    key.down('w')
    check('touch to keyboard', 1.64)
    key.up('w')
    check('keyboard stop after touch')
    contact('Cancel')
    reset()

    for button, close in [('Escape', '#btnResume'), ('m', '#btnAtlasClose')]:
        key.down('Shift')
        key.down('w')
        key.press(button)
        tap(close)
        key.down('w')  # OS repeat after closing the dialog, not a new press
        check('repeat after '+button)
        key.up('w')
        key.up('Shift')
        reset()

    sprint()
    p.evaluate("dispatchEvent(new Event('blur'))")
    check('touch blur')
    contact('Cancel')
    key.down('Shift')
    key.down('w')
    p.evaluate("dispatchEvent(new Event('blur'))")
    check('keyboard blur')
    key.up('w')
    key.up('Shift')

    # Only this fixture stages a location, to exercise a letter opening mid-run.
    p.evaluate("""()=>{
      const b=LV.BEACONS[0];
      __lanternfall.state.lit[0]=true;
      hero.pos.set(b.x,LV.heightAt(b.x,b.z),b.z);
      travel(2);
    }""")
    sprint()
    key.press('e')
    assert p.locator('#letterOverlay').is_visible()
    key.press('Escape')
    check('closed letter')
    contact('Cancel')
    browser.close()
assert not errors, errors
