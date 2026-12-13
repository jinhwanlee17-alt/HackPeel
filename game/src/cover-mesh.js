import * as THREE from 'three';
import {randomStream} from './aquatic-rng.js';

// Individual planting types retain their growth habit and shader. A few
// low-poly miniature clumps can be stamped into the same mesh as the soil.
const {sin,cos,max,min,PI,abs,sqrt}=Math;
const TAU=2*PI;
const clamp=t=>max(0,min(1,t));

function seedling(item,rand){
  const {shape,id}=item;
  const vertices=[],indices=[];
  function vertex(x,y,z,tone,u,v,kind=4) {
    vertices.push({x,y,z,tone,u,v,kind});
    return vertices.length-1;
  }
  function blade(x,y,z,a,reach,rise,width,round=false){
    const c=cos(a),s=sin(a),swing=(rand()-.5)*.42,brightness=.695+rand()*.503;
    const point=(t,edge,level,shade)=>{
      const along=reach*t,across=width*(edge+swing*t*t);
      return vertex(x+along*c-across*s,y+rise*level,z+along*s+across*c,
        brightness*shade,t,(edge+1)*.5);
    };
    const root=point(0,0,0,.219);
    const mid=round?.59:.384;
    const left=point(mid,-1,.761,.713),right=point(mid,1,.678,.804);
    const ridge=point(mid,0,.799,.953),tip=point(1,0,1,1.214);
    indices.push(root,left,ridge,root,ridge,right);
    if(round){
      const a=point(.878,-.688,.942,.984),b=point(.878,.688,.907,1.138);
      indices.push(left,a,ridge,ridge,a,tip,ridge,tip,b,ridge,b,right);
    }else indices.push(ridge,left,tip,ridge,tip,right);
  }
  function stalk(x,y,z,x1,y1,z1,r,kind,flare=.47){
    const start=vertices.length;
    for(let i=0;i<3;i++){
      const c=cos(i*TAU/3)*r,s=sin(i*TAU/3)*r;
      vertex(x+c,y,z+s,.382,0,i/3,kind);
      vertex(x1+c*flare,y1,z1+s*flare,.983,.84,i/3,kind);
    }
    const tip=vertex(x1,y1+.089,z1,1.344,1,.5,kind);
    for(let i=0;i<3;i++){
      const a=start+i*2,b=start+((i+1)%3)*2;
      indices.push(a,b,a+1,a+1,b,b+1,a+1,b+1,tip);
    }
  }
  function pad(a,r,h,lily){
    const x=.361*cos(a),z=.361*sin(a);
    const root=vertex(x,0,z,.294,0,0,5),top=vertex(x,h,z,1.133,.94,.49,5);
    for(let j=0;j<=7;j++){
      const t=a+(lily?5.586:TAU)*j/7;
      const rim=vertex(x+r*cos(t),h*(lily?.891:.58),z+r*sin(t),.762,.58,j/7,5);
      if(j)indices.push(root,rim-1,rim,top,rim,rim-1);
    }
  }
  const start=rand()*TAU;
  if(shape==='grass'||shape==='kelp'){
    const narrow=id==='dwarf-hairgrass';
    const width=narrow?.061:shape==='kelp'?.145:.103;
    for(let i=0;i<(narrow?9:7);i++){
      const a=start+2.4*i;
      blade(.163*cos(a),0,.163*sin(a),a,.309+rand()*.437,.528+rand()*.603,
        width*(.639+.822*rand()));
    }
  }else if(shape==='lily'||id==='marimo-ball'||id==='mushroom-coral'){
    for(let i=0;i<3;i++)pad(start+i*2.094,.312+rand()*.219,.484+rand()*.498,shape==='lily');
  }else if(shape==='moss'){
    const low=/monte-carlo|baby-tears|marsilea/.test(id);
    for(let i=0;i<7;i++){
      const a=start+2.4*i;
      blade(.067*cos(a),0,.067*sin(a),a,.369+rand()*.57,.592+rand()*.524,low?.233:.119,low);
    }
  }else if(shape==='stem'||shape==='fern'){
    const fern=shape==='fern',dx=.48*cos(start),dz=.48*sin(start);
    stalk(0,0,0,dx,1,dz,.039,6);
    for(let i=0;i<4;i++){
      const t=.22+i*.203,a=start+(fern?1.571:1.6*i);
      for(let j=0;j<2;j++)blade(dx*t,t,dz*t,a+j*PI,.764-.217*t,.284,fern?.102:.158,!fern);
    }
    blade(dx,1,dz,start,.319,.183,.126);
  }else if(shape==='fan'||shape==='coral'||shape==='anemone'){
    const fan=shape==='fan',soft=shape==='anemone';
    for(let j=0;j<(soft?6:4);j++){
      const a=start+2.4*j;
      const x=fan?(j-1.5)*.471:.619*cos(a),z=fan?.154*sin(a):.619*sin(a);
      const h=.552+rand()*.462;
      stalk(x*.213,0,z*.213,x,h,z,soft?.086:.137,soft?8:7,soft?1.217:.455);
      if(!soft&&j%2===0)stalk(.53*x,h*.421,.53*z,x+.336,h*.879,z+.165,.082,7);
    }
  }else{
    for(let i=0;i<6;i++)
      blade(0,0,0,start+2.4*i,.432+rand()*.457,.483+rand()*.608,.17+rand()*.092,true);
  }
  return {vertices,indices};
}

