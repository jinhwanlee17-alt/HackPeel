import * as T from 'three'
import {Batch} from './aquascape.js'
import {randomStream} from './aquatic-rng.js'
import {acquireGrain,releaseGrain} from './aquarium-materials.js'

const {sin,cos,PI,pow,abs,min,max,hypot}=Math
const tau=2*PI
const c=hex=>new T.Color(hex)
const shade=(col,k)=>col.clone().multiplyScalar(k)
const p=(x,y,z)=>new T.Vector3(x,y,z)

// All leaves, roots and cobbles share a draw call. The current attribute
// carries distance to sway and the type of surface to shade.
const tape=1,sword=2,round=3,sprig=4,pinna=5,bark=6,pebble=7,stem=8

// Project a coarse depth grid from the sun once per layout. A soft sample
// around each point tints leaves beneath the canopy and settles pebbles in
// the shade of larger stones, without a shadow pass during animation.
function bakeShade(batch,aspect,u){
  const {pos,color}=batch
  const cols=Math.ceil((aspect/u+2)*48)
  const depth=new Float32Array(cols*140).fill(-1)
  const cells=new Uint32Array(pos.length/3)
  for(let i=0;i<pos.length;i+=3){
    const x=(pos[i]+aspect*.5)/u-(aspect*.18-pos[i])*pos[i+2]*.56
    const y=pos[i+1]/u-pos[i+2]*.83
    const col=max(1,min(cols-2,Math.floor(48*(x+1))))
    const row=max(1,min(138,Math.floor(48*(y+.7))))
    const k=row*cols+col
    depth[k]=max(depth[k],pos[i+2])
    cells[i/3]=k
  }
  for(let i=0;i<pos.length;i+=3){
    let shade=0
    for(let r=-1;r<=1;r++)for(let j=-1;j<=1;j++){
      const dz=depth[cells[i/3]+r*cols+j]-pos[i+2]
      shade+=max(0,min(1,(dz-.017)*16))
    }
    color[i]*=1-.055*shade
    color[i+1]*=1-.045*shade
    color[i+2]*=1-.032*shade
  }
}

