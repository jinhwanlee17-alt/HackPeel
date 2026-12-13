import * as THREE from 'three';
import { paintFish } from './fish-skin.js';
import { randomStream } from './aquatic-rng.js';
export { randomStream };

const {sin, cos, pow, PI, min, max, abs} = Math;
const TAU = PI * 2;
const mix = (a, b, t) => a + t * (b - a);

// Body start, half-height, half-width, tail spread, fork depth and tail stock.
const profiles = {
  slim:     [-.272, .10, .060, .127, .095, .033],
  long:     [-.335, .077,.058, .090, .018, .037],
  oval:     [-.275, .16, .083, .132, .037, .055],
  deep:     [-.286, .23, .090, .144, .055, .061],
  betta:    [-.162, .13, .065, .251,-.085, .065],
  angel:    [-.220, .24, .065, .196, .047, .071],
  bottom:   [-.295, .11, .096, .111, .035, .046],
  goldfish: [-.164, .19, .128, .182, .105, .055],
  shark:    [-.283, .116,.078, .187, .121, .043],
  puffer:   [-.281, .206,.182, .112, .014, .039],
  ray:      [-.126, .075,.225, .035, .010, .018]
};

// Stations run from the gill plates to the lips. Independent upper jaw,
// lower jaw and width curves distinguish a grazing beak, a cutting jaw,
// an upturned surface mouth and the short muzzle of a rounded reef fish.
const stations=[.60,.695,.766,.83,.892,.939,.968,.987,1];
const heads={
  grazing:[
    [1,.904,.753,.51,.246,.047,-.043,-.063,-.142],
    [-.93,-.868,-.79,-.662,-.451,-.286,-.238,-.213,-.142],
    [1,.969,.874,.709,.488,.313,.228,.169,0],.774,.359
  ],
  tang:[
    [1,.973,.844,.674,.41,.181,.062,.009,-.097],
    [-.938,-.897,-.817,-.696,-.536,-.373,-.251,-.217,-.097],
    [1,.988,.928,.794,.632,.437,.288,.167,0],.804,.278
  ],
  clown:[
    [1,1.016,.952,.84,.624,.376,.197,.114,-.027],
    [-.933,-.826,-.744,-.637,-.55,-.432,-.318,-.205,-.027],
    [1,.996,.907,.844,.717,.54,.411,.279,0],.824,.305
  ],
  arowana:[
    [1,.949,.876,.772,.651,.607,.63,.673,.602],
    [-.927,-.84,-.694,-.535,-.301,-.04,.198,.417,.602],
    [1,.959,.833,.763,.687,.588,.466,.336,0],.794,.327
  ],
  labyrinth:[
    [1,.974,.831,.674,.523,.417,.342,.337,.242],
    [-.946,-.92,-.809,-.635,-.406,-.175,-.002,.082,.242],
    [1,.963,.88,.759,.612,.451,.337,.22,0],.833,.29
  ],
  cichlid:[
    [1,.965,.904,.77,.548,.271,.137,.082,-.013],
    [-.939,-.898,-.849,-.719,-.564,-.391,-.252,-.19,-.013],
    [1,.955,.88,.748,.681,.54,.427,.301,0],.828,.243
  ],
  carp:[
    [1,1.037,.932,.734,.439,.169,.02,-.021,-.149],
    [-.943,-.864,-.755,-.642,-.475,-.333,-.276,-.236,-.149],
    [1,.968,.904,.75,.576,.339,.239,.154,0],.813,.227
  ],
  minnow:[
    [1,.978,.846,.717,.561,.345,.214,.164,.071],
    [-.945,-.862,-.733,-.532,-.329,-.186,-.093,-.05,.071],
    [1,.945,.854,.704,.557,.382,.288,.214,0],.827,.234
  ]
};
function sampleProfile(t,values){
  let k=0;
  while(k<stations.length-2 && stations[k+1]<t)k++;
  const span=stations[k+1]-stations[k];
  const u=min(1,max(0,(t-stations[k])/span));
  const previous=max(0,k-1),next=min(stations.length-1,k+2);
  const m=(values[k+1]-values[previous])*span/(stations[k+1]-stations[previous]);
  const n=(values[next]-values[k])*span/(stations[next]-stations[k]);
  return mix(values[k],values[k+1],u*u*(3-2*u))+u*(1-u)*(m*(1-u)-n*u);
}

