import {Color,Vector3} from 'three'
import {randomStream} from './aquatic-rng.js'

const {sqrt,min,max,abs,pow,cos,sin,floor,round}=Math
const clamp=(a,b,c)=>min(c,max(a,b))
const number=(v,base,lo,hi)=>Number.isFinite(v)?clamp(round(v),lo,hi):base

// Each family changes the cleavage, bedding angle, silhouette and inclusions.
// Size and texture controls remain independent of the sculpted relief.
export const rockStyles={
  seiryu:    {name:'Seiryu',   color:'#73818d',size:[100,100,100],seed:113,roughness:63,angular:.78,taper:.25,lean:-.17,bands:4,tilt:.53,split:5,quartz:1},
  dragon:    {name:'Dragon',   color:'#b48156',size:[91,122,81],seed:282,roughness:81,angular:.56,taper:.31,lean:.26,bands:7,tilt:1.74,split:3,quartz:.2},
  slate:     {name:'Slate',    color:'#525c66',size:[118,51,98],seed:145,roughness:46,angular:.94,taper:.09,lean:.12,bands:5,tilt:.18,split:2,quartz:.31},
  river:     {name:'River',    color:'#b6aca1',size:[105,72,102],seed:421,roughness:18,angular:.04,taper:.09,lean:-.06,bands:2,tilt:.49,split:1,quartz:.68},
  basalt:    {name:'Basalt',   color:'#474747',size:[77,128,76],seed:177,roughness:42,angular:1,taper:.08,lean:.16,bands:4,tilt:3.4,split:4,quartz:.15},
  sandstone: {name:'Sandstone',color:'#d1a878',size:[110,83,89],seed:881,roughness:33,angular:.49,taper:.13,lean:-.12,bands:6,tilt:-.29,split:1,quartz:.4}
}

export function rockPreset(style='seiryu'){
  if(!Object.hasOwn(rockStyles,style))style='seiryu'
  const {color,size:[width,height,depth],roughness,seed}=rockStyles[style]
  return {style,color,width,height,depth,roughness,seed,cuts:[]}
}

export function rockSettings(raw){
  const p=rockPreset(raw?.style)
  if(!raw)return p
  if(/^#[0-9a-f]{6}$/i.test(raw.color))p.color=raw.color
  p.seed=number(raw.seed,p.seed,1,9999)
  p.width=number(raw.width,p.width,50,130)
  p.height=number(raw.height,p.height,50,140)
  p.depth=number(raw.depth,p.depth,50,130)
  p.roughness=number(raw.roughness,p.roughness,0,100)
  if(Array.isArray(raw.cuts)){
    const edits=new Map()
    for(const pair of raw.cuts.slice(0,386)){
      if(!Array.isArray(pair))continue
      const [index,value]=pair
      if(Number.isInteger(index)&&index>=0&&index<386&&Number.isFinite(value))
        edits.set(index,number(value,0,-80,80))
    }
    p.cuts=[...edits].filter(([,v])=>v)
  }
  return p
}

// Project a subdivided cube onto a sphere, welding shared edge vertices.
// The coarse mesh is a subset of the dense one so contours, fish bounds
// and brush coordinates stay aligned at either graphics quality.
function sphere(divisions){
  const directions=[],triangles=[],indices=new Map()
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
    const face=[]
    for(let y=0;y<=divisions;y++)for(let x=0;x<=divisions;x++){
      const c=[]
      c[axis]=sign*divisions
      c[(axis+1)%3]=sign*(2*x-divisions)
      c[(axis+2)%3]=2*y-divisions
      const key=c.join('/')
      let i=indices.get(key)
      if(i===undefined){
        const [a,b,d]=c.map(v=>v/divisions)
        const project=(u,v,w)=>u*sqrt(max(0,1-.5*(v*v+w*w)+v*v*w*w/3))
        i=directions.length
        directions.push(new Vector3(project(a,b,d),project(b,d,a),project(d,a,b)))
        indices.set(key,i)
      }
      const k=face.length
      if(x&&y)triangles.push(face[k-divisions-2],face[k-divisions-1],i,face[k-divisions-2],i,face[k-1])
      face.push(i)
    }
  }
  return {directions,triangles}
}

