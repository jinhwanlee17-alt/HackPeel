import * as THREE from 'three';
import { randomStream } from './aquatic-rng.js';
import { groundCover } from './cover-mesh.js';
import { terrainAt, terrainHeight } from './terrain.js';
import { drawCustomRock, rockBounds } from './rock.js';

const {sin,cos,PI,min,max,sqrt,pow}=Math;
const TAU=PI*2, up=new THREE.Vector3(0,1,0);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const C=c=>new THREE.Color(c);
const tint=(c,k)=>C(c).multiplyScalar(k);
const lighten=(c,d,t)=>C(c).lerp(C(d),t);
const white='#f5eec4';

// A single indexed mesh for soil, hardscape, plants and equipment, with
// independent attributes for the current's effect and the sandy bottom.
export class Batch {
  constructor(detail) {
    this.detail=detail;
    this.pos=[]; this.color=[]; this.motion=[]; this.uv=[];this.index=[];
    this.kind=0;
    this.joinNormals=[];
  }
  vertex(x,y,z,c,flex=0,ground=this.kind) {
    this.pos.push(x,y,z);
    this.color.push(c.r,c.g,c.b);
    this.motion.push(flex,ground);
  }
  grid(n,m,point) {
    const offset=this.pos.length/3;
    for(let i=0;i<=n;i++) {
      for(let j=0;j<=m;j++) {
        this.uv.push(i/n,j/m);
        point(i/n,j/m);
        if(i && j) {
          const p=offset+i*(m+1)+j;
          this.index.push(p-m-2,p-m-1,p-1,p-1,p-m-1,p);
        }
      }
    }
  }
  box(x,y,z,w,h,d,c) {
    const color=C(c);
    const ext=[w,h,d];
    for(let axis=0;axis<3;axis++) {
      for(const sign of [-1,1]) {
        this.grid(1,1,(s,t)=>{
          const v=[];
          v[axis]=sign*ext[axis]*.5;
          v[(axis+1)%3]=sign*(t-.5)*ext[(axis+1)%3];
          v[(axis+2)%3]=(s-.5)*ext[(axis+2)%3];
          this.vertex(x+v[0],y+v[1],z+v[2],color);
        });
      }
    }
  }
  tube(a,b,r1,r2,color,n=7) {
    const axis=b.clone().sub(a).normalize();
    const tangent=axis.clone().cross(Math.abs(axis.y)>.95?V(0,0,1):up).normalize();
    const bitangent=axis.clone().cross(tangent);
    const c=C(color);
    this.grid(3,n,(u,t)=>{
      const k=Math.round(u*3);
      const center=k<2?a:b;
      const radius=k===1?r1:k===2?r2:0;
      const point=center.clone()
        .addScaledVector(tangent,cos(TAU*t)*radius)
        .addScaledVector(bitangent,sin(TAU*t)*radius);
      this.vertex(point.x,point.y,point.z,c);
    });
  }
  // Loft a continuous stem with a rounded cap. Rings follow the curve's
  // tangent, so an elbow has neither a gap nor a flat end disk.
  stem(points,root,tip,base,light,kind=6,sides=6,swell=1,flex=0){
    const centers=[];
    const last=points.length-1;
    for(let i=0;i<last;i++){
      const p=points[i],q=points[i+1];
      centers.push(p);
      if(this.detail && kind>6){
        const a=points[max(i-1,0)],d=points[min(i+2,last)];
        centers.push(V((9*(p.x+q.x)-a.x-d.x)/16,(9*(p.y+q.y)-a.y-d.y)/16,(9*(p.z+q.z)-a.z-d.z)/16));
      }
    }
    centers.push(points[last]);
    const n=centers.length-1,cap=this.detail?3:2;
    const start=this.pos.length/3,top=centers[n];
    const axis=V(),normal=V(1,0,0),binormal=V(),center=V(),col=C(base),tipColor=C(light);
    const first=C(base);
    let radius=0,phase=0,displacement=0;
    this.grid(n+cap,sides,(u,v)=>{
      if(v===0){
        const index=Math.round((n+cap)*u),t=min(index/n,1);
        const angle=max(index-n,0)/cap*PI*.5;
        if(index<=n) {
          axis.subVectors(centers[min(index+1,n)],centers[max(0,index-1)]).normalize();
          if(Math.abs(normal.dot(axis))>.99)normal.copy(up);
          binormal.crossVectors(axis,normal).normalize();
          normal.crossVectors(binormal,axis).normalize();
        }
        if(index<=n)center.copy(centers[index]);
        else center.copy(top).addScaledVector(axis,tip*swell*sin(angle));
        radius=(root+(tip-root)*t)*cos(angle)*(1+(swell-1)*pow(t,9));
        phase=t;
        displacement=flex*t*t;
        col.copy(first).lerp(tipColor,t*t).multiplyScalar(.587+.49*sqrt(u));
      }
      const k=radius*(1+.031*sin(v*TAU*3.+phase*7.));
      const a=k*cos(TAU*v),d=k*sin(TAU*v);
      this.vertex(center.x+normal.x*a+binormal.x*d,center.y+normal.y*a+binormal.y*d,
        center.z+normal.z*a+binormal.z*d,col,displacement,kind);
    });
    this.joinNormals.push({start,sides,count:n+cap,axis});
  }
  blob(x,y,z,rx,ry,rz,c,segments=7,rough=0) {
    const col=C(c);
    const seed=x*188+y*317-z*123;
    this.grid(max(3,Math.round(segments*.59)),segments,(u,v)=>{
      const a=TAU*v,b=PI*u;
      const factor=1+rough*(sin(seed+4*a+2*b)*sin(5*b)*.094+.059*cos(seed+a*3+b*5));
      const k=sin(b)*factor;
      this.vertex(x+rx*k*cos(a)+ry*rough*.124*cos(b),
        y-ry*cos(b)*factor,
        z+rz*k*sin(a),
        tint(col,(.435+.776*u)*factor));
    });
  }
  // Each blade is a folded ribbon. Axial curvature, a lighter central
  // midrib and a flexible tip give even a small foreground plant volume.
  leaf(x,y,z,angle,reach,rise,width,color,flex=.008,wave=.06,arched=.125) {
    const dx=cos(angle),dz=sin(angle),tip=lighten(color,white,.145);
    const large=width>rise*.103 || wave>.19;
    const long=width>rise*.086&&rise>.056;
    this.grid(this.detail?(long?17:large?10:8):6,this.detail?(long?6:large?4:2):2,(t,s)=>{
      const q=s*2-1;
      const r=sin(PI*t);
      const edge=width*q*pow(max(0,r),.688)*(1+wave*sin(17*t+angle));
      const twist=sin(t*3.1+angle)*.858;
      const fwd=reach*t*(.348+.652*t)+edge*twist;
      const sway=sin(6*t+angle)*t*width*.91;
      const midrib=q===0;
      const hue=lighten(color,tip,t*(midrib?1.32:.69));
      this.vertex(
        x+dx*fwd-dz*(edge+sway),
        y+rise*t+r*(arched*rise+Math.abs(edge)*.24+edge*.336*cos(7.*t+angle)),
        z+dz*fwd+dx*(edge+sway),
        tint(hue,.42+.61*t+(midrib?.09:0)),flex*t*t,4);
    });
  }
  geometry() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.color,3));
    g.setAttribute('current',new THREE.Float32BufferAttribute(this.motion,2));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const norm=g.getAttribute('normal');
    const a=V(),b=V();
    for(const {start,sides,count,axis} of this.joinNormals){
      for(let row=0;row<count;row++){
        const i=start+row*(sides+1),j=i+sides;
        a.fromBufferAttribute(norm,i).add(b.fromBufferAttribute(norm,j)).normalize();
        norm.setXYZ(i,a.x,a.y,a.z);
        norm.setXYZ(j,a.x,a.y,a.z);
      }
      const cap=start+count*(sides+1);
      for(let j=0;j<=sides;j++)norm.setXYZ(cap+j,axis.x,axis.y,axis.z);
    }
    return g;
  }
}