function anatomy(f) {
  const shape = f.shape;
  let [start,h,w,spread,fork,stock] = profiles[shape] || profiles.oval;
  if(/discus/.test(f.id)) { h=.284; start=-.246; spread=.131; }
  if(/-tetra/.test(f.id) && shape==='oval'){ h=.125; spread=.113; fork=.071; }
  if(/clownfish/.test(f.id)){ h=.177; spread=.103; fork=-.015; }
  if(/yellow-tang|sailfin-tang|butterflyfish/.test(f.id)){h=.22;start=-.259;spread=.115;fork=.024;}
  if(/blue-tang/.test(f.id)){h=.174;start=-.267;spread=.121;fork=.046;}
  if(/-koi$|sarasa-comet|comet-goldfish/.test(f.id)) { w=.104; h=.126; fork=.076; }
  if(/arowana/.test(f.id)){ h=.092; spread=.099; fork=-.013; }
  if(/guppy/.test(f.id)){ start=-.19; h=.109; }
  const [end, L] = [.495, .495-start];
  const loc = t => start + L*t;
  const flat = shape === 'bottom' || shape === 'ray';
  const betta = shape === 'betta', angel = shape === 'angel', shark = shape === 'shark';
  const gold = shape === 'goldfish', ray = shape === 'ray', round = shape === 'puffer';
  const streamlined=/arowana|moray|bichir|kuhli|dojo|knifefish/.test(f.id);
  const tall=angel||shape==='deep';
  const ornate=/halfmoon|crowntail|fantail|butterfly-koi/.test(f.id);
  const reef=/tang|wrasse|damselfish|clownfish|angelfish|butterflyfish|triggerfish|chromis/.test(f.id);
  const upturned=/arowana|guppy|killifish|betta|gourami|ricefish/.test(f.id);
  const bottomMouth=flat||/-koi$|shark/.test(f.id);
  const headShape=/yellow-tang|sailfin-tang|butterflyfish|rabbitfish/.test(f.id)?heads.grazing:
    /tang|angelfish|triggerfish/.test(f.id)?heads.tang:
    /clownfish|chromis|damselfish/.test(f.id)?heads.clown:
    /arowana/.test(f.id)?heads.arowana:
    upturned?heads.labyrinth:/-koi$|comet/.test(f.id)?heads.carp:
    /oscar|ram|cichlid|acara|peacock-bass/.test(f.id)?heads.cichlid:
    !flat&&!gold&&!shark&&!round&&!streamlined&&!tall?heads.minnow:null;
  // The anterior and posterior taper independently. The dorsal crest,
  // breast, caudal peduncle and snout all have distinct centers of curvature.
  function section(t) {
    const head=max(0,(t-.71)/.29);
    const k=pow(t,round||gold?1.76:flat?1.72:tall?1.217:1.396);
    const bulk=max(0,sin(PI*k));
    const curve=pow(bulk,streamlined?.38:round?.413:gold?.577:tall?.768:.782);
    const base=stock*pow(1-t,4.69);
    const jaw=(upturned?.311:bottomMouth?-.455:reef?-.143:.024);
    const y=h*((flat?-.237:.087)*curve + jaw*pow(head,1.56) + .049*sin(t*2*PI));
    const radius=h*curve+base;
    const halfWidth=w*pow(bulk,ray?.904:flat?.548:round?.442:.697)+base*.30;
    if(!headShape||t<=.60)return [loc(t),y,radius,halfWidth];
    const blend=min(1,(t-.6)/.117);
    const upper=sampleProfile(t,headShape[0])*h;
    const lower=sampleProfile(t,headShape[1])*h;
    return [loc(t),mix(y,(upper+lower)*.5,blend),mix(radius,(upper-lower)*.5,blend),
      mix(halfWidth,w*sampleProfile(t,headShape[2]),blend)];
  }
  const fins = [];
  function fin(root0,root1,fringe,n = 16) {
    const rays = [];
    for(let i=0;i<=n;i++) {
      const t=i/n;
      rays.push([[mix(root0[0],root1[0],t),mix(root0[1],root1[1],t)],fringe(t)]);
    }
    fins.push(rays);
  }
  function crest(from,to,sign,height,rake,peak,notch=0) {
    const rays=[];
    for(let i=0;i<=24;i++){
      const t=i/24;
      const [x,y,r]=section(mix(from,to,t));
      const crest=pow(max(0,sin(PI*pow(t,peak))),.54);
      const split=notch*Math.exp(-((t-.415)**2)/.0048);
      const lift=height*crest*(1.-split+.026*sin(53*t));
      rays.push([[x,y+sign*r*.903],[x-rake*crest*(1-t*.67),y+sign*(r*.988+lift)]]);
    }
    fins.push(rays);
  }
  if (f.shape === 'snail') {
    return {start:-.39,h:.297,w:.26,fins:[],section(t) {
      const v = Math.sqrt(max(0,1-(2*t-1)**2));
      return [-.39+.596*t,.029,.294*v,.26*v];
    }};
  }
  if (f.shape === 'shrimp') {
    return {start:-.31,h:.09,w:.057,fins:[],section(t) {
      const k=pow(sin(t*PI),.6);
      return [-.31+.62*t,.12*k-.047,.081*k,.059*k];
    }};
  }
  if (ray) {
    fin([start+.05,.025],[start+.05,-.025],t=>[-.53,.007-t*.014]);
    fin([start,.015],[.45,.015],t=>[start+t*.56,.09*sin(PI*t)]);
  } else {
    const guppy = /guppy/.test(f.id);
    fin([start+.039, -stock*.859],[start+.039, stock*.859],t=>{
      const u=2*t-1;
      const split=/crowntail/.test(f.id)&&Math.round(t*28)%2?.058:0;
      const flare=ornate?.006*cos(13*t):gold?-.024:0;
      const a=u*1.299;
      if(betta)return [-.18-.341*cos(a)+split+.011*sin(41*t),spread*sin(a)+flare];
      if(headShape===heads.clown||/oscar|puffer|arowana|gourami/.test(f.id)){
        return [start-.224+.175*(1-cos(a*.86))+.0028*sin(t*44),spread*sin(a)];
      }
      const forked=guppy?-.038:fork;
      const edge=pow(abs(u),1.537);
      return [
        -.51+forked*(1-edge)+(ornate?.012*sin(31*t):.0024*sin(39*t))
           +(.036+.313*abs(forked))*pow(abs(u),12),
        spread*sin(u*1.32)*(shark?1+.32*u:guppy?1.36:1)+flare
      ];
    },28);
    if(/swordtail/.test(f.id))
      fin([start+.055,-.013],[start+.05,-.054],t=>[-.547+.094*t,-.241+.125*t]);
    if(/arowana/.test(f.id))
      fin([loc(.97),.04],[loc(.989),.056],t=>[.552,.095+.004*t]);
    if(/cory|loach|catfish/.test(f.id))
      for(const sign of [-1,1])fin([loc(.935),-.01],[loc(.953),-.037],
        t=>[.485+sign*(.034+t*.007),-.124+t*.014],3);
    if (!round) {
      const dorsalHeight=betta?.161:/sailfin/.test(f.id)?h*.816:shark?.131:reef?h*.271:streamlined?.048:h*.473;
      if(angel){
        fin([loc(.11),.062],[loc(.63),h*.83], t=>[loc(-.21+t*.84),.462-.242*pow(t,1.45)]);
        fin([loc(.1),-.062],[loc(.61),-h*.82], t=>[loc(-.208+t*.86),-.435+.266*pow(t,1.45)]);
      }else if(betta){
        crest(.014,.58,1,dorsalHeight,.254,.776);
        crest(.017,.657,-1,.161,.249,.791);
      }else if(reef||headShape===heads.cichlid){
        const paired=headShape===heads.clown;
        crest(.135,.783,1,dorsalHeight,paired?.096:.134,.895,paired?.707:.16);
        crest(.127,paired?.436:.648,-1,h*(paired?.352:.301),.114,.867);
      }else if(streamlined){
        crest(.036,.44,1,h*.57,.073,.696);
        crest(.022,.598,-1,h*.626,.062,.751);
      } else {
        const tetra=/-tetra/.test(f.id);
        crest(tetra?.395:.271,.647,1,dorsalHeight,shark?.062:.104,shark?1.633:1.187);
        crest(.119,tetra?.465:.399,-1,h*(tetra?.43:.369),.074,.935);
      }
      if (/tetr|salmon|trout|shark/.test(f.id))
        fin([loc(.12),h*.34],[loc(.22),h*.39],t=>[loc(.114+t*.104),h*(.28+t*.21+.26*sin(PI*t))]);
      const streamers=angel || betta || /gourami/.test(f.id);
      if(streamers) fin([loc(.52),-h*.65],[loc(.65),-h*.83],t=>[
        loc(.226+t*.426),mix(-min(.36,h*1.9),-h*.91,pow(t,.63))
      ]);
      else if(!reef)crest(.506,.63,-1,h*.279,.088,1.07);
    } else {
      for(const sign of [-1,1])
        fin([loc(.18),sign*h*.4],[loc(.34),sign*h*.55],t=>[loc(.093+t*.27),sign*h*(.63+.32*sin(t*PI))]);
    }
  }
  const et=headShape?.[3]??(round?.827:ray?.796:/cory/.test(f.id)?.816:.852);
  const [ex,ey,ry,rz]=section(et);
  const eye={x:ex,y:ey+ry*(headShape?.[4]??(flat?.476:.257)),z:rz*.965,r:max(.014,min(.026,h*(round?.146:.14)))};
  return {start,h,w,end,L,loc,section,fins,flat,ray,round,eye,ornate,headShape};
}


