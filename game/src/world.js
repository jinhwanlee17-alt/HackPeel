import * as T from 'three'
import { createAquarium } from './aquatics.js'
import { createRoom } from './interiors.js'
import { captureRoom,RoomPass } from './lighting.js'
import { displayCamera,placement,support,removeSupport } from './placement.js'
import { lookup,defaults } from './catalog.js'
import { $, clamp, data, standHeight, keyFor } from './shared.js'

const up=new T.Vector3(0,1,0)
const v=(...args)=>new T.Vector3(...args)
const now=()=>performance.now()*.001
export class World {
  constructor(events){
    this.events=events
    const renderer=this.renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate=false
    renderer.setClearColor(0x9dc6d4)
    this.roomPass=new RoomPass(renderer)
    this.overhead=new T.OrthographicCamera(-1,1,1,-1,.01,50)
    const canvas=this.canvas=renderer.domElement
    $('#stage').append(canvas)
    this.camera=new T.PerspectiveCamera(49,1,.018,100)
    this.closeup=new T.PerspectiveCamera()
    this.crop=new T.Vector4(0,0,1,1)
    this.camera.rotation.order='YXZ'
    this.scene=new T.Scene()
    this.sun=new T.DirectionalLight(0xffefd4,2.15)
    this.sun.position.set(-4,7,-3)
    this.sun.castShadow=true
    this.sun.shadow.mapSize.set(2048,2048)
    Object.assign(this.sun.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:.1,far:23})
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.bias=-.0004
    this.sun.shadow.normalBias=.012
    this.ambient=new T.HemisphereLight(0xe5f1ff,0xf2cdaf,1.58)
    this.fill=new T.DirectionalLight(0xfff4e5,.74)
    this.fill.position.set(4,3,5)
    this.scene.add(this.sun,this.ambient,this.fill)
    this.ray=new T.Raycaster()
    this.aquariums=[]
    this.keys=new Set()
    this.analog={x:0,y:0}
    this.last=now()
    this.quality()
    new ResizeObserver(()=>this.resize()).observe($('#stage'))
    this.input()
  }
  quality(){
    this.cap=data.settings.graphics==='Eco'?.85:data.settings.graphics==='High'?2:1.45
    this.renderer.shadowMap.enabled=data.settings.graphics!=='Eco'
    if(data.settings.graphics==='Eco')this.roomPass.release()
    this.dirty=true
    this.resize()
  }
  resize(){
    const target=$('#stage'),w=target.clientWidth,h=target.clientHeight
    if(!w||!h)return
    this.camera.aspect=w/h
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.cap,Math.sqrt(3000000/(w*h))))
    this.renderer.setSize(w,h,false)
    this.dirty=true;this.renderer.shadowMap.needsUpdate=true
    this.roomPass.invalidate()
    if(this.mode==='tour')this.camera.updateProjectionMatrix()
  }
  clear(){
    this.mode=null
    this.placementTool=null
    this.scene.environment=null
    this.probe?.dispose();this.probe=null
    this.roomPass.invalidate()
    this.keys.clear()
    this.dropPreview()
    for(const a of this.aquariums)a.dispose()
    this.aquariums=[]
    if(this.room){
      this.scene.remove(this.room.group)
      this.room.dispose();this.room=null
    }
    this.furniture?.removeFromParent()
    removeSupport(this.architecture);this.architecture=null
    this.furniture=null
    cancelAnimationFrame(this.frame)
    this.renderer.clear()
  }
  load(index,id,home){
    this.clear()
    this.index=index;this.id=id;this.home=home
    this.room=createRoom(index,id)
    this.scene.add(this.room.group)
    const p=this.room.camera.position
    const west=new T.Vector3(-4,7,-3).applyAxisAngle(up,Math.atan2(p[0],p[2]))
    this.sun.position.copy(west)
    this.fill.position.set(-west.x*.6,3,-west.z)
    this.sun.intensity=id==='backyard'?2.35:2.04
    this.ambient.intensity=id==='backyard'?1.77:1.63
    this.probe=captureRoom(this)
    this.angle=this.turnTo=0
    this.drawRooms()
    this.roomView()
    this.last=now()
    this.loop()
  }
  drawRooms(){
    for(const a of this.aquariums)a.dispose()
    this.aquariums=[]
    this.furniture?.removeFromParent()
    removeSupport(this.architecture)
    const furniture=this.furniture=new T.Group()
    this.architecture=new T.Group()
    this.scene.add(furniture,this.architecture)
    this.blocks=[...this.room.obstacles]
    this.placed=new Map()
    let n=0
    for(const s of this.room.surfaces){
      const key=keyFor(this.id,s)
      const state=this.home.tanks[key] || (s.pond?defaults(true):null)
      if(!state)continue
      const model=lookup('tanks',state.tank)
      const a=createAquarium(state,{pond:!!s.pond,detail:++n<4 && data.settings.graphics!=='Eco',seed:key,environment:this.probe?.texture})
      this.aquariums.push(a)
      const parent=new T.Group()
      const base=support(model,s,this.index)
      base.rotation.y=s.yaw||0
      this.architecture.add(base)
      const site={parent,s,model,base}
      this.placed.set(s.id,site)
      parent.rotation.y=s.yaw||0
      a.group.position.y=standHeight(s)
      parent.add(a.group)
      furniture.add(parent)
      if(s.floor){
        const cos=Math.abs(Math.cos(s.yaw||0)),sin=Math.abs(Math.sin(s.yaw||0))
        const w=(cos*model.width+sin*model.depth)/2,d=(cos*model.depth+sin*model.width)/2
        site.obstacle={w,d}
        this.blocks.push(site.obstacle)
      }
      this.align(s,state.anchor)
    }
    this.dirty=true
    this.renderer.shadowMap.needsUpdate=true
  }
  align(s,anchor){
    const {parent,model,obstacle,base}=this.placed.get(s.id)
    const {x,z}=parent.position.copy(placement(s,model,anchor))
    base.position.copy(parent.position)
    if(obstacle){
      const {w,d}=obstacle
      Object.assign(obstacle,{minX:x-w,maxX:x+w,minZ:z-d,maxZ:z+d})
    }
    this.renderer.shadowMap.needsUpdate=true
    this.dirty=true
  }
  roomView(){
    this.mode='room'
    this.dropPreview()
    this.camera.near=.018
    this.placementTool=null
    this.dirty=true;this.renderer.shadowMap.needsUpdate=true
    this.resize()
  }
  dropPreview(){
    this.track=null
    this.preview?.dispose();this.preview=null
    removeSupport(this.base);this.base=null
    if(this.hiddenSite){
      this.hiddenSite.base.visible=this.hiddenSite.parent.visible=true
      this.hiddenSite=null
    }
  }
  edit(state,surface,reset=false,tool=null){
    const pond=!!surface.pond
    if(reset||!['edit','arrange'].includes(this.mode)){
      this.zoom=1
      this.azimuth=pond?.05:.18
      this.tilt=pond?.81:.19
    }
    this.placementTool=tool
    this.mode=tool?'arrange':'edit'
    this.dropPreview()
    this.hiddenSite=this.placed.get(surface.id)
    if(this.hiddenSite)this.hiddenSite.base.visible=this.hiddenSite.parent.visible=false
    this.model=lookup('tanks',state.tank)
    this.pond=pond
    this.surface=surface
    this.yaw=surface.yaw||0
    const site=placement(surface,this.model,state.anchor)
    const base=this.base=support(this.model,surface,this.index)
    base.position.copy(site)
    base.rotation.y=this.yaw
    this.architecture.add(base)
    const {group}=this.preview=createAquarium(state,{pond,detail:true,seed:keyFor(this.id,surface),arrange:!!tool,airEdit:!!tool?.airEdit,terrainEdit:!!tool?.terrainEdit,environment:this.probe?.texture})
    group.position.copy(site)
    group.position.y+=standHeight(surface)
    group.rotation.y=this.yaw
    this.focus=group.position.clone()
    if(!pond)this.focus.y+=this.model.height*.54
    this.scene.add(group)
    group.updateMatrixWorld(true)
    this.resize()
    this.fixCamera(0)
  }
  follow(id,index=0){
    if(!id)this.track=null
    else this.track={id,index,center:v(),target:v(),zoom:this.track?.zoom||1,first:true}
    this.dirty=true
  }
  // Crop a stable view of the actual room and reproject the aquarium at
  // native resolution. This follows one swimmer without re-drawing the house.
  trackCamera(dt){
    const subject=this.track,c=this.camera,shot=this.closeup
    const {id,index,target,center}=subject
    const length=this.preview.subject(id,index,target)
    if(!length){this.follow(null);return}
    target.applyMatrix4(this.preview.group.matrixWorld)
    center.lerp(target,subject.first?1:1-Math.exp(-dt*16))
    subject.first=false
    const depth=-target.copy(center).applyMatrix4(c.matrixWorldInverse).z
    const size=length*c.projectionMatrix.elements[5]/(2*depth)
    const fraction=clamp(size/Math.min(.66,.53*c.aspect)*subject.zoom,.018,.85)
    const start=target.copy(center).project(c)
    const x=clamp((start.x+1-fraction)/2,0,1-fraction)
    const y=clamp((start.y+1-fraction)/2,0,1-fraction)
    this.crop.set(x,y,fraction,fraction)
    shot.copy(c)
    shot.setViewOffset(c.aspect,1,x*c.aspect,1-y-fraction,fraction*c.aspect,fraction)
    shot.updateMatrixWorld()
  }
  framePlan(){
    const c=this.overhead
    const w=this.model.width,d=this.model.depth,h=this.model.height
    const pad=this.pond?1.21:1.04
    const tilt=this.placementTool?.slant||0
    const span=d*Math.cos(tilt)+h*Math.sin(tilt)
    // The same top-down camera can fill the screen or share it with the
    // ground cover controls. Frame the canvas in either orientation.
    const width=this.canvas.clientWidth,height=this.canvas.clientHeight
    const pixels=Math.min((width-Math.min(122,width*.15))/(w*pad),
        Math.max(height*.32,height-(this.placementTool?.previewOnly?145:235))/(span*pad))
    const x=.5*width/pixels, y=.5*height/pixels
    Object.assign(c,{left:-x,right:x,top:y,bottom:-y,near:Math.max(.015,5-(this.pond?.59:h*.53+.055)-d*.5*Math.sin(tilt))})
    const target=this.focus.clone()
    if(tilt)target.y-=h*(this.pond?.45:.12)
    c.position.set(0,5*Math.cos(tilt),5*Math.sin(tilt)).applyAxisAngle(up,this.yaw).add(target)
    c.up.set(0,0,-1).applyAxisAngle(up,this.yaw)
    c.lookAt(target)
    c.updateProjectionMatrix();c.updateMatrixWorld()
    this.pixelsPerMeter=pixels
    this.placementTool?.placeHandles?.()
  }
  fixCamera(dt){
    const c=this.camera,p=this.room.camera
    if(this.mode==='room'){
      this.angle+=(this.turnTo-this.angle)*(data.settings.motion?1-Math.exp(-dt*10):1)
      if(Math.abs(this.angle-this.turnTo)<.0001)this.angle=this.turnTo
      c.fov=clamp(p.fov*Math.pow(1.6/c.aspect,.42),p.fov,82)
      c.position.fromArray(p.position).applyAxisAngle(up,this.angle)
      c.lookAt(v(...p.target).applyAxisAngle(up,this.angle))
    }else if(this.mode==='edit'){
      this.focusDistance=displayCamera(c,this.room,this.model,this.focus,this.yaw,this.azimuth,this.tilt,this.track?1:this.zoom,this.pond)
    }else if(this.mode==='arrange'){
      this.framePlan()
      return
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    if(this.mode==='room')this.events.markers()
  }
  screen(s,offset=.13){
    const point=this.placed.get(s.id)?.parent.position||s
    const pos=v(point.x,point.y+offset,point.z).project(this.camera)
    return {x:(1+pos.x)*innerWidth/2,y:(1-pos.y)*innerHeight/2,visible:pos.z<1 && pos.z>-1}
  }
  pick(x,y){
    this.ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),this.camera)
    let nearest=Infinity,picked,entry
    for(const d of this.room.doors){
      const r=this.ray.ray.clone()
      r.origin.sub(v(d.x,0,d.z)).applyAxisAngle(up,-d.yaw)
      r.direction.applyAxisAngle(up,-d.yaw)
      const hit=r.intersectBox(new T.Box3(v(-d.width*.53,0,-.12),v(d.width*.53,d.height,.25)),v())
      if(hit&&hit.distanceTo(r.origin)<nearest){entry=d;nearest=hit.distanceTo(r.origin)}
    }
    for(const s of this.room.surfaces){
      const a=this.home.tanks[keyFor(this.id,s)]
      const floor=s.floor && !a
      const top=a?lookup('tanks',a.tank).height+standHeight(s):0
      const r=this.ray.ray.clone()
      r.origin.sub(v(s.x,s.y,s.z)).applyAxisAngle(up,-s.yaw||0)
      r.direction.applyAxisAngle(up,-s.yaw||0)
      const box=new T.Box3(v(-s.width/2,floor?-.05:-Math.min(.6,s.y+.1),-s.depth/2),v(s.width/2,s.pond?.1:top+.04,s.depth/2))
      const hit=r.intersectBox(box,v())
      if(hit && hit.distanceTo(r.origin)<nearest){nearest=hit.distanceTo(r.origin);picked=s}
    }
    if(picked&&this.mode==='room')this.events.select(picked)
    else if(entry&&!picked){this.events.enterDoor(entry);return true}
    return !!picked
  }
  changeZoom(factor){
    if(this.track)this.track.zoom=clamp(this.track.zoom*factor,.68,3)
    else this.zoom=clamp(this.zoom*factor,.47,1.7)
    this.dirty=true
  }
  rotate(dx,dy){
    if(this.mode==='room'){
      this.turnTo+=dx*.006
    }else if(this.mode==='edit'){
      this.azimuth-=dx*.008
      this.tilt=clamp(this.tilt+dy*.006,this.pond?.62:-.08,1.49)
    }else if(this.mode==='tour'){
      this.camera.rotation.y-=dx*.0034
      this.camera.rotation.x=clamp(this.camera.rotation.x-dy*.0034,-1.42,1.42)
    }
    this.dirty=true
  }
  input(){
    const canvas=this.canvas
    const pointers=new Map()
    let moved=false
    canvas.addEventListener('pointerdown',e=>{
      if(this.placementTool)return
      if(document.pointerLockElement){
        if(this.mode==='tour')this.pick(innerWidth/2,innerHeight/2)
        return
      }
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      moved=pointers.size>1
    })
    canvas.addEventListener('pointermove',e=>{
      const p=pointers.get(e.pointerId)
      if(!p||document.pointerLockElement)return
      const dx=e.clientX-p.x,dy=e.clientY-p.y
      if(!moved && Math.abs(dx)+Math.abs(dy)<4)return
      moved=true
      const other=[...pointers.values()].find(o=>o!==p)
      if(other&&this.mode==='edit'){
        const before=Math.hypot(p.x-other.x,p.y-other.y)
        this.changeZoom(before/Math.max(1,Math.hypot(e.clientX-other.x,e.clientY-other.y)))
      }else this.rotate(dx,dy)
      p.x=e.clientX;p.y=e.clientY
    })
    canvas.addEventListener('pointerup',e=>{
      pointers.delete(e.pointerId)
      if(moved||document.pointerLockElement||this.placementTool)return
      if(this.mode==='room')this.pick(e.clientX,e.clientY)
      else if(this.mode==='tour'&&!this.pick(e.clientX,e.clientY)&&e.pointerType==='mouse')this.lock()
    })
    canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId))
    canvas.addEventListener('wheel',e=>{
      if(this.mode==='edit')this.changeZoom(Math.exp(e.deltaY*.001))
    },{passive:true})
    document.addEventListener('mousemove',e=>{
      if(document.pointerLockElement===canvas&&this.mode==='tour')this.rotate(e.movementX,e.movementY)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>{this.keys.clear();this.analog={x:0,y:0}})
    document.addEventListener('visibilitychange',()=>{this.last=now();this.dirty=true})
  }
  lock(){this.canvas.requestPointerLock?.()?.catch(()=>{})}
  walkable(x,z){
    const b=this.room.bounds,pad=.23
    return x>=b.minX+pad&&x<=b.maxX-pad&&z>=b.minZ+pad&&z<=b.maxZ-pad&&
      !this.blocks.some(b=>x>b.minX-pad&&x<b.maxX+pad&&z>b.minZ-pad&&z<b.maxZ+pad)
  }
  tour(from){
    this.roomView()
    this.mode='tour'
    this.keys.clear()
    this.analog={x:0,y:0}
    const c=this.camera,door=this.room.doors.find(d=>d.to===from)
    let [x,,z]=this.room.camera.position
    if(door){x=door.x+Math.sin(door.yaw)*.88;z=door.z+Math.cos(door.yaw)*.88}
    let best=Infinity,spot=[0,0]
    const b=this.room.bounds
    for(let xx=b.minX;xx<b.maxX;xx+=.22)for(let zz=b.minZ;zz<b.maxZ;zz+=.22){
      const distance=(xx-x)**2+(zz-z)**2
      if(distance<best&&this.walkable(xx,zz)){spot=[xx,zz];best=distance}
    }
    c.position.set(spot[0],1.58,spot[1])
    c.fov=innerWidth>innerHeight?68:82
    if(door)c.lookAt(x+Math.sin(door.yaw)*3,1.31,z+Math.cos(door.yaw)*3)
    else c.lookAt(0,1.19,0)
    c.updateProjectionMatrix()
    this.near=null
  }
  step(dt){
    if($('#modal').childElementCount){this.keys.clear();return}
    const c=this.camera,pos=c.position
    const k=code=>Number(this.keys.has(code))
    c.rotation.y+=(k('ArrowLeft')-k('ArrowRight'))*dt*1.85
    c.rotation.x=clamp(c.rotation.x+(k('ArrowUp')-k('ArrowDown'))*dt*1.5,-1.42,1.42)
    const move=v(k('KeyD')-k('KeyA')+this.analog.x,0,k('KeyS')-k('KeyW')+this.analog.y)
    move.clampLength(0,1).applyAxisAngle(up,c.rotation.y).multiplyScalar(dt*(k('ShiftLeft')?3.5:2.15))
    if(this.walkable(pos.x+move.x,pos.z))pos.x+=move.x
    if(this.walkable(pos.x,pos.z+move.z))pos.z+=move.z
    pos.y=T.MathUtils.lerp(pos.y,this.keys.has('KeyC')?.93:1.58,1-Math.exp(-10*dt))
    const door=this.room.doors.find(d=>Math.hypot(pos.x-d.x,pos.z-d.z)<1.52)
    if(door!==this.near){this.near=door;this.events.door(door)}
  }
  loop=()=>{
    this.frame=requestAnimationFrame(this.loop)
    if(document.hidden)return
    const t=now(),elapsed=t-this.last
    if(elapsed<1/(data.settings.graphics==='Eco'?31:62)&&!this.dirty)return
    const dt=Math.min(elapsed,.09)
    this.last=t
    const animate=this.mode==='tour'||!!this.preview||this.aquariums.length>0
    if(!animate&&!this.dirty&&this.angle===this.turnTo)return
    if(this.mode==='tour')this.step(dt)
    else if(this.dirty||this.angle!==this.turnTo)this.fixCamera(dt)
    this.dirty=false
    if(this.preview)this.preview.update(t,dt)
    if(this.track)this.trackCamera(dt)
    if(this.furniture.visible)for(const a of this.aquariums)a.update(t,dt)
    this.roomPass.render(this,this.mode==='arrange'?this.overhead:this.camera)
    if(data.settings.graphics==='Auto'&&animate){
      this.low=elapsed>.036?(this.low||0)+1:Math.max(0,(this.low||0)-1)
      if(this.low>35 && this.cap>.76){
        this.low=0; this.cap=Math.max(.75,this.cap-.22); this.resize()
      }
    }
  }
}
