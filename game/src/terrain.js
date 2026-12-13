// The game stores a recipe and edits to individual scanlines. Dense grids
// only live in memory, so cloning, undoing and saving an untouched landscape
// cost the same as saving a single catalogue selection.
export const terrainPresets = [
  {id: 'river', name: 'Willow River', description: 'A pale, winding stream through mossy banks.'},
  {id: 'islands', name: 'Twin Islands', description: 'Two planted hilltops edged in warm lagoon sand.'},
  {id: 'terraces', name: 'Rice Terraces', description: 'Curved steps climb from a dark gravel inlet.'},
  {id: 'canyon', name: 'Copper Canyon', description: 'A deep sandy channel between rust-red cliffs.'},
  {id: 'dunes', name: 'Silk Dunes', description: 'Windblown blonde sand with rippled crests.'},
  {id: 'ridge', name: 'Slate Ridge', description: 'A rising diagonal spine over a cool, dark basin.'},
  {id: 'reset', name: 'Flat bed', description: 'Remove the sculpting and paint to reveal your substrate.'}
]

const X = 96, Z = 64 // segment counts, including an exact centre sample
const presets = new Map()
const cache = new WeakMap()
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const smooth = (lo, hi, x) => {
  const t = clamp((x - lo) / (hi - lo))
  return t*t*(3 - 2*t)
}
const hill = (x,z) => Math.exp(-x*x - z*z)
const heightCode = h => 26 + Math.round(clamp(h,-.042,.37) * (h < 0 ? 26/.042 : 229/.37))
const heights = Float64Array.from({length: 256}, (_, n) => (n-26) * (n < 26 ? .042/26 : .37/229))
const hex = Array.from({length:256}, (_, n) => n.toString(16).padStart(2, '0'))
const red = c => c >>> 24
const green = c => c >>> 16 & 255
const blue = c => c >>> 8 & 255
const alpha = c => c & 255
const pack = (r,g,b,a) => (Math.round(r)<<24 | Math.round(g)<<16 | Math.round(b)<<8 | Math.round(a)) >>> 0

function blend(from, to, t) {
  return pack(red(from)+(red(to)-red(from))*t, green(from)+(green(to)-green(from))*t,
    blue(from)+(blue(to)-blue(from))*t, alpha(from)+(alpha(to)-alpha(from))*t)
}

// Sample each recipe once per session. Positive z points toward the viewer.
function landscape(id) {
  if (presets.has(id)) return presets.get(id)
  const h = [], p = []
  for (let j=0; j<=Z; j++) {
    h[j] = new Uint8Array(X+1).fill(26)
    p[j] = new Uint32Array(X+1)
    if (!id) continue
    const z = 2*j/Z - 1, back = (1-z)*.5
    for (let i=0; i<=X; i++) {
      const x = 2*i/X - 1
      const ripple = .5*Math.sin(7*x-3*z) + .27*Math.sin(14*x+5*z) + .23*Math.cos(22*x-8*z)
      let y=0, color=0
      if (id === 'river') {
        const stream = .31*Math.sin(3.56*z-.61) - .051*Math.cos(7*z)
        const d = Math.abs(x-stream)
        const bank = smooth(.062+.087*(1-back), .315+.136*(1-back), d)
        const crest = hill((x+.69)*2.83,(z+.54)*1.61) + .88*hill((x-.57)*3.45,(z+.12)*2)
        y = -.024 + .067*back + bank*(.068+.188*crest+.026*ripple)
        color = blend(0xefd6aafd, blend(0x69381a79,0x34542679,smooth(.053,.185,y)), smooth(.07,.147,d-.083*(1-back)))
      } else if (id === 'islands') {
        const high = hill((x+.47+.061*Math.sin(z*5))*3.18,(z+.26)*1.74)
        const low = hill((x-.47-.072*z)*4.09,(z-.146)*2.26)
        const rise = high+.75*low
        y = -.011 + .049*back + (.305+.021*ripple)*rise
        color = blend(0xf0d79d79,blend(0x67331973,0x37522379,smooth(.35,.81,rise)),smooth(.075,.215,rise))
      } else if (id === 'terraces') {
        const u = back + .098*Math.sin(x*5.2+z) + .116*x - .061*Math.cos(x*3.7)
        y = -.019 + .02*back
        let lip = 0
        for (const edge of [.105,.348,.596,.853]) {
          y += .073*smooth(edge,edge+.085,u)
          lip = Math.max(lip,1-smooth(.012,.063,Math.abs(u-edge-.037)))
        }
        y += .014*ripple
        color = blend(blend(0x28202476,0x65773572,smooth(.03,.194,u)),0x7340217a,lip)
      } else if (id === 'canyon') {
        const center = -.134 + .258*Math.sin(2.821*z+.943)
        const d = Math.abs(x-center) - (1-back)*.121 + .029*ripple
        const edge = smooth(.119,.331,d)
        y = -.029 + .047*back + edge*(.185+.112*back+.041*ripple)
        color = blend(0xf0ce96f8,blend(0x862d187a,0xd56a347a,.5+.5*Math.sin(y*83)),smooth(.094,.176,d))
      } else if (id === 'dunes') {
        const wave = Math.sin(8*x+4*z+1.43*Math.cos(3*z))
        const ridges = .5 + .5*Math.sin(42*x+11*z+4*wave)
        y = .016 + back*.11 + .079*wave + .037*Math.sin(5*z-2*x) + .014*ridges
        color = blend(0xab662f72,0xffefbf7a,clamp(.4+.412*wave+.191*ridges))
      } else if (id === 'ridge') {
        const d = z+.647*x+.15-.093*Math.sin(x*5)
        const peak = hill(d*3.16,(x-.498)*.872)
        y = -.021+.063*back+peak*(.285+.035*ripple)
        color = blend(0x202d367a,0xa1a69b74,smooth(.023,.249,y))
      }
      h[j][i] = heightCode(y)
      p[j][i] = color
    }
  }
  const grid = {h,p}
  presets.set(id,grid)
  return grid
}