const icons=new Map();
export function fishPortrait(fish) {
  if(!icons.has(fish.id)) {
    const source=paintFish(fish,anatomy(fish));
    const icon=document.createElement('canvas');
    icon.width=184; icon.height=132;
    const c=icon.getContext('2d');
    const height=fish.shape==='angel'||fish.shape==='snail'||/sailfin/.test(fish.id)?132:162;
    const width=height*source.width/source.height;
    c.drawImage(source,(184-width)/2,(132-height)/2,width,height);
    icons.set(fish.id,icon.toDataURL('image/png'));
  }
  return icons.get(fish.id);
}

// One indexed mesh per species. A small attribute stream identifies each
// membrane, the lenses, gill cover and the fins' attachment points.
function fishGeometry(f,a,detail) {
  const {section,fins,eye}=a;
  const xyz=[],uv=[],skin=[],indices=[],transparent=[];
  function vertex(x,y,z,part=0,u=0,v=0,side=0) {
    xyz.push(x,y,z);
    uv.push(.5+x*282/320,.5+y*282/288);
    skin.push(part,u,v,side);
  }
  function rows(n,m,make) {
    const offset=xyz.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++) {
      make(i/n,j/m,i,j);
      if(i&&j) {
        const p=offset+i*(m+1)+j;
        const part=skin[4*p];
        const stream=detail&&part>=1&&part<=3?transparent:indices;
        stream.push(p-m-2,p-m-1,p-1,p-1,p-m-1,p);
      }
    }
  }
  // Radial belly, narrower rounded back, extra stations near the muzzle.
  const stations=detail?36:14,segments=detail?22:8;
  rows(stations,segments,(u,v)=>{
    const t=1-pow(1-u,1.406);
    const [x,y,r,w]=section(t);
    const s=cos(v*TAU);
    vertex(x,y+s*r*.992,w*sin(v*TAU)*(1-.118*s),0,t,v);
  });
  for (const [fi,rays] of fins.entries()) {
    const steps=detail?4:1;
    const n=rays.length-1;
    rows(detail?n:max(3,Math.ceil(n*.59)),steps,(u,v)=>{
      const [p,q]=rays[Math.round(u*n)];
      const curtain=fi===0 && a.ornate;
      const ridge=(curtain?.014:.0033)*sin(u*TAU*(curtain?7:3))*(.5+v)*v;
      vertex(mix(p[0],q[0],v),mix(p[1],q[1],v),ridge+fi*.00033,fi?1:2,u,v);
    });
  }
  function flank(x,y) {
    const t=max(.001,min(.999,(x-a.start)/a.L));
    const [,cy,r,w]=section(t);
    const k=(y-cy)/max(.0001,r);
    return w*Math.sqrt(max(.0,1.-k*k))*(1.-.118*k);
  }
  if(!eye) {
    // Shells and shrimp are viewed from above as often as from the side.
    // Keep the feet, legs and antennae volumetric even for a desktop cube.
    function lobe(x,y,z,rx,ry,rz,part) {
      rows(detail?7:4,detail?10:6,(u,v)=>{
        const q=sin(PI*u);
        vertex(x+rx*cos(PI*u),y+ry*q*cos(TAU*v),z+rz*q*sin(TAU*v),part,u,v);
      });
    }
    function feeler(p,m,q,r,side) {
      rows(detail?6:3,4,(u,v)=>{
        const k=1-u;
        const curve=i=>k*k*p[i]+2*u*k*m[i]+u*u*q[i];
        const radius=r*(1-.62*u);
        vertex(curve(0)+radius*cos(v*TAU),curve(1)-radius*cos(v*TAU)*.42,
          side*(curve(2)+radius*sin(v*TAU)),7,u,v,side);
      });
    }
    if(f.shape==='snail'){
      lobe(.029,-.239,0,.409,.082,.122,7);
      lobe(.237,-.192,0,.144,.067,.119,7);
      for(const side of [-1,1]){
        feeler([.312,-.198,.061],[.409,-.091,.108],[.434,.056,.154],.014,side);
        lobe(.434,.056,side*.154,.018,.018,.018,8);
      }
    }else{
      lobe(.216,.037,0,.091,.068,.053,7);
      for(const side of [-1,1]){
        lobe(.256,.059,side*.051,.024,.026,.023,8);
        feeler([.235,.043,.032],[.355,.208,.079],[.543,.197,.178],.007,side);
        feeler([.232,.042,.031],[.374,.128,.092],[.521,.099,.254],.006,side);
        for(let leg=1;leg<=8;leg++){
          const [x,y]=section(.147+leg*.084);
          const dx=leg<5?-.116:.079;
          feeler([x,y,.024],[x+.02,y-.101,.118],[x+dx,y-.174,.085],.011,side);
        }
        lobe(-.362,-.071,side*.052,.104,.026,.061,7);
      }
    }
  } else for(const side of [-1,1]) {
    // The eye follows the cheek tangent, with a raised cornea and rim.
    rows(detail?5:2,detail?17:9,(u,v)=>{
      const radius=eye.r*1.084;
      const dx=u*cos(v*TAU),dy=u*sin(v*TAU);
      const x=eye.x+radius*dx,y=eye.y+radius*dy;
      const lens=radius*(.089+.602*Math.sqrt(1-u*u));
      vertex(x,y,side*(flank(x,y)+lens),4,dx,dy,side);
    });
    if(a.ray)continue;
    const anchor=f.shape==='long'?.728:.695;
    const [x,y,r,w]=section(anchor);
    const sweep=a.headShape===heads.arowana?.237:/betta|angel|goldfish/.test(f.shape)?.205:.145;
    const extension=a.flat?.163:.119;
    // Fan from a narrow pivot just behind the operculum. The broader tips
    // twist out of the body plane so the stroke also reads from above.
    rows(detail?14:8,detail?5:2,(u,v)=>{
      const fan=(u-.5)*2.183,k=sin(PI*u);
      const tx=x-v*sweep*(.245+.755*cos(fan));
      const ty=y-r*.119+(.009+v*min(.068,r*.433))*sin(fan)-.029*v;
      const tz=flank(tx,ty)+.001+extension*pow(v,1.27)*(.471+.426*k);
      vertex(tx,ty,side*tz,3,u,v,side);
    });
    if(detail) {
      // A rounded, slightly raised gill edge, flexed independently of the jaw.
      rows(11,2,(u,v)=>{
        const yy=y+r*(-.694+u*1.357);
        const xx=x+.024+.051*pow(2*u-1,2)+v*.009;
        vertex(xx,yy,side*(flank(xx,yy)+.002*sin(PI*v)),5,u,v,side);
      });
    }
  }
  if(detail && eye && !a.ray){
    const y=section(1)[1],up=a.headShape===heads.arowana;
    const jaw=up?.049:a.headShape===heads.grazing?.021:.033;
    const radius=up?.006:max(.0029,a.h*.019);
    // Two sculpted lip ridges curl around the tip and meet at the cheeks.
    for(const sign of [-1,1])rows(13,5,(u,v)=>{
      const arc=(u-.5)*PI;
      const t=1.-jaw*(1-cos(arc));
      const cy=y+sign*radius*.872-(1-cos(arc))*a.h*(up?.276:.064);
      const size=radius*(.33+.67*cos(arc));
      const x=a.loc(t)+size*cos(v*TAU)+(up&&sign<0?.004:0);
      const halfWidth=section(1-jaw)[3];
      const z=sin(arc)*halfWidth;
      vertex(x,cy+size*sin(v*TAU),z,6,u,v,sign);
    });
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('skin',new THREE.Float32BufferAttribute(skin,4));
  geometry.setIndex(indices.concat(transparent));
  if(transparent.length){
    geometry.addGroup(0,indices.length,0);
    geometry.addGroup(indices.length,transparent.length,1);
  }
  geometry.computeVertexNormals();
  // The UV seam wraps over the spine. Share the normals there and at the
  // tip of the nose to keep the moving water highlight continuous.
  const normals=geometry.attributes.normal;
  const n=new THREE.Vector3(),other=new THREE.Vector3();
  for(let i=0;i<stations;i++){
    const start=i*(segments+1),end=start+segments;
    n.fromBufferAttribute(normals,start).add(other.fromBufferAttribute(normals,end)).normalize();
    for(const idx of [start,end])normals.setXYZ(idx,n.x,n.y,n.z);
  }
  for(let j=0;j<=segments;j++)normals.setXYZ(stations*(segments+1)+j,1,0,0);
  return geometry;
}

