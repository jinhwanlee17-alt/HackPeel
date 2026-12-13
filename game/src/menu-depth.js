import * as T from 'three'
import {randomStream} from './aquatic-rng.js'
import {acquireGrain,releaseGrain} from './aquarium-materials.js'

// Paint the distant banks once per camera framing. Keep the soft planes of
// reeds, sand and stones separate from the animated, in-focus garden.
function farBank(aspect){
  const rand=randomStream('summer shoal'),portrait=aspect<=1
  const {sin,cos,PI,pow,abs}=Math
  const w=Math.round(860*Math.min(2.35,aspect)),h=860
  const target=document.createElement('canvas'),layer=document.createElement('canvas')
  target.width=layer.width=w
  target.height=layer.height=h
  const c=target.getContext('2d'),l=layer.getContext('2d')
  function wash(gradient,stops){
    for(const [t,color] of stops)gradient.addColorStop(t,color)
    c.fillStyle=gradient
    c.fillRect(-w,-h,3*w,3*h)
  }
  const vertical=(start,end,stops)=>wash(c.createLinearGradient(0,start*h,0,end*h),stops)
  const pool=(x,y,r,stops)=>wash(c.createRadialGradient(x*w,y*h,0,x*w,y*h,r*h),stops)
  function focus(r){
    c.filter='blur('+r+'px)'
    c.drawImage(layer,0,0)
    c.filter='none'
    l.clearRect(0,0,w,h)
  }
  function ellipse(x,y,rx,ry,tilt,color){
    l.beginPath()
    l.ellipse(x,y,rx,ry,tilt,0,2*PI)
    l.fillStyle=color;l.fill()
  }
  vertical(0,1,[[0,'#4ecbc4'],[.22,'#149fb0'],[.49,'#0785a4'],[.72,'#116f88'],[1,'#178b84']])
  pool(.73,portrait?.35:.07,portrait?.51:1.04,[[0,'#a2f3cbec'],[.29,'#66dfbdc4'],[.65,'#30cbb818'],[1,'#079ea100']])
  pool(portrait?.79:.68,-.075,portrait?.24:.47,[[0,'#fff3befe'],[.3,'#fff8c599'],[1,'#b3efcb00']])
  // Ripples of sky reflected under the surface. Place the hottest patch
  // off-center, then let it break up into scattered turquoise reflections.
  for(let i=0;i<235;i++){
    const x=w*rand(),y=h*(rand()**2*.142-.02)
    const d=abs(x/w-.67)
    const bright=rand()>.36+d*.52
    ellipse(x,y,(.02+.09*rand())*h,h*(.002+rand()*.013),rand()*.17-.085,bright?'#fffcc960':'#007e9757')
  }
  focus(7)
  for(let i=0;i<216;i++){
    const span=h*(.01+.083*rand())
    const x=w*rand(),y=h*(rand()**1.48*.121-.024)
    const tilt=(rand()-.5)*.16*span
    l.beginPath();l.moveTo(x-span,y-tilt)
    l.bezierCurveTo(x-span*.42,y-15*rand(),x+span*.24,y+13*rand(),x+span,y+tilt)
    l.quadraticCurveTo(x,y+13*rand(),x-span,y-tilt)
    l.fillStyle=rand()>.26?'#fffecd67':'#17879b58';l.fill()
  }
  focus(2.4)

  // Three receding rows of underwater meadows. The gap between the banks
  // leads the eye along the stream, in front of the taller, hazier reeds.
  function blade(x,y,len,dx,width,col){
    const bend=(rand()-.5)*len*.52
    l.beginPath();l.moveTo(x,y)
    l.bezierCurveTo(x+bend-width,y-.46*len,x+dx-width*1.5,y-len*.86,x+dx,y-len)
    l.bezierCurveTo(x+dx+width,y-len*.79,x+bend+width,y-.48*len,x,y)
    l.fillStyle=col;l.fill()
  }
  const gap=portrait?.405:.369
  for(let level=0;level<3;level++){
    const col=['#0c969789','#087c8599','#075d70d2'][level]
    const herb=['#32bca674','#148e82b5','#0e7b68d8'][level]
    const plane=.753+level*.046
    for(let i=0;i<46;i++){
      const u=rand(),edge=pow(abs(u-gap)*1.65,1.74)
      const x=w*u,y=h*(plane+.034*rand()-edge*.084+.025*sin(u*20+level))
      const len=h*(.064+edge*.39+.12*pow(1-u,5))*(.64+rand()*.75)*(portrait?.55:1)
      ellipse(x,y,h*.083,len*.34,-.24,col)
      for(let j=0;j<9;j++){
        const size=len*(.25+.91*rand())
        blade(x,y,size,(rand()-.5)*size*.82,h*(.004+.014*rand()),rand()>.69?herb:col)
      }
    }
    focus([17,8,4.7][level])
    vertical(.51,.83,[[0,'#079da500'],[1,level===0?'#40d5bd94':'#35c0b843']])
  }
  // The shallows. Keep a line of open sand between the stones and leaves.
  const horizon=portrait?.818:.785
  const beach=l.createLinearGradient(0,horizon*h,0,h)
  for(const [t,col] of [[0,'#4ab2aa'],[.16,'#86c3ab'],[.58,'#dfd5a5'],[1,'#b2aa7d']])beach.addColorStop(t,col)
  l.fillStyle=beach
  l.beginPath();l.moveTo(0,h)
  for(let i=0;i<=120;i++){
    const u=i/120
    l.lineTo(w*u,h*(horizon+.008*sin(23*u)+.006*cos(u*39)+.0015*rand()))
  }
  l.lineTo(w,h);l.fill()
  focus(4)
  for(let i=0;i<2600;i++){
    const u=rand(),t=rand(),r=(.2+t*rand())*h*.0027
    ellipse(u*w,h*(horizon+.014+t*.22),r,r*(.12+.37*rand()),-.14,rand()>.55?'#fff7b696':'#3564584f')
  }
  focus(.82)
  for(let level=0;level<2;level++){
    for(let i=0;i<85;i++){
      const t=rand(),u=rand(),x=u*w
      const d=abs(u-gap-.083*sin(4*t))
      const y=h*(horizon+.041+.16*t+level*.023)
      const rad=(.012+.054*rand()**2)*(.37+1.3*t)*h*(portrait?.54:1)
      if(d<.082+.145*t&&rand()>.11)continue
      const r=rad*(d<.13?.22:.94)
      const k=r*(.26+rand()*.62)
      ellipse(x-r*.41,y,r*1.79,k*.58,-.07,'#08646363')
      const stone=l.createLinearGradient(x,y-k,x,y)
      stone.addColorStop(0,['#b5be8d','#a8b897','#96b598','#719d88'][i%4])
      stone.addColorStop(.54,'#538b79');stone.addColorStop(1,'#206a65')
      ellipse(x,y-.52*k,r,k*.78,rand()*.58-.29,stone)
      if(i%4===0){
        for(let j=0;j<9;j++)blade(x,y,r*(.64+rand()*2.32),(rand()-.5)*r*3.2,r*.155,j%2?'#26835f':'#5ba363')
      }
    }
    focus(level===0?4.8:2.6)
  }
  // A pocket of clear blue shade for the lettering and sunlit edges on the
  // opposite side. The sand still picks up warm light in the foreground.
  const shade=c.createLinearGradient(0,0,w,0)
  wash(shade,[[0,'#00567696'],[.31,'#0073a338'],[.66,'#00a69900'],[1,'#00666664']])
  c.save()
  c.translate(w*.225,h*(portrait?.279:.43))
  c.scale(portrait?1.23:1,portrait?1:.82)
  pool(0,0,portrait?.354:.654,[[0,'#026595e6'],[.52,'#076591ca'],[1,'#0079a200']])
  c.restore()
  pool(.065,.84,.296,[[0,'#006b7585'],[1,'#00738d00']])
  // Soft banks behind the nearest driftwood. Just a few blades graze
  // the left edge, leaving the title and the bright sand channel clear.
  for(let i=0;i<34;i++){
    const u=rand()*.195-.054
    const length=(.062+.342*rand())*(1-u*4)*(portrait?.48:1)
    blade(w*u,h*(.808+.112*rand()),h*length,h*length*(rand()-.61)*.74,
      h*(.009+.018*rand()),i%3?'#0759755f':'#2da79350')
  }
  for(let i=0;i<43;i++){
    const u=.721+rand()*.36
    const length=(.132+rand()*.42)*(portrait?.44:1)
    blade(w*u,h*(.79+.123*rand()),h*length,h*length*(rand()-.53)*.7,
      h*(.011+.034*rand()),i%3?'#087e775f':'#1da99050')
  }
  focus(9)
  pool(1,.95,.61,[[0,'#07523cc4'],[1,'#03766b00']])
  pool(1,-.07,portrait?.17:.34,[[0,'#057486d6'],[1,'#0b979700']])
  // Floating leaves at the edge of the sunlit surface.
  const floating=portrait?.47:1
  for(let i=0;i<38;i++){
    const t=rand()**2,u=t*.254-.022
    const y=rand()*.098*floating*(1-.73*t)-.014
    const size=h*(.02+.052*rand())*floating*(1.-.64*t)
    ellipse(u*w,y*h,size,size*(.091+.19*rand()),(rand()-.59)*.41,
      ['#116959bd','#1a8368cd','#559951a6','#13756abb'][i%4])
    ellipse(u*w,y*h-size*.137,size*.98,size*.141,-.08,'#9ebc544f')
  }
  focus(2.95*floating)
  const texture=new T.CanvasTexture(target)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

// The backdrop only needs one draw call. Independent wave trains bend the
// reflected ceiling and moving caustics across the bed. Their frequency
// increases towards the horizon to match the foreshortening of the sand.
export function shallows(clock){
  const material=new T.ShaderMaterial({
    uniforms:{bank:{value:null},ratio:{value:1},clock,grain:{value:acquireGrain()}},
    depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float clock,ratio;
      uniform sampler2D bank,grain;
      float fold(vec2 uv, float t){
        vec2 p=uv+sin(uv.yx*1.17+vec2(.33,-.25)*t)*.82;
        p+=sin(p.yx*.67+t*.24)*.64;
        float k=sin(p.x+t*.26)+cos(p.y-t*.37);
        return .016/(.016+k*k);
      }
      void main(){
        vec2 p=vec2(st.x,1.-st.y);
        float t=clock;
        float ceiling=1.-smoothstep(.035,.175,p.y);
        vec2 q=vec2((p.x-.68)*ratio,p.y);
        vec2 ripple=texture2D(grain,q*vec2(1.53,3.5)+vec2(t*.026,-t*.014)).ba-.5;
        vec3 col=texture2D(bank,st+ceiling*ripple*vec2(.022,.008)).rgb;
        float offset=q.x+(ratio<=1.?-.04:.39)*q.y;
        vec2 d=vec2(offset/(1.+.7*q.y),t*.014+p.y*.061);
        vec2 sun=texture2D(grain,d*vec2(.97,.78)).ab;
        float light=sun.x*.65+.35*sun.y;
        float haze=(1.-smoothstep(0.,.53,abs(d.x)))*(1.-smoothstep(.025,.77,p.y));
        if(ratio<=1.)haze*=mix(.09,.74,smoothstep(.5,.84,p.x));
        col+=vec3(.86,1.,.60)*haze*(.019+.191*smoothstep(.256,.901,light));
        float horizon=ratio<=1.?.818:.785;
        float sand=smoothstep(horizon-.009,horizon+.108,p.y);
        if(sand+ceiling>.002){
          vec2 v=vec2(q.x,ceiling>.0?p.y:1.-p.y);
          float depth=1./(1.+v.y*(ceiling>.0?5.:6.6));
          vec2 projected=v*depth*vec2(27.,165.);
          projected.x+=.09*projected.y;
          projected.y+=.11*projected.x;
          float a=fold(projected,t),b=fold(projected.yx*1.27+3.,-t*.82);
          float refraction=(.58*a+.42*b)*(.37+.63*light);
          col+=vec3(1.,.955,.62)*refraction*(sand*.49+ceiling*.126)*(.15+col);
        }
        float speck=texture2D(grain,gl_FragCoord.xy/256.).r-.5;
        col+=(.0024+.029*col)*speck;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
  mesh.name='Sunlit shallows'
  mesh.renderOrder=-5
  mesh.frustumCulled=false
  const {bank,ratio}=material.uniforms
  return {mesh,resize(r){
    bank.value?.dispose()
    bank.value=farBank(r)
    ratio.value=r
  },dispose(){
    mesh.geometry.dispose()
    bank.value?.dispose()
    material.dispose()
    releaseGrain()
  }}
}
