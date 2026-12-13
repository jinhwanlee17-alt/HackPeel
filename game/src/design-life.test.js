import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, defaults, issue, lookup, preset, tanks } from './catalog.js'
import { blank, constrain, withinTank, position, starter, unavailable, pieceSlots } from './design.js'
import { tick, wellbeing } from './life.js'
import { countFish, fits } from './shared.js'

const tiny = {width: .20, depth: .20}
const desk = {width: .81, depth: .43}
const garden = {pond: true, width: 4.2, depth: 3}

test('new designs start empty and fit the actual surface', () => {
  for (const [surface, id] of [[tiny, 'cube-2'], [desk, 'box-29'], [garden, 'pond']]) {
    const a = blank(surface)
    assert.equal(a.tank, id)
    assert.ok(fits(surface, lookup('tanks', a.tank)))
    assert.equal(countFish(a), 0)
    assert.equal(wellbeing(a), 100)
    assert.deepEqual(tick(a, 600), [])
    assert.deepEqual(assess(a).issues, [])
    assert.equal(a.water, 'fresh')
  }
  const narrow = {width: .8, depth: .26}
  const tank = lookup('tanks', blank(narrow).tank)
  assert.ok(fits(narrow, tank))
  assert.equal(tank.gallons, 10)
})

test('quick start selects safe residents and complete shoals for small tanks', () => {
  const examples = [
    ['cube-2', 'fresh', 'cherry-shrimp'],
    ['box-5', 'fresh', 'halfmoon-betta'],
    ['box-10', 'fresh', 'chili-rasbora'],
    ['box-5', 'salt', 'nassarius-snail'],
    ['box-10', 'salt', 'yellow-clown-goby'],
    ['box-20', 'salt', 'ocellaris-clownfish']
  ]
  for (const [tank, water, id] of examples) {
    const a = starter({...defaults(), tank, water})
    assert.equal(a.fish[id], lookup('fish', id).school, tank + ' ' + water)
    assert.equal(assess(a).health, 100)
    assert.deepEqual(assess(a).issues, [])
  }
})

test('every tank and pond quick start stays healthy through an hour of active play', () => {
  for (const t of tanks) {
    for (const water of t.id === 'pond' ? ['fresh'] : ['fresh', 'salt']) {
      const a = {...defaults(t.id === 'pond'), tank: t.id, water, name: 'Window garden'}
      const before = structuredClone(a)
      const plan = starter(a)
      const scene = t.id + ' ' + water
      assert.deepEqual(a, before, scene)
      assert.equal(plan.name, a.name, scene)
      assert.equal(plan.tank, a.tank, scene)
      assert.equal(plan.water, a.water, scene)
      assert.ok(plan.plants.length && plan.decor.length, scene)
      for (const cat of ['plants', 'decor']) for (const piece of plan[cat]) {
        assert.ok(lookup(cat, piece.id), piece.id)
        assert.ok(Math.abs(piece.x) <= 1 && Math.abs(piece.z) <= 1, scene)
        if(t.shape==='cylinder')assert.ok(Math.hypot(piece.x,piece.z)<=.94001,scene)
        assert.equal(issue(plan, cat, piece.id), '', scene)
      }
      for (const field of ['filter', 'light', 'substrate']) {
        assert.equal(issue(plan, field+'s', plan[field]), '', scene)
      }
      // Below 5 gallons no marine animal fits. Keep the reef garden unstocked.
      if (t.gallons < 5 && water === 'salt') assert.equal(countFish(plan), 0, scene)
      else assert.ok(countFish(plan) > 0, scene)
      const report = assess(plan)
      assert.ok(lookup('filters',plan.filter).capacity>=t.gallons,scene)
      assert.deepEqual(report.issues, [], scene)
      assert.equal(report.health, 100, scene)
      assert.ok(report.load <= 100, scene)
      for (let i = 0; i < 12; i++) assert.deepEqual(tick(plan, 300), [], scene)
      assert.equal(wellbeing(plan), 100, scene)
    }
  }
})

test('resolve a shared overstocking problem before applying further losses',()=>{
  const a={...defaults(),tank:'box-10',fish:{'chili-rasbora':8,'ember-tetra':5}}
  assert.ok(assess(a).load>100)
  assert.equal(tick(a,300).length,1)
  assert.ok(assess(a).load<=100)
})

test('layout positions stay inside the edges of flat and curved tank footprints', () => {
  for (const id of ['box-29', 'cube-2', 'bow-46', 'cylinder-10', 'pond']) {
    const tank = lookup('tanks', id)
    const a = starter({...defaults(), tank: id})
    const check = ({x, z}) => {
      assert.ok(Math.abs(x) <= .94 && Math.abs(z) <= .94)
      if (tank.shape === 'cylinder') assert.ok(Math.hypot(x, z) < .940001)
    }
    check(constrain(100, -50, tank))
    check(constrain(-2, -2, tank))
    check(position(a, 'plants'))
    check(position(a, 'decor'))
    assert.deepEqual(constrain(.2, -.4, tank), {x:.2, z:-.4})
  }
})

