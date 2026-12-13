import * as T from 'three'
import { block, group, mat, mesh } from '../kit.js'
import { seeded, sheet, tau } from '../common/forms.js'
import { levels } from '../layout.js'

const { abs, sin, cos, PI } = Math
const mix = (a,b,t) => a+(b-a)*t

// One repeat is a broad panel and a gusset, unrolled. The ink lives in
// the paper surface so even the deep tuck through the small circle prints.
let print
function kraft() {
  if (print) return print
  const w=768, h=540, data=new Uint8ClampedArray(w*h*4), rand=seeded(314)
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const k=(j*w+i)*4, x=(i+.5)/1.5, y=(j+.5)/1.5-180
    const broad=x<312, dx=x-(broad?127:412)
    const r=Math.hypot(dx,y)+.55*(rand()-.5)
    const ink = broad ? (r%34<17 || r>170) && abs(y)<165 && x>4 && x<308
      : r<18 || (r>36 && r<54)
    const grain=(rand()+rand()-1)*15
    data[k]=(ink?188:196)+grain
    data[k+1]=(ink?30:150)+grain
    data[k+2]=(ink?26:96)+grain
    data[k+3]=255
  }
  // Short pale fibres show through both the solid print and uncoated pulp.
  for(let i=0;i<8500;i++){
    let k=Math.floor(rand()*w*(h-6))*4
    const step=4*(rand()<.65?w:1), n=2+rand()*4, light=rand()*26-10
    for(let j=0;j<n;j++,k+=step) for(let c=0;c<3;c++) data[k+c]+=light
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
  map.wrapS=T.RepeatWrapping
  map.repeat.set(1/.512,1/.36)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  print=mat('cardboard').clone()
  print.color.set(0xffffff)
  print.map=map
  print.userData.bakeColor=0xc07c50
  return print
}

// Section stations in mm from (7, 2.34). The base is squared out, but
// the upper edges draw together around the two handles.
const heel=[[86,315],[375,185],[311,3],[22,133]]
const waist=[[77,288],[367,183],[296,12],[25.5,112]]
const lip=[[86,274],[350,174],[291,31],[41,130]]
const across=[0,.009,.065,.15,.21,.256,.345,.38,.416,.46,.54,.59,.67,.78,.91,.991]
const along=[0,.014,.13,.28,.42,.485,.5,.515,.58,.72,.87,.986]
const path=[]
for(let side=0; side<4; side++) {
  const end=side%2
  for(const t of end?along:across)
    path.push({side,t,u:(side>>1)*512+(end?312+200*t:312*t)})
}
const heights=[0,4,9,18,52,56,60,111,170,220,280,312,331,340]

function panel({side,t,u},h) {
  const a=h/340, b=sin(PI*a), end=side%2, sign=side<2?1:-1
  function point(k) {
    const corner=i=>mix(heel[i][k],lip[i][k],a)+b*(waist[i][k]-(heel[i][k]+lip[i][k])/2)
    return mix(corner(side),corner((side+1)%4),t)
  }
  let x=point(0), z=point(1), y=h
  const tent=1-abs(2*t-1), wave=sin(PI*t)
  const score=h===56?1:h===4?.6:0
  const ripple=1.5*sin(.047*u+6*a)+.8*sin(.116*u-12*a)
  if(end) {
    // The lower diagonal folds meet the vertical pleat at the apex.
    if(h>=52 && h<=60) y+=35*tent
    const fold=side===3 ? 18.625*b-44*a**5 : -9*b-39*a**4
    const curl=side===3 ? -b*((t<.5?4:14)*sin(tau*t)**2+4*tent**4*(1-tent**42)) : 0
    x+=sign*((fold-score*4)*tent+wave*a*ripple*(1-tent))+curl
    z+=sign*wave*(a*4*sin(tau*t)+b*2*sin(2*tau*t))
  } else {
    // Shallow reverse bend in the printed panel, with a transverse score
    // from the bottom flap and little puckers under the handle patches.
    const bend=side===0 ? 12*b*Math.exp(-(((t-.41)/.12)**2))*sin(15*(t-.41)) : 0
    z+=sign*(bend+wave*(a*ripple+4*b-3*score+4*a**3*cos(6*PI*t)))
  }
  y+=a**5*(3.1*sin(.037*u)+1.6*cos(.099*u)+.7*sin(.196*u))
  return new T.Vector3(x,y,z).multiplyScalar(.001)
}

// Offset along corner bisectors so the inner shell stays a paper thickness
// away even at the pinched seam. The floor has several glued layers.
function lining(row,j,outer) {
  return row.map((p,i)=>{
    const edge=(a,b)=>new T.Vector3(a.z-b.z,0,b.x-a.x).normalize()
    const l=edge(row[(i+row.length-1)%row.length],p), r=edge(p,row[(i+1)%row.length])
    const q=p.clone().addScaledVector(l.add(r).normalize(),-(j===heights.length-1?.00094:.00055))
    if(j===0) q.addScaledVector(outer[1][i].clone().sub(p),1.6/heights[1])
    return q
  })
}

