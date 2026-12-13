import { Play, Settings, Volume2, VolumeX, Maximize, Minimize, X, House, Check, ChevronLeft, ChevronRight, ChevronDown, ArrowRight, ArrowLeft, Save, Footprints, Info, CircleHelp, Plus, Minus, Fish, Waves, Droplets, Lamp, Filter, Box, Shell, Sprout, Search, FishSymbol, BedDouble, Sofa, CookingPot, Bath, BookOpen, Trees, RotateCcw, RotateCw, Undo2, Redo2, Trash2, Pencil, Move, Eye, SlidersHorizontal, HeartPulse, AlertTriangle, ShieldCheck, ShieldOff, Thermometer, CircleCheck, Sparkles, Hand, Mouse, Pointer, Orbit, MapPin, Menu, LayoutGrid, Layers, Settings2, Mountain, Lightbulb, ArrowUpRight, Crosshair, DoorOpen, ScanLine, Camera, Download, Copy, Move3d, RefreshCw, ArrowLeftRight, List, Utensils, WashingMachine, DoorClosed, Map, Sun, Waypoints, Star, Stamp, Leaf, ArrowBigUp, ArrowBigDown, Paintbrush, Eraser, Palette, FlipHorizontal2, Group, Ungroup, EyeOff, Shapes, BookMarked, Shuffle, ArrowDownToLine } from 'lucide'
const icons = { Play, Settings, Volume2, VolumeX, Maximize, Minimize, X, House, Check, ChevronLeft, ChevronRight, ChevronDown, ArrowRight, ArrowLeft, Save, Footprints, Info, CircleHelp, Plus, Minus, Fish, Waves, Droplets, Lamp, Filter, Box, Shell, Sprout, Search, FishSymbol, BedDouble, Sofa, CookingPot, Bath, BookOpen, Trees, RotateCcw, RotateCw, Undo2, Redo2, Trash2, Pencil, Move, Eye, SlidersHorizontal, HeartPulse, AlertTriangle, ShieldCheck, ShieldOff, Thermometer, CircleCheck, Sparkles, Hand, Mouse, Pointer, Orbit, MapPin, Menu, LayoutGrid, Layers, Settings2, Mountain, Lightbulb, ArrowUpRight, Crosshair, DoorOpen, ScanLine, Camera, Download, Copy, Move3d, RefreshCw, ArrowLeftRight, List, Utensils, WashingMachine, DoorClosed, Map, Sun, Waypoints, Star, Stamp, Leaf, ArrowBigUp, ArrowBigDown, Paintbrush, Eraser, Palette, FlipHorizontal2, Group, Ungroup, EyeOff, Shapes, BookMarked, Shuffle, ArrowDownToLine }
export function icon(name,size=21){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='Play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">${icons[name].map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')} />`).join('')}</svg>`
}
export const $=s=>document.querySelector(s)
export const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export const btn=(action,symbol,label,style='glass circle',size=21)=>`<button class="${style}" data-act="${action}" title="${esc(label)}" aria-label="${esc(label)}">${icon(symbol,size)}</button>`
export const homes=[
  ['Willow Cottage','Sunlit oak & sage'],
  ['Driftwood Bay','Breezy coastal whites'],
  ['Brickline Loft','Exposed brick & steel'],
  ['Pinecrest Cabin','Warm woodland tones'],
  ['Solstice Villa','Polished stone & glass']
]
export const roomIcons={living:'Sofa',kitchen:'CookingPot',bedroom:'BedDouble',bathroom:'Bath',studio:'BookOpen',backyard:'Trees',dining:'Utensils',foyer:'DoorClosed',hall:'Waypoints',sunroom:'Sun',laundry:'WashingMachine'}
export const countFish=a=>Object.values(a.fish).reduce((n,c)=>n+c,0)
export const clamp=(x,min,max)=>Math.min(Math.max(x,min),max)
export const standHeight=s=>s.floor?.77:0
export const keyFor=(room,s)=>room+'/'+s.id
export const fits=(surface,tank)=>surface.pond ? tank.id==='pond' : tank.id!=='pond' && tank.width<=surface.width+.005 && tank.depth<=surface.depth+.005
export const dimensions=item=>Math.round(item.width*100)+' × '+Math.round(item.depth*100)+' cm'
export const defaultSettings={safe:true,sound:true,graphics:'Auto',motion:true}
const storageKey='cozy-currents.save.v1'
export function load(){
  let saved
  try{ saved=JSON.parse(localStorage.getItem(storageKey)) }catch{}
  return {homes:{},...saved,settings:{...defaultSettings,...saved?.settings}}
}
export const data=load()
let timer
export function dismissNotice(){
  clearTimeout(timer)
  $('#notice').className=''
}
export function toast(message,type=''){
  clearTimeout(timer)
  const el=$('#notice')
  el.innerHTML=icon(type==='warn'?'AlertTriangle':type==='sound'?'Volume2':'Check',19)+esc(message)
  el.className='show '+type
  timer=setTimeout(()=>el.className='',type==='warn'?4700:2600)
}
export function save(notify=false){
  try{
    localStorage.setItem(storageKey,JSON.stringify(data))
    if(notify) toast('Home saved on this device')
    return true
  }catch{
    toast('Device storage is unavailable. Keep this tab open to continue playing.','warn')
    return false
  }
}
export const pct=(x)=>Math.round(x)+'%'
