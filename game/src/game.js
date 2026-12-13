import { $,icon,btn,data,save,homes,toast,dismissNotice,roomIcons,esc,clamp,keyFor,fits,dimensions,standHeight,countFish } from './shared.js'
import { World } from './world.js'
import {floorPlan} from './map.js'
import { rooms } from './interiors.js'
import { tanks,lookup,assess } from './catalog.js'
import { Builder } from './builder.js'
import { tick } from './life.js'
import { copyDesign,showTanks } from './my-tanks.js'
import './game.css'

let world,app,home,index,room,editor,moving,adjusting,active=false,started=false
const ui=$('#ui')
const inTour=()=>world.mode==='tour'
const at=s=>keyFor(room.id,s)
const state=s=>home.tanks[at(s)]
const destination=s=>!state(s)&&fits(s,lookup('tanks',home.tanks[moving.key].tank))
const titleOf=s=>esc(state(s)?.name||s.name)
const capacity=s=>Math.max(...tanks.filter(t=>fits(s,t)).map(t=>t.gallons))
const summary=s=>state(s)?lookup('tanks',state(s).tank).gallons+' gal · '+countFish(state(s))+' residents':
  s.pond?'1,500 gal · Freshwater':dimensions(s)+' · Up to '+capacity(s)+' gal'

