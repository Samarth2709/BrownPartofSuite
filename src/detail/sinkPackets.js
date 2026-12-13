import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {seeded, tau} from '../common/forms.js'

const {abs, sin, cos, min, max, exp, floor, ceil} = Math
const bell = x => exp(-x*x)

// Sections in mm, from the spread foot through the doubled film at the cut.
// Height, half width, half depth, sideways drift, fore/aft drift. Each bag
// takes a different set under gravity, especially the low, folded red one.
const blue = {
  name:'Blue wrap · buckled shoulder', x:.53, z:.028, yaw:-.22,
  seed:2, slope:-16, roughness:.39, tint:0x6c84af, rows:[
    [0,45,33,0,0],[3,51,38,-1,0],[10,54,42,-3,0],[18,56,46,-4,0],
    [28,55,45,-5,0],[38,53,41,-4,-1],[47,46,39,0,-3],[54,48,40,1,-2],
    [66,49,42,2,-1],[74,44,37,4,-3],[81,45,38,6,-4],[90,47,36,6,-3],
    [101,46,31,7,0],[112,46,26,6,3],[121,47,20,5,6],[128,49,12,4,8],
    [132,50,6,3,9],[135,51,1.2,3,10],[137,51,.44,3,11],
    [139,51,.85,3,12],[144,52,.42,3,16],[146,52,.36,3,18]
  ]
}
const ivory = {
  name:'Ivory gusset · folded side facing out', x:.653, z:.058, yaw:-.805,
  seed:4, slope:4, roughness:.47, tint:0xf3e7d2, rows:[
    [0,34,42,0,0],[3,39,46,0,0],[10,41,50,0,0],[19,40,52,1,-1],
    [32,39,50,2,-1],[47,40,49,3,0],[62,40,46,3,1],[74,39,42,5,0],
    [88,41,41,6,-1],[105,42,38,7,0],[122,43,33,8,1],[140,44,30,9,0],
    [158,45,23,10,0],[174,46,17,11,0],[185,46,11,12,0],[194,47,6,13,-1],
    [201,48,1.5,14,-3],[204,48,.45,14,-4],[207,48,1,14,-5],
    [210,48,.45,14,-6],[221,48,.37,15,-10],[227,48,.32,16,-13]
  ]
}
const scarlet = {
  name:'Scarlet wrapper · turned up corner', x:.826, z:.048, yaw:-.21,
  seed:5, slope:22, roughness:.31, tint:0xbe3a2e, rows:[
    [0,65,36,0,0],[2,73,43,1,0],[6,79,49,2,1],[12,83,52,2,0],
    [17,82,51,2,0],[22,80,47,1,-2],[27,74,45,-1,-4],[32,69,39,-4,-6],
    [36,62,33,-9,-8],[40,57,26,-13,-8],[44,53,23,-16,-6],
    [48,49,20,-20,-3],[52,46,15,-24,0],[56,42,10,-28,2],
    [60,39,5,-32,4],[63,37,1.1,-34,5],[65,36,.45,-35,6],
    [67,35,.76,-36,7],[71,34,.4,-37,9],[76,34,.36,-38,13]
  ]
}
const gold = {
  name:'Claret and gold · resting against divider', x:.851, z:-.062, yaw:.32,
  seed:6, slope:23, roughness:.35, tint:0xc29564, rows:[
    [0,41,25,0,0],[3,43,29,-1,0],[9,48,32,0,0],[18,51,34,0,0],
    [26,50,34,1,0],[35,47,32,3,0],[43,50,33,5,1],[54,51,34,9,2],
    [66,49,33,13,6],[81,48,33,18,11],[99,47,32,25,18],[117,47,30,31,25],
    [135,49,28,37,32],[154,50,25,42,39],[170,54,21,47,45],[185,57,16,51,50],
    [195,60,10,53,53],[202,62,4,54,55],[205,63,.66,55,56],
    [207,63,.8,56,56.5],[210,63,.41,57,57],[218,64,.36,59.75,58]
  ]
}

