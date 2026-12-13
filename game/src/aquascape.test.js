import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { defaults, lookup, plants } from './catalog.js'
import { createAquarium } from './aquatics.js'
import { pieceScale } from './aquascape.js'
import { applyBrush, makeTerrain } from './terrain.js'
import { rockPreset } from './rock.js'

const models = ['box-29', 'cube-2', 'bow-72', 'cylinder-5', 'pond']
const ground = { id: 'monte-carlo', area: 'all', density: 'lush' }
const positions = a => a.group.getObjectByName('Substrate').geometry.attributes.position
const frame = (tank,extra = {},arrange = false) =>
  createAquarium({...defaults(tank === 'pond'),tank,...extra},{arrange,detail:false})

function addedVertices(bare,planted){
  // Both meshes start with soil and gravel. The pond also has perimeter
  // stones after the planting, so the insertion is not always at the end.
  let start = 0
  while(start < bare.array.length && bare.array[start] === planted.array[start])start++
  return {first:Math.floor(start/3),count:planted.count - bare.count}
}

test('all carpet species are batched into the bed and stay inside curved glass',()=>{
  const bare = models.map(tank=>frame(tank))
  for(const [n,plant] of plants.entries()){
    const i = n % models.length
    const tank = models[i], model = lookup('tanks',tank)
    const a = frame(tank,{cover:{...ground,id:plant.id}},true)
    const p = positions(a)
    const {first,count} = addedVertices(positions(bare[i]),p)
    assert(count > 0,plant.name)
    assert.equal(a.pieces.length,0)
    for(let j=first;j<first+count;j++){
      const u=p.getX(j)*2/model.width, v=p.getZ(j)*2/model.depth
      assert(Number.isFinite(u+v+p.getY(j)),plant.name)
      assert(Math.abs(u)<=1 && Math.abs(v)<=1,plant.name)
      if(model.shape==='cylinder')assert(u*u+v*v<=1,plant.name)
      if(model.shape==='bow')assert(v<=1-.352*u*u,plant.name)
    }
    a.dispose()
  }
  for(const a of bare)a.dispose()
})

test('cover density and area change the visible planting',()=>{
  function count(area,density='lush'){
    const a=frame('box-29',{cover:{...ground,area,density}})
    const n=positions(a).count
    a.dispose()
    return n
  }
  const natural=count('all','natural'),all=count('all')
  assert(count('all','sparse')<natural && natural<all)
  for(const zone of ['front','back','sides'])assert(count(zone)<all)
})

test('editing and baked scenery share the same pivot and angle after moving a piece',()=>{
  const setup={
    plants:[{id:'java-fern',x:.34,z:.2,angle:1.43}],
    decor:[{id:'seiryu-stone',x:-.32,z:.2,angle:-2.49}]
  }
  for(const id of models){
    const edited=frame(id,setup,true),baked=frame(id,setup)
    const p=positions(baked)
    let {first}=addedVertices(positions(edited),p)
    assert.equal(edited.pieces.length,2)
    for(const {mesh,i,cat,xScale,zScale} of edited.pieces){
      const state=setup[cat][i]
      assert.deepEqual(pieceScale(lookup('tanks',id),cat),{xScale,zScale})
      assert.equal(mesh.position.x,state.x*xScale)
      assert.equal(mesh.position.z,state.z*zScale)
      assert.equal(mesh.rotation.y,state.angle)
      mesh.updateMatrixWorld()
      const local=mesh.geometry.attributes.position
      for(let j=0;j<local.count;j++){
        const actual=new Vector3().fromBufferAttribute(p,first++)
        const expected=new Vector3().fromBufferAttribute(local,j).applyMatrix4(mesh.matrixWorld)
        assert(actual.distanceTo(expected)<1e-6,id)
      }
    }
    const moved=frame(id,{...setup,decor:[{...setup.decor[0],x:.23,z:-.17,angle:.78}]},true)
    const stone=a=>a.pieces.find(part=>part.cat==='decor').mesh.geometry.attributes.position.array
    assert.deepEqual(stone(edited),stone(moved))
    for(const a of [edited,baked,moved])a.dispose()
  }
})

