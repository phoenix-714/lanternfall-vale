// One captured contact per stick. Camera and action contacts remain independent.
function valeTouch(actions) {
  const pad=document.querySelector('#pad'), stick=pad.querySelector('#stick');
  const axis={x:0,z:0,run:false};
  let finger=null;
  function reset(){
    finger=null;
    axis.x=axis.z=0;
    axis.run=false;
    stick.firstElementChild.style.transform='';
  }
  function move(e){
    if(e.pointerId!==finger)return;
    const r=stick.getBoundingClientRect(), x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const d=Math.hypot(x,y), scale=Math.min(1,r.width*.33/(d||1));
    stick.firstElementChild.style.transform='translate('+x*scale+'px,'+y*scale+'px)';
    axis.x=d<8?0:x/d;
    axis.z=d<8?0:y/d;
    axis.run=d>r.width*.37;
  }
  stick.onpointerdown=e=>{
    if(finger!==null)return;
    stick.setPointerCapture(e.pointerId);
    finger=e.pointerId;
    move(e);
  };
  stick.onpointermove=move;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(finger===e.pointerId)reset();
  };
  for(const button of pad.querySelectorAll('button')){
    // Android only synthesizes a click for the primary finger.
    button.onpointerdown=e=>{
      if(e.pointerType!=='touch')return;
      e.preventDefault();
      actions[button.id]();
    };
    button.onclick=e=>{
      if(!e.detail || (e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents))actions[button.id]();
    };
  }
  pad.oncontextmenu=e=>e.preventDefault();
  return {axis,reset};
}
