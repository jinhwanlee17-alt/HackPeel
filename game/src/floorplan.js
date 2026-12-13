// A shared, single-storey plan. The north-west corner of the garden is the
// origin in metres. Room meshes use local coordinates about their centres.
function space(id,name,x,z,width,depth) {
  return {id,name,x,z,width,depth}
}
export const rooms = [
  space('living','Living room',9,10,9,8),
  space('kitchen','Kitchen',18,10,9,8),
  space('bedroom','Bedroom',18,24,8,9),
  space('bathroom','Bathroom',1,27,8,9),
  space('studio','Study',1,18,8,9),
  space('backyard','Backyard',0,0,12,10),
  space('dining','Dining room',18,18,9,6),
  space('foyer','Foyer',9,24,9,9),
  space('hall','Hallway',9,18,9,6),
  space('sunroom','Sunroom',1,10,8,8),
  space('laundry','Laundry',27,10,6,8)
]

// Each threshold is recorded once in plan space, for both sides of the wall.
const passages=[
  ['sunroom','backyard',6,10,1.76],
  ['sunroom','living',9,16.03,1.52],
  ['living','kitchen',18,16.03,1.22],
  ['living','hall',13.5,18,1.27],
  ['kitchen','laundry',27,16.03,1.12],
  ['kitchen','dining',22.5,18,1.27],
  ['dining','hall',18,20.72,1.52],
  ['hall','studio',9,22.5,1.12],
  ['hall','foyer',13.5,24,1.52],
  ['foyer','bathroom',9,31.5,1.07],
  ['foyer','bedroom',18,28.5,1.12]
]

export function doorsFor(id) {
  const room=rooms.find(r=>r.id===id)
  return passages.filter(([a,b])=>a===id || b===id).map(([a,b,x,z,width])=>{
    const to=a===id?b:a
    const name=rooms.find(r=>r.id===to).name
    const yaw=x===room.x?Math.PI/2:x===room.x+room.width?-Math.PI/2:z===room.z?0:Math.PI
    return {
      x:x-room.x-room.width/2,z:z-room.z-room.depth/2,
      yaw,width,height:width>1.4?2.35:2.24,to,name
    }
  })
}
