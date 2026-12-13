import '@fontsource-variable/nunito'
import '@fontsource/fraunces/latin-900.css'
import {titleMark} from './title-mark.js'
import '@fontsource/fraunces/latin-700.css'
import './style.css'
import './title.css'
import { $, icon, btn, data, save, homes, toast } from './shared.js'
import {clickSound,syncAudio} from './sound.js'

let page='title', selected=data.last??0, game, dialogType='',lastFocus
const ui=$('#ui'), modal=$('#modal')
const gameModule=()=>import('./game.js')
let aquarium,visit=0
async function showMenuWater(){
  const ticket=++visit
  try{
    const {menuWater}=await import('./menu-water.js')
    if(page==='title'&&visit===ticket)aquarium=menuWater($('.sea'),data.settings)
  }catch{
    // The title and its controls remain available on devices without WebGL.
  }
}
const exteriorArt=['./house-0.webp','./house-1.webp','./house-2.webp','./house-3.webp','./house-4.webp']
$('#motes').innerHTML=Array.from({length:40},(_,i)=>`<i style="left:${Math.random()*100}%;width:${i%4===0?5+Math.random()*13:1+Math.random()*4}px;animation-duration:${9+Math.random()*19}s;animation-delay:-${Math.random()*30}s"></i>`).join('')
function options(){
  return btn('sound',data.settings.sound?'Volume2':'VolumeX',data.settings.sound?'Mute':'Unmute')+
    btn('settings','Settings','Settings')+
    (document.fullscreenEnabled?btn('full',document.fullscreenElement?'Minimize':'Maximize',document.fullscreenElement?'Exit fullscreen':'Fullscreen'):'')
}
function toPage(name){
  if(page==='title'){
    visit++
    aquarium?.dispose()
    aquarium=null
  }
  page=name; document.body.dataset.page=page
  document.body.classList.toggle('still',!data.settings.motion)
  close()
}
function title(){
  game?.leave()
  toPage('title')
  const previous=data.homes[data.last]
  ui.innerHTML=`<section class="title-screen" aria-label="Main menu">
    <div class="title-content">
      <h1 aria-label="Cozy Currents"><span>Cozy Currents</span>${titleMark}</h1>
      <div class="start-buttons" role="navigation" aria-label="Game">
        <button data-act="play" class="start">${icon('Play',20)}<span>Play</span></button>
        ${previous?`<button data-act="continue" class="guide">${icon('House',19)} Resume home</button>`:''}
        <button data-act="help" class="guide">${icon('BookOpen',19)} How to play</button>
      </div>
    </div>
    <div class="corner controls">${options()}</div>
  </section>`
  showMenuWater()
}
function choose(){
  game?.leave()
  toPage('choose')
  ui.innerHTML=`<div class="corner controls">${options()}</div>${btn('title','ArrowLeft','Back to menu','glass circle back')}
  <section class="chooser">
    <h2>Choose your home</h2>
    <div class="homes">${homes.map(([name,theme],i)=>{
      const n=Object.keys(data.homes[i]?.tanks||{}).length
      return `<button class="home" data-act="select:${i}" aria-pressed="${i===selected}"><div class="home-art" style="background-image:url('${exteriorArt[i]}')">${n?`<small>${icon('Fish',17)} ${n}</small>`:''}<i>${icon('Check')}</i></div><div class="home-label"><strong>${name}</strong><span>${theme}</span></div></button>`
    }).join('')}</div>
    <button data-act="enter" class="coral enter">${data.homes[selected]?'Enter home':'Move in'} ${icon('ArrowRight',24)}</button>
    <p>Each home saves separately on this device.</p>
  </section>`
  gameModule().catch(()=>{})
}
async function enter(){
  toPage('loading')
  ui.innerHTML=`<div class="loader">${icon('Fish',46)} Opening ${homes[selected][0]}…</div>`
  try{
    game??=await gameModule()
    game.init({show,close,settings,help,choose,title})
    toPage('game')
    game.enter(selected)
  }catch(e){
    console.error(e)
    choose()
    show('Couldn’t open this room',`<p>${e.message.includes('WebGL')?'Cozy Currents needs WebGL 2. Turn on hardware acceleration in your browser and reload.':'Please reload the game and try again. Your saved homes will stay on this device.'}</p>`)
  }
}
let cleanDialog
function show(heading,body,type='info',className='',onClose){
  cleanDialog?.()
  cleanDialog=onClose
  if(!dialogType)lastFocus=document.activeElement
  dialogType=type
  if(document.pointerLockElement)document.exitPointerLock()
  modal.innerHTML=`<div role="dialog" aria-modal="true" aria-labelledby="dialog-heading" class="sheet ${className}"><header><h3 id="dialog-heading">${heading}</h3>${btn('close','X','Close','ghost circle')}</header>${body}</div>`
  modal.querySelector('button')?.focus({preventScroll:true})
}
function close(){
  if(!dialogType)return
  cleanDialog?.()
  cleanDialog=null
  dialogType=''; modal.innerHTML=''
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})
}
function settings(){
  const s=data.settings
  const toggle=(k,name,description)=>`<button data-act="toggle:${k}" class="setting" role="switch" aria-checked="${s[k]}"><span><b>${name}</b><small>${description}</small></span><i></i></button>`
  show('Settings',`<div class="settings">
  ${toggle('safe','Safety barriers',s.safe?'Block dangerous stocking choices and flag care needs.':'Warnings stay visible. Fish can die in unsafe conditions.')}
  ${toggle('sound','Sound','Water ambience and soft button sounds')}
  ${toggle('motion','Camera motion','Smooth camera turns and live menu aquarium')}
  <label class="setting"><span><b>Graphics</b><small>Eco uses less power. Auto adjusts to your device.</small></span><select aria-label="Graphics" id="quality">${['Auto','Eco','High'].map(v=>`<option ${s.graphics===v?'selected':''}>${v}</option>`).join('')}</select></label>
  </div><div class="row bottom-actions"><button class="light" data-act="help">${icon('BookOpen',18)} How to play</button>${page==='game'?'<button class="light" data-act="title">Main menu</button>':''}</div>`,'settings')
}
function help(){
  show('How to play',`<div class="steps">
    ${[
      ['House','Find a spot','Drag to look around. Click a door or press Enter to go through. M opens the floor plan. Select a + on furniture, the floor or the garden pond.'],
      ['Sprout','Build your aquarium','Choose the water and tank size. Quick start adds a planted habitat. Star favorites to find them again. Each tab remembers your search while you edit.'],
      ['Leaf','Plant the floor','Choose Plants and Ground cover to preview a carpet. Pick one plant, change coverage and density, then apply it. Existing pieces stay in place.'],
      ['Mountain','Sculpt the landscape','In Base, choose Sculpt terrain to shape hills or paint sand paths through your ground cover. Use Decor to sculpt a custom rock. Select it in Arrange to reshape it later.'],
      ['Palette','Set the mood','In Lights, choose Mood lighting to mix a water tint and lamp color. The light fixture still determines what your plants need.'],
      ['Droplets','Draw bubble trails','Choose Bubble trails under Filters. Draw on the bed or pick a pattern, then adjust the shimmer, size and flow. Preview shows the whole tank.'],
      ['Group','Make a set','In Arrange, choose Group, tap the pieces you want and confirm. Move or resize them together. Save set keeps them for any home. My sets includes five starter arrangements.'],
      ['Stamp','Arrange from above','Drag pieces with Hand or use the Move arrows. Rotate with R. Stamp copies a piece wherever you tap, or drag to plant a row. Undo removes the whole row.'],
      ['Copy','Find or copy a tank','Press H in a room to search My tanks by name, room or fish. Choose Copy design on a placed tank to set up another empty spot. Your fish stay in the original.'],
      ['Fish','Keep fish happy','Check the heart for advice. Match the temperature, add schoolmates and choose a strong enough filter. Feeding and water changes are automatic. Life pauses while you’re away.'],
      ['Camera','Watch your fish','Open View on a placed tank or select the eye while building. Choose Watch fish and pick a species. Drag to orbit and pinch or scroll to zoom.'],
      ['Footprints','Walk through your home','Select Tour. Move with WASD, look with the mouse or drag, and walk up to a door. Use E to enter or select a room from the menu. End the tour at any time.']
    ].map(([i,t,b])=>`<div>${icon(i,26)}<p><b>${t}</b>${b}</p></div>`).join('')}
    </div><button class="primary wide" data-act="close">Got it</button>`,'help')
}
function sync(){
  save(); syncAudio()
  document.body.classList.toggle('still',!data.settings.motion)
  const corner=$('.corner')
  if(corner)corner.innerHTML=options()
  if(page==='title')aquarium?.sync()
  if(page==='game')game.settingsChanged()
}
document.addEventListener('fullscreenchange',()=>{if($('.corner'))$('.corner').innerHTML=options()})
document.addEventListener('change',e=>{
  if(e.target.id==='quality'){data.settings.graphics=e.target.value;sync()}
})
document.addEventListener('keydown',e=>{
  if(dialogType){
    if(e.key==='Escape'){e.preventDefault();close()}
    if(e.key==='Tab'){
      const focus=[...modal.querySelectorAll('button:not(:disabled),input,select')]
      if(e.shiftKey&&document.activeElement===focus[0]){e.preventDefault();focus.at(-1)?.focus()}
      else if(!e.shiftKey&&document.activeElement===focus.at(-1)){e.preventDefault();focus[0]?.focus()}
    }
  }else if(page==='game') game.keydown(e)
  else if(page==='choose'&&e.key==='Escape')title()
})
document.addEventListener('click',async e=>{
  if(e.target===modal)return close()
  const el=e.target.closest('[data-act]')
  if(!el)return
  const [act,arg,extra]=el.dataset.act.split(':')
  if(act!=='sound')clickSound(['play','enter','add','continue','finish'].includes(act))
  switch(act){
    case 'sound':data.settings.sound=!data.settings.sound;sync();clickSound();break
    case 'full':
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen is unavailable here.','warn')}
      break
    case 'settings':settings();break
    case 'toggle':data.settings[arg]=!data.settings[arg];sync();settings();break
    case 'help':help();break
    case 'close':close();break
    case 'play':choose();break
    case 'select':
      selected=+arg
      for(const b of document.querySelectorAll('.home'))b.setAttribute('aria-pressed',b===el)
      $('.enter').innerHTML=(data.homes[selected]?'Enter home':'Move in')+' '+icon('ArrowRight',24)
      break
    case 'continue':selected=data.last; await enter();break
    case 'enter':await enter();break
    case 'title':title();break
    case 'choose':choose();break
    default:if(page==='game')game.action(act,arg,extra,el)
  }
})
title()
