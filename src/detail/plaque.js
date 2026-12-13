import * as T from 'three'
import { box, group, mat, mesh, uv } from '../kit.js'
import { seeded, sheet, turn } from '../common/forms.js'

// All offsets are relative to the outside face of the swinging leaf, +Z out.
// Trace the raised characters in millimetres so their counters and stroke
// widths stay the same on machines with different fonts.
function number(p) {
  const h = new T.Shape()
  h.moveTo(0,0)
  for (const [x,y] of [[3,0],[3,11],[13.4,11],[13.4,0],[16.5,0],[16.5,24],
    [13.4,24],[13.4,14],[3,14],[3,24],[0,24]]) h.lineTo(x,y)
  const two = new T.Shape()
  two.moveTo(20,0).lineTo(20,2.2).lineTo(26.8,9.8)
    .bezierCurveTo(35,19,29,24.9,21.1,19.2).lineTo(20.1,21.6)
    .bezierCurveTo(29,28.9,40.3,20.6,29.1,8.2)
    .lineTo(24.2,2.8).lineTo(34.5,2.8).lineTo(34.5,0)
  const zero = new T.Shape()
  zero.absellipse(44.5,12,7.7,12.3,0,2*Math.PI)
  zero.holes.push(new T.Path().absellipse(44.5,12,4.6,9.6,0,2*Math.PI,true))
  const six = new T.Shape()
  six.moveTo(68.7,24.3).lineTo(68.7,21.6)
    .quadraticCurveTo(60.3,21.3,59,13.5)
    .bezierCurveTo(63,18.1,70.5,15.5,70.5,8)
    .bezierCurveTo(70.5,-3.4,55.4,-3.7,55.4,9.7)
    .quadraticCurveTo(55.4,23.8,68.7,24.3)
  six.holes.push(new T.Path().absellipse(63,7.8,4.4,5.4,0,2*Math.PI,true))
  const g = new T.ExtrudeGeometry([h,two,zero,six],{depth:1.05,bevelEnabled:false,curveSegments:9})
  g.scale(.001,.001,.001)
  mesh(p,mat(0xfffcf3,{roughness:.49}),uv(g),-.062,.043,.0098).name='Sign · H206'

  // Five cells of tactile relief below the lettering.
  const dot = new T.CircleGeometry(.00088,7)
  dot.attributes.position.setZ(0,.00059)
  dot.computeVertexNormals()
  const ink = mat(0x343133,{roughness:.36})
  const cells = [0x13,0x3c,0x03,0x1a,0x0b]
  cells.forEach((bits,i)=>{
    for(let k=0;k<6;k++) if(bits & (1<<k))
      mesh(p,ink,dot,-.0607+.0062*i+(k>2 ? .00245 : 0),.0336-.00245*(k%3),.0098)
  })
}

function fittings(p) {
  const sign = group(p,'Room plaque · H206',-.008,1.458)
  sign.rotation.z=-.037
  box(sign,0x242223,0,0,.0034,.150,.159,.0068,.00065,1)
  box(sign,mat(0x343233,{roughness:.416}),0,0,.0083,.151,.160,.003,.00065,1)
  number(sign)

  const eye = group(p,'Peephole',-.008,1.5605)
  // Spun lip, recessed seat and convex lens. Each profile runs inwards
  // from the widest part of the bezel toward the optical axis.
  const ring = (m,profile)=>turn(eye,m,0,0,0,profile,22).rotateX(Math.PI/2)
  ring(mat(0xe2dfd6,{metalness:.56,roughness:.29}),[
    [.013,0],[.013,.0019],[.0123,.0035],[.0111,.0043],
    [.0098,.0043],[.0093,.0038],[.0093,.0023]
  ])
  ring(mat(0x777571,{metalness:.53,roughness:.39}),[
    [.0093,.0023],[.008,.0023],[.0074,.0031],[.0066,.0031]
  ])
  const radius=.0175, arc=Math.asin(.0066/radius)
  const lens = new T.SphereGeometry(radius,22,3,0,2*Math.PI,0,arc).rotateX(Math.PI/2)
  const center=.0031-radius*Math.cos(arc)
  mesh(eye,mat(0xc4bdb1,{roughness:.15,metalness:.24}),lens,0,0,center)
  const glint = mesh(eye,0xfff4df,new T.CircleGeometry(.0011,9))
  const axis = new T.Vector3(.12,.15,.98).normalize()
  glint.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis)
  glint.position.copy(axis).multiplyScalar(radius)
  glint.position.z+=center

  const flake = new T.Shape()
  flake.moveTo(-7,.3)
  for(const [x,y] of [[-3,1.1],[0,2],[2.2,1.4],[5,1.6],[6,-.3],[5.4,-1.5],
    [2,-1.3],[.2,-1.7],[-3.6,-.6]]) flake.lineTo(x,y)
  const chip = new T.ShapeGeometry(flake).scale(.001,.001,.001)
  const scuff=mesh(p,0xaaa99e,uv(chip),-.119,1.356,.00016)
  scuff.name='Chipped paint'
  scuff.rotation.z=-.083
}