// Stroke phase, force, bend towards the next turn and pectoral cadence are
// per-instance. A shoal animates in one call, with no per-frame geometry edits.
function swimmingMaterial(f,texture,ctx) {
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{
      ...ctx.uniforms,uSkin:{value:texture},uFin:{value:new THREE.Color(f.color).lerp(new THREE.Color(f.accent),.227)},
      uAccent:{value:new THREE.Color(f.accent)},
      uClown:{value:f.id.endsWith('clownfish')?1:0},
      uIris:{value:new THREE.Color(/pajama|lemon-tetra|black-neon/.test(f.id)?'#e7552b':
        /rainbowfish|ram$|neon-tetra|blue-eye/.test(f.id)?'#53c4e7':
        /betta|arowana|discus/.test(f.id)?'#988568':'#ce9338')},
      uLargeFins:{value:f.shape==='betta'||f.shape==='goldfish'?1:0},
      uRay:{value:f.shape==='ray'?1:0}
    },
    vertexShader:`
      uniform float uTime, uLargeFins, uRay;
      attribute vec4 stroke, skin;
      varying vec4 vSkin;
      varying float vVariation;
      varying vec2 vUv;
      varying vec3 vN,vEye,vTank;
      void main(){
        vec3 p=position;
        vec3 n=normal;
        float region=skin.x;
        float t=stroke.x;
        float phase=t+position.x*5.35;
        float back=max(0.,.354-p.x);
        float strength=stroke.y*back*back;
        float wave=sin(phase);
        float turn=stroke.z*back*back;
        float bend=wave*strength+turn;
        float slope=5.35*cos(phase)*strength-2.*back*(wave*stroke.y+stroke.z);
        // Project normal and cross section onto the bent spine.
        float sn=slope*inversesqrt(1.+slope*slope);
        float cs=sqrt(max(0.,1.-sn*sn));
        p.xz=vec2(p.x-sn*p.z+back*.084*sn*sn,p.z*cs+bend);
        n.xz=vec2(n.x*cs-n.z*sn,n.z*cs+n.x*sn);
        if(region==1.||region==2.){
          float fringe=skin.z*skin.z;
          p.z+=fringe*(.011+uLargeFins*.038)*sin(phase+skin.y*6.-skin.z*3.4);
          p.y+=fringe*(.004+uLargeFins*.014)*cos(phase+skin.y*3.);
        }else if(region==3.){
          float beat=stroke.w+skin.y*1.9-skin.z*.48;
          float f=skin.z*skin.z;
          p.z+=skin.w*f*(.029+.037*sin(beat));
          p.x+=f*(.022+.031*sin(beat));
          p.y+=f*.023*cos(beat);
        }else if(region==5.){
          float breathing=sin(uTime*3.65+float(gl_InstanceID)*.72);
          p.z+=skin.w*.0019*(1.+breathing)*sin(skin.y*3.14159);
        }else if(region==6.&&skin.w<0.){
          p.y-=sin(skin.y*3.14159)*.0018*(1.+sin(uTime*3.65+float(gl_InstanceID)*.72));
        }else if(region==7.&&abs(skin.w)>.5){
          p.z+=skin.w*skin.y*.022*sin(uTime*3.7+position.x*18.);
        }
        p.y+=uRay*.041*sin(t*.66+p.x*3.1)*pow(abs(position.z)*4.5,2.);
        vec4 local=instanceMatrix*vec4(p,1.);
        vec4 mvPosition=modelViewMatrix*local;
        vN=normalize(normalMatrix*mat3(instanceMatrix)*n);
        vTank=local.xyz;
        vEye=-mvPosition.xyz;
        vUv=uv;
        vSkin=skin;
        vVariation=fract(float(gl_InstanceID)*.618034+.5)-.5;
        gl_Position=projectionMatrix*mvPosition;
      }`,
    fragmentShader:`
      uniform sampler2D uSkin;
      uniform samplerCube uEnvironment;
      uniform vec3 uFin,uTint,uLamp,uAccent,uIris;
      uniform float uClown;
      uniform float uTime,uHeight,uLine,uBoost,uHasCube;
      varying vec4 vSkin;
      varying float vVariation;
      varying vec2 vUv;
      varying vec3 vN,vEye,vTank;
      void main(){
        vec4 sampleColor=texture2D(uSkin,vUv);
        float part=vSkin.x;
        vec3 N=normalize(vN),V=normalize(vEye);
        if(dot(N,V)<0.)N=-N;
        vec3 L=normalize(mat3(viewMatrix)*vec3(-.264,1.,.227));
        vec3 H=normalize(L+V);
        float incidence=max(0.,dot(N,L));
        float rim=pow(1.-max(dot(N,V),0.),3.);
        float gloss=max(0.,dot(N,H));
        float specular=pow(gloss,42.);
        vec3 pigment=sampleColor.rgb;
        vec3 reflection=textureCube(uEnvironment,(vec4(reflect(-V,N),0.)*viewMatrix).xyz).rgb*uHasCube;
        float alpha=1.;
        if(part<2.5){
          if(sampleColor.a<.161)discard;
          if(part>.5){
            float stria=pow(abs(cos(vSkin.y*51.+.419*sin(vSkin.z*3.))),14.);
            pigment=mix(pigment,pigment*.647+vec3(.056,.073,.071),vSkin.z*.47);
            pigment+=stria*vec3(.064,.073,.058)*vSkin.z;
            alpha=clamp(sampleColor.a+.089+stria*.092,.319,.981);
          }
        }else if(part<3.5){
          float ray=pow(abs(cos(vSkin.y*43.982)),7.);
          pigment=mix(uFin,sampleColor.rgb,.26+.27*vSkin.z);
          float border=smoothstep(.806,.874,vSkin.z)*(1.-smoothstep(.976,1.,vSkin.z));
          pigment=mix(pigment,uFin*vec3(1.18,.58,.12),uClown*.9);
          pigment=mix(pigment,vec3(.004,.009,.015),border*uClown*.94);
          pigment+=(.009+ray*.074)*vec3(.839,.856,.728);
          alpha=clamp(.857-.286*vSkin.z+ray*.092+.22*uClown,.391,.958);
        }else if(part<4.5){
          float r=length(vSkin.yz);
          float grain=sin(atan(vSkin.z,vSkin.y)*36.+2.*r)*.056;
          vec3 iris=mix(uIris*.55,vec3(.71,.653,.504),.44-.39*vSkin.z);
          pigment=mix(vec3(.001,.002,.004),iris*(.81+grain),smoothstep(.598,.693,r));
          pigment*=1.-.89*smoothstep(.848,1.,r);
          specular*=3.5;
        }else if(part<5.5){
          pigment*=.784+.413*vSkin.z;
        }else if(part<6.5){
          float curl=sin(6.283*vSkin.z)*vSkin.w;
          pigment=mix(uFin,vec3(.256,.102,.064),.362)*(.59+.371*curl);
        }else if(part<7.5){
          pigment=mix(uFin,uAccent,.61);
        }else {
          pigment=vec3(.002,.004,.006);
        }
        float depth=clamp((uLine-vTank.y)/uHeight,0.,1.);
        float rays=sin(vTank.x*31./uHeight+uTime*.57)+cos(vTank.z*36./uHeight-uTime*.728);
        float caustics=pow(max(0.,1.-abs(rays)),4.);
        vec3 key=mix(vec3(.941,.994,1.),uLamp,.39);
        float sky=.5+.5*dot(N,mat3(viewMatrix)*vec3(0.,1.,0.));
        vec3 bounce=mix(vec3(.27,.32,.349),vec3(.72,.82,.86),smoothstep(.072,.67,sky));
        vec3 color=pigment*(bounce+key*(.044+.835*incidence+.089*uBoost));
        color*=1.+vVariation*vec3(.128,.082,.02);
        color+=vec3(.827,.949,1.)*(specular*.217+rim*.072*incidence);
        color+=reflection*(.012+.064*rim);
        // Broader highlights from the long strip of light above the water.
        float gleam=pow(max(0.,1.-abs(dot(N,mat3(viewMatrix)*vec3(0.,1.,0.))-.574)),10.);
        color+=key*gleam*(.036+pigment*.24)*(.6+.4*incidence);
        if(part<.5){
          // An offset lattice of tiny wet facets flashes as the body turns.
          vec2 grid=vec2(vSkin.y*63.,vSkin.z*57.);
          float visible=1.-smoothstep(.317,.7,length(fwidth(grid)));
          grid.x+=.5*mod(floor(grid.y),2.);
          vec2 facet=fract(grid)-.5;
          float lip=(1.-smoothstep(.024,.102,abs(length(facet)-.39)))*smoothstep(.0,.39,-facet.x+.154*facet.y);
          float sheen=pow(max(0.,dot(normalize(N+vec3(facet*.18,0.)),H)),55.);
          color+=(.047+color)*vec3(.51,.79,.827)*(lip*.158+sheen*.292)*visible*(1.-smoothstep(.593,.723,vSkin.y));
        }
        color+=caustics*incidence*(.054+color*.287);
        color=mix(color,uTint*.41,depth*.062);
        if(part>3.5 && part<4.5) {
          float glint=length(vSkin.yz-vec2(.243,.389));
          color+=vec3(.942,.971,1.)*(1.-smoothstep(.052,.182,glint));
        }
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`
  });
  material.map=texture;
  return material;
}


