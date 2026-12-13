import * as T from 'three'
import {data} from './shared.js'

// Keep the architecture in a reusable color + depth layer. With a stationary
// camera a swimming school only redraws the aquarium and a full-screen copy.
const vert=`
varying vec2 uv0;
void main() { uv0=uv; gl_Position=vec4(position.xy,0.,1.); }
`
const grade=`
uniform sampler2D diffuse;
uniform sampler2D zBuffer;
uniform vec2 pixel;
uniform mat4 inverseProjection;
uniform float focus;
uniform float radius;
varying vec2 uv0;
vec3 viewPoint(vec2 uv){
  float z=texture2D(zBuffer,uv).r;
  vec4 p=inverseProjection*vec4(uv*2.-1.,z*2.-1.,1.);
  return p.xyz/p.w;
}
void main(){
  vec3 p=viewPoint(uv0);
  vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
  vec3 light=texture2D(diffuse,uv0).rgb;
  float coc=focus>0. ? smoothstep(focus*.35,focus*1.75,abs(-p.z-focus)) : 0.;
  float ao=0.;
  float scale=clamp(.19/(abs(p.z)*inverseProjection[1][1]*pixel.y),7.,70.);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float a=noise*6.283185;
  vec2 dir=vec2(cos(a),sin(a));
  for(int i=0;i<14;i++){
    float t=(float(i)+.5)/14.;
    vec3 delta=viewPoint(uv0+dir*pixel*(1.6+scale*t*t))-p;
    float len=length(delta)+.0001;
    float hemi=max(dot(normal,delta)/len-.083,0.);
    ao+=hemi*(1.-smoothstep(.025,.36,len));
    if(coc>.02)light+=texture2D(diffuse,uv0+dir*sqrt(t)*radius*coc*pixel).rgb;
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  if(coc>.02)light/=15.;
  light*=1.-min(.57,ao*.166);
  // Gentle shoulder contrast, warm highlights and cooler contact shadows.
  light*=mix(vec3(.91,.96,1.01),vec3(1.025,1.01,1.),smoothstep(.02,.54,light.g));
  light*=1.-.13*dot(uv0-.5,uv0-.5);
  gl_FragColor=vec4(light,1.);
  #include <colorspace_fragment>
}
`
const copy=`
uniform vec4 crop;
uniform sampler2D diffuse;
uniform sampler2D zBuffer;
varying vec2 uv0;
void main() {
  vec2 sampleAt=crop.xy+uv0*crop.zw;
  gl_FragDepth=texture2D(zBuffer,sampleAt).r;
  gl_FragColor=vec4(texture2D(diffuse,sampleAt).rgb,1.);
  #include <colorspace_fragment>
}
`

export class RoomPass {
  constructor(renderer){
    this.renderer=renderer
    this.projection=new T.Matrix4()
    this.pose=new T.Matrix4()
    this.size=new T.Vector2()
    this.lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),null)
    this.quad.frustumCulled=false
    const makePass=(shader,depthWrite)=>new T.ShaderMaterial({
      uniforms:{diffuse:{value:null},zBuffer:{value:null},pixel:{value:new T.Vector2()},
        inverseProjection:{value:new T.Matrix4()},focus:{value:0},radius:{value:3}},
      vertexShader:vert,fragmentShader:shader,depthTest:true,depthFunc:T.AlwaysDepth,depthWrite
    })
    this.composite=makePass(copy,true)
    this.composite.uniforms.crop={value:new T.Vector4(0,0,1,1)}
    this.grade=makePass(grade,false)
    this.invalidate()
  }
  invalidate(){this.valid=false}
  release(){
    for(const target of [this.raw,this.finished])target?.dispose()
    this.raw=this.finished=null
    this.invalidate()
  }
  sizeTargets(){
    const {x:w,y:h}=this.renderer.getDrawingBufferSize(this.size)
    if(this.raw?.width===w&&this.raw?.height===h)return
    this.release()
    this.raw=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),
      samples:Math.min(4,this.renderer.capabilities.maxSamples),colorSpace:T.SRGBColorSpace})
    this.finished=new T.WebGLRenderTarget(w,h,{depthBuffer:false,colorSpace:T.SRGBColorSpace})
    this.grade.uniforms.pixel.value.set(1/w,1/h)
    this.grade.uniforms.radius.value=Math.min(6,Math.max(2,h*.005))
    this.grade.uniforms.diffuse.value=this.raw.texture
    this.composite.uniforms.diffuse.value=this.finished.texture
    for(const m of [this.grade,this.composite])m.uniforms.zBuffer.value=this.raw.depthTexture
  }
  render(world,camera){
    const r=this.renderer,{room,architecture,scene,furniture,preview}=world
    const dynamicCamera=world.track?world.closeup:camera
    const isolate=preview&&!world.pond
    if(data.settings.graphics==='Eco'||(world.mode==='tour' && data.settings.graphics==='Auto' && world.cap<1)){
      if(isolate)preview.group.visible=false
      r.render(scene,dynamicCamera)
      if(isolate)this.drawSubject(world,dynamicCamera)
      return
    }
    this.sizeTargets()
    camera.updateMatrixWorld()
    if(!this.valid||!this.pose.equals(camera.matrixWorld)||!this.projection.equals(camera.projectionMatrix)||r.shadowMap.needsUpdate){
      this.pose.copy(camera.matrixWorld)
      this.projection.copy(camera.projectionMatrix)
      this.valid=true
      furniture.visible=false
      if(preview)preview.group.visible=false
      r.setRenderTarget(this.raw)
      r.render(scene,camera)
      this.grade.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
      this.grade.uniforms.focus.value=world.mode==='edit'?world.focusDistance:0
      this.quad.material=this.grade
      r.setRenderTarget(this.finished)
      r.render(this.quad,this.lens)
      r.setRenderTarget(null)
      furniture.visible=true
      if(preview)preview.group.visible=true
    }
    const crop=this.composite.uniforms.crop.value
    if(world.track)crop.copy(world.crop)
    else crop.set(0,0,1,1)
    this.quad.material=this.composite
    r.render(this.quad,this.lens)
    if(!preview&&!world.aquariums.length)return
    room.group.visible=architecture.visible=false
    if(isolate)preview.group.visible=false
    r.autoClear=false
    if(!isolate||world.aquariums.length)r.render(scene,dynamicCamera)
    r.autoClear=true
    room.group.visible=architecture.visible=true
    if(isolate)this.drawSubject(world,dynamicCamera)
  }
  // Keep the selected aquarium in front of any intervening furniture
  // while orbiting. The other tanks still respect room depth.
  drawSubject({room,architecture,furniture,scene,preview},camera){
    const r=this.renderer
    room.group.visible=architecture.visible=furniture.visible=false
    preview.group.visible=true
    r.autoClear=false
    r.clearDepth()
    r.render(scene,camera)
    r.autoClear=true
    room.group.visible=architecture.visible=furniture.visible=true
  }
}

// One low-resolution probe per room supplies glass reflections and indirect
// illumination, without another render pass per aquarium per frame.
export function captureRoom(world){
  const {renderer,scene,room}=world
  if(data.settings.graphics==='Eco')return null
  const target=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const probe=new T.CubeCamera(.06,60,target)
  probe.position.set(0,1.4,0)
  renderer.shadowMap.needsUpdate=true
  probe.update(renderer,scene)
  if(renderer.extensions.has('EXT_color_buffer_float')){
    scene.environment=target.texture
    scene.environmentIntensity=room.id==='backyard'?.18:.39
  }
  return target
}
