import * as T from 'three'
import { group, mat, mesh, pipe } from '../kit.js'
import { seeded, tau } from '../common/forms.js'

// The stripe is printed on the bias. A fine red line runs through each
// ivory border, and the two wired selvedges keep their red binding.
let cloth
function ribbonMaterial() {
  if (cloth) return cloth
  const n=192, pixels=new Uint8Array(n*n*4), rand=seeded(2512)
  const red=[187,28,50], ivory=[255,242,217], edge=[150,25,42]
  const mean=new T.Color(0), sample=new T.Color()
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const u=(i+.5)/n, v=(j+.5)/n, hem=Math.min(u,1-u)
    const d=Math.abs((3*u+2*v)%1-.5)
    const thread=hem<.022 ? edge : hem<.029 || d<.134 || (d>.18 && d<.222) ? ivory : red
    const weave=.959+.055*rand()+.027*Math.cos(tau*i/3)*Math.cos(tau*j/4)
    const k=4*(j*n+i)
    for (let c=0;c<3;c++) pixels[k+c]=Math.min(255,thread[c]*weave)
    pixels[k+3]=255
    mean.add(sample.setRGB(pixels[k]/255,pixels[k+1]/255,pixels[k+2]/255,T.SRGBColorSpace))
  }
  const map=new T.DataTexture(pixels,n,n)
  map.name='Candy stripe · bias weave'
  map.colorSpace=T.SRGBColorSpace
  map.wrapT=T.RepeatWrapping
  map.repeat.set(1/.072,1/.056)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  cloth=mat('cotton',{color:0xffffff,map,roughness:.72,userData:{bakeColor:mean.multiplyScalar(1/(n*n)).getHex()}})
  return cloth
}

// Each ruling gives the centre, the vector to the right edge, the crown
// and the depth of the gathered creases, in millimetres. The ends of both
// loops disappear inside the wrap. The two loose ends lie behind them.
const strips=[
  // Short end turned up over the left spray
  [12, [
    [-4,0,-15,  2,12,1,  1,3],
    [-38,3,-16,  6,21,5,  3,4],
    [-71,17,-7,  15,29,4,  5,2],
    [-99,38,3,  22,25,-2,  4,1],
    [-112,61,5,  29,15,-7,  3,.5],
    [-114,81,-4,  32,-2,-10,  5,.3]
  ]],
  // The long end narrows in projection as it twists, then hooks inward
  [23, [
    [3,0,-25,  -15,-4,2,  1,3],
    [12,-39,-30,  -26,-9,4,  4,4],
    [27,-72,-19,  -30,-12,6,  6,2],
    [47,-104,-15,  -24,-11,19,  4,1],
    [64,-137,-22,  -15,-6,30,  1,.6],
    [76,-168,-27,  -10,0,32,  -2,.2],
    [82,-194,-22,  -10,5,32,  -4,.6],
    [77,-216,-18,  -6,9,33,  -5,.5],
    [58,-233,-17,  3,14,31,  -4,.4]
  ]],
  // Tighter upright loop
  [18, [
    [-8,3,-9,  -13,0,-1,  1,3],
    [-14,36,-11,  -22,1,0,  3,4],
    [-20,61,-5,  -29,-5,1,  5,2],
    [-22,73,14,  -33,-8,-1,  5,1],
    [-20,68,36,  -32,-8,-6,  4,1],
    [-16,47,45,  -27,-6,-6,  3,3],
    [-10,24,31,  -18,-2,-5,  2,4],
    [-5,6,9,  -10,-1,-2,  1,2]
  ]],
  // Fuller right loop, rolled toward the viewer
  [22, [
    [5,2,-12,  -2,10,1,  1,2],
    [41,12,-18,  -4,22,5,  4,4],
    [72,21,-12,  -8,29,7,  6,2],
    [89,27,5,  -9,33,8,  7,1],
    [91,31,28,  -11,31,8,  7,1],
    [77,34,47,  -12,30,9,  6,2],
    [52,30,52,  -10,26,7,  5,3],
    [29,16,37,  -6,18,4,  2,4],
    [5,3,15,  -3,11,1,  1,2]
  ]],
  // Wide centre wrap with a skewed lower lip
  [21, [
    [0,8,-27,  -23,-4,1,  -2,2],
    [0,-19,-26,  -28,-6,3,  -4,2],
    [0,-35,-10,  -35,-6,5,  -6,2],
    [0,-37,19,  -39,-5,6,  -7,1],
    [-3,-26,47,  -39,-3,5,  -7,1],
    [-5,-4,58,  -36,1,3,  -6,2],
    [-4,17,53,  -32,4,-1,  -6,2],
    [-2,26,32,  -27,5,-3,  -4,3],
    [0,20,4,  -23,1,-2,  -3,2],
    [0,2,-23,  -21,-3,0,  -2,1]
  ]]
]

