import test from 'node:test'
import assert from 'node:assert/strict'
import { applyBrush, clearLayer, makeTerrain, terrainAt, terrainHeight, terrainPresets } from './terrain.js'

const restore = data => JSON.parse(JSON.stringify(data))
const near = (a,b,tolerance=.00082) => assert.ok(Math.abs(a-b)<=tolerance, a+' differs from '+b)
const dab = (terrain, mode, options={}) =>
  applyBrush(terrain,0,0,{mode,radius:.26,strength:1,...options})

test('absent terrain is flat, and samples clamp to the edge without wrapping',()=>{
  for(const value of [null,undefined,{}]) {
    assert.deepEqual(terrainAt(value,.42,-.33),{height:0,color:null,mix:0})
    assert.equal(terrainHeight(value,1,1),0)
  }
  const edge=applyBrush(null,1,1,{mode:'raise'})
  assert.ok(terrainHeight(edge,1,1)>0)
  assert.equal(terrainHeight(edge,1,1),terrainHeight(edge,4,2))
  assert.equal(terrainHeight(edge,-1,-1),0)
  const out={height:9,color:'#ffffff',mix:1}
  assert.equal(terrainAt(edge,1,1,out),out)
  assert.equal(out.color,null)
  assert.equal(out.mix,0)
  assert.equal(out.height,terrainHeight(edge,1,1))
})

