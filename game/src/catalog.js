import {fish} from './fish.js'
import {tanks, plants, decor, substrates, filters, lights} from './inventory.js'

export {fish, tanks, plants, decor, substrates, filters, lights}

const catalog = {fish, tanks, plants, decor, substrates, filters, lights}
const index = Object.fromEntries(Object.entries(catalog)
  .map(([category, entries]) => [category, new Map(entries.map(item => [item.id, item]))]))
export function lookup(category, id) {
  return index[category]?.get(id)
}

export function defaults(pond = false) {
  return {
    tank: pond ? 'pond' : 'box-29',
    water: 'fresh',
    temp: pond ? 20 : 25,
    fish: {},
    plants: [],
    decor: [],
    substrate: pond ? 'river-gravel' : 'river-sand',
    filter: pond ? 'garden-biofilter' : 'stream-30',
    light: pond ? 'garden-sun' : 'soft-daylight'
  }
}

function layout(...items) {
  return items.map(([id, x, z]) => ({id, x, z}))
}

// The open diagonal through each layout leaves a clear swimming lane.
export function preset(water = 'fresh') {
  if (water === 'pond') return {
    ...defaults(true),
    fish: {'kohaku-koi': 1, 'yamabuki-ogon-koi': 1, 'showa-koi': 1, 'sarasa-comet': 3},
    plants: layout(
      ['white-water-lily', -.63, -.39], ['dwarf-water-lily', -.74, -.13],
      ['red-tiger-lotus', -.52, -.18], ['white-water-lily', .54, .47],
      ['dwarf-water-lily', .73, .32], ['banana-lily', .72, .13],
      ['water-onion', .4, -.73], ['sweet-flag', .56, -.68],
      ['sweet-flag', .66, -.57], ['sweet-flag', -.31, -.8],
      ['sweet-flag', -.45, -.76], ['water-onion', -.6, .44],
      ['water-onion', -.72, .32], ['red-tiger-lotus', -.03, -.72],
      ['jungle-vallisneria', .26, -.74], ['hornwort', -.51, .55]
    ),
    decor: layout(
      ['mossy-boulder', -.52, -.57], ['river-slate', -.38, -.72],
      ['mossy-boulder', .52, -.39], ['willow-snag', .61, -.29],
      ['river-slate', .39, .65], ['mossy-boulder', -.56, .53],
      ['black-basalt', -.71, .41], ['weathered-limestone', .21, -.61]
    )
  }
  if (water === 'salt') return {
    ...defaults(),
    water: 'salt',
    substrate: 'aragonite',
    light: 'lagoon-sun',
    fish: {'ocellaris-clownfish': 2, 'royal-gramma': 1, 'yellow-clown-goby': 1, 'neon-goby': 1},
    plants: layout(
      ['violet-gorgonian', -.67, -.68], ['blue-staghorn', -.45, -.61],
      ['sunset-sea-fan', .61, -.62], ['pink-birdsnest', .81, -.31],
      ['lime-acropora', .32, -.59], ['rose-bubble-anemone', -.53, .19],
      ['green-star-polyps', -.32, .33], ['torch-coral', .39, .23],
      ['frogspawn-coral', .72, .28], ['mushroom-coral', -.75, .42],
      ['sea-lettuce', -.83, -.06], ['red-gracilaria', -.16, -.81]
    ),
    decor: layout(
      ['reef-arch', -.36, -.16], ['reef-rock', -.74, -.24],
      ['coral-cave', .54, -.01], ['weathered-limestone', .74, -.15],
      ['pink-scallop', .15, .54], ['pearl-shell', -.6, .68]
    )
  }
  return {
    ...defaults(),
    light: 'tropical-noon',
    fish: {'neon-tetra': 7, 'ember-tetra': 8, 'honey-gourami': 1},
    plants: layout(
      ['jungle-vallisneria', -.81, -.55], ['amazon-sword', -.63, -.56],
      ['corkscrew-vallisneria', -.45, -.77], ['rotala-rotundifolia', -.28, -.66],
      ['water-wisteria', .33, -.67], ['ludwigia-super-red', .49, -.58],
      ['jungle-vallisneria', .68, -.69], ['java-fern', .8, -.32],
      ['anubias-nana', -.59, -.01], ['dwarf-sagittaria', .62, .35],
      ['bronze-crypt', -.82, .15], ['monte-carlo', -.46, .58],
      ['java-moss', .37, .42], ['dwarf-hairgrass', -.72, .6],
      ['micro-sword', .75, .52], ['dwarf-hairgrass', -.29, .48]
    ),
    decor: layout(
      ['spider-wood', -.46, -.27], ['seiryu-stone', -.56, .21],
      ['seiryu-stone', -.31, .13], ['mopani-wood', .52, -.28],
      ['slate-arch', .47, .03], ['river-slate', .71, .09]
    )
  }
}

