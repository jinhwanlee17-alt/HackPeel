import * as T from 'three'
import { randomSource } from './interior-textures.js'
import { buildMeshes } from './interior-meshes.js'
import { furnish } from './interior-fixtures.js'
import { rooms, doorsFor } from './floorplan.js'
import { makeDoor, cornice, wallWindow } from './architecture.js'
import { buildAddition } from './additional-rooms.js'

export {rooms,doorsFor}

const styles = [
  {wall:'#ffedd5',accent:'#87a18a',trim:'#fff4dc',wood:'#e6ae73',frame:'#88502e',floor:'#d69b65',seat:'#749380',rug:'#ad7350',cloth:'#fff5d9',gold:'#cc924c',stone:'#ffefd4'},
  {wall:'#fff9ee',accent:'#83b0bf',trim:'#fffefa',wood:'#efcf98',frame:'#a37247',floor:'#f6d8aa',seat:'#618d9f',rug:'#387895',cloth:'#fff7e9',gold:'#b9904d',stone:'#f3f6f2'},
  {wall:'#ebdecd',accent:'#354443',trim:'#443834',wood:'#bd7542',frame:'#332f2e',floor:'#b0774c',seat:'#c0784a',rug:'#9c4932',cloth:'#f5d3a0',gold:'#db9d5c',stone:'#b1a79e'},
  {wall:'#f8ddbb',accent:'#365848',trim:'#764728',wood:'#a76438',frame:'#60341f',floor:'#ae6736',seat:'#385044',rug:'#ab4832',cloth:'#ffe2b8',gold:'#bd8d55',stone:'#ccaa89'},
  {wall:'#fff9ed',accent:'#5c716b',trim:'#ede6d2',wood:'#a47147',frame:'#27282a',floor:'#e5ddcf',seat:'#c8bba3',rug:'#69716c',cloth:'#faf4de',gold:'#b99759',stone:'#fffdf9'}
]
const pi=Math.PI
const left=pi/2, right=-pi/2

