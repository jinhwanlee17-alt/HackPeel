import { $,btn,icon } from './shared.js'
import { lookup } from './catalog.js'

const scenes=[
  ['Lagoon','#008c97','#b3f9ff',1.1],
  ['Blackwater','#774427','#ffbe72',.97],
  ['Moonlight','#202654','#749bff',.62],
  ['Mangrove','#376449','#ffec94',1.16],
  ['Dusky reef','#5d3369','#ee96ff',1.21],
  ['Glacier','#225d84','#e2fbff',1.36],
  ['Cherry sky','#983f59','#ffc1ae',1.04],
  ['Obsidian','#0b1a27','#ffecd0',1.56]
]

export class MoodEditor {
  constructor(editor){
    this.editor=editor
    this.world=editor.world
    this.scroll=$('.catalog').scrollTop
    const a=editor.a
    this.light=lookup('lights',a.light)
    this.base={tint:editor.pond?'#28675d':a.water==='salt'?'#066bad':'#087579',lamp:this.light.color,glow:1}
    this.draft={...this.base,...a.mood}
    this.paint()
  }
  paint(){
    $('.edit-top').innerHTML=`<div class="glass cover-title">${icon('Palette')} Live preview</div>`
    $('.edit-bottom').innerHTML=`<div class="view-tools">${btn('minus','Minus','Zoom out')}${btn('resetView','Orbit','Reset view')}${btn('plus','Plus','Zoom in')} <span class="drag-hint">Drag to rotate</span></div>`
    $('#library').innerHTML=`<div class="ground mood">
      <header><h3>Mood lighting</h3>${btn('cancelMood','X','Cancel preview','ghost circle')}</header>
      <div class="ground-options">
        <div class="scene-grid">${scenes.map(([name,tint,lamp],i)=>`<button data-act="scene:${i}"><i style="--sea:${tint};--sky:${lamp}"></i>${name}</button>`).join('')}</div>
        <div class="mood-colors">
          <label><input type="color" id="tint">Water tint</label>
          <label><input type="color" id="lamp">Lamp color</label>
        </div>
        <label class="brush-setting">Glow <output id="mood-glow"></output><input type="range" id="glow" min="15" max="195" step="1"></label>
        <p class="cover-explain">This changes how the habitat looks. Plant care still follows your ${this.light.name}.</p>
        <button class="light" data-act="scene:reset">${icon('RotateCcw',16)} Use natural colors</button>
      </div>
      <footer><button class="light" data-act="cancelMood">Cancel</button><button class="primary" data-act="saveMood">${icon('Check',18)} Apply lighting</button></footer>
    </div>`
    for(const key of ['tint','lamp','glow']){
      $('#'+key).oninput=e=>{
        this.draft[key]=key==='glow'?Number(e.target.value)/100:e.target.value
        this.update()
      }
    }
    this.update()
  }
  update(){
    const {tint,lamp,glow}=this.draft
    const {uTint,uLamp,uBoost}=this.world.preview.uniforms
    uTint.value.set(tint)
    uLamp.value.set(lamp)
    uBoost.value=this.light.intensity*.386*glow
    $('#tint').value=tint
    $('#lamp').value=lamp
    $('#glow').value=Math.round(glow*100)
    $('#mood-glow').value=$('#glow').value+'%'
    $('.scene-grid').querySelectorAll('button').forEach((b,i)=>{
      const [,t,l,g]=scenes[i]
      b.setAttribute('aria-pressed',t===tint&&l===lamp&&g===glow)
    })
  }
  action(act,arg){
    if(act==='scene'){
      if(arg==='reset')this.draft={...this.base}
      else{
        const [,tint,lamp,glow]=scenes[arg]
        this.draft={tint,lamp,glow}
      }
      this.update()
    }
    if(act==='minus')this.world.changeZoom(.87)
    if(act==='plus')this.world.changeZoom(1.15)
    if(act==='resetView'){
      this.world.edit(this.editor.a,this.editor.s,true)
      this.update()
    }
    if(act==='saveMood'||act==='cancelMood')this.finish(act==='saveMood')
  }
  finish(apply){
    const {editor}=this
    const next={...editor.a}
    if(Object.keys(this.base).every(key=>this.draft[key]===this.base[key]))delete next.mood
    else next.mood=this.draft
    editor.studio=null
    if(apply&&JSON.stringify(editor.a.mood)!==JSON.stringify(next.mood))editor.change(next)
    else{
      this.world.edit(editor.a,editor.s)
      editor.refresh()
    }
    $('.catalog').scrollTop=this.scroll
  }
}