export function init(api){
  app=api
  if(started)return
  world=new World({select,markers,door,enterDoor})
  started=true
  window.addEventListener('pagehide',()=>{if(active)save()})
  setInterval(()=>{
    if(!active||document.hidden||editor||adjusting||$('#modal').childElementCount)return
    let redraw=false
    for(const [key,a] of Object.entries(home.tanks)){
      const losses=tick(a,5)
      if(losses.length){
        const lost=losses[0]
        toast('A '+lost.name+' died. '+lost.reason,'warn')
        if(key.startsWith(room.id+'/'))redraw=true
      }
    }
    if(redraw){world.drawRooms();if(!inTour())roomUI()}
    if(Object.keys(home.tanks).length)save()
  },5000)
}
export function enter(i){
  active=true
  index=i
  data.last=i
  home=data.homes[i]??={tanks:{},room:'living'}
  world.quality()
  changeRoom(home.room)
}
export function leave(){
  if(!active)return
  active=false
  if(document.pointerLockElement)document.exitPointerLock()
  save()
  editor=null;moving=null;adjusting=null
  document.body.removeAttribute('data-mode')
  world.clear()
}
function changeRoom(id,tour=false,from){
  dismissNotice()
  app.close()
  room=rooms.find(r=>r.id===id)||rooms[0]
  home.room=room.id
  document.body.dataset.mode=tour?'tour':'room'
  world.load(index,room.id,home)
  if(tour)startTour(from)
  else roomUI()
  save()
}
function enterDoor(d){
  if(!d||editor||adjusting)return
  const from=room.id
  const touring=inTour()
  changeRoom(d.to,touring,from)
  if(!touring){
    const back=world.room.doors.find(exit=>exit.to===from)
    const {position}=world.room.camera
    // Arrive looking into the adjacent room, from the doorway.
    if(back)world.angle=world.turnTo=Math.atan2(back.x,back.z)-Math.atan2(position[0],position[2])
    world.dirty=true
  }
  if(data.settings.motion)$('#stage').animate([{opacity:.25,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:290,easing:'ease-out'})
}
function nav(){
  return rooms.slice(0,6).map(r=>`<button data-act="room:${r.id}" class="${room===r?'on':''}">${icon(roomIcons[r.id],22)}${r.name}</button>`).join('')
}
function locationTag(){
  return `<span><small>${homes[index][0]}</small><strong>${room.name}</strong></span>`
}
function roomHint(){
  if(moving)return `<div class="room-hint transfer glass">
    <span><b>${moving.copy?'Copy design':'Relocate'} · Pick + or Spots</b>
    <small>${moving.copy?'Fish stay in the original tank.':'Choose a room and an empty spot.'}</small></span>
    <button class="light" data-act="cancelMove">Cancel</button>
  </div>`
  return `<div class="room-hint glass">${!Object.keys(home.tanks).length?`${icon('Pointer',16)} Choose a + to start building`:`${icon('Hand',16)} Drag to turn the room`}</div>`
}
function roomUI(){
  document.body.dataset.mode='room'
  ui.innerHTML=`<div class="top-bar noclick">
    <button data-act="choose" class="location glass" title="Choose home">${icon('House',24)}${locationTag()}${icon('ChevronDown',17)}</button>
    <div class="controls">
      ${moving?'':`<button class="glass my-tanks" data-act="myTanks" title="My tanks (H)" aria-label="My tanks">${icon('Fish',21)}<span>My tanks</span></button>`}
      <button class="glass" data-act="save" aria-label="Save">${icon('Save',19)}<span>Save</span></button>
      <button class="coral tour-btn" data-act="tour" aria-label="Tour">${icon('Footprints',20)} <span>Tour</span></button>
      ${btn('settings','Settings','Settings')}
    </div></div>
    <div id="spots" class="noclick">${world.room.doors.map(d=>`<button class="entry glass" hidden data-act="through:${d.to}" aria-label="Enter ${d.name}">${icon('DoorOpen',18)} Enter ${d.name}</button>`).join('')}${world.room.surfaces.map(s=>{
      const a=state(s), occupied=a&&!moving
      if(moving&&!destination(s))return ''
      return `<button class="pin ${occupied?'placed':''} ${a&&assess(a).issues.length?'risk':''}" data-act="spot:${s.id}" aria-label="${titleOf(s)}">${icon(occupied?'Fish':'Plus',23)}<span>${titleOf(s)}</span></button>`
    }).join('')}</div>
    ${roomHint()}
    <div class="room-nav noclick ${moving?'choosing':''}"><button class="glass places" data-act="spots" aria-label="Spots">${icon('List',21)} <span>Spots</span></button>
    <nav class="glass">${nav()}<button data-act="map" class="plan-link ${rooms.indexOf(room)>5?'on':''}">${icon('Map',22)}Floor plan</button></nav>
    <div class="controls">${btn('left','ChevronLeft','Look left')}${btn('right','ChevronRight','Look right')}</div></div>`
  world.dirty=true
}
function markers(){
  if(!$('#spots'))return
  const minY=88,maxY=innerHeight-(innerWidth<750?174:140)
  const positions=[]
  world.centerDoor=null
  for(const d of world.room.doors){
    const marker=$('[data-act="through:'+d.to+'"]')
    if(!marker)continue
    const p=world.screen({x:d.x+Math.sin(d.yaw)*.22,y:0,z:d.z+Math.cos(d.yaw)*.22},d.height*.62)
    marker.hidden=!p.visible||p.x<9||p.x>innerWidth-9||p.y<67||p.y>innerHeight-80
    if(marker.hidden)continue
    if(!world.centerDoor||Math.abs(p.x-innerWidth*.5)<world.centerDoor.dist)world.centerDoor={d,dist:Math.abs(p.x-innerWidth*.5)}
    const x=clamp(p.x,marker.offsetWidth/2+7,innerWidth-marker.offsetWidth/2-7)
    marker.style.left=x+'px'
    marker.style.top=p.y+'px'
    positions.push({x,y:p.y,wide:true})
  }
  for(const s of world.room.surfaces){
    const el=$('[data-act="spot:'+s.id+'"]')
    if(!el)continue
    const a=state(s),h=a&&!s.pond?standHeight(s)+lookup('tanks',a.tank).height+.09:.14
    const p=world.screen(s,h)
    el.hidden=!p.visible||p.x<21||p.x>innerWidth-21||p.y<minY||p.y>maxY
    if(el.hidden)continue
    for(const o of positions)if(Math.abs(p.x-o.x)<(o.wide?104:44)&&Math.abs(p.y-o.y)<43)p.y=o.y-45
    positions.push(p)
    el.style.left=p.x+'px'
    el.style.top=p.y+'px'
  }
}
function listSpots(){
  const spots=world.room.surfaces.filter(s=>!moving||destination(s))
  app.show(room.name,`<div class="list">${spots.map(s=>`<button data-act="spot:${s.id}">${icon(state(s)?'Fish':s.pond?'Waves':'Plus',23)}<span><b>${titleOf(s)}</b><small>${summary(s)}</small></span>${icon('ChevronRight',19)}</button>`).join('')||'<p>No free spots fit this tank here. Try another room.</p>'}</div>`)
}
function select(s){
  if(!s||adjusting)return
  app.close()
  if(moving){
    if(!destination(s))return toast('Choose an empty spot large enough for this tank.','warn')
    const {key,copy}=moving
    home.tanks[at(s)]=copy?copyDesign(home.tanks[key]):home.tanks[key]
    if(!copy)delete home.tanks[key]
    moving=null
    world.drawRooms();roomUI()
    if(save())toast((copy?'Design copied to ':'Aquarium moved to ')+s.name)
    return
  }
  if(!state(s))return build(s)
  const a=state(s),care=assess(a)
  app.show(titleOf(s),`<p>${s.name} · ${summary(s)}</p>
    <p>${a.water==='fresh'?'Freshwater':'Saltwater'} · ${a.temp} °C · ${lookup('filters',a.filter).name}</p>
    ${care.issues.length?`<p class="problem">${care.issues[0]}</p>`:''}
    <div class="row bottom-actions"><button class="primary" data-act="edit:${s.id}">${icon('Pencil',18)} Edit</button>
    <button class="light" data-act="inspect:${s.id}">${icon('Eye',19)} View</button></div>
    ${countFish(a)?`<div class="row bottom-actions"><button class="light" data-act="watchHere:${s.id}">${icon('Camera',19)} Watch fish</button></div>`:''}
    ${!s.pond?`<div class="row bottom-actions"><button class="light" data-act="align:${s.id}">${icon('Move',18)} Position</button><button class="light" data-act="move:${s.id}">${icon('ArrowLeftRight',18)} Relocate</button></div>`:''}
    <div class="row bottom-actions">
    ${s.pond?'':`<button class="light" data-act="copyDesign:${s.id}" title="Copy the setup without fish">${icon('Copy',17)} Copy design</button>`}
    <button class="danger" data-act="delete:${s.id}">${icon('Trash2',17)} ${s.pond?'Clear pond':'Remove'}</button></div>`)
}
function adjust(s){
  app.close()
  adjusting=s
  const model=lookup('tanks',state(s).tank)
  // Swing around to the front of this piece of furniture.
  world.turnTo=world.angle+Math.atan2(Math.sin(s.yaw-world.angle),Math.cos(s.yaw-world.angle))
  const range=(axis,label,allow)=>`<label>${label}<input type="range" data-axis="${axis}" min="-100" max="100" value="${(state(s).anchor?.[axis]||0)*100}" ${allow?'':'disabled'}></label>`
  ui.innerHTML=`<div class="positioner glass">
    <strong>${s.name}</strong>
    ${range('x','Left / right',model.width+.045<s.width)}
    ${range('z','Back / front',model.depth+.045<s.depth)}
    <div class="row"><button data-act="center" class="glass">Center</button><button data-act="aligned" class="primary">${icon('Check',17)} Done</button></div>
  </div>`
  for(const el of document.querySelectorAll('[data-axis]'))el.oninput=()=>{
    const anchor=state(s).anchor??={x:0,z:0}
    anchor[el.dataset.axis]=el.valueAsNumber/100
    world.align(s,anchor);save()
  }
}
function build(s,inspect=false){
  dismissNotice()
  editor=new Builder({app,world,home,s,key:at(s),done:finish})
  editor.open(inspect)
}
function finish(){
  editor=null
  app.close()
  document.body.dataset.mode='room'
  world.roomView()
  world.drawRooms()
  roomUI()
}
function door(d){
  const el=$('#door')
  if(el)el.innerHTML=d?`<button data-act="door" class="primary">${icon('DoorOpen')} Enter ${d.name} <kbd>E</kbd></button>`:''
}
function startTour(from){
  moving=null
  document.body.dataset.mode='tour'
  world.tour(from)
  ui.innerHTML=`<div class="top-bar noclick"><button class="location glass" data-act="tourRooms">${icon('LayoutGrid',20)}${locationTag()}${icon('ChevronDown',17)}</button>
    <button class="glass" data-act="endTour">${icon('X',20)} End tour</button></div>
    <div class="reticle noclick"></div>
    <div id="door"></div><div class="tour-hint glass noclick"><b>WASD</b> Walk <b>C</b> Crouch <b>Drag</b> Look <b>Click</b> Capture mouse <b>M</b> Rooms <b>T</b> End tour</div>
    <div class="stick"><i></i></div>
    <div class="touch-look glass noclick">Drag to look</div>`
  const stick=$('.stick')
  function update(e){
    const box=stick.getBoundingClientRect()
    const x=(e.clientX-box.left-box.width/2)/40,y=(e.clientY-box.top-box.height/2)/40
    const size=Math.max(1,Math.hypot(x,y))
    world.analog={x:x/size,y:y/size}
    stick.firstChild.style.transform='translate('+40*x/size+'px,'+40*y/size+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);update(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))update(e)}
  stick.onlostpointercapture=()=>{world.analog={x:0,y:0};stick.firstChild.style.transform=''}
}
function endTour(){
  if(document.pointerLockElement)document.exitPointerLock()
  world.roomView();roomUI()
}
export function action(act,arg,extra,el){
  if(editor)return editor.action(act,arg,extra,el)
  const s=world.room.surfaces.find(s=>s.id===arg)
  switch(act){
    case 'tourRooms':case 'map':floorPlan(app,home,index,room);break
    case 'through':enterDoor(world.room.doors.find(d=>d.to===arg));break
    case 'door':enterDoor(world.near);break
    case 'tour':startTour();break
    case 'endTour':endTour();break
    case 'room':changeRoom(arg,inTour());break
    case 'save':save(true);break
    case 'left':world.turnTo+=Math.PI/2;break
    case 'right':world.turnTo-=Math.PI/2;break
    case 'myTanks':showTanks(app,home,index);break
    case 'tankView':case 'tankEdit':{
      if(!home.tanks[arg+'/'+extra]||!rooms.some(r=>r.id===arg))return
      if(room.id!==arg)changeRoom(arg)
      const target=world.room.surfaces.find(spot=>spot.id===extra)
      if(target)build(target,act==='tankView')
      else toast('This spot is unavailable.','warn')
      break
    }
    case 'spots':listSpots();break
    case 'spot':select(s);break
    case 'edit':build(s);break
    case 'inspect':build(s,true);break
    case 'watchHere':build(s,true);editor.action('watch');break
    case 'align':adjust(s);break
    case 'center':state(adjusting).anchor={x:0,z:0};world.align(adjusting);save();adjust(adjusting);break
    case 'aligned':adjusting=null;roomUI();break
    case 'move':case 'copyDesign':
      moving={key:at(s),copy:act==='copyDesign'}
      app.close();roomUI();break
    case 'cancelMove':moving=null;roomUI();break
    case 'delete':app.show(s.pond?'Clear this pond?':'Remove this tank?',`<p>This removes the entire design and its residents from ${s.name.toLowerCase()}.</p>
      <div class="row bottom-actions"><button class="light" data-act="close">Cancel</button><button class="danger" data-act="confirmDelete:${arg}">Remove</button></div>`);break
    case 'confirmDelete':delete home.tanks[at(s)];app.close();world.drawRooms();roomUI();save();break
  }
}
export function keydown(e){
  if(!active)return
  if(editor)return editor.keydown(e)
  if(inTour()){
    if(e.key==='Escape'||e.code==='KeyT')endTour()
    else if((e.code==='KeyE'||e.key==='Enter')&&!e.repeat){e.preventDefault();action('door')}
    else if(e.code==='KeyM'&&!e.repeat)action('tourRooms')
    else world.keys.add(e.code)
  }else{
    if(e.key==='Escape')adjusting?action('aligned'):moving?action('cancelMove'):app.settings()
    if(e.target.type==='range')return
    if(adjusting)return
    if(e.code==='KeyM')floorPlan(app,home,index,room)
    if(e.code==='KeyH'&&!moving&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();action('myTanks')}
    if((e.key==='Enter'||e.code==='KeyE')&&!e.repeat&&world.centerDoor){
      if(e.key==='Enter'&&e.target.matches('button:focus-visible:not([data-act=left]):not([data-act=right])'))return
      e.preventDefault()
      enterDoor(world.centerDoor.d)
    }
    if(e.key==='ArrowLeft')action('left')
    if(e.key==='ArrowRight')action('right')
  }
}
export function settingsChanged(){
  world.quality()
  if(editor)editor.refresh()
}
