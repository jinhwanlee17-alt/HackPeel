import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, defaults, issue, lookup, preset, fish, decor, plants, filters, lights, substrates, tanks } from './catalog.js'

test('the seven collections are searchable, well formed and renderable', () => {
  for (const [catalog, items] of Object.entries({fish, decor, plants, filters, lights, substrates, tanks})) {
    assert.equal(new Set(items.map(i => i.id)).size, items.length, catalog)
    for (const item of items) {
      assert.equal(lookup(catalog, item.id), item)
      assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      assert.match(item.color, /^#[a-f0-9]{6}$/i)
      assert.ok(item.name && item.group && item.description, item.id)
    }
  }
  for (const f of fish) {
    assert.match(f.accent, /^#[a-f0-9]{6}$/i)
    assert.ok(['fresh', 'salt'].includes(f.water))
    assert.ok(['top', 'middle', 'bottom'].includes(f.zone))
    assert.ok(f.size > 0 && f.load > 0 && f.minGallons > 0 && f.minTemp < f.maxTemp)
    assert.ok(f.school >= 1 && f.pattern && f.shape)
  }
  for (const t of tanks) assert.ok(t.gallons && t.width && t.height && t.depth && t.shape)
  assert.ok(fish.filter(f => !f.traits.includes('invert')).length >= 150)
})

test('every animal has a usable home with room for its entire shoal', () => {
  for (const f of fish) {
    const smallest = tanks.filter(t => t.gallons >= f.minGallons).sort((a,b) => a.gallons - b.gallons)[0]
    const a = defaults(smallest.id === 'pond')
    a.tank = smallest.id
    a.water = f.water
    a.temp = f.minTemp
    if (a.tank !== 'pond') a.filter = 'estuary-sump'
    assert.equal(issue(a, 'fish', f.id, f.school), '', f.name)
    a.fish[f.id] = f.school
    const report = assess(a)
    assert.deepEqual(report.issues, [], f.name)
    assert.equal(report.health, 100, f.name)
    assert.equal(report.targets[f.id], 100)
    assert.ok(report.load > 0 && report.load <= 100)
    assert.equal(issue(a, 'temp', f.maxTemp), '', f.name)
    assert.ok(issue(a, 'temp', f.minTemp - 1), f.name)
    assert.ok(issue(a, 'temp', f.maxTemp + 1), f.name)
    assert.ok(issue(a, 'water', f.water === 'fresh' ? 'salt' : 'fresh'), f.name)
  }
})

test('starter habitats are healthy, fit their footprints, and never share mutable state', () => {
  for (const water of ['fresh', 'salt', 'pond']) {
    const a = preset(water)
    const report = assess(a)
    assert.deepEqual(report.issues, [])
    assert.deepEqual(report.advice, [])
    assert.equal(report.health, 100)
    assert.ok(report.load < 100 && report.load > 0)
    assert.ok(Object.keys(a.fish).length >= 3)
    for (const key of ['tank','substrate','light','filter']) assert.ok(lookup(key+'s', a[key]))
    for (const key of ['plants', 'decor']) for (const p of a[key]) {
      assert.ok(lookup(key, p.id))
      assert.ok(Math.abs(p.x) <= 1 && Math.abs(p.z) <= 1)
      assert.equal(issue(a, key, p.id), '')
    }
    a.plants[0].x = 2
    a.fish.ghost = 5
    assert.notEqual(preset(water).plants[0].x, 2)
    assert.equal(preset(water).fish.ghost, undefined)
    assert.deepEqual(assess(defaults(water === 'pond')).issues, [])
  }
})

test('tiny tanks exclude giant fish and still support a shrimp colony', () => {
  const a = {...defaults(), tank: 'cube-2'}
  assert.match(issue(a, 'fish', 'oscar'), /125 gal/)
  assert.match(issue(a, 'fish', 'silver-arowana'), /500 gal/)
  assert.match(issue(a, 'fish', 'halfmoon-betta'), /5 gal/)
  assert.equal(issue(a, 'fish', 'cherry-shrimp', 5), '')
  assert.match(issue(a, 'fish', 'cherry-shrimp', 6), /Too many/)
  a.fish.oscar = 1
  assert.equal(assess(a).targets.oscar, 0)
  assert.equal(issue(a, 'tanks', 'box-125'), '')
})

test('predation is symmetric on addition and selective in the life simulation', () => {
  const a = {...defaults(), tank: 'box-500', filter: 'estuary-sump'}
  a.fish.oscar = 1
  assert.match(issue(a, 'fish', 'chili-rasbora'), /Oscar could eat Chili Rasbora/)
  a.fish = {'chili-rasbora': 8}
  assert.match(issue(a, 'fish', 'oscar'), /Oscar could eat Chili Rasbora/)
  assert.match(issue(a, 'fish', 'silver-arowana'), /could eat/)
  a.fish.oscar = 1
  const result = assess(a)
  assert.equal(result.health, 0)
  assert.equal(result.targets.oscar, 100)
  assert.equal(result.targets['chili-rasbora'], 0)
  assert.match(result.warnings['chili-rasbora'], /could eat/)
})

test('territory, fin-nipping, shoal size, and pair limits matter', () => {
  const a = {...defaults(), fish: {'halfmoon-betta': 1}}
  assert.match(issue(a, 'fish', 'halfmoon-betta'), /one/)
  assert.match(issue(a, 'fish', 'crowntail-betta'), /rival/)
  assert.match(issue(a, 'fish', 'tiger-barb'), /nip/)
  a.fish = {'harlequin-rasbora': 2}
  const result = assess(a)
  assert.deepEqual(result.issues, [])
  assert.ok(result.health > 0 && result.health < 100)
  assert.match(result.advice[0], /groups of 6/)
  a.fish['harlequin-rasbora'] = 6
  assert.equal(assess(a).health, 100)
  const reef = preset('salt')
  assert.match(issue(reef, 'fish', 'ocellaris-clownfish'), /two/)
  assert.match(issue(reef, 'fish', 'percula-clownfish'), /fight/)
})

test('color variants can school together but unrelated species cannot', () => {
  const a = {...defaults(), fish: {'zebra-danio': 3, 'leopard-danio': 3}}
  assert.deepEqual(assess(a).advice, [])
  a.fish = {'zebra-danio': 3, 'pearl-danio': 3}
  assert.equal(assess(a).advice.length, 2)
})

test('safety checks and ongoing care agree for every pair with overlapping habitat ranges', () => {
  for (const f of fish) for (const g of fish) {
    if (f === g || f.water !== g.water || f.minGallons > 500 || g.minGallons > 500) continue
    const temp = Math.max(f.minTemp, g.minTemp)
    if (temp > Math.min(f.maxTemp, g.maxTemp)) continue
    const a = {...defaults(), tank:'box-500', filter:'estuary-sump', temp, water:f.water, fish:{[f.id]:1}}
    const blocked = Boolean(issue(a, 'fish', g.id))
    a.fish[g.id] = 1
    const report = assess(a)
    assert.equal(blocked, report.issues.length > 0, f.name + ' + ' + g.name)
    assert.equal(blocked, report.health === 0)
  }
})

test('water type, temperature, shelter, and pond equipment are checked', () => {
  const a = defaults()
  assert.match(issue(a, 'fish', 'ocellaris-clownfish'), /saltwater/)
  assert.match(issue(a, 'plants', 'blue-staghorn'), /saltwater/)
  assert.match(issue(a, 'substrates', 'aragonite'), /saltwater/)
  a.plants = [{id:'java-fern', x:0, z:0}]
  assert.match(issue(a, 'water', 'salt'), /Java Fern/)
  assert.match(issue(a, 'fish', 'white-cloud-mountain-minnow'), /16–23/)
  assert.match(issue(a, 'filters', 'garden-biofilter'), /pond/)
  const pond = defaults(true)
  assert.match(issue(pond, 'fish', 'oscar'), /indoor/)
  assert.match(issue(pond, 'water', 'salt'), /freshwater/)
  assert.equal(issue(pond, 'fish', 'kohaku-koi', 3), '')
  assert.match(issue(pond, 'lights', 'soft-daylight'), /pond/)
})

test('component changes cannot silently strand fish in an unsuitable home', () => {
  const a = preset('fresh')
  assert.match(issue(a, 'tanks', 'box-10'), /gal/)
  assert.match(issue(a, 'temp', 29), /°C/)
  assert.match(issue(a, 'water', 'salt'), /freshwater/)
  assert.match(issue(a, 'filters', 'seed-sponge'), /filter/)
  assert.match(issue(a, 'fish', 'ember-tetra', 12), /Too many/)
  assert.equal(issue(a, 'lights', 'moonbeam'), '')
  a.light = 'moonbeam'
  assert.match(assess(a).advice[0], /brighter/)
  a.filter = 'seed-sponge'
  assert.equal(assess(a).health, 0)
  assert.equal(issue(a, 'filters', 'stream-30'), '')
  a.filter = 'stream-30'
  assert.equal(assess(a).health, 100)
})

test('the floor layer participates in water and lighting checks independently of placed plants', () => {
  const a = defaults()
  a.cover = {id:'dwarf-hairgrass', area:'all', density:'lush'}
  assert.match(issue(a,'water','salt'), /Dwarf Hairgrass/)
  assert.ok(assess(a).advice.some(s => s.includes('Dwarf Hairgrass')))
  a.water = 'salt'
  assert.ok(assess(a).issues.some(s => s.includes('Dwarf Hairgrass')))
  assert.equal(a.plants.length,0)
  delete a.cover
  assert.equal(assess(a).issues.length,0)
})
