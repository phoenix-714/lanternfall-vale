"""Stage locations via the game's QA hook. Test interactions and state, not traversal."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(offline=True,has_touch=True,is_mobile=True,viewport={'width':780,'height':390})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=f=>{window.advance=f;return 1}')
 p.goto(Path(sys.argv[1]).resolve().as_uri())
 p.evaluate("""()=>{btnStart.click();window.now=performance.now();
 THREE.Scene.prototype.onBeforeRender=function(r){window.ren=r};
 advance(now+=50);window.draw=ren.render;ren.render=()=>{};
 const {LV,player,state}=__lanternfall;
 window.go=q=>{player.pos.set(q.x,LV.heightAt(q.x,q.z),q.z);advance(now+=50)};
 window.act=()=>btnAct.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch'}));
 for(const point of LV.STARFIRE)go(point);
 for(const point of LV.BRANCHES){go(point);act()}
 for(const point of LV.BEACONS){go(point);act()}
 go(LV.TREE);act();advance(now+=50);
 for(let n=0;n<100;n++)advance(now+=50);
 ren.render=draw;advance(now+=50);
 }""")
 print(p.evaluate('()=>{const s=__lanternfall.state;return [s.lit.filter(Boolean).length,s.starfire.filter(Boolean).length,s.keepsakes.filter(Boolean).length,s.delivered,btnAct.textContent]}'))
 p.evaluate('act()')
 assert p.locator('#letterOverlay').is_visible()
 p.keyboard.press('Escape')
 assert not p.locator('#letterOverlay').is_visible()
 assert p.evaluate('__lanternfall.state.delivered')
 assert not errors,errors
 print('reply passed')
 b.close()
