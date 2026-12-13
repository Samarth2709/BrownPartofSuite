import * as T from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mat, box } from '../kit.js'
import { sheet, turn, tau, seeded } from '../common/forms.js'

const { sin, cos, abs, min, max, sqrt } = Math
const clamp = t => max(0,min(1,t))

// One small sheet of original, unlettered package prints. The corners of
// each design bleed into a gutter so mipmaps keep their colour at a distance.
const size=256, edge=10
let atlas
function artwork() {
  if(atlas) return atlas
  const pixels=new Uint8Array(size*size*6*4)
  const random=seeded(714)
  const tile=new Uint32Array(size*size)
  const cream=0xfaf1d6, leaf=0x4d7039
  function oval(x,y,w,h,color,tilt=0) {
    const dx=cos(tilt),dy=sin(tilt),r=max(w,h)
    for(let j=max(0,Math.floor(y-r));j<=min(size-1,y+r);j++)
      for(let i=max(0,Math.floor(x-r));i<=min(size-1,x+r);i++) {
        const s=i-x,t=j-y
        if(((s*dx+t*dy)/w)**2+((t*dx-s*dy)/h)**2<1)tile[j*size+i]=color
      }
  }
  function band(y,h,color) { tile.fill(color,y*size,(y+h)*size) }
  function store(id) {
    const x0=(id%3)*size,y0=Math.floor(id/3)*size
    for(let j=0;j<size;j++)for(let i=0;i<size;i++) {
      const a=max(edge,min(size-1-edge,i)),b=max(edge,min(size-1-edge,j))
      const c=tile[b*size+a],k=4*(x0+i+(y0+j)*3*size)
      const noise=7*(random()-.5)
      pixels[k]=(c>>16)+noise
      pixels[k+1]=((c>>8)&255)+noise
      pixels[k+2]=(c&255)+noise
      pixels[k+3]=255
    }
  }
  // Olive carton with a sheaf and a bowl of toasted grain.
  tile.fill(0x849948)
  band(151,87,leaf)
  band(147,2,cream)
  band(23,3,0xb5bf6a)
  for(let i=0;i<7;i++) {
    const a=(i-3)*.41
    oval(128+79*sin(a),176+16*cos(a),8,23,cream,-a)
  }
  oval(132,75,97,41,0x576333)
  oval(136,81,94,39,cream)
  oval(136,84,84,33,0xb8762e)
  for(let i=0;i<370;i++) {
    const a=random()*tau,r=sqrt(random())
    oval(136+81*r*sin(a),84+30*r*cos(a),3+3*random(),1+random(),
      [0xf2c765,0xde9f39,0xf3d695,0xba722b][i%4],cos(i))
  }
  for(let i=0;i<4;i++)oval(38+i*12,53-i*4,16,6,i%2?leaf:0x99b349,i*.54-.5)
  store(0)

  // Fresh green wrap. A citrus roundel is offset to the right of the leaves.
  tile.fill(0x427937)
  band(17,13,0xb9bb43)
  band(219,8,0xb3cc6b)
  for(let i=0;i<6;i++)oval(115+22*sin(i),144+41*cos(i),8,27,cream,i*.7)
  oval(146,88,24,58,0xf2df59)
  oval(146,88,20,49,0xc3d84a)
  for(let i=0;i<8;i++)oval(146+12*sin(i*tau/8),88+32*cos(i*tau/8),4,10,0xf7ed97)
  store(1)

  tile.fill(0x284579)
  band(50,127,0x476fa1)
  oval(120,169,173,76,0xadbccb,.18)
  oval(134,162,151,72,0x355689,.18)
  oval(114,112,79,39,0xe9e9d8,.15)
  oval(114,117,67,32,0x4a6993,.15)
  for(let i=0;i<7;i++)oval(81+i*11,105+13*sin(i*.35),4,11,cream,i*.35-1)
  for(const x of [26,212])for(let k=0;k<4;k++)oval(x+4*k,126,1,120,0xc5d3de)
  store(2)

  tile.fill(0xf1d624)
  band(27,6,0xaab22e)
  band(36,2,cream)
  oval(106,116,72,63,0xe9ab27,.34)
  oval(105,128,65,46,0xb74028,.34)
  oval(101,136,59,32,0xe56729,.34)
  for(let i=0;i<6;i++)oval(48+random()*164,167+random()*43,16,7,i%2?cream:0xf0bc50,i)
  store(3)

  tile.fill(0xb88b46)
  band(59,6,0xedc575)
  band(211,9,0x864623)
  oval(128,130,79,98,0x87502a)
  oval(128,130,72,93,0xe5bc61)
  for(let i=0;i<5;i++)oval(128+35*sin(i*1.24),130+44*cos(i*1.24),13,28,0xf6d891,-i*1.24)
  store(4)

  // The paper tube has a white upper band, a dark collar and a pale sunburst.
  for(let y=0;y<size;y++) {
    const t=clamp(y/168)
    band(y,1,(247-39*t)<<16|(177-97*t)<<8|37)
  }
  for(let i=0;i<16;i++)oval(130+27*sin(i*tau/16),41+36*cos(i*tau/16),3,21,0xf5ba4a,-i*tau/16)
  oval(130,41,19,26,0xf7d571)
  band(159,5,0x8d3220)
  band(164,50,0xf9f1df)
  band(214,5,0xa94427)
  band(233,2,0xf2a85a)
  store(5)
  atlas=new T.DataTexture(pixels,3*size,2*size)
  atlas.name='Pantry packaging'
  atlas.colorSpace=T.SRGBColorSpace
  atlas.magFilter=T.LinearFilter
  atlas.minFilter=T.LinearMipmapLinearFilter
  atlas.anisotropy=4
  atlas.generateMipmaps=true
  atlas.needsUpdate=true
  return atlas
}

