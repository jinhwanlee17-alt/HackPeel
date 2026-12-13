import {lookup,issue} from './catalog.js'
import {rockPreset} from './rock.js'
import {pieceScale} from './aquascape.js'

const decor=(id,x,z,size=1,angle=0)=>({cat:'decor',id,x,z,size,angle})
const plant=(id,x,z,size=1,angle=0)=>({cat:'plants',id,x,z,size,angle})
const rock=(style,x,z,size=1,angle=0)=>({...decor('custom-rock',x,z,size,angle),rock:rockPreset(style)})

export const starterSets=[
  {name:'Highland pass',pieces:[
    rock('seiryu',-.15,-.16,1.4,.37),rock('basalt',.09,.05,.98,-.45),rock('slate',-.25,.24,.68,.2),
    plant('dwarf-hairgrass',-.05,.35,.82),plant('java-fern',.22,-.28,.91),plant('monte-carlo',.23,.16,.81)
  ]},
  {name:'Sunken shrine',pieces:[
    decor('garden-pagoda',.02,-.02,1.21),rock('river',-.2,.13,.65),rock('river',.25,.01,.53),
    plant('red-tiger-lotus',-.23,-.38,.9),plant('brazilian-pennywort',.16,-.4,.81),plant('green-crypt',-.29,.24,.65)
  ]},
  {name:'Root garden',pieces:[
    decor('spider-wood',-.07,-.01,1.38,-.7),plant('anubias-nana',.04,.12,.79),
    plant('christmas-moss',-.16,.16,.81),plant('ludwigia-super-red',-.15,-.35,1.1),plant('bucephalandra',.18,-.21,.73)
  ]},
  {name:'Coral gate',pieces:[
    decor('reef-arch',0,0,1.27),plant('sunset-sea-fan',-.21,-.34,1.18,.34),
    plant('lime-acropora',.16,-.25,.86),plant('pink-birdsnest',.24,.07,.71),plant('mushroom-coral',-.18,.23,.57)
  ]},
  {name:'Desert spires',pieces:[
    rock('dragon',-.13,.03,1.32),rock('sandstone',.12,-.1,1.1,.35),rock('river',-.29,.32,.6),
    rock('slate',.26,.1,.75,-.3),decor('rose-quartz',.03,.27,.5)
  ]}
]

export function setIssue(a,set,safe){
  if(!Array.isArray(set?.pieces)||!set.pieces.length||set.pieces.some(p=>!['plants','decor'].includes(p?.cat)
    || !Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.max(Math.abs(p.x),Math.abs(p.z))>1))
    return 'This set contains an unavailable piece.'
  for(const cat of ['plants','decor']){
    if(a[cat].length+set.pieces.filter(p=>p.cat===cat).length>64)return 'This set would exceed the limit of 64 '+(cat==='plants'?'plants.':'decorations.')
  }
  for(const {cat,id} of set.pieces){
    if(!lookup(cat,id))return 'This set contains an unavailable piece.'
    if(safe){
      const reason=issue(a,cat,id)
      if(reason)return reason
    }
  }
  return ''
}

export function nextLink(a){
  return 1+Math.max(0,...[...a.decor,...a.plants].map(p=>p.link||0))
}

export function collectPieces(a,parts){
  return parts.map(({cat,i})=>{
    const {link,...piece}=a[cat][i]
    return structuredClone({...piece,cat})
  })
}

function inside(p,tank){
  return tank.shape==='cylinder'?Math.hypot(p.x,p.z)<=.9400001:Math.max(Math.abs(p.x),Math.abs(p.z))<=.9400001
}

// Do all transforms in metres so a mixed cluster stays rigid even on a
// long shallow tank. Clamp one common displacement at a curved rim.
export function transformSet(parts,model,{dx=0,dz=0,turn=0,zoom=1}){
  const mean=axis=>parts.reduce((s,p)=>s+p[axis]*p[axis+'Scale'],0)/parts.length
  const cx=mean('x'),cz=mean('z'),co=Math.cos(turn),si=Math.sin(turn)
  const moved=parts.map(p=>{
    const x=p.x*p.xScale-cx,z=p.z*p.zScale-cz
    const value=!turn&&zoom===1?{x:p.x,z:p.z}:{x:(cx+zoom*(x*co+z*si))/p.xScale,z:(cz+zoom*(z*co-x*si))/p.zScale}
    if(turn)value.angle=((p.angle||0)+turn)%(2*Math.PI)
    if(zoom!==1)value.size=Math.round((p.size??1)*zoom*10000)/10000
    return value
  })
  const at=t=>moved.map((p,i)=>({...p,x:p.x+dx*t/parts[i].xScale,z:p.z+dz*t/parts[i].zScale}))
  const fit=points=>points.every(p=>inside(p,model))
  if(!fit(moved))return null
  if(!dx&&!dz)return moved
  const end=at(1)
  if(fit(end))return end
  let lo=0,hi=1
  for(let i=0;i<20;i++){
    const t=(lo+hi)/2
    if(fit(at(t)))lo=t
    else hi=t
  }
  return at(lo)
}

// Try the centre, then a small grid of open sites. Only shrink the footprint
// when bringing a rectangular composition into a round tank.
export function placeSet(a,set){
  const tank=lookup('tanks',a.tank),copy=structuredClone(set.pieces)
  const existing=[...a.plants,...a.decor]
  const link=copy.length>1?nextLink(a):null
  const scaled=copy.map(p=>({...p,...pieceScale(tank,p.cat)}))
  let best,score=-Infinity
  for(const k of [1,.85,.7,.55,.4]){
    const shape=scaled.map(p=>({...p,x:p.x*k,z:p.z*k}))
    if(!shape.every(p=>inside(p,tank)))continue
    const cx=shape.reduce((n,p)=>n+p.x*p.xScale,0)/shape.length
    const cz=shape.reduce((n,p)=>n+p.z*p.zScale,0)/shape.length
    for(const x of [0,-.21,.21,-.38,.38])for(const z of [0,-.2,.2]){
      const target=transformSet(shape,tank,{dx:x*tank.width-cx,dz:z*tank.depth-cz})
      if(!target)continue
      let gap=2
      for(const p of target)for(const q of existing)gap=Math.min(gap,Math.hypot(p.x-q.x,(p.z-q.z)*tank.depth/tank.width))
      const merit=gap-.05*Math.hypot(x,z)
      if(merit>score){best=target;score=merit}
    }
    if(best)break
  }
  let selection
  for(const [i,{cat,...piece}] of copy.entries()){
    Object.assign(piece,best[i])
    if(link)piece.link=link
    a[cat].push(piece)
    selection=cat+'-'+(a[cat].length-1)
  }
  return selection
}
