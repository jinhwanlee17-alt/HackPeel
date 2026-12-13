import * as catalog from './catalog.js'
import {lookup,issue,assess} from './catalog.js'
import {icon,btn,$,data,save,clamp,esc,countFish,toast,dismissNotice,dimensions,pct} from './shared.js'
import {wellbeing} from './life.js'
import {preview} from './previews.js'
import {fields,habitat,blank,starter,unavailable,position,constrain,pieceSlots} from './design.js'
import {quantityPicker} from './quantity-picker.js'
import './builder.css'
import {TerrainEditor,AirEditor} from './terrain-editor.js'
import {MoodEditor} from './mood-editor.js'
import {rockPreset} from './rock.js'
import {openRockEditor} from './rock-editor.js'
import './creative.css'
import {Arrangement} from './arrangement.js'
import {CoverEditor,coverButton} from './ground-cover.js'
import {careSuggestions,maxSafeAdd,schoolShortfall} from './care-tools.js'

const sections={
  tanks:['Tanks','Box'],substrates:['Base','Layers'],plants:['Plants','Sprout'],decor:['Decor','Shell'],
  filters:['Filters','Filter'],lights:['Lights','Lamp'],fish:['Fish','Fish']
}
const title={substrates:'Substrates',plants:'Plants & corals',fish:'Fish & invertebrates'}
const copy=a=>structuredClone(a)
const current=(a,cat,id)=>cat==='fish'?a.fish[id]||0:fields[cat]?Number(a[fields[cat]]===id):a[cat].filter(p=>p.id===id).length
const counter=(action,n)=>`<div class="counter">${btn(action+':down','Minus','Decrease','light circle',16)}<b>${n}</b>${btn(action+':up','Plus','Increase','light circle',16)}</div>`
function subtitle(cat,i){
  switch(cat){
    case 'fish':return i.minGallons+' gal+ · '+i.size+' cm'
    case 'tanks':return i.gallons+' gal · '+dimensions(i)
    case 'lights':return ['','Low','Medium','High'][i.intensity]+' light'
    case 'filters':return 'Up to '+i.capacity+' gal'
    case 'plants':return habitat(i.water)
    default:return i.group
  }
}
const label=i=>i.name.replaceAll('&','&amp;')
const pic=(cat,i)=>`<div class="picture">${preview(cat,i)}</div>`
const feedback=(reason)=>reason?`<p class="problem">${icon('AlertTriangle',17)} ${reason}</p>`:''
const starred=(cat,id)=>!!data.favorites?.[cat+'/'+id]
function star(cat,i){
  const active=starred(cat,i.id)
  const text=(active?'Unfavorite ':'Favorite ')+i.name
  return `<button class="star" data-act="star:${i.id}" aria-pressed="${active}" aria-label="${esc(text)}" title="${esc(text)}">${icon('Star',16)}</button>`
}
const workshop={
  substrates:['terrain','Mountain','Sculpt terrain','Shape hills, carve valleys and paint paths'],
  decor:['rock','Shapes','Sculpt a rock','Carve your own stone in 3D'],
  filters:['air','Droplets','Bubble trails','Draw a bubbling spring or a curtain of air'],
  lights:['mood','Palette','Mood lighting','Mix water and light colors']
}
function workshopButton(cat){
  const [act,symbol,name,hint]=workshop[cat]
  return `<button class="cover-link studio-link studio-${cat}" data-act="${act}">${icon(symbol,23)}
    <span><b>${name}</b><small>${hint}</small></span>${icon('ChevronRight',18)}</button>`
}
const limit=(a)=>Math.max(0,Math.min(100,a))

