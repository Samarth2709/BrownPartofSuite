import { BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { group, mesh } from '../../kit.js'
import { sheet as panel } from '../../common/forms.js'
import { cloth } from './finishes.js'

// Pattern in mm from the aisle corner at the foot. The slat exposed between
// the mattress and the footboard carries the separate carton.
const length = 1906, width = 944, height = 166
const { sin, cos, exp, hypot, min, max, abs, round, PI } = Math
const bell = t => exp(-t*t)
const gray = 0xaeb5c2
const weave = 1.6

// Each pull has two endpoints, bow, breadth and signed height. The first
// crease is isolated on the otherwise smooth triangle below the comforter.
// The others fan out from the hanging fold and bunch up below the pillow.
const pulls = [
  [  45, 37, 444,137,  -9, 15,-4.2],
  [ 269, 82, 482,120,   8,  7,-1.0],
  [ 493,-31, 759,293,  14, 12, 2.7],
  [ 519,-80, 848,308, -21, 18,-3.6],
  [ 573, -8, 814,259,  -9, 11, 2.2],
  [ 632, -9, 909,230,  17, 19, 5.7],
  [ 663,  8, 968,226,   3, 21,-5.4],
  [ 715, 45,1034,294,   9, 14, 3.4],
  [ 839, 69, 997,256,   6,  8,-1.2],
  [ 813,190,1247,348,  44, 16, 4.0],
  [ 780,286,1090,418, -25, 16,-5.3],
  [ 795,201,1096,347, -16, 12, 4.8],
  [ 838,214,1218,371, -19, 23,-5.2],
  [ 927,320,1172,436, -17, 10, 3.7],
  [ 968,297,1169,281,  -6, 14,-3.1],
  [ 726, 23,1210, 84,   7, 12,-2.1],
  [ 857, 54,1465,123, -25, 14, 2.7],
  [ 980,117,1317, 51, -12,  9,-2.1],
  [1087,168,1460, 94, -10, 18, 2.6],
  [1143, 47,1339,220,   8, 15, 4.7],
  [1106, 58,1281,397, -31, 21,-5.8],
  [1148,399,1166,588, -12, 14,-4.1],
  [1195,196,1209,636,  32, 22, 5.3],
  [1193,283,1299,802,   9, 18,-5.7],
  [1270, 95,1239,409, -22, 13, 3.8],
  [1281,187,1293,819, -13, 20,-6.7],
  [1302, 57,1357,374,  11, 18, 5.5],
  [1354,151,1342,881, -18, 24, 6.1],
  [1397, 91,1389,575, -12, 16,-5.9],
  [1440,123,1451,839, -17, 21, 4.3],
  [1482,111,1503,624,  24, 12,-2.7],
  [1275, 21,1639, 79,  12, 10, 2.1],
  [1372,132,1816, 32, -28, 15,-1.7],
  [1571,147,1893, 12,   5,  9, 1.3],
  [1416,739,1874,918,  23, 16, 2.1]
]

// Resolve the narrow folds between mesh samples with a single, non-tiling
// tangent-space map. Use the same field for the slight relief of the top.
let pattern
function pressedCotton() {
  const w=512, h=256, sx=length/w, sz=width/h
  const relief = new Float32Array(w*h)
  for (const [x,z,X,Z,bow,breadth,rise] of pulls) {
    const len=hypot(X-x,Z-z), dx=(X-x)/len, dz=(Z-z)/len
    const pad=abs(bow)+4*breadth
    const i0=max(0,round((min(x,X)-pad)/sx)), i1=min(w,round((max(x,X)+pad)/sx))
    const j0=max(0,round((min(z,Z)-pad)/sz)), j1=min(h,round((max(z,Z)+pad)/sz))
    for (let j=j0;j<j1;j++) for (let i=i0;i<i1;i++) {
      const a=(i+.5)*sx-x, b=(j+.5)*sz-z, t=(a*dx+b*dz)/len
      if (t<=0 || t>=1) continue
      const k=4*t*(1-t), s=t*len+x
      const offset=k*(bow+breadth*(.32*sin(s*.041)+.15*cos(s*.079+z)))
      const q=(b*dx-a*dz-offset)/(breadth*(.69+.31*k+.13*cos(s*.056)))
      if (abs(q)>4) continue
      const strength=k*rise*(.91+.21*sin(s*.036)+.13*cos(s*.113+z))
      relief[j*w+i]+=strength*(bell(q)-.53*bell((q-1.26)*1.3))
    }
  }
  const pixels = new Uint8Array(w*h*4)
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const k=i+j*w
    const u=(relief[k-(i>0?1:0)]-relief[k+(i<w-1?1:0)])/(2*sx)
    const v=(relief[k-(j>0?w:0)]-relief[k+(j<h-1?w:0)])/(2*sz)
    const scale=127/Math.sqrt(1+u*u+v*v)
    pixels[4*k]=round(127.5+u*scale)
    pixels[4*k+1]=round(127.5+v*scale)
    pixels[4*k+2]=round(127.5+scale)
    pixels[4*k+3]=255
  }
  const map = new DataTexture(pixels,w,h)
  map.name='Fitted cotton · pulled folds'
  map.repeat.set(1000/(length*weave),1000/(width*weave))
  map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  const material=cloth(gray).clone()
  material.normalMap=map
  material.normalScale.setScalar(1.08)
  material.vertexColors=true
  return { material, at:(x,z)=>relief[Math.floor(z/sz)*w+Math.floor(x/sx)] }
}

