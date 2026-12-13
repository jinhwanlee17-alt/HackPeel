import * as T from 'three'

const pi=Math.PI

// Local +Z always points back into the occupied room. Hardware, glazing,
// casing and threshold all follow the same portal as the player controller.
export function makeDoor(mesh,p,house,roomId,door) {
  const {at,box,panel,cyl,rod,ball,soft}=mesh
  const {width:w,height:h,x,z,yaw,to}=door
  const outdoor=roomId==='backyard' || to==='backyard'
  const modern=house===4 || house===2
  const glaze=w>1.36 || [roomId,to].includes('kitchen') && ![roomId,to].includes('laundry')
  const double=w>1.4
  const frame=modern?p.frame:p.trim
  const paint=outdoor?p.frame:house===0?p.accent:house===1?p.trim:house===2?p.wood:house===4?p.frame:p.wood
  const brass=house===4?'#c1a579':p.gold
  at(x,0,z,yaw,()=>{
    const leaf=double?w/2:w
    panel(0,h*.47,.083,w*1.64,h*1.48,'#1e120b','contact')
    box(0,h*.5,.109,w+.073,h+.031,.068,'#2a231f')
    box(0,.014,.157,w+.27,.028,.206,p.frame,'wood')
    box(0,.03,.172,w+.124,.008,.138,brass,'brass')
    // Routed casing with a reveal, plinth blocks and a projecting head.
    for(const side of [-1,1]) {
      const sx=side*(w*.5+.068)
      box(sx,h*.5,.114,.112,h+.08,.179,frame,'wood')
      box(sx+side*.051,h*.5,.194,.026,h+.085,.043,frame)
      box(sx-side*.054,h*.5,.203,.018,h+.076,.025,frame)
      box(sx,.126,.143,.149,.252,.184,frame,'wood')
      box(sx,.252,.162,.157,.029,.157,frame)
    }
    box(0,h+.068,.151,w+.279,.107,.119,frame,'wood')
    box(0,h+.136,.154,w+.322,.031,.181,frame)
    if(!modern) {
      box(0,h+.18,.142,w+.366,.066,.22,frame)
      box(0,h+.219,.176,w+.424,.028,.203,frame)
    }
    const hinge=(roomId<to?1:-1)*door.reflect
    for(const side of double?[-1,1]:[hinge]) {
      const cx=double?side*w/4:0
      const width=leaf-.019
      box(cx,h*.5+.02,.165,width,h-.052,.044,paint,'wood')
      // Recessed panel and mouldings. Upper lites on garden and public doors.
      for(const [base,top] of [[.196,.804],[1.038,h-.147]]) {
        const y=(base+top)*.5, height=top-base, pane=width-.205
        const glass=glaze && base>1
        if(glass) {
          panel(cx,y,.19,pane,height,outdoor?'#dae7da':'#cdc4ae','frosted')
          for(const n of [-1,1]) box(cx,y+n*height*.166,.204,pane,.026,.023,paint,'wood')
          box(cx,y,.204,.026,height,.024,paint,'wood')
        } else if(!modern) {
          panel(cx,y,.188,pane,height,'#493724','contact')
          box(cx,y,.197,pane-.065,height-.069,.019,paint,'wood')
        } else {
          for(let n=0;n<3;n++) box(cx,base+height*(n+.5)/3,.189,width-.006,.006,.006,'#302621')
        }
        if(glass || !modern)for(const sign of [-1,1]) {
          box(cx+sign*pane/2,y,.204,.034,height+.025,.025,paint)
          box(cx,y+sign*height/2,.204,pane+.038,.033,.026,paint)
          box(cx+sign*(pane/2-.021),y,.199,.012,height,.018,paint,'wood')
        }
      }
      for(const hh of [.306,h/2,h-.279]) {
        const ax=cx+side*(width/2+.008)
        cyl(ax,hh,.199,.013,.013,.135,brass,'brass')
        box(ax+side*.014,hh,.19,.04,.093,.013,brass,'brass')
      }
      const handleX=cx-side*(width/2-.084)
      cyl(handleX,.925,.202,.055,.055,.025,brass,'brass',pi/2)
      cyl(handleX,.925,.245,.021,.021,.075,brass,'brass',pi/2)
      soft(handleX+side*.075,.925,.281,.177,.031,.035,.014,brass,'brass')
      ball(handleX,.925,.277,.024,.023,.023,brass,'brass')
      cyl(handleX,.814,.201,.033,.033,.021,brass,'brass',pi/2)
      box(handleX,.814,.214,.006,.026,.004,'#342821')
    }
    if(industrialTransom(house,w)) {
      box(0,2.776,.111,w+.223,.454,.129,p.frame,'metal')
      panel(0,2.776,.18,w+.112,.354,'#d2c7ab','frosted')
      for(const i of [-1,0,1]) box(i*w*.248,2.776,.186,.024,.367,.02,p.frame)
    }
  })
}
function industrialTransom(house,w) {return house===2 && w>1.3}