// One opaque, mipmapped print atlas. Coordinates within a ticket run from
// the upper left. The two columns are ordered top to bottom, left first.
const W=640, H=216
const cards = [
  // x, y, roll, left curl at bottom/top, right curl at bottom/top, EC ink
  [-.108,1.211,-.073, .13,.08, .20,1.30, 0xeb393c],
  [-.108,1.120,-.046, 1.52,.94, .42,.12, 0xffefe2],
  [ .139,1.267,-.048, .83,.66, .26,.93, 0xe5393b],
  [ .143,1.184,-.047, 1.23,.96, .27,.13, 0xe8403c],
  [ .137,1.102,-.093, 2.22,2.65, .53,.32, 0x489977]
]

function printTicket(data,id,ink) {
  const rand=seeded(2060+id)
  function pixel(x,y,c) {
    const k=((id*H+H-1-y)*W+x)*4
    data[k]=c>>16
    data[k+1]=c>>8
    data[k+2]=c
    data[k+3]=255
  }
  const cream=0xfff9ec, midnight=0x2c2e3a, gold=0xef9b47
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const rim=Math.min(x-17,621-x,y-8,207-y)
    let c=cream
    if(rim>=0) {
      c=0xbfdeff
      if(x>477) c=0x38353d
      if(x<64 || ((x-64)/122)**2+((y-108)/97)**2<1) c=midnight
      if(rim<3 || (x>=472 && x<=475)) c=0x555267
      if(x===479 || x===503) c=0x898492
    }
    pixel(x,y,c)
  }
  function rect(x,y,w,h,c) {
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) pixel(i,j,c)
  }
  function oval(x,y,rx,ry,c) {
    for(let j=Math.ceil(y-ry);j<=y+ry;j++) for(let i=Math.ceil(x-rx);i<=x+rx;i++)
      if(((i-x)/rx)**2+((j-y)/ry)**2<=1) pixel(i,j,c)
  }
  // Condensed collegiate monogram, a small gold paw, and a torn stub.
  rect(36,48,17,118,ink)
  for(const y of [48,99,151]) rect(53,y,y===99?25:33,15,ink)
  for(const y of [77,137]) {
    oval(122,y,29,30,ink)
    oval(122,y,12,14,midnight)
  }
  rect(93,77,17,60,ink)
  rect(110,77,42,60,midnight)
  rect(134,77,17,15,ink)
  rect(134,122,17,15,ink)
  oval(153,164,11,7,gold)
  oval(155,159,7,7,gold)
  for(const [x,y] of [[146,149],[154,143],[164,146],[169,155]]) oval(x,y,3.4,5,gold)
  for(let y=16;y<202;y+=8) {
    rect(512,y,9,2,0xe7dfd6)
    rect(513+Math.floor(rand()*6),y+2,2,4,0xe7dfd6)
  }
  for(let c=0;c<2;c++) for(let y=62+c*17;y<155-c*16;y+=12){
    const x=546+c*32
    rect(x,y,21,4,gold)
    rect(x+Math.floor(14*rand()),y+4,5,6,gold)
    rect(x+4,y+7,13,2,gold)
  }
  for(let x=171;x<453;x+=9) if(rand()>.12)
    rect(x,23,3+Math.floor(rand()*4),4+Math.floor(rand()*5),0x536270)

  // Short disconnected, pressure-varying strokes. No source text or font.
  function scrawl(x,y,width,amp,c) {
    const end=x+width
    while(x<end-4){
      const len=5+rand()*10, rise=amp*(.22+rand()*.85), bias=rand()*5-2
      const phase=rand()*3, slope=rand()*4-2
      for(let t=0;t<1;t+=.04){
        const dy=rise*Math.sin(t*4.3+phase)
        oval(x+t*len+dy*.32,y+bias+dy+t*slope,1.35+rand()*.8,1.8,c)
      }
      x+=len+(rand()>.77?4:0)
    }
  }
  const span=63+Math.round(rand()*47)
  scrawl(201,94,span,11,0x344155)
  scrawl(218+span,92,65+rand()*55,10,0x344155)
  scrawl(191,145,46+rand()*15,6,0x647384)
  scrawl(262,144,50+rand()*32,8,0x48566b)

  // Paper grain and a hairline where two strips of clear film meet.
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const k=(id*H*W+y*W+x)*4
    const seam=Math.abs(y-104-.009*x-2*id)
    const crease=Math.abs(x-38-10*id+.025*y)
    const d=Math.round((rand()-.5)*10)+(seam<1?16:seam<2?-5:0)
      +(id && crease<2?22:id && crease<5?-7:0)
    for(let j=k;j<k+3;j++) data[j]=T.MathUtils.clamp(data[j]+d,0,255)
  }
}

