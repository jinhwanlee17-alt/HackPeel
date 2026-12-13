import * as T from 'three'
import {lookup} from './catalog.js'
import {createShoal} from './shoal.js'
import {veilFins} from './menu-angel.js'
import {garden} from './menu-garden.js'
import {shallows} from './menu-depth.js'

const {sin,cos,PI,min,max}=Math

// Position shoals against the negative space around the menu. They hold a
// station in the same current, with independent glides and tail beats.
const rainbow=[
  [.498,.537,.115,.93],[.554,.654,.111,.74],[.617,.588,.143,1],[.696,.65,.091,.64]
]
const narrowRainbow=[
  [.164,.672,.085,.93],[.274,.773,.095,.99],[.413,.697,.076,.74],[.65,.753,.077,.59]
]
const platies=[
  [.506,.323,.078,.55],[.538,.238,.095,.79],[.877,.269,.114,.89]
]

function swimmers(scene,clock){
  const uniforms={
    uTime:clock,uLamp:{value:new T.Color('#ffe5a6')},uTint:{value:new T.Color('#13b7ab')},
    uBoost:{value:.94},uHeight:{value:1},uLine:{value:1},uHasCube:{value:0},uEnvironment:{value:null}
  }
  const ctx={width:2,height:1,depth:1,bottom:0,detail:true,circular:false,pond:false,seed:'brook',obstacles:[],clock,uniforms}
  // A close, warm key and blue-green bounced light from the river below.
  // Only the title's instances get this material and fin treatment.
  const make=(id,count,depth)=>{
    const f=lookup('fish',id)
    const shoal=createShoal(f,count,ctx)
    const {mesh}=shoal
    if(id==='koi-angelfish')veilFins(mesh)
    mesh.frustumCulled=false
    mesh.position.z=depth
    for(const m of [mesh.material].flat()){
      if(id==='boesemani-rainbowfish'){
        m.vertexShader=m.vertexShader.replace('vec3 p=position;', 'vec3 p=position*vec3(1.,.737,1.);')
        m.fragmentShader=m.fragmentShader.replace('vec3 pigment=sampleColor.rgb;',`
          vec3 pigment=sampleColor.rgb;
          if(part<.5 || abs(part-5.)<.25){
            // Cool iridescent front with fine indigo racing bars transitioning
            // into the warm tail stock, characteristic of the male rainbow.
            float bars=pow(.5+.5*sin(103.*vUv.x+2.*vUv.y),5.);
            float back=1.-smoothstep(.24,.65,vUv.y);
            float flank=smoothstep(.315,.477,vUv.x+.017*cos(48.*vUv.y));
            pigment=mix(vec3(.94,.348,.026),vec3(.016,.145,.693),flank);
            pigment+=vec3(.014,.156,.114)*flank*(1.-back);
            pigment*=.76+.34*back-.29*flank*bars;
            pigment+=vec3(.013,.153,.179)*smoothstep(.4,.53,vUv.x)*pow(sin(clamp(vUv.y,0.,1.)*3.14),23.);
            float scales=pow(.5+.5*sin(vUv.y*242.+.87*cos(vUv.x*134.)),5.);
            pigment+=vec3(.024,.052,.12)*scales*flank;
            pigment*=1.-.57*smoothstep(.531,.757,vUv.y);
          }
        `)
      }
      m.fragmentShader=m.fragmentShader
        .replace('vec3(-.264,1.,.227)','vec3(-.295,1.,.398)')
        .replace('vec3(.27,.32,.349),vec3(.72,.82,.86)','vec3(.32,.49,.53),vec3(.77,.83,.82)')
        .replace('vec3(.941,.994,1.),uLamp,.39','vec3(1.,1.,.97),uLamp,.55')
        .replace('gl_FragColor=vec4(color,alpha);',`
          float water=smoothstep(.0,.24,-vTank.z);
          color*=vec3(1.05,.979,.917);
          color+=vec3(.068,.154,.174)*rim*(.42+sky);
          color=mix(color,vec3(.008,.363,.446),${count>1?'.034+.295*water':'.016'});
          gl_FragColor=vec4(color,alpha);
        `)
    }
    scene.add(mesh)
    return shoal
  }
  const main=make('koi-angelfish',1,.27)
  const group=make('boesemani-rainbowfish',rainbow.length,.052)
  const gold=make('sunset-platy',platies.length,.015)
  function pose(shoal,t,layout,aspect,lead){
    const attr=shoal.mesh.geometry.attributes.stroke
    const phone=aspect<=1,turn=shoal===gold
    for(let i=0;i<layout.length;i++){
      const o=shoal.swimmers[i],[x,y,size,strength]=layout[i]
      const phase=i*2.3+(turn?3.8:.58),pace=t*(lead?.27:turn?.47:.39)
      const wave=sin(pace+phase)
      const drift=sin(pace*1.08+.49)-.24*sin(.73*pace+phase)
      const glide=lead?.63+.23*wave:.75+.22*wave
      const length=size*min(1,aspect*(phone?1.85:.79))
      o.scale=length
      o.position.set((x-.5)*aspect-(lead?.093:.271)*drift*length,
        1-y+wave*(lead?.044:.116)*length,(strength-1)*.3)
      o.heading=(turn&&x<.7?0:PI)+(lead?.22:.133)+(lead?.23:.42)*sin(phase+pace*.82)
      o.pitch=(lead?.019:.042)+.084*cos(pace*1.09+phase)
      o.roll=.069*sin(phase+pace)
      const beat=t*(lead?3.16:6.8)+phase+.53*wave
      attr.setXYZW(i,beat,glide*(lead?.086:.12),.028*wave,t*(lead?3.6:6.4)+phase)
    }
    shoal.draw()
  }
  const wide=[[.682,.356,.36,1]]
  // Fit the lower shoal under the last button. On a short phone the extra
  // Resume action can use considerably more space than on first launch.
  const portrait=[[.702,.552,.23,1]]
  const narrowPlaties=[[.163,.584,.066,.81],[.33,.505,.079,.79],[.842,.371,.079,.52]]
  return {
    resize(r,clearance){
      if(r>1)return
      const low=max(.502,clearance+.044)
      portrait[0][1]=min(.672,max(.553,low+.047))
      portrait[0][2]=low>.57?.188:.228
      const split=low>.54
      narrowPlaties[0][0]=split?.892:.163
      narrowPlaties[0][1]=split?.207:low+.066
      narrowPlaties[1][1]=min(.63,low)
      narrowPlaties[2][1]=min(.391,.344+max(0,.67-r)*.183)
    },
    draw(t,r){
      const slim=r<=1
      pose(group,t,slim?narrowRainbow:rainbow,r,false)
      pose(gold,t,slim?narrowPlaties:platies,r,false)
      pose(main,t,slim?portrait:wide,r,true)
    },
    dispose(){
      for(const {mesh} of [main,group,gold]){
        mesh.dispose()
        mesh.geometry.dispose()
        const mats=[mesh.material].flat()
        mats[0].map.dispose()
        for(const m of mats)m.dispose()
      }
    }
  }
}

