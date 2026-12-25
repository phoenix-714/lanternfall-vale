"""Offline atlas regression. Pass an entry path, optionally a screenshot path."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROME"), args=["--enable-unsafe-swiftshader"])
    for mobile, width, height in [(False, 960, 540), (True, 780, 390), (True, 375, 760)]:
        p = b.new_page(offline=True, has_touch=mobile, is_mobile=mobile, locale="zh-CN",
                       viewport=dict(width=width, height=height))
        errors = []
        p.on("pageerror", lambda exc: errors.append(str(exc)))
        p.add_init_script("window.requestAnimationFrame=f=>{window.step=f;return 1}")
        p.goto(Path(sys.argv[1]).resolve().as_uri())
        def press(selector):
            r = p.locator(selector).bounding_box()
            (p.touchscreen.tap if mobile else p.mouse.click)(r["x"]+r["width"]/2,r["y"]+r["height"]/2)
        press("#btnStart")
        p.evaluate("""() => {
          step(performance.now()+50);
          const draw=LV.drawAtlas;
          LV.drawAtlas=(...a)=>{window.pin=a[3];window.goal=a[4];return draw(...a)};
        }""")
        if mobile:
            press("#openMap")
        else:
            p.keyboard.press("m")
        assert p.locator("#atlasOverlay").is_visible()
        assert p.evaluate("goal===LV.BEACONS[0]")
        for selector in ["#atlas","#btnAtlasMain","#btnAtlasClose"]:
            r = p.locator(selector).bounding_box()
            assert r["y"] >= 0 and r["y"]+r["height"] <= height, (selector,r)
        if len(sys.argv)>2 and not mobile:
            p.screenshot(path=sys.argv[2],quality=95)
        r = p.locator("#atlas").bounding_box()
        def point(x,z):
            (p.touchscreen.tap if mobile else p.mouse.click)(
                r["x"]+r["width"]*(x+200)/400, r["y"]+r["height"]*(z+200)/400)
            return p.evaluate("pin")
        for x in (-191,191):
            for z in (-191,191):
                v=point(x,z)
                assert v==dict(x=178 if x>0 else -178,z=178 if z>0 else -178),v
        for pos in p.evaluate("LV.cottages"):
            v=point(pos["x"],pos["z"])
            assert p.evaluate("JSON.stringify(LV.atlasPin(pin.x,pin.z))===JSON.stringify(pin)")
            assert (v["x"]-pos["x"])**2+(v["z"]-pos["z"])**2 > 9
        v=point(-98,34)
        assert abs(v["x"]+98)<2 and abs(v["z"]-34)<2
        press("#btnAtlasMain")
        assert p.evaluate("!pin && goal===LV.BEACONS[0]")
        press("#btnAtlasClose")
        assert not p.locator("#atlasOverlay").is_visible() and not errors,errors
        print(width,height,"PASS")
        p.close()
    b.close()
