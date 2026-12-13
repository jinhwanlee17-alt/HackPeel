import * as T from 'three'

// The player sees this one adult at several times the ordinary tank scale.
// Retain the game's animated head, scales, gills and pectorals, then loft a
// longer veil, caudal fan and two independent threadlike pelvic fins.
export function veilFins(mesh){
  const g=mesh.geometry,skin=g.attributes.skin
  const indices=Array.from(g.index.array.slice(0,g.groups[0].count))
  let first=indices.length
  for(let i=first;i<g.index.count;i+=3){
    const a=g.index.getX(i)
    if(skin.getX(a)===3)indices.push(a,g.index.getX(i+1),g.index.getX(i+2))
  }
  const pos=Array.from(g.attributes.position.array)
  const uv=Array.from(g.attributes.uv.array),region=Array.from(skin.array)
  for(let i=0;i<skin.count;i++){
    const x=pos[3*i]
    const tip=Math.max((x-.36)/.14,0)
    pos[3*i+1]=pos[3*i+1]*1.09+tip*tip*.039
    if(skin.getX(i)===6)pos[3*i]+=.002
  }
  const {sin,cos,PI}=Math
  function fin(n,m,part,code,shape){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=i/n,v=j/m,k=pos.length/3
      const [x,y,z]=shape(u,v)
      pos.push(x,y,z)
      uv.push(.5+x*282/320,.5+y*282/288)
      region.push(part,u,v,code)
      if(i&&j)indices.push(k-m-2,k-m-1,k-1,k-1,k-m-1,k)
    }
  }
  for(const sign of [-1,1]){
    fin(68,16,1,sign,(u,v)=>{
      const spread=1-u,rootX=-.174+.446*u
      const root=.035+.174*sin(1.72*u)
      const sweep=Math.pow(spread,1.53)
      const tipY=.204+.061*spread+(.276+(sign===1?.039:0))*sweep+.021*sin(u*PI)
      const nick=(.006*sin(72*u)+.003*cos(132*u))*spread
      const flare=sin(PI*v)
      const x=rootX*(1-v)+(-.361+.621*u**.84)*v+.128*flare*spread**2
      const y=sign*(root*(1-v)+(tipY+nick)*v+.024*flare*spread)
      return [x,y,.006*sin(30*u+2*v)*v]
    })
    fin(3,30,1,sign*2,(u,t)=>{
      const x=.241-.366*t**1.39+.018*sign*t+.028*sin(t*PI*1.52)
      const y=-.139-(.416+sign*.044)*t
      const w=(.015*(1-t)**6+.0037)*(1-.73*t)
      return [x+(u-.5)*w*1.68,y,sign*(.014+.046*t+.008*sin(3.7*t))]
    })
  }
  fin(58,12,2,0,(s,t)=>{
    const u=s*2-1,flare=Math.abs(u)
    const x=-.198-(.259+.096*flare**2+.005*sin(s*63))*t
    const y=.049*u*(1-t)+(.182*sin(u*1.18)+.025*u**7)*t
    return [x,y,.009*sin(u*8.4)*t]
  })
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('skin',new T.Float32BufferAttribute(region,4))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const originalNormals=g.attributes.normal.array
  g.deleteAttribute('normal')
  g.setIndex(indices)
  g.groups[1].count=indices.length-first
  g.computeVertexNormals()
  // Preserve the smooth seam around the spine and the cornea normals.
  g.attributes.normal.array.set(originalNormals)
  for(const mat of mesh.material){
    mat.uniforms.uIris.value.set('#ff9a26')
    mat.vertexShader=mat.vertexShader.replace('float fringe=skin.z*skin.z;',`
      float fringe=skin.z*skin.z;
      if(abs(skin.w)>1.5){
        p.x+=fringe*(.041*sin(t*.48+skin.z*3.+skin.w)+.035*cos(t*.32));
        p.z+=fringe*.047*cos(t*.44+skin.w+skin.z*3.);
      }else{
        p.x+=fringe*.016*sin(phase*.7+skin.z*3.+skin.y*3.);
      }
    `)
    mat.fragmentShader=mat.fragmentShader.replace('if(part<2.5){',`
      if(part>.5 && part<2.5){
        float u=vSkin.y,v=vSkin.z;
        bool tail=part>1.5;
        float a=u*(tail?109.:119.)+.46*sin(v*3.+u*8.);
        float fade=1.-smoothstep(1.,3.2,fwidth(a));
        float shafts=mix(.21,pow(abs(cos(a)),10.),fade);
        float fine=mix(.37,pow(abs(cos(a*2.13)),5.),fade*fade);
        float selvage=smoothstep(.86,.99,v);
        float edge=smoothstep(.82,1.,u);
        if(tail)edge+=1.-smoothstep(.0,.15,u);
        float breaks=cos((u+.071*sin(v*5.))*39.+v*11.+.69*cos(45.*u+v*21.));
        float bars=pow(.5+.5*cos((u-.095)*13.1+v*1.55-.6),4.);
        float shadow=tail?.381+.172*breaks+.08*cos(12.*v):.29+.64*bars+.35*edge;
        float ink=smoothstep(.38,.68,shadow+.1*breaks);
        vec3 base=mix(vec3(1.,.59,.157),vec3(.985,.247,.042),smoothstep(.19,.83,v));
        base=mix(base,vec3(.026,.054,.083),ink*.93);
        base=mix(base,vec3(.89,.886,.665),selvage*.56);
        pigment=base+shafts*vec3(.115,.125,.109)+.041*fine;
        pigment=mix(pigment,vec3(.99,.65,.206),.44*edge);
        alpha=clamp(.61+.32*shadow+.24*shafts-.27*v+.1*fine+.26*edge,.19,.97);
        alpha+=.15*selvage;
        if(abs(vSkin.w)>1.5){
          pigment=vec3(.96,.77,.36);
          alpha=.97-.32*v;
        }
      }else if(part<.5){
    `).replace('float depth=clamp((uLine-vTank.y)/uHeight,0.,1.);',`
      if(part<.5 || abs(part-5.)<.2){
        // Lay irregular koi markings around the gill cover and caudal
        // peduncle with a pale band of scales between the two.
        vec2 q=vUv;
        q+=.013*sin(q.yx*47.+sin(q*76.))+.005*cos(q.yx*139.+q*88.);
        q+=.002*sin(q*472.);
        float cheeks=smoothstep(.53,.9,q.x);
        float edge=.575+.034*cos(q.x*24.)+.019*sin(q.x*53.+6.*q.y);
        float cap=smoothstep(edge-.035,edge+.023,q.y+.159*cheeks);
        float saddle=length((q-vec2(.433,.537))*vec2(.93,.68));
        float blaze=1.-smoothstep(.09,.118,saddle);
        float ink1=length((q-vec2(.431,.494))*vec2(1.31,.63));
        float ink2=length((q-vec2(.552,.691))*vec2(1.22,.76));
        float ink3=length((q-vec2(.686,.422))*vec2(.76,1.14));
        float ink4=length((q-vec2(.514,.454))*vec2(.91,.73));
        float dark=min(min(ink1-.061,ink2-.044),min(ink3-.017,ink4-.014));
        vec3 orange=mix(vec3(1.,.127,.008),vec3(.99,.396,.012),smoothstep(.47,.761,q.y));
        vec3 pearl=vec3(.975,.852,.699)*(.89+.11*pigment.r);
        pigment=mix(pearl,orange,max(cap,blaze)*.995);
        pigment=mix(pigment,vec3(.016,.023,.033),1.-smoothstep(-.009,.009,dark));
        pigment*=.729+.218*smoothstep(.28,.59,vUv.y);
        float stipple=fract(sin(dot(floor(vUv*vec2(197.,163.)),vec2(15.7,8.8)))*325.783);
        pigment*=.951+.093*stipple;
        float chin=smoothstep(.867,.934,vUv.x)*(1.-smoothstep(.48,.513,vUv.y));
        pigment*=1.-chin*.57;
      }
      if(part>2.5&&part<3.5)alpha*=.52;
      float depth=clamp((uLine-vTank.y)/uHeight,0.,1.);
    `)
  }
}
