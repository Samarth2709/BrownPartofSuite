import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mat, mesh } from '../kit.js'
import { sheet, pi, seeded } from '../common/forms.js'

const {sin, cos, exp} = Math
const bell = t => exp(-t*t)

// Millimetres from the left end of the stack. The weight on the middle
// presses the red layers flat, leaving the far corners slightly lifted.
function surface(x,z) {
  const edge = ((x-189)/190)**4
  return 20 + edge*(2+.8*sin(.051*z)) + (z/90)**4*(1+.6*cos(x*.044))
    + .21*sin(.056*x+.037*z) + .14*cos(.091*x-.019*z)
}
function border(u,v) {
  const x = 4+370*u+2*sin(7*v+u)
  const z = 87-176*v+2.5*sin(8*u+v)-1.5*cos(17*u-2*v)
  return [x,z]
}

function stripedCloth(g) {
  const red = mat('cotton',{color:0xb51f39})
  const white = mat('cotton',{color:0xf6eee6})
  const w=18, d=6, rim=[]
  for(let i=0;i<w;i++) rim.push(border(i/w,0))
  for(let j=0;j<d;j++) rim.push(border(1,j/d))
  for(let i=w;i>0;i--) rim.push(border(i/w,1))
  for(let j=d;j>0;j--) rim.push(border(0,j/d))
  // Three soft turns at the folded edge. Offset the layers independently.
  const layers=[[0,4],[3,1],[5.7,3],[7.6,5],[10.3,0],[12.7,2],[14.5,4],[17.5,-1],[20,0]]
  const edge=sheet(g,red,rim.length,layers.length-1,(u,v,i,j)=>{
    const [x,z]=rim[i%rim.length], [h,inset]=layers[j]
    const f=1-v
    const dx=f*(3*sin(z*.055+v*7)+1.5*cos(6*v))
    const dz=f*(3*cos(.031*x+8*v)-1)
    return [(x+dx+inset*(189-x)/185)*.001,h*surface(x,z)*.00005,
      (z+dz-inset*z/88)*.001,u*1.09,h*.001]
  },1,1,true)
  soften(edge.geometry,rim.length)
  sheet(g,red,w,d,(u,v)=>{
    const [x,z]=border(u,v)
    return [x*.001,surface(x,z)*.001,z*.001]
  },.37,.176)

  // Concentric sweeps disappear under the blue hem.
  for(const [rx,rz,width] of [[180,161,9],[162,145,10],[142,128,6]]) {
    sheet(g,white,36,1,(u,v)=>{
      const a=.055+u*(pi-.11)
      const x=189-(rx-width*v)*cos(a), z=-81+(rz-width*v)*sin(a)
      return [x*.001,(surface(x,z)+.48)*.001,z*.001,x*.001,-z*.001]
    })
  }
  // Small bundles of twisted warp thread. The last few fall forward
  // over the corner and trail along the wood next to the iron.
  const rng=seeded(432), strands=[]
  for(let i=0;i<31;i++){
    const v=i/30, [x,z]=border(1,v)
    const h=surface(x,z), reach=38+17*rng(), drift=13*cos(i*2.3)+6
    const front=i<5, end=front ? 99-2*i+3*rng() : z+drift
    const path=[[x-1,h-.8,z],[x+5,h-2,z+2],[x+10+rng()*6,5,z+drift*.5],
      [x+.57*reach,1.7,z*.25+end*.75],[x+reach,1.4+rng()*2,end]]
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p).multiplyScalar(.001)))
    const strand=new T.TubeGeometry(curve,5,.0011+rng()*.00043,3)
    const uv=strand.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*.069,uv.getY(j)*.008)
    strands.push(strand)
  }
  mesh(g,white,mergeGeometries(strands)).name='Loose cotton fringe'
}

