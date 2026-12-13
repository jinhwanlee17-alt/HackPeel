import * as T from 'three'

// All finishes and views are generated locally and are available offline.
export function randomSource(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
}

const tiling = new Set(['planks','wood','tiles','plaster','brick','stone','grass','linen','wicker',
  'velvet','leather','marble','canopy','slate','bark'])
// Wood and fabric are tinted by the geometry and shared by every home.
// Only one home's bespoke art and outdoor panorama are kept at a time.
let cachedHouse
const sources = new Map(), finishes = new Map()
export function paintMap(name,house,palette) {
  if(typeof document==='undefined')return null
  if(cachedHouse!==house){cachedHouse=house;sources.clear()}
  const bespoke=name==='sky'||name==='rug'||name.startsWith('art')
  const cache=bespoke?sources:finishes
  if(!cache.has(name))cache.set(name,paintSource(name,bespoke?house:0,palette))
  const map=new T.CanvasTexture(cache.get(name))
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  if(tiling.has(name))map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

const {PI,sin,cos,abs,min,max,floor,sqrt,exp}=Math
const tau=2*PI
const smooth=t=>t*t*(3-2*t)
const choose=(rnd,items)=>items[floor(rnd()*items.length)]
const mix=(a,b,t)=>a+(b-a)*t

// Periodic value noise with precomputed horizontal weights. Anisotropic
// octaves distinguish a long sawn fibre from clouds or granulated stone.
function field(width,height,cols,rows,octaves,rnd,falloff=.52) {
  const out=new Float32Array(width*height)
  let strength=1
  for(let k=0;k<octaves;k++) {
    const grid=new Float32Array((cols+1)*(rows+1))
    const stride=cols+1
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++)grid[y*stride+x]=(rnd()-.5)*2*strength
      grid[y*stride+cols]=grid[y*stride]
    }
    grid.set(grid.subarray(0,stride),rows*stride)
    const ix=new Int32Array(width),fx=new Float32Array(width)
    for(let x=0;x<width;x++) {
      const s=x*cols/width
      ix[x]=floor(s);fx[x]=smooth(s-ix[x])
    }
    for(let y=0;y<height;y++){
      const t=y*rows/height, r=floor(t), fy=smooth(t-r)
      let dest=y*width
      for(let x=0;x<width;x++){
        const a=r*stride+ix[x], b=a+stride, dx=fx[x]
        out[dest++]+=mix(mix(grid[a],grid[a+1],dx),mix(grid[b],grid[b+1],dx),fy)
      }
    }
    cols*=2; rows*=2; strength*=falloff
  }
  return out
}

