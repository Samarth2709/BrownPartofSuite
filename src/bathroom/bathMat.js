import { DoubleSide, Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'
import { L } from '../layout.js'

// Millimetres from the virtual square corner nearest the sink and shower.
// The short edge and tag are visible at 2:15. The far end is estimated.
const width = 466, depth = 674, radius = 65, hem = 9
const nx = 26, nz = 38
const { sin, cos, exp, abs, max, min, hypot } = Math

function point(i,j) {
  let x = hem + (width-2*hem)*i/nx, z = hem + (depth-2*hem)*j/nz
  // Round the corner cells without collapsing any of the interior rows.
  const dx = x - max(radius,min(x,width-radius))
  const dz = z - max(radius,min(z,depth-radius))
  const len = hypot(dx,dz) || 1, outX = dx/len, outZ = dz/len
  const reach = max(abs(dx),abs(dz))
  x += reach*outX - dx
  z += reach*outZ - dz
  x += 1.05*sin(.031*z+.009*x) + .38*cos(.071*z)
  z += .86*cos(.024*x-.016*z) + .43*sin(.058*x)

  // Darker swaths of flattened loops across the step out of the shower.
  const brushed = sin(.054*x+.022*z+1.6*sin(.041*z)) * cos(.049*z-.019*x)
  const tuft = sin(.123*x+.057*z)*cos(.102*z-.025*x)
  const wear = exp(-(((x-198+.21*(z-335))/128)**2 + ((z-335)/207)**2))
  const nap = .075*brushed + .049*tuft - wear*(.055+.035*brushed)
  const y = 8.35 + 3*nap - .65*wear - .75*(reach/(radius-hem))**4
  return {x,y,z,outX,outZ,nap}
}

// Distance out from the pile, height and linear tint.
// The binding dips at the stitch line and rolls under to meet the slate.
const binding = [
  [0,0,1], [1.6,5.55,.72], [2.9,6.25,.94], [5.6,6.65,1.04],
  [7.8,6.1,1], [9,4.5,.96], [8.9,2.1,.91], [7.5,.55,.84], [5,0,.8]
]

function boundEdge(p) {
  const rim = [], colors = []
  for (let i=0;i<nx;i++) rim.push(point(i,0))
  for (let j=0;j<nz;j++) rim.push(point(nx,j))
  for (let i=nx;i>0;i--) rim.push(point(i,nz))
  for (let j=nz;j>0;j--) rim.push(point(0,j))
  let length = 0
  rim.forEach((q,i) => {
    q.s = length
    const next = rim[(i+1)%rim.length]
    length += hypot(next.x-q.x,next.z-q.z)
  })
  const thread = mat('cotton',{color:0x827f84,roughness:1,vertexColors:true})
  const edge = sheet(p,thread,rim.length,binding.length-1,(u,v,i,j) => {
    const q = rim[i%rim.length], [offset,height,tint] = binding[j]
    const y = j ? height*(1+.16*q.nap) : q.y
    const tone = tint*(1+.4*q.nap)
    colors.push(tone,tone,tone)
    return [(q.x+q.outX*offset)*.001,y*.001,(q.z+q.outZ*offset)*.001,
      .001*(i===rim.length ? length : q.s),.017*v]
  },1,1,true)
  edge.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  edge.name = 'Rolled cotton binding'
}

function careTag(p) {
  // The tape is caught in the curb-side binding and turns back over the nap.
  // Follow the same three spans as the binding, including its small waviness.
  const seam = [5,6,7,8].map(j => point(0,j))
  const fold = [
    [1.1,4.3],[-.35,5.3],[-.45,6.6],[.7,7.3],[3.5,7.39],
    [5.1,7.24],[5.8,6.77],[6.6,7.35],[9.6,8.39],[15,8.77],
    [23,9.2],[32,8.9],[39,8.81],[40.8,9.12],[41.25,9.13],
    [41.51,9.04],[41.61,8.8],[41.51,8.58],[41.23,8.5]
  ]
  const travel = [0]
  for (let j=1;j<fold.length;j++) {
    const [x,y] = fold[j], [px,py] = fold[j-1]
    travel.push(travel[j-1]+hypot(x-px,y-py))
  }
  const colors = []
  const tape = mat('cotton',{color:0xf8f6ee,side:DoubleSide,vertexColors:true})
  const tag = sheet(p,tape,18,fold.length-1,(u,v,i,j) => {
    const k = min(2,Math.floor(3*u)), f = 3*u-k
    const a = seam[k], b = seam[k+1], [x,y] = fold[j]
    const free = max(0,x/42), bow = sin(6*u+.055*x)
    const lift = free*(.45+.39*bow+1.2*u**6)
    const tone = j===6 ? (i%2 ? .94 : .73) : 1
    colors.push(tone,tone,tone)
    return [(a.x+f*(b.x-a.x)-hem+x+free*bow)*.001,(y+lift)*.001,
      (a.z+f*(b.z-a.z)+free*(1.7+.65*bow))*.001,.052*u,.001*travel[j]]
  })
  tag.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  tag.name = 'White sewn-in care tag'
}

export function bathMat(parent) {
  const p = group(parent,'Grey bath mat',7.106,L.baths.vanity.y,.718,.165)
  const colors = []
  const cotton = mat('terry',{color:0x8c898e,vertexColors:true})
  const pile = sheet(p,cotton,nx,nz,(u,v,i,j) => {
    const {x,y,z,nap} = point(i,nz-j)
    const tone = 1+nap
    colors.push(tone,tone,tone)
    return [x*.001,y*.001,z*.001,x*.001,-z*.001]
  })
  pile.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  pile.name = 'Low cotton pile'
  boundEdge(p)
  careTag(p)
  return p
}