// Unlettered flat artwork wraps from the front across the gusset to the
// back. The last few mm at each end are embossed by the sealing jaws.
const films = new Map()
function stock(bag,perimeter,length) {
  if(films.has(bag))return films.get(bag)
  const w=512,h=bag===scarlet?160:bag===blue?256:384
  const ink=new Uint32Array(w*h),rand=seeded(2201+bag.seed)
  const cream=0xfff2d9, wine=0x812327, wheat=0xe6ae53, cocoa=0x6d4836
  const rect=(x,y,a,b,c)=>{
    for(let j=max(0,y);j<min(h,y+b);j++)ink.fill(c,j*w+x,j*w+x+a)
  }
  function oval(x,y,a,b,c,angle=0) {
    const r=max(a,b), A=cos(angle),B=sin(angle)
    for(let j=max(0,floor(y-r));j<=min(h-1,ceil(y+r));j++)
      for(let i=max(0,floor(x-r));i<=min(w-1,ceil(x+r));i++){
        const s=i-x,t=j-y
        if(((s*A+t*B)/a)**2+((t*A-s*B)/b)**2<1)ink[j*w+i]=c
      }
  }
  function grain(x,y,k,c) {
    for(let i=0;i<5;i++)for(const side of [-1,1])
      oval(x+side*8*k,y+i*12*k,4*k,10*k,c,-side*.74)
    oval(x,y+60*k,4*k,10*k,c)
  }
  if(bag===blue){
    ink.fill(0x507ab6)
    rect(0,193,w,63,0x3f659b)
    for(const x of [91,347]){
      oval(x+24,52,116,53,0x9fc2de,.36)
      oval(x+18,43,115,51,0x3865a7,.36)
      oval(x+48,9,68,25,0xe2e4da,.55)
      for(let i=0;i<7;i++){
        const a=(i-3)*.44
        oval(x-29+32*sin(a),133+27*cos(a),6,19,cream,-a)
      }
      oval(x-29,129,22,19,0xbc6534)
      oval(x-26,133,16,13,wheat)
      for(let i=0;i<9;i++)oval(x+52+4*sin(i),94+i*12,2,3,0xa0c6e7)
    }
    for(const x of [211,467]){
      oval(x,194,37,34,0x304e7e)
      grain(x,177,.62,0x9bb4c8)
    }
  } else if(bag===ivory){
    ink.fill(0xf8efdd)
    for(let i=0;i<68;i++){
      const x=12+rand()*478,y=rand()*326,a=rand()*tau
      oval(x,y,7,16,0xcb8a48,a)
      oval(x+2,y+2,6,14,0xf3c676,a)
      oval(x+2,y+3,4,10,0xf7e3ae,a)
    }
    oval(85,214,73,97,cream)
    grain(85,165,1.4,0xb57937)
    for(const x of [216,472]){
      rect(x-34,58,68,241,0xae9780)
      rect(x-32,60,64,237,0xeee6d6)
      for(let i=0;i<24;i++){
        const y=74+9*i
        rect(x-27,y,29+i%5*3,i%6?2:4,i%6?0x9a887c:cocoa)
        rect(x+17,y,10,2,0x938070)
      }
      rect(x-20,352,40,3,0xc8bda8)
      oval(x,360,7,5,0x955242)
    }
  } else if(bag===scarlet){
    ink.fill(0xc53428)
    for(const x of [87,343]){
      oval(x,65,94,41,0xd9572c,-.13)
      oval(x,62,91,39,0xb72a23,-.13)
      oval(x-17,59,53,33,wine)
      for(let i=0;i<7;i++){
        const a=(i-3)*.48
        oval(x-17+34*sin(a),55+21*cos(a),3,10,i%2?wheat:cream,-a)
      }
    }
    rect(0,134,w,3,0x922024)
  } else {
    ink.fill(0x9c2925)
    rect(0,95,w,243,0xeacd87)
    rect(0,101,w,4,0xb18144)
    rect(0,207,w,6,cocoa)
    for(const x of [88,344]){
      oval(x,351,90,46,wine,-.31)
      oval(x,73,90,55,0x9c2925,-.16)
      grain(x,143,.72,cream)
      for(let i=0;i<17;i++){
        const a=i*tau/17
        oval(x+47*sin(a),259+33*cos(a),2,9,cocoa,-a)
      }
      oval(x,259,35,23,0xaf6631)
      oval(x,259,28,18,cream)
      oval(x,259,19,11,wheat)
    }
    for(const x of [216,472]){
      rect(x-32,116,64,88,0xad7840)
      for(let i=0;i<6;i++)rect(x-25,129+i*11,49-i%3*5,3,0xf7d897)
      grain(x,235,1,0x8c4831)
    }
  }
  const rgba=new Uint8ClampedArray(4*ink.length)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=j*w+i,c=ink[p],end=min(h-j-1,j)
    const crimp=end<3?12:end<13?(i%4===1?-13:i%4===2?11:0):end===13?-21:0
    const d=crimp+6*(rand()+rand()-1)
    rgba[4*p]=(c>>16)+d
    rgba[4*p+1]=((c>>8)&255)+d
    rgba[4*p+2]=(c&255)+d
    rgba[4*p+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(rgba.buffer),w,h)
  map.name=bag.name
  map.colorSpace=T.SRGBColorSpace
  map.repeat.set(1/perimeter,1/length)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  const m=mat('vinyl',{map,color:0xffffff,roughness:bag.roughness,metalness:0,
    userData:{bakeColor:bag.tint}})
  films.set(bag,m)
  return m
}