function printUV(id,u,v) {
  const scale=1-2*edge/size
  return [(id%3+.5+(u-.5)*scale)/3,(Math.floor(id/3)+.5+(v-.5)*scale)/2]
}
function print(id) {
  const film=id===2||id===3
  const bakeColor=[0x8a984d,0x78a441,0x52719d,0xe9cb2d,0xbf914d,0xe3924c][id]
  return mat(film?'vinyl':'paper',{color:0xffffff,map:artwork(),roughness:film?.36:.56,
    metalness:0,userData:{bakeColor}})
}
function printedBox(p,id,y,w,h,d) {
  const obj=box(p,print(id),0,y+h/2,0,w,h,d,.0012,1)
  // Kit boxes share geometry. Keep the sleeve coordinates on this one.
  obj.geometry=obj.geometry.clone()
  const {position,uv}=obj.geometry.attributes
  for(let i=0;i<position.count;i++) {
    const depth=.5-position.getZ(i)/d
    uv.setXY(i,...printUV(id,.5+position.getX(i)/w*(1-.09*depth),
      .5+position.getY(i)/h*(1-.06*depth)))
  }
}
function carton(p) {
  const g=group(p,'Olive grain carton',.048,0,.237,-.064)
  printedBox(g,0,0,.108,.201,.082)
  const card=mat('paper',{color:0x6c883e})
  // Folded end tabs and the shallow crease where the tuck lid closes.
  for(const s of [-1,1])box(g,card,s*.033,.2015,0,.04,.001,.079,.00035,1)
  box(g,card,0,.2025,-.003,.106,.001,.076,.00035,1)
  box(g,card,0,.2025,.0375,.105,.0006,.005).rotation.x=.076
  box(g,mat('paper',{color:0x9ba654}),.0544,.1,-.029,.0008,.197,.015)
}

