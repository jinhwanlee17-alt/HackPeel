import { maxSprings,clearAir,springStroke,airPattern } from './bubble-trails.js'
import { $,icon,btn,clamp } from './shared.js'
import { terrainPresets,makeTerrain,terrainAt,terrainHeight,applyBrush,clearLayer } from './terrain.js'

const brushes=[
  ['raise','ArrowBigUp','Raise','Tap for a mound, hold to build a hill, or drag to make a ridge.'],
  ['lower','ArrowBigDown','Lower','Carve a valley or hollow out a resting spot.'],
  ['smooth','Waves','Smooth','Brush across sharp edges to soften the slope.'],
  ['level','ArrowDownToLine','Level','Start at the height you want, then drag to spread it.'],
  ['paint','Paintbrush','Paint','Paint sand trails through ground cover. Use full strength for clear paths.'],
  ['erase','Eraser','Erase','Reveal the base and ground cover beneath painted patches.']
]
const palette=[['Ivory','#fff0cf'],['Dune','#dcad73'],['Copper','#bd6a4b'],['Rose','#e19a96'],['Sage','#7c9261'],['Jade','#517b78'],['Slate','#576278'],['Onyx','#2c2629']]
const views=[['top','Layers','Top'],['angle','Box','Angle'],['orbit','Orbit','Preview']]
const relief=new Map()