const transform=new THREE.Object3D();
const p1=new THREE.Vector3(),p2=new THREE.Vector3();

export function createShoal(fish,count,ctx) {
  const {width,height,depth,bottom,detail,pond,clock,circular,seed}=ctx;
  const a=anatomy(fish);
  const map=new THREE.CanvasTexture(paintFish(fish,a));
  map.colorSpace=THREE.SRGBColorSpace;
  const snail=fish.shape==='snail',shrimp=fish.shape==='shrimp',crawler=shrimp||snail;
  const geometry=fishGeometry(fish,a,detail);
  const body=swimmingMaterial(fish,map,ctx);
  let surfaces=body;
  if(geometry.groups.length>0){
    const fins=swimmingMaterial(fish,map,ctx);
    fins.transparent=true;
    fins.depthWrite=false;
    fins.forceSinglePass=true;
    surfaces=[body,fins];
  }
  const mesh=new THREE.InstancedMesh(geometry,surfaces,count);
  mesh.renderOrder=2;
  const strokes=new THREE.InstancedBufferAttribute(new Float32Array(count*4),4);
  strokes.setUsage(THREE.DynamicDrawUsage);
  mesh.geometry.setAttribute('stroke',strokes);
  mesh.name=fish.name;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const rand=randomStream(seed+fish.id);
  const size=min(.424*width,.75*depth,(pond?1.24:.66)*height,
    max(fish.size*.0115, min(pond?.233:.145,width*(pond?.052:.081))));
  const school=fish.school>1 && count>1;
  const gentle=/betta|angel|discus|gourami|goldfish|puffer|ray/.test(fish.shape+'-'+fish.id);
  const rapid=/danio|rainbowfish|rasbora|tetra|shark/.test(fish.id);
  const origin=TAU*rand(),speed=(.278+.122*rand())*(snail?.046:shrimp?.235:pond?.63:gentle?.711:rapid?1.181:1);
  const frequency=pond?5.7:gentle?7.4:rapid?14.3:10.8;
  const flexibility=fish.shape==='puffer'?.058:fish.shape==='long'?.159:.128;
  const sign=rand()>.5?1:-1;
  const bottomFish=fish.zone==='bottom';
  const yMid = bottomFish?.252:fish.zone==='top'?.732:.551;
  const ambush=/goby|blenny|betta|gramma|jawfish|hawkfish|cory|dragonet|pleco/.test(fish.id);
  // A few active strokes, then a glide. Small schooling fish accelerate
  // together, while perchers hold station longer between short dashes.
  const cadence=ambush?.884:rapid?1.71:gentle?.672:1.133;
  const pace=crawler?.38:ambush?.89:rapid?.64:gentle?.46:.57;
  const clearance=(a.h+(fish.shape==='angel'?.169:.087))*size+.017*height;
  const orbiters=Array.from({length:count},(_,i)=>({
    radiusX:(width*.46-size*.51)*(.627+rand()*.31),
    radiusZ:(depth*.456-size*.49)*(.48+rand()*.479),
    radiusY:(.042+.055*rand()),
    offsetY:yMid + (rand()-.5)*(bottomFish?.085:.263),
    phase:origin+(school?i*.202+rand()*.23:TAU*i/count+rand()*.43),
    drift:rand()*TAU,
    velocity:speed*(school?1:.8+.44*rand()),
    sign:school?sign:rand()>.5?1:-1,
    scale:size*(1-rand()*.14),
    position:new THREE.Vector3(), heading:0,pitch:0,roll:0,
    crawler,shift:0,next:0,minY:bottom
  }));
  function position(o,t,p) {
    const phase=school?origin+.12*o.drift:o.drift;
    const pulse=cadence*t+phase;
    const travel=t+pace*sin(pulse)/cadence;
    const stroke=o.velocity*travel;
    const drift=sin(o.drift+stroke*.68);
    const angle=o.phase+stroke+.155*drift+.089*sin(stroke*1.94+phase);
    const weave=sin(stroke*.371+phase);
    const x=(sin(angle)*(.79+.095*sin(stroke*.842+o.drift))+.11*weave)*o.radiusX;
    let z=(cos(angle)*(.761+.093*cos(stroke*1.46-o.drift))+.139*sin(stroke*2.04+phase))*o.radiusZ*o.sign;
    if(bottomFish && !pond && !circular)z=z*.432+(depth*.403-size*.477)*.538;
    let h=o.offsetY+o.radiusY*(.78*sin(o.drift+travel*.54)+.22*sin(phase+stroke*3.4));
    if(pond)h=.35+h*.397;
    h=max(.122+size*.284/height,min(.884-size*.262/height,h));
    let y=bottom+h*height;
    let minY=bottom;
    if(crawler) {
      y=ctx.floorAt(x,z)+(snail?.262:.208+max(0,drift)*.44)*size;
    }else if(ctx.sculpted){
      // Probe ahead of the body and the tail so even bottom dwellers
      // start climbing before reaching the steep bank of a channel.
      const dx=size*.382*cos(angle),dz=-size*.382*sin(angle)*o.sign;
      const ground=ctx.floorAt(x,z);
      const ridge=max(ctx.floorAt(x+dx,z+dz),ctx.floorAt(x-dx,z-dz));
      minY=max(ground,ridge-.038*size)+clearance;
      y=max(minY,y+(bottomFish?.64:.17)*max(0,ground-bottom-.069*height));
    }
    for(const obstacle of ctx.obstacles) {
      const radius=obstacle.radius+size*.489;
      const dx=obstacle.x-x,dz=obstacle.z-z;
      const t=(dx*dx+dz*dz)/(radius*radius);
      if(t<1) {
        const lift=max(0,obstacle.top+clearance-y);
        const blend=min(1,(1-t)*1.63);
        y+=lift*blend;
        minY=max(minY,(obstacle.top+clearance-bottom)*blend+bottom);
      }
    }
    const ceiling=bottom+.89*height-.205*size;
    if(p===o.position)o.minY=min(ceiling,minY);
    p.set(x,min(ceiling,y),z);
  }
  function update(t) {
    for(let i=0;i<count;i++) {
      const o=orbiters[i];
      position(o,t,o.position);
      position(o,t+.123,p1);
      position(o,t+.57,p2);
      p2.sub(p1);
      p1.sub(o.position);
      const turn=Math.atan2(p1.x*p2.z-p1.z*p2.x,p1.x*p2.x+p1.z*p2.z);
      const pulse=cadence*t+(school?origin+.12*o.drift:o.drift);
      const progress=1+pace*cos(pulse+.477);
      const beat=frequency*(t+.46*pace*sin(pulse+.477)/cadence)+o.drift*3.14;
      const effort=.196+.598*progress+.438*min(1,abs(turn));
      o.pitch=crawler?0:max(-.268,min(.268,Math.atan2(p1.y,Math.hypot(p1.x,p1.z))*.63));
      o.roll=crawler?0:sin(t*1.72+o.drift)*.053+max(-.34,min(.34,turn*.519));
      o.heading=Math.atan2(-p1.z,p1.x);
      strokes.setXYZW(i,beat,crawler?0:flexibility*effort,
        crawler?0:max(-.442,min(.442,turn*.734)),beat*.47+o.drift+t*2.13);
    }
  }
  function draw(){
    for(let i=0;i<count;i++){
      const o=orbiters[i];
      transform.rotation.set(o.roll,o.heading,o.pitch,'YXZ');
      transform.scale.setScalar(o.scale);
      transform.position.copy(o.position);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
    strokes.needsUpdate=true;
  }
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,bottom+.5*height,0),.65*Math.hypot(width,height,depth));
  return {mesh,update,draw,swimmers:orbiters};
}

