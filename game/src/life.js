import {assess,lookup} from './catalog.js'

// Only active play advances the clock. The slow decline gives players time
// to remedy an unsafe choice. Ordinary school-size advice is never fatal.
export function tick(a,seconds){
  const losses=[]
  let {targets,warnings}=assess(a)
  a.health??={}
  for(const id of Object.keys(targets)){
    const target=targets[id]
    const old=a.health[id]??100
    const level=old>target?Math.max(target,old-seconds/3):Math.min(target,old+seconds*.55)
    a.health[id]=level
    if(level<=0&&target===0){
      losses.push({name:lookup('fish',id).name,reason:warnings[id]})
      if(--a.fish[id]===0){delete a.fish[id];delete a.health[id]}
      else a.health[id]=45
      // One loss may resolve a capacity or aggression problem for the others.
      ;({targets,warnings}=assess(a))
    }
  }
  return losses
}
export function wellbeing(a){
  return Math.round(Math.min(100,...Object.keys(a.fish).map(id=>a.health?.[id]??100)))
}