// A carpet is one managed layer, independent of the manually placed plants.
export const plantedItems = a => a.cover ? [...a.plants, a.cover] : a.plants
const has = (f, trait) => f.traits.includes(trait)
// Color morphs of the same species belong to a single shoal.
const shoals = new Map()
for (const [name, members] of Object.entries({
  Koi: ['kohaku-koi', 'showa-koi', 'yamabuki-ogon-koi', 'asagi-koi', 'butterfly-koi'],
  Guppies: ['fancy-guppy', 'mosaic-guppy'],
  Platies: ['sunset-platy', 'wagtail-platy'],
  Swordtails: ['green-swordtail', 'red-swordtail'],
  Mollies: ['black-molly', 'dalmatian-molly'],
  'Zebra danios': ['zebra-danio', 'leopard-danio'],
  'White cloud minnows': ['white-cloud-mountain-minnow', 'golden-white-cloud-minnow'],
  'Tiger barbs': ['tiger-barb', 'green-tiger-barb'],
  'Bronze cory cats': ['bronze-cory', 'albino-cory'],
  'Dojo loaches': ['dojo-loach', 'golden-dojo-loach'],
  Discus: ['blue-diamond-discus', 'red-turquoise-discus'],
  'Neocaridina shrimp': ['cherry-shrimp', 'blue-dream-shrimp', 'yellow-goldenback-shrimp']
})) for (const id of members) shoals.set(id, name)
export const shoalName = f => shoals.get(f.id) ?? f.name

export const occupants = a => Object.entries(a.fish).filter(([, n]) => n > 0)
  .map(([id, n]) => [lookup('fish', id), n]).filter(([f]) => f)
const bioload = residents => residents.reduce((sum, [f, n]) => sum + f.load * n, 0)
const waterIssue = (item, water) => item.water === 'both' || item.water === water ? ''
  : item.name + ' needs ' + (item.water === 'fresh' ? 'freshwater.' : 'saltwater.')
const sizeIssue = (f, t) => {
  if (t.gallons < f.minGallons) return f.name + ' needs at least ' + f.minGallons + ' gal as an adult.'
  if (t.id === 'pond' && !f.pond) return f.name + ' needs a sheltered indoor tank.'
  if (f.size >= 10 && !has(f, 'fancy') && t.width < f.size * .024)
    return f.name + ' needs a longer tank for swimming room.'
  return ''
}
const range = (f, temp) => Math.max(0, f.minTemp - temp, temp - f.maxTemp)
const temperatureIssue = (f, temp) => range(f, temp)
  ? f.name + ' needs ' + f.minTemp + '–' + f.maxTemp + ' °C.' : ''
const groupIssue = (f, count) => {
  if (count > 1 && has(f, 'solo')) return 'Keep just one ' + f.name + ' to avoid fights.'
  if (count > 2 && has(f, 'pair')) return 'Keep at most two ' + f.name + ' to avoid fights.'
  return ''
}

// Direction matters. Adding a large predator can put existing small fish at
// risk, while stocking prey in an established predator tank risks the newcomer.
function threat(f, other) {
  if (f.id === other.id) return ''
  if (has(f, 'exclusive')) return f.name + ' needs a species-only tank to prevent attacks.'
  if (has(f, 'betta') && (has(other, 'betta') || has(other, 'labyrinth') || has(other, 'flowing')))
    return f.name + ' may attack ' + other.name + ' as a rival.'
  if (has(f, 'clown') && has(other, 'clown')) return 'Different clownfish varieties may fight over the same territory.'
  if (has(f, 'shark') && has(other, 'shark')) return 'These freshwater sharks will fight over the tank floor.'
  if (has(f, 'tang') && has(other, 'tang')) return 'These tangs may fight over grazing space.'
  if (has(f, 'angel') && has(other, 'angel')) return 'These marine angelfish may fight over territory.'
  if (has(f, 'mbuna') && !has(other, 'mbuna')) return f.name + ' needs a group of robust rock cichlids.'
  if (has(f, 'nipper') && (has(other, 'flowing') || has(other, 'betta')))
    return f.name + ' may nip the fins of ' + other.name + '.'
  if ((has(f, 'hunter') && (other.size <= f.size * .45 || has(other, 'invert')))
    || (has(f, 'koi') && other.size < 10)
    || (has(f, 'fancy') && other.size < 4)
    || (has(f, 'swift') && other.size < 6)
    || (has(f, 'betta') && other.shape === 'shrimp' && other.size < 4))
    return f.name + ' could eat ' + other.name + '.'
  if (has(f, 'bully') && (other.size <= f.size * .72 || has(other, 'gentle') || has(other, 'flowing')))
    return f.name + ' may injure ' + other.name + ' while defending its territory.'
  if ((has(f, 'swift') || has(f, 'koi')) && has(other, 'fancy'))
    return f.name + ' may outcompete slow fancy goldfish for food.'
  return ''
}

const capacityIssue = (total, tank, filter) => {
  if (total > tank.gallons + .0001) return 'Too many fish for ' + tank.gallons + ' gal at adult size.'
  if (total > (filter?.capacity ?? 0) + .0001) return 'Choose a filter rated for at least ' + Math.ceil(total) + ' gal to handle the waste.'
  return ''
}