export class Builder{
  constructor(context){
    Object.assign(this,context)
    this.a=copy(this.home.tanks[this.key]||blank(this.s))
    this.pond=!!this.s.pond
    this.cat=this.pond?'fish':'tanks'
    this.history=[];this.redo=[]
    this.search='';this.group='';this.fitsOnly=false
    this.batch=24
    this.savedOnly=false
    this.browsing={}
  }
  get model(){return lookup('tanks',this.a.tank)}
  get name(){return this.a.name||this.s.name}
  open(inspect=false,preserveView=false){
    this.inspect=inspect
    this.app.close()
    document.body.dataset.mode=inspect?'inspect':'edit'
    $('#ui').innerHTML=`<section class="workbench noclick"><div class="edit-top noclick"></div>
      <div class="edit-bottom noclick"></div></section>${inspect?'':'<aside id="library"></aside>'}`
    this.world.edit(this.a,this.s,!preserveView)
    this.refresh()
  }
  refresh(){
    if(this.studio)return this.studio.paint()
    if(this.layout)return this.layout.refresh()
    if(this.world.track)return this.showWatch()
    const a=this.a,t=this.model
    const report=assess(a)
    const warning=report.issues[0]||report.advice[0]
    $('.edit-top').innerHTML=`<button class="glass build-title" data-act="rename"><span><small>${t.gallons} gal · ${habitat(a.water)} · ${a.temp} °C</small><b>${esc(this.name)}</b></span>${icon('Pencil',16)}</button>
    <div class="controls">
    ${!this.inspect?btn('undo','Undo2','Undo')+btn('redo','Redo2','Redo')+btn('settings','Settings','Settings'):''}
    <button data-act="finish" class="coral finish">${icon('Check',19)} Done</button></div>`
    $('.edit-bottom').innerHTML=`<div class="view-tools">
       ${btn('minus','Minus','Zoom out')}${btn('resetView','Orbit','Reset view')}${btn('plus','Plus','Zoom in')}
       <span class="drag-hint">Drag to rotate</span>
    </div>
    ${warning?`<button class="care-note ${report.issues.length?'urgent':''}" data-act="care">${icon(report.issues.length?'AlertTriangle':'Info',17)} ${esc(warning)}</button>`:''}
    <div class="edit-tools">
      <button data-act="care" class="glass health">${icon('Fish',21)} ${countFish(a)} <i></i> ${icon('HeartPulse',20)} ${wellbeing(a)}% <i></i><span>Stock ${pct(report.load)}</span></button>
      ${this.inspect?`${countFish(a)?`<button class="glass watch" data-act="watch">${icon('Camera',19)} Watch fish</button>`:''}
       <button class="primary" data-act="backEdit">${icon('Pencil',18)} Edit</button>`:
       `${btn('inspect','Eye','Full view')}
        <button class="glass arrange" data-act="layout">${icon('Move',18)}<span>Arrange</span></button>
        <button class="glass quick" data-act="quick">${icon('Sparkles',18)} Quick start</button>`}
    </div>`
    if(this.inspect)return
    $('[data-act="undo"]').disabled=!this.history.length
    $('[data-act="redo"]').disabled=!this.redo.length
    this.library(true)
  }
  showWatch(){
    const {id,index}=this.world.track
    const options=Object.entries(this.a.fish).map(([key,count])=>
      `<option value="${key}" ${key===id?'selected':''}>${label(lookup('fish',key))}${count>1?' × '+count:''}</option>`).join('')
    $('.edit-top').innerHTML=`<div class="selection glass">${icon('Camera')}
      <label>Watching · ${esc(this.name)}<select aria-label="Watch a species" id="watch">${options}</select></label>${icon('ChevronDown',18)}</div>
      <button class="glass" data-act="stopWatch">${icon('ArrowLeft',18)} Full view</button>`
    $('#watch').onchange=e=>this.watch(e.target.value)
    const count=this.a.fish[id]
    $('.edit-bottom').innerHTML=`<div class="watch-tools glass">
      ${count>1?`${btn('individual:prev','ChevronLeft','Previous fish','circle')}<b>${index+1} / ${count}</b>${btn('individual:next','ChevronRight','Next fish','circle')}<i></i>`:''}
      ${btn('minus','Minus','Zoom out','circle')}${btn('resetWatch','Orbit','Reset fish view','circle')}${btn('plus','Plus','Zoom in','circle')}</div>`
  }
  watch(id,index=0){
    this.world.follow(id,index)
    this.showWatch()
  }
  switchTab(cat){
    const {group,search,batch,fitsOnly,savedOnly}=this
    this.browsing[this.cat]={group,search,batch,fitsOnly,savedOnly,top:$('.catalog').scrollTop}
    this.cat=cat
    const prior=this.browsing[cat]
    Object.assign(this,prior||{group:'',search:'',batch:24,fitsOnly:false,savedOnly:false})
    this.library()
    $('.catalog').scrollTop=prior?.top||0
  }
  library(restore=false){
    const cat=this.cat,a=this.a,root=$('#library')
    const scroll=restore?$('.catalog')?.scrollTop||0:0
    const choices=catalog[cat].filter(i=>{
      if(cat==='tanks')return i.id!=='pond'
      if(['filters','lights'].includes(cat))return (i.shape==='pond')===this.pond
      return true
    })
    this.items=choices
    const groups=[...new Set(choices.map(i=>i.group))]
    root.innerHTML=`
    <div class="tabs">${Object.entries(sections).filter(([k])=>!this.pond||k!=='tanks').map(([k,[name,symbol]])=>
      `<button data-act="tab:${k}" class="${k===cat?'on':''}">${icon(symbol,21)}${name}</button>`).join('')}</div>
    <div class="lib-top">
      <div class="lib-head"><h3>${title[cat]||sections[cat][0]}</h3>
      ${btn('settings',data.settings.safe?'ShieldCheck':'ShieldOff','Safety barriers '+(data.settings.safe?'on':'off'),data.settings.safe?'ghost safe':'danger safe',20)}</div>
      <div class="water"><div>${['fresh','salt'].map(w=>`<button class="${a.water===w?'on':''}" data-act="water:${w}" ${this.pond&&w==='salt'?'disabled':''}>${icon(w==='fresh'?'Droplets':'Waves',15)}${habitat(w)}</button>`).join('')}</div>
      <button data-act="temp">${icon('Thermometer',15)}${a.temp} °C</button></div>
      <label class="query">${icon('Search',18)}<input type="search" id="search" placeholder="Search ${(title[cat]||sections[cat][0]).toLowerCase()}…" aria-label="Search ${sections[cat][0].toLowerCase()}" autocomplete="off" value="${esc(this.search)}"></label>
      <div class="filters">
        <select aria-label="Category" id="group"><option value="">All groups</option>${groups.map(g=>`<option ${this.group===g?'selected':''}>${g}</option>`).join('')}</select>
        <button data-act="compatible" class="${this.fitsOnly?'primary':'light'}" aria-pressed="${this.fitsOnly}">${icon('CircleCheck',15)} Fits</button>
        <button data-act="favorites" class="favorites ${this.savedOnly?'primary':'light'}" title="Favorites only" aria-label="Favorites only" aria-pressed="${this.savedOnly}">${icon('Star',16)}</button>
        <small id="results"></small>
      </div>
      ${cat==='tanks'?`<small class="fitline">${icon('MapPin',15)} ${this.s.name} · ${dimensions(this.s)}${this.s.floor?' · Stand included':''}</small>`:''}
    </div>
    <div class="catalog"></div>
    <button class="inventory" data-act="care">${icon('List',19)} In this ${this.pond?'pond':'tank'} <small>${countFish(a)} resident${countFish(a)===1?'':'s'} · ${a.cover&&!a.decor.length&&!a.plants.length?'Ground cover':(a.plants.length+a.decor.length)+' piece'+(a.plants.length+a.decor.length===1?'':'s')}</small>${icon('ChevronRight',17)}</button>`
    $('#search').oninput=e=>{this.search=e.target.value;this.batch=24;this.cards()}
    $('#group').onchange=e=>{this.group=e.target.value;this.batch=24;this.cards()}
    this.cards()
    $('.catalog').scrollTop=scroll
  }
  cards(){
    const a=this.a,cat=this.cat,q=this.search.trim().toLowerCase()
    const promote=!this.group&&!this.savedOnly&&!q
    const results=[]
    for(const i of this.items){
      if(i.id==='custom-rock'&&promote)continue
      if(this.savedOnly&&!starred(cat,i.id))continue
      if(this.group&&i.group!==this.group)continue
      const text=[i.name,i.group,i.shape,i.description,i.water&&habitat(i.water),i.gallons,subtitle(cat,i)].join(' ').toLowerCase()
      if(q&&!text.includes(q))continue
      const n=current(a,cat,i.id)
      const problem=unavailable(a,this.s,cat,i,1)||issue(a,cat,i.id)
      if(this.fitsOnly&&problem)continue
      results.push({i,n,problem,rank:Number(!!problem)+(q&&!i.name.toLowerCase().includes(q)?3:0)})
    }
    results.sort((a,b)=>a.rank-b.rank)
    $('#results').textContent=results.length+' items'
    const container=$('.catalog')
    const scroll=container.scrollTop
    const tools=!promote?'':cat==='plants'?coverButton(a):workshop[cat]?workshopButton(cat):''
    container.innerHTML=tools+results.slice(0,this.batch).map(({i,n,problem})=>`<div class="card-slot"><button class="card ${n?'chosen':''}" title="${esc(problem||i.description)}" data-act="item:${i.id}">
      ${pic(cat,i)}
      ${n?`<span class="amount">${fields[cat]?icon('Check',16):'×'+n}</span>`:''}
      ${problem?`<span class="flag">${icon('AlertTriangle',15)}</span>`:''}
      <b>${label(i)}</b><small>${subtitle(cat,i)}</small>
    </button>${star(cat,i)}</div>`).join('')+(results.length>this.batch?'<button data-act="more" class="more light">Show more</button>':'')+
      (!results.length?`<div class="no-items">${icon(this.savedOnly?'Star':'Search',29)}<b>${this.savedOnly?'No matching favorites':'No matches'}</b>${this.savedOnly?'<small>Star items to find them here.</small>':''}<button data-act="clearSearch" class="light">Clear filters</button></div>`:'')
    container.scrollTop=scroll
  }
  snapshot(){
    return {tank:copy(this.a),selection:this.lastPiece}
  }
  change(next,selection=this.lastPiece){
    this.history.push(this.snapshot())
    this.lastPiece=selection
    if(this.history.length>50)this.history.shift()
    this.redo=[]
    this.apply(next)
  }
  apply(next){
    this.a=next
    this.home.tanks[this.key]=copy(this.a)
    save()
    if(!this.layout)this.world.edit(this.a,this.s)
    this.refresh()
  }
  add(id,qty=1,cat=this.cat,rock=null){
    const a=copy(this.a),i=lookup(cat,id)
    const reason=unavailable(a,this.s,cat,i,qty)||(data.settings.safe&&issue(a,cat,id,qty))
    if(reason)return toast(reason,'warn')
    if(cat==='fish')a.fish[id]=(a.fish[id]||0)+qty
    else if(fields[cat]){
      a[fields[cat]]=id
      if(cat==='tanks')for(const p of [...a.plants,...a.decor])Object.assign(p,constrain(p.x,p.z,i))
    }else{
      // Each new position accounts for the previous copies. Save and
      // rebuild once so the entire placement is a single undo step.
      for(let j=0;j<qty;j++){
        const piece={id,...position(a,cat)}
        if(rock)piece.rock=copy(rock)
        a[cat].push(piece)
      }
    }
    this.app.close()
    this.change(a,cat==='plants'||cat==='decor'?cat+'-'+(a[cat].length-1):this.lastPiece)
    if(qty>1&&(cat==='plants'||cat==='decor'))toast('Added '+qty+' × '+i.name)
  }
  rock(index){
    dismissNotice()
    const existing=index==null?null:this.a.decor[index]
    const slots=pieceSlots(this.a,'decor')
    if(!existing&&!slots)return toast('Remove a decoration to make room for your rock.','warn')
    let initial=existing?.rock||null
    if(existing&&!initial){
      const styles={'dragon-stone':'dragon','lava-rock':'basalt','black-basalt':'basalt','rose-granite':'river','weathered-limestone':'sandstone','river-slate':'slate','white-marble':'river','mossy-boulder':'river'}
      initial={...rockPreset(styles[existing.id]),color:lookup('decor',existing.id).color}
    }
    openRockEditor(this.app,initial,(rock,qty)=>{
      if(!existing){
        this.add('custom-rock',qty,'decor',rock)
        if(qty===1)toast('Rock placed. Use Arrange to move or reshape it.')
        return
      }
      const next=copy(this.a)
      next.decor[index]={...existing,id:'custom-rock',rock}
      this.change(next,'decor-'+index)
    },slots)
  }
  detail(id,qty){
    dismissNotice()
    if(id==='custom-rock')return this.rock()
    const cat=this.cat,i=lookup(cat,id),fish=cat==='fish',n=current(this.a,cat,id)
    const school=fish?schoolShortfall(this.a,id):0
    const max=fish?maxSafeAdd(this.a,id):0
    qty=qty??(school>1&&school<=max?school:1)
    this.qty=clamp(qty,1,240)
    this.selected=id
    const hard=unavailable(this.a,this.s,cat,i,this.qty)
    const reason=hard||issue(this.a,cat,id,this.qty)
    const lock=hard||(data.settings.safe&&reason)
    const placeable=cat==='plants'||cat==='decor'
    const coverLocked=cat==='plants'&&data.settings.safe&&issue(this.a,cat,id)
    const details=fish?[
      [habitat(i.water),i.minGallons+' gal minimum'],[i.size+' cm adult',i.minTemp+'–'+i.maxTemp+' °C'],
      [i.school>1?'Group of '+i.school+'+':'Single fish OK',i.zone+' level']
    ]:[]
    this.app.show(label(i),`<div class="item-detail">
      <div class="item-photo">${pic(cat,i)}${star(cat,i)}</div>
      <small>${cat==='decor'?i.group:i.group+' · '+subtitle(cat,i)}</small>
      <p>${i.description}</p>
      ${fish?`<div class="facts">${details.flat().map(x=>`<span>${x}</span>`).join('')}</div>`:''}
      ${fish&&max?`<div class="quantity-presets">
        <button class="light" data-act="qty:one">One</button>
        ${school>1&&school<=max?`<button class="light" data-act="qty:school">${n?'Complete school':'School'} · ${school}</button>`:''}
        <button class="light" data-act="qty:max">Max safe · ${max}</button></div>`:''}
      ${feedback(reason)}
      ${reason&&!lock?'<p>Safety is off. Continue at your own risk.</p>':''}
      ${cat==='plants'?`<button class="wide ground-action light" data-act="cover:${id}" ${coverLocked?'disabled':''}>${icon('Leaf',18)} ${this.a.cover?.id===id?'Edit ground cover':'Cover ground'}</button>`:''}
      <div class="row bottom-actions">${placeable?`<button class="light" data-act="stamp:${id}" ${lock?'disabled':''}>${icon('Stamp',17)} Place by hand</button>`:''}${fish?counter('qty',this.qty):''}
        <button class="${!lock&&reason?'danger':'primary'}" data-act="add:${id}" ${lock?'disabled':''}>${lock?'Unavailable':fields[cat]?'Use this':fish?'Add '+this.qty:'Add to layout'}</button></div>
      ${n&&!fields[cat]?`<button class="ghost wide" data-act="remove:${cat}:${id}">Remove one (${n} here)</button>`:''}
    </div>`,'item')
    if(placeable&&!lock){
      const actions=$('.item-detail .bottom-actions')
      quantityPicker(actions,pieceSlots(this.a,cat),qty=>{this.qty=qty})
    }
  }
  care(){
    const a=this.a,r=assess(a),items=[]
    for(const cat of ['fish','plants','decor']){
      const ids=new Set(cat==='fish'?Object.keys(a.fish):a[cat].map(p=>p.id))
      for(const id of ids){
        const i=lookup(cat,id),qty=current(a,cat,id)
        items.push(`<div class="resident">${pic(cat,i)}<span><b>${label(i)}</b><small>${cat==='fish'?Math.round(a.health?.[id]??100)+'% health · ':''}${i.group}</small></span>
          ${btn('remove:'+cat+':'+id,'Minus','Remove one '+i.name,'light circle',15)} <b>${qty}</b>
          ${btn('another:'+cat+':'+id,'Plus','Add one '+i.name,'light circle',15)}</div>`)
      }
    }
    const fixes=careSuggestions(a)
    this.app.show(this.pond?'Pond care':'Tank care',`<div class="report"><b>${wellbeing(a)}% health · ${r.load}% stocked</b>
      <div class="meter"><i style="width:${limit(r.load)}%"></i></div>
      <p>${habitat(a.water)} · ${this.model.gallons} gal · ${a.temp} °C</p>
      <p>${lookup('filters',a.filter).name} · ${lookup('lights',a.light).name} · ${lookup('substrates',a.substrate).name}</p></div>
      ${r.issues.map(feedback).join('')}${r.advice.map(t=>`<p class="advice">${icon('Info',16)}${esc(t)}</p>`).join('')}
      ${!r.issues.length&&!r.advice.length?'<p class="advice">Conditions look good. Feeding and water changes are automatic.</p>':''}
      ${fixes.length?`<div class="care-fixes">${fixes.map(({label,description},i)=>`<button class="light" data-act="fix:${i}">${icon('Sparkles',17)}<span><b>${esc(label)}</b><small>${esc(description)}</small></span>${icon('ChevronRight',16)}</button>`).join('')}</div>`:''}
      <div class="row bottom-actions"><button class="light" data-act="temp">${icon('Thermometer',18)} Temperature</button><button class="light" data-act="layout">${icon('Move',18)} Arrange</button></div>
      ${coverButton(a,true)}
      <div class="residents">${items.join('')||(!a.cover?'<p>No residents or decorations yet.</p>':'')}</div>`,'care')
  }
  temperature(value=this.a.temp){
    this.degrees=clamp(value,8,34)
    const problem=issue(this.a,'temp',this.degrees)
    this.app.show('Water temperature',`<p>Match the preferred range of all your residents.</p>
    <div class="temp-control">${counter('degrees',this.degrees+' °C')}</div>${feedback(problem)}
    <button class="primary wide" data-act="setTemp" ${data.settings.safe&&problem?'disabled':''}>Set temperature</button>`,'temp')
  }
  remove(cat,id){
    const a=copy(this.a)
    if(cat==='fish'){
      if(!--a.fish[id]){delete a.fish[id];if(a.health)delete a.health[id]}
    }else a[cat].splice(a[cat].findLastIndex(i=>i.id===id),1)
    this.change(a)
  }
  action(act,arg,extra,el){
    if(this.studio)return this.studio.action(act,arg)
    if(this.layout&&(this.layout.drag||this.layout.stroke||!['undo','redo'].includes(act)))return this.layout.action(act,arg)
    const a=this.a
    switch(act){
      case 'finish':
        dismissNotice()
        this.home.tanks[this.key]=copy(a);save();this.done();break
      case 'tab':this.switchTab(arg);break
      case 'star':{
        const key=this.cat+'/'+arg
        data.favorites??={}
        if(starred(this.cat,arg))delete data.favorites[key]
        else data.favorites[key]=true
        save()
        if(this.savedOnly)this.cards()
        for(const b of document.querySelectorAll('[data-act="star:'+arg+'"]')){
          b.outerHTML=star(this.cat,lookup(this.cat,arg))
        }
        break
      }
      case 'favorites':this.savedOnly=!this.savedOnly;this.batch=24;this.library();break
      case 'clearSearch':
        this.group='';this.search='';this.batch=24;this.fitsOnly=false;this.savedOnly=false;this.library();break
      case 'compatible':this.fitsOnly=!this.fitsOnly;this.library();break
      case 'more':this.batch+=24;this.cards();break
      case 'inspect':this.open(true);break
      case 'watch':this.watch(Object.keys(a.fish)[0]);break
      case 'individual':{
        const {id,index}=this.world.track
        this.watch(id,(index+(arg==='prev'?-1:1)+a.fish[id])%a.fish[id])
        break
      }
      case 'resetWatch':
        this.world.azimuth=this.pond?.05:.18;this.world.tilt=this.pond?.81:.19
        this.world.track.zoom=1;this.world.dirty=true
        break
      case 'stopWatch':this.world.follow(null);this.refresh();break
      case 'backEdit':this.open();break
      case 'undo':case 'redo':{
        dismissNotice()
        const [from,to]=act==='undo'?[this.history,this.redo]:[this.redo,this.history]
        if(from.length){
          to.push(this.snapshot())
          const {tank,selection}=from.pop()
          this.lastPiece=selection
          this.apply(tank)
        }
        break
      }
      case 'minus':this.world.changeZoom(1.15);break
      case 'plus':this.world.changeZoom(.87);break
      case 'resetView':this.world.edit(a,this.s,true);break
      case 'rename':
        this.app.show('Name your '+(this.pond?'pond':'tank'),`<input id="rename" aria-label="Name" class="wide" maxlength="36" placeholder="${this.s.name}" value="${esc(this.name)}"><div class="bottom-actions"><button class="primary wide" data-act="setName">Save name</button></div>`,'rename')
        $('#rename').select()
        $('#rename').onkeydown=e=>{if(e.key==='Enter')this.action('setName')}
        break
      case 'setName':this.change({...a,name:$('#rename').value.trim()});this.app.close();break
      case 'quick':
        if(countFish(a)||a.plants.length||a.decor.length||a.cover||a.terrain||a.mood||a.air){
          this.app.show('Use a starter layout?',`<p>This replaces the contents of this ${this.pond?'pond':'tank'} with a ready-made design. Undo will bring the current design back.</p><div class="row bottom-actions"><button data-act="close" class="light">Cancel</button><button class="primary" data-act="fill">Use layout</button></div>`)
        }else this.action('fill')
        break
      case 'fill':this.app.close();this.change(starter(a));break
      case 'item':this.detail(arg);break
      case 'qty':{
        const qty=arg==='max'?maxSafeAdd(a,this.selected):arg==='school'?schoolShortfall(a,this.selected):
          arg==='one'?1:this.qty+(arg==='up'?1:-1)
        this.detail(this.selected,qty)
        break
      }
      case 'fix':{
        const fix=careSuggestions(a)[Number(arg)]
        if(fix){this.change({...a,...fix.patch});this.care();toast(fix.label)}
        break
      }
      case 'rock':this.rock();break
      case 'air':case 'terrain':case 'mood':
        dismissNotice()
        this.app.close()
        this.studio=act==='terrain'?new TerrainEditor(this):act==='air'?new AirEditor(this):new MoodEditor(this)
        break
      case 'cover':
        dismissNotice()
        this.app.close()
        if(this.inspect)this.open(false,true)
        this.studio=new CoverEditor(this,arg)
        break
      case 'stamp':
        dismissNotice()
        this.app.close()
        this.layout=new Arrangement(this,{cat:this.cat,id:arg})
        break
      case 'add':this.add(arg,this.qty);break
      case 'another':{
        if(extra==='custom-rock')return this.rock()
        this.add(extra,1,arg)
        if(this.a!==a)this.care()
        break
      }
      case 'remove':{
        const care=!!$('.report'),scroll=$('.sheet').scrollTop
        this.remove(arg,extra)
        if(care){this.care();$('.sheet').scrollTop=scroll}
        else this.app.close()
        break
      }
      case 'water':{
        if(this.pond||arg===a.water)break
        const problem=issue(a,'water',arg)
        if(problem&&data.settings.safe)return toast(problem,'warn')
        this.change({...a,water:arg});break
      }
      case 'temp':this.temperature();break
      case 'degrees':this.temperature(this.degrees+(arg==='up'?1:-1));break
      case 'setTemp':this.app.close();this.change({...a,temp:this.degrees});break
      case 'layout':dismissNotice();this.app.close();this.layout=new Arrangement(this);break
      case 'care':this.care();break
    }
  }
  keydown(e){
    if(this.studio){
      if(this.studio.keydown)return this.studio.keydown(e)
      if(e.key==='Escape')this.studio.finish(false)
      return
    }
    if(this.layout&&!((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())))return this.layout.keydown(e)
    if(e.key==='Escape'){
      if(this.world.track)return this.action('stopWatch')
      if(e.target.id==='search'){e.target.blur();return}
      if(this.inspect)this.open()
      else this.done()
    }
    if(e.target.matches('input,select'))return
    if(e.key==='/'&&!this.inspect&&!this.layout){e.preventDefault();$('#search').select();return}
    if(!this.world.track&&(e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
      e.preventDefault();this.action(e.shiftKey||e.key==='y'?'redo':'undo')
    }
    if(this.layout)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')this.world.rotate(e.key==='ArrowLeft'?-14:14,0)
  }
}