export function groundCover(ctx,cover,item,garden,scale,floor,footprint){
  const {width:w,depth:d,height:h,circular,bow,seed,detail,pond}=ctx;
  const {area='all',density='natural'}=cover;
  const base=new THREE.Color(item.color),root=base.clone().multiplyScalar(.381);
  const moss=item.shape==='moss',grass=item.shape==='grass';
  const short=/hairgrass|baby-tears|monte-carlo|marsilea/.test(item.id);
  const lush=density==='lush',sparse=density==='sparse';
  const rand=randomStream(seed+'-cover-'+item.id);
  const types=Array.from({length:7},()=>seedling(item,rand));
  const perClump=types[0].indices.length/3;
  const count=(detail?25600:8400)/perClump;
  const cols=max(5,Math.round(sqrt(count*w/d)));
  const rows=max(5,Math.round(count/cols));
  const step=sqrt(w*d/(rows*cols));
  const height=scale*(short?.083:moss?.11:grass?.131:.146)*(pond?1.39:1);
  const radius=step*(lush?1.203:sparse?.846:1.089);
  const hue=new THREE.Color();
  // Gentle colony borders and local variations avoid straight rows.
  function mask(x,z){
    if(area==='all')return 1;
    const u=2*x/w;
    const v=bow?(1+2*z/d)/(1-.176*u*u)-1:2*z/d;
    const border=area==='sides'?abs(u)-.511:area==='front'?v:-v;
    return clamp(.42+border*8+.192*sin(16*u+13*v));
  }
  function patch(x,z){
    const u=x/step,v=z/step;
    return .51+.19*sin(u*.656+v*.49)+.158*cos(v*.931-u*.21)+.126*cos(u*1.416+v*.273);
  }
  function soil(col,x,z){
    const blend=mask(x,z)*clamp((lush?.625:sparse?-.079:.207)+.521*patch(x,z));
    return hue.copy(col).lerp(root,blend);
  }
  function append(b){
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const u=((i+.112+.776*rand())/cols)*2-1;
      const v=((j+.112+.776*rand())/rows)*2-1;
      const [x,z]=footprint(ctx,u,v);
      // Keep random draws independent of coverage and density controls.
      const chance=rand(),a=TAU*rand(),variety=rand(),size=rand(),light=rand();
      const vigor=patch(x,z);
      // Presets have softly stained banks, with greater opacity reserved
      // for bare channels. Thin out short plants along the painted verge.
      const bare=ctx.sculpted?clamp((ctx.paintedAt(x,z)-.505)*2.45):0;
      const fill=mask(x,z)*clamp((lush?.846:sparse?-.078:.409)+.638*vigor);
      if(chance>=fill*(1-bare))continue;
      let clearance=1;
      for(const piece of garden){
        const dist=((piece.x-x)**2+(piece.z-z)**2)/(piece.scale*piece.scale);
        clearance=min(clearance,.207+dist*(piece.kind==='decor'?21:29));
      }
      const rise=height*(.61+.375*size+.28*vigor)*clearance*(1-.568*bare);
      const r=radius*(.794+.347*size)*(1-.412*bare);
      const brightness=(.69+.497*light+.199*vigor)*(.53+.47*clearance)*(pond?1.35:1);
      const clump=types[Math.floor(variety*types.length)];
      const ca=cos(a)*r,sa=sin(a)*r;
      const offset=b.pos.length/3;
      const y=floor(x,z)-h*.0067;
      for(const point of clump.vertices){
        let px=x+ca*point.x-sa*point.z,pz=z+sa*point.x+ca*point.z;
        const lift=point.y*rise;
        const flex=lift*(moss?.013:.046);
        // Follow curved glass and reserve enough space for animated sway.
        const pad=flex*1.46+.00017;
        if(circular){
          const dx=px/(.5*w-pad),dz=pz/(.5*d-pad);
          const k=max(1,sqrt(dx*dx+dz*dz));
          px/=k;pz/=k;
        }else{
          px=max(-w*.5+pad,min(w*.5-pad,px));
          const front=d*(bow?.5-.704*(px/w)**2:.5);
          pz=max(-d*.5+pad,min(front-pad,pz));
        }
        const tone=brightness*point.tone;
        const tip=point.y*point.y*.021;
        const baseY=ctx.sculpted?floor(px,pz)-h*.0067:y;
        b.pos.push(px,baseY+lift,pz);
        b.color.push(base.r*tone+tip,base.g*tone+tip,base.b*tone+tip*.411);
        b.motion.push(flex,point.kind);
        b.uv.push(point.u,point.v);
      }
      for(const index of clump.indices)b.index.push(offset+index);
    }
  }
  return {append,soil};
}