let core
function lattice(){
  if(core)return core
  const fine=sphere(16),coarse=sphere(8)
  const keys=new Map(fine.directions.map((v,i)=>[v.toArray().join('/'),i]))
  coarse.reference=coarse.directions.map(v=>keys.get(v.toArray().join('/')))
  core={fine,coarse}
  return core
}

// Brush strokes are stored as sparse signed offsets on the control sphere.
// Their radial support is continuous across all face boundaries.
function weights(index){
  const {fine,coarse}=lattice()
  const n=fine.directions[index]
  const out=[]
  let weight=0
  for(let i=0;i<coarse.directions.length;i++){
    const a=n.dot(coarse.directions[i])-.956
    if(a>0){out.push(i,a*a);weight+=a*a}
  }
  for(let i=1;i<out.length;i+=2)out[i]/=weight
  return out
}
export function sculptRock(rock,direction,radius,strength){
  const {coarse}=lattice()
  const offsets=new Map(rock.cuts)
  const d=2/(radius*radius)
  for(let i=0;i<coarse.directions.length;i++){
    const t=1-d*(1-direction.dot(coarse.directions[i]))
    if(t<=0)continue
    const value=clamp(round((offsets.get(i)||0)+strength*t*t*(3-2*t)),-80,80)
    if(value)offsets.set(i,value)
    else offsets.delete(i)
  }
  rock.cuts=[...offsets]
}

export function brushDirection(hit){
  const {a,b,c}=hit.face,weights=hit.barycoord
  const n=lattice().fine.directions
  return n[a].clone().multiplyScalar(weights.x).addScaledVector(n[b],weights.y).addScaledVector(n[c],weights.z).normalize()
}

// Continuous local-space noise keeps mineral streaks attached while the
// stone is moved, rotated, resized or transferred to another tank.
const noiseTable=Float32Array.from({length:8192},randomStream('quartz-grain'))
function noise(x,y,z){
  const a=floor(x),b=floor(y),c=floor(z)
  let u=x-a,v=y-b,w=z-c
  u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w)
  const k=a+b*29+c*971,t=noiseTable
  const p=t[k&8191]*(1-u)+t[(k+1)&8191]*u
  const q=t[(k+29)&8191]*(1-u)+t[(k+30)&8191]*u
  const r=t[(k+971)&8191]*(1-u)+t[(k+972)&8191]*u
  const s=t[(k+1000)&8191]*(1-u)+t[(k+1001)&8191]*u
  return ((p*(1-v)+q*v)*(1-w)+(r*(1-v)+s*v)*w)*2-1
}

