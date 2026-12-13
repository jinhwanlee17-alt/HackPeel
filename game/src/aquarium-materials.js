import * as THREE from 'three';
import { randomStream } from './aquatic-rng.js';

// The same small, seamless noise tile is shared by all aquariums. Its channels
// represent mineral grains, roughness at two scales and a broad mottled stain.
let grain,tile,references=0;
function makeTile(){
  const side=256,bytes=new Uint8Array(side*side*4),rand=randomStream('riverbed');
  for(let band=0;band<4;band++){
    const n=[256,87,31,8][band];
    const field=Float32Array.from({length:n*n},rand);
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const x=i/side*n,y=j/side*n,ix=Math.floor(x),iy=Math.floor(y);
      const a=iy*n,b=((iy+1)%n)*n,k=(ix+1)%n;
      const u=x-ix,v=y-iy;
      const top=field[a+ix]*(1-u)+field[a+k]*u;
      const base=field[b+ix]*(1-u)+field[b+k]*u;
      bytes[4*(j*side+i)+band]=Math.round(255*(top*(1-v)+base*v));
    }
  }
  return bytes;
}
export function acquireGrain(){
  references++;
  if(grain)return grain;
  tile??=makeTile();
  grain=new THREE.DataTexture(tile,256,256,THREE.RGBAFormat);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.magFilter=THREE.LinearFilter;
  grain.minFilter=THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;
  grain.needsUpdate=true;
  return grain;
}
export function releaseGrain(){
  if(!--references){grain.dispose();grain=null}
}

const optics=`
  uniform float uTime,uHeight,uLine,uBoost,uPond,uHasCube,uSalt;
  uniform vec3 uLamp,uSize,uTint,uLampPos;
  uniform sampler2D uGrain;
  uniform samplerCube uEnvironment;

  float waveCrease(vec2 p,float t){
    vec2 q=p+.73*sin(p.yx*.87+vec2(t*.39,-t*.281));
    q+=.39*sin(vec2(1.59,1.7)*q.yx+t*.46+sin(q*.46));
    float s=abs(sin(q.x+t*.44)+cos(q.y-t*.313));
    return pow(max(0.,1.-s*.811),4.);
  }

  float caustic(vec2 q){
    float a=waveCrease(q*18.,uTime);
    float b=waveCrease(q.yx*vec2(23.,-24.)+9.,uTime*.925);
    return min(1.,min(a,b)*1.58+a*.384+b*.32);
  }

  vec3 reflectedRoom(vec3 lightDir){
    vec3 worldDir=(vec4(lightDir,0.)*viewMatrix).xyz;
    vec3 sky=mix(vec3(.045,.097,.138),vec3(.64,.77,.887),smoothstep(-.19,.47,worldDir.y));
    vec3 room=textureCube(uEnvironment,worldDir).rgb;
    return mix(sky,room,.86*uHasCube);
  }

  float beam(vec3 point){
    vec3 ray=(point-vec3(uLampPos.x,uLine,uLampPos.z))/uSize;
    ray.x*=uLampPos.y;
    float r=length(ray.xz);
    return 1.-smoothstep(.025,.241+abs(ray.y)*.472,r);
  }
`;

