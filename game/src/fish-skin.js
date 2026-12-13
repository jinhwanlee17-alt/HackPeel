import * as THREE from 'three';
import { randomStream } from './aquatic-rng.js';

const {sin, cos, pow, PI, min, max, abs} = Math;
const TAU = PI * 2;
const mix = (a, b, t) => a + t * (b - a);
const hue = (a,b,t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// The icon and the mesh share the same skin painted in a normalized side view.
const cache = new Map();
export function paintFish(f, a) {
  if (cache.has(f.id)) return cache.get(f.id);
  const canvas = document.createElement('canvas');
  canvas.width=640; canvas.height=576;
  const c = canvas.getContext('2d');
  c.translate(320,288); c.scale(564,-564);
  const random = randomStream(f.id);
  const {start,h,end,loc,section,fins,round} = a;
  const base=f.color, ink=f.accent || '#ffb42e';
  const shade=hue(base,'#001129',.69), light=hue(base,'#fffada',.49);
  const dark='#071627', white='#fffce9';
  const clown=/clownfish$/.test(f.id);
  const betta=f.shape==='betta',carp=/koi$|goldfish|comet$|shubunkin|oranda/.test(f.id);
  const clear=/tetra|rasbora|danio|ricefish|minnow|cory|catfish/.test(f.id);
  const neon=/^(neon|cardinal|green-neon|black-neon)-tetra$/.test(f.id);
  const marine=f.water==='salt';
  const pelagic=/shark|arowana|bichir|tang|anthias/.test(f.id);
  function stroke(x,y,cp1,cp2,tx,ty,col,width){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cp1,cp2,tx,ty);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  const patch=(x,y,rx,ry,color,noise=.22)=>{
    const pts=[];
    const a=random()*TAU;
    for(let j=0;j<48;j++){
      const t=j*TAU/48;
      const r=1+noise*(.64*sin(t*5+a)+.4*cos(9*t+a)+random()*.3);
      pts.push([x+cos(t)*rx*r,y+sin(t)*ry*r]);
    }
    path(pts,color);
  };
  const trim=clown?base:/tang|shark|guppy|gramma/.test(f.id)?ink:hue(base,ink,.68);
  const grad = (x0,y0,x1,y1,...stops) => {
    const g=c.createLinearGradient(x0,y0,x1,y1);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
  };
  function path(points,fill,line,width) {
    c.beginPath();
    for(const p of points)c.lineTo(...p);
    if(fill){ c.closePath(); c.fillStyle=fill; c.fill(); }
    if(line){c.strokeStyle=line; c.lineWidth=width; c.stroke();}
  }
  function oval(x,y,rx,ry,col,angle=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); c.fillStyle=col; c.fill();
  }
  c.lineJoin='round';
  if(f.shape==='snail' || f.shape==='shrimp'){
    if(f.shape==='snail'){
      oval(.02,-.237,.424,.08,ink);
      oval(.245,-.183,.142,.067,ink,.27);
      for (let s=0;s<2;s++) {
        const x=.507-s*.15,y=.068-s*.057;
        path([[.337,-.196],[x,y]],null,ink,.014);
        oval(x,y,.022,.022,dark);
      }
      oval(-.092,.029,.3,.3,grad(0,-.279,0,.324,shade,base,light));
      const spiral=[];
      for(let i=0;i<155;i++)spiral.push([-.092+i*.0018*cos(i*.125),.029+i*.0018*sin(i*.125)]);
      path(spiral,null,ink,.018); oval(-.166,.217,.064,.012,'#ffffff88',.41);
    }else{
      for(let i=0;i<10;i++){
        const [x,y]=section((i+1)/12);
        path([[x,y],[x-.034,y-.138],[x-.106,y-.178]],null,ink,.009);
        const [xx,yy,r]=section((i+1)/12);
        oval(xx,yy,.071,r+.02,i===5||i===9?ink:base);
        oval(xx-.011,yy+r*.59,.028,.008,light);
      }
      path([[-.268,-.058],[-.485,-.031],[-.382,-.136]],base);
      for(const s of [-1,1])path([[.236,.034],[.416,.127+s*.034],[.519,.187+s*.072]],null,ink,.008);
      oval(.259,.057,.027,.027,dark);
      oval(.27,.063,.008,.008,white);
    }
    return canvas;
  }
  for(const [fi,rays] of fins.entries()) {
    const points = [...rays.map(r=>r[1]),...rays.map(r=>r[0]).reverse()];
    const [ox,oy] = rays[Math.floor(rays.length/2)][1];
    const [ix,iy] = rays[Math.floor(rays.length/2)][0];
    const tail=fi===0;
    const goldTail=/^(blue|purple)-tang$/.test(f.id);
    const tint=goldTail?(tail?ink:base):neon?'#afcbd0':trim;
    const veil=clear?.49:betta?.8:clown?.97:marine?.84:.66;
    c.save()
    c.globalAlpha=veil;
    const tailFill=tail&&goldTail?grad(ix,iy,ox,oy,dark,ink,ink,'#ffef56'):
      betta?grad(ix,iy,ox,oy,shade,base,base,ink,hue(ink,white,.18)):
      grad(ix,iy,ox,oy,shade,base,tint,hue(tint,white,.24));
    path(points,tailFill,null);
    c.clip()
    c.globalAlpha=1;
    // Pigment sits between the translucent rays, with bolder margins on reef fish.
    const fringe=rays.map(r=>r[1]);
    if(clown||/shark|blue-tang|butterflyfish/.test(f.id)){
      path(fringe,null,dark,clown?.042:.03);
      path(fringe,null,clown?'#ffe4b9':'#8dcde3',.006);
    }
    if(tail&&f.id==='blue-tang'){
      for(const edge of [rays[0],rays.at(-1)])path(edge,null,dark,.029);
    }
    if(tail&&/rummy-nose/.test(f.id)){
      for(let k=0;k<3;k++)path([rays[k*11][1],rays[k*11+5][1],rays[k*11][0]],dark);
    }
    for(let k=0;k<rays.length-1;k++){
      const [p,q]=rays[k],next=rays[k+1][1];
      const bent=(random()-.5)*.006;
      const mx=mix(p[0],q[0],.57)+bent,my=mix(p[1],q[1],.57)-bent;
      if(k%2===0)path([p,q,next],k%4?'#ffffff12':'#0a1e3a1c');
      stroke(...p,mx,my,...q,'#08172e58',.0032);
      stroke(p[0],p[1],mx+.001,my+.002,q[0],q[1]+.002,'#fff7c788',.0018);
      stroke(mx,my,q[0],q[1],mix(next[0],q[0],.42),mix(next[1],q[1],.42),'#f4edce69',.001);
      if(betta){
        if(k%4===0)stroke(...p,mx,my,...q,'#a8edff72',.0037);
        stroke(...p,mx-.016,my,...q,'#28358044',.0046);
      }
      if((tail||betta)&&/guppy|molly|bett|peacock|sailfin/.test(f.id)){
        for(let j=0;j<3;j++){
          const t=.34+j*.203+random()*.121;
          oval(mix(p[0],q[0],t),mix(p[1],q[1],t),random()*.008+.002,.004,k%3?shade:'#94e0f4');
        }
      }
    }
    c.restore();
  }
  const top=[],bottom=[];
  for(let i=0;i<=100;i++){
    const [x,y,r]=section(i/100);
    top.push([x,y+r]); bottom.push([x,y-r]);
  }
  c.save();
  path([...top,...bottom.reverse()],grad(0,-h,0,h,
    hue(light,white,.49),hue(base,white,.2),base,base,hue(base,dark,.42),shade));
  c.clip();
  if(neon){
    const darkGreen=f.id==='green-neon-tetra',red=f.id==='cardinal-tetra';
    c.fillStyle=grad(0,-h,0,h,'#fff7e0','#b1bbc4','#53658c','#1c4264','#282e39');c.fillRect(-.5,-h,1,h*2);
    if(!/black/.test(f.id)){
      c.fillStyle=grad(start,0,loc(.79),0,'#b91323',darkGreen?'#b94865':'#ff0f1c',red?'#f32336':'#ffffff00')
      c.fillRect(start,-h,1,h*.98)
    }
    const stripe=[[start,.008],[loc(.46),h*.26],[loc(.85),h*.27],[loc(.76),-h*.05],[loc(.14),-h*.023]];
    path(stripe,grad(start,0,loc(.85),0,'#0c77be',ink,'#40aefd',ink,'#128bb6'));
    stroke(start,.005,loc(.48),h*.158,loc(.86),h*.18,'#9dfffecc',h*.061);
  }else if(clown){
    if(/pink-skunk/.test(f.id))stroke(start,.026,loc(.61),h*1.64,end,.03,ink,.057);
    for(const [j,t] of [.105,.448,.725].entries()){
      if(/pink-skunk|tomato/.test(f.id)&&j!==2)continue
      const x=loc(t),w=(j===1?.042:j===2?.032:.023)*(/pink-skunk/.test(f.id)?.55:1);
      const left=[],right=[];
      for(let k=0;k<=52;k++){
        const u=k/26-1,dy=h*1.3*u;
        const x0=x+(j===2?.066*u*u-.013:j===1?.031*sin(3.3*u)+.008:.004*u);
        const wav=.0019*sin(13*u+j)+.0009*sin(31*u);
        const flare=j===1?.057*Math.exp(-((u-.16)**2)*15):.004;
        left.push([x0-w+wav-.012*u*u,dy]);right.push([x0+w+wav+flare,dy])
      }
      path([...left,...right.reverse()],grad(0,-h,0,h,'#b8af9e',ink,'#fffefc','#c7d1d5'),dark,/percula/.test(f.id)?.027:.011);
    }
  }else if(/mandarin-dragonet|red-turquoise-discus|melanurus-wrasse/.test(f.id)){
    for(let j=0;j<8;j++){
      const line=[]
      for(let k=0;k<54;k++){
        const t=k/53,y=(j-4)*h*.31+h*.13*sin(t*21+j*1.5)+h*.085*cos(t*33-j*.73)
        line.push([loc(t),y])
      }
      path(line,null,dark,h*.23);path(line,null,ink,h*.142);
    }
    for(let k=0;k<15;k++)oval(loc(random()*.85),h*(random()-.5)*1.3,.012,.01,base)
  }else if(/oscar|koi$|shubunkin|koi-plakat|koi-angel/.test(f.id)&&!/ogon|asagi|butterfly/.test(f.id)){
    const oscar=/oscar/.test(f.id)
    for(let j=0;j<(oscar?27:9);j++){
      const x=loc(random()*.72),y=(random()*1.7-.65)*h;
      patch(x,y,oscar?.01+random()*.027:.025+random()*.048,h*(oscar?.13+random()*.25:.23+random()*.53),
        /showa|shubunkin|plakat|angel/.test(f.id)&&j%3===0?dark:ink,oscar?.45:.24);
    }
    if(oscar){oval(loc(.124),.019,.043,.035,ink);oval(loc(.124),.019,.035,.028,dark)}
    else patch(loc(.778),h*.69,.066,h*.58,ink);
  }else if(/powder-(blue|brown)-tang/.test(f.id)){
    oval(loc(.896),h*.2,.127,h*.827,dark,-.26)
    stroke(loc(.87),-h*.44,loc(.67),-h*.56,loc(.83),-h*1.01,white,.055)
    stroke(start,.028,loc(.47),h*1.35,loc(.72),h*.97,'#fbd42b',.035)
  }else if(/royal-gramma|boesemani-rainbowfish|bicolor-blenny/.test(f.id)) {
    c.fillStyle=grad(loc(.395),0,loc(.532),0,ink,base);
    c.fillRect(start,-h*1.33,.782,h*2.64);
    if(f.id==='royal-gramma'){
      const {x,y}=a.eye
      path([[loc(.55),-h*.52],[x-.015,y+.003],[loc(.959),y+.009],[x,y-.014]],dark);
      oval(loc(.563),h*.923,.021,.021,dark);
    }
  } else if(f.id==='red-cap-oranda'){
    patch(loc(.789),h*.92,.127,h*.471,ink,.075)
  } else if(f.id==='denison-barb'){
    stroke(start,0,loc(.45),.005,end,.009,dark,.025)
    stroke(loc(.445),h*.129,loc(.772),h*.312,end,h*.151,ink,.018)
  } else if(/chili-rasbora|exclamation-point-rasbora|phoenix-rasbora/.test(f.id)){
    const j=f.id==='phoenix-rasbora'?.041:f.id==='chili-rasbora'?.203:.108
    oval(loc(.533),h*.099,j+.009,h*.195,'#ff902a',.065);
    oval(loc(.53),h*.085,j,h*.155,ink,.062);
    oval(loc(.061),0,.016,.012,ink);
    if(f.id!=='phoenix-rasbora')stroke(loc(.35),0,loc(.21),.003,loc(.163),.003,ink,.006)
  } else if(f.id==='domino-damselfish'){
    oval(loc(.56),h*.25,.054,.061,ink)
    oval(loc(.57),h*1.08,.041,.057,ink)
  } else if(f.id==='pajama-cardinalfish'){
    c.fillStyle=grad(loc(.362),0,loc(.682),0,'#f4efdb','#ffd77e')
    c.fillRect(start,-h*1.22,1,h*2.47)
    for(let j=0;j<5;j++)for(let k=0;k<5;k++)oval(loc(.064+k*.085+.028*(j%2)),h*(j-2)*.318,.016,.021,ink)
    path([[loc(.6),-h],[loc(.48),-h],[loc(.537),h*1.12],[loc(.653),h*1.11]],'#172634')
  } else if(f.id==='clown-triggerfish'){
    for(let j=0;j<3;j++)for(let k=0;k<6;k++)oval(loc(.197+k*.121+.057*(j%2)),h*(-.124-.33*j),.033,.032,ink)
    patch(loc(.465),h*.953,.153,.077,'#ffb427',.18)
    for(let j=0;j<19;j++)oval(loc(.275+random()*.376),h*(.66+random()*.394),.013,.01,dark)
    oval(loc(.981),0,.044,.037,'#f5a614')
  } else if(/raccoon-butterflyfish|foxface-rabbitfish|longnose-butterflyfish/.test(f.id)){
    oval(loc(.863),h*.2,.168,h*1.14,white,.403)
    oval(loc(.834),h*.46,.082,h*1.13,ink,.34)
    if(f.id==='foxface-rabbitfish')oval(loc(.682),-h*.784,.071,h*.417,ink,.29)
    else oval(loc(.152),h*.27,.037,.044,ink)
  } else if(f.id==='emperor-angelfish'||f.id==='six-line-wrasse'){
    const angel=f.id==='emperor-angelfish',n=angel?10:6
    for(let j=0;j<n;j++){
      const u=j/(n-1)*1.71-.817
      stroke(start,h*u*.582,loc(.48),h*(u*1.33+.126),loc(.78),h*(u*.925+.061),ink,h*(angel?.065:.114))
    }
    if(angel){
      oval(loc(.809),h*.32,.12,h*.557,'#81bdfa',-.394)
      oval(loc(.819),h*.32,.107,h*.456,dark,-.394)
    }
  } else if(f.id==='queen-angelfish'){
    oval(loc(.711),h*.887,.078,h*.24,'#00b0ff')
    oval(loc(.711),h*.887,.064,h*.168,dark)
    oval(loc(.999),0,.065,h*.43,ink)
  } else if(/rummy-nose/.test(f.id)){
    oval(end,.014,.177,.169,ink);
  } else if(/bleeding-heart|serpae-tetra|black-phantom/.test(f.id)){
    oval(loc(.659),.018,.035,h*.285,ink,.133);
  } else if(/three-spot-gourami|dwarf-rasbora/.test(f.id)){
    for(const t of [.15,.46])oval(loc(t),0,h*.231,h*.227,ink);
  } else if(f.id==='panda-cory'){
    oval(loc(.134),0,.061,.067,ink);
    oval(loc(.434),h*.74,.068,.043,ink);
    oval(loc(.823),0,.039,h,ink,.342);
  } else if(f.pattern==='bars' || f.pattern==='bands'){
    const n=/kuhli|lionfish/.test(f.id)?10:/tiger-barb/.test(f.id)?4:
      /angel|clown-loach|three-stripe|cardinalfish/.test(f.id)?3:/banner|skirt|flame-tetra/.test(f.id)?2:6;
    for(let i=0;i<n;i++){

      const t=.126+.703*i/(n-1);
      const x=loc(t);
      const b=(n===10?.017:n===2?.058:n===3?.042:n===4?.036:.025)*(1-(1-t)*.4)
      const shift=.012;
      path([[x-b+.03,-h*1.5],[x-b-shift,-h*.1],[x-b-.026,h*1.5],
        [x+b+.009,h*1.5],[x+b-shift,h*.21],[x+b+.036,-h*1.5]],ink);
    }
  } else if (f.pattern==='stripe' || f.pattern==='neon'){
    const neon=f.pattern==='neon';
    const n=/danio|rainbow/.test(f.id)?3:1;
    for(let i=0;i<n;i++){
      const y=h*((i-(n-1)/2)*(n>3?.262:.48)+.07);
      const thick=h*(n===1?.155:.084);
      oval(loc(.44),y,.46,thick*1.6,shade,.018);
      oval(loc(.44),y,.46,thick,neon?grad(start,0,end,0,ink,'#87fffc',ink):ink,.018);
    }
    if(/chili|rasbora/.test(f.id)) oval(loc(.46),0,.068,h*.21,ink);
  } else if ((f.pattern==='spots' || f.pattern==='patches' || f.pattern==='koi') && !/harlequin-rasbora|lambchop-rasbora/.test(f.id)){
    const spot=f.pattern==='spots';
    const koi=f.pattern==='koi';
    for(let i=0;i<(spot?55:koi?8:12);i++){
      const x=loc(random()*.93), y=(random()*2-1)*h;
      const r=(.5+random())*(spot?.011:koi?.071:.046);
      const pigment=/showa-koi|shubunkin/.test(f.id)&&i%3===1?dark:ink;
      oval(x,y,r*.91,r,pigment,random());
      if(!spot)oval(x+.031,y-.028,r*.64,r*.87,pigment);
    }
    if (koi)oval(loc(.79),h*.49,.071,.072,ink);
  } else if (f.pattern==='tail'&&!/tang/.test(f.id)){
    // Let the fin colour diffuse into the tail stock, following the
    // lateral muscles instead of cutting off the pigment across the body.
    const fade=grad(start,0,loc(betta?.32:.44),0,ink+(betta?'6a':'ed'),ink+'00');
    c.fillStyle=fade;
    c.fillRect(start,-h*1.3,1,h*2.6);
    if(betta){
      for(let j=-8;j<9;j++){
        const q=j/9;
        stroke(start,q*.06,loc(.2),h*q*.49,loc(.35+random()*.24),h*q*.94,
          j%2?'#09285b59':'#81d8fa54',.0018+random()*.0024)
      }
    }
  }
  if(/harlequin-rasbora|lambchop-rasbora/.test(f.id))path([[start,.013],[loc(.47),.032],[loc(.42),-h*.86]],'#182031');
  if(f.id==='blue-tang') {
    // Sweep the black palette marking from the tail stock toward the eye.
    c.beginPath();c.moveTo(start,.049);
    c.bezierCurveTo(loc(.19),h*.32,loc(.36),h*1.22,loc(.83),h*.49);
    c.bezierCurveTo(loc(.84),h*.39,loc(.88),h*.35,loc(.86),h*.21);
    c.bezierCurveTo(loc(.65),h*.48,loc(.63),h*.01,loc(.51),-h*.075);
    c.bezierCurveTo(loc(.32),-h*.22,loc(.24),h*.14,start,-.041);
    c.closePath();c.fillStyle=grad(0,-.065,0,h,'#010d26','#0a1532','#070818');c.fill();
    c.beginPath();c.moveTo(loc(.209),h*.164);
    c.bezierCurveTo(loc(.304),h*.42,loc(.489),h*.579,loc(.507),h*.35);
    c.bezierCurveTo(loc(.532),h*.05,loc(.313),h*.183,loc(.209),h*.164);
    c.fillStyle=grad(start,0,loc(.57),0,base,'#247ffb',base);c.fill();
    path([[start,-.044],[start,.043],[loc(.138),-.011]],ink);
  }
  if(/^(yellow|purple|kole|sailfin)-tang$/.test(f.id)){
    for(let j=-16;j<17;j++){
      const t=j/17;
      stroke(loc(.063),t*.048,loc(.42),t*h*1.29,loc(.68),t*h*.767,
        j%2?'#52311028':'#fff9c03a',.002)
    }
    oval(loc(.103),.008,.027,.004,'#ecf7dd',.09)
  }
  // Fine overlapping scales follow each cross-section. Exposed edges catch
  // blue-white light while their leading edges darken towards the belly.
  const scaled=!/ray|loach|catfish|shark|puffer|moray|pleco|cory/.test(f.id)
  if(scaled){
    const count=/arowana/.test(f.id)?19:carp?26:clown?45:marine?47:betta?29:27;
    const n=Math.round(min(16,max(5,h*count*1.81)));
    const dx=(end-start)/count;
    c.globalAlpha=clown?.31:marine?.56:carp||/arowana|betta/.test(f.id)?.96:.73;
    for(let j=-n+1;j<n;j++){
      const level=j/n;
      const arch=sin(level*1.47)
      for(let i=0;i<=count*.69;i++){
        const t=.02+(i+(j%2===0?.5:0))/count+.028*arch*arch;
        const [x,y,r]=section(t),dy=r*(1.47/n)*cos(level*1.47)
        const yc=y+r*arch;
        const glint=random()*.63+.25;
        if(betta||carp||/arowana|rainbow|gourami/.test(f.id)){
          const spec=betta?'#51cafa':'#fff4d2'
          oval(x+.0002,yc,dx*.446,dy*.448,random()>.52?spec+(betta?'35':'19'):'#0818411b',-.25*arch)
          stroke(x-.003,yc-dy*.33,x-dx*.51,yc,x+.002,yc+dy*.45,spec+'63',.0026)
        }
        stroke(x,yc-dy*.58,x-dx*.75,yc,x,yc+dy*.58,'rgba(8,26,39,'+(.26*glint)+')',min(.0034,dx*.126))
        stroke(x+.0019,yc-dy*.51,x-dx*.56,yc,x+.0019,yc+dy*.51,'rgba(215,244,249,'+(.27*glint)+')',.0016)
        if(random()>.61)oval(x,yc+dy*.16,dx*.19,dy*.12,random()>.68?'#7ae6ff64':'#fff7cc78',.19);
      }
    }
    c.globalAlpha=1
  }
  if(!a.ray){
    c.fillStyle=grad(0,-h*1.09,0,h,'#fcf2d49e','#f9dbbc12','#fbded000','#80e2fc16','#07133d19','#04203163')
    c.fillRect(-.5,-h*1.15,1,h*2.39)
    for(let j=0;j<28;j++){
      const t=j/40, [x,y,r]=section(t)
      oval(x,y+r*.08,.0016,.0015,'#1328307d')
    }
    for(let j=0;j<270;j++){
      const [x,y,r]=section(random())
      oval(x,y+(random()-.5)*r*1.97,.0008+random()*.0019,.0014,random()>.42?'#0f162d3a':'#ffeab954')
    }
  }
  const [ex,cy,r]=section(round?.818:.841);
  const eye=a.eye||{x:ex,y:cy+r*.234,r:min(.041,max(.017,h*(round?.213:.186)))};
  const mouth=section(1)[1];
  if(!a.ray){
    // Operculum, cheek and lateral line. Different luminosities on each side
    // of the seam suggest the thin overlap rather than a drawn contour.
    const gx=loc(.735)
    stroke(gx,h*.53,gx-.095,h*.03,gx+.013,-h*.65,'#0116203a',.004)
    stroke(gx+.003,h*.53,gx-.088,h*.04,gx+.015,-h*.65,'#fffce846',.003)
    // Broken iridescent marks on the gill plate frame the actual moving fin.
    for(let i=0;i<18;i++){
      const x=loc(.739+random()*.123),y=h*(random()*.61-.516);
      oval(x,y,.001+random()*.004,.001+random()*.002,betta?'#8ae9feb6':'#fff8e340',.83)
    }
    stroke(loc(.745),-h*.426,loc(.805),-h*.62,loc(.92),mouth-h*.089,'#35172b1c',.0021)
    const pupil=eye.r*.71
    oval(eye.x,eye.y,eye.r*1.26,eye.r*1.24,'#0c14288f');
    oval(eye.x,eye.y,eye.r*1.11,eye.r*1.11,grad(eye.x,eye.y-eye.r,eye.x,eye.y+eye.r,'#ffdd94','#754321','#e0d3aa',shade))
    oval(eye.x,eye.y,pupil,pupil,'#030814');
    oval(eye.x+eye.r*.31,eye.y+eye.r*.35,eye.r*.172,eye.r*.135,'#fff6ed')
    oval(eye.x-eye.r*.3,eye.y-eye.r*.39,eye.r*.094,eye.r*.061,'#aebed6')
    stroke(end,mouth-.004,loc(.977),mouth-h*.046,loc(pelagic?.941:.956),mouth-h*.052,'#201515a0',.0043)
    stroke(end,mouth-.007,loc(.98),mouth-h*.067,loc(.974),mouth-h*.073,'#ffe6cca0',.0028)
    const [nx,ny,nr]=section(.938)
    oval(nx,ny+nr*.26,.0047,.0039,'#33202298',-.63)
  }
  c.restore();
  if(cache.size>=32)cache.delete(cache.keys().next().value);
  cache.set(f.id,canvas);
  return canvas;
}