test('a live terrain stroke updates height, paint and plant pivots in place',()=>{
  const start=makeTerrain('river')
  const raised=applyBrush(start,0,0,{mode:'raise',strength:1})
  const end=applyBrush(raised,0,0,{mode:'paint',strength:1,color:'#3366fe'})
  for(const tank of models){
    const options={terrainEdit:true,detail:false}
    const plan={...defaults(tank==='pond'),tank,cover:ground,plants:[{id:'java-fern',x:0,z:0}]}
    const live=createAquarium({...plan,terrain:start},options)
    const rebuilt=createAquarium({...plan,terrain:end},options)
    const bed=positions(live),pivot=live.pieces[0].mesh.position
    const oldY=pivot.y,oldBed=live.floorAt(0,0)
    live.updateTerrain(end)
    assert.equal(positions(live),bed)
    assert(pivot.y>oldY)
    assert(Math.abs(pivot.y-oldY-live.floorAt(0,0)+oldBed)<1e-7)
    for(const key of ['position','color','normal']){
      const values=a=>a.group.getObjectByName('Substrate').geometry.attributes[key].array
      assert.deepEqual(values(live),values(rebuilt))
    }
    live.updateTerrain(start)
    assert.equal(pivot.y,oldY)
    live.dispose()
    rebuilt.dispose()
  }
})

test('painting a path thins cover without changing the size of the bed',()=>{
  const terrain=makeTerrain('islands')
  const path=applyBrush(terrain,0,0,{mode:'paint',radius:.89,strength:1,color:'#fed9a1'})
  function count(terrain,cover){
    const a=frame('box-29',{terrain,cover})
    const n=positions(a).count
    a.dispose()
    return n
  }
  assert.equal(count(terrain),count(path))
  assert(count(terrain,ground)>count(path,ground))
  assert(count(path,ground)>count(path))
})

test('scaled custom rocks and plants stay inside the glass on steep banks',()=>{
  const rock={...rockPreset('dragon'),width:130,height:140,depth:130}
  for(const tank of models){
    const model=lookup('tanks',tank)
    const x=.81,z=model.shape==='cylinder'?-.46:-.92
    const plan={
      terrain:makeTerrain('terraces'),
      decor:[{id:'seiryu-stone',x,z,size:1.5,angle:.4,rock}],
      plants:[{id:'java-fern',x:-x,z,size:1.5,angle:1.4}]
    }
    const a=frame(tank,plan,true)
    const floor=tank==='pond'?-model.height:0
    for(const {mesh,xScale,zScale,cat} of a.pieces){
      assert.equal(mesh.position.x,xScale*plan[cat][0].x)
      assert.equal(mesh.position.z,zScale*z)
      const point=new Vector3(),p=mesh.geometry.attributes.position
      mesh.updateMatrixWorld()
      for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
        const u=point.x*2/model.width,v=point.z*2/model.depth
        assert(point.y>=floor && point.y<=a.uniforms.uLine.value,tank)
        assert(Math.abs(u)<1 && Math.abs(v)<1,tank)
        if(model.shape==='cylinder')assert(u*u+v*v<=1,tank)
        if(model.shape==='bow')assert(v<=1-.352*u*u,tank)
      }
    }
    a.dispose()
  }
})

test('individual size retains the anchor and lamp mood colors survive a rebuild',()=>{
  const mood={lamp:'#cc6547',tint:'#1a465c',glow:1.36}
  const rock=rockPreset('river')
  const piece={id:'seiryu-stone',x:0,z:0,rock}
  const make=(size,mood)=>frame('box-29',{decor:[{...piece,size}],mood},true)
  const small=make(.5),large=make(1,mood)
  const width=a=>{
    const g=a.pieces[0].mesh.geometry
    g.computeBoundingBox()
    return g.boundingBox.getSize(new Vector3()).x
  }
  assert(Math.abs(width(large)-2*width(small))<1e-6)
  assert.equal(large.uniforms.uLamp.value.getHexString(),mood.lamp.slice(1))
  assert.equal(large.uniforms.uTint.value.getHexString(),mood.tint.slice(1))
  assert.equal(large.uniforms.uBoost.value,small.uniforms.uBoost.value*mood.glow)
  small.dispose()
  large.dispose()
})