export function makeTerrain(id) {
  return id !== 'reset' && terrainPresets.some(s => s.id === id) ? {preset:id} : null
}

function baseLayer(terrain, layer) {
  const id = terrain?.clean === layer ? null : terrain?.preset
  return landscape(id || null)[layer]
}

export function clearLayer(terrain, which) {
  if (!terrain || (which!=='paint' && which!=='height')) return terrain
  const layer=which==='paint'?'p':'h'
  if (!terrain[layer] && (!terrain.preset || terrain.clean===layer)) return terrain
  const next={...terrain}
  delete next[layer]
  if (next.preset) {
    if (next.clean && next.clean!==layer) {
      // The other layer has already been detached from the recipe.
      delete next.preset
      delete next.clean
    } else next.clean=layer
  }
  return next.preset || next.p || next.h ? next : null
}

// Each changed span carries its starting column and length. A high bit on
// the length repeats one height (or opacity) for a flat section. Adjacent
// paint samples share RGB even where the brush fades out toward the edge.
function encodeRow(row, base, layer) {
  const paint = layer === 'p', bytes = []
  for (let i=0; i<=X;) {
    if (row[i] === base[i]) { i++; continue }
    const start=i, first=row[i++]
    let constant=true
    while (i<=X && row[i]!==base[i] && (!paint || row[i]>>>8 === first>>>8)) {
      if (row[i] !== first) constant=false
      i++
    }
    bytes.push(start, (i-start) | (constant ? 128 : 0))
    if (paint) bytes.push(red(first),green(first),blue(first))
    for(let k=start; k<(constant ? start+1 : i); k++) bytes.push(row[k]&255)
  }
  return btoa(String.fromCharCode(...bytes))
}

function decodeRow(base,line,layer) {
  const row=base.slice(), bytes=atob(line)
  let k=0
  while (k<bytes.length) {
    let i=bytes.charCodeAt(k++)
    const flags=bytes.charCodeAt(k++), end=i+(flags&127)
    let rgb=0
    if (layer==='p') rgb=bytes.charCodeAt(k++)<<24 | bytes.charCodeAt(k++)<<16 | bytes.charCodeAt(k++)<<8
    if (flags&128) row.fill(rgb | bytes.charCodeAt(k++),i,end)
    else while (i<end) row[i++]=rgb | bytes.charCodeAt(k++)
  }
  return row
}

function gridFor(terrain) {
  if (!terrain) return landscape(null)
  let grid = cache.get(terrain)
  if (grid) return grid
  grid = {h:baseLayer(terrain,'h').slice(), p:baseLayer(terrain,'p').slice()}
  for (const layer of ['h','p']) {
    for (const [j, line] of Object.entries(terrain[layer] || {})) {
      grid[layer][j] = decodeRow(grid[layer][j], line, layer)
    }
  }
  cache.set(terrain,grid)
  return grid
}

// Reuse 'out' in mesh loops. Interpolate in premultiplied alpha so paint
// feathers into bare gravel without mixing in black at unpainted vertices.
export function terrainAt(terrain,u,v,out={}) {
  return sample(terrain,u,v,out)
}

export function terrainHeight(terrain,u,v) {
  return sample(terrain,u,v,null)
}

