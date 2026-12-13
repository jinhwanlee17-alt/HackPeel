import * as THREE from 'three';
import { airCurtain,clearAir } from './bubble-trails.js';
import {fish,tanks,plants,decor,substrates,filters,lights} from './catalog.js';
import {Batch,footprint,scape} from './aquascape.js';
import {gardenMaterial,waterMaterial,acquireGrain,releaseGrain,footprintShadow,swimShadows} from './aquarium-materials.js';
import {createShoal,randomStream,spaceShoals} from './shoal.js';
export {fishPortrait} from './shoal.js';

const index=a=>new Map(a.map(item=>[item.id,item]));
const fishById=index(fish),plantById=index(plants),decorById=index(decor);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const {min,max,cos,sin,PI}=Math;
const TAU=PI*2;

function perimeter(ctx,side,t) {
  if(ctx.circular) {
    const a=(side+t)*PI*.5;
    return [.5*ctx.width*cos(a),.5*ctx.depth*sin(a)];
  }
  // Outward normals. Back faces receive the deep-water gradient.
  return footprint(ctx,...[[1-2*t,1],[-1,1-2*t],[2*t-1,-1],[1,2*t-1]][side]);
}

function hardware(ctx,{filter,light}) {
  const {width:w,height:h,depth:d,detail,circular,pond}=ctx;
  const b=new Batch(detail);
  const black='#102126',charcoal='#243841',silver='#98abad',alloy='#52686f';
  const s=min(h,d,w*.8);
  const emitter=V(w*(circular?.232:.377),h*.82,d*(circular?-.264:-.357));
  if (!pond) {
    const edgeCount=circular?18:ctx.bow?14:1;
    const trim=new THREE.Color(black),sheen=new THREE.Color('#417479');
    const bands=[[0,h*.007,trim],[h*.007,h*.011,sheen],[h*.011,h*.032,trim],[h*.032,h*.035,sheen]];
    if(!ctx.terrainEdit)bands.push([h*.989,h,trim],[h*.985,h*.989,sheen]);
    for(let side=0;side<4;side++){
      for(const [y1,y2,col] of bands) {
        b.grid(edgeCount,1,(u,v)=>{
          const [x,z]=perimeter(ctx,side,u);
          b.vertex(x*1.003,v?y2:y1,z*1.003,col);
        });
      }
      if(ctx.terrainEdit)continue;
      b.grid(edgeCount,1,(u,v)=>{
        const [x,z]=perimeter(ctx,side,u);
        b.vertex(x*(1.003-.026*v),h,z*(1.003-.026*v),trim);
      });
      if(!circular) {
        const [x,z]=perimeter(ctx,side,0);
        b.tube(V(x,.033*h,z),V(x,.995*h,z),.0041*s,.0041*s,'#83b9bf',7);
      }
    }
    const rings=circular||ctx.bow?18:1;
    b.grid(rings,rings,(u,v)=>{
      const [x,z]=footprint(ctx,2*u-1,2*v-1);
      b.vertex(x,.001*h,z,trim);
    });
  } else {
    emitter.set(.84,-.46,.1);
  }
  if(filter && !ctx.terrainEdit) {
    const x=emitter.x,z=emitter.z;
    const col=filter.color;
    const shell=filter.shape;
    const tube=(y1,y2,r,c)=>b.tube(V(x,y1,z),V(x,y2,z),r*s,r*s,c,12);
    if(pond) {
      tube(-.77*h,emitter.y,.094,col);
      tube(emitter.y,emitter.y+.012,.049,charcoal);
    } else if(shell==='sponge') {
      tube(.053*h,.355*h,.078,black);
      for(let j=0;j<8;j++)tube((.102+.033*j)*h,(.125+.033*j)*h,.095,col);
      tube(.09*h,.68*h,.024,silver);
      tube(.351*h,.369*h,.047,alloy);
      tube(.651*h,.682*h,.029,black);
      emitter.y=.68*h;
    } else {
      const canister=shell==='canister'||shell==='sump';
      const inlet=shell==='internal'?.49:.676;
      const back=circular?-.433*d:-.5*d;
      const attached=shell==='hang';
      const body=new THREE.Color(col).multiplyScalar(.57);
      b.box(x,h*(inlet+.937)*.5,z,s*.13,h*(.937-inlet),s*.128,body);
      b.box(x,h*.944,z,s*.135,h*.017,s*.133,black);
      for(const y of [inlet+.009,.777,.916]){
        b.box(x,h*y,z,s*.133,h*.009,s*.131,charcoal);
      }
      for(const y of [inlet+.05,.864]){
        b.tube(V(x,y*h,z),V(x,y*h,back),.022*s,.026*s,charcoal);
        b.tube(V(x,y*h,back+.019*s),V(x,y*h,back+.002*s),.038*s,.048*s,black,12);
      }
      const cableX=x-.034*s;
      b.tube(V(cableX,.942*h,z),V(cableX,.997*h,back+.014*s),.005*s,.005*s,black,5);
      b.box(cableX,.99*h,back+.006*s,.031*s,.022*h,.029*s,charcoal);
      tube(.322*h,inlet*h,.021,charcoal);
      tube(.311*h,.372*h,.026,black);
      for(let j=0;j<8;j++) {
        const y=(.317+.014*j)*h;
        if(canister || inlet>.5 || j<5)tube(y,y+.006*h,.029,alloy);
        if(!canister&&!attached)for(const side of [-1,1]){
          b.box(x,y+.208*h,z+side*s*.065,s*.102,h*.008,.004*s,black);
          b.box(x+side*s*.065,y+.208*h,z,s*.004,h*.008,.103*s,black);
        }
      }
      b.tube(V(x,h*.843,z+s*.061),V(x,h*.843,z+s*.123),s*.045,s*.034,alloy,16);
      b.tube(V(x,h*.843,z+s*.123),V(x,h*.843,z+s*.13),s*.035,s*.035,black,16);
      b.tube(V(x,h*.843,z+s*.13),V(x,h*.843,z+s*.131),s*.022,s*.022,'#020a0e',12);
      emitter.z+=s*.135;
      emitter.y=h*.853;
      b.box(x,h*.904,z+s*.068,s*.027,s*.008,s*.004,'#97ffc8');
      if(shell==='hang') {
        b.box(x,.977*h,z,s*.188,h*.064,s*.183,charcoal);
        b.box(x,1.014*h,z,s*.178,h*.011,s*.17,silver);
      }
    }
  }
  if(light && !ctx.arrange) {
    const col=ctx.uniforms.uLamp.value.clone().multiplyScalar(2.57);
    if(pond) {
      for(let i=0;i<5;i++){
        const t=i*TAU/5+.67;
        const x=cos(t)*w*.427,z=sin(t)*d*.427;
        b.tube(V(x,-.14,z),V(x,-.11,z),.057,.047,charcoal);
        b.kind=9;
        b.blob(x,-.101,z,.045,.019,.045,col);
        b.kind=0;
      }
    } else {
      const arm=light.shape!=='bar';
      const lampY=h*(light.shape==='pendant'?1.137:arm?1.085:1.039);
      const x=light.shape==='clip'?-.186*w:0;
      if (arm) {
        const back=circular?-Math.sqrt(Math.max(0,.25*d*d-x*x)):-d*.497;
        b.tube(V(x,.94*h,back),V(x,lampY,back),s*.012,s*.012,charcoal,10);
        b.tube(V(x,lampY,back),V(x,lampY,0),s*.012,s*.012,charcoal,10);
        b.blob(x,lampY,back,s*.017,s*.017,s*.017,alloy,10);
        b.box(x,h,back,s*.071,s*.06,s*.057,black);
        b.box(x,h+.032*s,back,s*.069,s*.007,s*.055,alloy);
      } else {
        for (const sign of [-1,1]){
          b.box(w*.456*sign,h*1.013,0,w*.104,h*.024,s*.083,charcoal);
          b.box(w*.495*sign,h,0,s*.028,h*.036,s*.14,black);
          b.box(w*.431*sign,h*1.024,0,s*.028,h*.025,s*.117,alloy);
        }
      }
      if(light.shape==='spot' || light.shape==='pendant') {
        b.tube(V(x,lampY-.041*s,0),V(x,lampY+.024*s,0),s*.126,s*.055,black,28);
        b.tube(V(x,lampY+.021*s,0),V(x,lampY+.038*s,0),s*.048,s*.041,alloy,18);
        b.tube(V(x,lampY-.051*s,0),V(x,lampY-.041*s,0),s*.127,s*.126,'#ac9361',28);
        b.kind=9;
        b.tube(V(x,lampY-.055*s,0),V(x,lampY-.051*s,0),s*.101,s*.101,col,28);
        b.blob(x,lampY-.053*s,0,s*.085,s*.019,s*.085,col,15);
      } else {
        const span=w*(arm?.39:.915);
        b.box(x,lampY,0,span,s*.042,s*.121,charcoal);
        b.kind=9;
        b.box(x,lampY-s*.024,0,span*.939,s*.013,s*.102,col);
        b.kind=0;
        b.box(x,lampY,s*.061,span*.967,s*.008,s*.0012,silver);
        for(let j=-2;j<=2;j++)
          b.box(x,lampY+s*.022,j*s*.018,span*.96,s*.006,s*.006,alloy);
        b.kind=9;
        for(let j=0;j<13;j++)
          b.box(x+span*.066*(j-6),lampY-s*.03,0,s*.021,s*.013,s*.071,col);
      }
    }
  }
  return {geometry:b.geometry(),emitter};
}


