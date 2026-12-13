import {fishPortrait} from './aquatics.js'
import {randomSource} from './interior-textures.js'

// Draw a small product illustration once, on a shared, off-screen canvas.
// The resulting transparent PNG is used at all three sizes in the library.
let studio
const portraits=new Map()
export function preview(category,item) {
  let src
  if(category==='fish')src=fishPortrait(item)
  else {
    const key=category+'/'+item.id
    src=portraits.get(key)
    if(!src){
      studio??=illustrator()
      src=studio(category,item)
      portraits.set(key,src)
    }
  }
  return '<img alt="" src="'+src+'" draggable="false">'
}

const {PI,sin,cos,sqrt,min,max,round,hypot,abs}=Math
const tau=2*PI
function tone(color,v) {
  const rgb=parseInt(color.slice(1),16)
  const channel=x=>round(v>0?x+(255-x)*v:x*(1+v))
  return 'rgb('+channel(rgb>>16)+','+channel(rgb>>8&255)+','+channel(rgb&255)+')'
}
function illustrator(){
  const canvas=document.createElement('canvas')
  const scale=1.5
  canvas.width=160*scale;canvas.height=104*scale
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.scale(scale,scale)
  ctx.lineCap='round';ctx.lineJoin='round'
  let rand,base
  const between=(lo,hi)=>lo+(hi-lo)*rand()
  const shade=v=>tone(base,v)
  const stops=(g,colors)=>{
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  const fade=(x,y,u,v,...colors)=>stops(ctx.createLinearGradient(x,y,u,v),colors)
  const glow=(x,y,r,...colors)=>stops(ctx.createRadialGradient(x,y,0,x,y,r),colors)
  function paint(p,fill,outline,w=1){
    if(fill){ctx.fillStyle=fill;ctx.fill(p)}
    if(outline){ctx.lineWidth=w;ctx.strokeStyle=outline;ctx.stroke(p)}
    return p
  }
  // Each pair of coordinates is a line or a curve, depending on control points.
  function path(points,fill,outline,w){
    const p=new Path2D(typeof points==='string'?points:'')
    if(typeof points!=='string')for(const pt of points){
      if(pt.length===2)p.lineTo(...pt)
      else if(pt.length===4)p.quadraticCurveTo(...pt)
      else p.bezierCurveTo(...pt)
    }
    return paint(p,fill,outline,w)
  }
  const line=(points,col,w)=>path(points,null,col,w)
  function box(x,y,w,h,r,col,border,lw){
    const p=new Path2D()
    p.roundRect(x,y,w,h,r)
    return paint(p,col,border,lw)
  }
  function dot(x,y,a,b,col,turn=0){
    const p=new Path2D()
    p.ellipse(x,y,a,b,turn,0,tau)
    return paint(p,col)
  }
  function local(x,y,angle,draw){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);draw();ctx.restore()
  }
  function clip(p,draw){
    ctx.save();ctx.clip(p);draw();ctx.restore()
  }
  function shadeUnder(x,y,w,h){
    local(x,y,0,()=>{
      ctx.scale(1,h/w)
      dot(0,0,w,w,glow(0,0,w,'#182f40a1','#1c394a43','#14313a00'))
    })
  }
  const silver=(x,w)=>fade(x,0,x+w,0,'#495d67','#d4e5e2','#7e9497','#43525e')
  const metal=(x,w)=>fade(x,0,x+w,0,'#192931','#4f6b75','#293e48','#13242d')
  const black='#162d37'
  function waterDots(x,y,w,h) {
    for(let i=0;i<13;i++){
      const radius=between(.48,1.77),u=x+rand()*w,v=y+rand()*h
      dot(u,v,radius,radius,'#effeff3b')
      dot(u+.35,v-.22,radius*.55,radius*.56,'#ffffffa5')
    }
  }
  function tank(t){
    shadeUnder(80,89,72,10)
    if(t.shape==='cylinder'){
      const width=min(76,70*t.width/t.height),h=min(69,74*t.height/t.width)
      const x=80-width/2,y=51-h/2,r=width/2
      const top=[[x,y],[x,y-14,x+width,y-14,x+width,y]]
      const body=[...top,[x+width,y+h],[x+width,y+h+14,x,y+h+14,x,y+h],[x,y]]
      path(body,fade(x,y,x+width,y,'#1b6477','#5fb9cb','#9ee1df','#56c1cc','#14748e'),black,1.4)
      dot(80,y+h,r,10,'#173b49')
      dot(80,y+h-3,r,10,fade(x,y,x+width,y,'#1b6270','#54a3ac','#227889'))
      line([[x,y+h-4],[x,y+h+10,x+width,y+h+10,x+width,y+h-4]],'#b1f6f294',1.3)
      box(x+3,y+2,width-6,9,1,'#d2f8f6')
      dot(80,y,r,10,'#effefa')
      dot(80,y+3,r-1,9,fade(x,y,x+width,y,'#86d7df','#d4fff8','#70b7ca'))
      dot(80,y,r,10,'#a5f5fc24')
      line([[x,y],[x,y+14,x+width,y+14,x+width,y],[x+width,y-14,x,y-14,x,y]],black,2.2)
      box(x+8,y+11,5,h-10,2,'#ffffff96')
      box(x+15,y+13,1,h-10,.5,'#ffffff7d')
      box(80+r*.45,y+11,5,h-8,1,'#ffffff53')
      waterDots(x+11,y+14,width-20,h-20)
      return
    }
    const w=min(116,62*t.width/t.height), h=max(23,min(62,116*t.height/t.width))
    const bow=t.shape==='bow'?12:0
    const a=min(27,t.depth/t.width*w*.6),b=a*.53
    const x=80-(w+a)/2,y=50-(h-b)/2-bow*.28
    const face=[[x,y],[x+w*.43,y+bow,x+w,y],[x+w,y+h],[x+w*.43,y+h+bow,x,y+h],[x,y]]
    const top=[[x,y],[x+a,y-b],[x+w+a,y-b],[x+w,y],[x+w*.43,y+bow,x,y]]
    const side=[[x+w,y],[x+w+a,y-b],[x+w+a,y+h-b],[x+w,y+h],[x+w,y]]
    path(face,fade(x,y,x+w*.41,y+h,'#baf1ed','#7bd3da','#489cac','#227d96'),'#224957',1.3)
    path(side,fade(x+w,y,x+w+a,y+h,'#599fb3','#1b5871','#0e384d'),'#234651',1.5)
    path(top,'#e3f5ed',black,1.9)
    ctx.save();ctx.translate(0,3.2)
    path(top,fade(x,y,x+w,y,'#9bdce5','#cefff6','#7ecfcd'),'#5fb2c6',.6)
    ctx.restore()
    line(top,black,1.45)
    line([[x+a,y-b],[x+a,y+h-b],[x,y+h]],'#1d516e66',1.1)
    line([[x+w,y+h],[x+w+a,y+h-b]],black,3.6)
    line([[x,y+h],[x+w*.43,y+h+bow,x+w,y+h]],black,3.7)
    line([[x+1,y+h-3],[x+w*.43,y+h-3+bow,x+w,y+h-3]],'#a9edec',.8)
    clip(path(face),()=>{
      path([[x+3,y+h],[x+20,y],[x+31,y],[x+12,y+h]],'#ffffff36')
      path([[x+15,y+h],[x+34,y],[x+36,y],[x+19,y+h]],'#ffffff50')
      line([[x+2,y+4],[x+2,y+h-3]],'#edffff',1.2)
      const xx=x+w*.75
      path([[xx,y+h],[xx+13,y],[xx+20,y],[xx+7,y+h]],'#f3ffff2d')
      waterDots(x+w*.2,y+9,w*.76,h-15)
    })
    line([[x+w-2,y+1],[x+w-2,y+h-3]],'#b2f8f6c9',1.2)
    line([[x+w+a-2,y-b+2],[x+w+a-2,y+h-b-3]],'#dcfaff98',.8)
  }
  function blade(x,y,u,v,width,curve,style){
    const len=hypot(u-x,v-y)
    local(x,y,Math.atan2(u-x,y-v),()=>{
      const points=[[0,0],[width-curve,-len*.39,width+curve,-len*.78,0,-len],
        [-width+curve,-len*.8,-width-curve,-len*.33,0,0]]
      const leaf=path(points,fade(-width,0,width,-len,shade(-.67),base,shade(.3)))
      path([[0,0],points[1],[curve,-len*.76,-curve,-len*.29,0,0]],'#112b2255')
      if(width>4){
        line([[0,0],[-curve,-len*.29,curve,-len*.76,0,-len]],'#dceba37c',.73)
        if(style==='broad')clip(leaf,()=>{
          for(let n=0;n<6;n++){
            const yy=-len*(.12+n*.117)
            for(const s of [-1,1])line([[0,yy],[s*width*.61,yy-len*.13,s*width,yy-len*.29]],'#eefdb055',.56)
          }
        })
      }
    })
  }
  function pebble(x,y,w,h,col,rotation=0){
    local(x,y,rotation,()=>{
      dot(0,0,w,h,fade(0,-h,0,h,tone(col,.31),col,tone(col,-.58)))
      dot(-w*.19,-h*.47,w*.47,h*.24,'#fffee543',-.13)
    })
  }
  function greenery(p){
    shadeUnder(80,90,51,7)
    const shape=p.shape
    if(shape==='lily') {
      const flower=p.id==='red-tiger-lotus'?'#ff7b88':'#fff1f3'
      for(let i=0;i<5;i++){
        const x=80+37*cos(i*2.4),y=63+16*sin(i*2.4)
        local(x,y,i*.13-.31,()=>{
          dot(0,0,26,10,fade(-8,-7,10,9,shade(.28),base,shade(-.47)))
          for(let j=0;j<12;j++)line([[0,0],[25*cos(j*tau/12),9*sin(j*tau/12)]],'#efef975b',.64)
        })
      }
      for(let j=0;j<3;j++)for(let i=-3;i<=3;i++){
        const len=37-j*7
        local(80,65,i*(.48-.08*j),()=>{
          path([[0,0],[-12,-9,-8,-len*.67,0,-len],[10,-len*.62,11,-6,0,0]],
            fade(0,0,0,-len,'#c44d77',flower,'#fff9ea'),'#da96aa',.4)
        })
      }
      dot(80,60,10,5,'#ffc13a');dot(78,58,7,2,'#fff292')
      return
    }
    if(shape==='moss'){
      const ball=p.id==='marimo-ball'
      const mounds=ball?[[80,54,34,34]]:Array.from({length:5},(_,i)=>[
        37+i*21,i===2?between(45,69):between(58,74),between(17,25),between(13,21)
      ])
      if(!ball)mounds.push([82,73,32,15])
      const teardrop=['dwarf-baby-tears','marsilea','monte-carlo'].includes(p.id)
      for(const [x,y,w,h] of mounds){
        dot(x,y,w,h,fade(x,y-h,x,y+h,shade(.22),base,shade(-.64)))
        for(let j=0;j<(ball?530:160);j++){
          const a=rand()*tau,t=sqrt(rand()),dy=t*sin(a),xx=x+w*t*cos(a),yy=y+h*dy
          const tint=shade(between(-.25,.23)-dy*.28)
          if(teardrop)dot(xx,yy,between(1.2,3.8),between(.7,2.1),tint,rand()*PI)
          else line([[xx,yy],[xx+between(-3,3),yy-between(2,p.id==='flame-moss'?15:5)]],tint,between(.7,2.2))
        }
      }
      return
    }
    if(shape==='anemone'||shape==='coral'||shape==='fan'){
      const soft=shape==='anemone',fan=shape==='fan'
      function tendril(x,y,xx,yy,r,light=0) {
        const bend=between(-8,8),mid=(xx+x)*.5
        const points=[[x,y],[mid+bend,y-8,xx-bend,yy+9,xx,yy]]
        line(points,fade(x,y,xx,yy,shade(-.56),base,shade(.33+light)),r)
        ctx.save();ctx.translate(-r*.22,0);line(points,'#fffbd751',r*.23);ctx.restore()
        if(soft||!fan)dot(xx,yy,r*.42,r*.44,shade(.51))
      }
      const count=soft?32:fan?14:9
      for(let i=0;i<count;i++){
        const dx=between(-51,51),x=80+dx
        const y=13+(dx/51)**2*29+rand()*(soft?34:14)
        const r=soft?between(4,8):fan?3.1:between(5,9)
        const bx=80+dx*.34
        tendril(bx,85,x,y,r)
        if(!soft)for(let j=0;j<4;j++){
          const a=.25+j*.145,branchX=bx+(x-bx)*a,branchY=85+(y-85)*a
          tendril(branchX,branchY,branchX+between(-19,18),branchY-between(13,28),r*.56,.14)
        }
      }
      pebble(79,86,26,7,'#958172')
      return
    }
    if(shape==='stem'||shape==='fern'){
      const fern=shape==='fern', n=fern?12:7
      for(let i=0;i<6;i++){
        const x=80+(i-2.5)*14, y=13+abs(i-2)*7+rand()*9
        const bx=80+(x-80)*.45
        line([[bx,87],[x,y]],shade(-.3),1.9)
        for(let j=1;j<=n;j++){
          const u=j/n,px=bx+(x-bx)*u,py=87+(y-87)*u
          for(const side of [-1,1]){
            const xx=px+side*between(10,22)*(1-.65*u)
            blade(px,py,xx,py-8-rand()*6,fern?2.3:5.1,2*side)
          }
        }
      }
    } else {
      const broad=shape==='broad',kelp=shape==='kelp'
      const n=broad?16:kelp?14:45
      for(let i=0;i<n;i++){
        const side=i%2?-1:1
        const dx=rand()*56*side, xx=80+dx, h=between(45,78)-abs(dx)*.38
        const y=90-h+(i>n*.72?21:0)
        const x=80+dx*.22+between(-8,8)
        if(broad){
          const hx=x+(xx-x)*.36,hy=y+h*.55
          line([[x,89],[hx,hy]],shade(-.33),1.7)
          blade(hx,hy,xx,y,between(9,14),side*6,shape)
        } else blade(x,90,xx,y,kelp?between(6,12):between(1,3.8),side*between(8,23),shape)
      }
    }
    pebble(68,88,14,4,'#8d7660');pebble(90,89,12,5,'#ab9883')
  }
  function facets(x,y,w,h,angle=0) {
    local(x,y,angle,()=>{
      const pts=[[-w*.95,h*.69],[-w,-h*.036],[-w*.57,-h*.83],[-w*.17,-h],[w*.63,-h*.68],[w,-h*.03],[w*.78,h*.8],[w*.08,h]]
      for(const pt of pts){pt[0]+=w*between(-.08,.08);pt[1]+=h*between(-.11,.11)}
      const center=[between(-.22,0)*w,between(-.34,.02)*h]
      const stone=path(pts,base)
      for(let i=0;i<pts.length;i++){
        const [u,v]=pts[i]
        const light=-u/w*.12-v/h*.34
        path([pts[i],center,pts[(i+1)%pts.length]],fade(0,0,u,v,shade(light-.09),shade(light+.14)))
      }
      clip(stone,()=>{
        for(let j=0;j<60;j++) {
          const x=between(-w,w), y=between(-h,h)
          line([[x,y],[x+w*rand()*.29,y-h*rand()*.37]],j%3?'#2d190e2b':'#fffbdc5b',between(.28,1.3))
        }
      })
    })
  }
  function drift(branch) {
    // The heartwood follows a bent center line. Taper the bark and annual
    // layers at different rates so branches split naturally near the ends.
    function limb(x,y,u,v,r,tip=1.2) {
      const len=hypot(x-u,y-v)
      local(x,y,Math.atan2(u-x,y-v),()=>{
        const bend=between(-.25,.25)*len
        const a=[bend*.3,-len*.17,bend,-len*.37,bend*.65,-len*.59]
        const b=[bend*.28,-len*.77,-bend*.16,-len*.79,0,-len]
        const strip=(side,t)=>[
          a[0]+side*r*.787,a[1],a[2]+side*r*.72,a[3],a[4]+side*r*.684,a[5],
          b[0]+side*r*.51,b[1],b[2]+side*r*.316,b[3],side*tip*t,b[5]
        ]
        const left=strip(-1,1),right=strip(1,1)
        path([[-r,0],left.slice(0,6),left.slice(6),[0,-len-tip,tip,-len],
          [right[8],right[9],right[6],right[7],right[4],right[5]],[right[2],right[3],right[0],right[1],r,0]],
          fade(-r,0,r,-len,shade(-.5),shade(-.1),shade(.23)))
        for(let j=-2;j<=2;j++){
          const d=j*.31, points=strip(d,.72)
          line([[d*r,0],points.slice(0,6),points.slice(6)],j%2?'#ffdaa273':'#281415a5',max(.42,.109*r))
        }
        dot(0,0,r,r*.44,shade(-.34))
        dot(0,-len,tip,tip*.47,shade(.39))
      })
    }
    const off=between(-6,6)
    limb(65,76,22,86,branch?6:10,2)
    limb(76,74,127,87,branch?5:8,2)
    limb(74,76,36,68,branch?4:6)
    limb(73,75,47+off,35,branch?5:7,2)
    limb(50+off,38,26+off,21,2.9)
    limb(49+off,38,54+off,16,2.7)
    limb(70,76,104,40+off,branch?7:11,3)
    limb(103,41+off,131,26,3.9)
    limb(101,45+off,94,13,3.7)
    if(branch) {
      limb(67,74,71,23,4)
      limb(71,33,82,16,2)
      limb(49,53,24,44,2.5)
      limb(110,36,118,16,2.1)
    }
    limb(45,83,112,56,branch?8:14,3)
    limb(83,71,135,64,branch?4:6,1.8)
    limb(68,75,35,92,branch?5:9,1.6)
    dot(64,76,6,4,shade(.18),-.46)
    dot(64,76,5,3,shade(-.57),-.46)
  }
  function decor(p){
    shadeUnder(80,88,66,9)
    const stone=fade(0,18,0,92,shade(.31),base,shade(-.37))
    switch(p.shape){
      case 'wood':case 'branch':drift(p.shape==='branch');break
      case 'rock':{
        if(p.id==='river-slate'){
          for(let i=0;i<5;i++)facets(80+between(-11,11),82-13*i,53-5*i,10,between(-.16,.16))
        }else if(['rose-granite','white-marble','mossy-boulder'].includes(p.id)){
          pebble(72,56,38,31,p.color,-.41)
          pebble(115,68,19,15,p.color,.27)
          pebble(48,75,22,13,p.color)
          pebble(89,80,14,8,p.color)
        }else {
          const lean=between(-.38,.38),w=between(21,41)
          facets(76,51,w,38,lean)
          facets(43,68,between(15,24),between(13,21),-.25)
          facets(113,64,between(15,25),between(21,27),.33)
          facets(81,82,between(14,23),9)
          if(p.id==='lava-rock'||p.id==='dragon-stone')for(let j=0;j<29;j++){
            const y=between(29,69),x=76+(51-y)*lean+between(-14,14)
            dot(x,y,between(1,4),between(2,6),'#2515115b',lean+.13)
          }
        }
        break
      }
      case 'cave':case 'arch':{
        const cave=p.shape==='cave'
        const d='M18 86 Q 21 12 81 14 Q 132 13 141 86 L104 86 Q93 26 64 56 Q56 66 55 86 Z'
        path(d,stone,shade(-.38),1.5)
        path('M52 85 Q62 10 108 57 L116 85 L97 85 Q85 36 64 61 L56 85Z',shade(-.59))
        if(cave)path('M52 85 Q60 20 99 58 L112 85Z',fade(0,48,0,86,'#080e16',shade(-.82),shade(-.51)))
        for(let i=0;i<=10;i++){
          const t=PI*i/10
          facets(80+43*cos(t),76-42*sin(t),17,14,1.54-t)
        }
        break
      }
      case 'crystal':
        for(const i of [-1,1,-2,2,0]){
          const h=i===0?78:between(45,69)
          local(80+i*7,86,i*.325,()=>{
            path([[-12,0],[-11,-h*.69],[1,-h],[10,-h*.82],[13,-1]],fade(0,0,0,-h,shade(-.5),base,shade(.53)))
            path([[-5,-1],[-2,-h*.79],[10,-h*.82],[13,-1]],'#372f526a')
            path([[-11,-h*.69],[1,-h],[-2,-h*.78]],'#ffffffa6')
            path([[-12,0],[-11,-h*.69],[-6,-h*.72],[-8,-1]],'#ffffff52')
            line([[-5,-1],[-2,-h*.79],[10,-h*.82]],'#ffffffd0',.9)
          })
        }
        break
      case 'shell':
        for(let i=-8;i<=8;i++){
          local(80,86,i*.122,()=>{
            const h=74-abs(i)*.907
            path([[0,0],[-8,-h*.72,-6,-h],[0,-h-7,6,-h],[7,-h*.74,0,0]],
              fade(-6,0,6,0,shade(-.28),shade(.61),base,shade(-.46)))
          })
        }
        pebble(80,86,15,5,p.color)
        break
      case 'ruin':case 'pagoda':{
        const temple=p.shape==='pagoda'
        const slab=(x,y,w,h)=>{
          box(x,y,w,h,1,stone,shade(-.43),.8)
          box(x+1,y,w-2,2,1,shade(.32))
        }
        const column=(x,y,h)=>{
          box(x-6,y,12,h,1,fade(x-6,0,x+6,0,shade(-.4),shade(.37),base,shade(-.43)))
          line([[x-3,y],[x-3,y+h]],shade(-.14),1.35)
          slab(x-9,y-3,18,5);slab(x-9,y+h-2,18,5)
        }
        slab(29,83,102,7);slab(37,77,86,6)
        if(temple){
          for(let i=0;i<2;i++){
            const y=48-i*31
            box(59,y,42,29,1,shade(-.58))
            for(const x of [55,80,105])column(x,y,29)
            const roof='M28 0Q44 11 80 -15Q115 11 132 0Q125 16 29 9Z'
            local(0,y-4,0,()=>{
              path(roof,fade(0,-12,0,10,shade(.12),shade(-.57)),shade(-.38))
              for(let s=-4;s<=4;s++)line([[80+s*4,-11+abs(s)*3],[80+s*10,9]],'#ecdbb17f',.94)
            })
          }
        }else{
          for(const x of [50,80])column(x,31,45)
          column(111,52,24)
          slab(33,24,65,9)
          path('M28 24L66 9L103 24Z',shade(.09),shade(-.34))
          path('M41 21L66 13L90 21Z',shade(-.36))
          facets(94,81,17,9)
        }
        break
      }
    }
  }
  function substrate(item){
    shadeUnder(80,86,72,9)
    const sand=item.group==='Sands', rubble=item.group==='Rubble'
    const center=55
    path('M15 73Q61 -3 145 73Q84 100 15 73Z',fade(0,28,0,92,shade(.27),base,shade(-.52)))
    const n=sand?760:rubble?140:230
    for(let i=0;i<n;i++){
      const dx=between(-1,1), x=80+dx*63
      const y=center+16*dx*dx+sqrt(1-dx*dx)*44*(i/n-.54)
      const w=sand?between(.5,2):rubble?between(3,10):between(2,6)
      if(sand)dot(x,y,w,w*.6,shade(between(-.34,.36)-i/n*.18))
      else {
        const col=between(-.3,.26)-i/n*.17
        local(x,y,between(-.6,.6),()=>{
          dot(0,0,w,w*.78,fade(0,-w,0,w,shade(col+.4),shade(col),shade(col-.36)))
          dot(-.19*w,-.35*w,w*.43,w*.21,'#fffee543')
        })
      }
    }
  }
  function pipe(pts,r=5){
    line(pts,black,r+1.5);line(pts,'#526970',r)
    ctx.save();ctx.translate(-r*.18,-r*.24);line(pts,'#adc5c4',r*.23);ctx.restore()
  }
  function lamp(item){
    const bar=item.shape==='bar', clipOn=item.shape==='clip'
    const wide=bar?66:item.shape==='spot'?34:43
    shadeUnder(80,87,wide,7)
    const beam=fade(0,29,0,89,'#ffffff',base+'dd',base+'36')
    const w=bar?57:clipOn?25:item.shape==='spot'?12:20
    path([[80-w,33],[80+w,33],[80+wide,86],[80-wide,86]],beam)
    dot(80,85,wide,5.6,base+'a1')
    dot(80,85,wide*.66,3,'#ffffffdb')
    path([[70,35],[81,35],[68,86],[50,86]],'#ffffff57')
    if(clipOn){
      pipe([[32,71],[28,22,46,16,79,19]],4)
      box(18,67,29,17,4,metal(18,29))
      box(18,74,22,4,1,'#d0d8db')
    }
    if(bar||clipOn){
      if(bar)for(const x of [28,132]){
        pipe([[x,18],[x,9]],2)
        box(x-7,13,14,6,1,silver(x-7,14))
      }
      box(80-w-6,18,2*w+12,18,4,fade(0,18,0,36,'#6b8791','#142734','#32434b','#152634'))
      box(80-w-3,20,2*w+6,1.2,.5,'#8d9fa3')
      box(80-w,31,2*w,6,2,base)
      for(let i=0;i<w*2;i+=5)dot(80-w+2+i,34,1.8,1.51,'#ffffff')
    }else {
      pipe([[80,7],[80,15]],3.7)
      box(70,12,20,14,4,silver(70,20))
      path([[80-w-6,36],[80-w-3,8,80+w+3,8,80+w+6,36]],metal(80-w-6,2*w+12))
      dot(80,36,w+6,6,black)
      dot(80,36,w+2,4.7,base)
      dot(80,36,w*.86,3,'#fffdf1')
      if(item.shape==='pond')for(const x of [39,121]){
        dot(x,77,13,10,metal(x-12,24));dot(x,74,10,6,base);dot(x,74,6,4,'#fffefa')
      }
    }
    dot(80,43,30,30,glow(80,39,29,'#ffffffbc',base+'4d',base+'00'))
  }
  function filter(item){
    const {shape,capacity}=item
    shadeUnder(80,90,49,7)
    function ribs(x,y,w,n){
      for(let i=0;i<n;i++) {
        box(x,y+i*5,w,2.4,1,black)
        box(x+.7,y+i*5+2.2,w-1.4,.8,.4,'#aad3cbad')
      }
    }
    function motor(x,y,w,h){
      box(x,y,w,h,5,metal(x,w),black,.84)
      box(x+3,y+1.4,w-6,1.53,.6,'#a9c8c8')
      dot(x+w-8,y+9,3,3,'#092f38')
      dot(x+w-8,y+8.5,2,2,'#69f4c1')
      box(x+5,y+6,w*.24,4,1,shade(.16))
    }
    const shell=(x,y,w,h)=>{
      box(x,y,w,h,6,fade(x,0,x+w,0,shade(-.38),shade(.17),base,shade(-.51)),black)
      box(x+4,y+3,2,h-7,1,'#ffffff49')
    }
    if(shape==='sponge'){
      pipe([[80,73],[80,16],[100,16],[100,21]],8)
      box(72,29,16,37,2,'#97c7be')
      box(77,29,4,38,1,'#d6fff0')
      const dual=capacity>=20
      for(const x of dual?[55,105]:[80]){
        const w=dual?(capacity===20?15:21):(capacity===5?20:30)
        const n=capacity===5?5:capacity===40?9:7
        for(let i=0;i<n;i++){
          const y=78-(n-i-1)*5.5
          box(x-w,y,2*w,7,3,fade(x-w,0,x+w,0,shade(-.68),shade(-.22),shade(-.55)),black,.91)
          for(let k=0;k<17;k++)dot(x+between(-.88,.88)*w,y+rand()*5,.8,.7,'#9dcac956')
        }
        box(x-w-3,83,w*2+6,5,2.5,metal(x-w,w*2))
      }
    }else if(shape==='internal'){
      pipe([[79,26],[51,26],[43,39]],8)
      const width=capacity<=15?23:capacity<=30?31:38
      shell(99-width,29,width,58);motor(95-width,15,width+8,24)
      ribs(104-width,46,width-10,7)
      if(capacity>=55){
        box(28,31,32,8,3,metal(28,32))
        for(let j=0;j<5;j++)dot(33+j*5,35,1,1,'#a2d2cf')
      }
      box(100,34,7,33,3,black)
      for(const y of [29,65])dot(107,y,3.5,7.5,'#31434b')
    }else if(shape==='hang'||shape==='sump'){
      const sump=shape==='sump'
      const x=sump?28:39,w=sump?104:76
      pipe([[x+16,48],[x+16,16],[x+w*.5,16],[x+w*.5,42]],6)
      shell(x,32,w,51)
      motor(x-2,24,w+4,15)
      if(sump){
        for(let i=0;i<3;i++){
          const u=x+6+i*31
          box(u,40,29,37,1,fade(u,40,u+29,77,'#9dcacc','#36839e'))
          for(let k=0;k<15;k++)dot(u+between(3,26),between(60,76),2,2,shade(.3))
          waterDots(u+2,41,24,18)
        }
      }else{
        path('M68 44H110L116 58H62Z',silver(65,50),black,.8)
        box(64,53,49,5,1,black)
        pipe([[53,44],[53,81]],6);ribs(46,68,14,4)
      }
    }else{
      const pond=shape==='pond',w=pond?75:55,x=80-w/2
      pipe([[65,36],[65,12],[46,12],[46,24]])
      pipe([[94,36],[94,12],[116,12],[116,26]])
      shell(x,31,w,55)
      box(x-1,79,w+2,8,3,metal(x,w))
      motor(x-4,22,w+8,19)
      for(const xx of [x,x+w-5])box(xx,31,5,17,2,silver(xx,5))
      if(pond) {
        dot(80,55,9,9,silver(71,18));dot(80,55,5,5,black)
        ribs(x+12,68,w-24,2)
      }else ribs(x+12,54,w-24,4)
    }
  }
  const draw={tanks:tank,substrates:substrate,plants:greenery,decor,filters:filter,lights:lamp}
  return (category,item)=>{
    ctx.clearRect(0,0,160,104)
    rand=randomSource([...item.id].reduce((seed,ch)=>Math.imul(seed,31)+ch.charCodeAt(0),323))
    base=item.color
    draw[category](item)
    return canvas.toDataURL('image/png')
  }
}
