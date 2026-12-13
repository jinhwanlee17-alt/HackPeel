import * as T from 'three'
import { $,btn,icon,esc,toast,data } from './shared.js'
import { lookup,issue } from './catalog.js'
import { withinTank,constrain,unavailable,pieceSlots } from './design.js'
import { pieceScale } from './aquascape.js'
import { preview } from './previews.js'
import { nextLink,transformSet } from './piece-sets.js'
import { nameSet,saveSet,library,insertSet,forgetSet } from './set-library.js'
import './arrangement.css'


const arrows=[['x','right'],['x','left'],['z','up'],['z','down']]
const graphic=`<svg aria-hidden="true" viewBox="0 0 72 30"><path d="M0 12H49V5L70 15L49 25V18H0Z" fill="currentColor" stroke="#142833" stroke-width="1.6" stroke-linejoin="round"/></svg>`
const idOf=p=>p.cat+'-'+p.i

export class Arrangement {
  constructor(editor,stamp=null){
    this.editor=editor
    this.world=editor.world
    this.brush=stamp
    this.mode=stamp?'stamp':'hand'
    this.ray=new T.Raycaster()
    this.root=$('#ui')
    document.body.dataset.mode='arrange'
    this.refresh()
  }
  refresh(){
    const editor=this.editor
    this.drag=null
    this.stroke=null
    this.linking=false
    this.members=[]
    this.pins=[]
    this.root.innerHTML=`<div class="arranging noclick">
      <header class="arrange-top">
        <div class="selection glass">${icon('Move',22)}<label>Arrange · ${esc(editor.name)}
          <select id="piece" aria-label="Select a piece"></select></label>${icon('ChevronDown',18)}</div>
        <div class="selection glass stamp-selection"></div>
        <div class="controls">${btn('undo','Undo2','Undo')}${btn('redo','Redo2','Redo')}
        <button class="coral finish" data-act="exitLayout">${icon('Check',20)} Done</button></div>
      </header>
      <div class="member-pins"></div><div class="handles">${arrows.map(([axis,d])=>`<button class="axis ${d}" aria-label="Move ${d}" data-axis="${axis}" data-dir="${d}">${graphic}</button>`).join('')}<i></i></div>
      <div class="stamp-ghost" hidden></div><div class="planting"></div>
      <div class="arrange-bottom">
        <div class="tool-hint glass"></div><div class="piece-options glass"></div>
        <div class="layout-tools glass"><button data-act="tool:hand">${icon('Hand')} Hand</button><button data-act="tool:move">${icon('Move')} Move</button>
          <button data-act="tool:stamp">${icon('Stamp')} Stamp</button><i></i>
          ${btn('rotatePiece','RotateCw','Rotate 30° (R)','rotate-piece')}
          ${btn('removePiece','Trash2','Remove selected piece','erase')}</div>
      </div></div>`
    $('[data-act="undo"]').disabled=!editor.history.length
    $('[data-act="redo"]').disabled=!editor.redo.length
    this.handles=$('.handles')
    this.handles.hidden=true
    this.piece=null
    this.ghost=$('.stamp-ghost')
    this.world.edit(editor.a,editor.s,false,this)
    this.parts=this.world.preview.pieces
    const list=$('#piece')
    list.innerHTML=this.parts.map((part,n)=>{
      const i=lookup(part.cat,editor.a[part.cat][part.i].id)
      return `<option value="${idOf(part)}">${n+1}. ${esc(i.name)}</option>`
    }).join('')||'<option>Empty layout</option>'
    list.disabled=!this.parts.length
    list.onchange=()=>{
      this.choose(this.parts.find(p=>idOf(p)===list.value))
      list.blur()
    }
    this.choose(this.parts.find(p=>idOf(p)===editor.lastPiece)||this.parts.at(-1))
    this.setTool(this.mode)
    // Bind pointer capture to the full-screen layer so a drag may continue
    // outside the tank, including when the cursor leaves the clicked mesh.
    const canvas=this.world.canvas
    canvas.onpointerdown=e=>this.start(e)
    canvas.onpointermove=e=>this.move(e)
    canvas.onpointerup=e=>this.release(e)
    canvas.onpointercancel=canvas.onlostpointercapture=e=>this.cancel(e)
    canvas.onpointerleave=()=>{this.ghost.hidden=true}
    for(const arrow of this.handles.querySelectorAll('button')){
      arrow.onpointerdown=e=>this.start(e,arrow.dataset.axis)
      arrow.onpointermove=e=>this.move(e)
      arrow.onpointerup=e=>this.release(e)
      arrow.onpointercancel=arrow.onlostpointercapture=e=>this.cancel(e)
      arrow.onclick=e=>{if(!e.detail)this.nudge(arrow.dataset.dir)}
    }
  }
  dispose(){
    this.cancel()
    const el=this.world.canvas
    el.onpointerdown=el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=el.onpointerleave=null
    this.world.placementTool=null
  }
  setTool(tool){
    if(this.drag||this.stroke)return
    if(tool==='stamp'&&this.mode!=='stamp'&&this.piece){
      const {cat,i}=this.piece,{id,angle,rock,size}=this.editor.a[cat][i]
      this.brush={cat,id,angle,rock,size}
    }
    const stamping=tool==='stamp'
    if(stamping&&!this.brush)return
    this.mode=tool
    document.body.classList.toggle('stamping',stamping)
    this.ghost.hidden=true
    document.querySelector('.arranging').dataset.tool=tool
    for(const b of document.querySelectorAll('[data-act^="tool:"]')){
      b.setAttribute('aria-pressed',b.dataset.act==='tool:'+tool)
      b.disabled=b.dataset.act==='tool:stamp'?!this.piece&&!this.brush:!this.piece
    }
    $('.erase').disabled=!this.piece||stamping
    $('.rotate-piece').disabled=!this.piece&&!stamping
    this.options()
    if(stamping){
      this.handles.hidden=true
      const {cat,id,angle=0}=this.brush
      const item=lookup(cat,id),count=pieceSlots(this.editor.a,cat)
      const art=preview(cat,item)
      $('.stamp-selection').innerHTML=`<span class="stamp-art">${art}</span><div><small>Stamp · ${count} left · ${Math.round(-angle*180/Math.PI+360)%360}°</small><b>${esc(item.name)}</b></div>`
      this.ghost.innerHTML=art
      this.ghost.style.setProperty('--spin',-angle+'rad')
      $('.tool-hint').innerText=count?'Tap to place a copy or drag to plant a row.':'No slots left. Remove a piece or undo.'
      return
    }
    this.placeHandles()
  }
  point(part){
    return this.editor.a[part.cat][part.i]
  }
  linked(piece){
    if(!piece)return []
    const link=this.point(piece).link
    return link?this.parts.filter(p=>this.point(p).link===link):[piece]
  }
  choose(piece){
    if(this.linking&&piece){
      const all=this.linked(piece)
      if(this.members.includes(piece))this.members=this.members.filter(p=>!all.includes(p))
      else this.members.push(...all)
      piece=this.members.at(-1)
    }else this.members=this.linked(piece)
    this.piece=piece
    if(piece){
      this.editor.lastPiece=idOf(piece)
      $('#piece').value=this.editor.lastPiece
    }else if(this.handles)this.handles.hidden=true
    this.options()
    this.placeHandles()
  }
  options(){
    const count=this.members?.length||0,many=count>1,mode=this.mode
    const el=$('.piece-options')
    const button=(act,i,name,disabled=false)=>`<button data-act="${act}" ${disabled?'disabled':''}>${icon(i,16)} ${name}</button>`
    const item=this.piece&&lookup(this.piece.cat,this.point(this.piece).id)
    $('.member-pins').innerHTML=this.members.filter(p=>p!==this.piece).map(p=>`<i data-pin="${idOf(p)}"></i>`).join('')
    this.pins=this.members.filter(p=>p!==this.piece).map(p=>({p,el:$(`[data-pin="${idOf(p)}"]`)}))
    $('.arranging').classList.toggle('linking',!!this.linking)
    if(this.linking){
      $('.tool-hint').textContent='Tap pieces to add or remove them from the group.'
      el.innerHTML=button('cancelLink','X','Cancel')+button('linkAll','Group','Select all')+button('makeLink','Check','Group ('+count+')',!many)
    }else if(mode==='stamp'){
      el.innerHTML=`<label>Size<input aria-label="Stamp size" id="stampSize" type="range" min="45" max="150" step="5" value="${Math.round((this.brush.size??1)*100)}"><output>${Math.round((this.brush.size??1)*100)}%</output></label>
        <button data-act="varyStamp" aria-pressed="${!!this.vary}">${icon('Shuffle',16)} Vary</button>`
      $('#stampSize').oninput=e=>{
        this.brush.size=Number(e.target.value)/100
        e.target.nextElementSibling.value=e.target.value+'%'
      }
    }else{
      $('.tool-hint').textContent=!count?'Try a starter set to add plants and rocks.':many?count+' linked pieces · Move, rotate or resize together.':mode==='hand'?'Drag a plant or decoration to move it.':'Select a piece, then drag a red or blue arrow.'
      el.innerHTML=button('sets','BookMarked','My sets')+
        (count?button('nameSet','Save','Save set'):'')+
        (count?button(many?'unlink':'link',many?'Ungroup':'Group',many?'Ungroup':'Group',this.parts.length<2):'')+
        (item?.shape==='rock'?button('sculptPiece','Mountain','Sculpt'):'')+
        (count?`<i></i>${btn('sizePiece:smaller','Minus','Shrink selection','size-step',16)}<b>${Math.round((this.point(this.piece).size??1)*100)}%</b>${btn('sizePiece:larger','Plus','Enlarge selection','size-step',16)}`:'')
    }
    $('.erase').setAttribute('aria-label',many?'Remove group':'Remove selected piece')
    $('.erase').title=$('.erase').getAttribute('aria-label')
  }
  linkMode(enter){
    this.linking=enter
    this.mode='hand'
    if(!enter)this.choose(this.piece||this.parts.at(-1))
    this.setTool('hand')
  }
  linkPieces(unlink){
    if(this.members.length<2)return
    const next=structuredClone(this.editor.a),link=nextLink(next)
    for(const {cat,i} of this.members){
      if(unlink)delete next[cat][i].link
      else next[cat][i].link=link
    }
    this.editor.change(next)
  }
  transform(args){
    return transformSet(this.members.map(p=>({...this.point(p),xScale:p.xScale,zScale:p.zScale})),this.editor.model,args)
  }
  applySet(values){
    if(!values)return toast('Move the group away from the rim or make it smaller.','warn')
    const next=structuredClone(this.editor.a)
    for(const [j,{cat,i}] of this.members.entries())Object.assign(next[cat][i],values[j])
    this.editor.change(next)
  }
  shift(part,pos){
    const {mesh,xScale,zScale}=part
    const x=pos.x*xScale,z=pos.z*zScale
    const floor=this.world.preview.floorAt
    mesh.position.y+=floor(x,z)-floor(mesh.position.x,mesh.position.z)
    mesh.position.x=x;mesh.position.z=z
  }
  placeHandles(){
    if(this.mode==='stamp'||!this.piece||!this.handles?.isConnected)return
    const pos=this.piece.mesh.getWorldPosition(new T.Vector3()).project(this.world.overhead)
    this.handles.hidden=false
    const x=(pos.x+1)*innerWidth*.5,y=(1-pos.y)*innerHeight*.5
    this.handles.style.left=x+'px';this.handles.style.top=y+'px'
    this.center={x,y}
    for(const {p,el} of this.pins){
      const at=p.mesh.getWorldPosition(new T.Vector3()).project(this.world.overhead)
      el.style.left=(1+at.x)*innerWidth*.5+'px'
      el.style.top=(1-at.y)*innerHeight*.5+'px'
    }
  }
  hit(e){
    // The center ring is a reliable handle even under a larger plant canopy.
    if(this.piece&&Math.hypot(e.clientX-this.center.x,e.clientY-this.center.y)<(e.pointerType==='touch'?19:12))return this.piece
    this.ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),this.world.overhead)
    const intersect=this.ray.intersectObjects(this.parts.map(p=>p.mesh),false)[0]
    if(intersect)return this.parts.find(p=>p.mesh===intersect.object)
    // Permit grabbing through small gaps between leaves, especially on touchscreens.
    let best=e.pointerType==='touch'?27:17,chosen=null
    for(const part of this.parts){
      const p=part.mesh.getWorldPosition(new T.Vector3()).project(this.world.overhead)
      const dist=Math.hypot((p.x+1)*innerWidth*.5-e.clientX,(1-p.y)*innerHeight*.5-e.clientY)
      if(dist<best){best=dist;chosen=part}
    }
    return chosen
  }
  start(e,axis=null){
    if(e.button!==0||this.drag||this.stroke)return
    if(this.mode==='stamp')return this.beginStroke(e)
    if(!this.parts.length)return
    if(!axis){
      const part=this.hit(e)
      if(!part)return
      this.choose(part)
      if(this.mode==='move'||this.linking)return
    }
    e.preventDefault()
    const {cat,i}=this.piece
    this.drag={axis,x:e.clientX,y:e.clientY,start:this.editor.a[cat][i],pointer:e.pointerId}
    e.currentTarget.setPointerCapture(e.pointerId)
    this.handles.dataset.drag=axis||'both'
  }
  beginStroke(e){
    const {cat,id}=this.brush,a=this.editor.a
    const reason=unavailable(a,this.editor.s,cat,lookup(cat,id),1)||(data.settings.safe&&issue(a,cat,id))
    if(reason)return toast(reason,'warn')
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    this.stroke={pointer:e.pointerId,points:[]}
    this.placeStamp(e)
  }
  placeStamp(e){
    const stroke=this.stroke
    if(stroke&&stroke.pointer!==e.pointerId)return
    const {cat}=this.brush,model=this.editor.model
    const {xScale,zScale}=pieceScale(model,cat)
    const px=this.world.pixelsPerMeter
    const x=(e.clientX-innerWidth/2)/px,z=(e.clientY-innerHeight/2)/px
    const u=x*2/model.width,v=z*2/model.depth
    const outside=model.shape==='cylinder'?Math.hypot(u,v)>1:
      Math.abs(u)>1||Math.abs(v)>1||(model.shape==='bow'&&v>1-.352*u*u)
    const slots=pieceSlots(this.editor.a,cat)
    this.ghost.hidden=outside||!!stroke||!slots
    if(outside)return
    const point=constrain(x/xScale,z/zScale,model)
    const mark=(el,p)=>{
      el.style.left=(innerWidth/2+p.x*xScale*px)+'px'
      el.style.top=(innerHeight/2+p.z*zScale*px)+'px'
    }
    if(!stroke)return mark(this.ghost,point)
    const points=stroke.points
    const last=points.at(-1)
    if(points.length>=slots)return
    // Measure spacing in actual tank units, independent of viewport size.
    const gap=Math.min(model.width*.16,model.depth*.21,model.height*.26)*(cat==='decor'?1.45:1)
    const dist=last?Math.hypot((last.x-point.x)*xScale,(last.z-point.z)*zScale):gap
    const steps=Math.min(slots-points.length,Math.floor(dist/gap))
    for(let j=1;j<=steps;j++){
      const t=j*gap/dist
      const p=last?{x:last.x+(point.x-last.x)*t,z:last.z+(point.z-last.z)*t}:point
      const marker=this.ghost.cloneNode(true)
      marker.hidden=false
      mark(marker,p)
      $('.planting').append(marker)
      points.push(p)
    }
    $('.tool-hint').innerText=points.length+' × '+lookup(cat,this.brush.id).name+' · Release to place'
  }
  move(e){
    if(this.mode==='stamp')return this.placeStamp(e)
    const d=this.drag
    if(!d||e.pointerId!==d.pointer)return
    const {xScale,zScale}=this.piece
    const scale=this.world.pixelsPerMeter
    const x=d.start.x+(e.clientX-d.x)/(scale*xScale)
    const z=d.start.z+(e.clientY-d.y)/(scale*zScale)
    if(this.members.length>1){
      d.group=this.transform({dx:d.axis==='z'?0:(x-d.start.x)*xScale,dz:d.axis==='x'?0:(z-d.start.z)*zScale})
      if(d.group)this.members.forEach((part,i)=>this.shift(part,d.group[i]))
    }else{
      d.pending=withinTank(x,z,d.start,d.axis,this.editor.model)
      this.shift(this.piece,d.pending)
    }
    this.placeHandles()
  }
  cancel(e){
    if(this.stroke&&(!e||e.pointerId===this.stroke.pointer)){
      this.stroke=null
      $('.planting').replaceChildren()
      this.setTool('stamp')
    }
    const d=this.drag
    if(!d||e&&d.pointer!==e.pointerId)return
    this.drag=null
    this.members.forEach(p=>this.shift(p,this.point(p)))
    delete this.handles.dataset.drag
    this.placeHandles()
  }
  release(e){
    if(this.stroke?.pointer===e.pointerId){
      const {points}=this.stroke
      this.stroke=null
      if(!points.length)return this.setTool('stamp')
      const next=structuredClone(this.editor.a)
      const {cat,id,angle=0,rock,size}=this.brush
      for(const point of points){
        const piece={id,angle,...point}
        if(rock)piece.rock=structuredClone(rock)
        if(size)piece.size=size
        if(this.vary){
          piece.size=Math.min(1.5,Math.max(.45,Math.round((size||1)*(81+36*Math.random()))/100))
          piece.angle+=Math.random()*Math.PI*2
        }
        next[cat].push(piece)
      }
      this.editor.change(next,cat+'-'+(next[cat].length-1))
      return
    }
    const d=this.drag
    if(!d||d.pointer!==e.pointerId)return
    this.drag=null
    delete this.handles.dataset.drag
    if(d.group)return this.applySet(d.group)
    if(d.pending&&(d.pending.x!==d.start.x||d.pending.z!==d.start.z))this.commit(d.pending)
  }
  commit(p){
    const next=structuredClone(this.editor.a)
    Object.assign(next[this.piece.cat][this.piece.i],p)
    this.editor.change(next)
  }
  nudge(dir,big=false){
    if(!this.piece||this.mode==='stamp'||this.drag||this.linking)return
    const p=this.editor.a[this.piece.cat][this.piece.i]
    const step=big?.09:.018
    const dx=dir==='left'?-step:dir==='right'?step:0
    const dz=dir==='up'?-step:dir==='down'?step:0
    if(this.members.length>1)return this.applySet(this.transform({dx:dx*this.piece.xScale,dz:dz*this.piece.zScale}))
    this.commit(withinTank(p.x+dx,p.z+dz,p,dx?'x':'z',this.editor.model))
  }
  action(act,arg){
    if(this.drag||this.stroke)return
    if(this.linking){
      if(act==='cancelLink')return this.linkMode(false)
      if(act==='makeLink')return this.linkPieces(false)
      if(act==='linkAll'){
        this.members=[...this.parts]
        this.piece=this.members.at(-1)
        this.options()
        this.placeHandles()
      }
      if(act!=='exitLayout')return
    }
    if(act==='sets')return library(this)
    if(act==='nameSet')return nameSet(this)
    if(act==='saveSet')return saveSet(this)
    if(act==='forgetSet'||act==='deleteSet')return forgetSet(this,+arg,act==='deleteSet')
    if(act==='placeSet')return insertSet(this,+arg)
    if(act==='link')return this.linkMode(true)
    if(act==='unlink')return this.linkPieces(true)
    if(act==='sculptPiece')return this.editor.rock(this.piece.i)
    if(act==='sizePiece'){
      const sizes=this.members.map(p=>this.point(p).size??1)
      const zoom=arg==='larger'?Math.min(1.1,1.5/Math.max(...sizes)):Math.max(1/1.1,.45/Math.min(...sizes))
      if(Math.abs(zoom-1)<.0001)return toast('This selection is at its size limit.','warn')
      return this.applySet(this.transform({zoom}))
    }
    if(act==='varyStamp'){
      this.vary=!this.vary
      this.options()
      return
    }
    if(act==='tool')this.setTool(arg)
    if(act==='rotatePiece'&&!this.drag&&!this.stroke){
      const rotation=arg==='reverse'?Math.PI/6:-Math.PI/6
      const rotate=p=>((p.angle||0)+rotation)%(Math.PI*2)
      if(this.mode==='stamp'){
        this.brush.angle=rotate(this.brush)
        this.setTool('stamp')
      }else if(this.members.length>1)this.applySet(this.transform({turn:rotation}))
      else if(this.piece)this.commit({angle:rotate(this.editor.a[this.piece.cat][this.piece.i])})
    }
    if(act==='exitLayout'){
      this.dispose()
      document.body.classList.remove('stamping')
      const editor=this.editor
      editor.layout=null
      editor.open(editor.inspect,true)
    }
    if(act==='removePiece'&&this.piece&&this.mode!=='stamp'){
      const next=structuredClone(this.editor.a)
      for(const {cat,i} of [...this.members].sort((a,b)=>b.i-a.i))next[cat].splice(i,1)
      this.editor.change(next)
    }
  }
  keydown(e){
    if(e.key==='Escape')return this.drag||this.stroke?this.cancel():this.linking?this.linkMode(false):this.action('exitLayout')
    if(this.linking)return
    if(e.target.tagName==='SELECT')return
    if(e.code==='KeyH')this.setTool('hand')
    if(e.code==='KeyM')this.setTool('move')
    if(e.code==='KeyS'&&!e.ctrlKey&&!e.metaKey)this.setTool('stamp')
    if(e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey)this.action('rotatePiece',e.shiftKey?'reverse':'')
    if(e.key==='Delete')this.action('removePiece')
    if(e.key.startsWith('Arrow')){e.preventDefault();this.nudge(e.key.slice(5).toLowerCase(),e.shiftKey)}
  }
}