function waterMeshes(ctx) {
  const {width:w,height:h,depth:d,waterline,pond,uniforms,circular,bow}=ctx;
  const pane=new Batch(false);
  const white=new THREE.Color(0xffffff);
  if(!pond)for(let side=0;side<4;side++) {
    pane.grid(circular?18:bow?14:1,1,(u,v)=>{
      const [x,z]=perimeter(ctx,side,u);
      pane.vertex(x,v*h,z,white);
    });
  }
  const res=pond?30:circular?19:11;
  const surface=new Batch(false);
  surface.grid(res,res,(u,v)=>{
    const [x,z]=footprint(ctx,2*u-1,2*v-1);
    surface.vertex(x,waterline,z,white);
  });
  const water=new THREE.Mesh(surface.geometry(),waterMaterial(ctx,true));
  water.renderOrder=4;
  if(pond)return [water];
  const glass=new THREE.Mesh(pane.geometry(),waterMaterial(ctx,false));
  const inner=new THREE.Mesh(glass.geometry,waterMaterial(ctx,false));
  glass.material.side=THREE.FrontSide;
  inner.material.side=THREE.BackSide;
  glass.renderOrder=3;
  return [inner,glass,water];
}


function bubbles(ctx,emitter) {
  const {width:w,height:h,depth:d,detail,waterline,seed,bottom}=ctx;
  const n=detail?74:34;
  const rand=randomStream(seed+'bubbles');
  const centers=[],uv=[],phases=[],indices=[];
  for(let i=0;i<n;i++){
    const air=i<n*.41;
    const x=air?emitter.x+(rand()-.5)*h*.074:(rand()-.5)*w*.68;
    const y=air?emitter.y:bottom+h*.117;
    const z=air?emitter.z+(rand()-.5)*h*.053:(rand()-.5)*d*.671;
    const size=(air?.011:.0032)*(.37+rand()*.936)*h;
    const phase=rand(),velocity=(.58+rand())*(air?1.1:.067);
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      centers.push(x,y,z);uv.push(u,v);phases.push(phase,velocity,size);
    }
    const k=i*4;
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(centers,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('phase',new THREE.Float32BufferAttribute(phases,3));
  g.setIndex(indices);
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{uTime:ctx.clock,uLine:{value:waterline},uHeight:{value:h}},
    vertexShader:`
      uniform float uTime,uLine,uHeight;
      attribute vec3 phase;
      varying vec2 point;
      varying float glow;
      void main(){
        float t=fract(phase.x+uTime*phase.y);
        vec3 p=position;
        p.y=mix(p.y,uLine,t);
        p.x+=sin(t*8.+phase.x*20.)*uHeight*.016;
        point=uv;
        glow=sin(t*3.14159);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mv.xy+=uv*phase.z;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 point;
      varying float glow;
      void main(){
        float r=length(point);
        float opacity=(.159+pow(r,3.)*.762)*(1.-smoothstep(.767,.974,r));
        opacity+=.91*(1.-smoothstep(.057,.338,length(point-vec2(-.33,.42))));
        gl_FragColor=vec4(.768,.968,1.,opacity*glow);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(g,mat);
  mesh.renderOrder=5;
  return mesh;
}

export function createAquarium(state,{pond=state.tank==='pond',detail=true,seed=1,environment=null,arrange=false,terrainEdit=false,airEdit=false}={}) {
  if(terrainEdit)arrange=true;
  const tank=tanks.find(t=>t.id===(pond?'pond':state.tank))||tanks[0];
  const {width,height,depth,shape}=tank;
  const light=lights.find(i=>i.id===state.light);
  const items={
    plants:plantById,decor:decorById,
    substrate:substrates.find(i=>i.id===state.substrate)||substrates[0],
    filter:filters.find(i=>i.id===state.filter),light
  };
  const bottom=pond?-height:0;
  const waterline=pond?.002:height*.948;
  const clock={value:0};
  const uniforms={
    uHasCube:{value:environment?1:0},uEnvironment:{value:environment},
    uGrain:{value:acquireGrain()},uSalt:{value:state.water==='salt'?1:0},
    uTankInverse:{value:new THREE.Matrix4()},
    uLampPos:{value:V(light?.shape==='clip'?-.186*width:0,light?.shape==='bar'?.423:1,0)},
    uTime:clock,uHeight:{value:height},uLine:{value:waterline},uPond:{value:pond?1:0},
    uSize:{value:V(width,height,depth)},
    uBoost:{value:(light?.intensity??1)*.386*(state.mood?.glow??1)},
    uLamp:{value:new THREE.Color(state.mood?.lamp||light?.color||'#e8ffff')},
    uTint:{value:new THREE.Color(state.mood?.tint||(pond?'#28675d':state.water==='salt'?'#066bad':'#087579'))}
  };
  const pieces=[];
  const ctx={width,height,depth,bottom,waterline,clock,uniforms,pond,detail,seed,pieces,arrange,terrainEdit,
    circular:shape==='cylinder',bow:shape==='bow',obstacles:[]};
  const group=new THREE.Group();
  group.name=tank.name;
  const frame=hardware(ctx,items);
  const equipment=new THREE.Mesh(frame.geometry,new THREE.MeshPhongMaterial({
    vertexColors:true,side:THREE.DoubleSide,specular:0x495b5b,shininess:51
  }));
  equipment.material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{uLamp:uniforms.uLamp,uBoost:uniforms.uBoost});
    shader.vertexShader='attribute vec2 current; varying float vDiode;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDiode=current.y;');
    shader.fragmentShader='uniform vec3 uLamp; uniform float uBoost; varying float vDiode;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',
        'if(vDiode>8.5)outgoingLight=uLamp*(.416+uBoost*1.491);\n#include <opaque_fragment>');
  };
  equipment.castShadow=equipment.receiveShadow=true;
  group.add(equipment);
  if(!pond)group.add(footprintShadow(ctx));
  const detailedGarden=detail && (state.plants.length+state.decor.length<=28);
  const gardenStyle=gardenMaterial(ctx);
  const garden={...ctx,gardenStyle,detail:detailedGarden};
  const bed=new THREE.Mesh(scape(garden,state,items),gardenStyle);
  ctx.floorAt=garden.floorAt;
  ctx.sculpted=!!state.terrain||terrainEdit;
  bed.name='Substrate';
  group.add(bed,...waterMeshes(ctx));
  if(arrange) {
    for(const {mesh} of pieces)group.add(mesh);
    const positionGarden=()=>uniforms.uTankInverse.value.copy(group.matrixWorld).invert();
    bed.onBeforeRender=positionGarden;
    for(const {mesh} of pieces)mesh.onBeforeRender=positionGarden;
  }
  if(items.filter && !arrange)group.add(bubbles(ctx,frame.emitter));
  const curtain=(airEdit || (!arrange && state.air?.points?.length))?
    airCurtain(ctx,tank,state.air||clearAir,airEdit):null;
  if(curtain)group.add(curtain.mesh);
  const shoals=[];
  const bySpecies=new Map();
  const swimmers=[];
  const detailedFish=detail && Object.values(state.fish).reduce((a,b)=>a+b,0)<=64;
  for(const [id,count] of Object.entries(terrainEdit?{}:state.fish)){
    const species=fishById.get(id);
    if(!species || count<=0)continue;
    const school=createShoal(species,count,{...ctx,detail:detailedFish});
    shoals.push(school);
    bySpecies.set(id,school);
    swimmers.push(...school.swimmers);
    group.add(school.mesh);
  }
  const shadows=detail && !arrange && swimmers.length ? swimShadows(ctx,swimmers):null;
  if(shadows)group.add(shadows.mesh);
  let last=-2;
  function update(seconds) {
    if(!group.visible || (!detail && seconds>=last && seconds-last<1/30))return;
    const dt=seconds-last;
    last=seconds;
    clock.value=seconds;
    for(const s of shoals)s.update(seconds);
    spaceShoals(swimmers,ctx,dt);
    for(const s of shoals)s.draw();
    shadows?.update();
  }
  update(0);
  function subject(id,index,out,side){
    const fish=bySpecies.get(id)?.swimmers[index];
    if(!fish)return 0;
    out.copy(fish.position);
    side?.set(Math.sin(fish.heading),0,Math.cos(fish.heading));
    return fish.scale;
  }
  let disposed=false;
  function dispose() {
    if(disposed)return;
    disposed=true;
    releaseGrain();
    group.removeFromParent();
    const materials=new Set(),geometries=new Set(),maps=new Set();
    group.traverse(child=>{
      if(!child.isMesh)return;
      if(child.isInstancedMesh)child.dispose();
      geometries.add(child.geometry);
      for(const m of [child.material].flat()){
        materials.add(m);
        if(m.map)maps.add(m.map);
      }
    });
    for(const asset of [...geometries,...materials,...maps])asset.dispose();
  }
  return {group,update,dispose,pieces,subject,uniforms,setAir:curtain?.set,
    floorAt:garden.floorAt,updateTerrain:garden.updateTerrain};
}