// Drop from the deck and inset of the ticking in mm. The elastic pulls
// further under at the bottom, especially at the two exposed corners.
const profile = [
  [0,16],[1.2,10],[4.8,4.7],[10,1.6],[17,.3],[30,1.1],
  [38,1.8],[45,2.1],[54,2.5],[63,3.1],[72,3.6],[83,4.2],[97,4.9],
  [115,5.5],[145,8],[153,10],[160,14],[164,20],[166,28]
]

export function sheet(p) {
  const bed=group(p,'Gray fitted sheet and mattress',2.855,.492,1.681)
  const { material,at }=pattern ??= pressedCotton()
  const nx=96, nz=42, corner=36
  // Three samples on each half of a corner. Push them out along their
  // radii to form the rolled edges without splitting the corner seams.
  function axis(i,n,size) {
    const f=(i-3)/(n-6)
    return [corner+(size-2*corner)*min(1,max(0,f)), (min(0,i-3)+max(0,i-n+3))/3]
  }
  function plan(i,j) {
    const [cx,a]=axis(i,nx,length), [cz,b]=axis(j,nz,width)
    const r=hypot(a,b)||1, dx=a/r, dz=b/r
    const radius=(corner-16)*max(abs(a),abs(b))
    const x=cx+radius*dx, z=cz+radius*dz
    // The cotton is slack between the duvet and the pillow. The ridges
    // reach the support plane, while the deeper channels gather beneath it.
    const slack=max(0,bell((x-1260)/256)*bell((z-394)/420)
      +.86*bell((x-798)/221)*bell((z-151)/180)-.09)
    const valley=at(x,z)
    const dip=max(0,3.2*slack-4.9*Math.tanh(valley*.25))
    return {cx,cz,dx,dz,x,z,dip}
  }
  const tint=[]
  const top=panel(bed,material,nx,nz,(u,v,i,j)=>{
    const {x,z,dip}=plan(i,nz-j)
    const value=1-.019*dip
    tint.push(value,value,value)
    return [x/1000,(height-dip)/1000,z/1000,x*weave/1000,z*weave/1000]
  })
  top.geometry.setAttribute('color',new Float32BufferAttribute(tint,3))
  top.name='Cotton · gathered below the pillow'

  const rim=[]
  for(let i=0;i<nx;i++) rim.push(plan(i,0))
  for(let j=0;j<nz;j++) rim.push(plan(nx,j))
  for(let i=nx;i>0;i--) rim.push(plan(i,nz))
  for(let j=nz;j>0;j--) rim.push(plan(0,j))
  const n=rim.length, last=profile.length-1
  let distance=0
  for(let i=0;i<n;i++) {
    const a=rim[i], b=rim[(i+1)%n]
    a.s=distance
    distance+=hypot(a.x-b.x,a.z-b.z)
  }
  function side(i,j) {
    const {cx,cz,dx,dz,s,dip}=rim[i%n]
    const [h,inset]=profile[j]
    const front=max(0,-dz), middle=sin(PI*h/height)
    // Two separate pulls, one from the overhang and one running up to
    // the headboard. Offset the hollows so the highlights split and fade.
    const a=bell((cx-766)/301), b=bell((cx-1425)/386)
    const slack=front*(a+b)
    const pull=front*(10*a-6*b+4*sin(.011*cx))+.9*cos(.041*s)
    const drop=h+dip*max(0,1-h/31)+middle*pull
    const first=3.9*a*bell((h-45-7*sin(cx*.013))/13)
      +4.6*b*bell((h-47+.035*(cx-1440))/15)
    const second=5.4*bell((h-85-8*cos(cx*.008))/23)
      -3.1*bell((h-64-6*cos(cx*.009))/11)
    const tuck=slack*(2.8*sin(.064*s-.092*h)+1.6*cos(.101*s-.12*h))
      *bell((h-17)/22)*min(1,h/12)
    const drift=middle*(1.9*sin(.021*s+.026*h)+1.1*cos(.062*s-.08*h))
    // Sew the two layers together at the diagonal of each corner. Give
    // the seam its own raised ridge, which tapers under the elastic.
    const seam=abs(dx*dz)>.49 ? middle*(1.25+.24*sin(.23*h+s)) : 0
    const radius=corner-inset-min(1,h/12)*(front*first+slack*second)-drift-tuck+seam
    return [(cx+dx*radius)/1000,(height-drop)/1000,(cz+dz*radius)/1000,
      (i===n?distance:s)*weave/1000,-h*weave/1000]
  }
  const cover=cloth(0xb5b9c3)
  const skirt=panel(bed,cover,n,last,(u,v,i,j)=>side(i,j),1,1,true)
  skirt.name='Elasticated sides · gathered at the rail'
  const normals=skirt.geometry.attributes.normal
  for(let i=0;i<=n;i++) {
    normals.setXYZ(i,0,1,0)
    normals.setXYZ(last*(n+1)+i,0,-1,0)
  }

  // Bridge the tightly sampled hems to a coarser ring against the slats.
  const bottom=new BufferGeometry(), pos=[length/2000,0,width/2000], uv=[length/2000,width/2000], faces=[]
  const ring=[], anchors=new Map()
  for(let i=0;i<n;i++) {
    const [x,y,z]=side(i,last)
    pos.push(x,y,z)
    uv.push(x,z)
    const u=round(16*x*1000/length), v=round(8*z*1000/width)
    const key=u+17*v
    if (!anchors.has(key)) anchors.set(key,n+1+anchors.size)
    ring.push(anchors.get(key))
  }
  for(const key of anchors.keys()) {
    const x=.087+(key%17)*(length/1000-.174)/16
    const z=.087+Math.floor(key/17)*(width/1000-.174)/8
    pos.push(x,0,z)
    uv.push(x,z)
  }
  for(let i=0;i<n;i++) {
    const next=(i+1)%n, a=ring[i], b=ring[next]
    faces.push(a,i+1,next+1)
    if (a!==b) faces.push(a,next+1,b,0,a,b)
  }
  bottom.setAttribute('position',new Float32BufferAttribute(pos,3))
  bottom.setAttribute('uv',new Float32BufferAttribute(uv,2))
  bottom.setIndex(faces)
  bottom.computeVertexNormals()
  mesh(bed,cover,bottom).name='Mattress underside'

  return bed
}
