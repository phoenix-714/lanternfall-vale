// The folded map is cached independently of the small HUD canvas.
'use strict';
function makeAtlas(route,gifts,shelf){
  const page=document.createElement('canvas'),size=page.width=page.height=784;
  const ctx=page.getContext('2d');
  const px=x=>(x/Vale.SIZE+.5)*size;
  const pixels=ctx.createImageData(size,size);
  const mix=(a,b,k)=>a.map((c,i)=>c+(b[i]-c)*k);
  for(let j=0;j<size;j+=2)for(let i=0;i<size;i+=2){
    const x=Vale.SIZE*(i/size-.5),z=Vale.SIZE*(j/size-.5);
    const h=Vale.heightAt(x,z),d=h-Vale.WATER_Y;
    let rgb;
    if(d<=0){
      const shallow=Math.exp(.45*d);
      const band=d>-.5||Math.abs(d+1.5)<.1||Math.abs(d+3)<.08;
      rgb=mix([43,72,98],[157,219,206],band?.92:shallow*.64);
    }else{
      const light=THREE.MathUtils.clamp((h-Vale.heightAt(x-1.8,z-1.5))*10,-28,31);
      const contour=h>7&&h%5<.36?-14:0;
      const moss=mix([110,163,127],[193,179,122],Math.min(1,h/25));
      rgb=mix(moss,[222,224,235],Vale.snowAt(x,z));
      rgb=rgb.map(c=>c+light+contour);
      if(d<.78)rgb=[238,205,153];
      if(Brook.distance(x,z)<0)rgb=[78,161,182];
    }
    for(const k of [0,1,size,size+1]){
      const p=4*(j*size+i+k);
      pixels.data[p]=rgb[0];pixels.data[p+1]=rgb[1];pixels.data[p+2]=rgb[2];pixels.data[p+3]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
  function line(path,color,width,dash){
    ctx.beginPath();
    path.forEach((p,i)=>i?ctx.lineTo(px(p.x),px(p.z)):ctx.moveTo(px(p.x),px(p.z)));
    ctx.lineCap='round';
    ctx.lineWidth=width+4;ctx.strokeStyle='#2437499c';ctx.stroke();
    ctx.setLineDash(dash);
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([]);
  }
  line(route,'#ffda83',5,[11,10]);
  for(const {points} of gifts.items)line(points,'#92fff2',4,[]);
  line(shelf,'#b4feff',4,[]);
  ctx.fillStyle='#fff1c2';
  ctx.font='bold 28px Georgia';ctx.textAlign='center';
  ctx.fillText('N',68,50);
  ctx.beginPath();ctx.moveTo(68,58);ctx.lineTo(84,112);ctx.lineTo(68,99);ctx.lineTo(52,112);ctx.closePath();ctx.fill();
  return page;
}
