import test from 'node:test'
import assert from 'node:assert/strict'
import { tanks,defaults,lookup } from './catalog.js'
import { createAquarium } from './aquatics.js'
import { airPattern,springStroke,clearAir,fitSpring,maxSprings } from './bubble-trails.js'
import { makeTerrain } from './terrain.js'
import { copyDesign } from './my-tanks.js'

test('bubble patterns and converted origins fit every tank shape',()=>{
  for(const model of tanks){
    for(const preset of ['wall','arc','rings','twins']){
      const points=airPattern(preset,model)
      assert(points.length>=5 && points.length<=maxSprings)
      for(const [x,z] of [...points,fitSpring(.95,.95,model)]){
        assert(Math.abs(x)<1&&Math.abs(z)<1)
        if(model.shape==='cylinder')assert(Math.hypot(x,z)<.91)
        if(model.shape==='bow')assert(z<1-.352*x*x)
      }
    }
  }
})

test('trail drawing and erasing work on independent snapshots with a firm rendering limit',()=>{
  const tank=lookup('tanks','box-29')
  const a=springStroke(clearAir,.1,.3,tank)
  assert.deepEqual(clearAir.points,[])
  assert.equal(springStroke(a,.102,.3,tank),a)
  assert.deepEqual(springStroke(a,.11,.28,tank,true),clearAir)
  assert.equal(a.points.length,1)
  let state=a
  for(let i=0;i<20;i++)for(let j=0;j<20;j++)state=springStroke(state,-1+i*.1,-1+j*.1,tank)
  assert.equal(state.points.length,maxSprings)
})

test('a single live mesh follows sculpted ground and the entire design can be copied independently',()=>{
  const state={...defaults(),terrain:makeTerrain('islands'),air:{...clearAir,points:[[-.47,-.26]]},mood:{tint:'#335578'}}
  const copy=copyDesign(state)
  const preview=createAquarium(state,{airEdit:true,terrainEdit:true})
  const mesh=preview.group.getObjectByName('Bubble trails')
  const attr=mesh.geometry.attributes.position
  const x=attr.getX(0),z=attr.getZ(0)
  assert(Math.abs(attr.getY(0)-preview.floorAt(x,z))<.01)
  const count=mesh.geometry.drawRange.count
  copy.air.points.push([0,.5])
  preview.setAir(copy.air)
  assert.equal(mesh.geometry.drawRange.count,count*2)
  assert.equal(state.air.points.length,1)
  assert.deepEqual(copy.terrain,state.terrain)
  assert.deepEqual(copy.mood,state.mood)
  preview.setAir(clearAir)
  assert.equal(mesh.visible,false)
  preview.dispose()
})
