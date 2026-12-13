import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { clamp } from './shared.js'
import { paintMap } from './interior-textures.js'

export function placement(s,model,anchor){
  const dx=clamp(anchor?.x||0,-1,1)*Math.max(0,s.width-model.width-.045)/2
  const dz=clamp(anchor?.z||0,-1,1)*Math.max(0,s.depth-model.depth-.045)/2
  const cos=Math.cos(s.yaw||0),sin=Math.sin(s.yaw||0)
  return new T.Vector3(s.x+dx*cos+dz*sin,s.y,s.z+dz*cos-dx*sin)
}

// A shaded edge below the silicone seal keeps even a tiny cube grounded on its table.
function contact(group,w,d,y,round,strength){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    uniforms:{size:{value:new T.Vector2(w,d)},softness:{value:strength},roundFoot:{value:round}},
    vertexShader:`varying vec2 coord;void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;uniform vec2 size;uniform float softness;uniform bool roundFoot;
      void main(){
        vec2 d=(abs(coord)-.366)*size;
        float edge=roundFoot?(length(coord)-.37)*size.x:length(max(d,0.))+min(max(d.x,d.y),0.);
        float a=exp(-max(0.,edge)*32./min(size.x,size.y));
        gl_FragColor=vec4(.013,.008,.003,a*softness);
        #include <colorspace_fragment>
      }`
  }))
  mesh.rotation.x=-Math.PI/2
  mesh.position.y=y
  group.add(mesh)
}

export function support(model,s,index){
  const group=new T.Group()
  const {width:w,depth:d,height:h}=model
  if(s.pond)return group
  const y=s.floor?.77:0
  const round=model.shape==='cylinder'
  contact(group,w*1.31,d*1.31,y+.0018,round,.58)
  // Shadow-only volume for the glass and water, with a thinner apparent density.
  const occluder=new T.Mesh(round?new T.CylinderGeometry(w*.48,w*.48,h*.92,28):new T.BoxGeometry(w*.98,h*.91,d*.97),
    new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}))
  occluder.castShadow=true;occluder.position.y=y+h*.47
  group.add(occluder)
  if(!s.floor)return group

  const wood=paintMap('wood',index,{})
  const veneer=new T.MeshStandardMaterial({color:[0xb88860,0xe5e4d6,0x705144,0x925833,0x434745][index],map:wood,roughness:.42})
  const lining=new T.MeshStandardMaterial({color:0x43382c,roughness:.54})
  const metal=new T.MeshStandardMaterial({color:index===2||index===4?0x343e3d:0xba9457,metalness:.65,roughness:.33})
  function panel(x,y,z,w,h,d,mat,r=.007){
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,r),mat)
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  contact(group,w*1.42,d*1.45,.028,false,.53)
  panel(0,.042,0,w*.91,.084,d*.89,lining)
  panel(0,.407,0,w,.685,d,lining)
  panel(0,.748,0,w+.04,.043,d+.035,veneer)
  for(const sign of [-1,1])panel(sign*(w/2-.006),.397,0,.018,.659,d+.005,veneer)
  const num=Math.max(1,Math.round(w/.55))
  for(let j=0;j<num;j++){
    const dw=w/num,x=dw*((j+.5)-num/2)
    panel(x,.391,d*.5+.007,dw-.008,.65,.019,veneer)
    const handle=Math.min(dw*.48,.167)
    panel(x,.637,d*.5+.043,handle,.013,.015,metal)
    for(const sign of [-1,1])panel(x+sign*handle*.38,.637,d*.5+.027,.009,.009,.029,metal)
  }
  return group
}

export function removeSupport(root){
  if(!root)return
  root.removeFromParent()
  const mats=new Set()
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material)}})
  for(const mat of mats){mat.map?.dispose();mat.dispose()}
}

// Frame the real tank in the room. The lens widens near a ceiling or opposite
// wall so a big display still fits without pushing the camera through the house.
export function displayCamera(c,room,model,focus,yaw,azimuth,tilt,zoom,pond){
  const {width,height,depth}=model
  const sin=Math.abs(Math.sin(azimuth)),cos=Math.abs(Math.cos(azimuth))
  const w=model.shape==='cylinder'?width:width*cos+depth*sin
  const d=model.shape==='cylinder'&&!pond?depth:depth*cos+width*sin
  const h=pond?(depth*cos+width*sin)*Math.sin(tilt)+.28:(height*1.19*Math.cos(tilt)+Math.sin(tilt)*d)
  const delta=pond?0:height*.52*Math.sin(tilt)
  const fill=innerHeight<550?.52:innerWidth<760?.57:.61
  const extent=Math.max(w/c.aspect/.81,h/fill)*.5
  const end=d*.47*Math.cos(tilt)+delta
  const normal=new T.Vector3(Math.sin(yaw+azimuth)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw+azimuth)*Math.cos(tilt))
  const b=room.bounds
  let maxDistance=pond?13:30
  for(const [axis,lo,hi] of [['x',b.minX,b.maxX],['z',b.minZ,b.maxZ],['y',0,pond?12:3.26]]){
    const k=normal[axis]
    if(Math.abs(k)>.0001)maxDistance=Math.min(maxDistance,((k>0?hi-.16:lo+.16)-focus[axis])/k)
  }
  const baseAngle=pond?48:40
  const preferred=extent/Math.tan(T.MathUtils.degToRad(baseAngle*.5))+end*.76
  const distance=Math.max(end+extent*.76,Math.min(maxDistance,preferred))
  c.fov=clamp(T.MathUtils.radToDeg(2*Math.atan(extent*zoom/(distance-end*.76))),14,96)
  c.position.copy(focus).addScaledVector(normal,distance)
  c.lookAt(focus)
  // Slice only foreground geometry that could block the close-up. This also
  // keeps the tank in view when a sofa or a wall is behind the camera.
  c.near=Math.max(.015,distance-end-Math.min(.53,extent*.82))
  return distance
}