function vegetation(b,item,x,y,z,scale,waterline,rand) {
  const c=item.color,shape=item.shape,d=b.detail;
  b.kind=shape==='moss'?5:6;
  const low=/dwarf-hairgrass|micro-sword|green-star-polyps|baby-tears|monte-carlo/.test(item.id);
  const compact=/dwarf-sagittaria|anubias|crypt|bucephalandra|repens/.test(item.id);
  const s=scale*(compact?.734:1);
  const randAngle=()=>TAU*rand();
  const vary=()=>tint(c,.542+.756*rand());
  if (shape==='lily') {
    for(let i=0;i<4;i++){
      const a=randAngle(),rx=x+cos(a)*s*.176,rz=z+sin(a)*s*.175;
      const top=waterline+s*(.004+.006*i);
      b.tube(V(x,y,z),V(rx,top,rz),s*.004,s*.004,c,5);
      const radius=s*(.082+.076*rand());
      const col=lighten(vary(),'#315632',.289);
      b.grid(4,d?28:14,(u,v)=>{
        const t=v*5.95+a;
        const lobes=radius*u*(.953+.042*cos(5*t));
        b.vertex(rx+cos(t)*lobes,top+u*s*(.012+.006*sin(6*t)),rz+sin(t)*lobes,
          tint(col,.681+u*.356),.0027*u,4);
      });
    }
    const flower=/lotus|dwarf/.test(item.id)?'#ffb1b4':'#fff3cb';
    for(let i=0;i<(d?19:8);i++){
      const t=i*.618*TAU;
      b.leaf(x,waterline+s*.009,z,t,s*(.086-i*.003),s*(.032+i*.002),s*.021,flower,0);
    }
    b.blob(x,waterline+s*.062,z,s*.025,s*.022,s*.025,'#f5b64c');
  } else if(shape==='coral' || shape==='fan' || shape==='anemone') {
    const fan=shape==='fan';
    const soft=shape==='anemone';
    const n=soft?(d?39:17):fan?11:9;
    b.kind=2;
    b.blob(x,y+s*.019,z,s*.149,s*.054,s*.126,'#8b6d72',10,1.43);
    b.kind=6;
    const tipShade=lighten(c,white,soft?.265:.194);
    const champagne=/frogspawn|bubble/.test(item.id);
    for(let i=0;i<n;i++){
      const t=i*.618*TAU, lateral=fan?i/(n-1)-.5:cos(t);
      const px=s*lateral*(fan?.467:soft?.145:.164),pz=s*sin(t)*(fan?.057:.15);
      const h=s*(soft?.179:fan?.597:.422)*(.493+.52*rand());
      const r=s*(soft?.012:fan?.014:.023)*(.827+.356*rand());
      const hue=vary();
      const path=[];
      for(let j=0;j<=5;j++){
        const k=j/5;
        const curl=sin(k*PI);
        path.push(V(x+px*(.203+.797*sin(1.55*k))+s*.024*curl*sin(j*1.86+t),
          y+s*.023+h*k,z+pz*(.177+.823*sin(k*1.411))+s*.025*curl*sin(1.35*j+t)));
      }
      if(soft){
        b.stem(path,r*.842,r*.816,hue,tipShade,8,d?8:5,champagne?1.753:1.212,s*.023);
        continue;
      }
      b.stem(path,r*1.115,r*.484,hue,tipShade,7,d?8:5);
      for(let j=1;j<=3;j++){
        const joint=path[j+1],a=t*3+j*2.34,dx=s*.081*cos(a),dz=s*(fan?.027:.079)*sin(a);
        const side=joint.clone().add(V(dx,h*.147,dz));
        const tip=joint.clone().add(V(dx*1.14,h*(.227+rand()*.211),dz*1.18));
        const branch=[joint,side.clone().lerp(joint,.42).add(V(0,-h*.039,0)),side,tip];
        const light=lighten(hue,white,.21);
        b.stem(branch,r*.701,r*.324,hue,light,7,d?6:5);
        if(j!==2&&d){
          const bud=side.clone().add(V(-s*.029,h*.164,dz*.472));
          b.stem([side,bud.clone().lerp(side,.54).add(V(-s*.01,-h*.023,0)),bud],
            r*.388,r*.252,hue,light,7,5);
        }
      }
    }
  } else if(shape==='stem' || shape==='fern') {
    const fern=shape==='fern';
    for(let i=0;i<(d?6:4);i++){
      const a=randAngle();
      const dx=cos(a)*s*.189,dz=sin(a)*s*.154;
      const height=s*(fern?.526:.623)*(.721+.611*rand());
      const steps=8;
      let last=V(x,y,z);
      const stem=[last];
      for(let j=1;j<=steps;j++){
        const k=j/steps;
        const p=V(x+dx*k+s*.016*sin(k*6+a),y+height*k,z+dz*k*k);
        stem.push(p);
        const direction=fern?a+PI/2:j*1.85;
        const r=s*(fern?.12:.091)*(1-k*.29)*(.71+rand()*.57);
        for(let side=0;side<2;side++)
          b.leaf(p.x,p.y,p.z,direction+side*PI,r,s*(.038+.052*rand()),r*(fern?.163:.321),vary(),s*.011);
        last=p;
      }
      b.stem(stem,s*.0051,s*.0032,tint(c,.644),lighten(c,white,.121),6,5);
      b.leaf(last.x,last.y,last.z,a,s*.031,s*.057,s*.013,vary(),s*.006);
    }
  } else if(shape==='moss') {
    if(item.id==='marimo-ball') {
      b.blob(x,y+s*.081,z,s*.086,s*.083,s*.086,c,15,.75);
    } else if(item.id==='mushroom-coral'){
      for(let i=0;i<8;i++) {
        const t=randAngle(),r=rand()*s*.149;
        b.blob(x+r*cos(t),y+s*(.039+.007*i),z+r*sin(t),s*.068,s*.021,s*.058,vary(),9,.77);
      }
    } else {
      for(let i=0;i<(d?73:31);i++){
        const t=randAngle(),r=sqrt(rand())*s*.166;
        const h=s*(low?.032:.056)*(.54+rand()*.91);
        const px=x+cos(t)*r,pz=z+sin(t)*r;
        b.blob(px,y+h*.42,pz,s*.033,h*.76,s*.033,tint(vary(),.64),5,1.8);
        const tip=V(px+.023*s*cos(t),y+h*1.8,pz+.023*s*sin(t));
        b.tube(V(px,y,pz),tip,s*.008,s*.001,vary(),3);
      }
    }
  } else {
    const broad=shape==='broad',kelp=shape==='kelp';
    const blades=broad?16:kelp?17:d?30:19;
    for(let i=0;i<blades;i++) {
      const a=i*2.4+rand()*.7;
      const t=i/blades;
      const r=s*(.053+rand()*.176);
      const h=s*(broad?.549:kelp?.771:low?.167:.537)*(.417+.442*t+rand()*.252);
      const w=s*(broad?.063:kelp?.027:.009)*(.59+.721*rand());
      b.leaf(x+cos(a)*r*(low?.55:.189),y,z+sin(a)*r*(low?.55:.189),
        a,r*(low?.389:1),Math.min(h,(waterline-y)*.962),w,vary(),s*(low?.009:.029),kelp?.246:.103,broad?.37:.23);
    }
  }
}

