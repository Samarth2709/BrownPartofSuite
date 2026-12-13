import * as T from 'three'
import {group, mat, box} from '../kit.js'
import {seeded, sheet, turn, tau, signed} from '../common/forms.js'

const {sin, cos, abs, hypot, min, max} = Math
const mm=.001
const cream=0xf7efd9, gold=0xeaaa35, red=0xb42e20, pine=0x29523b, navy=0x273550
const black=0x242225, white=0xf0eee6, blue=0x324c9e

// Original spot-colour illustrations. Local coordinates run left to right
// (-1..1), bottom to top (0..1). No lettering or photographic decals.
function ink(tile,x,y){
  const edge=min(1-abs(x),2*y,2-2*y)
  const oval=(cx,cy,w,h,slope=0)=>((x-cx)/w)**2+((y-cy-slope*(x-cx))/h)**2<1
  const sprig=(dx,dy)=>{
    const u=x-dx, v=y-dy, s=u-.34*v
    if(v<0 || v>.46)return false
    const a=v% .137/.137
    return abs(s)<.015 || abs(abs(s)-a*.29)<.082*sin(Math.PI*a)
  }
  switch(tile){
    case 'nectar': {
      if(edge<.044)return 0x845328
      if(oval(0,.51,.58,.35))return sprig(-.08,.28)?pine:cream
      const row=Math.floor(y*6), u=abs((x*3+4+.5*(row%2))%1-.5), v=abs(y*6-row-.5)
      return u>.46 || v+.57*u>.60?0xffda7b:0xe69c24
    }
    case 'pepper':
    case 'chilli':
    case 'paste': {
      const dark=tile==='chilli', stripe=tile==='paste'
      if(edge<.04 || abs(y-.85)<.014 || abs(y-.15)<.008)return dark?gold:red
      if(y>.87 || y<.14)return dark?0x80241e:stripe?red:cream
      if(dark && oval(0,.52,.55,.30) && !oval(0,.52,.51,.28))return gold
      if(oval(.21,.66,.12,.05,.16) || oval(.36,.72,.05,.07))return pine
      const t=(.672-y)/.4, width=.213*(1-t*t)
      const d=x-.16+.47*t*t-.122*sin(t*4)
      if(t>0 && t<1 && abs(d)<width)return d>width*.5?0x94201c:d<-.55*width?0xf36930:0xce2c18
      if(stripe && (sprig(-.58,.25)||sprig(.48,.32)))return pine
      if(dark)return oval(0,.52,.50,.27)?0xf6dfa2:0x8e251d
      return stripe?cream:0xfad44d
    }
    case 'bulb':
    case 'herb': {
      const leaf=tile==='herb', key=leaf?pine:0x39372f
      if(edge<.047 || abs(edge-.095)<.011 || abs(y-.33)<.009)return key
      if(y>.81 || y<.15)return abs(x)<.64 && abs(y-.89)<.018?gold:cream
      if(leaf)return sprig(-.1,.35)?pine:0xe6ebbc
      if(oval(0,.69,.045,.097,.52))return pine
      if(oval(0,.527,.23,.123))return 0xba3942
      if(oval(-.16,.52,.18,.106,.11)||oval(.16,.52,.18,.106,-.11))return 0x843442
      return cream
    }
    case 'mill':
      if(y<.12 || y>.88)return gold
      return abs(y-.47-.13*sin(28*x))<.065?cream:navy
    case 'sea':
      if(edge<.046)return gold
      if(oval(.28,.68,.15,.13))return 0xdfaa50
      if(y<.45+.052*sin(7*x))return y<.32+.057*sin(6*x+1)?0x547c92:cream
      return blue
    case 'tea':
      if(edge<.035)return 0xeac7ad
      if(oval(.36,.64,.21,.114))return 0xda6e59
      if(y<.28+.071*sin(x*4+.85))return abs(y-.13)<.008?cream:0x993e36
      if(y<.44+.084*cos(x*3))return 0xd16a53
      return sprig(-.45,.4)?0x835c42:cream
  }
}

// A single atlas for all the wraps and the dry ingredients. Grains get
// their own size, direction and colour instead of tinting the glass.
const tiles=['nectar','pepper','chilli','paste','bulb','herb','mill','sea','tea',
  'flakes','ground','leaves','salt']