export function gardenMaterial(ctx) {
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  if(ctx.arrange)m.defines={ARRANGE:1};
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,ctx.uniforms);
    shader.vertexShader=`
      uniform float uTime;
      uniform mat4 uTankInverse;
      attribute vec2 current;
      varying float vSurface;
      varying vec2 vBlade;
      varying vec3 vPoint;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float pulse=uTime*.94+position.y*10.1+position.x*5.;
      transformed.x += current.x*(sin(pulse)+.266*sin(uTime*1.79+position.z*15.));
      transformed.z += current.x*.72*cos(uTime*.81+position.z*12.);
      vPoint=position;
      #ifdef ARRANGE
        vPoint=(uTankInverse*modelMatrix*vec4(position,1.)).xyz;
      #endif
      vSurface=current.y;
      vBlade=uv;
    `);
    shader.fragmentShader=optics+`
      varying float vSurface;
      varying vec2 vBlade;
      varying vec3 vPoint;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 p=vPoint/uHeight;
      vec2 q=p.xz+p.y*vec2(.542,-.869);
      vec4 g=texture2D(uGrain,q*1.761);
      vec4 mineral=texture2D(uGrain,q*.814+g.a*.022);
      float d=clamp((uLine-vPoint.y)/uHeight,0.,1.);
      float caustics=caustic(p.xz+vec2(.36,-.27)*p.y);
      float water=smoothstep(.002,.137,d);
      float raised=smoothstep(.064,.275,p.y)+uPond;
      float s=vSurface;
      vec3 tint=diffuseColor.rgb;
      float detail=1.;
      float gloss=0.;
      vec3 facet=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      float contour=clamp(dot(facet,normal),.0,1.);
      if(s>.5 && s<1.5){
        // Coarse inclusions and individual dark quartz in the sand.
        detail=.713+.57*g.r+.24*(g.g-.5)+.26*(mineral.a-.5);
        detail*=.68+.32*smoothstep(.018,.148,g.r);
        vec3 slope=(vec4(normal,0.)*viewMatrix).xyz;
        float steep=1.-abs(slope.y);
        float sideLight=dot(slope,vec3(-.47,.751,.439));
        float band=sin(p.y*133.+mineral.a*2.9+g.b*1.7);
        detail*=clamp(.631+.491*sideLight,.411,1.17)+steep*band*.106;
        tint*=mix(vec3(.92,.94,1.),vec3(1.,.953,.858),g.b);
        gloss=pow(g.g,12.)*.065;
      } else if(s>1.5 && s<2.5){
        // Fractured sedimentary strata wrap around the entire stone.
        float strata=abs(sin((p.x*.73+p.y*1.912+p.z*.64)*32.+mineral.a*4.68+g.b*1.51));
        float vein=1.-smoothstep(.028,.175,strata);
        float seam=smoothstep(.14,.536,g.b+.253*mineral.g);
        detail=(.51+.291*g.g+.284*mineral.b+.309*mineral.a+.148*g.r);
        detail*=.581+.32*seam+.17*contour;
        detail+=.329*vein*mineral.g;
        tint*=mix(vec3(.584,.649,.574),vec3(1.23,1.082,.99),mineral.a);
        gloss=.042*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      } else if(s>2.5 && s<3.5){
        float bark=texture2D(uGrain,vec2(vBlade.x*.123,vBlade.y*.97)+g.a*.037).b;
        detail=.43+.586*bark+.61*g.g-.12*g.a;
        tint*=mix(vec3(.73,.76,.71),vec3(1.27,1.08,.92),bark);
      } else if(s>3.5 && s<4.5){
        float edge=abs(vBlade.y*2.-1.);
        float vein=1.-smoothstep(.013,.053,edge);
        float rib=vBlade.x-.121*edge-.036*edge*edge+.008*g.a;
        float side=abs(sin(rib*48.));
        float branch=1.-smoothstep(.016,.196,side);
        float fine=abs(sin((rib-.016*edge)*136.));
        float thin=1.-smoothstep(.0,.235,fine);
        float sharpness=1.-smoothstep(.028,.071,fwidth(rib));
        float distal=smoothstep(.722,1.,edge);
        detail=.706+.32*g.a+.147*g.g+.062*g.b;
        detail+=(.378*vein+.202*branch+.088*thin)*sharpness;
        detail*=1.-edge*.189+.113*distal;
        tint*=mix(vec3(.638,.813,.913),vec3(1.399,1.116,.788),mineral.a);
        gloss=(.029*vein+.007*branch)*sharpness+.011*distal;
      } else if(s>4.5 && s<5.5){
        detail=.402+.524*g.r+.519*g.g+.219*mineral.a;
      } else if(s>6.5){
        // Stagger the individual corallites around each branch. Tiny surface
        // details blend out before the spacing drops below a screen pixel.
        vec2 grid=vBlade*vec2(s<7.5?26.:12.,7.);
        grid+=(g.ab-.5)*.378;
        float crisp=1.-smoothstep(.174,.77,length(fwidth(grid)));
        grid.y+=mod(floor(grid.x),2.)*.5;
        vec2 polyp=fract(grid)-.5;
        float r=length(polyp);
        float opening=1.-smoothstep(.026,.164,r);
        float collar=1.-smoothstep(.018,.132,abs(r-.229));
        float tips=smoothstep(.699,1.,vBlade.x);
        float pattern=(collar*.181-opening*.377)*crisp;
        float spot=texture2D(uGrain,vBlade*vec2(.764,.238)+mineral.a*.014).g;
        float velvet=s<7.5?1.:.41;
        detail=.653+.38*spot+.248*g.b+.176*mineral.a+pattern*velvet;
        detail+=.163*tips;
        tint*=mix(vec3(.763,.856,.924),vec3(1.213,1.054,1.153),g.a);
        gloss=.021*collar*crisp+.037*tips;
      } else if(s>5.5){
        detail=.697+g.g*.393+mineral.a*.157;
      }
      float b=beam(vPoint);
      float ao=mix(.415,1.,min(1.,raised));
      if(s>.5 && s<1.5)ao=1.;
      float light=.128+uBoost*(.207+.36*b);
      vec3 lit=.56*outgoingLight+tint*(.114+light*uLamp);
      if(s>6.5 || (s>3.5 && s<4.5)){
        vec3 ray=normalize(mat3(viewMatrix)*vec3(-.29,.92,.374));
        float diffuse=max(.0,dot(normal,ray));
        float reflected=pow(max(0.,dot(normal,normalize(ray+normalize(vViewPosition)))),24.);
        lit*=.748+.369*diffuse;
        gloss+=reflected*(s>6.5?.143:.058);
      }
      vec3 blue=mix(vec3(.74,.957,.938),vec3(.70,.90,1.06),uSalt);
      outgoingLight=lit*mix(vec3(1.),blue,water)*ao*detail;
      outgoingLight+=vec3(gloss)*.71;
      outgoingLight+=(.024+outgoingLight)*caustics*water*(.14+.46*uBoost)*(.34+.66*b);
      outgoingLight=mix(outgoingLight,vec3(.007,.056,.053),d*uPond*.737);
      #include <opaque_fragment>
    `);
  };
  return m;
}