const cache=new Map()
function bake(raw){
  const r=rockSettings(raw),key=JSON.stringify(r)
  const previous=cache.get(key)
  if(previous)return previous
  const f=rockStyles[r.style],rand=randomStream(r.seed),rough=r.roughness*.01
  const tilt=f.tilt*(.76+.48*rand()),strike=.61*rand()-.3,seed=rand()*437
  const block=f.angular,expo=2+block*3.67
  const planes=[],fractures=[]
  for(let i=0;i<17;i++){
    let y=(i+.35)/17*2-1
    if(r.style==='basalt')y*=.42
    const angle=i*2.4+rand()*.52
    const rad=sqrt(1-y*y),d=.77+rand()*.52
    planes.push([rad*cos(angle)/d,y/d,rad*sin(angle)/d])
  }
  for(let i=0;i<f.split;i++){
    const slope=(rand()-.5)*.93
    const ray=rand()*Math.PI
    const u=i%2===0?Math.sin(ray):slope
    const v=i%2===0?slope:1
    fractures.push([u,v,cos(ray)*.72,rand()*1.32-.66])
  }
  const offsets=new Int8Array(386)
  for(const [i,value] of r.cuts)offsets[i]=value
  const {fine}=lattice()
  if(r.cuts.length&&!core.weights)core.weights=fine.directions.map((_,i)=>weights(i))
  const points=new Float32Array(fine.directions.length*6)
  const seams=new Float32Array(fine.directions.length*2)
  const color=new Color(r.color)
  let radiusSq=0,height=0
  for(let i=0;i<fine.directions.length;i++){
    const {x,y,z}=fine.directions[i]
    let shell=pow(pow(abs(x),expo)+pow(abs(y),expo)+pow(abs(z),expo),1/expo)
    let face=shell
    for(const [a,b,c] of planes)face=max(face,a*x+b*y+c*z)
    shell=1/(shell+(face-shell)*block)
    const a=noise(x*1.83+seed,y*1.83,z*1.83)
    const b=noise(x*4.55,y*4.55+seed,z*4.55)
    const c=noise(x*9.7,y*9.7,z*9.7+seed)
    const warp=.089*a+.042*b+.022*c
    const layer=(y+x*tilt+z*strike+warp)*f.bands/sqrt(1+tilt*tilt)
    const bed=sin(layer*Math.PI)
    const ledge=max(0,1-abs(bed)*2)
    const calcite=r.style==='seiryu'
    const laminated=r.style==='slate'||r.style==='sandstone'
    let split=0,vein=0,seam=0
    seams[i*2+1]=3
    for(const [u,v,w,h] of fractures){
      const l=u*x+v*y+w*z+h+warp
      if(seam<2)seams[i*2+seam++]=l
      split=max(split,1-abs(l)*9.4)
      vein=max(vein,1-abs(l+.082+.022*c)*12.8)
    }
    const pit=r.style==='dragon'?pow(max(0,noise(x*6.2+seed,y*3.2,z*6.2)-.02),1.19):0
    const chip=split*(.62+.38*b)
    let radial=shell*(1+a*.065+rough*(.122*a+.073*b+.043*c-.21*chip-.31*pit))
    radial*=1-ledge*rough*(laminated?.135:.038)
    if(r.cuts.length){
      const weights=core.weights[i]
      for(let j=0;j<weights.length;j+=2)radial+=offsets[weights[j]]*weights[j+1]*.0064
    }
    radial=max(.19,radial)
    const h=y*radial
    const taper=1-f.taper*(h+.22)
    const X=.00205*r.width*(x*radial*taper+f.lean*h)
    const Y=.00177*r.height*max(-.055,.79+h)
    const Z=.00160*r.depth*(z*radial*taper+h*strike*.24)
    const grain=.82+.17*a+.14*b+.22*c+bed*(laminated?.195:.057)
    const shade=max(.16,grain*(1-.71*chip-.66*pit-.27*ledge*rough))*(.48+.66*sqrt(max(0,.5+h*.5)))
    const light=pow(vein,calcite?1.7:1.24)*f.quartz*(.12+.10*(1+c))
    const j=i*6
    points[j]=X;points[j+1]=Y;points[j+2]=Z
    points[j+3]=color.r*shade*(1+.107*b)+light
    points[j+4]=color.g*shade+light*.97
    points[j+5]=color.b*shade*(1-.13*a)+light*.88
    radiusSq=max(radiusSq,X*X+Z*Z)
    height=max(height,Y)
  }
  const radius=sqrt(radiusSq),xz=min(1,.28/radius),up=min(1,.50/height)
  if(xz<1||up<1)for(let j=0;j<points.length;j+=6){
    points[j]*=xz;points[j+1]*=up;points[j+2]*=xz
  }
  const model={points,seams,radius:radius*xz+.0001,height:height*up+.0001}
  if(cache.size>=64)cache.delete(cache.keys().next().value)
  cache.set(key,model)
  return model
}


// Bounds are measured from the exact high quality vertices, including the
// hand edits and any lean. These are invariant under rotation about Y.
export function rockBounds(rock){
  const {height,radius}=bake(rock)
  return {height,radius}
}

export function drawCustomRock(batch,x,y,z,scale,rock){
  const {points,seams}=bake(rock)
  const {fine,coarse}=lattice()
  const mesh=batch.detail?fine:coarse
  const offset=batch.pos.length/3,col=new Color()
  for(let i=0;i<mesh.directions.length;i++){
    const index=batch.detail?i:coarse.reference[i]
    const j=index*6
    batch.uv.push(seams[index*2],seams[index*2+1])
    col.setRGB(points[j+3],points[j+4],points[j+5])
    batch.vertex(x+points[j]*scale,y+points[j+1]*scale,z+points[j+2]*scale,col,0,2)
  }
  for(const idx of mesh.triangles)batch.index.push(offset+idx)
}
