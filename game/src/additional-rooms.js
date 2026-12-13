import * as T from 'three'
import {chandelier,cornice,wallWindow} from './architecture.js'

const pi=Math.PI
const left=pi/2, right=-pi/2

export function buildAddition(mesh,fixtures,room,p,house,rnd) {
  const {box,panel,at,cyl,ball,soft,pad,cushion,shade,rod,add,pottery}=mesh
  const {cabinet,table,chair,spot,floor,plant,clock,art,books,wallLight,obstacle,rug,shelves,pendant,sofa}=fixtures
  const W=room.width/2,D=room.depth/2
  const tile=room.id==='laundry'||room.id==='sunroom'||house===4
  const tint=house===2?p.frame:p.trim
  box(0,-.1,0,2*W+.1,.2,2*D+.1,tile?p.stone:p.floor,tile?'tiles':'planks')
  box(0,3.402,0,W*2+.2,.204,D*2+.2,p.wall,'wall')
  for(const sign of [-1,1]){
    const feature=sign<0&&room.id!=='sunroom'
    const material=feature&&house===2?'brick':feature&&house===3?'planks':'plaster'
    box(0,1.65,sign*(D+.098),2*W+.2,3.3,.196,material==='brick'?'#ffffff':material==='planks'?p.wood:p.wall,material)
    box(sign*(W+.098),1.65,0,.196,3.3,2*D,p.wall,'plaster')
  }
  cornice(mesh,p,house,W,D)

  function panels(x,z,w,yaw) {
    at(x,0,z,yaw,()=>{
      box(0,.525,.031,w,1.032,.06,p.accent,'wood')
      box(0,1.058,.059,w,.046,.104,tint)
      box(0,1.019,.041,w,.043,.086,tint)
      for(let i=0;i<=Math.round(w/.55);i++) {
        const xx=-w/2+i*w/Math.round(w/.55)
        box(xx,.613,.062,.058,.826,.034,p.accent)
      }
    })
  }
  function planter(x,z,s=1.16,flowers=false) {
    plant(x,0,z,s,flowers)
    obstacle(x,z,.45*s,.45*s)
  }
  function vase(x,y,z,s,c) {
    pottery(x,y,z,s,[[0,0],[.19,0],[.29,.073],[.34,.26],[.32,.48],[.123,.76],[.113,.96],[.15,1],[.12,1],[.09,.93],[0,.82]],c,'ceramic')
  }
  function hall() {
    // Oak panelling, brass picture lights and a traditional gallery runner.
    for(const side of [-1,1]){
      panels(0,side*D,2*W,side>0?pi:0)
      panels(side*W,0,2*D,-side*pi/2)
      box(0,3.204,side*1.791,9,.166,.113,tint,'wood')
      box(side*2.962,3.219,0,.113,.147,6,tint,'wood')
    }
    rug(0,0,1.779,5.319)
    chandelier(mesh,p,0,0,2.717,.402)
    for(const [x,side] of [[-2.603,'west'],[2.619,'east']]) {
      cabinet(x,-2.486,2.766,.779,.858,side,side==='west'?'West sideboard':'East sideboard',p.wood,p.stone,'marble')
      art(x,2.152,-3,1.485,1.034,side==='west'?1:2)
      for(const sign of [-1,1]) wallLight(x+sign*1.046,2.046,-2.991)
      at(x,0,3,pi,()=>{
        if(side==='east') {
          cabinet(0,.532,2.706,.809,.804,'entry','Entry drawers',p.accent,p.wood,'wood',true)
          shelves(0,.167,1.857,2.448,.311)
        } else {
          floor('niche','Gallery niche',0,.464,2.937,.783)
          for(const i of [-1,0,1]) art(i*.883,2.086,.006,.777,1.066,i+1)
        }
      })
    }
    at(-W,0,-.736,left,()=>{
      cabinet(0,.529,1.849,.781,.692,'bench','Entry bench',p.accent)
      clock(0,2.07,.024)
      for(const sign of [-1,1]) wallLight(sign*.651,2.026,.021)
    })
    at(W,0,1.319,right,()=>{
      table(0,.449,1.131,.671,.791,'lamp','Hall table')
      art(0,1.981,.086,.984,1.141,2)
    })
    planter(3.989,-1.627,1.412)
  }
  function dining() {
    rug(.293,.119,4.309,3.511)
    chandelier(mesh,p,.28,.06,2.673,.587)
    table(.294,.074,3.066,1.594,.775,'','',house===4?p.stone:p.wood,house===4?'marble':'wood')
    // The long centre strip is clear for a tank even with all six places set.
    spot('banquet','Dining table',.294,.775,.074,2.976,.913)
    for(const side of [-1,1]) {
      for(let i=-1;i<=1;i++) {
        const x=.286+i*.957
        chair(x,.074+side*1.018,side<0?0:pi)
        at(x,.776,.074+side*.632,side<0?pi:0,()=>{
          box(0,.002,0,.573,.004,.327,p.accent,'linen')
          cyl(0,.009,0,.145,.139,.014,p.cloth,'ceramic',0,0,0,26)
          cyl(0,.018,0,.123,.125,.004,p.rug,'ceramic',0,0,0,26)
          cyl(0,.021,0,.118,.118,.004,p.cloth,'ceramic',0,0,0,26)
          box(-.219,.009,.012,.074,.007,.219,p.cloth,'linen')
          box(-.217,.018,.018,.012,.007,.185,'#d9d6cd','metal')
          box(-.217,.018,-.072,.028,.007,.017,'#d9d6cd','metal')
          for(let n=0;n<4;n++)box(-.229+n*.008,.019,-.098,.004,.005,.045,'#d9d6cd','metal')
          soft(.203,.016,.053,.021,.012,.129,.005,'#d6d6d6','metal')
          box(.206,.017,-.068,.019,.005,.121,'#d1d4cf','metal')
        })
      }
      const x=side*2.566
      cabinet(x,-2.494,2.721,.783,.892,side<0?'silver':'buffet',side<0?'Silver chest':'Buffet',p.accent,p.stone,'marble',side<0)
      if(side<0) {
        art(x,2.047,-3,1.371,1.226,2)
        wallLight(x-1.043,2.011,-3)
        wallLight(x+1.043,2.011,-3)
      } else {
        for(let j=0;j<2;j++) {
          const y=1.849+j*.47
          box(x,y,-2.835,2.663,.053,.312,p.wood,'wood')
          for(let k=0;k<5;k++) {
            const xx=x-.94+k*.467
            cyl(xx,y+.215,-2.935,.187,.187,.037,j===0?p.cloth:p.stone,'ceramic',pi/2)
            cyl(xx,y+.215,-2.914,.139,.139,.036,(k+j)%2?p.accent:p.rug,'ceramic',pi/2)
            cyl(xx,y+.215,-2.895,.124,.124,.022,p.cloth,'ceramic',pi/2)
            if(k%2) vase(xx,y+.032,-2.744,.249,p.accent)
          }
        }
      }
    }
    at(W,0,0,right,()=>{
      wallWindow(mesh,p,house,0,1.03,0,4.279,1.883,5)
      cabinet(0,.633,3.322,.971,.853,'window','Window buffet')
      panel(0,.031,1.421,4.132,2.907,'#fff4c5','sun',-pi/2)
    })
    at(0,0,D,pi,()=>{
      panels(0,0,2*W,0)
      cabinet(1.998,.476,2.867,.765,.86,'drinks','Drinks cabinet',p.wood,p.stone,'marble')
      shelves(1.998,.156,1.875,2.577,.319)
      floor('long','Dining alcove',-1.818,.626,2.948,.982)
      art(-1.828,2.069,.004,1.942,1.022,0)
      wallLight(.092,2.126,.005)
    })
    planter(-3.932,1.547,1.394)
  }
  function foyer() {
    rug(0,.332,3.925,5.401)
    chandelier(mesh,p,0,0,2.585,.685)
    for(const s of [-1,1]){
      panels(s*W,0,2*D,-s*pi/2)
      box(s*3.418,3.199,0,.214,.201,8.935,p.trim,'wood')
      box(0,3.199,s*3.42,8.944,.201,.214,p.trim,'wood')
      const x=s*2.566
      cabinet(x,-3.898,2.961,.889,.842,s<0?'keys':'letters',s<0?'Key console':'Letter cabinet',s<0?p.wood:p.accent,p.stone,'marble')
      if(s<0){
        cyl(x,2.117,-4.447,.659,.659,.091,p.gold,'brass',pi/2,0,0,54)
        cyl(x,2.117,-4.393,.626,.626,.034,'#c3cfce','mirror',pi/2,0,0,54)
        for(const xx of [-.17,.14])panel(x+xx,2.117,-4.371,.148,.935,'#f4faf8','glass',0,0,-.523)
      } else art(x,2.109,-D,1.497,1.193,2)
      for(const n of [-1,1])wallLight(x+n*1.081,2.111,-D)
    }
    // A bay window and padded settle at the front of the house.
    at(0,0,D,pi,()=>{
      wallWindow(mesh,p,house,0,.771,0,3.493,2.026,4)
      obstacle(0,.629,3.396,.856)
      box(0,.252,.626,3.396,.468,.856,p.wood,'wood')
      for(const x of [-1.11,0,1.11]) {
        soft(x,.255,1.071,1.092,.35,.045,.019,p.accent,'wood')
        cyl(x,.298,1.114,.026,.026,.049,p.gold,'brass',pi/2)
        pad(x,.554,.644,1.127,.149,.88,.069,p.cloth,'linen')
      }
      for(const s of [-1,1])cushion(1.194*s,.86,.508,.611,.519,.184,s===1?p.rug:p.accent,'velvet',-.28,-s*.235,s*.151)
      planter(-2.423,.632,1.299)
      planter(2.417,.713,1.112,true)
    })
    at(-W,0,-1.623,left,()=>{
      box(0,1.486,.077,3.241,2.562,.083,p.wood,'wood')
      for(let i=0;i<37;i++)box(-1.527+i*.085,1.495,.137,.048,2.556,.058,p.wood,'wood')
      for(let i=-2;i<=2;i++) {
        const x=.488*i
        rod(x,1.831,.155,x,1.815,.286,.018,p.gold,'brass')
        ball(x,1.83,.283,.038,.04,.038,p.gold,'brass')
      }
      for(const x of [-.98,.488]) {
        const shade=x<0?p.accent:'#b36b43'
        rod(x,1.871,.301,x,1.743,.297,.01,p.gold,'brass')
        for(const s of [-1,1]) {
          rod(x,1.739,.28,x+s*.276,1.638,.28,.016,p.frame)
          soft(x+s*.266,1.301,.357,.158,.704,.161,.068,shade,'linen',-.079,s*.117,s*.158)
          soft(x+s*.106,1.285,.363,.228,.795,.187,.071,shade,'linen',0,0,s*.046)
          soft(x+s*.076,1.607,.465,.091,.237,.035,.017,shade,'linen',0,0,-s*.421)
        }
        for(const h of [.988,1.101,1.214,1.327,1.44])cyl(x,h,.462,.012,.012,.016,p.gold,'brass',pi/2)
      }
      cyl(-.002,1.812,.327,.213,.213,.041,'#bea276','wicker',pi/2)
      soft(0,1.81,.388,.255,.252,.124,.062,'#bf995f','wicker')
      box(0,2.277,.289,3.393,.052,.384,p.wood,'wood')
      for(const x of [-1,0,1]) soft(x,2.477,.294,.858,.347,.377,.049,'#c79d65','wicker')
      cabinet(0,.616,3.152,.825,.635,'shoes','Shoe bench',p.accent,p.wood,'wood',true)
    })
    at(W,0,-2.017,right,()=>{
      table(0,.612,2.355,.939,.855,'table','Foyer table')
      art(0,2.112,.071,1.624,1.026,1)
    })
    at(W,0,2.138,right,()=>{
      floor('corner','Foyer corner',0,.642,2.432,.96)
      art(0,2.12,.086,1.723,1.164,0)
    })
    at(-W,0,.962,left,()=>{
      cabinet(0,.572,1.304,.851,.766,'pedestal','Display plinth',p.wood,p.stone,'marble')
      art(0,2.104,.081,.963,1.048,1)
    })
  }
  function sunroom() {
    for(const [cx,w] of [[-1.943,3.414],[2.902,1.621]]) wallWindow(mesh,p,house,cx,.384,-D,w,2.584,Math.round(w/.687))
    at(-W,0,0,left,()=>wallWindow(mesh,p,house,0,.471,0,7.211,2.49,9))
    // Glazed roof supported by a shallow timber grid.
    for(let i=0;i<4;i++) {
      const x=-2.921+1.945*i
      for(const s of [-1,1])panel(x,3.253,s*1.926,1.853,3.712,'#dbeaf0','frosted',pi/2)
      box(x-.967,3.179,0,.127,.19,8,tint,'wood')
    }
    for(const z of [-3.816,0,3.816]) box(0,3.178,z,8,.216,.141,tint,'wood')
    panel(-.092,.035,-.363,6.72,6.451,'#fff0b4','sun',-pi/2)
    cabinet(-1.954,-3.327,3.144,.874,.796,'garden','Garden console',p.accent,p.stone,'marble')
    planter(3.062,-3.234,1.87)
    planter(2.479,-3.191,.975,true)
    at(-W,0,-.863,left,()=>{
      table(0,.683,2.479,.96,.712,'potting','Planting table',p.wood,'wood',true)
      planter(-1.658,.735,.953,true)
    })
    at(W,0,-.794,right,()=>{
      sofa(0,.695,2.896)
      art(0,2.01,0,1.453,1.084)
      for(const s of [-1,1])wallLight(s*1.208,2.08,0)
    })
    rug(-.336,.693,3.648,3.927)
    table(-.318,.024,1.975,1.071,.565,'tea','Tea table',p.stone,'marble')
    for(const x of [-1.225,.637]) chair(x,1.302,pi+x*.357)
    at(0,0,D,pi,()=>{
      cabinet(-1.836,.561,2.936,.873,.859,'terrarium','Orangery cabinet')
      shelves(-1.836,.166,1.896,2.73,.316)
      floor('east','Conservatory wall',1.892,.634,2.926,.95)
      art(1.866,2.077,.01,1.633,1.05,1)
      planter(.002,.501,1.326)
    })
    pendant(-.456,.216,2.661,.37)
    for(const x of [-3.417,-2.623,-1.746,3.391]) {
      const y=1.712+rnd()*.231,z=-3.689
      const s=.354+rnd()*.087
      for(const dx of [-.109,.109])rod(x,3.253,z,x+dx,y+.093,z,.006,p.wood)
      plant(x,y,z,s,true)
    }
  }
  function laundry() {
    wallWindow(mesh,p,house,-1.249,1.234,-D,2.448,1.528,3)
    // Pair of front-loaders below a shared stone worktop.
    for(let i=0;i<2;i++) {
      const x=-2.352+i*1.044,z=-3.314
      soft(x,.563,z,.998,1.082,.926,.041,house===4?'#575861':'#f5f1e7','ceramic')
      soft(x,.967,z+.463,.971,.179,.04,.017,'#b4b6b3','metal')
      box(x+.196,.967,z+.489,.465,.082,.012,'#222d30')
      panel(x+.216,.967,z+.496,.155,.019,'#a7d5d4','bulb')
      cyl(x-.078,.966,z+.504,.061,.061,.068,p.frame,'metal',pi/2)
      for(const [r,d,col,finish] of [[.36,.47,'#868b89','metal'],[.327,.498,'#d2d5d3','metal'],[.267,.526,'#18313b','ceramic'],[.228,.546,'#384b51','metal']]) {
        cyl(x,.472,z+d,r,r,.052,col,finish,pi/2,0,0,38)
      }
      panel(x-.067,.484,z+.575,.095,.293,'#c7dddf','glass',0,0,-.465)
      panel(x+.076,.468,z+.576,.048,.216,'#c7dddf','glass',0,0,-.465)
    }
    box(-1.831,1.119,-3.363,2.167,.074,1.094,p.stone,'marble')
    obstacle(-1.831,-3.363,2.167,1.094)
    spot('folding','Folding counter',-1.831,1.156,-3.363,2.111,.96)
    cabinet(1.071,-3.366,3.496,1.09,1.156,'','',p.accent,p.stone,'marble')
    spot('side','Laundry counter',1.756,1.156,-3.356,2.003,.98)
    box(-.02,1.17,-3.391,1.047,.025,.727,'#ddddd9','metal')
    box(-.02,1.19,-3.391,.951,.022,.635,'#68767a','metal')
    rod(-.02,1.19,-3.809,-.02,1.553,-3.809,.025,p.gold,'brass')
    rod(-.02,1.553,-3.809,-.02,1.553,-3.411,.025,p.gold,'brass')
    for(const y of [2.088,2.628]) {
      box(1.523,y,-3.768,2.266,.057,.413,p.wood,'wood')
      for(const x of [.829,1.534,2.202]){
        if(y<2.5)for(let i=0;i<3;i++)soft(x,y+.087+.093*i,-3.775,.537,.099,.379,.042,i%2?p.accent:p.cloth,'linen')
        else soft(x,y+.194,-3.768,.582,.33,.389,.042,'#c9a26d','wicker')
      }
    }
    panels(-W,0,2*D,left)
    at(-W,0,-.699,left,()=>{
      cabinet(0,.49,2.92,.779,.847,'linen','Linen drawers',p.accent,p.wood,'wood',true)
      clock(0,2.038,.1)
    })
    at(W,0,-.609,right,()=>{
      table(0,.572,3.004,.919,.789,'worktop','Utility bench',p.wood,'wood','towels')
      wallWindow(mesh,p,house,0,1.214,0,2.725,1.481,3)
    })
    at(0,0,D,pi,()=>{
      cabinet(-1.336,.619,2.147,.914,.845,'supply','Supply cabinet')
      shelves(-1.329,.16,1.86,1.952,.311)
      floor('storage','Storage nook',1.332,.559,1.859,.915)
      art(1.356,2.119,.012,1.186,1.092,0)
    })
    rug(0,-.15,2.117,3.478)
    for(const z of [-.997,.997])pendant(0,z,2.851,.199)
  }
  const render={hall,dining,foyer,sunroom,laundry}
  render[room.id]()
}
