import { $, countFish, esc, homes, icon, roomIcons } from './shared.js'
import { assess, lookup } from './catalog.js'
import { habitat } from './design.js'
import { rooms } from './floorplan.js'
import { preview } from './previews.js'

// A saved aquarium uses its surface name until the player renames it.
// Keep these labels available without building the 3D meshes for every room.
// checks/my-tanks.mjs compares them with the surfaces in all five homes.
const labels={
  living:{credenza:'Window sideboard',coffee:'Coffee table',end:'End table',desk:'Writing desk',media:'Media cabinet',alcove:'Reading nook'},
  kitchen:{prep:'Prep counter',buffet:'Serving counter',island:'Kitchen island',dining:'Breakfast table',pantry:'Pantry drawers'},
  bedroom:{left:'Left nightstand',right:'Right nightstand',dresser:'Dresser',chest:'Blanket chest',vanity:'Vanity desk',drawers:'Linen drawers'},
  bathroom:{counter:'Vanity counter',bench:'Spa bench',chest:'Spa chest',towels:'Linen cabinet',console:'Towel cabinet'},
  studio:{desktop:'Studio desk',library:'Library cabinet',workbench:'Drawing table',cart:'Supply cart',supply:'Studio drawers'},
  backyard:{pond:'Garden pond',potting:'Potting bench',bench:'Garden table',planter:'Stone plinth',patio:'Patio table',terrace:'Garden terrace'},
  dining:{banquet:'Dining table',silver:'Silver chest',buffet:'Buffet',window:'Window buffet',drinks:'Drinks cabinet',long:'Dining alcove'},
  foyer:{keys:'Key console',letters:'Letter cabinet',shoes:'Shoe bench',table:'Foyer table',pedestal:'Display plinth',corner:'Foyer corner'},
  hall:{west:'West sideboard',east:'East sideboard',bench:'Entry bench',lamp:'Hall table',niche:'Gallery niche',entry:'Entry drawers'},
  sunroom:{garden:'Garden console',potting:'Planting table',tea:'Tea table',terrarium:'Orangery cabinet',east:'Conservatory wall'},
  laundry:{folding:'Folding counter',side:'Laundry counter',linen:'Linen drawers',worktop:'Utility bench',supply:'Supply cabinet',storage:'Storage nook'}
}
export function spotLabel(index,room,spot){
  if(room==='bedroom'&&(index===1||index===3)){
    if(spot==='left')return 'Right nightstand'
    if(spot==='right')return 'Left nightstand'
  }
  return labels[room]?.[spot]??({console:'Gallery console',gallery:'Gallery floor'})[spot]
}

export function copyDesign({tank,water,temp,filter,substrate,light,plants,decor,cover,terrain,mood,air}){
  const design={tank,water,temp,filter,substrate,light,plants,decor,fish:{}}
  if(cover!==undefined)design.cover=cover
  if(terrain)design.terrain=terrain
  if(mood)design.mood=mood
  if(air)design.air=air
  return structuredClone(design)
}

const residents=n=>n+' resident'+(n===1?'':'s')
const normalize=text=>text.toLowerCase().replace(/['’]/g,'').replace(/[-_]/g,' ')
function details(index,key,a){
  const [id,spot]=key.split('/')
  const room=rooms.find(r=>r.id===id),tank=lookup('tanks',a.tank)
  if(!room||!tank)return
  const surface=spotLabel(index,id,spot)||tank.name
  const name=a.name||surface
  const fish=Object.keys(a.fish).map(f=>lookup('fish',f)).filter(Boolean)
  const count=countFish(a),water=habitat(a.water)
  const search=normalize([name,surface,room.name,tank.name,tank.gallons+' gal',water,...fish.map(f=>f.name)].join(' '))
  const {issues,advice}=assess(a)
  return {name,surface,room,spot,tank,water,count,search,fish,issues,advice}
}

function card(item,query){
  const {name,surface,room,spot,tank,water,count,fish,issues,advice}=item
  const match=fish.find(f=>normalize(f.name).includes(query))||fish[0]
  const image=match?preview('fish',match):tank.id==='pond'?icon('Waves',36):preview('tanks',tank)
  const location=room.name+(name===surface?'':' · '+surface)
  const action=room.id+':'+esc(spot)
  const alert=issues.length?issues:advice.slice(0,1)
  return `<article class="tank-card">
    <div class="tank-art ${water}">${image}</div>
    <div class="tank-info">
      <small>${icon(roomIcons[room.id],15)} ${location}</small>
      <b>${esc(name)}</b>
      <span>${tank.gallons.toLocaleString('en-US')} gal · ${water} · ${residents(count)}</span>
      ${match?`<span class="tank-species">${esc(match.name)}${fish.length>1?' + '+(fish.length-1)+' more':''}</span>`:''}
    </div>
    ${alert.length?`<div class="tank-alert ${issues.length?'urgent':''}">${icon(issues.length?'AlertTriangle':'Info',17)}<div>${alert.map(esc).join('<br>')}</div></div>`:''}
    <div class="tank-actions">
      <button class="light" data-act="tankView:${action}" aria-label="View ${esc(name)}">${icon('Eye',17)} View</button>
      <button class="primary" data-act="tankEdit:${action}" aria-label="Edit ${esc(name)}">${icon('Pencil',16)} Edit</button>
    </div>
  </article>`
}

export function showTanks(app,home,index){
  const entries=Object.entries(home.tanks).map(([k,a])=>details(index,k,a)).filter(Boolean)
  if(!entries.length){
    app.show('My tanks',`<div class="tank-empty">
      ${preview('tanks',lookup('tanks','box-29'))}
      <h4>Where will your first tank go?</h4>
      <p>Choose a + in a room or start a garden pond in the backyard. Your saved habitats will appear here.</p>
      <button class="primary" data-act="spots">${icon('MapPin',18)} Find a spot</button></div>`)
    return
  }
  entries.sort((a,b)=>b.issues.length-a.issues.length)
  const total=entries.reduce((n,item)=>n+item.count,0)
  app.show('My tanks',`<div class="tank-summary">${homes[index][0]} · ${entries.length} habitat${entries.length===1?'':'s'} · ${residents(total)}</div>
    <label class="tank-search">${icon('Search',19)}<input id="tank-search" type="search" autocomplete="off" aria-label="Search by tank, room or species" placeholder="Search by tank, room or species"></label>
    <div class="tank-results"></div>`,'myTanks','tank-sheet')
  const input=$('#tank-search'),results=$('.tank-results')
  function update(){
    const query=normalize(input.value.trim())
    const matches=entries.filter(item=>item.search.includes(query))
    results.innerHTML=matches.map(item=>card(item,query)).join('')||`<div class="tank-empty" role="status">${icon('Search',28)}
      <h4>No matching tanks</h4><button class="light" type="button">Clear search</button></div>`
    results.scrollTop=0
    if(!matches.length)results.querySelector('button').onclick=()=>{input.value='';update();input.focus()}
  }
  input.oninput=update
  update()
  // Keep the field still as the list narrows, including with a touch keyboard.
  results.style.height=results.scrollHeight+'px'
  if(matchMedia('(pointer:fine)').matches)input.focus()
}