function hardscape(b,item,x,y,z,s,rand) {
  const c=item.color;
  b.kind=item.shape==='wood'||item.shape==='branch'?3:
    /rock|arch|cave|ruin/.test(item.shape)?2:0;
  const p=(a,h,d)=>V(x+a*s,y+h*s,z+d*s);
  function stone(a,h,d,r,k) {
    const col=tint(c,.71+.62*rand());
    b.blob(x+a*s,y+h*s,z+d*s,s*r,s*k,s*r*.85,col,b.detail?13:8,1.66);
  }
  if (item.shape==='wood' || item.shape==='branch') {
    const trunkRadius=(item.shape==='wood'?.061:.03)*s;
    function branch(from,to,r,n) {
      const mid=from.clone().lerp(to,.47);
      mid.y+=s*.067*(rand()-.4);
      mid.z+=s*.039*(rand()-.4);
      b.tube(from,mid,r,r*.77,c,7);
      b.blob(mid.x,mid.y,mid.z,r*.835,r*.837,r*.895,c,7,.466);
      b.tube(mid,to,r*.79,r*.428,tint(c,.73),7);
      if(n>0)for(let i=0;i<2;i++){
        const next=to.clone().add(V(s*(rand()-.54)*.23,s*(rand()*.127+.025),s*(rand()-.51)*.21));
        branch(i?to:mid,next,r*.492,n-1);
      }
    }
    branch(p(-.121,.016,.01),p(.116,.357,-.038),trunkRadius,2);
    branch(p(.015,.142,-.028),p(-.136,.309,.035),trunkRadius*.56,2);
    for(let i=0;i<6;i++)b.tube(p(-.032,.13,0),p(rand()*.45-.22,0,rand()*.284-.142),trunkRadius*.66,s*.011,c,7);
  } else if(item.shape==='arch' || item.shape==='cave') {
    for(let i=0;i<9;i++){
      const t=i/8*PI;
      stone(.153*cos(t),.209*sin(t)+.016,rand()*.035,.092,.084);
    }
    if(item.shape==='cave') {
      stone(0,.116,-.082,.177,.162);
      b.blob(x,y+s*.069,z+s*.018,s*.093,s*.125,s*.034,'#1e2429',10);
    }
  } else if(item.shape==='ruin' || item.shape==='pagoda') {
    const temple=item.shape==='pagoda';
    b.box(x,y+s*.03,z,s*.38,s*.062,s*.247,c);
    for(let floor=0;floor<(temple?3:1);floor++) {
      const height=temple?.128:.226;
      const l=s*(.395-.064*floor),h=y+s*(.056+floor*height);
      for(let i=0;i<4;i++) {
        const px=x+(i%2?1:-1)*l*.245,pz=z+(i>=2?1:-1)*l*.162;
        b.tube(V(px,h,pz),V(px,h+s*height,pz),s*.028,s*.026,tint(c,1.44),6);
      }
      b.box(x,h+height*s,z,l,s*.028,l*.72,c);
      if(temple){
        for(let j=0;j<4;j++){
          const w=l*(.912-j*.178);
          b.box(x,h+height*s+s*(.015+j*.014),z,w,s*.015,w*.723,tint(c,.639+j*.133));
        }
      } else for(const side of [-1,1]){
        b.box(x,h+height*s-s*.024,z+l*.172*side,l*.764,s*.025,l*.154,tint(c,.883));
      }
    }
  } else if(item.shape==='crystal') {
    for(let i=0;i<8;i++){
      const t=TAU*rand();
      const peak=p(.17*cos(t),.158+.218*rand(),.13*sin(t));
      const mid=p(.13*cos(t),.136,.088*sin(t));
      const col=tint(c,.58+rand());
      b.tube(p(.06*cos(t),0,.036*sin(t)),mid,s*.047,s*.046,col,5);
      b.tube(mid,peak,s*.046,s*.002,lighten(col,white,.29),5);
    }
  } else if(item.shape==='shell') {
    for(let i=0;i<13;i++){
      const a=i/12*PI*.82+.27;
      const tip=p(.168*cos(a),.14*sin(a),-.126*sin(a));
      b.tube(p(0,.012,.052),tip,s*.014,.028*s,tint(c,i%2?.74:1.18),6);
    }
    b.blob(x,y+.067*s,z+.032*s,s*.047,s*.047,s*.047,white);
  } else {
    const layered=/slate|basalt|seiryu|reef/.test(item.id);
    if(layered){
      for(let i=0;i<6;i++)stone(-.033+.012*i,.026+.045*i,-.007*i,.172-.012*i,.072);
      stone(.114,.061,.038,.106,.113);
    }else stone(0,.099,0,.177,.201);
    stone(-.129,.038,.047,.117,.121);
    stone(.153,.028,.017,.071,.078);
    for(let i=0;i<8;i++)stone(rand()*.41-.21,.01,rand()*.24-.11,.021+rand()*.027,.024);
  }
}