function ribbonGeometry() {
  const pos=[], uv=[], indices=[]
  const across=[-1,-.91,-.71,-.48,-.24,0,.24,.48,.71,.91,1]
  const width=across.length, stride=2*width+2
  const vertex=(p,u,v)=>{
    pos.push(.001*p.x,.001*p.y,.001*p.z)
    uv.push(.001*u,.001*v)
  }
  const quad=(a,b,c,d)=>indices.push(a,b,c,c,b,d)
  for (const [steps,keys] of strips) {
    const start=pos.length/3
    const curve=k=>new T.CatmullRomCurve3(keys.map(row=>new T.Vector3(...row.slice(k,k+3))),false,'catmullrom')
    const path=curve(0), span=curve(3), folds=curve(6)
    const rows=[]
    let length=0
    for (let j=0;j<=steps;j++) {
      const t=j/steps, c=path.getPoint(t), w=span.getPoint(t)
      const n=new T.Vector3().crossVectors(w,path.getTangent(t)).normalize()
      const {x:crown,y:pinch}=folds.getPoint(t)
      if (j) length+=c.distanceTo(rows[j-1].c)
      const points=across.map(q=>{
        const rise=crown*(1-q*q)+pinch*Math.sin(6.5*q+1.8*t)
        return c.clone().addScaledVector(w,q).addScaledVector(n,rise)
      })
      rows.push({c,points,length})
    }
    // Offset the two faces along the actual creased surface normal. Each
    // edge rolls over the binding wire before returning on the underside.
    for (let j=0;j<=steps;j++) {
      const {points,length}=rows[j]
      const normals=points.map((p,i)=>{
        const du=points[Math.min(i+1,width-1)].clone().sub(points[Math.max(i-1,0)])
        const dv=rows[Math.min(steps,j+1)].points[i].clone().sub(rows[Math.max(0,j-1)].points[i])
        return du.cross(dv).normalize()
      })
      for (const side of [1,-1]) {
        for (let k=0;k<width;k++) {
          const i=side>0 ? k : width-1-k, q=across[i]
          const thickness=Math.abs(q)===1 ? .8 : .42
          vertex(points[i].clone().addScaledVector(normals[i],side*thickness),36+35.2*q,length)
        }
        const i=side>0 ? width-1 : 0
        const outward=points[i].clone().sub(points[i-side]).setLength(.8)
        vertex(points[i].clone().add(outward),36+36*side,length)
      }
      if (j===steps) continue
      const base=start+j*stride
      for (let i=0;i<stride;i++) {
        const a=base+i,b=base+(i+1)%stride
        // Both faces must fold on the same diagonal at a twist.
        if (i>width && i<2*width) quad(b,b+stride,a,a+stride)
        else quad(a,b,a+stride,b+stride)
      }
    }
    // The scissor cuts need their own normals and a UV across the thickness.
    for (const j of [0,steps]) {
      const base=pos.length/3, top=i=>base+i, bottom=i=>base+2*width-i
      for (let i=0;i<stride;i++) {
        const k=start+j*stride+i
        pos.push(pos[3*k],pos[3*k+1],pos[3*k+2])
        const offset=i<width ? 0 : i===width || i===stride-1 ? .0005 : .001
        uv.push(uv[2*k],uv[2*k+1]+(j ? offset : -offset))
      }
      const cap=(a,b,c)=>j ? indices.push(c,b,a) : indices.push(a,b,c)
      cap(base+stride-1,bottom(0),top(0))
      for (let i=1;i<width;i++) {
        cap(top(i-1),bottom(i-1),top(i))
        cap(top(i),bottom(i-1),bottom(i))
      }
      cap(top(width-1),bottom(width-1),base+width)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

let ribbon
export function bow(p,x,y,z,scale=1) {
  const g=group(p,'Candy striped ribbon',x,y,z,-.034)
  g.scale.setScalar(scale)
  mesh(g,ribbonMaterial(),ribbon??=ribbonGeometry()).name='Wired ribbon · gathered loops and tails'
  pipe(g,0x35412b,[
    [-.014,.003,.001],[-.012,.004,-.044],[-.008,.002,-.103],
    [.002,-.004,-.115],[.012,-.008,-.102],[.013,-.006,-.046],[.012,-.004,0]
  ],.0018,16,5).name='Florist wire through greenery'
  return g
}