export function createRoom(house,roomId) {
  const index=rooms.findIndex(r=>r.id===roomId)
  if(index<0 || !styles[house]) throw new RangeError('Unknown home or room')
  const p=styles[house]
  const rnd=randomSource(149+index*31+house*17)
  const mesh=buildMeshes(house,p)
  const {group,add,box,panel,soft,cushion,pad,cyl,ball,rod,shade,at,finalize,dispose}=mesh
  const room=rooms[index]
  const surfaces=[],doors=doorsFor(roomId),obstacles=[]
  const fixtures=furnish(mesh,p,house,rnd,surfaces,obstacles)
  const {spot,floor,obstacle,art,books,plant,pendant,wallLight,deskLamp,clock,rug,cabinet,table,shelves,chair,sofa}=fixtures
  const outside=roomId==='backyard', bath=roomId==='bathroom'
  const industrial=house===2 || house===4
  const reverse=!outside && [[],[0,2,4],[1,3],[2,3],[0,1,4]][house].includes(index)
  const rotation=roomId==='bedroom'?right:(roomId==='studio'||bath)?left:0
  const W=room.width/2,D=room.depth/2
  const orbit=bath?3.303:Math.min(W,D,4.15)-.42
  const camera = outside
    ? {position:[.15,3.15,4.36],target:[0,.29,-.73],fov:55}
    : {position:[.24,2.39,orbit],target:[0,1.0,-1.9],fov:orbit<3?61:49}
  const bounds={minX:-W,maxX:W,minZ:-D,maxZ:D}
  function windowWall(cx,w,sill,top=2.97) {
    const wallStyle=house===2?'brick':house===3?'planks':bath?'tiles':'plaster'
    const wall=house===2?'#ffffff':house===3?p.wood:bath?p.accent:p.wall
    const frame=industrial?p.frame:p.trim
    const x0=cx-w/2,x1=cx+w/2,cy=(top+sill)/2,h=top-sill
    box((-4.5+x0)/2,1.65,-4.105,4.5+x0,3.3,.21,wall,wallStyle)
    box((4.5+x1)/2,1.65,-4.105,4.5-x1,3.3,.21,wall,wallStyle)
    box(cx,sill/2,-4.105,w,sill,.21,wall,wallStyle)
    box(cx,(3.3+top)/2,-4.105,w,3.3-top,.21,wall,wallStyle)
    panel(cx,cy+.12,-4.22,w+.75,h+.82,'#ffffff','sky')
    box(cx,sill-.04,-3.953,w+.29,.092,.329,p.wood,'wood')
    for(const sign of [-1,1]) {
      box(cx+sign*w/2,cy,-4,.134,h+.18,.205,frame)
      box(cx,cy+sign*h/2,-4,w+.14,.115,.198,frame)
    }
    const panes=house===2?6:house===4?2:4
    for(let i=1;i<panes;i++) box(cx-w/2+i*w/panes,cy,-4.056,i===panes/2?.073:.037,h,.067,frame)
    if(house!==4) box(cx,cy+h*.13,-4.061,w,.046,.065,frame)
    if(house===2) box(cx,cy-h*.196,-4.061,w,.046,.065,frame)
    if(!industrial && !bath && roomId!=='kitchen') {
      rod(x0-.26,top+.092,-3.779,x1+.26,top+.092,-3.779,.019,p.frame)
      for(const sign of [-1,1]) {
        const xx=cx+sign*w/2
        ball(xx+sign*.26,top+.092,-3.779,.048,.048,.048,p.gold,'metal')
        const curtain=new T.PlaneGeometry(.66,h+.1,68,18)
        const pt=curtain.attributes.position
        for(let i=0;i<pt.count;i++) {
          const u=curtain.attributes.uv.getX(i),v=curtain.attributes.uv.getY(i)
          const gather=Math.exp(-((v-.407)**2)/.046)
          pt.setX(i,pt.getX(i)*(1-.46*gather)+.101*sign*gather)
          pt.setZ(i,.049*Math.sin(u*11*pi+.445*v+Math.sin(v*pi*2+u)*.32)+.011*Math.cos(2*v*pi))
          pt.setY(i,pt.getY(i)+.021*Math.sin(u*4*pi)*(1-v))
        }
        curtain.computeVertexNormals()
        add(curtain,xx,cy+.03,-3.758,1,1,1,p.cloth,'linen')
        soft(xx+.09*sign,cy-.093*h+.03,-3.688,.429,.068,.035,.013,p.rug,'velvet')
        rod(xx+.237*sign,cy-.093*h,-3.673,xx+.18*sign,cy-.213*h,-3.681,.011,p.gold,'brass')
        cyl(xx+.18*sign,cy-.213*h-.034,-3.681,.021,.046,.091,p.gold,'linen')
        for(let i=0;i<6;i++) cyl(xx+(i-2.5)*.085,top+.094,-3.779,.031,.031,.017,p.gold,'metal',0,0,pi/2)
      }
    }
    panel(cx,cy,-4.087,w,h,'#d5ecf2','glass')
    panel(cx+.94,.031,-1.586,w*1.22,4.496,'#fff4c5','sun',-pi/2)
    panel(cx,sill-.15,-3.994,w+.29,.218,'#462e1c','corner',0,0,pi)
  }
  function shell() {
    const tile=bath||house===4
    box(0,-.11,0,9.1,.22,8.1,p.floor,tile?'tiles':'planks')
    box(0,3.407,0,9.1,.214,8.1,p.wall,'wall')
    box(0,1.65,4.11,9.2,3.3,.22,bath?p.stone:p.wall,bath?'tiles':'plaster')
    for(const sign of [-1,1]) {
      box(4.61*sign,1.65,0,.22,3.3,8,bath?p.stone:p.wall,bath?'tiles':'plaster')
      if(!bath && !industrial) {
        at(sign*4.5,0,0,-sign*pi/2,()=>{
          box(0,.48,.02,8,.96,.04,p.accent,'wood')
          box(0,.98,.045,8,.074,.088,p.trim)
          for(let i=0;i<17;i++) box(-3.82+i*.478,.52,.044,.049,.86,.041,p.accent)
        })
      }
    }
    cornice(mesh,p,house,4.5,4)
    if(house===2 || house===3) for(const z of [-2.63,0,2.63]) {
      box(0,3.189,z,9,.211,.172,p.frame,'wood')
      if(house===2) box(0,3.095,z,9,.035,.319,p.frame,'metal')
    }
    if(bath) windowWall(-2.093,3.11,1.37,2.87)
    else if(roomId==='kitchen') windowWall(-1.17,2.23,1.21,2.62)
    else if(roomId==='bedroom') windowWall(-2.582,3.018,1.086)
    else if(roomId==='studio') windowWall(-1.98,3.96,.74,3.078)
    else windowWall(-2.07,house===4?4.265:3.795,house===4?.19:1.06)

    // The reverse angle has its own cabinet and a full-width tank stand site.
    at(0,0,4,pi,()=>{
      cabinet(-2.573,.623,3.13,.966,.831,'console',bath?'Towel cabinet':'Gallery console',p.accent,p.wood,'wood',bath)
      if(roomId==='kitchen'||roomId==='studio') {
        shelves(-2.574,.172,1.895,2.611,.331)
      } else if(bath || roomId==='bedroom') {
        wallLight(-3.894,1.975,.001)
        wallLight(-1.285,1.975,.001)
        art(-2.574,2.055,.001,1.731,1.114,2)
      } else {
        art(-3.113,2.055,.001,1.049,1.248,2)
        art(-1.948,2.055,.001,1.049,1.248,1)
      }
      floor('gallery','Gallery floor',2.573,.625,2.86,.948)
      wallLight(1.223,1.91,0)
      wallLight(3.997,1.91,0)
      if(roomId==='studio'||roomId==='bathroom') {
        art(2.573,2.059,.001,1.842,1.102,1)
      } else {
        box(2.591,1.489,.026,2.36,2.566,.049,p.accent,'wood')
        for(let i=0;i<27;i++) box(1.467+.0864*i,1.489,.066,.044,2.566,.044,p.wood,'wood')
      }
    })
  }
  function living() {
    cabinet(-2.135,-3.334,3.167,1.023,.808,'credenza','Window sideboard')
    sofa(1.934,-3.013,3.214)
    rug(1.818,-1.638,4.393,3.285)
    table(1.738,-1.219,2.086,.956,.464,'coffee','Coffee table',house===4?p.stone:p.wood,house===4?'stone':'wood',true)
    cabinet(-.116,-2.788,.845,.685,.66,'end','End table',p.accent,p.wood,'wood',true)
    table(-1.894,-.843,1.958,.868,.806,'','',p.wood,'wood',true)
    spot('desk','Writing desk',-1.704,.806,-.843,1.539,.826)
    deskLamp(-2.719,.806,-1.051)
    plant(-3.958,0,-3.263,1.597)
    plant(3.986,0,-3.155,1.571)
    obstacle(-3.958,-3.263,.464,.54)
    obstacle(3.986,-3.155,.47,.54)
    if(house===4) {
      box(1.936,1.635,-3.966,3.895,3.208,.061,p.frame)
      for(let i=0;i<44;i++) box(.021+.089*i,1.641,-3.911,.06,3.112,.063,p.wood,'wood')
      art(1.936,2.011,-3.873,2.498,1.269,0)
    } else if(house===1) {
      art(1.966,2.011,-3.999,2.529,1.304,1)
    } else {
      for(let i=0;i<2;i++) art(1.294+i*1.336,2.048,-3.998,1.223,1.375,i+1)
    }
    panel(1.932,.699,-3.861,3.824,1.24,'#372a22','contact')
    for(const x of [.313,3.591]) wallLight(x,2.033,-4)
    pendant(-.318,-1.599,2.674,.364)
    at(-4.5,0,-1.327,left,()=>{
      cabinet(0,.455,2.719,.753,.91,'media','Media cabinet',p.accent)
      shelves(0,.162,1.865,2.47,.315)
    })
    at(4.5,0,-1.259,right,()=>{
      floor('alcove','Reading nook',0,.523,2.145,.845)
      art(0,2.085,.068,1.73,1.141,0)
    })
  }
  function kitchen() {
    cabinet(.539,-3.479,7.831,.923,.962,'','',p.accent,p.stone,'stone',true)
    spot('prep','Prep counter',-2.681,.962,-3.49,1.259,.816)
    spot('buffet','Serving counter',2.819,.962,-3.461,2.939,.844)
    panel(.537,1.039,-3.984,7.74,.182,p.stone,'tiles')
    panel(2.188,1.484,-3.987,4.281,.732,p.stone,'tiles')
    clock(-2.841,2.359,-4)
    // Brushed-steel fridge and built-in oven.
    obstacle(-3.898,-3.427,1.041,1.032)
    soft(-3.898,1.119,-3.427,1.041,2.238,1.032,.077,'#b0b4b5','metal')
    box(-3.898,.735,-2.901,1.03,.024,.03,p.frame)
    for(const [yy,hh] of [[.389,.426],[1.516,.763]]) box(-3.512,yy,-2.833,.04,hh,.071,'#e5ded6','metal')
    box(.651,.529,-2.979,1.153,.773,.076,'#3f4144','metal')
    box(.651,.469,-2.937,.993,.498,.024,'#252b32')
    box(.651,.734,-2.886,.95,.037,.043,'#e4ddcc','metal')
    box(.651,.975,-3.477,1.114,.032,.73,'#22252a')
    for(const x of [.384,.912]) for(const z of [-3.308,-3.636]) {
      cyl(x,1.001,z,.151,.151,.024,'#56595f','metal')
      cyl(x,1.016,z,.132,.132,.019,'#262528')
    }
    cyl(.396,1.107,-3.543,.154,.136,.149,p.accent,'ceramic')
    cyl(.396,1.193,-3.543,.151,.166,.035,p.stone,'ceramic')
    ball(.396,1.223,-3.543,.039,.023,.039,p.gold,'metal')
    for(const sign of [-1,1]) box(.396+sign*.179,1.148,-3.543,.073,.028,.073,p.frame)
    for(let j=0;j<4;j++) cyl(.288+j*.233,.825,-2.908,.045,.045,.066,p.gold,'metal',pi/2)
    box(.657,2.584,-3.752,.61,1.401,.475,'#bdc2c1','metal')
    soft(.657,1.974,-3.613,1.275,.208,.751,.045,p.frame,'metal')
    box(.657,1.859,-3.413,.892,.028,.21,'#fff5d6','bulb')
    box(-1.17,.975,-3.5,1.295,.022,.682,'#d1d2cd','metal')
    box(-1.17,.989,-3.5,1.173,.017,.59,'#697574','metal')
    rod(-1.17,.979,-3.814,-1.17,1.38,-3.814,.026,p.gold,'metal')
    rod(-1.17,1.38,-3.814,-1.17,1.38,-3.521,.026,p.gold,'metal')
    rod(-1.17,1.38,-3.521,-1.17,1.303,-3.521,.026,p.gold,'metal')
    plant(-.307,.963,-3.577,.416)
    // Raised wall cabinets with a recessed lighting strip over the worktop.
    box(2.824,2.377,-3.797,2.836,.98,.388,p.frame,'wood')
    box(2.824,2.887,-3.789,2.898,.061,.432,p.wood,'wood')
    box(2.824,1.879,-3.719,2.711,.019,.065,'#ffebc5','bulb')
    for(let i=0;i<6;i++) {
      const x=1.649+i*.47
      box(x,2.376,-3.585,.464,.957,.044,p.accent,'wood')
      if(!industrial){
        panel(x,2.376,-3.558,.371,.842,'#30241b','contact')
        box(x,2.376,-3.551,.343,.819,.022,p.accent,'wood')
        for(const sign of [-1,1]){
          box(x+sign*.182,2.376,-3.533,.017,.847,.012,p.accent)
          box(x,2.376+sign*.421,-3.533,.38,.017,.012,p.accent)
        }
      }
      const hx=x+(i%2?.185:-.185)
      rod(hx,1.979,-3.516,hx,2.109,-3.516,.011,p.gold,'brass')
      for(const y of [1.989,2.099])rod(hx,y,-3.57,hx,y,-3.513,.009,p.gold,'brass')
    }
    for(const x of [-1.937,-1.792]){
      cyl(x,1.046,-3.709,.046,.05,.166,p.accent,'ceramic')
      cyl(x,1.142,-3.709,.031,.031,.034,p.gold,'brass')
    }
    rod(-.075,1.589,-3.914,.995,1.589,-3.914,.014,p.gold,'brass')
    for(let i=0;i<4;i++) {
      const x=.027+i*.156
      rod(x,1.601,-3.896,x,1.367,-3.896,.012,p.wood)
      ball(x,1.318,-3.896,.043,.061,.022,p.wood,'wood')
    }
    cabinet(.884,-.892,3.214,1.18,.972,'island','Kitchen island',p.wood,p.stone,'stone')
    for(const x of [-.127,1.018,2.085]) {
      pendant(x,-.949,2.717,.22)
      obstacle(x,.004,.483,.455)
      shade(x,.002,.004,.572,.55,true)
      cyl(x,.676,.004,.247,.238,.088,p.accent,'linen')
      for(const a of [-1,1])for(const b of [-1,1]) rod(x+a*.188,0,b*.189,x+a*.128,.657,b*.128,.022,p.frame)
      rod(x-.153,.246,.182,x+.153,.246,.182,.02,p.frame)
    }
    table(-2.417,-1.057,1.95,1.02,.777,'dining','Breakfast table')
    chair(-2.32,-1.894,-.12)
    chair(-2.465,-.247,pi-.13)
    at(-4.5,0,-.852,left,()=>art(0,1.927,.073,1.357,1.127,2))
    at(4.5,0,-.838,right,()=>{
      cabinet(0,.466,2.837,.793,.873,'pantry','Pantry drawers',p.accent,p.wood,'wood',true)
      art(0,2.15,.073,1.607,1.059,0)
    })
  }
  function bedroom() {
    const cx=1.328
    rug(cx,-1.596,4.011,3.852)
    obstacle(cx,-2.411,2.253,2.802)
    shade(cx,.024,-2.411,2.353,2.94)
    box(cx,.266,-2.411,2.253,.365,2.802,p.wood,'wood')
    soft(cx,.959,-3.75,2.42,1.394,.195,.09,p.accent,'linen')
    for(let i=0;i<10;i++) soft(cx-1.066+.237*i,1.104,-3.633,.232,1.078,.098,.04,p.accent,'linen')
    soft(cx,.527,-2.348,2.192,.306,2.651,.099,'#f6efe6','linen')
    // Tuck a continuous fabric mesh over both mattress edges. The second
    // layer is a ribbed wool throw with its own hanging ends.
    function bedCover(throwLayer) {
      const cloth=new T.PlaneGeometry(throwLayer?2.94:2.758,throwLayer?.652:2.224,64,throwLayer?14:42)
      const points=cloth.attributes.position
      for(let i=0;i<points.count;i++){
        const u=points.getX(i),v=-points.getY(i)
        const edge=Math.max(0,Math.abs(u)-1.037)
        const foot=throwLayer?0:Math.max(0,v-.914)
        const baseV=throwLayer?v+.511:v
        const crease=Math.sin(14*u+baseV*.94+Math.sin(6*baseV))*.009+Math.sin(7*u-4*baseV)*.009
        const drop=edge+foot-.119*(1-Math.exp(-edge*9))-.081*(1-Math.exp(-foot*12))
        const x=Math.sign(u)*(Math.min(Math.abs(u),1.037)+(throwLayer?.163:.126)*(1-Math.exp(-edge*14)))+edge*crease*3
        const z=Math.min(v,.914)+.103*(1-Math.exp(-foot*12))
        const y=crease-drop+.031*Math.sin(3*baseV+u)+(throwLayer?.016+.002*Math.cos(v*122):0)
        points.setXYZ(i,x,y,z)
      }
      cloth.computeVertexNormals()
      add(cloth,cx,.786,throwLayer?-1.473:-1.984,1,1,1,throwLayer?p.accent:p.cloth,'linen')
    }
    bedCover(false)
    bedCover(true)
    pad(cx,.807,-2.786,2.229,.129,.346,.061,'#fffaeb','linen')
    for(const sign of [-1,1]) {
      cushion(cx+sign*.531,.947,-3.338,1.036,.74,.286,'#fff7e1','linen',-.642,-.043*sign,sign*.025)
      cushion(cx+sign*.488,1.013,-3.058,.666,.508,.231,p.rug,'velvet',-.226,.112*sign,sign*.071)
      const x=cx+sign*1.859
      cabinet(x,-3.19,1.217,.945,.677,sign===-1?'left':'right',(sign===-1)!==reverse?'Left nightstand':'Right nightstand',p.wood,p.wood,'wood',true)
      wallLight(x,1.741,-4)
    }
    art(cx,2.343,-4,1.536,.997,0)
    cabinet(-2.683,-3.306,2.957,1.02,.89,'dresser','Dresser',p.accent,p.wood,'wood',true)
    cabinet(cx,-.606,1.903,.692,.512,'chest','Blanket chest')
    table(-2.195,-.981,2.022,.848,.781,'','')
    spot('vanity','Vanity desk',-1.983,.781,-.981,1.56,.807)
    cyl(-2.941,1.181,-1.161,.187,.187,.034,p.gold,'metal',pi/2)
    cyl(-2.941,1.181,-1.142,.165,.165,.009,'#c0d5d6','mirror',pi/2)
    rod(-2.941,.796,-1.162,-2.941,1.031,-1.162,.013,p.gold,'metal')
    cyl(-2.941,.793,-1.162,.104,.107,.024,p.gold,'metal')
    plant(-3.042,.781,-.774,.32,true)
    chair(-2.336,-.24,pi-.24)
    pendant(-1.883,-.871,2.726,.308)
    at(-4.5,0,-1.118,left,()=>{
      art(0,2.03,.073,.998,1.414,1)
      plant(.69,0,.557,1.292)
      obstacle(.69,.557,.56,.56)
    })
    at(4.5,0,-.422,right,()=>{
      shelves(0,.167,1.819,2.53,.327)
      cabinet(0,.438,2.505,.753,.785,'drawers','Linen drawers',p.accent)
    })
    // A recessed wardrobe faces the vanity.
    at(4.5,0,1.934,right,()=>{
      obstacle(0,.391,1.787,.725)
      shade(0,0,.39,1.77,.791)
      box(0,1.343,.39,1.767,2.684,.706,p.frame,'wood')
      box(0,2.691,.394,1.854,.097,.804,p.wood,'wood')
      for(const s of [-1,1]) {
        box(s*.429,1.348,.755,.841,2.552,.03,p.wood,'wood')
        for(let i=0;i<14;i++)box(s*(.113+.048*i),1.342,.776,.019,2.339,.021,p.wood,'wood')
        rod(s*.074,1.064,.823,s*.074,1.404,.823,.015,p.gold,'brass')
        for(const y of [1.074,1.394])rod(s*.074,y,.756,s*.074,y,.825,.011,p.gold,'brass')
      }
    })
  }
  function bathroom() {
    const brass=p.gold
    // A freestanding oval bath with a turned lip and recessed basin.
    obstacle(-2.164,-2.877,2.668,1.269)
    shade(-2.164,0,-2.877,2.853,1.504,true)
    const lathe=new T.LatheGeometry([[0,0],[.67,0],[.82,.13],[.972,.48],[1,.65],[.991,.699],[.88,.704],[.859,.655],[.74,.211],[.61,.125],[0,.118]].map(([r,h])=>new T.Vector2(r,h)),44)
    add(lathe,-2.164,0,-2.877,1.394,1,.668,'#fffaf3','ceramic')
    rod(-2.301,0,-3.634,-2.301,1,-3.634,.033,brass,'metal')
    rod(-2.301,1,-3.634,-2.301,1,-3.24,.033,brass,'metal')
    cyl(-2.3,.96,-3.238,.036,.036,.09,brass,'metal')
    for(const dx of [-.122,.122]) cyl(-2.301+dx,.879,-3.634,.054,.054,.192,brass,'metal')
    soft(-1.814,.699,-2.3,.531,.05,.245,.024,p.cloth,'linen')
    soft(-1.814,.472,-2.202,.531,.49,.05,.024,p.cloth,'linen')
    for(const y of [.296,.324]) box(-1.814,y,-2.175,.519,.013,.003,p.accent)
    plant(-3.947,0,-3.327,1.578)
    obstacle(-3.947,-3.327,.48,.48)
    cabinet(1.878,-3.351,4.218,.99,.872,'','',p.wood,p.stone,'stone',true)
    spot('counter','Vanity counter',2.744,.872,-3.351,2.225,.877)
    cyl(.653,.939,-3.313,.302,.203,.162,'#fffdf8','ceramic')
    cyl(.653,1.023,-3.313,.256,.256,.005,'#c2ccc9','ceramic')
    rod(.653,.861,-3.684,.653,1.256,-3.684,.024,brass,'metal')
    rod(.653,1.256,-3.684,.653,1.256,-3.378,.024,brass,'metal')
    plant(.021,.872,-3.551,.475,true)
    for(let i=0;i<2;i++) {
      const x=1.217+.142*i,h=.157+i*.076
      cyl(x,.872+h/2,-3.397,.046,.05,h,i===0?p.accent:p.rug,'ceramic')
      cyl(x,.881+h,-3.397,.027,.027,.042,brass,'metal')
    }
    panel(.648,1.99,-3.979,2.768,2.684,'#fff4ce','glow')
    cyl(.648,1.99,-3.938,.718,.718,.055,brass,'metal',pi/2,0,0,52)
    cyl(.648,1.99,-3.905,.683,.683,.026,'#d1e4df','mirror',pi/2,0,0,52)
    panel(.47,2.061,-3.887,.104,.855,'#fbfffe','glass',0,0,-.52)
    panel(.712,1.949,-3.887,.226,.882,'#fbfffe','glass',0,0,-.52)
    shelves(2.839,-3.836,1.966,2.376,.312)
    rug(.267,-1.105,1.668,1.966)
    table(-2.44,-1.308,1.955,.797,.587,'bench','Spa bench',p.wood,'wood','towels')
    cabinet(2.608,-1.145,2.168,.946,.739,'chest','Spa chest',p.accent,p.stone,'stone')
    at(-4.5,0,-.612,left,()=>{
      cabinet(0,.484,2.557,.808,.915,'towels','Linen cabinet',p.accent)
      rod(-.872,1.845,.174,.867,1.845,.174,.024,brass,'metal')
      for(const dx of [-.795,.796]) rod(dx,1.845,0,dx,1.845,.174,.021,brass,'metal')
      for(let i=0;i<3;i++) soft(-.515+.525*i,1.474,.211,.451,.768,.066,.027,i===1?p.accent:p.cloth,'linen')
    })
    at(4.5,0,0,right,()=>art(0,2.068,.018,1.435,1.269,1))
    // Low-profile sanitary fittings and a tiled walk-in shower.
    at(4.5,0,1.784,right,()=>{
      obstacle(0,.456,.552,.831)
      shade(0,.001,.446,.652,.908,true)
      soft(0,.512,.216,.525,.854,.242,.062,'#fffdfa','ceramic')
      soft(0,.955,.214,.552,.054,.26,.023,'#fffafa','ceramic')
      cyl(0,.986,.212,.051,.051,.016,'#c7caca','metal')
      ball(0,.262,.535,.241,.262,.331,'#fffdfa','ceramic')
      soft(0,.451,.543,.495,.072,.63,.036,'#ebeae8','ceramic')
      soft(0,.498,.539,.493,.048,.627,.024,'#fffefa','ceramic')
    })
    at(-4.5,0,1.934,left,()=>{
      obstacle(0,.574,1.59,1.083)
      box(0,.059,.616,1.58,.118,1.083,p.stone,'marble')
      box(0,1.302,.057,1.579,2.578,.089,p.accent,'tiles')
      box(.768,1.275,.604,.048,2.418,1.052,p.stone,'tiles')
      box(-.765,1.298,.572,.022,2.319,1.032,'#c6ecef','glass')
      box(-.314,1.298,1.128,.899,2.319,.018,'#ceeef2','glass')
      for(const x of [-.758,.132,.753])box(x,1.293,1.127,.027,2.367,.027,p.frame,'metal')
      box(0,2.479,1.127,1.556,.031,.039,p.frame,'metal')
      box(-.759,2.479,.591,.031,.031,1.077,p.frame,'metal')
      rod(-.154,.997,.129,-.154,2.251,.129,.017,brass,'brass')
      rod(-.154,2.251,.129,-.154,2.251,.569,.017,brass,'brass')
      cyl(-.154,2.222,.569,.15,.182,.052,brass,'brass')
      cyl(-.154,2.192,.569,.162,.162,.015,'#72716c','metal')
      for(const x of [-.253,-.058])cyl(x,.983,.154,.051,.051,.112,brass,'brass',pi/2)
      box(.415,1.261,.213,.43,.035,.201,p.frame,'metal')
      for(let i=0;i<3;i++)cyl(.292+i*.123,1.394,.203,.049,.049,.218,[p.rug,p.cloth,p.accent][i],'ceramic')
    })
  }
  function studio() {
    table(-2.086,-3.204,3.652,1.016,.783,'','')
    spot('desktop','Studio desk',-2.052,.783,-3.204,2.861,.972)
    deskLamp(-3.734,.783,-3.385)
    books(-.421,.783,-3.118,3,true)
    cyl(-3.647,.852,-2.972,.046,.055,.139,p.accent,'ceramic')
    for(let i=0;i<5;i++) rod(-3.647,.849,-2.972,-3.647+.052*Math.cos(i*1.25),1.021+.039*rnd(),-2.972+.052*Math.sin(i*1.25),.0075,i%2?p.rug:p.wood)
    chair(-2.251,-2.069,pi-.187)
    cabinet(2.127,-3.401,3.762,.967,.894,'library','Library cabinet',p.accent)
    shelves(2.131,-3.839,1.824,3.615,.317,3)
    for(const x of [.287,3.974]) box(x,2.158,-3.829,.075,1.496,.335,p.wood,'wood')
    for(const x of [.451,1.426,2.631,3.336]) books(x,2.668,-3.829,5)
    for(const [x,y,n] of [[.551,1.848,5],[1.437,1.848,5],[2.605,1.848,4],[3.606,1.848,4],[.453,2.258,5],[1.486,2.258,4],[2.59,2.258,5],[3.587,2.258,4]]) books(x,y,-3.841,n)
    box(2.127,3.025,-3.827,3.766,.055,.343,p.wood,'wood')
    for(const x of [1.776,2.506])box(x,2.383,-3.83,.024,1.156,.329,p.wood,'wood')
    rug(.783,-.709,4.722,2.751)
    table(1.336,-1.161,2.811,1.342,.833,'workbench','Drawing table',p.wood,'wood',true)
    chair(1.236,-.158,pi)
    table(-1.673,-.785,1.492,.81,.763,'cart','Supply cart',p.accent,'wood',true)
    pendant(1.256,-1.162,2.696,.287)
    at(-4.5,0,-.667,left,()=>{
      cabinet(0,.46,2.662,.753,.821,'supply','Studio drawers',p.wood,p.wood,'wood',true)
      art(0,1.941,.073,1.394,1.327,2)
    })
    at(4.5,0,-.859,right,()=>{
      sofa(0,.646,2.368)
      art(0,1.989,.073,1.534,1.129,1)
      plant(1.637,0,.525,1.143)
      obstacle(1.637,.525,.474,.523)
    })
  }
  function garden() {
    const pondZ=-.6
    const sky = new T.SphereGeometry(45,48,38)
    const uv=sky.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,.406+.594*uv.getY(i))
    sky.scale(-1,1,1)
    add(sky,0,-9,0,1,1,1,'#ffffff','sky')
    const meadow = new T.Shape()
    meadow.moveTo(-W,-D)
    meadow.lineTo(W,-D)
    meadow.lineTo(W,D)
    meadow.lineTo(-W,D)
    const pond=new T.Path()
    pond.absellipse(0,-pondZ,2.1,1.5,0,2*pi,true)
    meadow.holes.push(pond)
    add(new T.ShapeGeometry(meadow,48),0,0,0,1,1,1,'#ffffff','grass',-pi/2)
    spot('pond','Garden pond',0,0,pondZ,4.2,3,{pond:true})
    obstacle(0,pondZ,3.96,2.946)
    // A narrow, irregular strip of damp soil follows the pond liner.
    const bank=new T.PlaneGeometry(1,1,95,1)
    const bankPoints=bank.attributes.position
    for(let i=0;i<96;i++) {
      const a=2*pi*i/95
      const spread=.247+.035*Math.sin(a*11)+.037*Math.cos(a*25)
      bankPoints.setXYZ(i+96,(2.1+spread)*Math.sin(a),.005,pondZ+(1.5+spread)*Math.cos(a))
      bankPoints.setXYZ(i,2.094*Math.sin(a),.005,pondZ+1.494*Math.cos(a))
    }
    bank.computeVertexNormals()
    add(bank,0,0,0,1,1,1,'#72593d','stone')
    const yardRnd=randomSource(3523+house)
    for(let i=0;i<69;i++) {
      const a=2*pi*i/69, r=.165+.101*yardRnd()
      const x=(2.1+r)*Math.sin(a),z=pondZ+(1.5+r)*Math.cos(a)
      const s=.038+.055*yardRnd()
      add(new T.DodecahedronGeometry(s),x,.021,z,1.3,.764,1,'#9b9681','stone',0,a)
      if(yardRnd()>.45)continue
      for(let j=0;j<13;j++) {
        const bx=x+.128*Math.sin(a+j*2.4), bz=z+.087*Math.cos(a+j*2.4)
        const h=.054+.124*yardRnd()
        add(new T.ConeGeometry(.017,h,3),bx,h*.37,bz,1,1,1,j%2===0?'#66893c':'#a3b64f','leaf',yardRnd()-.5,0,yardRnd()-.5)
      }
    }
    for(const sign of [-1,1]) for(const side of [true,false]) {
      if(!side && sign===1)continue
      at(side?sign*W:0,0,side?0:sign*D,side?-sign*pi/2:sign===1?pi:0,()=>{
        const w=side?D*2:W*2
        box(0,-.15,-2.019,w+4,.26,4.04,'#ddddbb','grass')
        for(let i=0;i<16;i++){
          const x=-w/2+i*w/15
          const h=.75+yardRnd()*.339
          ball(x,.756,-.927,.923,h,.756,['#6c9949','#528455','#7ba652'][i%3],'canopy')
        }
        if(house===2 || house===4) {
          box(0,.569,0,w,1.138,.111,house===2?'#ffffff':p.stone,house===2?'brick':'stone')
          box(0,1.169,0,w,.086,.176,p.frame)
        }
        for(let i=0;i<w*5;i++) {
          const xx=-w/2+.1+.2*i
          const h=1.43+.055*Math.sin(i*.628)
          box(xx,h/2,0,.19,h,.093,house===1?p.trim:p.wood,'wood')
        }
        for(let j=0;j<=w/2;j++) box(-w/2+j*2,.801,.039,.161,1.602,.162,p.frame,'wood')
        for(const y of [.34,1.121]) box(0,y,.056,w,.133,.085,p.frame,'wood')
      })
    }
    function tree(x,z,s) {
      obstacle(x,z,.458*s,.458*s)
      shade(x,.001,z,3.45*s,3.337*s,true)
      cyl(x,1.176*s,z,.103*s,.217*s,2.352*s,'#75462c','bark')
      for(let i=0;i<9;i++) {
        const a=i*2.412, r=(.416+rnd()*.796)*s
        let xx=x+r*Math.sin(a), zz=z+r*Math.cos(a)
        const yy=s*(2.4+rnd()*.976)
        // Keep branches outside the fixed camera orbit in the garden.
        const outward=Math.max(1,6.65/Math.hypot(xx,zz))
        xx*=outward
        zz*=outward
        rod(x,1.4*s,z,xx,yy,zz,.098*s,'#764632','bark',.038*s)
        for(let k=0;k<6;k++) {
          const geo=new T.IcosahedronGeometry(.4*s+rnd()*.39*s,1)
          const pos=geo.attributes.position
          for(let j=0;j<pos.count;j++) {
            const h=1+.19*Math.sin(pos.getX(j)*29+pos.getY(j)*11+pos.getZ(j)*17)
            pos.setXYZ(j,pos.getX(j)*h,pos.getY(j)*h,pos.getZ(j)*h)
          }
          const shade=['#7faa4e','#638c44','#7ca958','#629c59','#48814b','#679b44'][k]
          add(geo,xx+(rnd()-.5)*s,yy+(rnd()-.5)*s,zz+(rnd()-.5)*s,1.21,.887,1,shade,'canopy')
        }
      }
    }
    tree(-4.928,-4.163,1.244)
    tree(4.788,-3.741,1.341)
    tree(-4.914,3.947,.966)
    tree(4.948,3.894,1.067)
    for(let i=0;i<38;i++) {
      const x=-5.66+rnd()*11.32
      ball(x,.28,-4.497,.494+rnd()*.4,.379+rnd()*.61,.447,['#54834a','#7fa345','#6f974d'][i%3],'canopy')
    }
    for(const sign of [-1,1]) {
      for(let j=0;j<11;j++) {
        const x=sign*(2.71+rnd()*.275),z=-3.987+j*.657
        shade(x,.001,z,.694,.706,true)
        cyl(x,.008,z,.326,.36,.048,'#cec5a8','stone',0,rnd(),0,8)
      }
      for(let j=0;j<4;j++) {
        const x=sign*(2.179-j*.611),z=2.101+.105*Math.sin(j*3.4)
        shade(x,.001,z,.711,.737,true)
        cyl(x,.008,z,.316,.346,.043,'#d9cfae','stone',0,j*.151,0,7)
      }
      for(let i=0;i<5;i++) {
        plant(sign*(2.982+i*.537),0,-3.541+.207*Math.sin(i),.654+rnd()*.494,true)
      }
      at(sign*5.99,0,-1.628,-sign*pi/2,()=>{
        table(0,.862,2.833,1.081,.758,sign<0?'potting':'bench',sign<0?'Potting bench':'Garden table')
      })
      rod(sign*2.45,0,-4.598,sign*2.45,3.126,-4.598,.054,p.frame)
      obstacle(sign*2.45,-4.598,.145,.145)
    }
    for(let i=0;i<14;i++) {
      const y=j=>2.459+.668*((j-7)/7)**2
      rod(-2.45+i*.35,y(i),-4.598,-2.1+i*.35,y(i+1),-4.598,.012,p.frame)
      cyl(-2.45+i*.35,y(i)-.064,-4.598,.037,.037,.094,p.gold)
      ball(-2.45+i*.35,y(i)-.148,-4.598,.071,.088,.071,'#fff4b3','bulb')
      panel(-2.45+i*.35,y(i)-.148,-4.506,.642,.642,'#ffdf79','glow')
    }
    cabinet(0,-3.497,3.369,.935,.643,'planter','Stone plinth',p.wood,p.stone,'stone')
    plant(-2.04,0,-3.439,1.176,true)
    plant(2.04,0,-3.439,1.126,true)
    at(0,0,D,pi,()=>{
      // A cedar terrace at the back of the sunroom connects the two paths.
      for(let i=0;i<14;i++) {
        const z=.097+.184*i
        box(0,-.034,z,8.947,.081,.18,house===4?p.stone:p.wood,house===4?'marble':'wood')
        for(const x of [-4.363,-1.427,1.427,4.363])cyl(x,.009,z,.009,.009,.008,p.frame,'metal')
      }
      box(0,.012,.617,1.616,.021,.914,'#bd8a5a','wicker')
      box(0,1.811,-.122,12.2,3.672,.244,house===2?'#fff':p.wall,house===2?'brick':'plaster')
      box(0,.242,.046,12.174,.484,.097,p.stone,'slate')
      box(0,3.428,.254,12.248,.235,.789,p.frame,'wood')
      for(let i=0;i<16;i++)box(-5.81+i*.772,3.208,.277,.102,.257,.627,p.wood,'wood')
      for(const sign of [-1,1]){
        wallWindow(mesh,p,house,sign*2.927,.916,0,2.415,1.678,3,true)
        wallLight(sign*1.323,2.13,0)
      }
      table(-2.788,.933,2.996,1.045,.765,'patio','Patio table')
      chair(-2.769,1.929,pi-.146)
      floor('terrace','Garden terrace',2.816,.933,3.163,1.188)
    })
  }
  const render={living,kitchen,bedroom,bathroom,studio,backyard:garden}
  if(render[roomId]) {
    if(!outside)shell()
    render[roomId]()
  } else buildAddition(mesh,fixtures,room,p,house,rnd)
  // Orient the windows of the private wing onto the outside of the house.
  // Decor can reflect between homes, but the shared thresholds never move.
  const reflect=reverse?-1:1
  const c=Math.round(Math.cos(rotation)),s=Math.round(Math.sin(rotation))
  const orient=(x,z)=>[reflect*c*x+s*z,c*z-reflect*s*x]
  for(const door of doors)makeDoor(mesh,p,house,roomId,{
    ...door,reflect,x:reflect*(c*door.x-s*door.z),z:s*door.x+c*door.z,yaw:reflect*(door.yaw-rotation)
  })
  finalize()
  group.rotation.y=rotation
  group.scale.x=reflect
  // Lead with the furniture in the opening view, followed by the gallery.
  surfaces.sort((a,b)=>(a.z>2)-(b.z>2))
  for(const site of surfaces) {
    const [x,z]=orient(site.x,site.z)
    Object.assign(site,{x,z,yaw:rotation+reflect*site.yaw})
  }
  for(const rect of obstacles) {
    const [x0,z0]=orient(rect.minX,rect.minZ),[x1,z1]=orient(rect.maxX,rect.maxZ)
    Object.assign(rect,{minX:Math.min(x0,x1),maxX:Math.max(x0,x1),minZ:Math.min(z0,z1),maxZ:Math.max(z0,z1)})
  }
  for(const v of [camera.position,camera.target]) [v[0],v[2]]=orient(v[0],v[2])
  return {...room,group,surfaces,camera,bounds,obstacles,doors,dispose}
}
