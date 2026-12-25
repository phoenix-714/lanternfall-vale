// Honey, the lantern courier. Metres in rest space, Y up, facing +Z.
// The three continuous rest surfaces live in courier-mesh.js. See art/courier.
(function () {
  "use strict";
  const LV=window.LV, T=THREE, V=T.Vector3, tau=Math.PI*2;
  const {sin,cos,abs,pow}=Math, smooth=T.MathUtils.smoothstep;
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  function add(parent,geo,material,x=0,y=0,z=0){
    const o=new T.Mesh(geo,material);
    o.position.set(x,y,z);parent.add(o);return o;
  }
  const flat=color=>new T.MeshBasicMaterial({color});
  function soft(color,options={}){
    const m=new T.MeshLambertMaterial({color,...options});
    // Bounce light keeps the coat legible against blue-hour backgrounds.
    m.onBeforeCompile=(shader)=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float rim = pow(1.0-clamp(dot(normal, normalize(vViewPosition)),0.,1.),3.);
        outgoingLight = outgoingLight*.84 + diffuseColor.rgb*vec3(.34,.285,.285)
          + rim*(diffuseColor.rgb*.27 + vec3(.079,.041,.023));
        #include <opaque_fragment>`);
    };
    return m;
  }
  function texture(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=2;return tex;
  }

  // Hand-drawn colour layers in the same coordinate frame as the sculpt.
  function paintCoat(kind){
    const head=kind==='face', size=head?512:256;
    return texture(size*2,size,(ctx)=>{
      for(let back=0;back<=1;back++){
        ctx.save();
        ctx.translate((back+.5)*size,size*(head?.57:.95));
        ctx.scale(size/1.6,-size/(head?1.6:1.84));
        ctx.beginPath();ctx.rect(-.8,-2,1.6,4);ctx.clip();
        const orange=ctx.createLinearGradient(0,head?-.55:0,0,head?.78:1.6);
        orange.addColorStop(0,'#ffc076');orange.addColorStop(.48,'#f28b35');
        orange.addColorStop(1,'#c85525');
        ctx.fillStyle=orange;ctx.fillRect(-1,-2,2,4);
        const fill=(color,d)=>{ctx.fillStyle=color;ctx.fill(new Path2D(d));};
        const dot=(x,y,a,b,color)=>{
          ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,tau);ctx.fill();
        };
        const mirror=f=>{for(const s of [-1,1]){ctx.save();ctx.scale(s,1);f();ctx.restore();}};
        const ivory='#fff0cf',copper='#ad4420';
        if(head){
          if(back){
            fill(copper,'M-.108 .68 Q-.13 .38 -.03 .124 Q.015 .04 .06 .19 L.13 .68Z');
            mirror(()=>{
              fill('#b94720','M.165 .57 Q.18 .21 .307 .17 Q.33 .34 .37 .53 Z');
              fill('#a9472180','M.49 .72 Q.56 .88 .69 .87 L.704 .71 Q.57 .67 .49 .72Z');
            });
          }else{
            // Recessed ears, pale tufts, scalloped bib and paired cheek curls.
            mirror(()=>{
              fill('#ffbf73','M.394 .41 Q.526 .64 .591 .793 Q.675 .82 .68 .64 L.65 .303 Q.47 .47 .29 .419Z');
              fill('#a54139','M.38 .432 Q.528 .597 .598 .738 Q.656 .703 .628 .356Z');
              fill('#f58c7b','M.401 .44 Q.538 .58 .588 .676 Q.606 .54 .593 .399Z');
              fill('#ffe3bb','M.428 .46 L.493 .543 L.487 .496 L.556 .522 L.526 .471 L.582 .468 L.554 .402Z');
              fill('#fff0cf','M-.004 -.035 Q.115 -.022 .248 -.133 Q.37 -.204 .58 -.137 L.54 -.204 L.665 -.191 Q.605 -.394 .21 -.582 L-.01 -.56Z');
              fill(copper,'M.104 .602 Q.176 .185 .327 .166 L.301 .36 L.448 .592Z');
              const blush=ctx.createRadialGradient(.405,-.099,0,.405,-.099,.122);
              blush.addColorStop(0,'#ff7576ba');blush.addColorStop(1,'#ff817100');
              dot(.405,-.099,.144,.095,blush);
              for(const [x,y] of [[.164,-.146],[.214,-.173],[.159,-.211]])dot(x,y,.011,.01,'#b36748');
              dot(.247,.218,.059,.023,'#ffcb7e');
            });
            fill(copper,'M-.098 .62 C-.134 .46 -.036 .159 0 .135 Q.078 .207 .098 .62Z');
          }
          mirror(()=>{
            fill('#bb521f','M.79 .18 Q.605 .063 .463 .094 Q.486 .157 .79 .306Z');
            fill('#b44b23','M.81 .04 Q.573 -.078 .503 -.044 Q.519 .021 .81 .123Z');
            fill('#bd5424','M.79 -.088 Q.62 -.169 .566 -.111 Q.65 -.071 .79 -.012Z');
          });
        }else{
          if(!back) fill(ivory,'M0 .39 C-.34 .42 -.364 .8 -.236 1.02 L-.271 1.12 L-.2 1.08 L-.21 1.27 L0 1.4 L.21 1.27 L.2 1.08 L.271 1.12 L.236 1.02 Q.43 .46 0 .39Z');
          mirror(()=>{
            fill('#b75720','M.55 .93 Q.391 .888 .315 1.019 L.55 1.069Z');
            fill('#c26022','M.54 .72 Q.39 .731 .354 .834 L.54 .813Z');
            fill('#bd5925','M.495 .414 Q.292 .418 .23 .5 L.53 .542Z');
          });
          fill(ivory,'M-.62 .29 Q-.28 .215 0 .29 Q.28 .215 .62 .29 V-.1 H-.62Z');
        }
        if(!head){
          const shadow=ctx.createLinearGradient(0,.93,0,1.31);
          shadow.addColorStop(0,'#731d1400');shadow.addColorStop(1,'#62171d86');
          ctx.fillStyle=shadow;ctx.fillRect(-.6,.93,1.2,.5);
        }
        ctx.restore();
      }
    });
  }
  // Split only at the colour seam, sharing the original smooth normals across it.
  function sculpt(name){
    const [n,raw]=LV.restMeshes[name];
    const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
    const data=new Int16Array(bytes.buffer), pos=Float32Array.from(data.subarray(0,n*3),v=>v*.0001);
    const triangles=new Uint16Array(bytes.buffer,n*6);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setIndex(new T.BufferAttribute(triangles,1));geo.computeVertexNormals();
    if(name==='arm'){
      const color=[];
      for(let i=0;i<n;i++){
        const y=pos[i*3+1], band=smooth(y,-.425,-.389)-smooth(y,-.347,-.329);
        new T.Color(0xf3903c).lerp(new T.Color(0xc25728),band)
          .lerp(new T.Color(0xffedcb),1-smooth(y,-.525,-.479)).toArray(color,i*3);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(color,3));return geo;
    }
    const normals=geo.attributes.normal.array;
    const index=[],xyz=[],norm=[],uv=[],map=new Map(),head=name==='face';
    for(let i=0;i<triangles.length;i+=3){
      let z=0;
      for(let j=0;j<3;j++){
        const k=triangles[i+j]*3;
        z+=pos[k+2]+(head?.04+.1*pos[k+1]:0);
      }
      const side=z<0?1:0;
      for(let j=0;j<3;j++){
        const v=triangles[i+j],k=v*3,key=v+side*n;
        if(!map.has(key)){
          map.set(key,xyz.length/3);
          xyz.push(pos[k],pos[k+1],pos[k+2]);
          norm.push(normals[k],normals[k+1],normals[k+2]);
          uv.push((side+.5+pos[k]/1.6)/2,(head?.43:.05)+pos[k+1]/(head?1.6:1.84));
        }
        index.push(map.get(key));
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    return geo;
  }

  // Elliptical sections with independent offsets and taper.
  function loft(rings,sides=16,power=1){
    const geo=new T.BufferGeometry(),p=[],idx=[],colors=[];
    const signed=a=>Math.sign(a)*pow(abs(a),power);
    rings.forEach(([y,w,d,z=0,x=0,color=0xffffff],j)=>{
      for(let i=0;i<sides;i++){
        const a=tau*i/sides;
        p.push(x+w*signed(sin(a)),y,z+d*signed(cos(a)));
        colors.push(...new T.Color(color).toArray());
        if(j){
          const k=(j-1)*sides+i,l=(j-1)*sides+(i+1)%sides;
          idx.push(k,l,k+sides,k+sides,l,l+sides);
        }
      }
    });
    geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    return geo;
  }
  function line(parent,mat,points,radius,n=10){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    return add(parent,new T.TubeGeometry(path,n,radius,5,false),mat);
  }
  function eyesAndWhiskers(head){
    const eyes=[];
    const paint=texture(192,224,(c,w,h)=>{
      const amber=c.createLinearGradient(0,40,0,h);
      amber.addColorStop(0,'#251526');amber.addColorStop(.5,'#47212a');
      amber.addColorStop(.87,'#c97634');amber.addColorStop(1,'#643027');
      c.fillStyle=amber;c.fillRect(0,0,w,h);
      for(const [x,y,r,col] of [[98,83,68,'#201625'],[62,60,23,'#fff9e4'],[128,141,10,'#ffecc2']]){
        c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
      }
    });
    const lens=new T.MeshBasicMaterial({map:paint});
    const eyeGeo=new T.SphereGeometry(1,22,14);
    const uv=eyeGeo.attributes.uv,vert=eyeGeo.attributes.position;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(1+vert.getX(i))*.5,(1+vert.getY(i))*.5);
    const cocoa=flat(0x522033),cream=soft(0xffe7bd);
    for(const s of [-1,1]){
      const eye=group(head,s*.28,.005,.479);
      eye.rotation.y=s*.33;
      add(eye,eyeGeo,lens).scale.set(.105,.132,.057);
      eyes.push(eye);
      line(head,cocoa,[[0,-.155,.622],[s*.034,-.19,.626],[s*.085,-.184,.631],[s*.111,-.159,.631]],.009);
      for(let i=0;i<3;i++){
        const y=-.098-i*.044;
        line(head,cream,[[s*.32,y,.48],[s*.56,y+.018,.452],[s*(.951-.045*i),y+.084-.088*i,.366]],.006,6);
      }
    }
    line(head,cocoa,[[0,-.101,.628],[0,-.16,.626]],.008,3);
    const nose=loft([[-.137,.001,.002],[-.115,.044,.023],[-.087,.073,.037],[-.068,.061,.031],[-.059,.01,.005]]);
    add(head,nose,soft(0x963e3c),0,0,.615);
    return eyes;
  }

  // A single swept striped tail. Rings follow the curved centreline rather
  // than rotating a chain of separate solids. Positions are updated in place.
  function buildTail(parent){
    const bands=[0xd8581e,0xf8a140,0xf79b37,0xae421a,0xb7451a,0xf89832,0xf59736,0xf59032,
      0xba481f,0xb7471c,0xfa9e40,0xffaa4b,0xffad53,0xc45924,0xc85d2c,0xffb457,0xffc36e,
      0xffeaca,0xffeccd,0xffefcc,0xfff3d1,0xffefc7,0xffefc7];
    const n=14,last=bands.length-1;
    const geo=loft(bands.map((b,i)=>[i/last,.1,.1,0,0,b]),n);
    const tail=add(parent,geo,soft(0xffffff,{vertexColors:true}));
    const chain=bands.map(()=>new V()), side=new V(),up=new V(),dir=new V();
    const pos=geo.attributes.position,pt=new V();
    tail.frustumCulled=false;
    return (t,speed,swim,lean)=>{
      const wave=sin(t*1.7)*.135;
      chain.forEach((v,i)=>{
        const u=i/last, flex=sin(t*2.2-3*u)*u*u;
        v.set((.21+wave)*u+.77*sin(1.86*u)*u-.31*lean*u,
          .565-.33*sin(u*3.35)+(.61-.40*speed)*u*u+flex*.12+(swim?.36*u:0),
          -.29-.93*sin(u*2.39)-speed*.61*u);
      });
      chain.forEach((p,i)=>{
        const u=i/last;
        dir.subVectors(chain[Math.min(last,i+1)],chain[Math.max(0,i-1)]).normalize();
        side.set(1,0,0).addScaledVector(dir,-dir.x).normalize();
        up.crossVectors(dir,side);
        const tip=[.142,.126,.096,.052,.002];
        const r=i>last-5?tip[i-last+4]:(.114+.073*sin(2.92*u));
        for(let j=0;j<n;j++){
          const a=tau*j/n;
          pt.copy(p).addScaledVector(side,r*sin(a)).addScaledVector(up,-r*cos(a));
          pos.setXYZ(i*n+j,pt.x,pt.y,pt.z);
        }
      });
      pos.needsUpdate=true;geo.computeVertexNormals();
    };
  }
  function dress(body){
    const vermilion=soft(0xd32935),leaf=soft(0x94132b),brass=soft(0xffbe4d);
    const leather=soft(0x723522),lining=soft(0xad5429),cream=soft(0xffe5b8);
    const scarf=add(body,loft([
      [1.177,.31,.32],[1.207,.47,.465],[1.253,.503,.486],
      [1.318,.512,.498],[1.343,.493,.48],[1.373,.534,.515],
      [1.444,.519,.504],[1.518,.461,.437],[1.524,.341,.33]
    ],36),vermilion);
    const points=scarf.geometry.attributes.position;
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),z=points.getZ(i);
      points.setY(i,points.getY(i)+.075*x-.08*Math.max(0,z)*cos(5*x));
    }
    scarf.geometry.computeVertexNormals();
    // The folds narrow at the knot and flare out into a double swallowtail.
    const knot=group(body,-.338,1.38,-.345);
    add(knot,loft([[-.122,.03,.04],[-.09,.134,.113],[0,.174,.143],[.112,.11,.09],[.13,.04,.04]]),leaf);
    const streamers=[];
    for(let layer=0;layer<2;layer++){
      const length=layer?.72:.98;
      const rings=[];
      for(let j=14;j>=0;j--){
        const h=j/14;
        rings.push([-h*length,.066+h*.086,.027+.015*cos(h*6),-.155*sin(h*3.6),-.22*h,
          j===13?0xffbc69:layer?0xad1932:0xf33839]);
      }
      const flap=add(knot,loft(rings,10,.56),soft(0xffffff,{vertexColors:true,side:T.DoubleSide}));
      streamers.push(flap);
    }
    // Cloisonné sun clasp and braided cross-body strap.
    const disk=(parent,x,y,z,r,mat)=>{
      const disc=add(parent,new T.CylinderGeometry(r,r*.92,.038,12),mat,x,y,z);
      disc.rotation.x=Math.PI/2;return disc;
    };
    disk(body,.284,1.286,.416,.106,brass);
    disk(body,.284,1.286,.44,.067,soft(0x2e8485));
    disk(body,.284,1.286,.463,.029,brass);
    line(body,leather,[[-.32,1.32,.18],[-.175,1.117,.398],[.111,.909,.454],[.392,.719,.277],[.481,.674,.097],[.471,.658,-.076],[.371,.699,-.279],[.291,.737,-.388]],.044,24);
    line(body,leather,[[-.34,1.3,-.19],[-.237,1.144,-.354],[.1,.9,-.439]],.045,9);
    const bag=group(body,.106,.916,-.421);
    bag.rotation.z=.125;
    const pouch=loft([[-.266,.17,.068],[-.244,.32,.138],[-.187,.367,.149],
      [.123,.334,.119],[.205,.295,.096],[.207,.02,.002]],20,.36);
    add(bag,pouch,leather);
    // Wax-sealed envelope flap, with rolled edges and curved wedge corners.
    add(bag,loft([[-.082,.084,.01],[-.054,.22,.024],[.03,.327,.035],
      [.175,.342,.045],[.226,.301,.041],[.242,.195,.002]],18,.35),lining,0,0,-.136);
    const letter=group(bag,-.01,.081,-.182);
    add(letter,loft([[-.089,.145,.007],[-.082,.16,.011],[.08,.16,.011],[.09,.145,.007]],12,.21),cream);
    line(letter,lining,[[-.157,.069,-.013],[0,-.028,-.015],[.157,.069,-.013]],.007,8);
    disk(letter,0,-.021,-.024,.039,vermilion);
    disk(bag,0,-.125,-.161,.044,brass);
    return {streamers,bag};
  }

  function buildLantern(arm){
    const grip=group(arm,.004,-.542,.171);
    const lamp=group(grip,0,-.434,0);
    lamp.scale.setScalar(.865);
    const frame=soft(0x623127),rim=soft(0xffb448);
    const shell=loft([[-.243,.084,.084],[-.199,.145,.145],[-.101,.205,.205],
      [0,.219,.219],[.1,.204,.204],[.2,.138,.138],[.243,.079,.079]],12);
    const light=add(lamp,shell,flat(0xffeb96));
    for(const sign of [-1,1]){
      const cap=add(lamp,loft([[-.045,.168,.168],[-.027,.19,.19],[.01,.179,.179],[.061,.097,.097],[.066,.005,.005]],12),frame,0,sign*.225,0);
      if(sign<0)cap.rotation.x=Math.PI;
      add(lamp,new T.TorusGeometry(.178,.011,5,12),rim,0,.214*sign,0).rotation.x=Math.PI/2;
    }
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+.77;
      line(lamp,frame,[-1,-.5,0,.5,1].map(t=>{
        const r=.224-.077*t*t;
        return [r*sin(a),t*.198,r*cos(a)];
      }),.011,8);
    }
    line(lamp,frame,[[-.111,.246,0],[-.153,.413,0],[0,.515,0],[.153,.413,0],[.111,.246,0]],.019,14);
    add(lamp,loft([[-.386,.036,.036],[-.323,.015,.015],[-.273,.011,.011]],8),soft(0xea4130));
    const lanternLight=new T.PointLight(0xffae53,.85,6,1.65);
    lamp.add(lanternLight);
    const glow=texture(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,32);
      for(const [d,a] of [[0,1],[.3,.55],[.63,.12],[1,0]])g.addColorStop(d,'rgba(255,172,52,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    });
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    lamp.add(halo);
    return {grip,lantern:lamp,lanternLight,halo,light};
  }

  function lowerBody(parent){
    const geo=sculpt('body'),position=geo.attributes.position;
    const skinIndex=[],skinWeight=[];
    for(let i=0;i<position.count;i++){
      const a=position.getX(i)>0?1:3,y=position.getY(i);
      const foot=1-smooth(y,.12,.315),chest=smooth(y,.365,.706);
      skinIndex.push(0,a,a+1,0);skinWeight.push(chest,1-chest-foot,foot,0);
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4));
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeight,4));
    const mesh=new T.SkinnedMesh(geo,soft(0xffffff,{map:paintCoat('body')}));
    parent.add(mesh);
    const root=new T.Bone(),bones=[root],legs=[];
    mesh.add(root);
    for(const side of [1,-1]){
      const hip=new T.Bone(),ankle=new T.Bone();
      hip.position.set(.249*side,.612,0);
      ankle.position.set(.008*side,-.4,0);
      hip.add(ankle);root.add(hip);
      bones.push(hip,ankle);legs.push({hip,ankle,side});
    }
    mesh.bind(new T.Skeleton(bones));
    mesh.frustumCulled=false;
    return legs;
  }

  LV.buildCourier=function(){
    const root=new T.Group(),body=group(root);
    root.name='honey-courier';
    const legs=lowerBody(body);
    const head=group(body,0,1.935,.034);
    add(head,sculpt('face'),soft(0xffffff,{map:paintCoat('face')}));
    const eyes=eyesAndWhiskers(head);
    const shadowMap=texture(64,64,ctx=>{
      const g=ctx.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,'rgba(27,12,34,.95)');g.addColorStop(.49,'rgba(27,12,34,.66)');
      g.addColorStop(1,'rgba(27,12,34,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    });
    const shade=add(root,new T.PlaneGeometry(1.91,1.28),new T.MeshBasicMaterial({
      map:shadowMap,depthWrite:false,transparent:true,opacity:.72
    }),0,.027,0);
    shade.rotation.x=-Math.PI/2;
    const sleeve=sculpt('arm'),coat=soft(0xffffff,{vertexColors:true});
    const arms=[-1,1].map(side=>{
      const arm=group(body,.444*side,1.187,.005);
      const skin=add(arm,sleeve,coat);
      skin.scale.x=side;return arm;
    });
    return {root,body,head,eyes,shade,legs,arms,tail:buildTail(body),...dress(body),...buildLantern(arms[1]),
      phase:0,raise:0,tilt:0,pace:0};
  };
  LV.poseCourier=function(c,state,t,dt){
    const swim=state.swimming,air=!state.grounded&&!swim;
    c.shade.visible=!swim&&!air;
    c.pace+=(state.speed-c.pace)*Math.min(1,dt*19);
    const s=c.pace;
    const {body,head,legs,arms}=c;
    c.phase+=dt*(s*10.7+5.8);
    const swing=s*sin(c.phase),lift=abs(swing);
    c.raise+=((state.lanternRaised?1:0)-c.raise)*Math.min(1,dt*9);
    c.tilt+=((state.lean||0)-c.tilt)*Math.min(1,dt*8);
    const pitch=swim?.93:air?-.11:.138*s;
    body.rotation.set(pitch,swing*.075,.21*c.tilt);
    body.position.set(0,swim?.2+sin(t*2.8)*.05:air?.09:lift*.077,0);
    head.rotation.set(-pitch*.86+.022*cos(2*t)+.033*lift,
      -.27*c.tilt-.08*swing+.13*sin(t*1.2)*(1-s),-.04*sin(t*1.8)*(1-s));
    head.position.y=1.935+.013*sin(t*2.8);
    const blink=1-.955*Math.max(0,1-abs((t%4.31)-3.71)/.096);
    for(const eye of c.eyes)eye.scale.y=blink;
    for(const {hip,ankle,side} of legs){
      const stride=swing*side;
      hip.rotation.x=swim?side*.51*sin(t*7):air?side*.411:stride*1.09;
      ankle.rotation.x=swim?.28:air?.35:-.56*stride+.84*Math.max(0,-cos(c.phase)*side)*s;
    }
    arms[0].rotation.set(swim?sin(t*7)*.83:air?-1.97:swing*.9-.13,0,air?-.94:-.27);
    arms[1].rotation.set(swim?-2.76:air?-1.46:-.73-.28*swing-c.raise*1.52,0,
      swim?.89:.59+.39*c.raise);
    // Hang the lamp from the grip under gravity, independent of the wrist.
    c.grip.quaternion.copy(body.quaternion).multiply(arms[1].quaternion).invert();
    c.grip.rotateX(.2*swing+.054*sin(t*3));
    c.grip.rotateZ(.07*sin(t*2.7)+c.raise*.235+(swim?.37:0));
    c.lanternLight.intensity=(.72+.068*sin(7*t))*(1+.52*c.raise);
    c.halo.scale.setScalar(1.15+c.raise*.56);
    c.halo.material.opacity=.55+.15*c.raise;
    c.streamers.forEach((flap,j)=>{
      flap.rotation.x=.34+.83*s+.22*j+.097*sin(t*3.6+j);
      flap.rotation.z=-.36-.30*j+.1*sin(t*3.1+j);
      flap.rotation.y=-.1+j*.21+.11*sin(t*2.4+j);
    });
    c.bag.rotation.z=.125+.056*swing;
    c.tail(t,s,swim,c.tilt);
  };
})();
