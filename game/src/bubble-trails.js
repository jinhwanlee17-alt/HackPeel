import * as T from 'three'
import { randomStream } from './aquatic-rng.js'

export const maxSprings=72
export const clearAir={points:[],flow:5,size:100,color:'#cef4ff'}

// Store tank-relative origins. Refitting a tank with a different footprint
// moves edge springs just inside its glass, without touching the saved path.
export function fitSpring(u,v,model){
  if(model.shape==='cylinder'){
    const k=Math.max(1,Math.hypot(u,v)/.90)
    u/=k;v/=k
  }else{
    u=Math.max(-.93,Math.min(.93,u))
    v=Math.max(-.92,Math.min(.92-(model.shape==='bow'?.352*u*u:0),v))
  }
  return [Math.round(u*10000)/10000,Math.round(v*10000)/10000]
}

export function springStroke(air,u,v,model,erase=false){
  const [x,z]=fitSpring(u,v,model)
  const {width:w,depth:d}=model
  const near=([a,b])=>{
    const [s,t]=fitSpring(a,b,model)
    return Math.hypot((x-s)*w,(z-t)*d)<(erase?.235:.106)*Math.min(w,d)
  }
  if(erase){
    const points=air.points.filter(p=>!near(p))
    return points.length===air.points.length?air:{...air,points}
  }
  if(air.points.length>=maxSprings||air.points.some(near))return air
  return {...air,points:[...air.points,[x,z]]}
}

export function airPattern(id,model){
  let air=clearAir
  for(let i=0;i<21;i++){
    const t=i/20
    let x=t*1.54-.77,z=-.61
    if(id==='arc')z=.34-3.25*t*(1-t)
    if(id==='rings'){
      const angle=t*Math.PI*2
      x=.51*Math.cos(angle)*model.depth/model.width
      z=.51*Math.sin(angle)
    }
    if(id==='twins'){
      x=(i%2?-.53:.53)+.12*Math.cos(i*1.3)
      z=-.32+.22*Math.sin(i*1.3)
    }
    air=springStroke(air,x,z,model)
  }
  return air.points
}

// One draw call per tank. All rising, wobble and refraction glints run on
// the GPU. Brush previews only rewrite the source positions and uniforms.
export function airCurtain(ctx,model,initial,editing){
  const geo=new T.BufferGeometry()
  const maxFlow=ctx.detail?10:6
  const capacity=(editing?maxSprings:Math.min(maxSprings,initial.points.length))*(maxFlow+1)
  const pos=new T.BufferAttribute(new Float32Array(capacity*12),3)
  const pulse=new T.BufferAttribute(new Float32Array(capacity*12),3)
  const uv=[],indices=[]
  for(let i=0;i<capacity;i++){
    const v=4*i
    uv.push(-1,-1,1,-1,1,1,-1,1)
    indices.push(v,v+1,v+2,v,v+2,v+3)
  }
  geo.setAttribute('position',pos)
  geo.setAttribute('phase',pulse)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const unit=Math.min(ctx.height,ctx.width,ctx.depth)
  const uniforms={clock:ctx.clock,line:{value:ctx.waterline},unit:{value:unit},
    color:{value:new T.Color()},size:{value:1},editor:{value:editing?1:0}}
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,line,unit,size,editor;
      attribute vec3 phase;
      varying vec2 st;
      varying float fade;
      varying float origin;
      void main(){
        st=uv;
        origin=step(phase.z,0.);
        vec3 p=position;
        float t=fract(phase.x+clock*phase.y);
        float a=clock*3.9+phase.x*16.;
        float radius=phase.z*size*unit;
        if(origin<.5){
          p.y=mix(p.y,line,t);
          p.xz+=unit*(.004+t*.015)*vec2(sin(a+.47*sin(a*1.82)),cos(a*.82+t*5.));
          fade=smoothstep(.0,.11,t)*(1.-smoothstep(.88,1.,t));
          radius*=.85+.29*t;
        }else{
          fade=1.;
          radius=unit*(.014+.014*editor);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mv.xy+=uv*radius;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform vec3 color;
      uniform float editor;
      varying vec2 st;
      varying float fade;
      varying float origin;
      void main(){
        float r=length(st);
        if(r>=1.)discard;
        float edge=1.-smoothstep(.82,1.,r);
        float rim=smoothstep(.48,.9,r)*edge;
        float glint=1.-smoothstep(.08,.32,length(st-vec2(-.32,.44)));
        float reflected=1.-smoothstep(.06,.38,length(st-vec2(.24,-.55)));
        float light=.68*rim+.92*glint+.34*reflected;
        vec3 hue=color*(.52+light*.61)+vec3(glint+.15*reflected);
        float alpha=(.12*edge+light)*fade;
        if(origin>.5){
          hue=mix(vec3(.025,.039,.044),color,editor*.53+rim*.36);
          alpha=edge;
        }
        gl_FragColor=vec4(hue,min(1.,alpha));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Bubble trails'
  mesh.frustumCulled=false
  mesh.renderOrder=5
  function set(air){
    let v=0
    const flow=Math.max(1,Math.min(maxFlow,Math.round(air.flow*maxFlow/10)))
    uniforms.color.value.set(air.color)
    uniforms.size.value=air.size/100
    for(const point of air.points.slice(0,maxSprings)){
      const [u,z0]=fitSpring(...point,model)
      const x=u*model.width/2,z=z0*model.depth/2
      const y=ctx.floorAt(x,z)+unit*.008
      const rand=randomStream('vent'+u+'/'+z0)
      for(let j=0;j<=flow;j++){
        const delay=(j+rand()*.73)/flow
        const velocity=.24+.15*rand()
        const r=j?.0075+.009*rand():0
        for(let k=0;k<4;k++){
          pos.setXYZ(v,x,y,z)
          pulse.setXYZ(v,delay,velocity,r)
          v++
        }
      }
    }
    geo.setDrawRange(0,v/4*6)
    mesh.visible=v>0
    pos.needsUpdate=pulse.needsUpdate=true
  }
  set(initial)
  return {mesh,set}
}