export function wallWindow(mesh,p,house,x,sill,z,w,h,panes=4,inside=false) {
  const {at,panel,box}=mesh
  const frame=house===4||house===2?p.frame:p.trim
  at(x,sill,z,0,()=>{
    panel(0,h*.5,.012,w+.334,h+.338,'#2c2416','contact')
    box(0,h*.5,.031,w+.143,h+.144,.061,frame,'wood')
    panel(0,h*.5,.067,w,h,inside?'#b9b59e':'#ffffff',inside?'frosted':'sky')
    for(let j=0;j<=panes;j++) {
      const xx=w*(j/panes-.5)
      const thick=j===0||j===panes?.068:.034
      box(xx,h*.5,.089,thick,h+.056,.061,frame)
    }
    for(const dy of [0,h*.77,h]) box(0,dy,.093,w+.091,.041,.082,frame)
    box(0,-.06,.112,w+.231,.063,.243,frame,'wood')
    panel(0,-.195,.021,w+.164,.221,'#2c1c0f','corner',0,0,pi)
    panel(0,h*.5,.131,w,h,'#d6f1f6','glass')
  })
}

export function cornice(mesh,p,house,W,D) {
  const {box,at,panel}=mesh
  for(const sign of [-1,1]) for(const side of [true,false]) {
    at(side?sign*W:0,0,side?0:sign*D,side?-sign*pi/2:sign===1?pi:0,()=>{
      const w=side?D*2:W*2
      box(0,.071,.038,w,.142,.074,p.trim)
      box(0,.146,.043,w,.019,.087,p.trim)
      box(0,.17,.031,w,.03,.062,p.trim)
      box(0,.188,.02,w,.015,.04,p.trim)
      box(0,3.246,.037,w,.111,.075,p.trim)
      box(0,3.263,.084,w,.037,.109,p.trim)
      box(0,3.294,.108,w,.029,.137,p.trim)
      if(house===0 || house===1) {
        box(0,3.19,.036,w,.038,.084,p.trim)
        box(0,3.222,.069,w,.066,.061,p.trim,'',-.683)
      }
      panel(0,.003,.012,w*1.18,.671,'#35261b','contact',-pi/2)
      panel(0,.356,.004,w,.349,'#53321d','corner')
      panel(0,2.933,.004,w,.484,'#53321d','corner',0,0,pi)
      for(const edge of [-1,1]) panel(edge*(w/2-.268),1.65,.005,3.29,.536,'#4c2816','corner',0,0,edge*pi/2)
    })
  }
}

export function chandelier(mesh,p,x,z,y=2.718,size=.48) {
  const {cyl,rod,ball,panel,add}=mesh
  const n=8
  cyl(x,3.265,z,.179,.133,.068,p.gold,'brass')
  rod(x,3.26,z,x,y,z,.021,p.gold,'brass')
  cyl(x,y,z,.056,.105,.181,p.gold,'brass')
  add(new T.TorusGeometry(size,.019,8,48),x,y,z,1,1,1,p.gold,'brass',pi/2)
  for(let j=0;j<n;j++) {
    const a=j*2*pi/n
    const xx=x+size*Math.cos(a),zz=z+size*Math.sin(a)
    if(j%2===0)rod(x,y+.216,z,xx,y,zz,.009,p.gold,'brass')
    cyl(xx,y+.052,zz,.042,.043,.086,p.gold,'brass')
    ball(xx,y+.158,zz,.083,.096,.083,'#fff6d7','bulb')
    panel(xx,y+.156,zz+.105,.439,.456,'#ffcc7a','glow')
  }
}
