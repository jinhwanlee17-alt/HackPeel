import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, lookup, tanks } from './catalog.js'
import { pieceScale } from './aquascape.js'
import { rockPreset } from './rock.js'
import { collectPieces, nextLink, placeSet, setIssue, starterSets, transformSet } from './piece-sets.js'

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' expected to be near ' + expected)
const radius = (model, p) => model.shape === 'cylinder'
  ? Math.hypot(p.x, p.z) : Math.max(Math.abs(p.x), Math.abs(p.z))
const plant = {cat:'plants', id:'java-fern', x:-.21, z:.12}
const stone = {cat:'decor', id:'seiryu-stone', x:.32, z:-.18}

test('rotation, resizing and translation use a shared pivot in metres with unequal scales', () => {
  // World positions (.15,-.07), (-.14,.09), (.08,.01) have centre (.03,.01).
  const parts = [
    {x:.25, z:-.35, xScale:.6, zScale:.2, angle:1.75*Math.PI},
    {x:-.35, z:.2, xScale:.4, zScale:.45, size:.7},
    {x:.2, z:.04, xScale:.4, zScale:.25, size:1.2, angle:-.43}
  ]
  const original = structuredClone(parts)
  const moved = transformSet(parts, lookup('tanks','box-29'), {
    turn:Math.PI/2, zoom:1.1, dx:.02, dz:-.01
  })
  const expected = [[-.038,-.132],[.138,.187],[.05,-.055]]
  for(const [i, p] of moved.entries()){
    close(p.x*parts[i].xScale, expected[i][0])
    close(p.z*parts[i].zScale, expected[i][1])
    close(p.size, (parts[i].size ?? 1)*1.1)
    close(p.angle, ((parts[i].angle ?? 0) + Math.PI/2) % (2*Math.PI))
  }
  assert.deepEqual(parts, original)
})

test('dragging a group to the rim of any tank stops all members at the same displacement', () => {
  for(const model of tanks){
    const parts = [plant, stone].map(p => ({...p, ...pieceScale(model,p.cat)}))
    for(const [dx,dz] of [[model.width,model.depth],[-model.width,0],[0,-model.depth]]){
      const moved = transformSet(parts,model,{dx,dz})
      const edge = Math.max(...moved.map(p => radius(model,p)))
      assert.ok(edge > .93998 && edge < .940001, model.id)
      const fraction = dx ? (moved[0].x-parts[0].x)*parts[0].xScale/dx
        : (moved[0].z-parts[0].z)*parts[0].zScale/dz
      assert.ok(fraction > 0 && fraction < 1, model.id)
      for(const [i,p] of moved.entries()){
        const start = parts[i]
        close((p.x-start.x)*start.xScale, dx*fraction)
        close((p.z-start.z)*start.zScale, dz*fraction)
      }
    }
  }
})

test('a rotation or resize that cannot fit is rejected without disturbing any member', () => {
  const parts = [-.9,.9].map(x => ({x,z:0,xScale:.6,zScale:.15}))
  const before = structuredClone(parts)
  const model = lookup('tanks','box-55')
  assert.equal(transformSet(parts,model,{turn:Math.PI/2}), null)
  assert.equal(transformSet(parts,model,{zoom:1.1}), null)
  assert.deepEqual(parts,before)
  assert.ok(transformSet(parts,model,{zoom:.8}))
})

test('all starter compositions fit every tank and pond, preserving piece details and spacing', () => {
  const original = structuredClone(starterSets)
  for(const set of starterSets)for(const model of tanks){
    const a = {...defaults(model.id === 'pond'),tank:model.id}
    const context = set.name + ' in ' + model.id
    assert.equal(setIssue(a,set,false),'',context)
    const selected = placeSet(a,set)
    const last = set.pieces.at(-1).cat
    assert.equal(selected,last+'-'+(a[last].length-1),context)
    assert.equal(a.plants.length+a.decor.length,set.pieces.length,context)
    const index = {plants:0,decor:0}
    let dx, dz
    for(const {cat,x,z,...details} of set.pieces){
      const p = a[cat][index[cat]++]
      assert.ok(radius(model,p) <= .940001,context)
      const {xScale,zScale} = pieceScale(model,cat)
      dx ??= (p.x-x)*xScale
      dz ??= (p.z-z)*zScale
      close((p.x-x)*xScale, dx)
      close((p.z-z)*zScale, dz)
      assert.deepEqual(p,{...details,x:p.x,z:p.z,link:1},context)
    }
  }
  assert.deepEqual(starterSets,original)
})