function riverPlants(aspect){
  if(!(aspect>0) || !Number.isFinite(aspect))aspect=1.6
  const rand=randomStream('willow shallows')
  const b=new Batch(true)
  const phone=aspect<=1
  const u=phone?min(aspect*.76,.65):min(1,aspect*.616)
  const bank=aspect/2
  const at=(x,y,z)=>p(bank-x*u,y*u,z)
  const left=(x,y,z)=>p(-bank+x*u,y*u,z)
  const pick=tones=>c(tones[Math.floor(rand()*tones.length)])
  const lime=['#b5cf52','#d4da57','#9dcc4a','#7dc047','#beda66']
  const fern=['#5ca741','#71b646','#408d3d','#499743','#92ba42']
  const jade=['#286e41','#237950','#288c5c','#57a151','#389052']
  const deep=['#1d624d','#17573e','#2c734b','#3e854c','#17624a']
  const tall=['#548f45','#83af42','#3b9554','#438964','#6ba453']
  const ruby=['#bc5936','#e07842','#c04e35','#da8051','#b24635']
  const stone=['#b8a26d','#897559','#a5987b','#6c7167','#84836a','#d1b790']

  // A leaf has a curved midrib, a folded cross-section and a rolling edge.
  // Sweep the cross section normal to the changing tangent so the leaf
  // remains a ribbon even where the tip bends almost horizontally.
  function blade(base,dx,dy,dz,width,col,form,rootFlex=0){
    const grass=form===tape,small=form===sprig||form===pinna
    const phase=rand()*tau,len=hypot(dx,dy,dz)
    const twist=(rand()-.5)*(grass?3.75:small?.85:1.87)
    const roll=(rand()-.5)*(small?1.41:1.73)
    const bend=grass?len*(rand()-.5)*.364:dx*(.09+rand()*.27)
    const arch=abs(dx)*(grass?.14:small?.117:.22)+dy*(grass?.016:.065)
    const curl=len*(grass?.056:small?.008:.017)
    const flex=len*(grass?.039:small?.032:.027)
    const n=grass?(len>.3*u?21:len>.102*u?10:6):
      small?(len>.029*u?5:4):len<.067*u?6:width>.021*u?14:9
    const m=small?2:4
    const tone=c()
    let x,y,z,a,taper,nx,ny
    b.grid(n,m,(t,v)=>{
      if(!v){
        const w=sin(t*PI),der=PI*cos(t*PI)
        const wave=sin(phase+tau*t),f=wave*w
        x=base.x+dx*t-bend*w+curl*f
        y=base.y+dy*t+arch*w
        z=base.z+dz*t+len*w*.049*sin(phase)
        const tx=dx-bend*der+curl*(wave*der+tau*w*cos(phase+tau*t))
        const ty=dy+arch*der,il=1/max(.0001,hypot(tx,ty))
        nx=ty*il;ny=-tx*il
        a=roll+twist*t+.39*sin(phase+t*4.)
        taper=width*(grass?pow(1-t,.56)*(.72+.52*t):
          form===round?pow(w,.521)*(1.17-.424*t):
          form===sprig?pow(w,.557)*(.694+.652*t):
          form===pinna?pow(w,.655)*(1.14-.4*t):
          pow(w,.733)*(.67+.63*t))
      }
      const side=2*v-1,edge=abs(side)
      const fluting=edge*edge*(form===sword?.108:grass?.045:.057)*sin(t*32+phase+side*2)
      const span=taper*(1+fluting),radial=span*side*cos(a)
      const depth=span*(side*sin(a)-edge*.373+.14*side*side+fluting)
      const light=(.34+.8*pow(t,.69))*(1+.09*cos(side*2.+phase))*(edge?.93:1.123)
      tone.copy(col).multiplyScalar(light)
      b.vertex(x+nx*radial,y+ny*radial,z+depth,tone,rootFlex+flex*t*t,form)
    })
  }

  function rosette(base,size,count,tones,form=sword,lean=0){
    const grass=form===tape,bulb=form===round
    const offset=rand()*tau
    for(let i=0;i<count;i++){
      const a=offset+2.4*i+rand()*.58,t=(i+.5)/count
      const l=size*u*(.76+.415*rand())
      const h=l*(1-t*(grass?.27:bulb?.74:.65))
      const r=l*(grass?.405:bulb?.932:.827)*(.22+t*.91)
      const width=l*(grass?.012+rand()*.015:bulb?.118+rand()*.116:.063+rand()*.074)
      blade(base,r*cos(a)+h*lean,h,r*sin(a)*.31,width,pick(tones),form)
    }
  }

  // Opposite leaf pairs grow from a single curved stem. Every junction uses
  // the stalk's own sway amplitude, so moving leaves stay attached.
  function spray(base,height,count,tones,lean=0,fernLike=false){
    const h=height*u
    for(let i=0;i<count;i++){
      const a=(i+.51)/count-.5
      const len=h*(.75+.34*rand())*(1-.42*abs(a))
      const dx=h*(lean+a*(fernLike?1.37:.786))
      const x0=base.x+(fernLike?.05:.264)*a*h,z0=base.z+(.5-rand())*.056
      const arch=abs(dx)*.184
      const hue=pick(tones)
      const small=height<.146
      const n=small?6:fernLike?12:9
      const width=.0056*len
      const curve=t=>p(x0+dx*t*(.52+.48*t)+sin(6*t+i)*len*.036,
        base.y+len*t+arch*sin(PI*t),z0+t*len*.144)
      const sway=t=>len*.029*t*t
      const stemHue=shade(hue,.54)
      b.grid(n,1,(t,v)=>{
        const pos=curve(t)
        b.vertex(pos.x+(2*v-1)*width*(1.21-t*.85),pos.y,pos.z,stemHue,sway(t),stem)
      })
      for(let j=1;j<=n;j++){
        const t=j/n
        const root=curve(t)
        const length=len*(fernLike?.248:.217)*(1-.536*t)*(.817+.337*rand())
        const bud=tones===ruby?c('#ffb258'):c('#e6ed91')
        const tone=pick(tones).lerp(bud,.286*pow(t,4)).multiplyScalar(.516+.58*t)
        const angle=j*2.4+i*.679
        for(const side of [-1,1]){
          const x=side*length*(.668+.29*cos(angle))
          const y=length*(.326+.421*rand()+t*t*.427)
          const z=side*length*sin(angle)*.59
          const size=length*(fernLike?.119:.241+.117*rand())
          blade(root,x+y*dx*.52/len,y-x*dx*.569/len,z,size,tone,fernLike?pinna:sprig,sway(t))
        }
      }
    }
  }

  // A weathered branch with gnarled ridges and fine, broken forks.
  function root(path,r0,r1){
    const hue=c('#875332')
    const curve=new T.CatmullRomCurve3(path.map(q=>at(...q)))
    const n=r0<.024?12:37,m=r0<.024?6:12
    const {normals,binormals}=curve.computeFrenetFrames(n,false)
    let center
    b.grid(n,m,(t,v)=>{
      if(v===0)center=curve.getPointAt(t)
      const idx=Math.round(t*n),a=tau*v
      const groove=.126*sin(5*a+t*5)+.078*sin(a*7-t*2)+.084*cos(3*a+8*t)
      const radius=(r1+(r0-r1)*pow(1-t,1.3))*(1+groove+.133*sin(t*33)+.065*cos(t*62+a))*u
      const point=center.clone().addScaledVector(normals[idx],cos(a)*radius).addScaledVector(binormals[idx],sin(a)*radius)
      b.vertex(point.x,point.y,point.z,shade(hue,(.74+groove)*(.69+.53*t)),0,bark)
    })
  }

  function stoneAt(center,r,flat){
    const hue=pick(stone),tilt=(rand()-.5)*.64,phase=rand()*tau
    const small=r<.024
    const start=b.pos.length/3,n=small?4:r<.05?7:10,m=small?7:r<.05?11:16
    b.grid(n,m,(t,v)=>{
      const a=PI*t,beta=tau*v
      const swell=1+.046*sin(3*beta+phase+a*3.)+.031*sin(4*beta-a+phase)
      const span=pow(max(0,sin(a)),.79)*swell*r
      const x=span*cos(beta),y=-cos(a)*r*flat+.029*span*sin(beta*2)
      const z=span*sin(beta)*.55
      const tone=shade(hue,.236+1.01*t)
      b.vertex(center.x+u*(x-tilt*y),center.y+u*(y+tilt*x),center.z+z,tone,0,pebble)
    })
    b.joinNormals.push({start,sides:m,count:n,axis:p(-tilt,1,0).normalize()})
  }
  function shingle(base,r,count){
    stoneAt(base,r,.58)
    for(let j=0;j<count;j++){
      const size=r*(j<2?.44+rand()*.29:.079+rand()*.249)
      const x=(j%2?1:-1)*(.641+rand()*.904)*r*u
      const y=(rand()*.42-.48)*r*u
      stoneAt(p(base.x+x,base.y+y,base.z+r*.38+rand()*r*.5),size,.449+rand()*.46)
    }
  }
  // Distant ribbon grass frames the shaft of light. Keeping it behind the
  // shoals lets their silhouettes pass in front of the waving tips.
  rosette(at(.097,.041,-.34),.746,16,tall,tape,-.046)
  rosette(at(.009,.111,-.272),.565,12,jade,tape,.094)
  rosette(at(.252,.006,-.241),.398,10,tall,tape,.193)
  rosette(at(.39,.002,-.219),.25,13,deep,sword)
  rosette(at(.186,.019,-.147),.35,11,jade,sword,-.186)

  root([[-.11,.005,.13],[.12,.163,.066],[.283,.185,.046],[.417,.242,.055],[.563,.229,.023],[.63,.268,.011],[.704,.263,-.018],[.828,.305,-.056]],.119,.0006)
  root([[.249,.178,.046],[.29,.251,.083],[.366,.307,.061],[.395,.34,.066],[.441,.362,.046]],.037,.001)
  root([[.423,.242,.051],[.541,.193,.086],[.601,.216,.105]],.023,.002)
  root([[.087,.116,.106],[.303,.119,.174],[.486,.057,.188],[.663,.038,.197]],.062,.003)
  root([[.619,.259,.014],[.651,.221,.036],[.721,.193,.047],[.764,.147,.014]],.016,.0007)
  root([[.704,.264,-.018],[.737,.307,-.012],[.77,.316,-.012]],.008,.0006)
  root([[.551,.2,.092],[.58,.151,.119],[.666,.134,.114]],.011,.0008)
  root([[.278,.115,.175],[.369,.057,.227],[.493,.042,.228],[.568,-.021,.245]],.027,.002)

  // Different leaf scales at the bank, with a warm patch of stem plants
  // between the upright swords and the horizontal driftwood.
  rosette(at(.038,.129,.002),.414,11,fern,sword)
  spray(at(.193,.121,.069),.352,5,ruby,-.108)
  rosette(at(.076,.109,.134),.285,11,jade,round,.157)
  spray(at(.259,.141,.151),.202,4,fern,-.291,true)
  rosette(at(.39,.217,.098),.119,9,lime,round)
  rosette(at(.464,.233,.081),.048,10,fern,sword)
  rosette(at(.52,.247,.069),.041,7,fern,tape)
  rosette(at(.541,.245,.069),.033,6,lime,sword)
  spray(at(.14,.079,.185),.229,4,fern,.197)
  rosette(at(.337,.055,.211),.237,11,fern,sword,-.237)
  rosette(at(.478,.049,.179),.165,12,jade,round)
  spray(at(.572,.036,.129),.167,4,lime,-.255)
  rosette(at(.617,.001,.117),.164,12,jade,tape)
  rosette(at(.703,-.006,.097),.109,9,deep,sword)

  shingle(at(.653,.029,.19),.079,12)
  shingle(at(.486,.038,.248),.105,10)
  shingle(at(.292,.015,.279),.068,6)
  shingle(at(.801,.007,.151),.036,7)
  rosette(at(.577,.004,.303),.082,12,fern,round)
  rosette(at(.436,-.024,.307),.084,12,deep,tape)
  spray(at(.36,.011,.282),.122,5,lime,-.13)
  rosette(at(.24,-.023,.322),.166,11,jade,round)
  rosette(at(.066,-.044,.33),.236,11,deep,round)
  rosette(at(.052,.006,.288),.218,10,fern,tape)
  rosette(at(.78,.000,.21),.051,7,fern,tape)

  // A much lower bank on the title side, tapering away toward the sand.
  rosette(left(.022,.009,-.145),.322,13,jade,tape,.062)
  rosette(left(.085,-.006,-.07),.186,11,fern,sword)
  spray(left(.113,.011,.128),.143,3,ruby,.184)
  rosette(left(.186,.022,.101),.097,10,fern,tape)
  shingle(left(.159,.037,.183),.087,9)
  shingle(left(.256,.012,.162),.056,9)
  rosette(left(.025,.012,.248),.155,12,deep,round)
  spray(left(.092,.003,.276),.122,4,fern,.335,true)
  rosette(left(.133,-.021,.284),.079,9,jade,round)
  rosette(left(.214,-.004,.227),.065,8,lime,sword)
  // Smaller stands rise out of the root hollows. A few fine leaves straddle
  // the bark, breaking up the line between the moss and the exposed wood.
  rosette(at(.54,.08,-.148),.239,10,jade,sword,.014)
  spray(at(.628,.047,-.107),.254,4,fern,-.17,true)
  spray(at(.466,.123,-.141),.18,4,fern,.214)
  rosette(at(.62,.084,.088),.119,8,fern,round)
  rosette(at(.58,.116,.148),.094,7,lime,tape)
  rosette(at(.586,.239,.055),.046,6,jade,sword)
  rosette(at(.622,.254,.048),.04,7,lime,round)
  spray(at(.559,.24,.049),.052,3,fern,-.08)
  spray(left(.021,.053,.08),.191,4,fern,.314,true)
  rosette(left(.054,.044,.158),.139,9,lime,sword,-.19)
  rosette(left(.154,.058,.076),.102,9,jade,round)
  rosette(left(.248,.021,.127),.062,6,fern,tape)
  rosette(at(.672,-.007,.292),.071,9,jade,tape)
  rosette(at(.723,.001,.234),.062,7,lime,round)
  rosette(at(.429,-.012,.331),.069,8,jade,round)
  rosette(left(.185,.003,.317),.049,9,fern,round)
  if(phone){
    const boost=max(0,min(1,(.555-u)*4.36))
    for(let j=0;j<b.pos.length;j+=3){
      const edge=abs(b.pos[j]/bank)
      b.pos[j+1]*=1+boost*(.254+.424*edge)
    }
  }
  bakeShade(b,aspect,u)
  return b.geometry()
}


