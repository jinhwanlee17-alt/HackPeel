import test from 'node:test'
import assert from 'node:assert/strict'
import {createRoom,rooms,doorsFor} from './interiors.js'
import {tanks} from './inventory.js'

const footprint = s => {
  const turned = Math.abs(Math.sin(s.yaw))>.5
  const dx=(turned?s.depth:s.width)/2, dz=(turned?s.width:s.depth)/2
  return {minX:s.x-dx,maxX:s.x+dx,minZ:s.z-dz,maxZ:s.z+dz}
}
const overlaps=(a,b)=>a.maxX>b.minX && a.minX<b.maxX && a.maxZ>b.minZ && a.minZ<b.maxZ

// Save keys are room id + surface id. Keep every placement from the original
// six rooms even when a home is rearranged or a room faces a different wall.
const originalSlots={
  living:'credenza coffee end desk media alcove console gallery',
  kitchen:'prep buffet island dining pantry console gallery',
  bedroom:'left right dresser chest vanity drawers console gallery',
  bathroom:'counter bench chest towels console gallery',
  studio:'desktop library workbench cart supply console gallery',
  backyard:'pond potting bench planter patio terrace'
}

// Flood-fill a tour even with every floor location filled. Use the same
// avatar radius and spawn search grid used by the first-person controller.
function checkTour(room) {
  const {bounds:b,obstacles,doors,surfaces,camera}=room
  const walls=[...obstacles,...surfaces.filter(s=>s.floor).map(footprint)]
  const clear=(x,z)=> x>=b.minX+.23 && x<=b.maxX-.23 && z>=b.minZ+.23 && z<=b.maxZ-.23 &&
    !walls.some(o=>x>o.minX-.23 && x<o.maxX+.23 && z>o.minZ-.23 && z<o.maxZ+.23)
  let start,best=Infinity
  for(let x=b.minX;x<b.maxX;x+=.22) for(let z=b.minZ;z<b.maxZ;z+=.22) {
    const d=(camera.position[0]-x)**2+(camera.position[2]-z)**2
    if(d<best && clear(x,z)) {best=d;start={x,z}}
  }
  assert.ok(start,'The player needs room to spawn')
  const reached=[start],seen=new Set()
  for(const {x,z} of reached) for(const [dx,dz] of [[-.12,0],[.12,0],[0,-.12],[0,.12]]) {
    const xx=x+dx, zz=z+dz
    const key=Math.round(xx*100)*10000+Math.round(zz*100)
    if(seen.has(key))continue
    seen.add(key)
    if(clear(xx,zz)) reached.push({x:xx,z:zz})
  }
  for(const door of doors) {
    const x=door.x+.85*Math.sin(door.yaw),z=door.z+.85*Math.cos(door.yaw)
    assert.ok(reached.some(p=>(p.x-x)**2+(p.z-z)**2<.23**2),'Cannot line up with '+door.name)
    assert.ok(clear(x,z),'Door to '+door.name+' is obstructed')
    const threshold=footprint({...door,x,z,depth:1.22})
    assert.ok(!walls.some(o=>overlaps(o,threshold)),'Furniture blocks doorway to '+door.name)
  }
  for(const spot of surfaces) {
    assert.ok(reached.some(p=>(p.x-spot.x)**2+(p.z-spot.z)**2<2.15**2),'Cannot approach '+spot.name)
  }
}

test('Every door has a matching door on the same shared wall in the floor plan',()=>{
  const center=(r,d)=>[r.x+r.width*.5+d.x,r.z+r.depth*.5+d.z]
  assert.ok(rooms.length>=10)
  assert.equal(new Set(rooms.map(r=>r.id)).size,rooms.length)
  for(const room of rooms){
    for(const other of rooms) {
      if(room===other)continue
      assert.ok(room.x>=other.x+other.width || room.x+room.width<=other.x ||
        room.z>=other.z+other.depth || room.z+room.depth<=other.z,'Plan overlap with '+other.name)
    }
    for(const d of doorsFor(room.id)){
      const dest=rooms.find(r=>r.id===d.to)
      const back=doorsFor(dest.id).find(e=>e.to===room.id)
      assert.ok(back,'Missing return passage')
      assert.deepEqual(center(room,d),center(dest,back))
      assert.equal(d.width,back.width)
      assert.equal(d.height,back.height)
      assert.ok(Math.abs(Math.cos(d.yaw-back.yaw)+1)<.0001)
      if(Math.abs(Math.sin(d.yaw))>.5) {
        assert.equal(Math.abs(d.x),room.width/2)
        assert.ok(Math.abs(d.z)+d.width/2<room.depth/2)
      } else {
        assert.equal(Math.abs(d.z),room.depth/2)
        assert.ok(Math.abs(d.x)+d.width/2<room.width/2)
      }
    }
  }
})

function checkCamera({camera,group}) {
  const [x,y,z]=camera.position
  const radius=Math.hypot(x,z)
  // An orbit has constant elevation. Detect fixtures that intersect the
  // path at any angle, including lamp shades and the edges of tree crowns.
  for(const mesh of group.children) {
    if(mesh.material.transparent)continue
    const vertices=mesh.geometry.attributes.position
    for(let i=0;i<vertices.count;i++) {
      const dy=vertices.getY(i)-y
      if(Math.abs(dy)>.24) continue
      const dr=Math.hypot(vertices.getX(i),vertices.getZ(i))-radius
      if(dr>.05)continue // Facing inward, the window curtains are behind us.
      assert.ok(dr*dr+dy*dy>.24**2,'Camera crosses '+mesh.name)
    }
  }
}

for(let house=0;house<5;house++) {
  test('Home '+(house+1)+' has a connected tour and usable placement sites',()=>{
    const doors=new Map(),coverage=new Set()
    for(const {id} of rooms) {
      const room=createRoom(house,id)
      try {
        checkTour(room)
        checkCamera(room)
        assert.deepEqual(room.doors,doorsFor(id),'Home style moved a doorway')
        doors.set(id,room.doors.map(d=>d.to))
        const sites=room.surfaces
        assert.equal(new Set(sites.map(s=>s.id)).size,sites.length,'Duplicate save slot')
        for(const slot of originalSlots[id]?.split(' ')||[]) {
          assert.ok(sites.some(s=>s.id===slot),'Missing old save slot '+id+'/'+slot)
        }
        assert.ok(sites.length>=5)
        assert.equal(sites.filter(s=>s.pond).length,id==='backyard'?1:0)
        for(const site of sites) {
          const rect=footprint(site)
          assert.ok(!sites.some(other=>site!==other && overlaps(rect,footprint(other))),site.name+' overlaps another tank')
          const obstructions=room.obstacles.filter(o=>overlaps(o,rect))
          assert.equal(obstructions.length,site.floor?0:1,site.name+' overlaps other furniture')
          const options=tanks.filter(t=>Boolean(site.pond)===(t.id==='pond') &&
            t.width<=site.width+.005 && t.depth<=site.depth+.005)
          assert.ok(options.length,site.name+' cannot hold a tank')
          for(const t of options)coverage.add(t.id)
        }
      } finally {
        room.dispose()
        assert.equal(room.group.children.length,0)
      }
    }
    assert.equal(coverage.size,tanks.length)
    const reachable=new Set(['living'])
    for(const id of reachable)for(const dest of doors.get(id)) {
      assert.ok(doors.get(dest)?.includes(id),id+' needs a return path from '+dest)
      reachable.add(dest)
    }
    assert.equal(reachable.size,rooms.length)
  })
}