function base(p,row,inside) {
  const g=new T.BufferGeometry().setFromPoints([...row,new T.Vector3(.1985,row[0].y,.159)])
  const n=row.length, ix=[], uv=[]
  for(let i=0;i<n;i++) {
    const j=(i+1)%n
    if(inside) ix.push(n,i,j)
    else ix.push(n,j,i)
  }
  for(let i=0;i<=n;i++) uv.push(g.attributes.position.getX(i),g.attributes.position.getZ(i))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  g.computeVertexNormals()
  mesh(p,mat('cardboard',{color:0xb48755}),g).name='Folded bottom'
}

function handle(p,inner,front) {
  const s=front?1:-1, start=front?0:path.length/2
  const inset=new T.Vector3(0,0,-.005*s)
  const ends=[], roots=[], last=inner.length-1
  for(const i of front?[4,10]:[12,7]){
    const k=start+i
    // The patches follow the wall, rising over each cord end and then
    // returning to the paper along the two sides and the lower edge.
    sheet(p,mat('paper',{color:0xcfaa77}),6,2,(u,v,a,b)=>{
      const row=inner[last-1-b], mid=row[k], edge=row[k+(a<3?-1:1)]
      const step=abs(a-3)
      const q=mid.clone().lerp(edge,Math.min(1,[0,.004,.007,.013][step]/edge.distanceTo(mid)))
      if(step<3 || b===2) q.z-=s*(.00015+[.009,.007,.0015,0][step]*(1-v*v))
      return [...q.toArray(),q.x,q.y]
    }).name='Pasted reinforcement'
    ends.push(inner[last][k].clone().add(inset))
    roots.push(inner[last-2][k].clone().add(inset))
  }
  const [left,right]=ends
  const knot=(t,h,pull)=>{
    const v=left.clone().lerp(right,t)
    v.y=h*.001
    v.z-=pull*s*.001
    return v
  }
  const top=front?387:396
  const curve=new T.CatmullRomCurve3([roots[0],left,knot(.03,top-17,7),
    knot(.24,top-3,10),knot(.56,top,13),knot(.87,top-8,10),knot(1,top-23,5),
    right,roots[1]])
  const steps=48, frames=curve.computeFrenetFrames(steps,false), length=curve.getLength()
  const colors=[]
  const cord=sheet(p,mat('paper',{color:0xe0c399,vertexColors:true}),10,steps,(u,v,i,j)=>{
    const angle=tau*u, twist=2*angle+tau*9*v
    const radius=(.0045+.00048*cos(twist))*(.68+.32*Math.min(1,j/6,(steps-j)/6))
    const q=curve.getPointAt(v)
      .addScaledVector(frames.normals[j],radius*cos(angle))
      .addScaledVector(frames.binormals[j],radius*.74*sin(angle))
    const light=.91+.09*cos(twist)
    colors.push(light,light,light)
    return [...q.toArray(),u*.027,v*length]
  },1,1,true)
  cord.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  cord.name='Twisted paper handle'
}

export function landingBag(parent) {
  const p=group(parent,'Upper landing · open kraft bag',7,levels.ef,2.193)
  const n=path.length, last=heights.length-1
  const outer=heights.map(h=>path.map(q=>panel(q,h))), inner=outer.map(lining)
  const plain=mat('cardboard',{color:0xbc905f})
  const vertex=(q,i)=>[...q.toArray(),i===n?1.024:path[i].u*.001,q.y+.01]
  const face=sheet(p,kraft(),n,last,(u,v,i,j)=>vertex(outer[j][i%n],i),1,1,true)
  const back=sheet(p,plain,n,last,(u,v,i,j)=>vertex(inner[j][i%n],i),1,1,true)
  face.name='Printed kraft and tucked gussets'
  back.name='Unprinted inside'
  // Keep the same diagonal on each folded quad on both skins.
  const indices=back.geometry.index.array, normals=back.geometry.attributes.normal.array
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i]
    indices[i]=indices[i+1]
    indices[i+1]=a
  }
  for(let i=0;i<normals.length;i++) normals[i]=-normals[i]
  // A tall triangle beside a short one can pull the lighting normal
  // through a sharp fold. Keep the highlight centred on the bisector.
  for(let j=0;j<=last;j++) for(let i=0;i<=n;i++) if(path[i%n].t===0) {
    const normal=outer[j][i%n].clone().sub(inner[j][i%n]).setY(0).normalize()
    face.geometry.attributes.normal.setXYZ(j*(n+1)+i,...normal.toArray())
    back.geometry.attributes.normal.setXYZ(j*(n+1)+i,...normal.negate().toArray())
  }
  sheet(p,mat('paper',{color:0xe1bf8c}),n,1,(u,v,i,j)=>{
    const q=(j?inner:outer)[last][i%n]
    return [q.x,q.y,q.z,u*1.024,v*.001]
  },1,1,true).name='Cut rim'
  base(p,outer[0],false)
  base(p,inner[0],true)
  handle(p,inner,true)
  handle(p,inner,false)
  const footprint=group(p,'Bag footprint',.1985,0,.159,.42)
  block(footprint,0,.17,0,.303,.34,.187)
  return p
}
