import { plants,lookup,issue } from './catalog.js'
import { $,icon,btn,esc,data,toast } from './shared.js'
import { preview } from './previews.js'
import './ground-cover.css'

const areas={all:'Whole tank',front:'Front',back:'Back',sides:'Sides'}
const densities={sparse:'Sparse',natural:'Natural',lush:'Lush'}
const zone=(a,area)=>a.tank==='pond'&&area==='all'?'Whole pond':areas[area]
const warning=(a,id)=>issue(a,'plants',id)

export function coverButton(a,care=false){
  if(care&&!a.cover)return ''
  const plant=a.cover&&lookup('plants',a.cover.id)
  const caption=plant?plant.name+' · '+zone(a,a.cover.area):'Fill the floor with one plant'
  return `<button class="cover-link" data-act="cover">
    ${plant?`<span class="cover-thumb">${preview('plants',plant)}</span>`:icon('Leaf',22)}
    <span><b>Ground cover</b><small>${esc(caption)}</small></span>
    ${icon(plant?'Pencil':'ChevronRight',17)}</button>`
}

// A preview never mutates the tank, its care report, the save, or undo history.
// Swapping a species keeps the player's coverage and density choices.
export class CoverEditor{
  constructor(editor,id){
    this.editor=editor
    this.world=editor.world
    this.previewOnly=true
    this.view=this.camera()
    this.scroll=$('.catalog')?.scrollTop||0
    const a=editor.a
    this.draft={area:'all',density:'lush',...a.cover,
      id:id||a.cover?.id||(a.water==='salt'?'green-star-polyps':'monte-carlo')}
    this.paint()
  }
  camera(){
    const {tilt,azimuth,zoom}=this.world
    return {tilt,azimuth,zoom}
  }
  paint(){
    const {a}=this.editor
    const {id,area,density}=this.draft
    const item=lookup('plants',id)
    const reason=warning(a,id)
    const blocked=reason&&data.settings.safe
    const lighting=lookup('lights',a.light)
    const groups=new Map()
    for(const plant of plants){
      if(data.settings.safe&&plant.id!==id&&warning(a,plant.id))continue
      if(!groups.has(plant.group))groups.set(plant.group,[])
      groups.get(plant.group).push(`<option value="${plant.id}" ${plant.id===id?'selected':''}>${esc(plant.name)}</option>`)
    }
    const options=(kind,choices,value)=>Object.entries(choices).map(([key,label])=>
      `<button data-act="${kind}:${key}" aria-pressed="${value===key}">${kind==='zone'?`<i class="zone-${key}"></i>${zone(a,key)}`:label}</button>`).join('')
    $('.edit-top').innerHTML=`<div class="glass cover-title">${icon('Leaf')} Live preview</div><button class="glass" data-act="overhead">${icon('Orbit',18)} ${this.fromAbove?'Front view':'From above'}</button>`
    $('.edit-bottom').innerHTML=this.fromAbove?'':`<div class="view-tools">${btn('minus','Minus','Zoom out')}${btn('resetView','Orbit','Reset view')}${btn('plus','Plus','Zoom in')} <span class="drag-hint">Drag to rotate</span></div>`
    $('#library').innerHTML=`<div class="ground">
      <header><h3>Ground cover</h3>${btn('cancelCover','X','Cancel preview','ghost circle')}</header>
      <div class="ground-options">
        <label class="ground-plant"><span class="picture">${preview('plants',item)}</span>
          <span>Plant<select id="groundPlant" aria-label="Ground cover plant">${[...groups].map(([g,items])=>`<optgroup label="${esc(g)}">${items.join('')}</optgroup>`).join('')}</select></span>
        </label>
        <div><h4>Coverage</h4><div class="ground-tabs zones">${options('zone',areas,area)}</div></div>
        <div><h4>Density</h4><div class="ground-tabs">${options('density',densities,density)}</div></div>
        <p class="cover-explain">${a.cover&&a.cover.id!==id?'Replaces your current ground cover. ':''}This grows as a single low layer. Your hand-placed plants and decor stay where they are.</p>
        ${reason?`<p class="cover-advice">${icon('AlertTriangle',17)} ${esc(reason)}</p>`:item.light>lighting.intensity?`<p class="cover-advice">${icon('Lamp',17)} This plant prefers brighter light.</p>`:''}
      </div>
      <footer>${a.cover?btn('clearCover','Trash2','Remove ground cover','remove-cover',18):''}<button class="light" data-act="cancelCover">Cancel</button>
        <button class="primary" data-act="applyCover" ${blocked?'disabled':''}>${icon('Check',18)} Apply cover</button></footer>
    </div>`
    $('#groundPlant').onchange=e=>{this.draft.id=e.target.value;this.paint()}
    this.world.edit({...a,cover:this.draft},this.editor.s,false,this.fromAbove?this:null)
  }
  finish(save,clear=false){
    const {editor}=this
    const next={...editor.a}
    if(save&&!clear&&data.settings.safe&&warning(next,this.draft.id))return
    if(clear)delete next.cover
    else next.cover={...this.draft}
    editor.studio=null
    Object.assign(this.world,this.view)
    if(save&&(clear||!editor.a.cover||Object.keys(this.draft).some(k=>this.draft[k]!==editor.a.cover[k]))){
      editor.change(next)
      toast(clear?'Ground cover removed':'Ground cover planted')
    }else{
      this.world.edit(editor.a,editor.s)
      editor.refresh()
    }
    $('.catalog').scrollTop=this.scroll
  }
  action(act,arg){
    switch(act){
      case 'zone':this.draft.area=arg;this.paint();break
      case 'density':this.draft.density=arg;this.paint();break
      case 'overhead':
        this.fromAbove=!this.fromAbove
        if(!this.fromAbove)Object.assign(this.world,this.view)
        this.paint()
        break
      case 'minus':this.world.changeZoom(1.15);break
      case 'plus':this.world.changeZoom(.87);break
      case 'resetView':
        Object.assign(this.world,this.view)
        this.fromAbove=false
        this.paint()
        break
      case 'applyCover':this.finish(true);break
      case 'clearCover':this.finish(true,true);break
      case 'cancelCover':this.finish(false);break
    }
  }
}