export function issue(a, category, id, qty = 1) {
  const item = lookup(category, id)
  const residents = occupants(a)
  const tank = lookup('tanks', a.tank)
  const filter = lookup('filters', a.filter)
  if (category === 'water') {
    if (tank.id === 'pond' && id !== 'fresh') return 'The garden pond needs freshwater.'
    for (const [f] of residents) if (waterIssue(f, id)) return waterIssue(f, id)
    for (const p of plantedItems(a)) {
      const plant = lookup('plants', p.id)
      if (plant && waterIssue(plant, id)) return waterIssue(plant, id)
    }
    return waterIssue(lookup('substrates', a.substrate), id)
  }
  if (category === 'temp') {
    for (const [f] of residents) if (range(f, id) > range(f, a.temp)) return temperatureIssue(f, id)
    return ''
  }
  if (!item) return 'Choose an available item.'
  if (category === 'tanks') {
    for (const [f] of residents) {
      const reason = sizeIssue(f, item)
      if (reason && (!sizeIssue(f, tank) || item.gallons < tank.gallons)) return reason
    }
    return item.gallons < tank.gallons ? capacityIssue(bioload(residents), item, {capacity: Infinity}) : ''
  }
  if (category === 'filters' || category === 'lights') {
    if ((item.shape === 'pond') !== (tank.id === 'pond'))
      return item.shape === 'pond' ? 'This equipment belongs in the garden pond.' : 'Choose pond equipment for outdoor use.'
    if (category === 'filters' && item.capacity < (filter?.capacity ?? 0))
      return capacityIssue(bioload(residents), {gallons: Infinity}, item)
    return ''
  }
  if (category !== 'fish') return waterIssue(item, a.water)
  const problem = waterIssue(item, a.water) || sizeIssue(item, tank) || temperatureIssue(item, a.temp)
    || groupIssue(item, (a.fish[id] ?? 0) + qty)
  if (problem) return problem
  for (const [other] of residents) {
    const risk = threat(item, other) || threat(other, item)
    if (risk) return risk
  }
  return capacityIssue(bioload(residents) + qty * item.load, tank, filter)
}

// A target of zero means an uncorrected danger can become fatal over time.
// Undersized schools and poor plant lighting are gentle, nonfatal prompts.
export function assess(a) {
  const residents = occupants(a)
  const tank = lookup('tanks', a.tank)
  const filter = lookup('filters', a.filter)
  const light = lookup('lights', a.light)
  const total = bioload(residents)
  const load = Math.round(100 * total / tank.gallons)
  const capacity = capacityIssue(total, tank, filter)
  const issues = new Set(), advice = new Set()
  const targets = {}, warnings = {}
  const shoalSizes = new Map()
  for (const [f, count] of residents) {
    const name = shoalName(f)
    shoalSizes.set(name, (shoalSizes.get(name) ?? 0) + count)
  }
  const plantsHere = plantedItems(a).map(p => lookup('plants', p.id)).filter(Boolean)
  const plantTypes = new Set(plantsHere.map(p => p.shape))
  const substrate = lookup('substrates', a.substrate)
  const bedIssue = waterIssue(substrate, a.water)
  if (bedIssue) issues.add(bedIssue)
  if (tank.id === 'pond' && a.water !== 'fresh') issues.add('The garden pond needs freshwater.')
  let health = 100
  for (const [f, count] of residents) {
    let danger = waterIssue(f, a.water) || sizeIssue(f, tank) || temperatureIssue(f, a.temp) || groupIssue(f, count)
    if (!danger) {
      for (const [other] of residents) {
        danger = threat(other, f)
        if (danger) break
      }
    }
    danger ||= capacity
    let target = 100
    if (danger) {
      issues.add(danger)
      warnings[f.id] = danger
      target = 0
    }
    if (shoalSizes.get(shoalName(f)) < f.school) {
      advice.add(shoalName(f) + ' feel safer in groups of ' + f.school + ' or more.')
      target = Math.min(target, 82)
    }
    if (has(f, 'coralBiter') && plantTypes.has('coral'))
      advice.add(f.name + ' may graze on your corals.')
    if (f.group === 'Catfish & plecos' && f.name.includes('Cory') && substrate.group !== 'Sands')
      advice.add('Soft sand is gentler on the whiskers of cory catfish.')
    targets[f.id] = target
    health = Math.min(health, target)
  }
  if (capacity) issues.add(capacity)
  let brightest
  for (const plant of plantsHere) {
    const reason = waterIssue(plant, a.water)
    if (reason) issues.add(reason)
    if (plant.light > (light?.intensity ?? 0) && (!brightest || plant.light > brightest.light)) brightest = plant
  }
  if (brightest) advice.add(brightest.name + ' would grow better under a brighter light.')
  if (total && !capacity && filter?.capacity < tank.gallons)
    advice.add('A larger filter will leave room for more fish.')
  return {issues: [...issues], advice: [...advice], load, health, targets, warnings}
}