export function garden(aspect,time){
  const material=new T.ShaderMaterial({
    uniforms:{grain:{value:acquireGrain()},clock:time,ratio:{value:aspect}},
    side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      uniform float clock;
      attribute vec2 current;
      varying vec2 leaf;
      varying vec3 rgb,pos,n;
      varying float kind;
      void main(){
        pos=position;
        float phase=clock*.668+position.x*4.76+position.z*5.86;
        pos.x+=current.x*(sin(phase)+.24*cos(clock*1.14+position.y*9.));
        pos.y+=current.x*.158*sin(clock*.8+position.y*6.);
        n=normal;
        kind=current.y;
        leaf=uv;
        rgb=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float clock,ratio;
      varying vec2 leaf;
      varying vec3 rgb,pos,n;
      varying float kind;
      float fold(vec2 uv,float t){
        vec2 p=uv+sin(uv.yx*1.17+vec2(.33,-.25)*t)*.82;
        p+=sin(p.yx*.67+t*.24)*.64;
        float k=sin(p.x+t*.26)+cos(p.y-t*.37);
        return .016/(.016+k*k);
      }
      void main(){
        vec3 N=normalize(gl_FrontFacing?n:-n);
        vec3 sun=normalize(vec3((ratio*.18-pos.x)*1.13,.866,.44));
        vec2 st=pos.xy+pos.z*vec2(-.58,.32);
        vec4 a=texture2D(grain,st*4.17);
        vec4 b=texture2D(grain,st*1.65+a.a*.016);
        float d=dot(N,sun);
        float gloss=max(0.,dot(N,normalize(sun+vec3(0.,0.,1.))));
        float gleam=pow(gloss,24.);
        float key=.453+.357*d+.414*abs(d);
        vec3 hue=rgb*(.76+.31*b.a+.19*a.b+.123*a.r);
        if(kind>6.5 && kind<7.5){
          // Silica flecks and thin pale seams on the rounded river stones.
          float vein=abs(sin(51.*(st.y-st.x*.322)+b.a*1.72));
          float seam=1.-smoothstep(.006,.061,vein);
          hue*=.697+.357*a.g+.324*a.r;
          hue+=vec3(.177,.141,.104)*seam*b.a;
          hue+=vec3(.089,.111,.11)*gleam;
          key=.299+.906*max(0.,d);
        }else if(kind>5.5 && kind<6.5){
          vec4 band=texture2D(grain,leaf*vec2(.53,2.67)+b.g*.046);
          float crack=pow(abs(sin(leaf.y*138.+leaf.x*8.+band.b*9.+a.a*4.)),11.);
          hue*=.417+.96*band.g-.313*crack;
          hue+=vec3(.054,.084,.019)*smoothstep(.524,.766,band.a)*smoothstep(.0,.5,d);
          key=.286+.996*max(0.,d);
        }else if(kind<5.5){
          float v=abs(leaf.y-.5)*2.;
          float leafVein=leaf.x*(kind>3.5?7.:14.)-v*1.76-.73*v*v+.032*a.a;
          float crisp=1.-smoothstep(.106,.69,fwidth(leafVein));
          float ray=pow(.5+.5*cos(leafVein*6.283),10.)*crisp;
          float rib=1.-smoothstep(.001,.036+fwidth(v)*.391,v);
          if(kind<1.5)ray=.56*pow(.5+.5*cos(leaf.y*31.),4.);
          float rim=smoothstep(.889,.997,v);
          hue*=.899+.319*ray+.143*b.b+.457*rib+.213*rim;
          hue+=vec3(.088,.102,.031)*gleam*(.43+.4*b.g);
          hue+=vec3(.015,.021,.003)*(rim+rib);
        }
        // Use the same broad sun position and folds as the sand. Light
        // ripples across the three-dimensional foliage at different depths.
        vec2 q=vec2(pos.x-.18*ratio,pos.y);
        vec2 projected=(q+vec2(-.144,.339)*pos.z)*vec2(14.,23.);
        float caustic=.58*fold(projected,clock)+.42*fold(projected.yx*1.27+3.,-clock*.82);
        vec2 dapple=texture2D(grain,(q+vec2(-.33,.46)*pos.z)*.74+clock*vec2(.017,-.013)).ab;
        float shadow=.67+.483*dapple.x+.212*dapple.y;
        float depth=smoothstep(-.361,.082,pos.z);
        float lit=smoothstep(.0,.596,pos.y);
        float edgeShade=smoothstep(.19,.36,pos.z);
        vec3 col=hue*key*vec3(.968,.998,.884);
        col+=vec3(1.,.959,.619)*caustic*(.032+.291*col)*max(.07,d);
        col*=shadow*(.698+.369*smoothstep(-.026,.203,pos.y));
        col=mix(col,vec3(.027,.214,.197)*(.56+lit),.404*(1.-depth));
        col=mix(col,vec3(.004,.037,.047),.033+.346*edgeShade);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(riverPlants(aspect),material)
  mesh.name='Water garden'
  return {mesh,resize(ratio){
    material.uniforms.ratio.value=ratio
    mesh.geometry.dispose()
    mesh.geometry=riverPlants(ratio)
  },dispose(){
    mesh.geometry.dispose();material.dispose();releaseGrain()
  }}
}
