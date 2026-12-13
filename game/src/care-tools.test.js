import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, defaults, fish, issue, lookup, preset } from './catalog.js'
import { careSuggestions, maxSafeAdd, schoolShortfall } from './care-tools.js'

const patches = (a, key) => careSuggestions(a).map(s => s.patch).filter(p => key in p)

test('school counts include mixed morphs and ignore unrelated fish', () => {
  const a = defaults()
  assert.equal(schoolShortfall(a, 'chili-rasbora'), 8)
  assert.equal(schoolShortfall(a, 'halfmoon-betta'), 1)
  assert.equal(schoolShortfall(a, 'unknown'), 0)
  a.fish = {'zebra-danio': 2, 'leopard-danio': 3, 'pearl-danio': 1}
  assert.equal(schoolShortfall(a, 'zebra-danio'), 1)
  assert.equal(schoolShortfall(a, 'leopard-danio'), 1)
  assert.equal(schoolShortfall(a, 'pearl-danio'), 5)
  a.fish['zebra-danio'] += 3
  assert.equal(schoolShortfall(a, 'leopard-danio'), 0)
  const pond = preset('pond')
  assert.equal(schoolShortfall(pond, 'butterfly-koi'), 0)
})

test('safe quantities match the Add rules for every species and stop at 240 residents', () => {
  for (const f of fish) {
    const a = f.minGallons > 500 ? defaults(true) :
      {...defaults(), tank: 'box-500', filter: 'estuary-sump', water: f.water}
    a.temp = f.minTemp
    const n = maxSafeAdd(a, f.id)
    assert.ok(Number.isInteger(n) && n >= f.school && n <= 240, f.name)
    assert.equal(issue(a, 'fish', f.id, n), '', f.name)
    if (n < 240) assert.ok(issue(a, 'fish', f.id, n + 1), f.name)
  }
  const a = {...defaults(), tank: 'box-500', filter: 'estuary-sump', fish: {'cherry-shrimp': 239}}
  assert.equal(maxSafeAdd(a, 'blue-dream-shrimp'), 1)
  assert.deepEqual(patches(a, 'fish'), [])
  a.fish['cherry-shrimp']++
  assert.equal(maxSafeAdd(a, 'cherry-shrimp'), 0)
})

test('safe counts respect water, temperature, predation, territory and fractional filter loads', () => {
  const a = defaults()
  assert.equal(maxSafeAdd(a, 'unknown'), 0)
  assert.equal(maxSafeAdd(a, 'oscar'), 0)
  assert.equal(maxSafeAdd(a, 'ocellaris-clownfish'), 0)
  assert.equal(maxSafeAdd(a, 'white-cloud-mountain-minnow'), 0)
  assert.equal(maxSafeAdd(a, 'halfmoon-betta'), 1)
  assert.equal(maxSafeAdd({...a, water: 'salt'}, 'ocellaris-clownfish'), 2)
  assert.equal(maxSafeAdd({...a, filter: 'seed-sponge'}, 'neon-tetra'), 3)
  assert.equal(maxSafeAdd({...a, tank: 'cube-2'}, 'cherry-shrimp'), 5)
  const predator = {...a, tank: 'box-500', filter: 'estuary-sump', fish: {oscar: 1}}
  assert.equal(maxSafeAdd(predator, 'chili-rasbora'), 0)
  assert.equal(maxSafeAdd(predator, 'oscar'), 0)
})

test('no suggestions for healthy defaults, ready-made designs or cosmetic changes', () => {
  for (const water of ['fresh', 'salt', 'pond']) {
    assert.deepEqual(careSuggestions(defaults(water === 'pond')), [])
    assert.deepEqual(careSuggestions(preset(water)), [])
  }
  assert.deepEqual(careSuggestions({...defaults(), tank: 'box-500', substrate: 'river-gravel'}), [])
})

