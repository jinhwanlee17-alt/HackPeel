import {data} from './shared.js'
let context, master, ambience
function start(){
  if(!data.settings.sound || !window.AudioContext) return
  if(context){if(context.state==='suspended')context.resume(); return}
  const c=context=new AudioContext()
  master=c.createGain()
  master.gain.value=.55
  master.connect(c.destination)
  // Soft filtered water and slow changes of current.
  const buffer=c.createBuffer(1,c.sampleRate*6,c.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  const src=c.createBufferSource(), low=c.createBiquadFilter()
  src.buffer=buffer; src.loop=true; low.frequency.value=380
  ambience=c.createGain()
  ambience.gain.value=.115
  src.connect(low).connect(ambience).connect(master)
  const tide=c.createOscillator(), amount=c.createGain()
  tide.frequency.value=.093; amount.gain.value=.054
  tide.connect(amount).connect(ambience.gain); tide.start(); src.start()
  setInterval(()=>{if(!document.hidden && data.settings.sound && Math.random()<.44) bubble(350+Math.random()*390,.018)},1750)
}
function bubble(frequency,level,delay=0){
  if(!context||!data.settings.sound) return
  const c=context,t=c.currentTime+delay,osc=c.createOscillator(),g=c.createGain()
  osc.frequency.setValueAtTime(frequency,t)
  osc.frequency.exponentialRampToValueAtTime(frequency*1.65,t+.09)
  g.gain.setValueAtTime(.00001,t)
  g.gain.exponentialRampToValueAtTime(level,t+.014)
  g.gain.exponentialRampToValueAtTime(.00001,t+.19)
  osc.connect(g).connect(master); osc.start(t); osc.stop(t+.21)
}
export function clickSound(double=false){
  start(); bubble(double?410:530,.13)
  if(double)bubble(640,.09,.09)
}
export function syncAudio(){
  if(master)master.gain.setTargetAtTime((document.hidden||!data.settings.sound)?0:.55,context.currentTime,.05)
}
document.addEventListener('visibilitychange',syncAudio)