function sample(terrain,u,v,out) {
  if (!terrain) {
    if (!out) return 0
    out.height=0; out.color=null; out.mix=0
    return out
  }
  const {h,p} = gridFor(terrain)
  const x=clamp((u+1)*.5)*X, z=clamp((v+1)*.5)*Z
  const i=Math.min(X-1,Math.floor(x)), j=Math.min(Z-1,Math.floor(z))
  const tx=x-i, tz=z-j
  let a=(1-tx)*(1-tz), b=tx*(1-tz), c=(1-tx)*tz, d=tx*tz
  const height = clamp(heights[h[j][i]]*a + heights[h[j][i+1]]*b +
    heights[h[j+1][i]]*c + heights[h[j+1][i+1]]*d,-.042,.37)
  if (!out) return height
  out.height=height
  const A=p[j][i], B=p[j][i+1], C=p[j+1][i], D=p[j+1][i+1]
  a*=alpha(A); b*=alpha(B); c*=alpha(C); d*=alpha(D)
  const sum=a+b+c+d
  out.mix=Math.min(1,sum/255)
  out.color=sum>0 ? '#' + hex[Math.round((red(A)*a+red(B)*b+red(C)*c+red(D)*d)/sum)]
    + hex[Math.round((green(A)*a+green(B)*b+green(C)*c+green(D)*d)/sum)]
    + hex[Math.round((blue(A)*a+blue(B)*b+blue(C)*c+blue(D)*d)/sum)] : null
  return out
}

function brushColor(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return 0xead6aeff
  return parseInt(color.slice(1)+'ff',16)
}

function paintOver(old, paint, amount, erase) {
  const retained=alpha(old)*(1-amount)
  if (erase) return retained < .5 ? 0 : ((old & 0xffffff00) | Math.round(retained)) >>> 0
  const added=amount*255
  const total=retained+added
  if (total<.5) return 0
  const color=blend(old,paint,added/total)
  return ((color & 0xffffff00) | Math.round(total)) >>> 0
}

// A separable triangular blur reads every sample under its kernel. Reading
// the original grid in both directions avoids dragging the slope sideways.
function smoothingTarget(h,x0,x1,z0,z1,dx,dz) {
  const width=x1-x0+1
  const low=Math.max(0,z0-dz), high=Math.min(Z,z1+dz)
  const strip=new Float32Array(width*(high-low+1))
  for(let j=low;j<=high;j++)for(let i=x0;i<=x1;i++) {
    let total=0
    for(let x=-dx;x<=dx;x++) {
      total+=heights[h[j][clamp(i+x,0,X)]]*(dx+1-Math.abs(x))
    }
    strip[(j-low)*width+i-x0]=total/((dx+1)**2)
  }
  return (i,j)=>{
    let total=0
    for(let z=-dz;z<=dz;z++) {
      total+=strip[(clamp(j+z,0,Z)-low)*width+i-x0]*(dz+1-Math.abs(z))
    }
    return total/((dz+1)**2)
  }
}

// One dab, returning an immutable snapshot. Radius is in half-lengths of
// the shorter side. Pass aspect = tank.width/tank.depth for a round brush.
// For a level stroke, retain the height sampled at the start of the drag.
export function applyBrush(terrain,u,v,{
  mode='raise', radius=.18, strength=.35, aspect=1, level=0, color='#ead6ae'
}={}) {
  if (!(radius>0 && strength>0 && aspect>0) || !['raise','lower','smooth','level','paint','erase'].includes(mode)) return terrain
  const paint=mode==='paint'||mode==='erase'
  const layer=paint?'p':'h'
  const pigment=paint?brushColor(color):0
  const grid=gridFor(terrain)
  const base=baseLayer(terrain,layer)
  const x=clamp((u+1)*.5)*X, z=clamp((v+1)*.5)*Z
  const rx=radius*X/(2*Math.max(1,aspect)), rz=radius*Z/(2*Math.max(1,1/aspect))
  const x0=Math.max(0,Math.ceil(x-rx)), x1=Math.min(X,Math.floor(x+rx))
  const z0=Math.max(0,Math.ceil(z-rz)), z1=Math.min(Z,Math.floor(z+rz))
  const soften=mode==='smooth' && smoothingTarget(grid.h,x0,x1,z0,z1,
    clamp(Math.round(rx*.29),1,X),clamp(Math.round(rz*.29),1,Z))
  const lines={...terrain?.[layer]}, rows=grid[layer].slice()
  let changed=false
  for (let j=z0; j<=z1; j++) {
    const before=grid[layer][j]
    let row
    for (let i=x0; i<=x1; i++) {
      const distance=Math.sqrt(((i-x)/rx)**2+((j-z)/rz)**2)
      const amount=clamp(strength)*(1-smooth(.16,1,distance))
      if (amount<=0) continue
      let value
      if (paint) value=paintOver(before[i],pigment,amount,mode==='erase')
      else {
        const current=heights[before[i]]
        let delta
        if (mode==='level') delta=clamp(level,-.042,.37)-current
        else if (mode==='smooth') delta=soften(i,j)-current
        else delta=mode==='raise'?.045:-.045
        value=heightCode(current+amount*delta)
      }
      if (value===before[i]) continue
      row ??= before.slice()
      row[i]=value
    }
    if (!row) continue
    changed=true
    rows[j]=row
    const line=encodeRow(row,base[j],layer)
    if (line) lines[j]=line
    else delete lines[j]
  }
  if (!changed) return terrain
  const next={...terrain}
  if (Object.keys(lines).length) next[layer]=lines
  else delete next[layer]
  if (!next.preset && !next.h && !next.p) return null
  cache.set(next,{...grid,[layer]:rows})
  return next
}
