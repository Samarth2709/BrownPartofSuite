import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { disc } from '../common/forms.js'

// Toe to heel in mm. Half-width, offset towards the outside of the foot,
// and, at the heel, the half-width of the faded triangular print.
const outline = [
  [-135.5,0,-15],[-133,15,-14],[-127,28,-11],[-118,39,-8],
  [-106,47,-5],[-92,51,-2],[-76,52,0],[-59,51.5,1],[-41,49,2],
  [-21,45.5,3.5],[0,42.5,5],[22,40,6],[43,38,5.5],[61,37.5,4],
  [75,38,2.5,5],[79,38.5,2,2],[80,38.5,2,2],[89,39,1.5,10],
  [99,39,1,18],[106,38.5,1,23],[109,38,1,23],[110,38,1,23],
  [118,36,1],[126,31,1],[132,22,1],[135,11,1],[135.5,0,1]
]
const bell = x => Math.exp(-x*x)
const spring = x => 4.6*Math.max(0,(-x-94)/41.5)**2 + 1.6*Math.max(0,(x-112)/23.5)**2

// Adjacent sections share vertices, including the two poles of the sole.
function surface(parent,name,roughness) {
  const pos=[], tex=[], colors=[], idx=[], tint=new T.Color()
  function point(x,y,z,hex,gain=1,u=x,v=-z) {
    pos.push(x*.001,y*.001,z*.001)
    tex.push(u*.001,v*.001)
    tint.setHex(hex).multiplyScalar(gain).toArray(colors,colors.length)
    return pos.length/3-1
  }
  function join(a,b,loop=false) {
    for(let i=0;i<a.length-(loop?0:1);i++){
      const j=(i+1)%a.length
      if(a[i]!==a[j]) idx.push(a[i],a[j],b[i])
      if(b[i]!==b[j]) idx.push(b[i],a[j],b[j])
    }
  }
  function finish() {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    mesh(parent,mat('rubber',{color:0xffffff,vertexColors:true,roughness}),geo).name=name
  }
  return {point,join,finish,idx}
}

function sole(parent,side) {
  const {point,join,finish}=surface(parent,'Pressed foam footbed',.84)
  const end=outline.length-1, count=2*end
  // Rounded lower edge, dense outsole, mould seam and a soft rolled shoulder.
  // The upper and lower faces use the last and first of these rings directly.
  const wall=[
    [2.1,0,0x151618],[.55,1,0x1a1b1c],[.2,3.5,0x18191a],
    [.6,4.1,0x101113],[0,4.8,0x202123],[0,-1.7,0x242527],
    [.6,-.45,0x292a2b],[2,0,0x242528]
  ]
  let bottom, rim
  for(const [j,[inset,h,hex]] of wall.entries()){
    const row=Array.from({length:count},(_,i)=>{
      const [x,r,c]=outline[Math.min(i,count-i)]
      const edge=i<end ? 1 : -1
      const y=spring(x)+(j<5 ? 0 : 15.6+.009*x)+h
      const px=x*(1-inset/135.5), z=c*side+edge*r*(1-inset/52)
      const wrap=spring(x)+15.6+.009*x-y
      const rub=bell((x-115)/20)+bell((x+114)/16)
      const gain=1+rub*(.13+.08*Math.sin(.35*x+side*edge))
      return point(px,y,z,hex,gain,px+x/135.5*wrap,-z-edge*r/52*wrap)
    })
    if(rim) join(rim,row,true)
    else bottom=row
    rim=row
  }

  let bed, base
  for(const [i,[x,r,c,print]] of outline.entries()){
    const opposite=(count-i)%count
    const tread=[bottom[opposite],bottom[i]]
    if(base) join(tread,base)
    base=tread
    // Gather samples along the edges of the print so it follows the heel
    // depression without a floating decal or a second coplanar surface.
    const w=r*(1-2/52), px=x*(1-2/135.5)
    const span=print ? [0,print*.54,print-.4,print+.4,(w+print)/2,w] :
      [0,.21*w,.43*w,.65*w,.84*w,w]
    const row=Array.from({length:11},(_,j)=>{
      if(!r || j===0) return rim[opposite]
      if(j===10) return rim[i]
      const dz=Math.sign(j-5)*span[Math.abs(j-5)], q=dz/w
      const heel=bell((x-89-side*2)/32)*bell(q/.69)
      const ball=bell((x+58)/31)*bell((q+.08*side)/.77)
      const toe=bell((x+105)/14)*bell((q+.37*side)/.32)
      const wear=(heel+.82*ball+.64*toe)*(1-q**4)
      const y=spring(x)+15.6+.009*x-1.24*wear+.85*bell((x-11)/33)*(1-q*q)
      const ink=print && x>=80 && x<=109 && Math.abs(j-5)<=2
      const shade=1+.39*wear-.25*bell((x+31)/42)+.035*Math.sin(x+dz*.4+side)
      const faded=1-.32*heel-.44*bell((x-89)/6)*bell((dz-5)/4)
      return point(px,y,c*side+dz,ink ? 0xe4e1d7 : 0x232426,ink ? faded : shade)
    })
    if(bed) join(bed,row)
    bed=row
  }
  finish()
}