const cell=128, side=4*cell, gutter=6
const grain={
  flakes:[0x6b2914,0x411c10,0xac4318,0xc5732b,0xeeb966],
  ground:[0xf2b327,0xe49313,0xe8a12b,0xf0b839,0xdb8710],
  leaves:[0x6d623a,0x383f23,0x72672a,0xa89452,0x475332],
  salt:[0xe6e3d7,0xd9d7ce,0xf7f6e9,0xf9f7ec,0xeae4d6]
}
let atlas
function makeAtlas(){
  const data=new Uint8ClampedArray(4*side*side).fill(255), rand=seeded(20617)
  const mean={}, linear=Array.from({length:256},(_,i)=>new T.Color(i<<16).r)
  for(const [k,key] of tiles.entries()){
    const ox=k%4*cell, oy=Math.floor(k/4)*cell
    const inked=new Uint32Array(cell*cell), palette=grain[key]
    if(palette){
      inked.fill(palette[0])
      const coarse=key==='flakes'||key==='leaves'
      for(let j=0;j<(coarse?2300:10500);j++){
        const cx=rand()*cell, cy=rand()*cell, angle=rand()*tau
        const a=sin(angle), b=cos(angle), r=coarse?1+rand()*2.4:1.15
        const w=r*(key==='leaves'?.23:.47)
        const color=palette[1+Math.floor(rand()**1.4*4)]
        for(let y=max(0,Math.floor(cy-r));y<min(cell,cy+r);y++)
          for(let x=max(0,Math.floor(cx-r));x<min(cell,cx+r);x++){
            const dx=x-cx, dy=y-cy
            if(((dx*a+dy*b)/r)**2+((dx*b-dy*a)/w)**2<1)inked[y*cell+x]=color
          }
      }
    }
    const c=new T.Color(0,0,0)
    const unit=t=>min(1,max(0,(t-gutter)/(cell-2*gutter-1)))
    for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
      const rgb=palette?inked[y*cell+x]:ink(key,2*unit(x)-1,unit(y))
      const delta=(rand()+rand()-1)*(palette?31:8), j=4*((oy+y)*side+ox+x)
      data[j]=(rgb>>16)+delta
      data[j+1]=((rgb>>8)&255)+delta
      data[j+2]=(rgb&255)+delta
      c.r+=linear[data[j]]; c.g+=linear[data[j+1]]; c.b+=linear[data[j+2]]
    }
    mean[key]=c.multiplyScalar(1/(cell*cell))
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),side,side)
  map.name='Pantry · botanical prints and spice grains'
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return {map,mean,materials:new Map()}
}

function printed(tile,color=0xffffff){
  atlas??=makeAtlas()
  // Assign the large typed array after the kit has keyed the base finish.
  const key=tile+color
  if(!atlas.materials.has(key)){
    const m=mat(color,{roughness:grain[tile]?.83:.52}).clone()
    m.name='Pantry · '+tile
    m.map=atlas.map
    m.userData.bakeColor=m.color.clone().multiply(atlas.mean[tile]).getHex()
    atlas.materials.set(key,m)
  }
  return atlas.materials.get(key)
}
function uv(tile,u,v){
  const k=tiles.indexOf(tile), a=gutter+.5, span=cell-2*a
  return [(k%4*cell+a+span*u)/side,(Math.floor(k/4)*cell+a+span*v)/side]
}

// The glass, contents and print share the same angular samples. This keeps
// a thin paper edge flush even across the rounded corners of a square jar.
function outline(i,n,r,power){
  const a=tau*(i/n-.5)
  const q=t=>abs(t)<1e-9?0:r*signed(t,power)*mm
  return [q(sin(a)),q(cos(a))]
}
function vessel(g,m,n,power,profile,grainTile,tilt=0){
  // A short final rise isolates the normal of a sloping powder surface
  // from the much taller vertical face pressed against the glass.
  if(grainTile){
    const [r,h]=profile.at(-2)
    profile.splice(-2,0,[r,h-3])
  }
  const height=[0]
  for(let j=1;j<profile.length;j++){
    const [r,y]=profile[j], [prev,h]=profile[j-1]
    height.push(height[j-1]+hypot(r-prev,y-h)*mm)
  }
  const perimeter=tau*max(...profile.map(row=>row[0]))*mm
  return sheet(g,m,n,profile.length-1,(u,v,i,j)=>{
    const [r,y,p=power]=profile[j], [x,z]=outline(i,n,r,p)
    const mound=grainTile && (j===2||j===3)?tilt*(sin(tau*u+.74)+.19*cos(tau*u*3)):0
    const tc=grainTile?uv(grainTile,u,[0,.03,.89,.92,1][j]):[u*perimeter,height[j]]
    return [x,(y+mound)*mm,z,...tc]
  },1,1,true)
}

function label(g,tile,n,power,r,bottom,top,half){
  const points=[], length=[0]
  for(let j=0;j<=2*half;j++){
    const [x,z]=outline(n/2+j-half,n,r+.39,power)
    if(j)length.push(length[j-1]+hypot(x-points[j-1][0],z-points[j-1][1]))
    points.push([x,z])
  }
  const wrap=sheet(g,printed(tile),half*2,1,(u,v,i)=>{
    const [x,z]=points[i]
    return [x,(bottom+v*(top-bottom))*mm,z,...uv(tile,length[i]/length.at(-1),v)]
  })
  wrap.name='Printed paper · '+tile
}