export function footprint(ctx,u,v) {
  if(ctx.circular) return [ctx.width*.5*u*sqrt(max(0,1-v*v*.5)),ctx.depth*.5*v*sqrt(max(0,1-u*u*.5))];
  return [ctx.width*.5*u,ctx.depth*(v*.5-(ctx.bow?.088*(1+v)*u*u:0))];
}

function plantScale(model){
  return model.id==='pond'||model.pond ? .85 : min(model.height,model.depth*.96,model.width*.724);
}

// Keep pointer placement, edit handles and the baked scenery in agreement.
export function pieceScale(model,cat) {
  const edge=plantScale(model)*(cat==='decor' ? .483 : .495);
  const bow=model.shape==='bow'||model.bow;
  return {xScale:(model.width-edge)*.5,zScale:(model.depth-edge)*(bow ? .405 : .5)};
}

// Respect each pane, even if a long rotated branch or an oversized rock
// reaches it. Compress the footprint around its pivot so handles stay put.
function fitPiece(ctx,target,start,piece,py) {
  const {width:w,depth:d,height:h,bottom,waterline,bow,circular}=ctx;
  const {x,z,angle,scale,kind,item}=piece;
  const {pos,motion}=target;
  const c=cos(angle),s=sin(angle);
  let reach=1,tall=0;
  for(let j=start;j<pos.length;j+=3){
    const dx=c*pos[j]+s*pos[j+2],dz=c*pos[j+2]-s*pos[j];
    const pad=.00015+1.5*motion[j/3*2];
    const a=w*.5-pad,b=d*.5-pad;
    tall=max(tall,pos[j+1]);
    if(circular){
      const u=x/a,v=z/b,du=dx/a,dv=dz/b;
      if((u+reach*du)**2+(v+reach*dv)**2>1){
        const A=du*du+dv*dv,B=u*du+v*dv,C=1-u*u-v*v;
        if(A>1e-10)reach=max(0,(sqrt(max(0,B*B+A*C))-B)/A);
      }
    }else{
      if(Math.abs(x+dx*reach)>a)reach=(Math.sign(dx)*a-x)/dx;
      if(Math.abs(z+dz*reach)>b)reach=(Math.sign(dz)*b-z)/dz;
      if(bow && z+dz*reach>b-.704*d*((x+dx*reach)/w)**2){
        let lo=0,hi=reach;
        for(let i=0;i<10;i++) {
          const k=(hi+lo)*.5;
          if(z+dz*k>b-.704*d*((x+dx*k)/w)**2)hi=k;
          else lo=k;
        }
        reach=lo;
      }
    }
  }
  const lily=item.shape==='lily';
  const rise=lily?1:min(1,(waterline-h*.008-py)/max(.001,tall));
  const patch=item.shape==='moss' && item.id!=='marimo-ball';
  const root=ctx.floorAt(x,z),low=scale*(kind==='plants'?.234:.173);
  const underside=ctx.sculpted?bottom-py+.0001:-h*.033;
  for(let j=start;j<pos.length;j+=3){
    const dx=pos[j]*=reach,dz=pos[j+2]*=reach;
    let dy=pos[j+1]*rise;
    if(ctx.sculpted && dy<low) {
      // Bury roots and the foot of a stone into the local slope. A hollow
      // beneath a ledge can extend the foot, never lift the entire rock.
      const delta=ctx.floorAt(x+c*dx+s*dz,z+c*dz-s*dx)-root;
      const weight=min(1,1-dy/low);
      if(patch)dy+=delta;
      else if(kind==='plants')dy+=delta*weight;
      else dy+=min(0,delta)*weight**2;
    }
    pos[j+1]=max(underside,dy);
  }
  return {reach,rise,tall:tall*rise};
}