// One flattened band from the inner socket, around the toe post and back
// down to the outer socket. The band rolls from horizontal to almost upright.
// x, height, outer z, inner z, half-width, outward tilt, pale inlay strength.
const band=[
  [-79,46,-13,-13,5.4,0,0],[-77.5,46.8,-6.5,-19,6,9,0],
  [-71,48.5,1,-24,7,21,0],[-59,50,11,-29,8.5,33,0],
  [-56,50.2,13.3,-30,8.8,36,.8],[-43,50,22,-34,9.3,42,.98],
  [-26,47,32,-37.5,9.5,50,.72],[-10,41.8,39,-39,9.6,60,.91],
  [1,36.7,42,-38.5,9.4,67,.59],[4,35,42.5,-38,9.2,69,0],
  [16,27,43,-35,8.7,77,0],[24,19.5,41,-31,8,84,0],
  [28,10,39,-28,7.5,89,0]
]
const section=[
  [-1,-.85],[-1,.9],[-.84,2.05],[-.52,2.38],[-.39,2.49],
  [-.31,2.54,1],[.31,2.54,1],[.39,2.49],[.52,2.38],[.84,2.05],
  [1,.9],[1,-.85],[.84,-1.95],[0,-2.22],[-.84,-1.95]
]

function straps(parent,side) {
  const {point,join,finish,idx}=surface(parent,'Rolled thong strap',.51)
  const path=[]
  for(let i=1-band.length;i<band.length;i++){
    const [x,h,outer,inner,width,tilt,ink]=band[Math.abs(i)]
    const outside=i*side>0
    const z=side*(outside ? outer : inner)
    const y=h+(side*.8+(outside ? 0 : 1.7))*bell((x+35)/34)
    path.push({p:new T.Vector3(x,y,z),width,tilt:Math.sign(i)*tilt*Math.PI/180,ink:outside ? ink : 0})
  }
  let last, run=0
  for(const [i,{p,width,tilt,ink}] of path.entries()){
    const prev=path[i-1]?.p??p, next=path[i+1]?.p??p
    const tangent=next.clone().sub(prev).normalize()
    const across=new T.Vector3(0,Math.cos(tilt),Math.sin(tilt)).cross(tangent).normalize()
    const out=tangent.clone().cross(across)
    run+=p.distanceTo(prev)
    const socket=i===0 || i===path.length-1
    const row=section.map(([q,h,stripe])=>{
      const v=p.clone().addScaledVector(across,q*width).addScaledVector(out,h)
      const accent=stripe && ink
      const hex=accent ? 0xbdbcb6 : h<0 ? 0x141517 : 0x202124
      // Continue the grain over the rolled sides and turn it into the end caps.
      return point(v.x,v.y,v.z,hex,accent||1,run+(socket ? h : 0),q*(width+2.54-h))
    })
    if(last) join(row,last,true)
    if(socket) {
      const cap=i ? row.slice().reverse() : row
      for(let j=2;j<cap.length;j++) idx.push(cap[0],cap[j-1],cap[j])
    }
    last=row
  }
  finish()
  const post=mat('rubber',{color:0x18191b,roughness:.57})
  disc(parent,post,-.079,.012,-.013*side,.0036,.034,10,.005)
}

export function flipFlops(p) {
  const pair=group(p,'Black thong sandals',7.18,0,1.928)
  for(const side of [-1,1]){
    const foot=group(pair,'Foam sole',side*.014,0,side*.064,side*.073)
    sole(foot,side)
    straps(foot,side)
  }
}