// Moulded screw closures have straight flutes below a narrow polished lip.
// One small repeating tangent map avoids dozens of ribs on each screw cap.
let knurl
function grip(){
  if(knurl)return knurl
  const bytes=new Uint8Array(8*8*4)
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const t=y>0&&y<7?.58*sin(tau*x/8):0
    bytes.set([128+125*t,128,128+127*Math.sqrt(1-t*t),255],4*(8*y+x))
  }
  knurl=new T.DataTexture(bytes,8,8)
  knurl.name='Fine vertical lid flutes'
  knurl.wrapS=T.RepeatWrapping
  knurl.magFilter=T.LinearFilter
  knurl.minFilter=T.LinearMipmapLinearFilter
  knurl.generateMipmaps=true
  knurl.needsUpdate=true
  return knurl
}
function spin(g,m,n,profile){
  return turn(g,m,0,0,0,profile.map(([r,y])=>[r*mm,y*mm]),n)
}
function closure(g,n,r,h,depth,color,metal=false,rear=false){
  const base=h-depth
  const m=metal?mat(color,{roughness:.275,metalness:.64}):
    mat(color,{roughness:.38,normalMap:grip()})
  const roll=metal?[[r+.65,base+1],[r+.65,base+2.3],[r,base+3]]:[[r,base+1.2]]
  const lip=rear?[]:[[r-3,h],[r-4,h-.7]]
  const top=spin(g,m,n,[
    [.2,base],[r-1,base],...roll,[r,h-1.35],[r-1.35,h],...lip,[.2,h-(rear?0:.7)]
  ])
  top.name=metal?'Rolled metal lid':'Fluted screw cap'
  if(!metal){
    const tc=top.geometry.attributes.uv, ribs=Math.round(r*tau/2)
    for(let i=0;i<tc.count;i++){
      const j=Math.floor(i/(n+1))
      tc.setXY(i,ribs*(i%(n+1))/n,j<3?.025*j:.93+.01*j)
    }
  }
}

// Dimensions in millimetres. A narrow standing ring touches the board.
// Liquids stay level, dry spices settle at different slopes below the shoulder.
const glass=mat('glass',{color:0xb3bbae,roughness:.117,opacity:.19,metalness:.06})
function jar(p,name,x,z,yaw,opts){
  const g=group(p,name,x*mm,0,z*mm,yaw)
  const {r,h,cap,depth=16,metal=false,power=1,level,tile,color=0xffffff,
    print,neck=r*.76,s=h-depth-19,neckY=h-depth-6,band,fluted=false,n=16}=opts
  const base=h-depth
  const body=[[.2,3],[r*.72,3],[r*.81,0],[r*.91,0],[r,4]]
  if(fluted)for(const y of [54,68,82,96])body.push([r,y-3],[r-1.1,y],[r,y+3])
  body.push([r,s],[r-.95,s+4],[neck,neckY,1],[neck,base-4,1],
    [neck+1.3,base-2.8,1],[neck,base,1])
  vessel(g,glass,n,power,body).name='Clear shoulder and pressed heel'
  const filling=tile?printed(tile,color):mat(color,{roughness:.235})
  vessel(g,filling,n,power,[[r*.7,3],[r-1.8,6],[r-1.8,level],[.25,level+(tile?1.5:-.5)]],
    tile,tile?min(4,r*.12):0).name=tile?'Ground contents · '+tile:'Liquid and meniscus'
  if(print)label(g,print[0],n,power,r,...print.slice(1))
  if(band){
    const [dye,y,height]=band
    spin(g,mat(dye,{roughness:.36}),n,[[neck+.36,y],[neck+.36,y+height]])
  }
  closure(g,n,neck+2.15,h,depth,cap,metal)
}

function mill(p){
  const g=group(p,'Sea salt mill',553*mm,0,278*mm,.24)
  vessel(g,glass,16,1,[[.2,3],[21,3],[24,0],[28,0],[30,4],[30,32],[28,43],
    [22,55],[19,68],[19,76],[23,83],[23,91]]).name='Waisted grinder'
  vessel(g,printed('salt'),16,1,[[20,3],[28,6],[28,27],[.25,29]],'salt',2.3)
  label(g,'mill',16,1,23,83,91,7)
  spin(g,mat(navy,{roughness:.32}),16,[[.2,76],[18.5,76],[21.5,81],[21.5,91]])
  spin(g,mat(white,{roughness:.32}),16,[[.2,91],[25,91],[28,94],[30,113],[30,124],
    [29,126],[28,127],[30,128],[30,138],[28,141],[.2,141]])
}

