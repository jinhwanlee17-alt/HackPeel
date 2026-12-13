import * as T from 'three'
import {Batch} from './aquascape.js'
import {acquireGrain,releaseGrain} from './aquarium-materials.js'
import {icon,clamp} from './shared.js'
import {quantityPicker} from './quantity-picker.js'
import {rockStyles,rockPreset,rockSettings,rockBounds,drawCustomRock,sculptRock,brushDirection} from './rock.js'
import './rock-editor.css'

const thumbnails=new Map()
const fields={width:['Width',50,130],height:['Height',50,140],depth:['Depth',50,130],roughness:['Roughness',0,100]}
const palette={
  Limestone:'#e3d9c6',Sandstone:'#d1a878',Umber:'#b48156',Canyon:'#994f3d',
  Serpentine:'#71856c',Seiryu:'#73818d',Slate:'#525c66',Obsidian:'#383437'
}
const brushes={raise:['ArrowBigUp','Raise'],carve:['ArrowBigDown','Carve'],orbit:['Orbit','Turn']}
const sizes=[.32,.53,.81]
const clone=value=>structuredClone(value)

function stoneMaterial(){
  // A matte, tri-planar mineral grain. The broad fractures and quartz
  // inclusions are part of the same vertex data used inside the aquarium.
  const grain=acquireGrain()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94})
  material.userData.quartz={value:1}
  material.onBeforeCompile=shader=>{
    const v='varying vec3 rockPos,rockN; varying vec2 rockSeams;\n'
    shader.uniforms.quartz=material.userData.quartz
    shader.uniforms.grain={value:grain}
    shader.vertexShader=v+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n rockPos=position;rockN=normal;rockSeams=uv;')
    shader.fragmentShader=v+shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform sampler2D grain;
      uniform float quartz;
      vec4 grains(float scale){
        vec3 w=pow(abs(rockN),vec3(4.));
        w/=max(.001,dot(w,vec3(1.)));
        vec3 p=rockPos*scale;
        return texture2D(grain,p.zy)*w.x+texture2D(grain,p.xz)*w.y+texture2D(grain,p.xy)*w.z;
      }
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      vec4 grit=grains(3.8);
      vec4 salt=grains(1.57);
      float mineral=.32*salt.a+.26*grit.b+.21*grit.g+.21*grit.r;
      float patina=clamp(.5+.7*(grit.b-salt.a),0.,1.);
      diffuseColor.rgb*=mix(vec3(.86,.93,.94),vec3(1.21,1.11,.99),patina)*(.27+1.48*mineral);
      diffuseColor.rgb+=.077*smoothstep(.8,.985,grit.r)*salt.b;
      vec2 seam=rockSeams+vec2(.033*(grit.b-.5)+.052*(salt.b-.5)+.010*(grit.r-.5));
      float fracture=1.-smoothstep(.006,.034,min(abs(seam.x),abs(seam.y)));
      float vein=1.-smoothstep(.001,.025,min(abs(seam.x+.082),abs(seam.y+.082)));
      diffuseColor.rgb*=1.-fracture*.66*quartz;
      diffuseColor.rgb+=vec3(.26,.23,.20)*quartz*vein*(salt.a+grit.b*.55);
      mineral+=quartz*(.11*vein-.39*fracture);
      diffuseColor.rgb*=smoothstep(-.04,.025,rockPos.y)*.63+.37;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      normal=normalize(mix(normal,normalize(cross(dx,dy)),.16));
      vec3 a=cross(dy,normal),b=cross(normal,dx);
      float det=dot(dx,a);
      vec3 grad=dFdx(mineral)*a+dFdy(mineral)*b;
      normal=normalize(normal-sign(det)*.0027*grad/max(.00000001,abs(det)));
    `)
  }
  return material
}

function studio(frame){
  const canvas=frame.querySelector('canvas')
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,5)
  const rock=new T.Mesh(new T.BufferGeometry(),stoneMaterial())
  rock.castShadow=true
  rock.receiveShadow=true
  const sun=new T.DirectionalLight(0xfff1d6,2.62)
  sun.position.set(-1.1,2.5,1.55)
  sun.castShadow=true
  sun.shadow.mapSize.set(512,512)
  sun.shadow.normalBias=.0012
  sun.shadow.bias=-.00022
  Object.assign(sun.shadow.camera,{left:-.54,right:.54,top:.54,bottom:-.54,near:.5,far:5})
  sun.shadow.camera.updateProjectionMatrix()
  const rim=new T.DirectionalLight(0xd2eeff,1.85)
  rim.position.set(1,1,-1.55)
  const floor=new T.Mesh(new T.PlaneGeometry(3,3),new T.ShadowMaterial({color:0x214346,opacity:.31}))
  floor.rotation.x=-Math.PI*.5
  floor.receiveShadow=true
  scene.add(rock,floor,sun,rim,new T.HemisphereLight(0xf1fcff,0xfbd7ab,1.21))
  const ray=new T.Raycaster(),pointer=new T.Vector2()
  let yaw=.29,tilt=.29,model
  function rebuild(settings){
    const batch=new Batch(true)
    drawCustomRock(batch,0,0,0,1,settings)
    rock.geometry.dispose()
    rock.geometry=batch.geometry()
    rock.material.userData.quartz.value=rockStyles[settings.style].quartz
    model=rockBounds(settings)
  }
  function draw(thumbnail=false){
    const ratio=renderer.domElement.width/renderer.domElement.height
    const {radius,height}=model
    const half=thumbnail?Math.max(radius/ratio,height*.54)*1.1:
      Math.max(.26,.317/ratio,height*.65,radius*1.21/ratio,radius*1.28*Math.sin(tilt))
    const focus=height*.43
    const eye=Math.cos(tilt)
    camera.position.set(Math.sin(yaw)*eye,focus+Math.sin(tilt),Math.cos(yaw)*eye)
    camera.lookAt(0,focus,0)
    Object.assign(camera,{left:-half*ratio,right:half*ratio,top:half,bottom:-half})
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function resize(){
    const ratio=Math.min(2,window.devicePixelRatio)
    renderer.setSize(Math.max(2,frame.clientWidth*ratio),Math.max(2,frame.clientHeight*ratio),false)
    draw()
  }
  renderer.setSize(156,102,false)
  for(const style of Object.keys(rockStyles)){
    if(thumbnails.has(style))continue
    rebuild(rockPreset(style))
    draw(true)
    thumbnails.set(style,canvas.toDataURL())
  }
  return {
    resize,
    build(settings){rebuild(settings);draw()},
    turn(dx,dy){
      yaw-=dx*.011
      tilt=clamp(tilt+dy*.009,.055,1.49)
      draw()
    },
    target(x,y){
      const box=canvas.getBoundingClientRect()
      pointer.set(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height)
      ray.setFromCamera(pointer,camera)
      const hit=ray.intersectObject(rock,false)[0]
      return hit?brushDirection(hit):null
    },
    diameter(radius){
      return radius*Math.max(model.height*.45,model.radius*.85)*frame.clientHeight/camera.top
    },
    dispose(){
      for(const item of [rock,floor]){item.geometry.dispose();item.material.dispose()}
      sun.shadow.dispose()
      releaseGrain()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

function layout(existing){
  const tools=Object.entries(brushes).map(([mode,[symbol,label]])=>
    `<button data-brush="${mode}">${icon(symbol,18)}${label}</button>`).join('')
  const sizesUI=['Fine','Medium','Wide'].map((name,i)=>
    `<button data-size="${i}" title="${name} brush" aria-label="${name} brush"><i style="width:${6+5*i}px"></i></button>`).join('')
  const styles=Object.entries(rockStyles).map(([id,style])=>
    `<button data-stone="${id}"><img alt="" draggable="false">${style.name}</button>`).join('')
  const swatches=Object.entries(palette).map(([name,color])=>
    `<button data-tint="${color}" title="${name}" aria-label="${name} color" style="--hue:${color}"></button>`).join('')
  const sliders=Object.entries(fields).map(([id,[name,min,max]])=>
    `<label>${name}<input data-dimension="${id}" aria-label="${name}" type="range" min="${min}" max="${max}"><output></output></label>`).join('')
  const command=(act,symbol,label)=>`<button class="ghost" data-rock="${act}" aria-label="${label}" title="${label}">${icon(symbol,19)}</button>`
  return `<div class="rock-workbench">
    <section class="rock-studio">
      <div class="rock-stage">
        <canvas aria-label="3D sculpting surface"></canvas><span class="rock-brush" hidden></span>
        <span class="rock-hint"></span>
      </div>
      <div class="rock-tools">${tools}</div>
      <div class="rock-sizes">Brush size ${sizesUI}</div>
    </section>
    <div class="rock-panel">
      <div class="rock-label">Stone presets</div>
      <div class="rock-presets">${styles}</div>
      <div class="rock-label">Color</div>
      <div class="rock-palette">${swatches}
        <label title="Custom color">${icon('Palette',19)}<input type="color" aria-label="Custom color"></label>
      </div>
      <div class="rock-sliders">${sliders}</div>
      <div class="rock-seed">
        <label>Seed <input type="number" min="1" max="9999" inputmode="numeric" aria-label="Stone seed"></label>
        <button class="light" data-rock="shuffle">${icon('Shuffle',16)} Shuffle</button>
      </div>
    </div>
  </div>
  <footer class="rock-actions">
    ${command('undo','Undo2','Undo')}${command('redo','Redo2','Redo')}${command('reset','RotateCcw','Reset stone')}
    <button class="light" data-act="close">Cancel</button>
    <button class="primary" data-rock="apply">${icon('Check',18)} ${existing?'Apply changes':'Add rock'}</button>
  </footer>`
}

export function openRockEditor(app,initialRock,onApply,slots){
  let draft=rockSettings(initialRock)
  const original=clone(draft),past=[],future=[]
  let mode='raise',size=1,gesture=null,raf=0,dirty=false,slider=null,closed=false
  let view,observer
  function cleanup(){
    closed=true
    cancelAnimationFrame(raf)
    observer?.disconnect()
    view?.dispose()
  }
  app.show('Sculpt a rock',layout(!!initialRock),'rock','rock-sheet',cleanup)
  const sheet=document.querySelector('.rock-sheet'),find=query=>sheet.querySelector(query)
  const frame=find('.rock-stage'),canvas=find('canvas'),ring=find('.rock-brush')
  const seed=find('input[type=number]'),color=find('input[type=color]')
  let quantity=1
  if(!initialRock)quantityPicker(find('.rock-actions'),slots,qty=>{quantity=qty})
  const dimensions=sheet.querySelectorAll('[data-dimension]')
  view=studio(frame)
  for(const btn of sheet.querySelectorAll('[data-stone]'))btn.querySelector('img').src=thumbnails.get(btn.dataset.stone)
  function toggle(key,value){
    for(const el of sheet.querySelectorAll('[data-'+key+']'))
      el.setAttribute('aria-pressed',String(value)===el.dataset[key])
  }
  function tools(){
    toggle('brush',mode)
    toggle('size',size)
    frame.dataset.tool=mode
    find('.rock-hint').textContent=mode==='orbit'?'Drag to turn the rock':mode==='raise'?'Paint to raise • Drag outside to turn':'Paint to carve • Drag outside to turn'
    find('.rock-sizes').classList.toggle('inactive',mode==='orbit')
    ring.hidden=true
  }
  function undoState(){
    find('[data-rock=undo]').disabled=!past.length
    find('[data-rock=redo]').disabled=!future.length
  }
  function remember(snapshot=draft){
    if(past.length===36)past.shift()
    past.push(clone(snapshot))
    future.length=0
    undoState()
  }
  function redraw(){
    dirty=true
    if(!raf)raf=requestAnimationFrame(update)
  }
  function update(time){
    raf=0
    if(closed)return
    if(gesture?.paint){
      const {x,y}=gesture
      const dt=clamp(time-gesture.time,0,65)
      if(dt>=15){
        gesture.time=time
        const hit=target(x,y)
        if(hit)sculptRock(draft,hit,sizes[size],(mode==='raise'?1:-1)*dt*.092)
        dirty=true
      }
      raf=requestAnimationFrame(update)
    }
    if(dirty){
      dirty=false
      view.build(draft)
    }
  }
  function sync(){
    toggle('stone',draft.style)
    toggle('tint',draft.color)
    seed.value=draft.seed
    color.value=draft.color
    for(const input of dimensions){
      input.value=draft[input.dataset.dimension]
      input.nextElementSibling.value=input.value+'%'
    }
    undoState()
    redraw()
  }
  function change(next){
    remember()
    draft=next
    sync()
  }
  function command(action){
    slider=null
    if(action==='apply'){
      const result=rockSettings(draft)
      app.close()
      onApply(result,quantity)
    }else if(action==='reset')change(clone(original))
    else if(action==='shuffle'){
      const seed=1+(draft.seed+Math.floor(Math.random()*9998))%9999
      change({...draft,seed})
    }else if(action==='undo'||action==='redo'){
      const [from,to]=action==='undo'?[past,future]:[future,past]
      if(!from.length)return
      to.push(draft)
      draft=from.pop()
      sync()
    }
  }
  sheet.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn||gesture)return
    const {brush,stone,size:chosen,tint,rock}=btn.dataset
    if(brush){mode=brush;tools()}
    else if(chosen!==undefined){size=Number(chosen);if(mode==='orbit')mode='raise';tools()}
    else if(stone)change(rockPreset(stone))
    else if(tint)change({...draft,color:tint})
    else if(rock)command(rock)
  }
  sheet.onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code)&&!e.target.matches('input[type=number]')){
      e.preventDefault()
      command(e.shiftKey||e.code==='KeyY'?'redo':'undo')
    }
  }
  sheet.oninput=e=>{
    const input=e.target
    if(input!==seed&&input!==color&&!input.dataset.dimension)return
    if(input===seed&&!input.value)return
    if(input!==slider){remember();slider=input}
    if(input===seed)draft.seed=clamp(Math.round(input.valueAsNumber),1,9999)
    else if(input===color){
      draft.color=color.value
      toggle('tint',draft.color)
    }else{
      draft[input.dataset.dimension]=input.valueAsNumber
      input.nextElementSibling.value=input.value+'%'
    }
    redraw()
  }
  sheet.onchange=e=>{
    if(e.target===seed)seed.value=draft.seed
    slider=null
  }

  function target(x,y){
    const hit=view.target(x,y)
    ring.hidden=!hit
    if(hit){
      const box=canvas.getBoundingClientRect()
      ring.style.left=(x-box.left)+'px'
      ring.style.top=(y-box.top)+'px'
      ring.style.width=view.diameter(sizes[size])+'px'
    }
    return hit
  }
  canvas.onpointerdown=e=>{
    if(gesture||!e.isPrimary)return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    const x=e.clientX,y=e.clientY
    const hit=mode!=='orbit'&&e.button===0&&target(x,y)
    gesture={x,y,paint:!!hit,time:performance.now(),lastX:x,lastY:y}
    if(hit){
      remember()
      sculptRock(draft,hit,sizes[size],mode==='raise'?24:-24)
      redraw()
    }else{
      ring.hidden=true
      frame.classList.add('turning')
    }
  }
  canvas.onpointermove=e=>{
    if(!e.isPrimary)return
    const x=e.clientX,y=e.clientY
    if(gesture){
      if(!gesture.paint)view.turn(x-gesture.x,y-gesture.y)
      else{
        // Follow the pointer between frames, even on slow mobile GPUs.
        const dx=x-gesture.lastX,dy=y-gesture.lastY
        const dist=Math.hypot(dx,dy),spacing=Math.max(6,view.diameter(sizes[size])*.18)
        const count=Math.min(14,Math.floor(dist/spacing))
        for(let j=1;j<=count;j++){
          const hit=target(gesture.lastX+dx*j/count,gesture.lastY+dy*j/count)
          if(hit)sculptRock(draft,hit,sizes[size],mode==='raise'?16:-16)
        }
        if(count){
          gesture.lastX=x;gesture.lastY=y
          redraw()
        }
      }
      gesture.x=x;gesture.y=y
    }else if(mode!=='orbit')target(x,y)
  }
  canvas.onlostpointercapture=()=>{
    gesture=null
    ring.hidden=true
    frame.classList.remove('turning')
  }
  canvas.onpointerleave=()=>{ring.hidden=true}
  canvas.oncontextmenu=e=>e.preventDefault()
  tools()
  sync()
  observer=new ResizeObserver(()=>{if(!closed)view.resize()})
  view.build(draft)
  view.resize()
  observer.observe(frame)
}
