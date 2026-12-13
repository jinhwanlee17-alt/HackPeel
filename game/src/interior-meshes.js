import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paintMap } from './interior-textures.js'

// Bake the hundreds of individual trims, leaves, drawer pulls and book spines
// into one static, indexed mesh per finish. No per-object work during tours.
export function buildMeshes(house,palette) {
  const group = new T.Group()
  const batches = new Map(), maps = new Map(), forms = new Map()
  const cube = new T.BoxGeometry(), quad = new T.PlaneGeometry()
  const sphere = new T.SphereGeometry(1,12,8)
  const bead = new T.SphereGeometry(1,7,4)
  const xyz = new T.Vector3(), norm = new T.Vector3(), scale = new T.Vector3()
  const model = new T.Matrix4(), normalMatrix = new T.Matrix3()
  const rotation = new T.Euler(), quaternion = new T.Quaternion()
  const rgb = new T.Color(), up = new T.Vector3(0,1,0)
  let base = new T.Matrix4()

  function at(x,y,z,yaw,fn) {
    const previous = base
    base = previous.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    fn()
    base = previous
  }
  function pos(x,y,z) {
    return new T.Vector3(x,y,z).applyMatrix4(base)
  }
  const repeats = {wood:1.67, linen:.78, planks:2.8, stone:1.6, marble:2, tiles:2, brick:1.68,
    grass:1.9, plaster:2.65, leather:.85, velvet:1, wicker:.53, slate:1.6, bark:1, canopy:.76}
  const shadeable = new Set(['wood','linen','velvet','metal','ceramic','leaf','brass','leather','wicker',''])
  const fabrics = new Set(['linen','velvet','leather'])
  let plank = 0
  function add(geo,x,y,z,w,h,d,col,finish='',rx=0,ry=0,rz=0) {
    let data = batches.get(finish)
    if(!data) {
      data = {vertices:[],normals:[],colors:[],uv:[],indices:[]}
      batches.set(finish,data)
    }
    const {vertices,normals,colors,uv,indices} = data
    const offset = vertices.length / 3
    if(rx!==null) quaternion.setFromEuler(rotation.set(rx,ry,rz))
    model.compose(xyz.set(x,y,z),quaternion,scale.set(w,h,d)).premultiply(base)
    normalMatrix.getNormalMatrix(model)
    const attrs = geo.attributes
    rgb.set(col)
    const tile = repeats[finish]
    const bounce = shadeable.has(finish)
    const grain = finish==='wood'
    // Book-matched surfaces vary along the grain of the board.
    const seed = grain ? ++plank*.382 : 0
    const sides = geo.userData.uvScale
    const tw = sides?.[0] ?? w, th = sides?.[1] ?? h, td = sides?.[2] ?? d
    for(let i=0;i<attrs.position.count;i++) {
      xyz.fromBufferAttribute(attrs.position,i).applyMatrix4(model)
      norm.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normalMatrix)
      vertices.push(xyz.x,xyz.y,xyz.z)
      normals.push(norm.x,norm.y,norm.z)
      let shade = attrs.color?.getX(i) ?? 1
      if(bounce) shade *= (.56+.44*Math.min(1,Math.max(0,xyz.y*1.18)))*(1+.19*Math.min(norm.y,0))
      colors.push(rgb.r*shade,rgb.g*shade,rgb.b*shade)
      let u=attrs.uv?.getX(i)||0, v=attrs.uv?.getY(i)||0
      if(tile) {
        // Preserve physical texel density on the six sides of every carcass.
        if(geo===cube || geo===quad || sides) {
          const face = sides ? Math.floor(i / (attrs.position.count / 6)) : -1
          const l = sides ? (face<2 ? td : tw) : Math.abs(attrs.normal.getX(i))>.5 ? td : tw
          const t = sides ? (face===2||face===3 ? td : th) : Math.abs(attrs.normal.getY(i))>.5 ? td : th
          u*=l
          v*=t
          if(grain && t>l*1.15) [u,v]=[v,u]
        }
        if(geo===cube && (finish==='plaster'||finish==='tiles'||finish==='brick'||finish==='planks')) {
          // Align the joints of adjacent pieces of wall around windows.
          if(Math.abs(norm.y)>.9){u=xyz.x;v=-xyz.z}
          else {u=Math.abs(norm.x)>.9?xyz.z:xyz.x;v=xyz.y}
        }
        u=u/tile+seed
        v=v*(grain?2:1)/tile+seed*2.15
      }
      uv.push(u,v)
      if(!geo.index) indices.push(offset+i)
    }
    if(geo.index) for(const i of geo.index.array) indices.push(offset+i)
  }
  function box(x,y,z,w,h,d,col,finish,rx,ry,rz) {
    add(cube,x,y,z,w,h,d,col,finish,rx,ry,rz)
  }
  function panel(x,y,z,w,h,col,finish,rx,ry,rz) {
    add(quad,x,y,z,w,h,1,col,finish,rx,ry,rz)
  }
  function soft(x,y,z,w,h,d,r,col,finish,rx,ry,rz) {
    const segments=fabrics.has(finish)||r>.032?2:1
    const key=[w,h,d,segments,r].join('/')
    if(!forms.has(key)) {
      const rounded=new RoundedBoxGeometry(w,h,d,segments,r)
      rounded.userData.uvScale=[w,h,d]
      forms.set(key,rounded)
    }
    const geo=forms.get(key)
    add(geo,x,y,z,1,1,1,col,finish,rx,ry,rz)
  }
  function trimPath(points,thickness,x,y,z,col,finish,rx,ry,rz) {
    const loop = new T.CatmullRomCurve3(points,true)
    add(new T.TubeGeometry(loop,points.length,thickness,4,true),x,y,z,1,1,1,col,finish,rx,ry,rz)
  }
  // Two filled cotton panels meet on a flat hem. Short seam puckers fade
  // into the face instead of wrinkling the entire cushion.
  function cushion(x,y,z,w,h,d,col,finish='linen',rx=0,ry=0,rz=0) {
    const n=18, seam=[], phase=x*7+y*11+z*17
    const pts=[],colors=[],uv=[],indices=[]
    for(const side of [1,-1]) {
      const start=pts.length/3
      for(let v=0;v<=n;v++) for(let u=0;u<=n;u++) {
        const a=2*u/n-1, b=2*v/n-1
        const px=w*.5*a*(.914+.086*b*b), py=h*.5*b*(.906+.094*a*a)
        const puff=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.448)
        const folds=Math.sin(phase+23*a+3*b)*b**6+Math.cos(27*b-2*a+phase)*a**6
        const pz=d*(.5*side*puff*(1+folds*.117)+.062*a*b+.026*Math.sin(5*a+phase)*b)
        const s=.8+.2*puff+.075*folds
        pts.push(px,py,pz); colors.push(s,s,s); uv.push((a+1)*w*.5,(b+1)*h*.5)
        if(side===1) {
          const edge=v===0?u:u===n?n+v:v===n?3*n-u:u===0?4*n-v:-1
          if(edge>=0)seam[edge]=new T.Vector3(px,py,pz)
        }
        if(!u||!v) continue
        const i=start+v*(n+1)+u
        if(side===1) indices.push(i-n-2,i-n-1,i,i-n-2,i,i-1)
        else indices.push(i-n-2,i,i-n-1,i-n-2,i-1,i)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    add(geo,x,y,z,1,1,1,col,finish,rx,ry,rz)
    trimPath(seam,.005,x,y,z,col,finish,rx,ry,rz)
  }
  // Sewn upholstery with a rolled edge and a slight crown in the filling.
  function pad(x,y,z,w,h,d,r,col,finish='linen',rx=0,ry=0,rz=0) {
    const geo=new RoundedBoxGeometry(w,h,d,3,r)
    geo.userData.uvScale=[w,h,d]
    const pts=geo.attributes.position, colors=[]
    for(let i=0;i<pts.count;i++){
      const px=pts.getX(i), py=pts.getY(i), pz=pts.getZ(i)
      const u=px*2/w, v=pz*2/d, t=py*2/h
      const bulge=1-u*u, wave=.006*Math.cos(px*32+pz*23)
      pts.setY(i,py+t*bulge*(1-v*v)*h*.07+wave*t*bulge)
      pts.setZ(i,pz+v*bulge*(1-t*t)*.009)
      const shade=.9+.09*bulge+.04*t
      colors.push(shade,shade,shade)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    add(geo,x,y,z,1,1,1,col,finish,rx,ry,rz)
    const seam=[]
    const rimY=h*.5-r*.55
    for(let c=0;c<4;c++) {
      const ax=(c===0||c===3?1:-1)*(w/2-r), az=(c<2?1:-1)*(d/2-r)
      for(let i=0;i<=6;i++) {
        const theta=(c+i/6)*Math.PI*.5
        seam.push(new T.Vector3(ax+r*.916*Math.cos(theta),rimY,az+r*.916*Math.sin(theta)))
      }
    }
    trimPath(seam,.0045,x,y,z,col,finish,rx,ry,rz)
  }
  function ball(x,y,z,rw,rh,rd,col,finish,rx,ry,rz) {
    add(Math.max(rw,rh,rd)<.05?bead:sphere,x,y,z,rw,rh,rd,col,finish,rx,ry,rz)
  }
  function cyl(x,y,z,top,bottom,height,col,finish,rx,ry,rz,n=18) {
    const radius=Math.max(top,bottom)
    const rt=top/radius,rb=bottom/radius
    const key='cylinder/'+rt+'/'+rb+'/'+n
    if(!forms.has(key))forms.set(key,new T.CylinderGeometry(rt,rb,1,n))
    add(forms.get(key),x,y,z,radius,height,radius,col,finish,rx,ry,rz)
  }
  function rod(x1,y1,z1,x2,y2,z2,r,col,finish,r2=r) {
    const dir = new T.Vector3(x2-x1,y2-y1,z2-z1)
    const len = dir.length()
    quaternion.setFromUnitVectors(up,dir.normalize())
    cyl((x1+x2)/2,(y1+y2)/2,(z1+z2)/2,r2,r,len,col,finish,null,0,0,r<.013?6:9)
  }
  function pottery(x,y,z,s,profile,col,finish) {
    const geo = new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24)
    add(geo,x,y,z,s,s,s,col,finish)
  }
  function shade(x,y,z,w,d,round=false) {
    // Raise furniture shadows above the top of every woven rug.
    const level=y===0?.027:y+.004
    panel(x,level,z,w*1.45,d*1.55,'#291f1a',round?'shade':'contact',-Math.PI/2)
  }
  function finalize() {
    const basic = ['sky','glow','contact','shade','sun','bulb','glass','corner','frosted']
    const transparent = {shade:.56,contact:.51,sun:.38,glow:.67,glass:.16,corner:.48}
    // Roughness, metalness and micro-relief. Reuse the surface luminance
    // as a height field so a room never needs a second set of GPU maps.
    const physical = {
      metal:[.3,.5], brass:[.217,.63], ceramic:[.26,.02], mirror:[.042,.74],
      wood:[.55,0,.022], planks:[.43,0,.018], wicker:[.77,0,.027],
      tiles:[.3,0,.016], marble:[.29,0,.007], stone:[.45,0,.017],
      leather:[.55,0,.02], slate:[.72,0,.027], brick:[.87,0,.038],
      velvet:[.91,0,.012]
    }
    for(const [key,data] of batches) {
      const geo = new T.BufferGeometry()
      for(const [type,values,size] of [['position',data.vertices,3],['normal',data.normals,3],['color',data.colors,3],['uv',data.uv,2]]) {
        geo.setAttribute(type,new T.Float32BufferAttribute(values,size))
      }
      geo.setIndex(data.indices)
      const mapped = typeof key==='string' && key && !['bulb','metal','mirror','glass','wall','ceramic','brass'].includes(key)
      if(mapped && !maps.has(key)) maps.set(key,paintMap(key,house,palette))
      const matOptions = {
        vertexColors:true,
        map:maps.get(key)||null,
        side:['leaf','linen','glass','velvet','petals'].includes(key)?T.DoubleSide:T.FrontSide,
        transparent:!!transparent[key],
        opacity:transparent[key]??1,
        depthWrite:!transparent[key]
      }
      const [roughness,metalness,bumpScale] = physical[key] || []
      const mat = basic.includes(key) ? new T.MeshBasicMaterial({...matOptions,toneMapped:false}) :
        physical[key] ? new T.MeshStandardMaterial({...matOptions,roughness,metalness,
          bumpMap:bumpScale ? matOptions.map : null,bumpScale:bumpScale ?? 1}) :
        new T.MeshLambertMaterial(matOptions)
      if(key==='mirror') {
        // The reflection probe is calibrated for indirect light. A silvered
        // mirror reflects a sharper image at nearly full brightness.
        mat.emissive.setRGB(.048,.07,.079)
        mat.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            'outgoingLight += 1.4 * reflectedLight.indirectSpecular;\n#include <opaque_fragment>'
          )
        }
      }
      if(key==='sky')mat.color.setRGB(1.11,1.11,1.11)
      if(key==='bulb')mat.color.setRGB(1.18,1.08,1.05)
      const mesh = new T.Mesh(geo,mat)
      mesh.name = 'Room • '+(key||'paint')
      mesh.castShadow = !basic.includes(key) && !['wall','tiles','plaster','brick','planks','grass'].includes(key)
      mesh.receiveShadow = !basic.includes(key)
      if(key==='sun') mesh.renderOrder = 1
      group.add(mesh)
    }
    batches.clear()
    forms.clear()
  }
  function dispose() {
    for(const obj of group.children) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
    for(const map of maps.values()) map?.dispose()
    maps.clear()
    group.clear()
  }
  return {group,add,box,panel,soft,cushion,pad,ball,cyl,rod,pottery,shade,at,pos,finalize,dispose}
}
