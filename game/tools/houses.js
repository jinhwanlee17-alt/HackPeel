// The house picker uses stills from these five small Three.js sets.
// Render once at build time rather than running five more scenes on phones.
import * as T from 'three'
import {randomSource} from '../src/interior-textures.js'

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(936,650)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const cube=new T.BoxGeometry()
const ball=new T.DodecahedronGeometry(1,1)
const pine=new T.ConeGeometry(1,1,9)
const square=new T.CylinderGeometry(.8,1,1,9)
export function exterior(id){
  const rnd=randomSource(513+id)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1.44,.1,150)
  const colors=[0x96cfe2,0x87cdf0,0xf4c6a4,0xa6cddd,0xb6d8ef]
  scene.background=new T.Color(colors[id])
  scene.fog=new T.Fog(colors[id],22,41)
  scene.add(new T.HemisphereLight(0xfff6e4,0xe3dbd5,1.82))
  const sun=new T.DirectionalLight(0xffedd2,2.34)
  sun.position.set(-7,11,7)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.1,far:38})
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.018
  scene.add(sun)
  const materials=new Map()
  const cream=0xffeed0,white=0xfff8ee,umber=0x704634,slate=0x2d4047,pool=0x4abcd2
  const multi=(n,f)=>{for(let j=0;j<n;j++)f(j)}
  function block(x,y,z,w,h,d,c,rz=0,geo=cube,ry=0){
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,flatShading:geo===ball,roughness:.9}))
    const m=new T.Mesh(geo,materials.get(c))
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,ry,rz)
    m.castShadow=m.receiveShadow=true
    scene.add(m)
    return m
  }
  const orb=(x,y,z,w,h,d,c)=>block(x,y,z,w,h,d,c,rnd()-.5,ball,rnd()*3)
  const plant=(x,z,s,c=0x558043,y=0)=>{
    orb(x,y+.36*s,z,.65*s,.55*s,.53*s,c)
    multi(7,()=>orb(x+(.84*rnd()-.42)*s,y+(.26+rnd()*.55)*s,z+(.84*rnd()-.42)*s,.33*s,.38*s,.35*s,c))
  }
  function tree(x,z,h,type='oak'){
    block(x,.39*h,z,(type==='palm'?.021:.04)*h,.78*h,(type==='palm'?.021:.04)*h,0x70533b,0,square)
    if(type==='pine'){
      multi(4,i=>block(x,h*(.37+i*.165),z,h*(.219-i*.031),h*.422,h*(.219-i*.031),[0x2b5843,0x346849,0x477445,0x557a50][i],0,pine,i))
    }else if(type==='palm'){
      multi(12,i=>{
        const a=i*2.4,angle=.63+rnd()*.6,r=h*(.19+rnd()*.118)
        multi(9,j=>{
          const t=(j+.5)/9,dy=(angle*t-1.1*t*t)*r
          const leaf=orb(x+Math.cos(a)*r*t,h*.76+dy,z+Math.sin(a)*r*t,r*.109,.044,r*.138*Math.sin(Math.PI*t)**.6,i%2?0x477638:0x76963b)
          leaf.rotation.set(0,-a,Math.atan(angle-2.2*t))
        })
      })
    }else{
      multi(15,i=>orb(x+(rnd()-.5)*h*.42,h*(.63+rnd()*.3),z+(rnd()-.5)*h*.47,h*.213,h*.194,h*.23,[0x527a43,0x86ab50,0x779b46,0x648546][i%4]))
    }
  }
  function window(x,y,z,w,h,frame=cream,n=2,rows=2,glow=false){
    block(x,y,z,w+.13,h+.13,.12,frame)
    multi(n,i=>multi(rows,j=>{
      block(x+(i-(n-1)*.5)*w/n,y+(j-(rows-1)*.5)*h/rows,z+.069,w/n-.055,h/rows-.059,.042,
        glow&&i%2===0?(j?0xffc17b:0xf8a45d):j?0x81a5ad:0x456876)
    }))
    block(x,y-h*.5-.11,z+.056,w+.28,.105,.23,frame)
  }
  function door(x,y,z,c,trim=cream){
    block(x,y+1.15,z,1.43,2.33,.18,trim)
    block(x,y+1.1,z+.09,1.19,2.2,.12,c)
    window(x,y+1.56,z+.16,.8,.82,trim,2,2,true)
    block(x,y+.9,z+.21,.119,.12,.149,0xfbca73)
  }
  function gable(x,y,z,w,h,d,c,roof,trim=cream){
    const shape=new T.Shape()
    shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath()
    const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false})
    block(x,y,z-d,1,1,1,c,0,g)
    const angle=Math.atan2(h,w/2),len=Math.hypot(h,w/2)
    for(const sign of [-1,1]){
      block(x+sign*w*.25,y+h*.5,z-d*.5,len+.57,.185,d+.7,roof,-sign*angle)
      block(x+sign*w*.25,y+h*.5,z+.36,len+.57,.159,.16,trim,-sign*angle)
      multi(10,j=>block(x+sign*w*.25,y+h*.5+.1,z+.19-j*(d+.44)/10,len+.55,.078,.06,roof,-sign*angle))
    }
    g.disposeOnFinish=true
  }
  function siding(x,y,z,w,h,c){
    block(x,y+h/2,z-2,w, h,4,c)
    multi(Math.floor(h/.235),i=>block(x,y+i*.235+.115,z,w,.213,.072,c))
    for(const s of [-1,1])block(x+s*w*.49,y+h*.5,z,.123,h,.14,cream)
  }
  function steps(x,y,z,w,c){
    multi(4,i=>block(x,y*(4-i)/8,z+i*.32,w,y*(4-i)/4,.36,c))
  }
  function vase(x,y,z,c){
    block(x,y+.245,z,.33,.5,.33,0xb66641,Math.PI,square)
    plant(x,z,.63,c,y+.46)
  }
  const ground=[0x91af5e,0xf3daaa,0xb2a899,0x668657,0x94af62][id]
  block(0,-.16,0,80,.3,75,ground)
  if(id!==2){
    multi(11,i=>orb(-28+i*6,0,-20,7,3+rnd()*9,6,id===3?0x6c8998:0x7e9c89))
    if(id!==1)multi(22,i=>tree((rnd()-.5)*39,-7-rnd()*9,4+rnd()*6,id===3?'pine' : 'oak'))
  }
  multi(14,i=>orb(25*rnd()-11,6+rnd()*5,-10,1.2+rnd()*3,.45+rnd()*.45,2,0xfff8f0))
  let view=[6,4.35,16.44],target=[0,2.44,.1]
  if(id===0){
    siding(0,.25,2,6.35,3.04,0x83a684)
    block(0,.16,.07,6.63,.32,4.22,0xb29980)
    gable(0,3.29,2.04,6.5,2.39,4.41,0x83a684,0x774838)
    block(1.91,3.79,-.4,.74,3.68,.92,0xb66647)
    block(1.91,5.65,-.4,.96,.2,1.09,0x774838)
    window(0,4.09,2.12,1.23,.93,cream,3,2,true)
    for(const s of [-1,1]){
      const x=2.03*s
      window(x,1.84,2.1,1.4,1.46,cream,3,2)
      block(x,.87,2.37,1.66,.33,.43,0x9b5134)
      multi(9,i=>orb(x-.7+i*.17,1.11+rnd()*.13,2.42,.165,.174,.2,[0xffc362,0xd95965,0xffede5][i%3]))
    }
    gable(0,2.72,2.88,1.94,.7,1.09,0x93ab79,0x87543f)
    door(0,.28,2.12,0xa95d32)
    for(const sign of [-1,1])block(.89*sign,1.43,2.92,.15,2.7,.15,cream)
    steps(0,.36,2.93,2.19,0xd0ba9a)
    multi(8,i=>block(Math.sin(i)*.15,.01,i*.62+4.21,1.53,.07,.52,0xdac9b1,0,cube,rnd()*.26-.13))
    tree(-4.72,.04,7)
    tree(4.68,-1.63,6)
  }else if(id===1){
    view=[-6,4.45,15.7];target=[0,2.2,0]
    block(0,.39,.5,7.61,.78,5,0xd1b992)
    siding(0,.78,1.24,6.94,2.88,white)
    gable(0,3.66,1.24,7,1.55,4.17,white,0x507a91,white)
    window(0,4.21,1.34,1.55,.6,white,4,1)
    door(0,.81,1.34,0x3585a7,white)
    for(const s of [-1,1]){
      window(s*2.13,2.14,1.34,1.58,1.48,0x5489a3,3,2)
      for(const t of [1.22,3.44])block(s*t,2.1,2.86,.19,2.63,.19,white)
      for(const y of [.94,1.72])block(s*2.34,y,2.86,2.48,.1,.142,white)
      multi(9,j=>block(s*(1.35+j*.24),1.38,2.86,.067,.8,.075,white))
    }
    block(0,3.58,2.22,7.63,.213,2.14,0x507a91).rotation.x=.17
    block(0,3.37,3.26,7.57,.18,.14,white)
    steps(0,.81,3.05,2.09,0xd6bb95)
    block(0,.014,7,2,.074,6,0xc9b28d)
    tree(4.48,.8,7.52,'palm');tree(-5,-.05,6.4,'palm')
    block(0,.04,-14,80,.1,21,pool)
  }else if(id===2){
    view=[-6,5.8,17.38];target=[0,3.27,.32]
    multi(15,i=>{
      const x=i*2.8-19,h=5+rnd()*7
      block(x,h*.5,-9-rnd()*3,3.5,h,3.9,i%2?0x6e7c84:0xc59881)
    })
    block(0,3.13,0,7.12,6.26,4,0xa35037)
    multi(28,i=>multi(11,j=>{
      const x=-3.16+j*.68-(i%2)*.34
      if(Math.abs(x)<3.45)block(x,.112+i*.22,2.01,.654,.199,.035,[0xba6948,0x99432c,0xad5031,0xb85939][Math.floor(rnd()*4)])
    }))
    for(const x of [-2.27,0,2.27]){
      window(x,4.56,2.07,1.8,2.26,slate,3,4,x===0)
      if(x)window(x,1.68,2.07,1.8,2.32,slate,3,4,true)
    }
    door(0,.37,2.12,slate,slate)
    for(const y of [3.05,6.12,6.39])block(0,y,.05,7.47,.15,4.31,slate)
    block(.97,6.8,.12,2.09,.95,1.91,0x594d4b)
    block(0,2.76,2.51,1.91,.155,1.24,slate)
    steps(0,.41,2.34,1.8,0x726968)
    multi(11,j=>block(-5.5+j*1.1,.018,4,1.076,.065,3.85,0xc1bbac))
    block(0,-.01,7.22,22,.1,4.68,0x555b60)
    tree(-5.2,1.1,6.9);tree(5.29,1.7,6.92)
  }else if(id===3){
    view=[6.55,3.38,17.38];target=[0,3.15,0]
    block(0,.3,0,6.34,.6,5.51,0x724b37)
    gable(0,.53,2.17,6.61,5.96,5.19,0xa55c31,0x34454a,0xe6ae68)
    window(0,2,2.25,3.17,2.62,0x593f32,4,3,true)
    window(0,4.03,2.25,1.69,1.01,0x593f32,3,2,true)
    door(.02,.59,2.42,0x99543a,0x492e21)
    for(const sign of [-1,1])block(sign*1.67,1.74,2.38,.138,2.55,.146,0x5a3929)
    block(1.36,4.33,.07,.36,3.97,.36,0x2b363e)
    steps(0,.61,2.84,2.51,0x96603f)
    multi(11,i=>tree((i%2?1:-1)*(4+rnd()*2.4),2-rnd()*8,4.3+rnd()*5,'pine'))
    block(0,.014,6,1.92,.058,5.1,0xbb9261)
  }else{
    view=[6.7,4.7,17.4];target=[0,2.16,1.15]
    block(0,1.37,0,7.36,2.74,4.12,0xe8e2da)
    block(-.67,4.03,-.62,5.78,2.4,3.43,white)
    window(.74,1.4,2.14,5.25,2.28,slate,5,1)
    window(-.53,3.99,1.16,5.28,2.02,slate,5,1)
    for(const [x,y,z] of [[.74,1.4,2.24],[-.53,4.06,1.26]]){
      for(const sign of [-1,1])multi(5,i=>block(x+sign*(2.49-i*.095),y,z,.097,1.98,.035,i%2?0xe7d2bc:0xc0ad93))
      block(x,y+.68,z,.022,.69,.056,slate)
      block(x,y+.36,z,.74,.26,.059,0xebc791)
    }
    block(-.58,3.57,2.96,5.91,.063,.067,slate)
    multi(14,i=>block(-3.46+i*.444,3.22,2.96,.036,.65,.052,slate))
    vase(1.87,2.94,2.12,0x327241)
    block(-.69,5.35,-.21,6.21,.26,4.57,white)
    block(0,2.76,.5,7.97,.33,5.28,white)
    multi(12,i=>block(-3.56+i*.143,1.39,2.23,.092,2.7,.244,0xa86d47))
    block(3.58,1.39,2.47,.25,2.71,1.32,slate)
    block(0,.08,3.65,10,.135,4.08,white)
    block(.94,.158,4.06,6.51,.043,2.62,pool)
    multi(12,i=>block(.98,.188,2.96+i*.2,6.35,.009,.01,0x83e3ec))
    block(-3.52,1.24,4,.038,2.3,.05,slate)
    block(-3.52,2.35,4,1.19,.53,1.19,0xf3b972,0,pine)
    block(-2.69,.28,4.44,.92,.25,1.98,0xb38563)
    block(-2.69,.486,4.44,.94,.184,1.98,white)
    for(const x of [-5.2,4.55,5.72])tree(x,-.74,6+rnd()*2,'palm')
    vase(-2.8,.14,3.13,0x465526)
  }
  for(const sign of [-1,1]){
    multi(15,j=>{
      const x=sign*(1.65+rnd()*5),z=2.9+rnd()*2.8
      if(id===4&&Math.abs(x)<4.7||id===2&&Math.abs(x)<3.53||id===1&&z<3.3)return
      plant(x,z,.42+rnd()*.83,[0x50783d,0x7da042,0x426545,0x98ae5c][j%4])
      if(id===0||id===1)multi(5,()=>orb(x+.48*rnd(),.77+rnd()*.14,z,.109,.115,.107,[0xfff3bc,0xd6685b,0x8b81b9][j%3]))
    })
    if(id!==4)vase(sign*1.15,id===1?.79:id===3?.55:.05,id===1?2.29:2.66,0x547538)
  }
  camera.position.set(...view);camera.lookAt(...target)
  renderer.render(scene,camera)
  const url=renderer.domElement.toDataURL('image/webp',.92)
  for(const m of materials.values())m.dispose()
  scene.traverse(o=>{if(o.geometry?.disposeOnFinish)o.geometry.dispose()})
  sun.shadow.dispose()
  return url
}