// Sections across the blue textile. From the room towards the window:
// X, open hem Z/Y, low overfold Z/Y, hollow Z/Y, ridge Z/Y, peak Z/Y, back Z.
const sections=[
  [ 29, 19,37,  2, 69,-24,53,-39, 72, -56, 68, -73],
  [ 44, 57,39, 24, 80, -8,59,-31, 89, -54, 77, -75],
  [ 59, 63,52, 31, 98, -3,77,-29, 99, -54, 82, -79],
  [ 78, 61,42, 53,113, 14,96,-12,105, -53, 94, -83],
  [107, 64,41, 56,122, 12,92,-28,115, -58, 87, -89],
  [128, 66,49, 50,114, 15,80,-12, 99, -55, 85, -96],
  [143, 68,44, 47,106, 11,79,-14, 94, -46,111,-100],
  [160, 65,39, 51,101, 11,90,-21,107, -59,108,-108],
  [183, 65,40, 51, 94, 19,78,-18, 94, -70,119,-112],
  [205, 67,53, 43, 88, 12,68, -7, 90, -60,142,-118],
  [222, 69,61, 35, 84,  6,73,-19,100, -79,158,-122],
  [237, 65,56, 36, 79,  2,71,-11,113, -88,170,-122],
  [249, 63,43, 36, 79,  0,66,-24,103, -85,149,-116],
  [264, 55,39, 42, 88, 12,73,-25,109, -78,152,-114],
  [286, 44,45, 33, 98,  3,77,-26,120, -66,165,-111],
  [308, 25,47, 14, 99,-14,85,-41,119, -74,177,-109],
  [321, 14,41,  3,102,-28,83,-53,118, -73,180,-115],
  [333,  7,39, -6, 92,-30,78,-51,117, -82,131,-112],
  [351, -9,42,-21, 83,-46,73,-60,104, -86,118,-115],
  [369,-24,38,-36, 79,-59,66,-73,107, -93,113,-116],
  [379,-36,36,-47, 68,-63,60,-78, 96, -95,100,-114]
]

function profile([x,f,h,o,a,v,b,r,c,p,d,back]) {
  const z=Math.max(back+14,-78), lift=3*bell((x-129)/18)+2*bell((x-67)/17)
  const tuck=Math.min(f-23,o-11)
  const tip=12*bell((x-310)/50)
  // Z, Y and relative dye value. Return both sides into the mouth of
  // the front fold, keeping a rounded edge on each side of the opening.
  return [
    [f-32,31,.49],[f-16,h-6,.63],[f+1,h-6,.93],[f+4,h-2,1.29],
    [f+1,h+1,1.16],[f-8,h+3,.98],[tuck,h+4,.63],
    [o-3,h+6,.79],[o+4,h+11,.96],[o+5,a-6,1.04],[o,a,1.13],
    [o-4,a+1,.91],[o-6,a-2,.79],[o-9,a+1,1.05],
    [v+6,b,.88],[v,b-3,.73],[r+4,c-6,1.02],[r,c,1.04],
    [r-6,c,.93],[r-10,c-14,.76],[p+6,d-28,.95],[p+tip,d+2,1.1],
    [p-7,d+3,1.05],[p-8,d-17,.83],[back,d-16,.93],[back,Math.min(65,d-27),.84],
    [z,25,.85],[z+9,20.2,.85],[(z+f)*.5,20,.85],
    [f-9,20+lift,.92],[f+2,21+lift,1.05],[f+4,25+lift,1.25],
    [f,28+lift,.95],[f-16,27+lift,.68],[f-32,27,.46]
  ]
}

// A uniform cubic spline keeps both the rolled hems and the silhouette
// inside their control cage, including the tight turn towards the glass.
function spline(rows,t,closed=false) {
  const n=rows.length,k=Math.floor(t),u=t-k,v=1-u
  const row=j=>rows[closed?(j+n)%n:Math.max(0,Math.min(j,n-1))]
  const a=row(k-1), b=row(k), c=row(k+1), d=row(k+2)
  return b.map((x,i)=>(a[i]*v**3+x*(4-6*u*u+3*u**3)+c[i]*(4-6*v*v+3*v**3)+d[i]*u**3)/6)
}