// The swimming simulation keeps only this small query object once the
// scene has been uploaded. Don't retain temporary mesh-builder arrays.
function bedProfile(w,h,d,y,terrain) {
  const sample={};
  const probe=(x,z)=>terrainAt(terrain,2*x/w,2*z/d,sample);
  function floor(x,z,offset=terrain?terrainHeight(terrain,2*x/w,2*z/d):0) {
    const grain=.005*sin(x*48+z*18)*cos(x*11-z*52);
    return y+h*max(.011,.069-.029*z/d+grain+offset);
  }
  return {probe,floor,setTerrain:next=>{terrain=next}};
}

export function scape(ctx,state,items) {
  const {width:w,depth:d,height:h,bottom:y,pond,detail,seed,waterline}=ctx;
  const b=new Batch(detail);
  const scale=plantScale(ctx);
  const rand=randomStream(seed+'soil');
  const soil=items.substrate;
  const sandy=/sand/i.test(soil.group);
  const col=C(soil.color);
  const garden=[];
  for(const kind of ['decor','plants']) {
    const {xScale,zScale}=pieceScale(ctx,kind);
    for(const [i,position] of state[kind].entries()){
      const {id,x,z,angle=0}=position;
      const rock=kind==='decor' && position.rock;
      const item=items[kind].get(id)||(rock?{id:'custom',shape:'rock',name:'Custom stone'}:null);
      if(!item)continue;
      const size=max(.45,min(1.5,position.size??1));
      garden.push({item,kind,i,xScale,zScale,x:x*xScale,z:z*zScale,angle,rock,scale:scale*size});
    }
  }
  const {probe,floor,setTerrain}=bedProfile(w,h,d,y,state.terrain);
  // Landscape pigments stain the sand down into the banks. Their coverage
  // stays light enough for planting except in exposed channels.
  const hasStain=t=>t?.preset && t.clean!=='p';
  let stained=hasStain(state.terrain);
  const pigment=mix=>stained?1-(1-mix)**4:mix;
  const palette=new Map(),tone=C();
  function paint(color){
    let hue=palette.get(color);
    if(!hue) {
      if(palette.size>=8192)palette.clear();
      palette.set(color,hue=C(color));
    }
    return hue;
  }
  ctx.floorAt=floor;
  ctx.sculpted=!!state.terrain || ctx.terrainEdit;
  ctx.paintedAt=(x,z)=>probe(x,z).mix;
  const plant=items.plants.get(state.cover?.id);
  const cover=plant?groundCover(ctx,state.cover,plant,garden,scale,floor,footprint):null;
  const live=ctx.terrainEdit?[]:null;
  const full=detail||live;
  const nx=ctx.sculpted?(full?96:48):detail?38:18;
  const nz=ctx.sculpted?(full?64:32):detail?38:18;
  // A fixed topology lets the brush refit the existing floor in place. The
  // profile around the pane shares its top samples with the surface grid.
  function surface(x,z,shade,edge,g,i){
    const {color,mix,height}=probe(x,z);
    const py=edge===2?(pond?waterline:y):floor(x,z,height);
    if(g)tone.copy(live[i].base);
    else {
      tone.copy(!edge && cover ? cover.soil(col,x,z) : col);
      live?.push({x,z,shade,edge,base:tone.clone()});
    }
    if(color)tone.lerp(paint(color),pigment(mix)*(edge===2?.29:1));
    tone.multiplyScalar(shade);
    if(g) {
      g.attributes.position.setY(i,py);
      g.attributes.color.setXYZ(i,tone.r,tone.g,tone.b);
    }else{
      b.vertex(x,py,z,tone,0,1);
    }
  }
  b.grid(nx,nz,(u,v)=>{
    const [x,z]=footprint(ctx,2*u-1,2*v-1);
    let shade=.9+rand()*.18;
    if(!ctx.arrange)for(const item of garden) {
      const s=item.scale;
      const dist=((x-item.x)**2+(z-item.z)**2)/(s*s);
      const shadow=((x-item.x-s*.037)**2+(z-item.z+s*.031)**2)/(s*s);
      shade=min(shade,.104+dist*7,.393+shadow*3.3);
    }
    const edge=pow(max(Math.abs(2*u-1),Math.abs(2*v-1)),12);
    surface(x,z,shade*(1-.27*edge),0);
  });
  for(let k=0;k<4;k++) {
    b.grid(k%2?nz:nx,1,(t,v)=>{
      const [x,z]=footprint(ctx,...[[2*t-1,1],[1,1-2*t],[1-2*t,-1],[-1,2*t-1]][k]);
      surface(x,z,.422+v*.29,pond===!!v?2:1);
    });
  }
  const gravelCount=live?0:(detail?1:.4)*(pond?524:sandy?121:318);
  for(let i=0;i<gravelCount;i++) {
    const [u,v]=footprint(ctx,rand()*1.92-.96,rand()*1.92-.96);
    const radius=(.45+rand()*.84)*scale*(sandy?.011:.022);
    // Pull the pebble's entire profile behind the pane. The square-to-disk
    // projection packs stones particularly close to a cylinder's corners.
    const pad=radius*1.25;
    const x=u*(1-2*pad/w),z=v*(1-2*pad/d);
    const {color,mix,height}=probe(x,z);
    const r=radius*(1-.34*mix);
    tone.copy(col);
    if(color)tone.lerp(paint(color),pigment(mix));
    const hue=rand()>.87?lighten(tone,white,.14):tint(tone,.36+rand()*.97);
    const py=floor(x,z,height);
    b.blob(x,py,z,r,min(py-y-.0001,r*.59),r*.781,hue,5,.81);
  }
  if(!live)cover?.append(b);
  for(const piece of garden) {
    const {item,kind,i,xScale,zScale,x,z,angle,rock,scale:s}=piece;
    const random=randomStream(seed+'-'+item.id+'-'+i);
    const py=floor(x,z)-s*.008;
    const target=ctx.arrange?new Batch(detail):b;
    // Build each object around a stable local origin. In particular, rock
    // contours are seeded from their local coordinates, not the tank location.
    const start=target.pos.length,firstStem=target.joinNormals.length;
    if(kind==='plants')vegetation(target,item,0,0,0,s,waterline-py,random);
    else if(rock)drawCustomRock(target,0,0,0,s,rock);
    else hardscape(target,item,0,0,0,s,random);
    const {tall,rise,reach}=fitPiece(ctx,target,start,piece,py);
    if(kind==='decor' && (rock || !/wood|branch/.test(item.shape))){
      const bounds=rock?rockBounds(rock):null;
      const top=py+(bounds?min(tall,bounds.height*s*rise):tall);
      ctx.obstacles.push({x,z,top,radius:(bounds?.radius??.232)*s*reach});
    }
    // Keep the standard scene batched. In the overhead editor each object
    // instead has a movable pivot exactly at its substrate coordinates.
    if(ctx.arrange){
      const geometry=target.geometry();
      const mesh=new THREE.Mesh(geometry,ctx.gardenStyle);
      mesh.position.set(x,py,z);
      mesh.rotation.y=angle;
      mesh.name=item.name;
      if(live)Object.assign(piece,{mesh,py,tall});
      ctx.pieces.push({cat:kind,i,mesh,xScale,zScale});
    }else{
      const c=cos(angle),s=sin(angle);
      for(let j=start;j<b.pos.length;j+=3){
        const dx=b.pos[j],dz=b.pos[j+2];
        b.pos[j]=x+c*dx+s*dz;
        b.pos[j+1]+=py;
        b.pos[j+2]=z-s*dx+c*dz;
      }
      if(angle)for(let j=firstStem;j<b.joinNormals.length;j++)
        b.joinNormals[j].axis.applyAxisAngle(up,angle);
    }
  }
  if(pond) {
    const rand=randomStream(seed+'-pond-rim');
    b.kind=2;
    const stones=['#756956','#ada190','#b5aa95','#9c8778','#83796d','#9c9483'];
    for(let i=0;i<52;i++){
      const t=i*TAU/52,x=w*.501*cos(t),z=d*.501*sin(t),r=.124+rand()*.139;
      const hue=stones[Math.floor(rand()*stones.length)];
      b.blob(x,-.013,z,r*1.1,r*(.43+.42*rand()),r,hue,detail?10:7,1.52);
      if(z<.54 && i%4===1){
        for(let j=0;j<15;j++) {
          b.leaf(x*1.057,.034,z*1.057,j*2.39,rand()*.201,.16+rand()*.397,.022,
            tint('#7e9d48',.48+rand()),.026);
        }
      }
    }
  }
  const geometry=b.geometry();
  if(live){
    for(const key of ['position','color','normal'])
      geometry.attributes[key].setUsage(THREE.DynamicDrawUsage);
    ctx.updateTerrain=next=>{
      setTerrain(next);
      stained=hasStain(next);
      for(let i=0;i<live.length;i++) {
        const {x,z,shade,edge}=live[i];
        surface(x,z,shade,edge,geometry,i);
      }
      geometry.attributes.position.needsUpdate=true;
      geometry.attributes.color.needsUpdate=true;
      geometry.computeVertexNormals();
      geometry.boundingSphere=geometry.boundingBox=null;
      for(const {mesh,x,z,scale,tall,py,item} of garden) {
        const base=floor(x,z)-scale*.008;
        mesh.position.y=base;
        mesh.scale.y=item.shape==='lily'?(waterline-base)/(waterline-py):
          min(1,(waterline-h*.008-base)/max(.001,tall));
      }
    };
  }
  return geometry;
}