function wrap(g,id,r,y,h) {
  return sheet(g,print(id),24,1,(u,v)=>{
    const a=tau*(u-.5)
    return [r*sin(a),y+v*h,r*cos(a),...printUV(id,u,v)]
  },1,1,true)
}
function jar(p) {
  const g=group(p,'Red screw lid and green wrap',.154,0,.235,-.16)
  const glaze=mat(0x684829,{roughness:.19})
  turn(g,glaze,0,0,0,[[.001,.002],[.03,.002],[.035,0],[.039,0],[.042,.003],
    [.043,.008],[.043,.023]],24)
  wrap(g,1,.043,.023,.09)
  turn(g,glaze,0,0,0,[[.043,.113],[.043,.118],[.041,.123],[.036,.127],[.036,.132]],24)
  const cap=mat('plastic',{color:0xb83925,roughness:.35})
  turn(g,cap,0,0,0,[[.036,.132],[.041,.132],[.042,.134],[.042,.136]],24)
  sheet(g,cap,96,3,(u,v,i,j)=>{
    // Meet the 24-sided rim exactly at the ends of the finer knurling.
    const r=j===0||j===3 ? .042*cos(tau/48)/cos((i%4-2)*tau/96) : .042+.0009*(i%2)
    return [r*sin(tau*u),[.136,.138,.15,.152][j],r*cos(tau*u)]
  },tau*.042,.016,true)
  turn(g,cap,0,0,0,[[.042,.152],[.041,.154],[.038,.155],[.035,.154],[.001,.154]],24)
}
function canister(p) {
  const g=group(p,'Orange paper canister',.776,0,.231,.2)
  turn(g,'aluminum',0,0,0,[[.001,.002],[.041,.002],[.043,0],[.046,0],
    [.047,.002],[.047,.004],[.046,.005]],24)
  wrap(g,5,.046,.005,.197)
  const lid=mat('plastic',{color:0xe2a25e,roughness:.43})
  turn(g,lid,0,0,0,[[.046,.202],[.048,.202],[.049,.203],[.049,.206],[.048,.207],
    [.048,.216],[.047,.218],[.044,.218],[.042,.216],[.001,.216]],24)
}

function stack(p) {
  const g=group(p,'Stack with ochre paper collar',.673,0,.222,.065)
  const pitch=.0155
  for(let i=0;i<11;i++) {
    const tone=[0xc38f45,0xd6a155,0xd19b4c,0xc99347][i%4]
    const layer=group(g,'Folded square',.001*sin(i*2),i*pitch,.0009*cos(i),.022*sin(i*4))
    box(layer,mat('paper',{color:tone}),0,pitch/2,0,.081,pitch,.076,.003,1)
    // The doubled-over edge catches a thin pale line above each crease.
    box(layer,mat('paper',{color:0xe3bc73}),0,.008,.0384,.078,.003,.0008,.0003,1)
  }
  printedBox(g,4,11*pitch,.082,.039,.078)
  box(g,mat('paper',{color:0xbc8749}),0,11*pitch+.0395,0,.08,.001,.076,.0004,1)
}

// Shared cut line for both skins. The two short ends are heat sealed,
// with an outer strip of film that fans out beyond the pinched seam.
const rows=[-1,-.94,-.81,-.59,-.34,-.11,.14,.39,.63,.82,.95,1]
const cols=[-1,-.96,-.91,-.86,-.77,-.64,-.49,-.34,-.21,-.08,.05,
  .17,.3,.44,.57,.68,.78,.86,.91,.96,1]