// Separate neighbors along the water column (across the water for a pond).
// A sweep along x bounds the work required even in a well stocked aquarium.
const byX=(a,b)=>a.position.x-b.position.x;
export function spaceShoals(swimmers,ctx,dt) {
  if(swimmers.length<2)return;
  const axis=ctx.pond?'z':'y';
  const scale=ctx.pond?ctx.depth:ctx.height;
  const ease=1-Math.exp(-max(0,dt)*10.4);
  let longest=0;
  for(const o of swimmers){
    longest=max(longest,o.scale);
    o.next=o.shift*.72;
  }
  swimmers.sort(byX);
  for(let i=0;i<swimmers.length;i++){
    const a=swimmers[i];
    for(let j=i+1;j<min(i+41,swimmers.length);j++){
      const b=swimmers[j];
      const dx=b.position.x-a.position.x;
      if(dx>longest*1.08)break;
      const r=(a.scale+b.scale)*.5;
      const space=r*(ctx.pond?.362:.573);
      const dy=a.position[axis]+a.next-b.position[axis]-b.next;
      if(abs(dy)>space || dx>r)continue;
      const delta=(space-abs(dy))*(1-(dx/r)**2)*.493*(dy>=0?1:-1);
      a.next+=delta;
      b.next-=delta;
    }
  }
  for(const o of swimmers) {
    if(o.crawler)continue;
    o.shift=mix(o.shift,max(-.121*scale,min(.121*scale,o.next)),ease);
    const lo=ctx.pond?-.423*scale+o.scale*.4:max(o.minY,ctx.bottom+.126*scale+o.scale*.306);
    const hi=ctx.pond?.423*scale-o.scale*.4:ctx.bottom+.884*scale-o.scale*.279;
    o.position[axis]=max(lo,min(hi,o.position[axis]+o.shift));
    if(ctx.pond && ctx.sculpted){
      const p=o.position;
      p.y=max(p.y,min(ctx.bottom+.89*ctx.height-.205*o.scale,ctx.floorAt(p.x,p.z)+.25*o.scale));
    }
  }
}