test('the six preset recipes are compact, varied, bounded, and reserve opaque paint for paths',()=>{
  const signatures=new Set()
  assert.equal(makeTerrain('reset'),null)
  for(const {id} of terrainPresets) {
    if(id==='reset') continue
    const bed=makeTerrain(id)
    assert.ok(JSON.stringify(bed).length<48)
    let low=1,high=-1, path=0, bank=0
    const profile=[]
    for(let i=0;i<=24;i++)for(let j=0;j<=16;j++) {
      const x=i/12-1,z=j/8-1
      const {height,color,mix}=terrainAt(bed,x,z)
      assert.equal(height,terrainHeight(bed,x,z))
      assert.ok(height>=-.042 && height<=.37)
      assert.ok(mix>0 && mix<=1)
      assert.match(color,/^#[a-f0-9]{6}$/)
      if(mix>.96)path++
      if(mix<.48)bank++
      low=Math.min(low,height)
      high=Math.max(high,height)
      if(j===8)profile.push(height)
    }
    assert.ok(high-low>.19,id)
    assert.ok(bank>0,id)
    assert.equal(path>0,['river','canyon'].includes(id),id)
    signatures.add(profile.join(','))
  }
  assert.equal(signatures.size,6)
})

test('sculpting has a soft falloff, variable force and bounded floor and peaks',()=>{
  const first=dab(null,'raise')
  const weak=dab(null,'raise',{strength:.25})
  assert.ok(terrainHeight(weak,0,0)>0)
  assert.ok(terrainHeight(weak,0,0)<terrainHeight(first,0,0))
  assert.ok(terrainHeight(first,.15,0)<terrainHeight(first,0,0))
  assert.ok(terrainHeight(first,.15,0)>0)
  assert.equal(terrainHeight(first,.4,0),0)
  assert.equal(dab(first,'lower',{strength:0}),first)
  let bed=first
  for(let i=0;i<20;i++)bed=dab(bed,'raise')
  near(terrainHeight(bed,0,0),.37,1e-10)
  for(let i=0;i<20;i++)bed=dab(bed,'lower')
  near(terrainHeight(bed,0,0),-.042,1e-10)
  assert.equal(terrainHeight(first,0,0),terrainHeight(dab(null,'raise'),0,0))
})

test('brush radius stays physically round in long and deep tanks',()=>{
  const wide=dab(null,'raise',{aspect:3,radius:.31})
  near(terrainHeight(wide,.0625,0),terrainHeight(wide,0,.1875))
  assert.ok(terrainHeight(wide,0,.1875)>0)
  assert.equal(terrainHeight(wide,.1875,0),0)
  const deep=dab(null,'raise',{aspect:.5,radius:.4})
  near(terrainHeight(deep,.25,0),terrainHeight(deep,0,.125))
  assert.ok(terrainHeight(deep,.25,0)>0)
  assert.equal(terrainHeight(deep,0,.25),0)
})

test('level uses the captured height and smoothing samples before changing the stroke',()=>{
  const bed=makeTerrain('islands')
  const level=terrainHeight(bed,-.47,-.26)
  const flat=dab(bed,'level',{level})
  near(terrainHeight(flat,0,0),level)
  const peak=dab(null,'raise',{radius:.015})
  const softened=dab(peak,'smooth')
  assert.ok(terrainHeight(softened,0,0)<terrainHeight(peak,0,0))
  assert.ok(terrainHeight(softened,0,0)>0)
  const adjacent=terrainHeight(softened,1/48,0)
  assert.ok(adjacent>0 && adjacent<=terrainHeight(softened,0,0))
  near(adjacent,terrainHeight(softened,-1/48,0),1e-10)
  assert.ok(terrainHeight(softened,2/48,0)<=adjacent)
})

test('color and height are independent and bare areas never tint interpolated paint black',()=>{
  const hills=dab(null,'raise')
  const red=dab(hills,'paint',{color:'#ff0000',radius:.013})
  const midpoint=terrainAt(red,1/96,0)
  assert.equal(midpoint.color,'#ff0000')
  near(midpoint.mix,.5,1e-9)
  const blue=applyBrush(red,1/48,0,{mode:'paint',strength:1,color:'#0000ff',radius:.013})
  assert.equal(terrainAt(blue,1/96,0).color,'#800080')
  const partial=dab(red,'paint',{strength:.5,color:'#0000ff'})
  assert.equal(terrainAt(partial,0,0).color,'#800080')
  assert.deepEqual(terrainAt(dab(blue,'erase'),0,0),terrainAt(hills,0,0))
  assert.equal(terrainHeight(blue,0,0),terrainHeight(hills,0,0))
  assert.equal(terrainAt(dab(red,'lower'),0,0).color,'#ff0000')
  assert.equal(terrainAt(hills,0,0).color,null)
})

test('clearing either layer removes its preset too and preserves the other after a save',()=>{
  const recipe=makeTerrain('river')
  const sculpted=dab(recipe,'raise')
  const both=dab(sculpted,'paint',{color:'#9087dd'})
  const clean=restore(clearLayer(both,'paint'))
  const flat=restore(clearLayer(both,'height'))
  for(const [x,z] of [[-.85,-.43],[.16,.035],[0,0],[.54,.6]]) {
    const expected=terrainAt(both,x,z)
    assert.deepEqual(terrainAt(clean,x,z),{height:expected.height,color:null,mix:0})
    assert.deepEqual(terrainAt(flat,x,z),{...expected,height:0})
  }
  assert.equal(clearLayer(clean,'height'),null)
  assert.equal(clearLayer(flat,'paint'),null)
  const repainted=dab(clean,'paint',{color:'#08a0da'})
  const justPaint=restore(clearLayer(repainted,'height'))
  assert.deepEqual(justPaint,dab(null,'paint',{color:'#08a0da'}))
  const resculpted=dab(flat,'lower')
  assert.deepEqual(restore(clearLayer(resculpted,'paint')),dab(null,'lower'))
})

test('mixed strokes survive JSON and undo snapshots exactly, including disjoint runs',()=>{
  let bed=makeTerrain('ridge')
  const snapshots=[]
  for(let i=0;i<72;i++) {
    const next=applyBrush(bed,Math.sin(i*.21)*.76,Math.cos(i*.173)*.58,{
      mode:['raise','paint','lower','smooth','erase','level'][i%6],
      radius:.1+(i%4)*.06, strength:(i%5+1)/5, level:.146, aspect:2.5,
      color:i%4===1?'#efedb1':'#02040c'
    })
    snapshots.push([next,JSON.stringify(next)])
    bed=next
  }
  for(const [snapshot,encoded] of snapshots)assert.equal(JSON.stringify(snapshot),encoded)
  const saved=restore(bed)
  for(let j=0;j<=64;j++) for(let i=0;i<=96;i++) {
    const x=i/48-1,z=j/32-1
    assert.deepEqual(terrainAt(saved,x,z),terrainAt(bed,x,z))
  }
  assert.deepEqual(dab(saved,'smooth'),dab(bed,'smooth'))
  assert.ok(JSON.stringify(dab(null,'raise')).length<1024)
})
