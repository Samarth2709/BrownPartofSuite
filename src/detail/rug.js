import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded, sheet } from '../common/forms.js'

let pileMaterial
function pile() {
  if (pileMaterial) return pileMaterial
  // Mean of the decoded, linearized albedo from scripts/area-rug.py.
  // Keep the same bakeColor in both constructors. The browser map carries
  // the full dye colour and covers the pile exactly once.
  const m = mat(0xd3ccc5, {roughness:1}).clone()
  m.name = 'Area rug · worn ivory and grey'
  if (typeof document !== 'undefined') {
    const loader = new T.TextureLoader()
    function load(channel) {
      const file = 'area-rug-' + channel + '.webp'
      const tex = loader.load('/surfaces/' + file)
      tex.name = file
      tex.colorSpace = channel === 'albedo' ? T.SRGBColorSpace : T.NoColorSpace
      tex.anisotropy = 8
      return tex
    }
    m.color.set(0xffffff)
    m.map = load('albedo')
    m.normalMap = load('normal')
    m.roughnessMap = load('rough')
    m.normalScale.setScalar(.78)
  }
  return pileMaterial = m
}

// Cross-section from the cut pile down into the stitch line, over the
// bound cord and around to the backing. Inset and height in millimetres.
const binding = [
  [12,9.35], [10.1,7.3], [8.2,8.85], [3.6,9.1], [.7,7.45],
  [0,3.6], [1.6,1.05], [5,.28], [12,.28]
]

// Short loose ends along the exposed part of the binding. Interpolate on
// the actual hem triangles so the yarn follows the lift at the corner.
function looseEnds(g, edge, segments, material) {
  const rng = seeded(20653)
  const v = edge.geometry.attributes.position
  const start = 4*(segments+1)
  const pos = [], uv = []
  const a = new T.Vector3(), b = new T.Vector3()
  for (let i=0; i<segments; i++) {
    a.fromBufferAttribute(v,start+i)
    b.fromBufferAttribute(v,start+i+1)
    if (a.z>-.5) continue
    const span = Math.hypot(b.x-a.x,b.z-a.z)
    const tx = (b.x-a.x)/span, tz = (b.z-a.z)/span
    for (let j=0; j<span*10; j++) {
      const t = .17 + .66*rng()
      const x = a.x+(b.x-a.x)*t, y = a.y+(b.y-a.y)*t, z = a.z+(b.z-a.z)*t
      for (let k=0; k<3; k++) {
        const dist = (k-1)*Math.min(.003, span*.065) + .0006*(rng()-.5)
        const width = .00038 + .00058*rng()
        const len = .0013 + .0034*rng()
        function tip(s, out, rise) {
          pos.push(x+s*tx+out*tz, y+(b.y-a.y)*s/span+rise, z+s*tz-out*tx)
          uv.push(x+s, z+out)
        }
        tip(dist-width,-.0006,-.0002)
        tip(dist+width,-.0006,-.0002)
        tip(dist+.004*(rng()-.5),len,.0026*rng()-.0007)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  mesh(g,material,geo).name = 'Loose ends of the overlock'
}

export function rug(p,f) {
  const g = group(p,'Worn broadloom rug',f.x,0,f.z,f.yaw)
  const a = f.w*500, b = f.d*500
  // Densest at the upturned corner on the TV end of the aisle.
  const xs = [-a,-a+20,-a+112,-a+241,-a*.61,-a*.38,-a*.15,0,
    a*.22,a*.46,a*.68,a-248,a-147,a-96,a-55,a-20,a]
  const zs = [-b,-b+20,-b+54,-b+97,-b+154,-b+262,-b*.51,-b*.24,
    0,b*.33,b*.68,b-139,b-20,b]
  const nx = xs.length-1, nz = zs.length-1
  const {sin,cos,exp} = Math
  function point(i,j,row) {
    const [inset,h] = binding[row]
    const sx = i===0 ? -1 : i===nx ? 1 : 0
    const sz = j===0 ? -1 : j===nz ? 1 : 0
    const pad = sx && sz ? 20-(20-inset)*Math.SQRT1_2 : inset
    const x = xs[i]-sx*pad, z = zs[j]-sz*pad
    const dx = 1.28*sin(.011*z+.003*x)+.62*cos(.035*z+.001*x)
    const dz = 1.15*cos(.009*x+.002*z)+.76*sin(.034*x+.001*z)
    const bend = Math.max(0, 1-(a-x)/156-(b+z)/192)
    const roll = 14*bend*bend + 1.9*exp(-(((x+584)/146)**2 + ((z+b)/57)**2))
    const nap = .19*cos(.014*x+.009*z) + .14*sin(.024*z-.01*x)
    return [(x+dx-h*.18*bend)*.001, (h*(1+nap/10)+roll)*.001, (z+dz+h*.146*bend)*.001]
  }

  sheet(g,pile(),nx,nz,(u,v,i,j)=>{
    const [x,y,z] = point(i,nz-j,0)
    return [x,y,z,.5+x/(f.w-.024),.5-z/(f.d-.024)]
  }).name = 'Distressed cut pile'
  sheet(g,mat('linen',{color:0xafa593}),nx,nz,(u,v,i,j)=>{
    const [x,y,z] = point(i,j,binding.length-1)
    return [x,y,z,x,z]
  }).name = 'Woven backing'

  const rim = []
  for (let i=0; i<nx; i++) rim.push([i,0])
  for (let j=0; j<nz; j++) rim.push([nx,j])
  for (let i=nx; i>0; i--) rim.push([i,nz])
  for (let j=nz; j>0; j--) rim.push([0,j])
  const cloth = mat('linen',{color:0xd0c5b6,roughness:1})
  const edge = sheet(g,cloth,rim.length,binding.length-1,(u,v,i,j)=>{
    const [ix,iz] = rim[i%rim.length]
    const [x,y,z] = point(ix,iz,j)
    const s = iz===0 ? a+xs[ix] : ix===nx ? 2*a+b+zs[iz] :
      iz===nz ? 3*a+2*b-xs[ix] : 4*a+3*b-zs[iz]
    return [x,y,z,i===rim.length ? .004*(a+b) : .001*s,.0018*j]
  },1,1,true)
  edge.name = 'Bound edge and stitch channel'
  looseEnds(g,edge,rim.length,cloth)
  return g
}