// Tiny releases from three planted pockets. A full cluster rises in a few
// seconds, with a rest before the next one reaches the open water.
function airTrails(clock){
  const geometry=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(2,2)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position',quad.getAttribute('position'))
  const pulses=[]
  for(const [source,start,scale] of [[0,.23,1],[1,.46,.91],[2,.113,.87]]){
    for(const [delay,radius,drift] of [[0,.005,0],[.034,.0032,.009],[.06,.0063,.023],[.08,.002,-.008]]){
      pulses.push(source,start-delay,radius*scale,drift)
    }
  }
  geometry.setAttribute('pulse',new T.InstancedBufferAttribute(new Float32Array(pulses),4))
  geometry.instanceCount=pulses.length/4
  const ratio={value:1}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,ratio},
    vertexShader:`
      attribute vec4 pulse;
      uniform float clock,ratio;
      varying vec2 uvBubble;
      varying float fade;
      void main(){
        float id=pulse.x;
        bool tall=ratio<=1.;
        float t=fract(clock/(11.6+id*1.93)+pulse.y);
        float rise=t*1.56;
        float x=id==0.?(tall?.883:.861):id==1.?(tall?.389:.57):.081;
        float y=id==0.?(tall?.165:.31):id==1.?.152:.089;
        float column=y+rise;
        float drift=.010*sin(clock*2.+rise*14.+id*1.73)+pulse.w;
        float radius=pulse.z*(.87+rise*.5)*(tall?.82:1.);
        vec2 center=vec2((x-.5)*ratio+drift,column);
        vec2 point=center+position.xy*radius;
        fade=smoothstep(.0,.081,rise)*(1.-smoothstep(.67,.949,column));
        if(tall&&id>0.)fade*=1.-smoothstep(.31,.441,column);
        uvBubble=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,.196,1.);
      }`,
    fragmentShader:`
      varying vec2 uvBubble;
      varying float fade;
      void main(){
        float radius=length(uvBubble);
        float edge=max(.084,.48*fwidth(radius));
        float rim=smoothstep(.65-edge,.82,radius)*(1.-smoothstep(.89-edge,1.,radius));
        float glint=1.-smoothstep(.05,.385,length(uvBubble-vec2(-.28,.5)));
        float light=.55+.45*abs(uvBubble.y);
        float weight=.082*(1.-smoothstep(.3,.9,radius))+rim*.65+glint;
        gl_FragColor=vec4(mix(vec3(.27,.83,.93),vec3(1.,1.,.88),light+glint),weight*fade);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Air trails'
  mesh.frustumCulled=false
  return {mesh,resize(r){ratio.value=r},dispose(){geometry.dispose();material.dispose()}}
}

export function menuWater(host,settings){
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  if(!gl)return null
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,.5,-.5,.01,5)
  camera.position.set(0,.5,2)
  const clock={value:0},motion=matchMedia('(prefers-reduced-motion: reduce)')
  const school=swimmers(scene,clock)
  const plants=garden(host.clientWidth/host.clientHeight,clock)
  const bank=shallows(clock),pearls=airTrails(clock)
  scene.add(bank.mesh,plants.mesh,pearls.mesh)
  let slowFrames=0,adaptive=1
  let frame,previous=0,elapsed=0,ratio=0,width=0,height=0,quality='',active=false,closed=false
  const modal=document.querySelector('#modal')
  function draw(){
    clock.value=elapsed
    school.draw(elapsed,ratio)
    renderer.render(scene,camera)
  }
  function tick(now){
    if(!active||closed)return
    frame=requestAnimationFrame(tick)
    const dt=now-previous
    if(dt<1000/(quality==='Eco'?18:30)-1)return
    previous=now
    if(quality==='Auto'&&adaptive>.65){
      slowFrames=max(0,slowFrames+(dt>57?1:-1))
      if(slowFrames>=22){
        slowFrames=0
        adaptive*=.8
        width=0
        sync()
        return
      }
    }
    elapsed+=min(dt,85)*.001
    draw()
  }
  function sync(){
    if(closed||canvas.hidden)return
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    const r=w/h
    const play=!!settings.motion&&!motion.matches
    const changed=width!==w||height!==h||quality!==settings.graphics
    if(changed){
      width=w;height=h;quality=settings.graphics
      const limit=quality==='Eco'?.66:quality==='High'?2.36:1.42
      const scale=min(devicePixelRatio,quality==='Eco'?1:1.6,Math.sqrt(limit*1e6/(w*h)))*(quality==='Auto'?adaptive:1)
      renderer.setSize(max(1,Math.round(w*scale)),max(1,Math.round(h*scale)),false)
      const buttons=document.querySelector('.title-screen .start-buttons')
      const clearance=buttons?buttons.getBoundingClientRect().bottom/h:.48
      school.resize(r,clearance)
      if(ratio!==r){
        bank.resize(r)
        pearls.resize(r)
        if(ratio)plants.resize(r)
        ratio=r
        camera.left=-r*.5;camera.right=r*.5;camera.updateProjectionMatrix()
      }
    }
    canvas.dataset.quality=quality
    canvas.dataset.motion=play?'on':'off'
    const next=play&&!document.hidden&&!modal.childElementCount
    if(changed||!canvas.isConnected)draw()
    if(active===next)return
    active=next
    cancelAnimationFrame(frame)
    previous=performance.now()
    if(active)frame=requestAnimationFrame(tick)
  }
  const resize=new ResizeObserver(sync),overlay=new MutationObserver(sync)
  const lost=()=>{canvas.hidden=true;active=false;cancelAnimationFrame(frame)}
  const restore=()=>{canvas.hidden=false;width=0;sync()}
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('webglcontextrestored',restore)
  sync()
  host.replaceChildren(canvas)
  resize.observe(host)
  overlay.observe(modal,{childList:true})
  document.addEventListener('visibilitychange',sync)
  motion.addEventListener('change',sync)
  return {sync,dispose(){
    closed=true;cancelAnimationFrame(frame)
    resize.disconnect();overlay.disconnect()
    document.removeEventListener('visibilitychange',sync)
    motion.removeEventListener('change',sync)
    school.dispose();plants.dispose();bank.dispose();pearls.dispose()
    canvas.removeEventListener('webglcontextlost',lost)
    canvas.removeEventListener('webglcontextrestored',restore)
    canvas.remove()
    renderer.dispose()
    renderer.forceContextLoss()
  }}
}