test('adding multiple pieces respects the remaining slots for each category', () => {
  for(const surface of [desk,garden]){
    const a=blank(surface)
    for(const [cat,id] of [['decor','dragon-stone'],['plants','anubias-nana']]){
      const item=lookup(cat,id)
      assert.equal(pieceSlots(a,cat),64)
      a[cat]=Array.from({length:59},()=>({id,x:0,z:0}))
      assert.equal(pieceSlots(a,cat),5)
      assert.equal(unavailable(a,surface,cat,item,5),'')
      for(const qty of [0,-1,1.5,NaN,Infinity,6,64])assert.ok(unavailable(a,surface,cat,item,qty))
      assert.equal(a[cat].length,59)
      for(let i=0;i<5;i++)a[cat].push({id,...position(a,cat)})
      assert.equal(pieceSlots(a,cat),0)
      assert.ok(unavailable(a,surface,cat,item,1))
    }
  }
})

test('physical placement and performance limits remain independent of care warnings', () => {
  const a = blank(tiny)
  assert.match(unavailable(a, tiny, 'tanks', lookup('tanks', 'box-500')), /large/)
  assert.equal(unavailable(a, tiny, 'tanks', lookup('tanks', 'cube-2')), '')
  const oscar = lookup('fish', 'oscar')
  assert.equal(unavailable(a, tiny, 'fish', oscar, 1), '')
  assert.ok(issue(a, 'fish', oscar.id))
  a.fish = {'chili-rasbora': 238}
  assert.equal(unavailable(a, tiny, 'fish', oscar, 2), '')
  assert.ok(unavailable(a, tiny, 'fish', oscar, 3))
  for (const cat of ['decor', 'plants']) {
    a[cat] = Array(64).fill({})
    assert.ok(unavailable(a, tiny, cat, {}))
    a[cat].pop()
    assert.equal(unavailable(a, tiny, cat, {}), '')
  }
  for (const temp of [8, 34]) assert.equal(unavailable(a, tiny, 'temp', temp), '')
  for (const temp of [7, 35]) assert.ok(unavailable(a, tiny, 'temp', temp))
})

test('unsafe conditions allow time to act, then remove only the threatened residents', () => {
  const a = {...defaults(), tank: 'box-500', filter: 'estuary-sump', fish: {oscar: 1, 'chili-rasbora': 1}}
  const warning = issue({...a, fish: {oscar: 1}}, 'fish', 'chili-rasbora')
  assert.match(warning, /could eat/)
  for (let i = 0; i < 59; i++) assert.deepEqual(tick(a, 5), [])
  assert.ok(wellbeing(a) < 5)
  assert.equal(a.health.oscar, 100)
  assert.deepEqual(tick(a, 5), [{name:'Chili Rasbora', reason:warning}])
  assert.deepEqual(a.fish, {oscar:1})
  assert.deepEqual(a.health, {oscar:100})
  assert.deepEqual(tick(a, 600), [])
  assert.equal(wellbeing(a), 100)
})

test('restoring compatible conditions reverses decline, including after a save and reload', () => {
  const a = {...defaults(), fish: {'halfmoon-betta':1}, temp: 16}
  assert.deepEqual(tick(a, 180), [])
  assert.equal(wellbeing(a), 40)
  const restored = JSON.parse(JSON.stringify(a))
  restored.temp = 26
  assert.deepEqual(tick(restored, 60), [])
  assert.ok(wellbeing(restored) > 40 && wellbeing(restored) < 100)
  assert.deepEqual(tick(restored, 600), [])
  assert.equal(wellbeing(restored), 100)
  assert.equal(countFish(restored), 1)
  assert.equal(wellbeing(a), 40)
})

test('a small shoal never dies from loneliness and recovers after companions arrive', () => {
  const a = {...defaults(), fish: {'harlequin-rasbora':2}}
  assert.deepEqual(tick(a, 7200), [])
  assert.equal(countFish(a), 2)
  assert.equal(wellbeing(a), assess(a).targets['harlequin-rasbora'])
  assert.ok(wellbeing(a) > 0 && wellbeing(a) < 100)
  a.fish['harlequin-rasbora'] = 6
  assert.deepEqual(tick(a, 60), [])
  assert.equal(wellbeing(a), 100)
})

test('a dangerous tank loses one school member at a time and can still be rescued', () => {
  const a = preset('fresh')
  a.fish = {'chili-rasbora':8}
  a.water = 'salt'
  const losses = tick(a, 300)
  assert.equal(losses.length, 1)
  assert.match(losses[0].reason, /freshwater/)
  assert.equal(countFish(a), 7)
  assert.ok(wellbeing(a) > 0)
  a.water = 'fresh'
  assert.deepEqual(tick(a, 600), [])
  assert.equal(countFish(a), 7)
  assert.equal(wellbeing(a), assess(a).health)
})

test('Move locks the other axis, including at a curved rim', () => {
  const round = {shape:'cylinder'}
  const start = {x:.45,z:-.6}
  for (const axis of ['x','z']) {
    const fixed = axis==='x'?'z':'x'
    for (const delta of [-2,2]) {
      const pos = withinTank(delta,delta,start,axis,round)
      assert.equal(pos[fixed],start[fixed])
      assert.ok(Math.abs(Math.hypot(pos.x,pos.z)-.94)<1e-8)
      assert.equal(Math.sign(pos[axis]),Math.sign(delta))
      const straight = withinTank(delta,delta,start,axis,{shape:'box'})
      assert.equal(straight[fixed],start[fixed])
      assert.equal(Math.abs(straight[axis]),.94)
    }
  }
  assert.deepEqual(withinTank(-.4,.3,start,null,round),{x:-.4,z:.3})
})