function paintSource(name,house,palette) {
  const canvas=document.createElement('canvas')
  const size=name==='planks'?896:['rug','wood'].includes(name)?1024:
    ['shade','contact','glow','corner'].includes(name)?128:
    ['leaf','petals','bark'].includes(name)?256:512
  const width=canvas.width=name==='sky'?1296:name==='wood'?896:size
  const height=canvas.height=name==='wood'?448:name==='sky'?864:size
  const c=canvas.getContext('2d',{willReadFrequently:true})
  const rnd=randomSource(315+house*194+[...name].reduce((s,k)=>Math.imul(s,31)+k.charCodeAt(0),0))
  const one=a=>choose(rnd,a)
  const noise=(cols,rows,octaves,falloff)=>field(width,height,cols,rows,octaves,rnd,falloff)
  function rect(x,y,w,h,col) {
    c.fillStyle=col; c.fillRect(x,y,w,h)
  }
  function oval(x,y,rx,ry,col,angle=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau)
    c.fillStyle=col; c.fill()
  }
  function path(points,col,weight=0) {
    c.beginPath()
    for (const [x,y] of points)c.lineTo(x,y)
    if(weight) {c.strokeStyle=col; c.lineWidth=weight; c.stroke()}
    else {c.fillStyle=col; c.fill()}
  }
  function gradient(y1,y2,cols) {
    const g=c.createLinearGradient(0,y1,0,y2)
    cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col))
    return g
  }
  function glow(x,y,r,center,edge){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,center);g.addColorStop(1,edge)
    rect(x-r,y-r,r*2,r*2,g)
  }
  function pixels(fn,fromCanvas=false) {
    const image=fromCanvas?c.getImageData(0,0,width,height):c.createImageData(width,height)
    const rgba=image.data
    for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i++)fn(rgba,i*4,x,y,i)
    c.putImageData(image,0,0)
  }
  function finish(grit,patina=0) {
    const dust=patina?noise(8,7,5):null
    pixels((p,j,x,y,i)=>{
      const s=(rnd()-.5)*grit+(dust?dust[i]*patina:0)
      p[j]+=s;p[j+1]+=s;p[j+2]+=s
    },true)
  }
  function timber(){
    const boards=name==='planks', bark=name==='bark'
    const swell=noise(4,9,4), fibre=noise(6,94,3,.73), patch=noise(16,49,3)
    const len=boards?width/2:width, rowHeight=boards?height/16:height
    const series=[]
    for(let r=0;r<height/rowHeight;r++){
      const offset=boards?floor(rnd()*len):0
      series.push({offset,knots:[0,1].map(()=>({
        x:rnd()*len, y:rnd()*rowHeight, scale:rnd()<.16?18:5+rnd()*8, sat:219+rnd()*25
      }))})
    }
    pixels((p,j,x,y,i)=>{
      const Y=bark?x:y, X=bark?y:x
      const r=floor(Y/rowHeight), row=series[r]
      const a=Y%rowHeight, b=(X+row.offset)%len
      const knot=row.knots[floor((X+row.offset)/len)%2]
      const dx=(b-knot.x)*.4, dy=a-knot.y
      const dist2=(dx*dx+dy*dy)/(knot.scale*knot.scale)
      const bend=dist2<9?exp(-dist2):0
      const v=Y+swell[i]*7+patch[i]*1.7+bend*dy*2.6
      const ring=sin(v*.84+sin(v*.21)*2+fibre[i]*.6)
      const square=ring>0?ring*ring:0
      const line=square*square*square*square
      const grain=fibre[i]*13+patch[i]*7-line*13+ring*4+(rnd()-.5)*15
      let value=(boards?knot.sat:233)+grain+swell[i]*7
      if(bend)value-=bend*(37+15*sin(sqrt(dist2)*12))
      if(boards){
        const edge=min(a,b,len-b,rowHeight-a)
        if(edge<1)value*=.53
        else if(edge<2)value+=a<2||b<2?16:-19
        else if(edge<4)value-=4
      }
      if(bark)value=196+grain*1.8-39*abs(ring)
      p[j]=value+2; p[j+1]=value-1-bend*8; p[j+2]=value-5-bend*11;p[j+3]=255
    })
  }
  function mineral(){
    const tile=name==='tiles', brick=name==='brick', slate=name==='slate'
    const grid=brick||tile||slate
    const cols=brick?7:slate?5:4,rows=brick?20:slate?11:4
    const shades=Array.from({length:cols*rows},()=>brick?one([
      [177,114,81],[172,99,76],[143,88,72],[195,139,115],[184,118,90],[154,87,68],
      [198,136,101],[184,126,109],[158,99,87],[162,111,89],[168,113,84]
    ]):[0,218+rnd()*35])
    const fog=noise(5,5,5,.63), grit=noise(26,36,4,.75), slab=noise(7,39,3)
    pixels((p,j,x,y,i)=>{
      const scratch=(rnd()-.5),s=fog[i],g=grit[i],u=slab[i]
      let v=241+s*6+g*4+scratch*8, R=0,G=0,B=0
      if(name==='stone'||name==='marble'||tile) {
        const vein=abs(sin(x/62+y/93+s*1.57+g*.087))
        const marble=name==='marble'
        v=242+s*(marble?15:9)+g*3+scratch*9
        v-=max(0,1-vein*7)*(marble?54:16)
        v-=max(0,1-abs(vein-.2)*23)*(marble?24:6)
        B=s*3-3
      }
      if(grid) {
        const row=floor(y*rows/height)
        const bx=(x*cols/width+((brick||slate)?row%2*.5:0))
        const k=row*cols+floor(bx)%cols
        const color=shades[k]
        const e=(brick?.6:.07)*g
        const dx=(bx%1)*width/cols, dy=y-height*row/rows
        const left=min(dx,dy),right=min(width/cols-dx,height/rows-dy)
        const seam=brick?1.32:slate?1:.6
        if(brick){
          R=color[0];G=color[1];B=color[2]
          v=s*13+g*16+scratch*32+u*11
        } else v=(slate?color[1]-16+u*21+s*16+g*7:v+(color[1]-237)*.36)+scratch*6
        if(min(left,right)+e<seam){
          v=(brick?177:slate?109:154)+g*9+scratch*22
          R=brick?15:0;G=brick?7:0;B=brick?-5:0
        } else if(min(left,right)+e<seam+(tile?.8:2))v+=left<right?21:-39
      }
      p[j]=R+v;p[j+1]=G+v;p[j+2]=B+v;p[j+3]=255
    })
  }
  function textiles(){
    const soft=name==='velvet', leather=name==='leather', wicker=name==='wicker'
    const crinkle=noise(8,8,4,.65), rove=noise(14,80,3), lint=noise(61,86,3)
    pixels((p,j,x,y,i)=>{
      const a=x%4,b=y%4,c=crinkle[i],l=lint[i],r=rove[i],n=(rnd()-.5)
      let v=229+c*7+r*5+l*5+n*34
      if(wicker) {
        const u=x%16,w=y%16, vertical=u<6||u>12,horiz=w<6||w>12
        const pattern=abs((x+y)%16-8)<1.9||abs((x-y)%16-8)<1.9
        const crossing=((x>>4)+(y>>4))%2===0
        const weave=vertical&&(crossing||!horiz)?u:w
        v=vertical||horiz?220+cos(weave*tau/16)*23:pattern?162:65
        v+=n*23+c*5-((crossing?horizontalBand(y):horizontalBand(x))?12:0)
      } else if(leather)v=229+c*5+r*5+9*l+n*15-42*max(0,1-abs(l+c*.22)*6)
      else if(soft)v=227+c*13+4*r+6*l+n*35
      else v-=(a===0||b===0?19:0)-((x>>2)^(y>>2))%2*8
      p[j]=v+4;p[j+1]=v+2;p[j+2]=v;p[j+3]=255
    })
    function horizontalBand(v){return v%16<2}
  }
  function botanical(){
    if(name==='leaf'||name==='petals') {
      const tint=noise(19,28,3)
      pixels((p,j,x,y,i)=>{
        const u=abs(x-128)/128, t=(255-y)/255
        const vein=abs(sin((t-.26*u+.06*u*u)*12*PI))
        let v=206+26*sin(t*PI)+tint[i]*7+20*u*u
        v+=max(0,1-u*26)*61+max(0,1-vein*5)*27
        v+=12*sin((t-.22*u)*27*PI)+(rnd()-.5)*14
        p[j]=v+9;p[j+1]=v+4;p[j+2]=v-7;p[j+3]=255
      })
    } else {
      const brush=name==='canopy'
      const grove=noise(8,10,4), grass=noise(38,38,3)
      pixels((p,j,x,y,i)=>{
        const v=grove[i]*14+grass[i]*17+(rnd()-.5)*25
        p[j]=(brush?172:101)+v;p[j+1]=(brush?176:139)+v;p[j+2]=(brush?152:69)+v;p[j+3]=255
      })
      for(let i=0;i<(brush?9500:18500);i++){
        const x=rnd()*width,y=rnd()*height, s=rnd()
        if(brush) {
          const col=s<.24?'#4244367a':s<.63?'#e6ecca8e':'#fffae891'
          oval(x,y,s*3+2,s*1.8+1,col,rnd()*tau)
        } else path([[x,y],[x+1.2,y],[x+rnd()*7-3,y-2-s*9]],one(['#3447154a','#dbdc7a73','#86a54a98','#38593762']))
      }
    }
  }
  function carpet(){
    const ground=['#d4ac8b','#d5dfd5','#ba7f5d','#9a4e39','#dbd4c3'][house]
    const thread=[palette.rug,palette.accent,palette.frame,'#f4e5c6',palette.gold,'#525d55']
    const dark=house===3?'#483e39':palette.frame
    rect(0,0,width,height,ground)
    function motif(x,y,size,col,inside,spikes=8) {
      const pts=[]
      for(let i=0;i<spikes;i++) {
        const a=tau*i/spikes
        for(const [r,da] of [[1,0],[.6,.32],[.66,.5],[.6,.68]]) {
          pts.push([x+cos(a+da*tau/spikes)*r*size,y+sin(a+da*tau/spikes)*r*size])
        }
      }
      path(pts,col)
      path([[x-size*.46,y],[x,y+size*.46],[x+size*.46,y],[x,y-size*.46]],inside)
      oval(x,y,.12*size,.12*size,col)
    }
    function border(d,w,col){
      c.strokeStyle=col;c.lineWidth=w;c.strokeRect(d,d,width-2*d,height-2*d)
    }
    border(16,27,palette.rug);border(66,73,dark);border(67,52,palette.accent)
    for(const n of [7,22,33,41,92,102,114])border(n,4,'#fbeac8')
    for(let i=0;i<4;i++) {
      for(let j=0;j<20;j++) {
        const x=66+44.6*j
        motif(x,66,20,j%2?'#f8ebd4':dark,j%2?palette.rug:ground)
        path([[x,109],[x+9,115],[x+18,109],[x+27,115],[x+36,109]],dark,2)
      }
      c.translate(width,0);c.rotate(PI/2)
    }
    c.save()
    c.beginPath();c.rect(120,120,784,784);c.clip()
    const classic=house===0||house===3||house===2
    c.globalAlpha=classic?.95:.62
    for(let row=-1;row<12;row++)for(let col=-1;col<12;col++) {
      const x=512+80*(col-5), y=512+80*(row-5)
      const shade=(row+col)%2===0?thread[1]:thread[3]
      if(classic){
        motif(x,y,36,shade,palette.rug,6)
        motif(x+40,y+40,13,palette.frame,thread[3],4)
        for(const side of [-1,1]) {
          path([[x+14*side,y+12],[x+28*side,y+18],[x+32*side,y+32]],palette.rug,3)
          oval(x+23*side,y+21,4,8,thread[3],side*.36)
        }
      } else {
        path([[x-40,y],[x,y-40],[x+40,y],[x,y+40],[x-40,y]],palette.rug,5)
        motif(x,y,16,palette.rug,thread[3],4)
      }
    }
    if(classic) {
      for(const [size,tone] of [[311,1],[298,3],[286,0],[273,2],[232,3],[201,0],[189,2],[156,1],[135,0],[99,2],[66,3],[50,0]]) {
        motif(512,512,size,thread[tone],thread[tone])
      }
      for(let n=0;n<8;n++){
        const angle=n*tau/8
        motif(512+cos(angle)*251,512+sin(angle)*251,29,palette.rug,thread[3])
        motif(512+cos(angle)*112,512+sin(angle)*112,23,thread[3],palette.gold)
      }
    }
    c.restore()
    rect(0,0,width,height,'#ffefda32')
    const wear=noise(12,9,4)
    pixels((p,j,x,y,i)=>{
      const age=x%3===0?-13:y%3===0?-9:6
      const v=wear[i]*17+age+(rnd()-.5)*57
      p[j]+=v;p[j+1]+=v;p[j+2]+=v
    },true)
  }
  // Sky, hills, lake reflections and layers of trees are drawn in depth order.
  function landscape(print=false,region=house){
    const coast=region===1 || region===4
    const city=region===2, alpine=region===3
    const W=width,H=height, line=H*(coast?.535:print?.61:.585)
    const horizon=field(512,256,7,13,6,rnd,.59)
    const cloudTop=[96,163,209], cloudLow=[245,236,211]
    const cloudColor=print?[212,183,159]:cloudTop
    pixels((p,j,x,y)=>{
      const t=min(1,y/line), height=floor(t*255), i=floor(x*512/W)+height*512
      const v=horizon[i], cloud=min(1,max(0,(v+.16)*2.2))*smooth(t)*(1-t)*2.17
      const shadow=horizon[max(0,i-3072)]
      for(let k=0;k<3;k++){
        const sky=mix(cloudColor[k],cloudLow[k],t**1.32)
        p[j+k]=mix(sky,min(255,241+v*9-shadow*17),cloud)
      }
      p[j+3]=255
    })
    glow(W*.291,line*.6,W*.32,'#fff6d8ad','#fff9da00')
    if(print) oval(W*.294,H*.257,W*.084,W*.084,'#ffecbf')
    const hills=field(W,8,4,1,7,rnd,.55)
    for(let k=0;k<4;k++){
      const cols=print?['#ddae92','#ba8b7a','#8e7867','#62685a']:
        alpine?['#b9ccdd','#9cafbf','#778f95','#526c68']:['#bfd1d8','#91acbe','#829fa1','#758f87']
      const pts=[[0,H]]
      for(let x=0;x<W;x+=2){
        const dx=abs(x/W-.5)*2
        const elevation=alpine?.17:coast?.063:.078
        const y=line+H*((k-3)*.024+elevation*(hills[k*W+x]*.64-(k<2?.49:dx**2)))
        pts.push([x,y])
      }
      path([...pts,[W,H]],cols[k])
      if(k===0 && alpine) {
        const snow=pts.slice(1).reverse().map(([x,y])=>[x,y+max(0,line-H*.19-y)*rnd()*.53])
        path([...pts.slice(1),...snow],'#fbfbefbe')
      }
      if(k===3) {
        for(const [x,y] of pts.slice(1)) {
          const h=(rnd()*.013+.001)*H
          path([[x-2,y+6],[x,y-h],[x+2,y+6]],cols[k])
        }
      }
    }
    if(city) {
      for(let layer=0;layer<3;layer++){
        let x=-30
        while(x<W){
          const w=32+rnd()*88, y=line-70-rnd()*202+layer*96
          const col=one(['#a6a4a0','#937a68','#bdc4be','#ac927d','#9d766a','#819ca8'])
          rect(x,y,w,640,col)
          rect(x,y,w*.27,640,'#18273e63')
          rect(x+9,y-10,w*.37,10,col)
          rect(x+1,y,w-2,3,'#fff2df75')
          if(rnd()<.28){
            rect(x+12,y-53,1.75,51,'#4144479c')
            rect(x+11,y-54,4,3,'#ee9860')
          }
          for(let row=0;row<20;row++){
            const fy=y+9+row*20
            for(let j=0;j<w-9;j+=13) {
              rect(x+j+4,fy,7,14,rnd()<.1?'#ffebb894':'#15263585')
              rect(x+j+5,fy+2,5,5,'#d9eaf75c')
              rect(x+j+2,fy+15,10,2,'#fff0d853')
            }
          }
          x+=w+2
        }
        rect(0,0,W,H,layer===0?'#e6f0f46b':'#ffeccc2a')
      }
    } else {
      // Sample the opposite shore through horizontal ripples.
      c.save()
      c.beginPath();c.rect(0,line,W,H-line);c.clip()
      c.translate(0,line*2); c.scale(1,-1)
      c.drawImage(canvas,0,0)
      c.restore()
      const tint=coast?['#417fabbf','#1596b2eb','#35bac3ee','#eff1cde5','#f7dfb9']:
        print?['#a9a8979c','#8d9d8dc7','#465a51db']:['#bedae0a4','#619fa7ce','#427878e3']
      rect(0,line,W,H-line,gradient(line,H,tint))
      for(let i=0;i<(print?940:4250);i++){
        const t=rnd(), y=line+(H-line)*t
        const x=rnd()*W
        rect(x,y,rnd()*W*(.009+.025*t),rnd()*2,one(['#ffffff55','#ffffff2a','#263e5322','#fffce76f']))
      }
      if(coast)for(let i=0;i<4;i++){
        const x=W*(.18+i*.22)+rnd()*64, y=line+14+rnd()*82
        const size=i===1?65:rnd()*33+15
        path([[x,y-3],[x+size*.46,y-3],[x,y-size]],'#f7f8ee')
        path([[x-4,y-3],[x-size*.43,y-3],[x-4,y-size*.76]],'#fff5db')
        path([[x-size*.5,y],[x+size*.56,y],[x+size*.41,y+5],[x-size*.39,y+5]],'#3f5966')
        path([[x,y],[x,y-size-2]],'#56585d',1.4)
      }
    }
    function conifer(x,y,s,dark,pale){
      path([[x,y],[x,y-s*.97]],dark,max(.8,s*.018))
      for(let i=0;i<26;i++){
        const t=i/26, spread=t*s*.22
        for(const sign of [-1,1]){
          const px=x+sign*spread*(.62+.54*rnd()), py=y-s*(1-.88*t)
          const pts=[[x,py-s*.04]]
          for(let j=1;j<=8;j++) {
            const fraction=j/8
            pts.push([mix(x,px,fraction),py+s*(.09*fraction-.053*rnd())])
          }
          pts.push([px+sign*1.2,py+s*.087],[x,py+s*.078])
          path(pts,dark)
          path(pts.slice(1,7),pale,max(.4,s*.014))
        }
      }
    }
    function grove(x,y,s){
      if(alpine) {
        const shade=one(print?['#2d4339','#34443d','#46533d']:['#243b3a','#315242','#31554b','#23493d'])
        conifer(x,y,s,shade,'#e9e9be31')
        return
      }
      const light=one(['#a2b463','#87a459','#9baa5a','#69804e','#98ae7a'])
      const mid=one(['#4d7343','#547649','#476e50','#556938','#446339'])
      path([[x,y],[x-6,y-s*.46],[x+s*.07,y-s*.8]],'#4d5034',s*.031)
      for(let k=0;k<13;k++){
        const a=rnd()*tau, rad=s*sqrt(rnd())*.27
        const tx=x+cos(a)*rad, ty=y-s*.7+sin(a)*rad
        path([[x,y-.38*s],[tx,ty]],'#404e34',s*.014)
        const crown=s*(.075+rnd()*.12)
        oval(tx,ty,crown,crown*.79,mid)
        for(let i=0;i<40;i++){
          const a=rnd()*tau,d=sqrt(rnd())
          const y=sin(a)*d
          oval(tx+cos(a)*d*crown,ty+y*crown*.84,crown*(rnd()*.29+.08),crown*(rnd()*.24+.08),
            y<-.34&&rnd()<.8?light:y>.45&&rnd()<.7?'#1b342f64':mid)
        }
      }
    }
    const bank=[[0,H]]
    for(let x=0;x<=W;x+=4){
      const y=H*(.798-.088*abs(x/W-.5)+.028*sin(x/W*13)+.012*rnd())
      bank.push([x,y])
    }
    path([...bank,[W,H]],gradient(H*.78,H,alpine?['#657660','#314534']:['#7e9652','#344b32']))
    const count=coast?22:alpine?42:30
    for(let i=0;i<count;i++){
      const x=rnd()*W, edge=abs(x/W-.5)*2
      const h=H*(.058+rnd()*.13+edge**2*.54)
      const y=H*(.87+(rnd()-.4)*.09)
      grove(x,y,h)
    }
    for(let i=0;i<count*.6;i++){
      const x=rnd()*W, edge=abs(x/W-.5)*2
      grove(x,H*1.08,H*(.19+rnd()*.2+edge**2*.47))
    }
    for(let k=0;k<(print?5:10);k++){
      const x=W*(.45+rnd()*.26),y=H*(.278+rnd()*.12),s=W*(.003+rnd()*.005)
      c.beginPath();c.moveTo(x-s,y);c.quadraticCurveTo(x-s*.4,y-1,x,y+s*.31)
      c.quadraticCurveTo(x+s*.19,y-s*.28,x+s*.85,y-s*.31)
      c.strokeStyle='#375050ac';c.lineWidth=1.34;c.stroke()
    }
    // Break broad leaf clusters into dappled edges, a mix of sun and shade.
    // Sample the underlying color only in the near, green part of the view.
    if(!alpine) {
      const border=floor(H*.16)
      const image=c.getImageData(0,border,W,H-border),p=image.data,copy=p.slice()
      const light=field(384,256,42,32,3,rnd,.8)
      for(let y=0;y<H-border;y++)for(let x=0;x<W;x++){
        const j=(y*W+x)*4
        if(p[j+1]<p[j+2]+16||p[j+1]<p[j]+2||p[j+1]>206)continue
        const patch=light[floor(y*256/H)*384+floor(x*384/W)]
        const offset=floor((rnd()-.5)*9)+floor(patch*3)
        const ix=max(0,min(W-1,x+offset)),iy=max(0,min(H-border-1,y+floor((rnd()-.5)*12)))
        const near=(ix+iy*W)*4
        const s=patch*18+(rnd()-.5)*44
        for(let k=0;k<3;k++)p[j+k]=copy[near+k]+s
      }
      c.putImageData(image,0,border)
    }
    if(print)finish(33,8)
  }
  function printArt(){
    const variant=Number(name.slice(3))
    if(variant===0)return landscape(true,house===4?4:3)
    if(house===1&&variant===1)return landscape(true,1)
    if(house===2)return landscape(true,variant===1?2:0)
    if(house===3&&variant===2)return landscape(true,3)
    const sea=variant===1
    rect(0,0,width,height,gradient(0,height,sea?['#f1dbc4','#f8edd6','#e6cfae']:['#f4e8cf','#ffefcf','#ebd7b8']))
    oval(sea?328:165,165,116,116,sea?'#b9533bce':'#cd9254d3')
    // Natural-history prints on warm rag paper, each drawn as individual
    // leaves with a curved midrib, split veins and stippled gouache.
    function leaf(x,y,length,angle,width,col){
      c.save();c.translate(x,y);c.rotate(angle)
      const bend=length*(rnd()-.5)*.5
      c.beginPath();c.moveTo(0,0)
      c.bezierCurveTo(-width*.8,-length*.35,-width+bend,-length*.68,bend,-length)
      c.bezierCurveTo(width+bend,-length*.67,width*.66,-length*.37,0,0)
      c.fillStyle=col;c.fill()
      c.clip()
      for(let i=0;i<42;i++){
        const t=rnd()
        path([[bend*t,-length*t],[width*(i%2?1:-1)+bend*t,-length*t-length*.29]],i%3?'#ffda9642':'#10303320',1.4)
      }
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(bend*.54,-length*.52,bend,-length)
      c.strokeStyle='#e4cf8899';c.lineWidth=1.5;c.stroke()
      c.restore()
    }
    for(let j=0;j<4;j++){
      const endX=(sea?[125,302,427,151]:[378,83,169,339])[j]
      const endY=[73,104,227,211][j]
      const baseX=sea?158:323
      const step=(j<2?11:7)
      const ink=one(['#30473b','#26453e','#375747','#586649'])
      const pts=[]
      for(let s=0;s<=step;s++){
        const t=s/step
        const x=mix(baseX,endX,t)+34*sin(t*PI+j),y=mix(538,endY,t)
        pts.push([x,y])
        if(s===0)continue
        const length=(j<2?86:66)*(1.34-t*.49)
        leaf(x,y,length,(x-baseX)/372+(s%2?1:-1)*.86,sea?31:22,
          s%2?ink:one(['#55714d','#48604d','#27483e','#6e7b54']))
      }
      path(pts,ink,3.4)
    }
    for(let j=0;j<32;j++) {
      const x=rnd()*width,y=rnd()*height
      oval(x,y,1+rnd()*2,1+rnd()*2,'#fffacd77')
    }
    finish(33,11)
  }
  if(name==='wood'||name==='planks'||name==='bark')timber()
  else if(['plaster','tiles','brick','stone','marble','slate'].includes(name))mineral()
  else if(['velvet','linen','leather','wicker'].includes(name))textiles()
  else if(['grass','leaf','petals','canopy'].includes(name))botanical()
  else if(name==='rug')carpet()
  else if(name==='sky')landscape()
  else if(name.startsWith('art'))printArt()
  else if(name==='frosted') {
    rect(0,0,width,height,gradient(0,height,['#f9f2d6','#dfebea','#b0bfc0']))
    for(let i=0;i<width;i+=9){
      rect(i,0,2,height,'#ffffff65');rect(i+2,0,1,height,'#65787933')
    }
    finish(22,15)
  }else if(name==='corner'){
    rect(0,0,width,height,gradient(0,height,['#ffffff00','#ffffff03','#ffffff17','#ffffff50','#ffffffcf']))
  }else if(name==='shade'||name==='contact'||name==='glow'){
    pixels((p,j,x,y)=>{
      const power=name==='contact'?6:2
      const d=(abs(x/64-1)**power+abs(y/64-1)**power)**(1/power)
      const falloff=name==='glow'?max(0,1-d)**2.54:min(1,max(0,1-d)**1.68*3)
      p[j]=p[j+1]=p[j+2]=255;p[j+3]=255*falloff
    })
  }else if(name==='sun'){
    c.filter='blur(5px)'
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const y=15+j*242,x=14+92*i+y/4
      path([[x,y],[x+88,y],[x+147,y+236],[x+59,y+236]],gradient(0,height,['#ffffffe0','#ffffff9c','#ffffff33']))
    }
  }else rect(0,0,width,height,'white')
  return canvas
}