function tea(p){
  const g=group(p,'Folded tea carton',.621,0,.249,-.19)
  box(g,mat('paper',{color:cream}),0,.069,0,.057,.138,.065,.001,1)
  box(g,0xb35942,0,.1384,0,.056,.0008,.064)
  box(g,'paper',0,.1391,-.001,.056,.0006,.063)
  for(const side of [false,true]){
    const panel=group(g,'Tea print',0,0,0,side?Math.PI*.5:0)
    sheet(panel,printed('tea'),1,1,(u,v)=>[
      (u-.5)*(side?.063:.055),.001+.136*v,side?.02885:.03285,...uv('tea',u,v)
    ])
  }
}

// The partly concealed row reads mostly as shoulders and staggered caps.
// Use the colour of the packed contents behind the glossy surface here.
function reserves(p){
  function stock(name,x,z,yaw,r,h,dye,cap,print,tall=false){
    const g=group(p,name,x*mm,0,z*mm,yaw)
    const neck=r*(tall?.41:.78), base=h-(tall?25:21), s=base-(tall?64:24)
    spin(g,mat(dye,{roughness:.22}),12,[[r*.81,0],[r,5],[r,s],[r-.9,s+5],
      [neck,base-(tall?36:8)],[neck,base]])
    label(g,print,12,1,r,14,s-7,4)
    closure(g,12,neck+2,h,h-base,cap,false,true)
  }
  stock('Dark soy',132,142,.34,35,212,0x39231c,0x336343,'pepper',true)
  stock('Peppercorns',267,161,-.15,33,164,0x37291e,black,'bulb')
  stock('Onion powder',344,166,.55,37,175,0xd6bd91,black,'bulb')
  stock('Dried parsley',423,82,-.43,41,231,0x758059,0x445634,'herb')
  stock('Cumin',426,178,.17,29,151,0x96703e,black,'chilli')
  stock('Sea salt canister',515,139,-.26,38,204,0x6b7894,navy,'sea')
  stock('Paprika',688,109,-.52,45,222,0x9a3a21,black,'paste')
  stock('Seasoning blend',774,165,.27,35,200,0xa9794f,blue,'sea')
}

// Lower bay only. Local x = -19..837, z = 16..328, y = 0..264 mm.
// The turn back towards the fridge at 1:15 shows the front row most clearly.
export function spices(shelves){
  const p=group(shelves,'Spices, sauces and preserves')
  jar(p,'Ribbed honey jar',22,265,1.27,{r:32,h:142,depth:13,level:41,neck:21,
    fluted:true,cap:0xd4bd87,metal:true,color:0x99551b,print:['nectar',24,108,3]})
  jar(p,'Chilli oil',81,248,-1.07,{r:22,h:188,level:63,s:98,neck:10,neckY:132,
    band:[gold,137,21],cap:0x708233,color:0x873916,print:['pepper',21,88,4]})
  jar(p,'Hot sauce',133,267,.15,{r:21,h:198,depth:22,level:94,s:110,neck:10,neckY:137,
    band:[0xc78b2b,140,25],cap:0x512824,color:0xaa3914,print:['pepper',15,99,5]})
  jar(p,'Crushed red pepper',212,259,-.34,{r:45,h:184,depth:24,power:.34,neck:34,
    level:134,tile:'flakes',cap:black,print:['chilli',17,123,2]})
  jar(p,'Garlic salt',307,282,-.11,{r:25,h:134,power:.28,level:91,cap:white,
    tile:'salt',color:0xe8d8b3,print:['bulb',12,92,2]})
  jar(p,'Mixed herbs',366,248,.16,{r:24,h:127,power:.35,level:76,cap:white,
    tile:'leaves',print:['herb',16,84,2]})
  jar(p,'Turmeric',423,284,-.2,{r:26,h:128,power:.42,level:94,cap:0x778457,
    metal:true,depth:11,tile:'ground'})
  jar(p,'White pepper',488,262,-1.05,{r:26,h:127,power:.46,level:29,cap:0x8c9565,
    metal:true,depth:11,tile:'salt',color:0xd4c3a5,print:['bulb',12,87,2]})
  mill(p)
  tea(p)
  jar(p,'Red pepper paste',713,258,-.08,{r:49,h:117,neck:40,level:73,cap:0xc22d22,
    metal:true,depth:13,color:0x8e2918,print:['paste',17,79,6],n:20})
  jar(p,'Garlic powder',798,280,.21,{r:25,h:140,power:.29,level:84,cap:white,
    tile:'salt',color:0xd6b581,print:['bulb',13,94,2]})
  reserves(p)
  return p
}
