import { lookup,issue,defaults,preset,tanks,filters } from './catalog.js'
import {fits,countFish,clamp} from './shared.js'

export const fields={tanks:'tank',substrates:'substrate',filters:'filter',lights:'light'}
export const habitat=water=>water==='salt'?'Saltwater':water==='fresh'?'Freshwater':'Both waters'

export function blank(surface){
  const a=defaults(!!surface.pond)
  if(!fits(surface,lookup('tanks',a.tank))){
    a.tank=tanks.filter(t=>fits(surface,t)&&t.gallons<=29).sort((a,b)=>b.gallons-a.gallons)[0].id
  }
  return a
}
export function starter(a){
  const t=lookup('tanks',a.tank)
  const plan=preset(t.id==='pond'?'pond':a.water)
  plan.name=a.name
  plan.anchor=a.anchor&&{...a.anchor}
  plan.tank=a.tank
  if(t.gallons>30 && t.id!=='pond'){
    plan.filter=filters.filter(f=>f.shape!=='pond'&&f.capacity>=t.gallons).sort((x,y)=>x.capacity-y.capacity)[0].id
  }
  if(t.gallons<29){
    plan.fish={}
    const fish=a.water==='fresh'?['chili-rasbora','halfmoon-betta','cherry-shrimp']:['ocellaris-clownfish','yellow-clown-goby','nassarius-snail']
    for(const id of fish){
      const qty=lookup('fish',id).school
      if(!issue(plan,'fish',id,qty)){plan.fish[id]=qty;break}
    }
    const scale=Math.max(.3,t.gallons/29)
    for(const k of ['decor','plants'])plan[k]=plan[k].filter((_,i)=>Math.floor((i+1)*scale)!==Math.floor(i*scale))
  }
  for(const p of [...plan.plants,...plan.decor])Object.assign(p,constrain(p.x,p.z,t))
  return plan
}
export const pieceSlots=(a,cat)=>Math.max(0,64-a[cat].length)

export function unavailable(a,s,cat,item,qty=1){
  if(cat==='tanks'&&!fits(s,item))return 'The base is too large for this spot. Try a larger surface.'
  if(cat==='fish'&&countFish(a)+qty>240)return 'This habitat can display up to 240 residents.'
  if(cat==='plants'||cat==='decor'){
    const slots=pieceSlots(a,cat)
    if(!slots)return 'This habitat can display up to 64 items in this category.'
    if(!Number.isInteger(qty)||qty<1||qty>slots)return 'Choose a whole number from 1 to '+slots+'.'
  }
  if(cat==='temp'&&(item<8||item>34))return 'Choose a temperature from 8 to 34 °C.'
  return ''
}
export function constrain(x,z,tank){
  x=clamp(x,-.94,.94);z=clamp(z,-.94,.94)
  if(tank.shape==='cylinder'){
    const radius=Math.max(1,Math.hypot(x,z)/.94)
    x/=radius;z/=radius
  }
  return {x,z}
}
export function withinTank(x,z,start,axis,tank){
  if(!axis)return constrain(x,z,tank)
  // On round tanks clamp only the moving coordinate at the rim.
  const fixed=axis==='x'?start.z:start.x
  const radius=tank.shape==='cylinder'?Math.sqrt(Math.max(0,.94**2-fixed**2)):.94
  return axis==='x'?{x:clamp(x,-radius,radius),z:fixed}:{x:fixed,z:clamp(z,-radius,radius)}
}

export function position(a,cat){
  const others=[...a.decor,...a.plants],tank=lookup('tanks',a.tank)
  let best=-1,point
  // Sample open ground, keeping plants behind the main swimming lane.
  for(let i=0;i<28;i++){
    const p=constrain(Math.random()*1.76-.88,Math.random()*1.6-.8,tank)
    const dist=Math.min(.9,...others.map(o=>Math.hypot(o.x-p.x,(o.z-p.z)*.75)))
    const score=dist-(cat==='plants'?p.z*.14:Math.abs(p.z)*.2)
    if(score>best){point=p;best=score}
  }
  return point
}
