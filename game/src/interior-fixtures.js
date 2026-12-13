import * as T from 'three'

export function furnish(mesh,p,house,rnd,surfaces,obstacles) {
  const {box,add,panel,soft,cushion,pad,cyl,ball,rod,pottery,shade,at,pos} = mesh
  const brass=p.gold, color=(hex,f)=>new T.Color(hex).multiplyScalar(f)
  const ring=(x,y,z,r,t,col,finish='brass',rx=pi/2)=>{
    const segments=r<.061?14:r<.13?20:30
    add(new T.TorusGeometry(r,t,4,segments),x,y,z,1,1,1,col,finish,rx)
  }
  const pick = a=>a[Math.floor(rnd()*a.length)]
  const pi = Math.PI
  const light = '#fff4db', dark = '#342c29'
  const industrial = house===2 || house===4
  function obstacle(x,z,w,d) {
    const a = pos(x-w/2,0,z-d/2), b = pos(x+w/2,0,z+d/2)
    obstacles.push({minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minZ:Math.min(a.z,b.z),maxZ:Math.max(a.z,b.z)})
  }
  function spot(id,name,x,y,z,width,depth,flags={}) {
    const center=pos(x,y,z), forward=pos(0,0,1).sub(pos(0,0,0))
    const yaw = Math.atan2(forward.x,forward.z)
    surfaces.push({id,name,x:center.x,y:center.y,z:center.z,width,depth,yaw,...flags})
  }
  function floor(id,name,x,z,w,d) {
    spot(id,name,x,0,z,w,d,{floor:true})
  }
  function art(x,y,z,w,h,variant=1) {
    panel(x,y-.035,z+.007,w*1.32,h*1.28,'#3b2516','contact')
    box(x,y,z+.034,w,h,.045,p.frame,'wood')
    panel(x,y,z+.058,w-.052,h-.052,'#fff9e9')
    // Mitred moulding, a narrow inner fillet and a raised paper mat.
    for(const sign of [-1,1]){
      box(x+sign*(w/2-.013),y,z+.061,.026,h,.024,p.frame,'wood')
      box(x,y+sign*(h/2-.013),z+.061,w-.052,.026,.024,p.frame,'wood')
      box(x+sign*(w/2-.028),y,z+.062,.006,h-.052,.007,brass,'brass')
      box(x,y+sign*(h/2-.028),z+.062,w-.052,.006,.007,brass,'brass')
    }
    panel(x,y-.004,z+.059,w*.831,h*.83,'#cbb496')
    panel(x,y,z+.06,w*.82,h*.82,'#ffffff','art'+variant)
  }
  function books(x,y,z,count,laid=false) {
    let offset=0
    for(let i=0;i<count;i++) {
      const w=.026+rnd()*.038, h=.196+rnd()*.113, d=h*.695
      const col=pick([p.accent,p.rug,p.trim,'#9b6744','#a7553a','#f1dcba','#456660','#6e5245','#e2c3a6','#2f3847'])
      const trim=pick([light,brass,'#cfa97c'])
      if(laid) {
        at(x,y+offset+w/2,z,rnd()*.24-.12,()=>{
          box(0,0,0,h-.011,w-.006,d-.008,'#e7d7b9')
          for(const sign of [-1,1]) box(0,sign*(w/2-.002),0,h,.004,d,col)
          box(-h/2+.002,0,0,.006,w,d,col)
          for(let j=0;j<5;j++)box(0,(j-2)*w*.126,d*.5-.003,h-.013,.001,.001,'#bbaa91')
          box(0,w*.5+.0005,0,.048,.001,.09,trim)
        })
      } else {
        const xx=x+offset+w/2,zz=z+rnd()*.015
        box(xx,y+h/2,zz,w-.006,h-.012,d-.011,'#dacfb7')
        for(const sign of [-1,1]) box(xx+sign*(w/2-.002),y+h/2,zz,.004,h,d,col)
        box(xx,y+h/2,zz+d/2-.003,w,h,.011,col)
        for(const dy of [.055,.095,.82,.945])box(xx,y+dy*h,zz+d/2+.003,w*.9,.002,.001,trim)
        box(xx,y+h*.659,zz+d/2+.003,w*.81,.061,.002,color(col,.59))
        for(let k=0;k<4;k++)box(xx,y+h*.64+k*.008,zz+d/2+.004,w*(.69-.07*k),.003,.001,trim)
        ball(xx,y+h*.19,zz+d/2+.004,.005,.005,.001,trim)
      }
      offset+=w+.002
    }
  }
  function vase(x,y,z,s,col=p.rug) {
    shade(x,y,z,s*.65,s*.65,true)
    pottery(x,y,z,s,[[0,0],[.24,0],[.248,.037],[.305,.061],[.372,.134],[.421,.312],[.415,.45],[.369,.58],[.244,.717],[.179,.795],[.172,.896],[.176,.949],[.202,.957],[.21,.982],[.202,1],[.161,.996],[.147,.974],[.147,.84],[0,.84]],col,'ceramic')
    ring(x,y+.957*s,z,.186*s,.009*s,brass)
    for(const hh of [.18,.217]) ring(x,y+hh*s,z,(.333+.29*hh)*s,.008*s,color(col,.68),'ceramic')
    cyl(x,y+.946*s,z,.155*s,.15*s,.002,dark)
  }
  function plant(x,y,z,size,flowers=false) {
    const s=size, large=s>1, tall=large&&!flowers
    const glazed=(x+z+house)%2>.3
    const pot=glazed?pick(['#e7c899','#faf4dc','#ced3c0',p.accent]):pick(['#bd7450','#e0a073','#dbc6a1'])
    const finish=glazed?'ceramic':large?'wicker':'stone'
    const soil='#3e2c20'
    shade(x,y,z,.53*s,.53*s,true)
    pottery(x,y,z,s,[[0,0],[.142,0],[.147,.012],[.147,.031],[.135,.041],[.183,.272],
      [.191,.277],[.19,.31],[.177,.316],[.163,.311],[.161,.269],[0,.268]],pot,finish)
    ring(x,y+.31*s,z,.179*s,.009*s,pot,finish)
    ring(x,y+.038*s,z,.136*s,.006*s,color(pot,.67),finish)
    cyl(x,y+.292*s,z,.168*s,.158*s,.015*s,soil)
    if(!flowers)for(let k=0;k<13;k++){
      const a=2.4*k,r=s*(.04+rnd()*.11)
      ball(x+r*Math.cos(a),y+.299*s,z+r*Math.sin(a),s*.012,s*.006,s*.01,
        pick(['#826246','#baab8a','#988370','#6d5a43']))
    }
    // A fan of rising, bending petioles. Each blade has a raised center
    // vein, a curling tip and asymmetric edges that catch the window light.
    const count=flowers?15:tall?27:18
    const golden=pi*(3-Math.sqrt(5))
    const bloomColor=pick(['#fff4eb','#ec9459','#ffbd72','#f9ccbe'])
    for(let k=0;k<count;k++){
      const theta=k*golden+x+z
      const tx=Math.sin(theta), tz=Math.cos(theta)
      const high=1-k/count, bloom=flowers&&k%3===0
      const run=s*(.045+.145*(1-high)+rnd()*.058)
      const rise=s*((bloom?.47:tall?.13:.1)+high*(bloom?.24:tall?.63:.4)+.112*rnd())
      const bx=x+run*tx,bz=z+run*tz,by=y+s*.296+rise
      const midX=x+run*tx*.36,midZ=z+run*tz*.36
      const green=pick(['#4b693b','#586f31','#627c46','#415d32'])
      const baseR=tall?.009:.005
      rod(x+tx*.035*s,y+.284*s,z+tz*.035*s,midX,by-rise*.39,midZ,s*baseR,green,'',s*baseR*.76)
      rod(midX,by-rise*.39,midZ,bx,by,bz,s*baseR*.76,green,'',s*baseR*.44)
      if(bloom){
        const col=rnd()<.32?'#fff6da':bloomColor
        for(let petal=0;petal<7;petal++){
          const a=petal*.898
          ball(bx+.038*s*Math.sin(a),by+.009*s*Math.sin(a),bz+.038*s*Math.cos(a),
            .022*s,.009*s,.041*s,col,'petals',.19,a,.16)
        }
        ball(bx,by+.008*s,bz,.019*s,.014*s,.019*s,'#d99a2b')
        continue
      }
      const len=(tall?.226:.158)*s*(.8+.56*rnd())
      const spread=len*(.17+rnd()*.17)
      const v=[],uv=[],colors=[],index=[]
      const rows=tall?9:6,cols=tall?4:2
      for(let j=0;j<=rows;j++) {
        const t=j/rows
        const w=spread*Math.sin((t**.923)*pi)**.78
        const h=len*((high*.94+.46)*t-(.77+.42*(1-high))*t*t)
        const tilt=.43*Math.cos(theta*11)+.31*Math.sin(t*5)
        for(let i=0;i<=cols;i++) {
          const l=i/cols*2-1
          const offset=w*l*(1+.053*Math.sin(j*4.3+theta))
          const reach=len*t*(1-.21*high)+.26*w*t*tilt
          const crease=w*(.34*Math.abs(l)-.22*l*l)+offset*tilt
          v.push(bx+reach*tx+offset*tz,by+h+crease,bz+reach*tz-offset*tx)
          const tint=(.69+.52*t)*(1+.16*l)
          colors.push(tint,tint,tint);uv.push(i/cols,t)
          if(i&&j){
            const a=j*(cols+1)+i
            index.push(a-cols-2,a-1,a,a-cols-2,a,a-cols-1)
          }
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(index)
      geo.computeVertexNormals()
      add(geo,0,0,0,1,1,1,pick(['#609243','#79aa54','#498658','#6f9b40','#3e763f','#467d50']),'leaf')
    }
  }
  function pendant(x,z,y,size=.25) {
    cyl(x,3.251,z,.102,.097,.091,p.frame,'metal')
    ring(x,3.209,z,.093,.006,brass)
    rod(x,3.27,z,x,y+.177,z,.006,dark)
    cyl(x,y+.225,z,.034,.049,.119,brass,'brass')
    ring(x,y+.279,z,.035,.004,p.frame,'metal')
    ball(x,y-.038,z,.081,.096,.081,'#ffefd4','bulb')
    if(industrial) {
      const profile=[[.99,-.047],[.988,-.03],[.921,.021],[.817,.069],[.694,.107],[.461,.15],[.229,.168],[.213,.19],[.178,.204],[.04,.204]]
      pottery(x,y,z,1,profile.map(([r,h])=>[size*r,h]),p.frame,'metal')
      ring(x,y-.049,z,size*.982,.007,brass)
      cyl(x,y-.046,z,size*.969,size*.973,.006,'#fff5cd','bulb')
    } else {
      const woven=house===1||house===3
      const steps=44
      const outer=size*.95,inner=size*(woven?.41:.598)
      cyl(x,y+.063,z,inner,outer,.273,'#ffe1ad','bulb',0,0,0,44)
      for(let i=0;i<steps;i++){
        const a=i*pi*2/steps
        const sx=Math.sin(a),sz=Math.cos(a)
        rod(x+(inner+.005)*sx,y+.203,z+(inner+.005)*sz,x+(outer+.004)*sx,y-.08,z+(outer+.004)*sz,
          woven?.004:.003,woven?p.wood:'#ebc795','wood',woven?.0055:.004)
      }
      for(const [h,r] of [[.2,inner],[-.078,outer]])ring(x,y+h,z,r,.009,brass)
      if(woven)for(let j=1;j<13;j++){
        const t=j/13
        ring(x,y-.078+.278*t,z,outer+(inner-outer)*t,.0036,p.wood,'wood')
      }
    }
    panel(x,y-.08,z+size,size*3.8,size*3.8,'#ffe1a0','glow')
  }
  function wallLight(x,y,z) {
    panel(x,y+.017,z+.018,1.04,1.49,'#ffe7bf','glow')
    cyl(x,y,z+.049,.097,.102,.071,brass,'brass',pi/2,0,0,32)
    ring(x,y,z+.083,.085,.007,color(brass,.54),'brass',0)
    rod(x,y,z+.09,x,y-.126,z+.19,.012,brass,'brass')
    cyl(x,y-.109,z+.19,.078,.045,.076,brass,'brass')
    ball(x,y+.006,z+.19,.114,.122,.114,'#fff1d0','bulb')
    ring(x,y-.079,z+.19,.082,.007,brass)
    panel(x,y+.008,z+.312,.646,.646,'#ffd79b','glow')
  }
  function deskLamp(x,y,z) {
    const paint=house===4?p.frame:color(p.accent,.46)
    shade(x,y,z,.274,.249,true)
    cyl(x,y+.022,z,.085,.122,.041,paint,'metal',0,0,0,32)
    ring(x,y+.015,z,.114,.006,brass)
    cyl(x,y+.048,z,.044,.047,.025,brass,'brass')
    cyl(x+.066,y+.044,z,.01,.012,.016,p.frame,'metal')
    for(const side of [-1,1]) {
      const zz=z+side*.015
      rod(x,y+.061,zz,x-.082,y+.336,zz,.008,brass,'brass')
      rod(x-.082,y+.336,zz,x+.079,y+.574,zz,.008,brass,'brass')
    }
    for(const [ax,ay] of [[0,.058],[-.082,.337],[.079,.574]]){
      cyl(x+ax,y+ay,z,.027,.027,.052,paint,'metal',pi/2)
      cyl(x+ax,y+ay,z+.03,.011,.011,.009,brass,'brass',pi/2)
    }
    const shadeGeo=new T.LatheGeometry([[.133,-.08],[.128,-.04],[.12,.018],[.092,.065],[.04,.099],[.034,.13],[0,.133]].map(([r,h])=>new T.Vector2(r,h)),28)
    add(shadeGeo,x+.113,y+.538,z,1,1,1,paint,'metal',0,0,.615)
    cyl(x+.159,y+.47,z,.131,.131,.006,'#fff2c8','bulb',0,0,.615,28)
    ball(x+.163,y+.459,z,.041,.039,.041,'#fff1c3','bulb')
    panel(x+.19,y+.434,z+.108,.418,.424,'#ffd79a','glow')
  }
  function clock(x,y,z) {
    panel(x,y-.028,z+.016,.866,.896,'#2b2216','shade')
    cyl(x,y,z+.052,.326,.326,.088,p.frame,'wood',pi/2,0,0,48)
    cyl(x,y,z+.1,.301,.301,.018,p.cloth,'',pi/2,0,0,48)
    ring(x,y,z+.109,.302,.009,brass,'brass',0)
    for(let i=0;i<60;i++){
      const a=i*pi/30, r=i%5?.278:.248
      rod(x+r*Math.cos(a),y+r*Math.sin(a),z+.113,x+.286*Math.cos(a),y+.286*Math.sin(a),z+.113,i%5?.0018:.006,p.frame)
    }
    rod(x,y,z+.119,x-.116,y+.08,z+.119,.012,p.frame)
    rod(x,y,z+.126,x+.143,y+.161,z+.126,.008,p.frame)
    rod(x-.049,y+.073,z+.132,x+.122,y-.19,z+.132,.003,p.rug)
    ball(x,y,z+.138,.021,.021,.009,brass,'brass')
  }
  function rug(x,z,w,d) {
    shade(x,.001,z,w*.87,d*.8)
    box(x,.012,z,w,.021,d,'#cab393','linen')
    panel(x,.0235,z,w,d,p.cloth,'rug',-pi/2)
    for(const side of [-1,1]) {
      box(x+side*(w/2-.005),.013,z,.012,.022,d,p.rug,'linen')
      for(let i=0;i<Math.floor(d/.025);i++){
        const len=.047+.049*rnd()
        box(x+side*(w/2+len/2),.008,z+d/2-i*.025,len,.009,.014,p.cloth,'linen',0,rnd()*.15-.075)
      }
    }
  }
  function pull(x,y,z,width) {
    const metal=house===2?p.frame:brass
    for(const sign of [-1,1]){
      const sx=x+sign*width*.417
      cyl(sx,y,z+.004,.015,.018,.007,metal,'brass',pi/2,0,0,12)
      cyl(sx,y,z+.022,.007,.008,.037,metal,'brass',pi/2,0,0,10)
    }
    rod(x-width*.5,y,z+.037,x+width*.5,y,z+.037,.009,metal,'brass')
  }
  function slab(x,z,w,d,h,col,finish) {
    // Keep the full bearing surface clear for the aquarium.
    soft(x,h-.023,z,w,.046,d,.006,col,finish)
    const edge=color(col,.69)
    box(x,h-.048,z,w-.022,.011,d-.024,edge,finish)
    if(!industrial)soft(x,h-.057,z,w-.036,.013,d-.039,.005,col,finish)
  }
  function cabinet(x,z,w,d,h,id,name,col=p.wood,top=p.wood,finish='wood',drawers=false) {
    obstacle(x,z,w,d)
    shade(x,0,z,w,d)
    const y0=industrial?.089:.127
    const margin=industrial?.037:.051
    const front=z+d/2-.017
    if(industrial)box(x,y0/2,z,w-.15,y0,d-.13,p.frame,'wood')
    else for(const side of [-1,1])for(const end of [-1,1]){
      const lx=x+side*(w/2-.092), lz=z+end*(d/2-.096)
      pottery(lx,0,lz,1,[[.029,.007],[.034,.016],[.037,.064],[.045,.078],[.047,.116],[.052,.131]],p.frame,'wood')
      cyl(lx,.008,lz,.031,.033,.016,brass,'brass',0,0,0,12)
      shade(lx,0,lz,.137,.142,true)
    }
    box(x,(h+y0)/2-.027,z-.006,w-.056,h-y0-.054,d-.074,color(p.frame,.67),'wood')
    box(x,y0+.018,z,w-.046,.047,d-.043,col,'wood')
    box(x,h-.075,z,w-.061,.036,d-.062,col,'wood')
    for(const sign of [-1,1]) {
      const sx=x+sign*(w/2-.04)
      box(sx,(h+y0)/2-.014,z,.031,h-y0-.075,d-.047,col,'wood')
      box(sx,(h+y0)/2-.014,front,.032,h-y0-.073,.018,col,'wood')
    }
    slab(x,z,w,d,h,top,finish)
    panel(x,h-.087,z+d/2+.011,w-.056,.061,'#281505','corner',0,0,pi)
    const count=Math.max(drawers?1:2,Math.round(w/(drawers?.76:.52)))
    const dw=(w-2*margin)/count
    const rows=drawers?3:1,dh=(h-y0-.123)/rows
    for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
      const xx=x-w/2+margin+(i+.5)*dw
      const yy=y0+.039+(j+.5)*dh
      const frame=drawers?.023:.039
      const panelW=dw-frame*2-.014,panelH=dh-frame*2-.014
      soft(xx,yy,front-.001,dw-.007,dh-.007,.025,.004,col,'wood')
      if(!industrial&&panelH>.045) {
        const wicker=!drawers&&col===p.wood
        const inlay=wicker?color(p.wood,1.13):color(col,.84)
        panel(xx,yy,front+.012,panelW+.018,panelH+.018,'#30251d')
        panel(xx,yy,front+.013,panelW,panelH,inlay,wicker?'wicker':'wood')
        for(const sign of [-1,1]){
          const edge=sign*(panelW/2+.004)
          box(xx+edge,yy,front+.014,.012,panelH+.021,.013,color(col,.93),'wood')
          box(xx,yy+sign*(panelH/2+.004),front+.014,panelW+.003,.012,.013,col,'wood')
          box(xx+edge,yy,front+.021,.005,panelH+.01,.003,color(col,1.08))
        }
      }
      if(drawers)pull(xx,yy,front+.013,dw*.294)
      else {
        const handleX=xx+(i%2===0?1:-1)*(dw/2-.027)
        if(industrial) {
          rod(handleX,yy+dh*.07,front+.044,handleX,yy+dh*.39,front+.044,.007,brass,'brass')
          for(const h of [.11,.35])rod(handleX,yy+h*dh,front+.013,handleX,yy+h*dh,front+.044,.007,brass,'brass')
        } else {
          const hy=yy+dh*.295
          cyl(handleX,hy,front+.017,.016,.018,.01,brass,'brass',pi/2,0,0,12)
          cyl(handleX,hy,front+.03,.009,.009,.027,brass,'brass',pi/2,0,0,10)
          ball(handleX,hy,front+.05,.022,.022,.018,brass,'brass')
        }
      }
    }
    if(id)spot(id,name,x,h,z,w-.04,d-.032)
  }
  function table(x,z,w,d,h,id,name,top=p.wood,finish='wood',shelf=false) {
    obstacle(x,z,w,d)
    shade(x,0,z,w,d)
    const stain=house===3?p.frame:p.wood
    slab(x,z,w,d,h,top,finish)
    box(x,h-.078,z,w-.2,.058,d-.186,color(stain,.82),'wood')
    const front=z+d/2-.076
    if(!id || id==='workbench'||id==='cart') {
      const n=Math.max(2,Math.round(w/.79))
      for(let i=0;i<n;i++) {
        const span=(w-.265)/n
        const xx=x-(w-.265)*.5+(i+.5)*span
        soft(xx,h-.121,front,span-.004,.115,.071,.008,stain,'wood')
        pull(xx,h-.121,front+.036,span*.23)
      }
    } else if(h>.64) {
      box(x,h-.109,front,w-.225,.092,.048,stain,'wood')
      box(x,h-.157,front,w-.233,.011,.041,p.frame,'wood')
    }
    for(const sign of [-1,1])for(const side of [-1,1]) {
      const lx=x+side*(w/2-.106), lz=z+sign*(d/2-.104)
      if(industrial) {
        soft(lx,h/2-.025,lz,.072,h-.05,.07,.006,p.frame,'metal')
        box(lx,.022,lz,.074,.026,.074,brass,'brass')
      } else {
        pottery(lx,0,lz,1,[[.029,.012],[.031,h*.34],[.036,h*.51],[.042,h*.706],
          [.047,h*.772],[.041,h*.78],[.044,h*.81],[.049,h*.84],[.05,h-.053]],stain,'wood')
        ring(lx,h*.774,lz,.045,.004,color(stain,.59),'wood')
        cyl(lx,.014,lz,.029,.03,.028,brass,'brass')
        box(lx,h-.106,lz,.091,.113,.094,stain,'wood')
      }
      shade(lx,0,lz,.139,.144,true)
    }
    if(shelf) {
      soft(x,.143,z,w-.184,.042,d-.174,.006,stain,'wood')
      box(x,.134,z+d*.5-.089,w-.22,.012,.009,color(stain,.71),'wood')
      panel(x,.168,z,w-.18,d-.17,'#492306','corner',-pi/2,0,pi)
      if(shelf==='towels') {
        for(let i=0;i<4;i++) {
          const xx=x-.581+i*.213,tone=i%2===0?p.cloth:p.accent
          cyl(xx,.267,z+.041,.1,.1,.387,tone,'linen',pi/2)
          for(const radius of [.047,.08])ring(xx,.267,z+.235,radius,.005,color(tone,.91),'linen',0)
        }
        for(let i=0;i<3;i++)soft(x+.464,.211+i*.079,z+.04,.408,.088,.374,.032,i===1?p.accent:p.cloth,'linen')
      } else {
        const trays=id==='coffee'?1:2
        const bh=Math.min(.205,h-.307), bw=Math.min(.39,w*.206)
        const bx=x+w*.202, by=.166+bh/2
        for(let i=0;i<trays;i++){
          const xx=bx+(i-(trays-1)*.5)*(bw+.028)
          soft(xx,by,z+.102,bw,bh,.38,.011,'#c59b64','wicker')
          box(xx,by+bh/2+.004,z+.102,bw-.031,.006,.344,'#997658','wicker')
          for(const sign of [-1,1]){
            box(xx+sign*(bw/2-.008),by+bh/2+.007,z+.102,.016,.013,.377,'#c59b64','wicker')
            box(xx,by+bh/2+.007,z+.102+sign*.181,bw,.013,.016,'#c59b64','wicker')
          }
          box(xx,by+bh/2-.013,z+.298,bw,.014,.013,'#a77844','leather')
          soft(xx,by+.005,z+.293,bw*.34,.039,.008,.003,'#4d341c','leather')
        }
        for(const off of [-.305,-.125])books(x+w*off,.166,z+.18,id==='coffee'?2:4,true)
      }
    }
    if(id)spot(id,name,x,h,z,w-.034,d-.034)
  }
  function shelves(x,z,y,w,d,count=2) {
    const step=.41
    for(let i=0;i<count;i++) {
      const yy=y+i*step
      soft(x,yy,z,w,.048,d,.006,p.wood,'wood')
      box(x,yy-.019,z+d/2,w-.015,.006,.003,color(p.wood,.73),'wood')
      panel(x,yy-.04,z-d/2+.014,w*1.2,.35,'#443932','contact')
      for(const sign of [-1,1]) {
        const xx=x+sign*w*.39
        box(xx,yy-.108,z-d/2+.023,.031,.189,.024,p.frame,'metal')
        box(xx,yy-.03,z,.031,.012,d*.95,p.frame,'metal')
        rod(xx,yy-.17,z-d/2+.035,xx,yy-.031,z+d*.31,.009,brass,'brass')
      }
      const top=yy+.024
      const side=i%2===0?1:-1
      books(x+side*w*.27-.18,top,z,7)
      if(i===0) vase(x-side*w*.29,top,z,.29,p.accent)
      else plant(x-side*w*.29,top,z,.36)
      if(w>1.85) {
        if(i===0) books(x,top,z,3,true)
        else { vase(x,top,z,.26,p.rug); vase(x+.21,top,z,.18,'#e7d8ac') }
      }
    }
  }
  function chair(x,z,angle=0) {
    obstacle(x,z,.53,.56)
    at(x,0,z,angle,()=>{
      shade(0,0,0,.57,.56)
      for(const i of [-1,1])for(const j of [-1,1]){
        rod(i*.216,.012,j*.231,i*.17,.448,j*.17,.017,p.frame,'wood',.025)
        cyl(i*.216,.011,j*.231,.017,.018,.023,brass,'brass',0,0,0,10)
        if(j<0)rod(i*.176,.403,-.169,i*.194,.895,-.25,.021,p.frame,'wood',.017)
      }
      soft(0,.403,0,.477,.039,.461,.017,p.frame,'wood')
      pad(0,.457,0,.498,.093,.484,.033,p.accent,industrial?'leather':'linen')
      // Bentwood back follows an arc and tapers toward each end.
      const back=new T.BoxGeometry(.549,.163,.034,20,3,1)
      const pts=back.attributes.position
      for(let j=0;j<pts.count;j++){
        const x=pts.getX(j), t=x/.275
        pts.setY(j,pts.getY(j)*(1-.17*t**4)-.035*t*t)
        pts.setZ(j,pts.getZ(j)+.084*t*t)
      }
      back.computeVertexNormals()
      add(back,0,.839,-.284,1,1,1,p.frame,'wood',-.11)
      for(const sign of [-1,1]){
        for(const dy of [-.031,.031])ball(sign*.196,.819+dy,-.265,.006,.006,.003,brass,'brass')
        rod(sign*.177,.357,-.178,sign*.177,.357,.178,.013,p.frame,'wood')
      }
      if(!industrial)for(let i=-2;i<=2;i++){
        const sx=i*.056
        rod(sx,.425,-.207,sx*1.17,.805,-.274+.019*(i/2)**2,.009,p.frame,'wood',.008)
      }
    })
  }
  function sofa(x,z,w) {
    obstacle(x,z,w,1.04)
    at(x,0,z,0,()=>{
      const seats=Math.round(w/.98), sw=(w-.411)/seats
      const trim=house===2?'leather':house===4?'linen':'velvet'
      shade(0,.024,0,w,1.12)
      for(const i of [-1,1])for(const j of [-1,1]){
        const xx=i*(w/2-.159), zz=.37*j
        cyl(xx,.086,zz,.047,.031,.142,p.frame,'wood')
        cyl(xx,.021,zz,.032,.033,.042,brass,'brass')
        shade(xx,0,zz,.171,.184,true)
      }
      soft(0,.156,0,w-.107,.053,.959,.013,p.frame,'wood')
      soft(0,.274,0,w-.046,.213,1.01,.053,color(p.seat,.93),trim)
      soft(0,.647,-.404,w-.053,.823,.231,.08,p.seat,trim,-.045)
      panel(0,.379,.487,w-.267,.078,'#23180e','corner',0,0,pi)
      for(let i=0;i<seats;i++) {
        const cx=-w/2+.205+sw*(i+.5)
        pad(cx,.471,.056,sw-.009,.199,.934,.063,p.seat,trim)
        pad(cx,.827,-.192,sw-.014,.283,.591,.093,color(p.seat,1.04),trim,pi*.5-.163)
        for(const u of [-1,1]) {
          const sx=cx+u*sw*.241
          panel(sx,.835,-.038,.089,.081,'#18291b','shade',-.158)
          ball(sx,.839,-.04,.014,.014,.009,color(p.seat,.898),trim)
        }
      }
      for(const i of [-1,1]) {
        const side=i*(w/2-.118)
        soft(side,.546,.006,.223,.576,1.038,.073,p.seat,trim)
        pad(side,.792,.023,.236,.115,1.035,.052,color(p.seat,1.025),trim)
        shade(i*(w/2-.536),.573,.135,.861,.481)
        cushion(i*(w/2-.465),.797,.087,.547,.544,.229,p.cloth,'linen',-.269,-i*.271,i*.216)
        cushion(i*(w/2-.713),.734,.217,.462,.41,.201,i<0?'#c3724a':p.rug,'velvet',-.306,-i*.112,i*.093)
      }
      if(w>2.5){
        const sections=[[.566,.211],[.571,.474],[.562,.552],[.534,.588],[.469,.608],
          [.216,.612],[.138,.606],[.083,.657],[.044,.823],[.018,1.012],[-.005,1.09],
          [-.061,1.14],[-.181,1.168],[-.321,1.143],[-.512,1.093],[-.561,.938]]
        const cols=40
        const blanket=new T.PlaneGeometry(.591,1,cols,sections.length-1)
        const v=blanket.attributes.position, colors=[]
        for(let i=0;i<v.count;i++){
          const k=Math.floor(i/(cols+1)), [z,y]=sections[k], u=i%(cols+1)
          const ripple=Math.sin(u*.953+.52*Math.sin(k*.472))
          const wave=.0085*ripple+.006*Math.sin(u*.572+k*.377)
          v.setX(i,v.getX(i)-.309+.064*Math.sin(k*.39))
          v.setY(i,y+wave+.014+.009*Math.sin(u*.171))
          v.setZ(i,z+wave)
          const tint=(u===3||u===5||u===35||u===37)?.54:1
          colors.push(tint,tint,tint)
        }
        blanket.setAttribute('color',new T.Float32BufferAttribute(colors,3))
        blanket.computeVertexNormals()
        add(blanket,0,0,0,1,1,1,p.cloth,'linen')
        for(let i=0;i<=cols;i++){
          const xx=v.getX(i), yy=v.getY(i), zz=v.getZ(i)
          rod(xx,yy,zz,xx-.005,yy-.048-.027*rnd(),zz-.008,.0044,p.cloth,'linen',.0034)
        }
      }
    })
  }
  return {spot,floor,obstacle,art,books,plant,pendant,wallLight,deskLamp,clock,rug,cabinet,table,shelves,chair,sofa}
}