let stock
function printedStock() {
  if(stock) return stock
  const data=new Uint8Array(4*W*H*cards.length)
  cards.forEach((row,i)=>printTicket(data,i,row[7]))
  const map=new T.DataTexture(data,W,H*cards.length)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  stock=mat(0xffffff,{map,roughness:.41,userData:{bakeColor:0xaeb9c0}})
  return stock
}

function ticket(p,id) {
  const [x,y,roll,lb,lt,rb,rt]=cards[id]
  const card=group(p,'East Campus card',x,y)
  card.rotation.z=roll
  const paper=mat(0xfaf3e6,{roughness:.68})
  const across=[-107,-103,-98,-92,-85,-77,-52,0,54,81,89,96,102,107]
  const n=across.length-1, m=5, thickness=.00032
  // Roll the loose ends by arc length. Vary their radii down the page to
  // let the corners lift independently and leave the middle against the door.
  function point(i,j,front) {
    const v=j/m, s=across[i]*.001, side=Math.sign(s)
    const edge=s<0 ? .077 : .081, span=.107-edge
    const bend=s<0?lb+(lt-lb)*v:rb+(rt-rb)*v
    const a=bend*Math.max(0,Math.abs(s)-edge)/span
    const r=span/bend, t=front?thickness:0
    const px=a?side*(edge+(r-t)*Math.sin(a)):s
    const py=(v-.5)*.073
    const margin=Math.max(0,Math.abs(v-.5)-.1)/.4
    const lift=.0009*margin**3*(.6+.4*Math.sin(59*s+id))
    const pz=lift+r*(1-Math.cos(a))+t*Math.cos(a)
    return [px,py,pz]
  }
  sheet(card,printedStock(),n,m,(u,v,i,j)=>[
    ...point(i,j,true),.5+across[i]/214,(id+v)/cards.length
  ]).name='Sign · EC'
  sheet(card,paper,n,m,(u,v,i,j)=>point(n-i,j,false),.214,.073)
  // Wrap an unprinted cut edge between the two surfaces.
  const rim=[]
  for(let i=0;i<n;i++) rim.push([i,0])
  for(let j=0;j<m;j++) rim.push([n,j])
  for(let i=n;i>0;i--) rim.push([i,m])
  for(let j=m;j>0;j--) rim.push([0,j])
  sheet(card,paper,rim.length,1,(u,v,i)=>point(...rim[i%rim.length],v),.574,thickness,true)
}

export function entrance(p) {
  fittings(p)
  for(let i=0;i<cards.length;i++) ticket(p,i)
}