// Give the closely spaced faces inside a fold as much weight as the broad
// panels alongside them. Both sides of the UV seam share one normal.
function soften(geo,m) {
  const {position,normal}=geo.attributes, index=geo.index.array
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3()
  normal.array.fill(0)
  for(let i=0;i<index.length;i+=3){
    a.fromBufferAttribute(position,index[i])
    b.fromBufferAttribute(position,index[i+1]).sub(a)
    c.fromBufferAttribute(position,index[i+2]).sub(a)
    b.cross(c).normalize()
    for(let k=i;k<i+3;k++){
      const j=index[k]
      a.fromBufferAttribute(normal,j).add(b).toArray(normal.array,j*3)
    }
  }
  for(let i=0;i<position.count;i+=m+1){
    a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+m))
    a.toArray(normal.array,i*3)
    a.toArray(normal.array,(i+m)*3)
  }
  geo.normalizeNormals()
}

function blueCloth(g) {
  const rows=sections.map(s=>[s[0],...profile(s).flat()])
  const m=56,n=44, arc=new Float32Array(m+1), colors=[]
  const rings=Array.from({length:n+1},(_,j)=>{
    const [x,...controls]=spline(rows,(1-j/n)*(rows.length-1))
    const ring=Array.from({length:controls.length/3},(_,k)=>controls.slice(3*k,3*k+3))
    // The loose folds gather at the two short ends.
    const end=Math.min(j,n-j)
    const scale=[.19,.56,.88][end]??1
    const cz=j<n/2 ? -70 : -20
    const pts=[]
    for(let i=0;i<=m;i++) {
      const [z,y,value]=spline(ring,ring.length*i/m,true)
      const Z=cz+(z-cz)*scale, Y=48+(y-48)*scale
      const contact=(surface(x,Z)-20+.5)*bell((Y-20)/7)
      const point=[x,Y+contact,Z,value]
      if(i && end>=3) arc[i]+=Math.hypot(point[1]-pts[i-1][1],point[2]-pts[i-1][2])/(n-5)
      pts.push(point)
    }
    return pts
  })
  for(let i=1;i<=m;i++)arc[i]+=arc[i-1]
  const fabric=mat('terry',{color:0x477f95,vertexColors:true})
  const cloth=sheet(g,fabric,m,n,(u,v,i,j)=>{
    const [x,y,z,value]=rings[j][i]
    const tone=value*(1+.035*sin(.071*x+.086*z)+.026*cos(.138*x-.068*y))
    colors.push(tone,tone,tone)
    return [x*.001,y*.001,z*.001,arc[i]*.001,-x*.001]
  })
  const geo=cloth.geometry
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  soften(geo,m)

  // Lay the two pinched ends flat in UV space so the terry weave can
  // continue across the closures without collapsing into a line.
  const ends=new T.BufferGeometry(), pos=[], uv=[], tint=[], idx=[]
  for(const j of [0,n]){
    const start=pos.length/3
    const contour=rings[j].slice(0,m).map(([,y,z])=>new T.Vector2(z,y))
    for(let i=0;i<m;i++){
      const [x,y,z]=rings[j][i], c=colors[(j*(m+1)+i)*3]
      pos.push(x*.001,y*.001,z*.001)
      uv.push((j ? z : -z)*.001,y*.001)
      tint.push(c,c,c)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[])){
      idx.push(start+a,start+(j?b:c),start+(j?c:b))
    }
  }
  ends.setIndex(idx)
  ends.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  ends.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  ends.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  ends.computeVertexNormals()
  cloth.geometry=mergeGeometries([geo,ends])
  cloth.name='Washed blue terry with a turned hem'
}

export function sillTowels(g) {
  const stack=group(g,'Fringed red cotton and folded blue terry',1.19)
  stripedCloth(stack)
  blueCloth(stack)
  return stack
}