function packet(p,name,x,y,z,yaw,w,h,d,phase,id) {
  const g=group(p,name,x,y,z,yaw)
  const yellow=id===3
  const film=id===null?mat('vinyl',{color:0xdcded7,roughness:.38}):print(id)
  const n=cols.length-1,k=rows.length-1
  function skin(i,j,side) {
    const s=cols[i], t=rows[j],a=abs(s),b=abs(t)
    const r=sin(13*s+5*t+phase)+.4*cos(21*t-6*s+phase)
    const crease=abs(sin(6*s-4*t+phase+.6*r))-.64
    const end=clamp((a-.72)/.18)
    const lip=clamp((a-.91)/.09)
    const x=.5*w*s+.0016*a*a*r
    const z=.5*d*t*(.93+.057*end+.025*r)+.002*sin(6*s+phase)
    // Squeezed flat in the middle of the stack. Only the last packet
    // has room for a loose, upturned corner near the ochre stack.
    const fold=.48+.074*r+.12*crease+.07*sin(9*t+phase)*lip
    const lift=.045*max(0,s+.14)**2
    const seam=yellow?max(.006,h*(fold+.34*s)+lift):h*fold
    let top=h
    if(yellow)top=seam+.033+.009*r+.016*crease
    else if(y>0&&id!==null)top+=.005*r+.009*crease-.007*s*s
    const fullness=yellow ? clamp(1.14-1.57*a**3-1.05*b**3+.081*crease+.02*r)
      : clamp(1.37-1.65*a**4-1.12*b**4+.16*crease+.064*r)
    const pressed=a>=.91||b===1
    const air=pressed?0:fullness
    const limit=side>0?top:0
    const py=seam+(limit-seam)*air+side*.00048*(1-air)
    const uv=id===null?[x,z]:printUV(id,(s+1)/2,(1-t*side)/2)
    return [x,py,z,...uv]
  }
  for(const side of [1,-1]) {
    const panel=sheet(g,film,n,k,(u,v,i,j)=>skin(i,k-j,side))
    const {geometry}=panel
    // Use the same diagonals through every fold on the two skins.
    if(side<0) {
      geometry.index.array.reverse()
      geometry.computeVertexNormals()
    }
    // Split the normals where the loose film doubles back. Work in mm
    // for the position hash so it cannot join opposite sides of a wrinkle.
    if(yellow||id===2&&y>0) {
      const folded=toCreasedNormals(geometry.scale(1000,1000,1000),1.15)
      panel.geometry=mergeVertices(folded.scale(.001,.001,.001),1e-6)
    }
  }
  // A separate normal along the very thin perimeter preserves the sharp fold.
  const rim=[]
  for(let i=0;i<n;i++)rim.push([i,k])
  for(let j=k;j>0;j--)rim.push([n,j])
  for(let i=n;i>0;i--)rim.push([i,0])
  for(let j=0;j<k;j++)rim.push([0,j])
  const seal=mat('vinyl',{color:yellow?0xf2ce49:0xb7c2cf,roughness:.42})
  sheet(g,seal,rim.length,1,(u,v,i)=>{
    const [x,y,z]=skin(...rim[i%rim.length],v?1:-1)
    return [x,y,z]
  },2*(w+d),.001,true)
}

function gatheredBag(p) {
  const g=group(p,'Tied bag tucked behind the packets',.458,0,.091)
  // Radius, height and lateral drift through the gathered neck.
  const profile=[[.001,0,0],[.033,0,0],[.042,.007,0],[.044,.026,0],
    [.042,.048,.002],[.034,.069,.002],[.023,.084,.001],[.009,.098,-.004],
    [.009,.103,-.004],[.015,.117,-.007],[.024,.131,-.016],[.028,.148,-.023]]
  const wax=mat('vinyl',{color:0xedeae2,roughness:.44,metalness:0,side:T.DoubleSide})
  sheet(g,wax,20,profile.length-1,(u,v,i,j)=>{
    const [r,y,dx]=profile[j],a=u*tau
    const gather=sin(6*a-4*v)+.61*cos(9*a+8*v)
    const pinch=j===7||j===8
    const radial=r*(1+(pinch?0:.08+.094*v**4)*gather)
    return [dx+radial*sin(a),y+(pinch||j<2?0:.0024)*gather*(j===11?1.8:1),
      (pinch?1:.79)*radial*cos(a)]
  },.24,.18,true)
  turn(g,mat('plastic',{color:0x9d7550}),-.004,.098,0,
    [[.009,0],[.011,0],[.011,.005],[.009,.005]],20)
}

// The common shelf group already includes the 19 mm thickness of the board.
export function dryGoods(shelves,shelf2) {
  const p=group(shelves,'Middle shelf · dry goods',0,shelf2,0)
  carton(p)
  jar(p)
  packet(p,'Indigo packet',.319,0,.224,-.048,.204,.039,.143,1.8,2)
  packet(p,'Pale folded wrapper',.33,.039,.221,.063,.198,.018,.134,3.3,null)
  packet(p,'Blue packet',.324,.057,.22,.092,.216,.044,.138,5.6,2)
  gatheredBag(p)
  packet(p,'Crumpled yellow packet',.537,0,.224,-.11,.162,.085,.132,4.2,3)
  stack(p)
  canister(p)
  return p
}
