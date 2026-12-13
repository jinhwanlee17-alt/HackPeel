import { assess, filters, issue, lights, lookup, occupants, plantedItems, shoalName } from './catalog.js'

export function schoolShortfall(a, id) {
  const fish = lookup('fish', id)
  if (!fish) return 0
  const school = shoalName(fish)
  let missing = fish.school
  for (const [resident, n] of occupants(a)) {
    if (shoalName(resident) === school) missing -= n
  }
  return Math.max(0, missing)
}

export function maxSafeAdd(a, id) {
  const count = Object.values(a.fish).reduce((sum, n) => sum + n, 0)
  let low = 0, high = Math.max(0, 240 - count)
  if (!high || issue(a, 'fish', id, 1)) return 0
  // Increasing quantity can only tighten capacity and territory limits.
  // Query the same rules as the Add button, including fractional bioloads.
  low = 1
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (issue(a, 'fish', id, mid)) high = mid - 1
    else low = mid
  }
  return low
}

// Each patch is an independent choice for this snapshot. Recompute the
// choices after accepting one, especially when two schools compete for space.
export function careSuggestions(a) {
  const report = assess(a)
  const suggestions = []
  if (!report.issues.length && !report.advice.length) return suggestions
  const residents = occupants(a)
  const tank = lookup('tanks', a.tank)
  const pond = tank.id === 'pond'

  function offer(label, description, patch) {
    const after = assess({...a, ...patch})
    const resolved = report.issues.some(s => !after.issues.includes(s)) ||
      report.advice.some(s => !after.advice.includes(s))
    if (resolved) suggestions.push({label, description, patch})
  }

  const min = Math.max(8, ...residents.map(([f]) => f.minTemp))
  const max = Math.min(34, ...residents.map(([f]) => f.maxTemp))
  if (residents.length && min <= max && (a.temp < min || a.temp > max)) {
    const temp = Math.round((min + max) / 2)
    if (!issue(a, 'temp', temp)) {
      offer('Set ' + temp + ' °C', 'This temperature suits every resident.', {temp})
    }
  }

  const filter = lookup('filters', a.filter)
  if (residents.length && (filter?.capacity ?? 0) < tank.gallons) {
    const upgrade = filters.filter(f => (f.shape === 'pond') === pond && f.capacity >= tank.gallons)
      .sort((a, b) => a.capacity - b.capacity)[0]
    if (upgrade && !issue(a, 'filters', upgrade.id)) {
      offer('Use ' + upgrade.name, 'Rated for ' + upgrade.capacity + ' gal, enough for the entire ' +
        (pond ? 'pond.' : 'tank.'), {filter: upgrade.id})
    }
  }

  const light = lookup('lights', a.light)
  const need = Math.max(0, ...plantedItems(a).map(p => lookup('plants', p.id)?.light ?? 0))
  if (need > (light?.intensity ?? 0)) {
    // Keep the same fixture style when it offers the brightness we need.
    const options = lights.filter(l => (l.shape === 'pond') === pond && l.intensity >= need)
    const upgrade = options.find(l => l.shape === light?.shape) ?? options[0]
    if (upgrade && !issue(a, 'lights', upgrade.id)) {
      offer('Use ' + upgrade.name, 'Give all your plants and corals enough light.', {light: upgrade.id})
    }
  }

  const substrate = lookup('substrates', a.substrate)
  if (substrate.group !== 'Sands' && !issue(a, 'substrates', 'river-sand')) {
    offer('Use River Sand', substrate.water === 'both' || substrate.water === a.water
      ? 'Soft sand protects cory catfish as they forage.'
      : 'This sand suits both freshwater and saltwater.', {substrate: 'river-sand'})
  }

  // Clear urgent hazards before proposing any additional livestock.
  if (report.issues.length) return suggestions
  const seen = new Set()
  for (const [fish, count] of residents) {
    const group = shoalName(fish)
    if (fish.school < 2 || seen.has(group)) continue
    const qty = schoolShortfall(a, fish.id)
    if (!qty || qty > maxSafeAdd(a, fish.id)) continue
    seen.add(group)
    offer('Add ' + qty + ' × ' + fish.name, 'Complete a school of ' + fish.school + '.', {
      fish: {...a.fish, [fish.id]: count + qty}
    })
  }
  return suggestions
}
