import {rooms,doorsFor} from './floorplan.js'
import {homes,icon,roomIcons} from './shared.js'

export function floorPlan(app,home,index,room){
  const width=Math.max(...rooms.map(r=>r.x+r.width))
  const depth=Math.max(...rooms.map(r=>r.z+r.depth))
  const links=rooms.flatMap(r=>doorsFor(r.id).filter(d=>r.id<d.to).map(d=>{
    const x=r.x+r.width*.5+d.x,z=r.z+r.depth*.5+d.z
    return `<g transform="translate(${x} ${z}) rotate(${d.yaw*180/Math.PI})">
      <path d="M${-d.width/2} 0h${d.width}" stroke="#edf6ed" stroke-width=".55"/>
      <path d="M${-d.width/2} 0v${d.width}a${d.width} ${d.width} 0 0 0 ${d.width} ${-d.width}" stroke="#608982" stroke-width=".085" fill="none"/>
    </g>`
  })).join('')
  const saved=Object.keys(home.tanks)
  const buttons=rooms.map(r=>{
    const count=saved.filter(k=>k.startsWith(r.id+'/')).length
    return `<button data-act="room:${r.id}" class="${room.id===r.id?'on':''}" style="top:${r.z/depth*100}%;left:${r.x/width*100}%;width:${r.width/width*100}%;height:${r.depth/depth*100}%">
      ${icon(roomIcons[r.id])}${r.name}${count?`<em>${icon('Fish',12)}${count}</em>`:''}</button>`
  }).join('')
  app.show(homes[index][0],`<div class="map" style="aspect-ratio:${width}/${depth}">${buttons}<svg viewBox="0 0 ${width} ${depth}">${links}</svg>
    <div class="map-label">${icon('Map',24)} Floor plan <small>${rooms.length} spaces · ${saved.length} habitat${saved.length===1?'':'s'}</small></div></div>
    <p>Choose a room to visit it. The highlighted room is where you are.</p>`,'map','map-sheet')
}