test('a saved rectangular layout can fit a round tank without distorting its footprint', () => {
  const pieces = [[-.94,-.94],[.94,-.94],[.94,.94],[-.94,.94]]
    .map(([x,z]) => ({...stone,x,z,size:1.2}))
  for(const model of tanks.filter(t => t.shape === 'cylinder')){
    const a = {...defaults(),tank:model.id}
    placeSet(a,{pieces})
    const k = (a.decor[1].x-a.decor[0].x)/1.88
    assert.ok(k > 0 && k < 1,model.id)
    for(const [i,p] of a.decor.entries()){
      assert.ok(radius(model,p) <= .940001,model.id)
      close(p.x-a.decor[0].x,k*(pieces[i].x-pieces[0].x))
      close(p.z-a.decor[0].z,k*(pieces[i].z-pieces[0].z))
      assert.equal(p.size,1.2)
    }
  }
})

test('collecting and reusing a group creates independent links, placement and sculpted rock cuts', () => {
  const a = defaults()
  const rock = {...rockPreset('slate'),cuts:[[9,28],[24,-8]]}
  a.decor.push({id:'custom-rock',x:.2,z:.12,link:3,rock})
  a.plants.push({id:'java-fern',x:-.2,z:.12,link:3},{id:'monte-carlo',x:0,z:-.4,link:8})
  const set = {pieces:collectPieces(a,[{cat:'plants',i:0},{cat:'decor',i:0}])}
  assert.deepEqual(set.pieces.map(p => p.cat),['plants','decor'])
  assert.ok(set.pieces.every(p => !('link' in p)))
  assert.equal(nextLink(a),9)
  assert.equal(placeSet(a,set),'decor-1')
  assert.equal(placeSet(a,set),'decor-2')
  assert.deepEqual(a.decor.map(p => p.link),[3,9,10])
  assert.deepEqual(a.plants.map(p => p.link),[3,8,9,10])
  const [source,first,second] = a.decor
  assert.notDeepEqual([first.x,first.z],[second.x,second.z])
  source.rock.cuts[0][1] = 40
  first.rock.cuts[0][1] = -31
  second.rock.cuts.push([19,11])
  assert.deepEqual(set.pieces[1].rock.cuts,[[9,28],[24,-8]])
  assert.deepEqual(first.rock.cuts,[[9,-31],[24,-8]])
  assert.deepEqual(second.rock.cuts,[[9,28],[24,-8],[19,11]])
  assert.deepEqual(source.rock.cuts,[[9,40],[24,-8]])
})

test('reusing one piece from a group places it independently without an old or new link', () => {
  const a = defaults()
  a.plants.push({id:'java-fern',x:0,z:0,link:7})
  const pieces = collectPieces(a,[{cat:'plants',i:0}])
  assert.equal(placeSet(a,{pieces}),'plants-1')
  assert.equal(a.plants[0].link,7)
  assert.ok(!('link' in a.plants[1]))
  assert.ok(Math.hypot(a.plants[1].x,a.plants[1].z) > 0)
})

test('water warnings can be disabled but unavailable pieces and category limits always block a set', () => {
  const a = defaults()
  const reef = {pieces:[stone,{...plant,id:'sunset-sea-fan'}]}
  assert.match(setIssue(a,reef,true),/saltwater/i)
  assert.equal(setIssue(a,reef,false),'')
  assert.equal(setIssue({...a,water:'salt'},reef,true),'')
  assert.match(setIssue({...a,water:'salt'},{pieces:[plant]},true),/freshwater/i)
  for(const safe of [false,true]){
    assert.match(setIssue(a,{pieces:[stone,{...plant,id:'missing'}]},safe),/unavailable/i)
    for(const cat of ['plants','decor']){
      const full = defaults()
      const set = {pieces:[plant,stone,plant]}
      full.plants = Array(62).fill({id:plant.id})
      full.decor = Array(63).fill({id:stone.id})
      assert.equal(setIssue(full,set,safe),'')
      full[cat].push(full[cat][0])
      const before = structuredClone(full)
      assert.match(setIssue(full,set,safe),cat === 'plants' ? /64 plants/ : /64 decorations/)
      assert.deepEqual(full,before)
    }
  }
})
