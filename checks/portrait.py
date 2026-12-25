"""Inspect the live character using fixed QA cameras in the actual offline scene."""
import os,sys
from playwright.sync_api import sync_playwright
from pathlib import Path

target=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(offline=True,viewport={'width':640,'height':700})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("window.requestAnimationFrame=f=>{window.frame=f;return 1}")
    p.goto(target.as_uri(),timeout=120000)
    p.evaluate("""()=>{
      btnStart.click();
      __lanternfall.player.pos.set(-4,LV.heightAt(-4,88),88);
      document.body.classList.add('photo');
      window.now=performance.now();
      const pose=LV.poseCourier;
      LV.poseCourier=(cat,...args)=>{window.cat=cat;pose(cat,...args)};
      THREE.Scene.prototype.onBeforeRender=function(r,s,c){window.ren=r;window.world=this;window.cam=c};
      frame(now+=50);
      window.shot=(a,speed,state,age,pitch=0.12)=>{
        for(let i=1;i<=56;i++) pose(cat,{speed,lean:0,grounded:state!=='jump',swimming:state==='water',lanternRaised:state==='lift'},age-(56-i)/60,1/60);
        const aim=cat.root.position.clone();aim.y+=1.9;
        const yaw=cat.root.rotation.y+a;
        cam.fov=35;cam.updateProjectionMatrix();
        cam.position.set(aim.x+Math.sin(yaw)*8.2,aim.y+pitch*8.2,aim.z+Math.cos(yaw)*8.2);
        cam.lookAt(aim);ren.render(world,cam);
      };
    }""")
    print(p.evaluate("""()=>{let calls=0,tris=0;cat.root.traverse(o=>{
      if(o.isMesh){calls++;tris+=(o.geometry.index||o.geometry.attributes.position).count/3}
    });return {calls,tris}}"""),flush=True)
    for name,params in [('front',[0,0,'idle',1.6]),('side',[1.57,0,'idle',1.6]),
      ('back',[3.14159,0,'idle',1.6,.26]),('run',[2.42,1,'run',1.83,.21]),
      ('lift',[.59,0,'lift',2]),('jump',[-.65,.7,'jump',1.9]),('water',[1.1,.45,'water',1.9])]:
        if len(sys.argv)>3 and name not in sys.argv[3:]:continue
        p.evaluate('args=>shot(...args)',params)
        p.screenshot(path=str(out/(name+'.jpg')),quality=95,timeout=120000)
        print(name,flush=True)
    assert not errors,errors
    b.close()