export function waterMaterial(ctx,isTop) {
  const shared=`
    varying vec3 vLocal,vEye,vNormal,vLocalEye;
  `;
  const vertexShader=shared+`
    uniform float uTime,uHeight;
    void main() {
      vLocal=position;
      vec3 pos=position;
      #ifdef SURFACE
        pos.y+=.0023*uHeight*sin(pos.x*29./uHeight+uTime*1.4)*cos(pos.z*33./uHeight+uTime*.989);
      #endif
      vec4 mvPosition=modelViewMatrix*vec4(pos,1.);
      vEye=-mvPosition.xyz;
      vNormal=normalize(normalMatrix*normal);
      vLocalEye=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz-position;
      gl_Position=projectionMatrix*mvPosition;
    }
  `;
  const water=`
    vec2 q=vLocal.xz/uHeight;
    float pattern=caustic(q);
    vec2 drift=vec2(.016,-.013)*uTime;
    vec2 ripple=texture2D(uGrain,q*.448+drift).ba+texture2D(uGrain,q.yx*.387-drift.yx).ab-1.;
    vec3 bent=normalize(N+mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y)*.172);
    vec3 worldRay=reflect(-V,bent);
    float glint=pow(max(0.,dot(worldRay,normalize(mat3(viewMatrix)*vec3(-4.,7.,3.)))),124.);
    float sparkle=pow(pattern,3.)*.106+.354*glint;
    float edge=smoothstep(.34,.512,length(p.xz));
    float mirror=pow(1.-abs(dot(bent,V)),3.);
    float alpha=.125+.617*mirror+sparkle+uPond*(.064+.159*edge);
    #ifdef ARRANGE
      alpha*=.183;
    #endif
    vec3 sky=reflectedRoom(worldRay);
    vec3 reflected=mix(uTint*1.16,sky,.66+mirror*.195);
    reflected+=vec3(.38,.493,.52)*sparkle+pattern*vec3(.083,.103,.107);
    gl_FragColor=vec4(reflected,min(.867,alpha));
  `;
  const glass=`
    float x=p.x+p.z*.251;
    float y=p.y;
    float line=y-uLine/uHeight;
    float water=1.-smoothstep(-.002,.0015,line);
    float rim=1.-smoothstep(.0007,.0046,abs(line+.0014));
    #ifdef TERRAIN_EDIT
      rim=0.;
    #endif
    if(dot(V,N)<0.) {
      // The longer the ray's path through the water, the deeper its tint.
      vec3 ray=normalize(vLocalEye);
      vec3 toSide=(.5+vec3(0.,.5,0.)*sign(ray)-(p-vec3(0.,.5,0.))*sign(ray))*uSize;
      toSide.y=ray.y>0.?uLine-vLocal.y:vLocal.y;
      vec3 exitDist=toSide/max(abs(ray),vec3(.001));
      float path=max(0.,min(exitDist.x,min(exitDist.y,exitDist.z)))/uHeight;
      #ifdef CYLINDER
        vec2 d=ray.xz*uHeight/uSize.xz;
        path=min(exitDist.y/uHeight,max(.0,-2.*dot(p.xz,d)/max(.0001,dot(d,d))));
      #endif
      float depth=1.-exp(-path*2.63);
      float light=pow(y,1.46)*(.62+.39*beam(vLocal));
      float k=x+y*.27;
      float shafts=pow(.5+.5*cos(k*27.+sin(k*51.+uTime*.37)),3.);
      float rays=pow(.5+.5*sin(k*54.+uTime*.268+cos(k*17.)),5.);
      vec3 aqua=mix(uTint*.095,uTint*1.37,light);
      aqua+=(shafts+rays*.531)*light*uTint*.357;
      aqua+=uLamp*uBoost*.128*pow(light,4.);
      float absorption=(.174+.788*depth)*(.98-.09*y);
      gl_FragColor=vec4(aqua,mix(.054,absorption,water));
    }else{
      vec3 env=reflectedRoom(reflect(-V,N));
      float contrast=smoothstep(.014,.93,dot(env,vec3(.24,.59,.17)));
      float band=abs(x-.352+.277*(1.-y));
      float streak=(1.-smoothstep(.019,.11,band))*.035;
      float alpha=.057+.634*fres+.139*contrast+streak+.239*rim;
      #ifdef TERRAIN_EDIT
        alpha*=.18;
      #endif
      vec3 hue=mix(uTint*.77,env,.719+fres*.265);
      hue+=vec3(.365,.546,.554)*(streak*4.+rim);
      gl_FragColor=vec4(hue,min(alpha,.821));
    }
  `;
  const defines={};
  if(isTop)defines.SURFACE=1;
  if(ctx.circular)defines.CYLINDER=1;
  if(ctx.arrange)defines.ARRANGE=1;
  if(ctx.terrainEdit)defines.TERRAIN_EDIT=1;
  const m=new THREE.ShaderMaterial({
    uniforms:ctx.uniforms,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    defines,vertexShader,
    fragmentShader:shared+optics+`
      void main(){
        vec3 N=normalize(vNormal),V=normalize(vEye);
        float fres=pow(1.-abs(dot(V,N)),4.);
        vec3 p=vLocal/uSize;
        ${isTop?water:glass}
        #include <colorspace_fragment>
      }
    `
  });
  m.forceSinglePass=isTop;
  return m;
}