test('a mixed school receives exactly one safe top-up and preserves all other residents', () => {
  const a = {...defaults(), fish: {'leopard-danio': 2, 'zebra-danio': 1, 'ramshorn-snail': 1}}
  const [patch, extra] = patches(a, 'fish')
  assert.equal(extra, undefined)
  assert.deepEqual(patch.fish, {...a.fish, 'leopard-danio': 5})
  assert.deepEqual(careSuggestions({...a, ...patch}), [])
  assert.equal(a.fish['leopard-danio'], 2)
  const tight = {...defaults(), tank: 'box-15', fish: {'zebra-danio': 3, 'neon-tetra': 1}}
  assert.deepEqual(patches(tight, 'fish'), [{fish: {...tight.fish, 'zebra-danio': 6}}])
  assert.deepEqual(patches({...tight, fish: {'zebra-danio': 6, 'neon-tetra': 1}}, 'fish'), [])
})

test('a common temperature respects every resident, including one-degree overlaps', () => {
  const a = {...defaults(), temp: 29, fish: {'chili-rasbora': 8, 'white-cloud-mountain-minnow': 8}}
  assert.deepEqual(patches(a, 'temp'), [{temp: 23}])
  assert.deepEqual(careSuggestions({...a, temp: 23}), [])
  const warm = {...defaults(), temp: 16, fish: {'neon-tetra': 4, 'chili-rasbora': 4}}
  const [{temp}] = patches(warm, 'temp')
  assert.ok(temp >= 23 && temp <= 26)
  assert.deepEqual(patches(warm, 'fish'), [])
  const noOverlap = {...a, tank: 'box-90', filter: 'falls-90',
    fish: {'blue-diamond-discus': 5, 'white-cloud-mountain-minnow': 8}}
  assert.deepEqual(patches(noOverlap, 'temp'), [])
})

test('upgrade filtration on existing demand and advice, never as a cure for tank size', () => {
  const a = {...defaults(), fish: {'neon-tetra': 6}, filter: 'seed-sponge'}
  assert.ok(assess(a).issues.length)
  const [upgrade] = patches(a, 'filter')
  assert.equal(lookup('filters', upgrade.filter).capacity, 30)
  assert.deepEqual(careSuggestions({...a, ...upgrade}), [])
  assert.deepEqual(patches({...a, filter: 'twin-sponge'}, 'filter'), [upgrade])
  assert.deepEqual(patches({...a, fish: {'neon-tetra': 29}}, 'filter'), [])
})

test('lighting includes ground cover and pond suggestions use outdoor equipment', () => {
  const a = {...defaults(), cover: {id: 'dwarf-hairgrass', density: 80, area: 'full'}}
  const [upgrade] = patches(a, 'light')
  assert.equal(lookup('lights', upgrade.light).intensity, 3)
  assert.deepEqual(careSuggestions({...a, ...upgrade}), [])
  const pond = {...preset('pond'), filter: 'lily-biofalls', light: 'pond-moon'}
  assert.deepEqual(patches(pond, 'light'), [{light: 'garden-sun'}])
  assert.deepEqual(patches(pond, 'filter'), [{filter: 'garden-biofilter'}])
  assert.equal(maxSafeAdd(pond, 'neon-tetra'), 0)
  const smallShoal = {...defaults(true), fish: {'kohaku-koi': 1, 'showa-koi': 1}}
  assert.deepEqual(patches(smallShoal, 'fish'), [{fish: {'kohaku-koi': 2, 'showa-koi': 1}}])
})

test('suggestions do not mutate the design and each patch resolves current advice or danger', () => {
  const a = {...defaults(), fish: {'bronze-cory': 2}, substrate: 'river-gravel',
    light: 'moonbeam', plants: [{id: 'micro-sword', x: 0, z: -.4}], filter: 'twin-sponge'}
  const original = structuredClone(a)
  const before = assess(a)
  const options = careSuggestions(a)
  assert.deepEqual(options.map(o => Object.keys(o.patch)[0]).sort(), ['filter','fish','light','substrate'])
  for (const {label, description, patch} of options) {
    assert.ok(label && description)
    const after = assess({...a, ...patch})
    assert.deepEqual(after.issues, [])
    assert.ok(after.advice.length < before.advice.length)
  }
  assert.deepEqual(a, original)
})