function packet(p,bag) {
  const {rows,seed,slope}=bag, last=rows.length-1, height=rows[last][0]
  const n=18,k=4,perimeter=4*(rows[3][1]+rows[3][2])*.001
  const dist=[0]
  for(let j=1;j<=last;j++){
    const [h,,d,x,z]=rows[j], [a,,b,u,v]=rows[j-1]
    dist.push(dist[j-1]+.001*Math.hypot(h-a,d-b,x-u,z-v))
  }
  const length=dist[last], pos=[], uv=[], index=[]
  // s spans the face, r runs back to front. Opposing panels share the
  // wavy seal line. The side pleat closes gradually as the film pinches.
  function point(s,r,j) {
    const [h,w,d,dx,dz]=rows[j], t=h/height, edge=s**4
    const loose=min(1,h/15,d/13), seal=bell((1-t)/.16)
    const ripple=sin(10*s+seed+5*t)+.52*cos(21*s-8*t+seed)
    const wave=sin(8*t+seed+4*s)+.42*sin(19*t-6*s)
    const pull=(centre,slope,width)=>{
      const q=(t-centre-slope*s)/width
      return bell(q)-.65*bell(q-1.3)
    }
    const pinch=pull(.38,.18,.047)*bell((s+.65)/.59)
      +pull(.62,-.21,.05)*bell((s-.66)/.51)
      +.63*pull(.19,-.12,.035)*bell((s-.52)/.56)
    const pleat=bell((s+.38-.15*sin(6*t+seed))/.12)*bell((t-.71)/.23)
    const depth=d*(1-edge*(bag===ivory?.26:.49)*loose)
      +loose*(1-.65*edge)*(1.55*ripple+1.8*wave-6*pinch-4.6*pleat)
    const tuck=(1-abs(r))*loose*min(6,max(0,(d-5)*.3))
    const x=dx+s*(w+edge*loose*1.6*wave-tuck)+.7*seal*ripple
    const foot=max(0,1-h/8)*max(0,edge-.55)*2.5
    const y=h+foot+slope*s*t**2+min(1,h/18)*(bag===scarlet?.55:1)*(1.35*ripple+1.6*wave)
    const z=dz+r*depth+loose*(1.6*wave+.8*ripple)+seal*(2.65*ripple+1.12*cos(24*s))
    return [x*.001,y*.001,z*.001]
  }

  // Duplicate the cut lines for crisp normals and independent UVs, while
  // keeping the complete closed wrapper in one indexed draw.
  // The rear diagonal is mirrored to keep the two sides of each thin
  // heat seal parallel even at the tightest part of a wrinkle.
  function panel(cols,rows,vertex,flip=false) {
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=pos.length/3,b=a+cols+1
      const [s,r,l,u,v]=vertex(i/cols,j/rows,j)
      pos.push(...point(s,r,l))
      uv.push(u*perimeter,v)
      if(i<cols&&j<rows) {
        if(flip)index.push(a,a+1,b+1,a,b+1,b)
        else index.push(a,a+1,b,b,a+1,b+1)
      }
    }
  }
  for(const side of [1,-1]){
    const begin=side>0?0:.5
    panel(n,last,(u,v,j)=>[side*(2*u-1),side,j,begin+u*11/32,dist[j]],side<0)
    panel(k,last,(u,v,j)=>[side,side*(1-2*u),j,begin+(11+u*5)/32,dist[j]])
    panel(n,k,(u,v)=>[2*u-1,side*(1-2*v),side>0?last:0,u*11/32,
      side>0?length-.001*v:.006*v])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const obj=mesh(p,stock(bag,perimeter,length),geo,bag.x,0,bag.z)
  obj.name=bag.name
  obj.rotation.y=bag.yaw
}

export function sinkPackets(s,mid) {
  const p=group(s,'Sink shelf · four packets',0,mid,0)
  for(const bag of [blue,ivory,scarlet,gold])packet(p,bag)
  return p
}