// Each little preview is shaded from the same heights and sand as the preset.
function thumbnail(id){
  if(relief.has(id))return relief.get(id)
  const t=makeTerrain(id),img=document.createElement('canvas')
  const w=img.width=144,h=img.height=62,c=img.getContext('2d')
  const pixels=c.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=2*x/w-1,v=2*y/h-1
    const {color,height}=terrainAt(t,u,v)
    const light=clamp(1.05+4.7*(height-terrainAt(t,u-.04,v-.064).height)+.23*height+.042*Math.sin(x*77+y*63),.56,1.48)
    const hex=parseInt(color.slice(1),16)
    const off=(y*w+x)*4
    for(let k=0;k<3;k++)pixels.data[off+k]=((hex>>((2-k)*8))&255)*light
    pixels.data[off+3]=255
  }
  c.putImageData(pixels,0,0)
  const url=img.toDataURL()
  relief.set(id,url)
  return url
}
class BedEditor {
  constructor(editor,field){
    this.field=field
    this.editor=editor
    this.world=editor.world
    this.canvas=this.world.canvas
    this.terrainEdit=this.previewOnly=true
    this.draft=editor.a[field]||(field==='air'?clearAir:null)
    this.past=[];this.future=[]
    this.mode='raise'
    this.color=palette[0][1]
    this.radius=.32
    this.strength=.62
    this.scroll=$('.catalog').scrollTop
    const {tilt,azimuth,zoom}=this.world
    this.camera={tilt,azimuth,zoom}
    const {width,depth}=editor.model
    this.aspect=width/depth
    this.unit=Math.min(width,depth)/2
  }
  paint(){
    $('.edit-top').innerHTML=`<div class="bed-views glass">${views.map(([key,s,label])=>`<button data-act="bedView:${key}">${icon(s,17)} ${label}</button>`).join('')}</div>
      <div class="controls">${btn('bedPieces','Eye','Hide plants and decor','glass circle bed-pieces')}${btn('undo','Undo2','Undo stroke')}${btn('redo','Redo2','Redo stroke')}</div>`
    $('.edit-bottom').innerHTML=`<div class="bed-help glass"></div>`
    $('#library').innerHTML=this.panel()
    this.setup()
    this.rings=['first','twin'].map(name=>{
      const el=document.createElement('div')
      el.className='bed-ring '+name
      el.hidden=true
      $('.workbench').append(el)
      return el
    })
  }
  sync(){
    if(this.viewMode==='orbit')$('.bed-help').textContent='Drag to look around. Select Top or Angle to keep drawing.'
    const active=(group,id)=>{
      for(const el of document.querySelectorAll(`[data-act^="${group}:"]`))el.setAttribute('aria-pressed',el.dataset.act===group+':'+id)
    }
    const pieces=this.world.preview.pieces,button=$('.bed-pieces')
    button.hidden=this.viewMode==='orbit'||!pieces.length
    if(!button.hidden){
      button.setAttribute('aria-pressed',!!this.hidden)
      button.innerHTML=icon(this.hidden?'EyeOff':'Eye')
      button.setAttribute('aria-label',button.title=(this.hidden?'Show':'Hide')+' plants and decor')
      for(const {mesh} of pieces)mesh.visible=!this.hidden
    }
    active('brush',this.mode)
    active('bedView',this.viewMode)
    $('[data-act=undo]').disabled=!this.past.length
    $('[data-act=redo]').disabled=!this.future.length
    return active
  }
  view(mode){
    this.hide()
    const wasOrbit=this.viewMode==='orbit'
    this.viewMode=mode
    const orbit=mode==='orbit',c=this.canvas
    this.slant=mode==='angle'?.49:0
    if(orbit||wasOrbit||!this.world.placementTool){
      if(orbit)Object.assign(this.world,{...this.camera,zoom:1,tilt:this.editor.pond?.84:.33})
      this.rebuild()
    }else this.world.fixCamera(0)
    c.classList.toggle('sculpting',!orbit)
    c.onpointermove=orbit?null:e=>this.move(e)
    c.onpointerdown=orbit?null:e=>this.down(e)
    c.onpointerup=orbit?null:e=>this.end(e)
    c.onlostpointercapture=c.onpointercancel=orbit?null:e=>this.end(e,true)
    c.onpointerleave=orbit?null:()=>{if(!this.stroke)this.hide()}
    this.sync()
  }
  rebuild(){
    this.world.edit({...this.editor.a,[this.field]:this.draft},this.editor.s,false,this.viewMode==='orbit'?null:this)
  }
  render(){
    if(this.viewMode==='orbit')this.rebuild()
    else this.world.preview.updateTerrain(this.draft)
  }
  hide(){for(const r of this.rings)r.hidden=true}
  // In the oblique view, intersect a ray against the relief as it was
  // when the stroke began. A rising hill mustn't push a held brush away.
  locate(e){
    const rect=this.canvas.getBoundingClientRect()
    const px=this.world.pixelsPerMeter
    const {width:w,depth:d,height:h,shape}=this.editor.model
    const u=2*(e.clientX-rect.left-rect.width*.5)/(w*px)
    if(Math.abs(u)>1)return null
    const front=shape==='cylinder'?Math.sqrt(1-u*u):shape==='bow'?1-.352*u*u:1
    const back=shape==='cylinder'?-front:-1
    const y=(e.clientY-rect.top-rect.height*.5)/px
    const sin=Math.sin(this.slant),cos=Math.cos(this.slant)
    const mid=this.editor.pond?.55:.42
    const surface=this.airEdit?this.editor.a.terrain:this.stroke?this.stroke.start:this.draft
    const row=v=>((v*d*.5)*cos-(.069-.0145*v+terrainHeight(surface,u,v)-mid)*h*sin)
    if(!sin){
      const v=2*y/d
      return v>=back&&v<=front?{u,v}:null
    }
    if(y>row(front)+.006*d)return null
    let high=front
    for(let i=1;i<=60;i++){
      let low=front+(back-front)*i/60
      if(y>=row(low)){
        for(let j=0;j<6;j++){
          const v=(low+high)*.5
          if(row(v)>y)high=v
          else low=v
        }
        return {u,v:(low+high)*.5}
      }
      high=low
    }
    return null
  }
  showCursor(point){
    if(!point)return this.hide()
    const {width:w,depth:d,height:h}=this.editor.model
    const px=this.world.pixelsPerMeter,r=this.radius*this.unit*px
    const cos=Math.cos(this.slant),sin=Math.sin(this.slant)
    const {u,v}=point
    for(const [i,el] of this.rings.entries()){
      el.hidden=i===1&&!this.mirror
      if(el.hidden)continue
      const a=i?-u:u
      const y=(.069-.0145*v+terrainHeight(this.airEdit?this.editor.a.terrain:this.draft,a,v)-(this.editor.pond?.55:.42))*h
      Object.assign(el.style,{
        left:(this.canvas.clientWidth*.5+a*w*.5*px)+'px',
        top:(this.canvas.clientHeight*.5+(v*d*.5*cos-y*sin)*px)+'px',
        width:2*r+'px',height:2*r*cos+'px',
        background:this.mode==='paint'?this.color+'44':'#ffffff1a'
      })
    }
  }
  down(e){
    if(this.stroke||e.button!==0)return
    const p=this.locate(e)
    if(!p)return
    e.preventDefault()
    this.canvas.setPointerCapture(e.pointerId)
    this.stroke={id:e.pointerId,start:this.draft,level:this.airEdit?0:terrainHeight(this.draft,p.u,p.v),last:p,time:performance.now()}
    this.dab(p)
    const frame=time=>{
      const s=this.stroke
      if(!s)return
      if(!this.airEdit&&s.last&&time-s.time>105){
        this.dab(s.last)
        s.time=time
      }
      if(this.pending){
        this.render()
        this.pending=false
        this.showCursor(s.last)
      }
      this.frame=requestAnimationFrame(frame)
    }
    this.frame=requestAnimationFrame(frame)
  }
  move(e){
    const s=this.stroke
    if(s&&s.id!==e.pointerId)return
    const p=this.locate(e)
    this.showCursor(p)
    if(!s)return
    if(!p){s.last=null;return}
    if(!s.last){this.dab(p);s.last=p;return}
    const a=s.last
    const dx=p.u-a.u,dz=p.v-a.v
    const length=Math.hypot(dx*Math.max(1,this.aspect),dz*Math.max(1,1/this.aspect))
    const n=Math.floor(length/(this.radius*.25))
    if(!n)return
    for(let i=1;i<=n;i++)this.dab({u:a.u+dx*i/n,v:a.v+dz*i/n})
    s.last=p
    s.time=performance.now()
  }
  end(e,cancel=false){
    const s=this.stroke
    if(!s||e&&s.id!==e.pointerId)return
    cancelAnimationFrame(this.frame)
    this.stroke=null
    if(this.canvas.hasPointerCapture(s.id))this.canvas.releasePointerCapture(s.id)
    if(cancel)this.draft=s.start
    else this.remember(s.start)
    if(this.pending||cancel)this.render()
    this.pending=false
    this.hide()
    this.sync()
  }
  remember(previous,force=false){
    if(!force&&previous===this.draft)return
    this.past.push(previous)
    if(this.past.length>50)this.past.shift()
    this.future=[]
  }
  action(act,arg){
    if(this.stroke)return
    if(act==='applyBed'||act==='cancelBed')return this.finish(act==='applyBed')
    if(act==='bedView')return this.view(arg)
    if(act==='brush'||act==='sand'){
      this.mode=act==='sand'?'paint':arg
      if(act==='sand')this.color=arg
      if(this.viewMode==='orbit')this.view('angle')
    }
    if(act==='bedPieces')this.hidden=!this.hidden
    if(act==='symmetry')this.mirror=!this.mirror
    if(act==='preset'||act==='clearBed'){
      const old=this.draft
      this.draft=act==='preset'?makeTerrain(arg):clearLayer(old,arg)
      this.remember(old)
      this.render()
    }
    if(act==='undo'||act==='redo'){
      const [from,to]=act==='undo'?[this.past,this.future]:[this.future,this.past]
      if(!from.length)return
      to.push(this.draft)
      this.draft=from.pop()
      this.render()
    }
    this.sync()
  }
  keydown(e){
    if(e.key==='Escape')return this.stroke?this.end(null,true):this.finish(false)
    if((e.metaKey||e.ctrlKey)&&['z','y'].includes(e.key.toLowerCase())){
      e.preventDefault()
      this.action(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo')
    }
  }
  finish(apply){
    const {canvas:c,editor}=this
    this.end(null,true)
    c.onpointerdown=c.onpointermove=c.onpointerup=c.onpointerleave=c.onpointercancel=c.onlostpointercapture=null
    c.classList.remove('sculpting')
    editor.studio=null
    for(const r of this.rings)r.remove()
    Object.assign(this.world,this.camera)
    if(this.airEdit&&!this.draft.points.length)this.draft=null
    if(apply&&JSON.stringify(editor.a[this.field]||null)!==JSON.stringify(this.draft)){
      const next={...editor.a}
      if(this.draft)next[this.field]=this.draft
      else delete next[this.field]
      editor.change(next)
    }else{
      this.world.edit(editor.a,editor.s)
      editor.refresh()
    }
    $('.catalog').scrollTop=this.scroll
  }
}

export class TerrainEditor extends BedEditor {
  constructor(editor){
    super(editor,'terrain')
    this.paint()
    this.view('angle')
  }
  panel(){
    const range=(id,label,min,max,value)=>`<label class="brush-setting">${label}<output id="${id}Out"></output>
      <input type="range" min="${min}" max="${max}" id="${id}" value="${value}"></label>`
    return `<section class="ground earthwork">
      <header><h3>Sculpt terrain</h3>${btn('cancelBed','X','Cancel terrain changes','ghost circle')}</header>
      <div class="ground-options">
        <div class="earth-tools">${brushes.map(([mode,i,label,hint])=>`<button data-act="brush:${mode}" title="${hint}">${icon(i,21)}${label}</button>`).join('')}</div>
        <div class="sand-colors" hidden>${palette.map(([name,col])=>`<button title="${name}" aria-label="${name} sand" data-act="sand:${col}" style="background-color:${col}"></button>`).join('')}
          <label title="Custom sand color">${icon('Palette',19)}<input type="color" aria-label="Custom sand color" id="sandPicker" value="${this.color}"></label>
        </div>
        <div class="brush-ranges">${range('radius','Brush size',9,80,32)}${range('strength','Strength',10,100,62)}</div>
        <button class="bed-symmetry light" data-act="symmetry" aria-pressed="false">${icon('FlipHorizontal2',17)} Mirror strokes <span>Off</span></button>
        <section><h4>Landscapes</h4><div class="bed-recipes">${terrainPresets.filter(p=>p.id!=='reset').map(p=>`<button title="${p.description}" data-act="preset:${p.id}">
          <img src="${thumbnail(p.id)}" alt="">${p.name}</button>`).join('')}</div></section>
        <div class="bed-clear"><button class="light" data-act="clearBed:height">Flatten</button><button class="light" data-act="clearBed:paint">Clear paint</button><button class="light" data-act="preset:reset">Reset all</button></div>
      </div>
      <footer><button class="light" data-act="cancelBed">Cancel</button>
        <button data-act="applyBed" class="primary">${icon('Check',17)} Apply terrain</button></footer>
    </section>`
  }
  setup(){
    for(const id of ['radius','strength'])$('#'+id).oninput=e=>{
      this[id]=Number(e.target.value)/100
      this.sync()
    }
    $('#sandPicker').oninput=e=>this.action('sand',e.target.value)
  }
  sync(){
    const active=super.sync()
    const painting=this.mode==='paint'
    $('.sand-colors').hidden=!painting
    $('#radiusOut').value=Math.round(this.radius*this.unit*2000)/10+' cm'
    $('#strengthOut').value=Math.round(100*this.strength)+'%'
    $('#sandPicker').value=this.color
    const top=this.viewMode!=='orbit'
    $('.bed-help').textContent=top?brushes.find(([mode])=>mode===this.mode)[3]:'Drag to look around. Select Top or Angle to keep sculpting.'
    $('.bed-symmetry span').textContent=this.mirror?'On':'Off'
    $('.bed-symmetry').setAttribute('aria-pressed',!!this.mirror)
    active('sand',this.color)
    active('preset',this.draft?.preset)
  }
  dab(p){
    const {u,v}=p
    const {mode,radius,strength,color,aspect}=this
    const opts={mode,radius,strength,color,aspect,level:this.stroke.level}
    this.draft=applyBrush(this.draft,u,v,opts)
    if(this.mirror&&Math.abs(u)>.004)this.draft=applyBrush(this.draft,-u,v,opts)
    this.pending=true
  }
}

export class AirEditor extends BedEditor {
  constructor(editor){
    super(editor,'air')
    this.airEdit=true
    this.mode='draw'
    this.radius=.12
    this.paint()
    this.view('angle')
  }
  panel(){
    const patterns=[['wall','Air curtain'],['arc','Crescent'],['rings','Ring'],['twins','Twin springs']]
    const controls=[['flow','Bubbles per spring',1,10,1],['size','Bubble size',45,180,5]]
    return `<section class="ground air-work">
      <header><h3>Bubble trails</h3>${btn('cancelBed','X','Cancel bubble changes','ghost circle')}</header>
      <div class="ground-options">
        <div class="ground-tabs">${[['draw','Droplets','Draw'],['erase','Eraser','Erase']].map(([id,i,name])=>`<button data-act="brush:${id}">${icon(i,17)} ${name}</button>`).join('')}</div>
        <div class="air-readout"><b id="springs"></b><button data-act="clearAir" class="light">${icon('Trash2',15)} Clear all</button></div>
        <div><h4>Patterns</h4>
          <div class="air-patterns">${patterns.map(([id,label])=>{
            const points=airPattern(id,this.editor.model)
            return `<button class="light" data-act="foam:${id}"><svg viewBox="0 0 96 54" aria-hidden="true">${points.map(([u,v])=>`<circle cx="${48+u*43}" cy="${28+v*24}" r="1.9"/>`).join('')}</svg>${label}</button>`
          }).join('')}</div>
        </div>
        <div class="air-settings">${controls.map(([id,label,min,max,step])=>`<label class="brush-setting">${label}<output id="${id}Out"></output>
          <input type="range" id="${id}" min="${min}" max="${max}" step="${step}"></label>`).join('')}</div>
        <div class="air-tones"><h4>Shimmer</h4><div class="sand-colors">
        ${[['Clear','#cef4ff'],['Pearl','#ffffe8'],['Aqua','#43efd7'],['Amber','#ffb548'],['Rose','#ff97ad'],['Violet','#b491ff'],['Lagoon','#50a1ff']].map(([name,col])=>`<button style="background-color:${col}" title="${name}" aria-label="${name}" data-act="tone:${col}"></button>`).join('')}
        <label>${icon('Palette',18)}<input id="airColor" type="color" aria-label="Custom shimmer"></label></div></div>
        <p class="cover-explain">Each dot sends bubbles up from the bed. Drag to draw a trail or choose a pattern to replace it. Your filter still handles water quality.</p>
      </div>
      <footer><button class="light" data-act="cancelBed">Cancel</button>
        <button data-act="applyBed" class="primary">${icon('Check',17)} Apply bubbles</button></footer>
    </section>`
  }
  setup(){
    for(const [id,key] of [['flow','flow'],['size','size'],['airColor','color']]){
      const input=$('#'+id)
      input.oninput=()=>{
        if(this.slider!==input)this.remember(this.draft,true)
        this.slider=input
        this.draft={...this.draft,[key]:key==='color'?input.value:Number(input.value)}
        this.render()
        this.sync()
      }
      input.onchange=()=>{this.slider=null}
    }
  }
  sync(){
    super.sync()
    const {color,size,flow,points}=this.draft
    $('#springs').textContent=points.length+' / '+maxSprings+' springs'
    $('#size').value=size
    $('#sizeOut').value=size+'%'
    $('#flow').value=flow
    $('#flowOut').value=flow
    $('#airColor').value=color
    for(const b of document.querySelectorAll('[data-act^="tone:"]'))b.setAttribute('aria-pressed',b.dataset.act==='tone:'+color)
    if(this.viewMode!=='orbit')$('.bed-help').textContent=this.mode==='erase'?'Brush over the springs you want to remove.':points.length>=maxSprings?'Erase a few springs to make room for new ones.':'Tap for one spring or drag to draw a curtain of bubbles.'
  }
  render(){
    if(this.world.preview.setAir)this.world.preview.setAir(this.draft)
    else this.rebuild()
    if(this.stroke)$('#springs').textContent=this.draft.points.length+' / '+maxSprings+' springs'
  }
  dab({u,v}){
    const next=springStroke(this.draft,u,v,this.editor.model,this.mode==='erase')
    if(next!==this.draft)this.pending=true
    this.draft=next
  }
  action(act,arg){
    if(this.stroke)return
    if(act==='brush')this.radius=arg==='erase'?.235:.12
    if(['foam','tone','clearAir'].includes(act)){
      this.remember(this.draft,true)
      this.draft=act==='tone'?{...this.draft,color:arg}:{...this.draft,points:act==='foam'?airPattern(arg,this.editor.model):[]}
      this.render()
      this.sync()
    }else super.action(act,arg)
  }
}