// Soft occlusion where the frame meets its supporting surface. The small
// feather follows curved fronts as well as round and rectangular tanks.
export function footprintShadow(ctx) {
  const {width:w,depth:d,height:h,circular,bow}=ctx;
  const r=Math.min(h,d)*.056;
  const geo=new THREE.PlaneGeometry(w+2*r,d+2*r).rotateX(-Math.PI/2);
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{uHalf:{value:new THREE.Vector2(w/2,d/2)},uBlur:{value:r}},
    defines:circular?{ROUND:1}:bow?{BOW:1}:{},
    vertexShader:`
      varying vec2 vGround;
      void main(){
        vGround=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec2 uHalf;
      uniform float uBlur;
      varying vec2 vGround;
      void main(){
        vec2 delta=abs(vGround)-uHalf;
        #ifdef BOW
          if(vGround.y>0.)delta.y+=.352*uHalf.y*pow(abs(vGround.x)/uHalf.x,2.);
        #endif
        float edge=length(max(delta,0.));
        #ifdef ROUND
          edge=(length(vGround/uHalf)-1.)*uHalf.x;
        #endif
        float a=1.-smoothstep(0.,uBlur,edge);
        gl_FragColor=vec4(.046,.041,.033,a*a*.521);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,mat);
  mesh.position.y=.00059;
  mesh.renderOrder=1;
  return mesh;
}

// The ground under a fish receives a soft, elongated shadow. All of these
// swim shadows share a draw call and are clipped to the substrate footprint.
export function swimShadows(ctx,swimmers){
  const geo=new THREE.PlaneGeometry(1,1,ctx.sculpted?9:3,ctx.sculpted?5:2).rotateX(-Math.PI/2);
  const defines=ctx.circular?{ROUND:1}:ctx.bow?{BOW:1}:{};
  const uniforms={...ctx.uniforms};
  // Shadows conform to the new slope in the vertex shader without any
  // extra per-frame terrain probes for the school.
  if(ctx.sculpted){
    const cols=97,rows=65;
    const samples=new Uint8Array(cols*rows);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const y=ctx.floorAt(ctx.width*(i/(cols-1)-.5),ctx.depth*(j/(rows-1)-.5));
      samples[i+j*cols]=Math.round((y-ctx.bottom)/ctx.height*500);
    }
    const map=new THREE.DataTexture(samples,cols,rows,THREE.RedFormat);
    map.minFilter=map.magFilter=THREE.LinearFilter;
    map.needsUpdate=true;
    uniforms.uBed={value:map};
    defines.SCULPTED=1;
  }
  const mat=new THREE.ShaderMaterial({
    uniforms,defines,transparent:true,depthWrite:false,
    vertexShader:`
      uniform vec3 uSize;
      uniform float uPond;
      #ifdef SCULPTED
        uniform sampler2D uBed;
      #endif
      varying vec2 vGround,vSpot;
      varying float vOpacity;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        float bed=.08-.029*p.z/uSize.z;
        #ifdef SCULPTED
          vec2 extent=vec2(textureSize(uBed,0));
          vec2 coord=.5+p.xz/uSize.xz*(1.-1./extent);
          bed=texture2D(uBed,coord).r*.51+.007;
        #endif
        float depth=clamp(p.y/uSize.y+uPond-bed,.0,1.);
        vOpacity=.306-.248*depth;
        p.y=uSize.y*(bed-uPond);
        vGround=p.xz/uSize.xz*2.;
        vSpot=position.xz*2.;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 vGround,vSpot;
      varying float vOpacity;
      void main(){
        float edge=max(abs(vGround.x),abs(vGround.y));
        #ifdef ROUND
          edge=length(vGround);
        #endif
        #ifdef BOW
          edge=max(edge,vGround.y+.352*vGround.x*vGround.x);
        #endif
        float shadow=1.-smoothstep(.0,.993,dot(vSpot,vSpot));
        gl_FragColor=vec4(.003,.024,.027,vOpacity*shadow*(1.-smoothstep(.881,.994,edge)));
        #include <colorspace_fragment>
      }`
  });
  if(uniforms.uBed)mat.addEventListener('dispose',()=>uniforms.uBed.value.dispose());
  const mesh=new THREE.InstancedMesh(geo,mat,swimmers.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.renderOrder=1;
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,ctx.bottom,0),Math.hypot(ctx.width,ctx.depth));
  const matrix=new THREE.Matrix4();
  function update(){
    for(let i=0;i<swimmers.length;i++){
      const {position:p,heading,scale}=swimmers[i];
      const depth=Math.max(0,p.y-(ctx.sculpted?ctx.floorAt(p.x,p.z):ctx.bottom));
      const len=scale*1.08+depth*.12,wide=scale*.338+depth*.192;
      const c=Math.cos(heading),s=Math.sin(heading);
      matrix.set(c*len,0,s*wide,p.x+.105*depth,0,1,0,p.y,-s*len,0,c*wide,p.z-.067*depth,0,0,0,1);
      mesh.setMatrixAt(i,matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update};
}

