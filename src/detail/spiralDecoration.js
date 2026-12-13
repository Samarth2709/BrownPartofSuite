import * as T from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { seeded, tau } from '../common/forms.js'

const { cos, sin, hypot } = Math
const red = 0xb62624
let print

// Follow the four arcs visible above the red tab. The return hides the
// centre and right side, so continue the same pitch across the whole face.
function peppermint() {
  if (print) return print
  const n = 384, pixels = new Uint8Array(n*n*4), random = seeded(266)
  const ink = new T.Color(red), cream = new T.Color(0xf5eee0)
  const sample = new T.Color(), sum = new T.Color(0)
  let count = 0
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const x = 360*((i+.5)/n-.5), y = 360*((j+.5)/n-.5)
    const dx = x-4.7, dy = y+5.2, r = hypot(dx,dy)
    const phase = (r-199.8)/50 - 4*Math.atan2(dy,dx)/tau
    const d = Math.abs(phase-Math.round(phase))
    const edge = hypot(x,y)
    const feather = .011+.31/(r+1)
    const stripe = 1-T.MathUtils.smoothstep(d,.26-feather,.26+feather)
    // The ink thins at the crimp and exposes a sliver of pale backing.
    const fade = T.MathUtils.smoothstep(edge,162,171)
    sample.copy(cream).lerp(ink,stripe*(1-.63*fade))
    sample.multiplyScalar(.986+.028*random())
    if (edge<170) { sum.add(sample); count++ }
    sample.convertLinearToSRGB()
    const k = 4*(j*n+i)
    pixels[k] = Math.round(255*sample.r)
    pixels[k+1] = Math.round(255*sample.g)
    pixels[k+2] = Math.round(255*sample.b)
    pixels[k+3] = 255
  }
  const map = new T.DataTexture(pixels,n,n)
  map.name = 'Peppermint spiral'
  map.colorSpace = T.SRGBColorSpace
  map.repeat.set(1/.36,1/.36)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  print = mat('vinyl',{color:0xffffff,map,roughness:.39,metalness:.075,
    userData:{bakeColor:sum.multiplyScalar(1/count).getHex()}})
  return print
}

// Closed sections, in millimetres. The two poles are single vertices.
function skin(profile,sides,point) {
  const pos = [], uv = [], index = []
  let prev
  for (const [k,row] of profile.entries()) {
    const pole = k===0 || k===profile.length-1
    const ring = Array.from({length:pole ? 1 : sides},(_,i)=>{
      const [x,y,z,u,v] = point(row,tau*i/sides)
      pos.push(x*.001,y*.001,z*.001)
      uv.push(u*.001,v*.001)
      return pos.length/3-1
    })
    if (prev) for (let i=0;i<sides;i++) {
      const j = (i+1)%sides
      if (prev.length>1) index.push(prev[i],prev[j],ring[i%ring.length])
      if (ring.length>1) index.push(ring[i],prev[j%prev.length],ring[j])
    }
    prev = ring
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function wrapper() {
  // Radius and distance from the wall. The back flattens against the pad,
  // then pinches into a narrow seal before rolling over onto the front.
  const profile = [
    [0,2.7],[38,2.7],[75,5.4],[106,10.5],[130,16.2],[148,22.8],
    [158,29],[163,34],[165,37],[166,37.4],[169.9,37.2],[170.5,38],
    [169.8,38.6],[166,38.6],[164.4,39.4],[162.5,43.8],[157,49.5],
    [148,54.1],[133,58.2],[110,62.2],[81,65.8],[48,68],[0,69]
  ]
  return skin(profile,80,([r,z],a)=>{
    const rim = T.MathUtils.smoothstep(r,105,165)
    const gather = sin(23*a+1.3*sin(5*a))+.52*cos(31*a+.7)
    // A short pale flap interrupts the upper-left outline above the tab.
    // Widen only the pressed edge there, leaving the inflated part round.
    const flap = 15*Math.exp(-(((a-2.67)/.07)**2))+3.5*Math.exp(-(((a-2.36)/.23)**2))
    const radius = r+rim*(1.1*sin(3*a)+.75*cos(7*a)+.48*gather)
      +flap*T.MathUtils.smoothstep(r,166,169.8)
    const y = .946*radius*sin(a)
    const x = 1.018*radius*cos(a)-.043*y
    const fold = rim*(1.55*sin(4*a-.32)+.87*cos(9*a)+1.1*gather)
    const bow = .85*sin(2*a+.4)*T.MathUtils.smoothstep(r,38,120)
    return [x,y,z+fold+bow,180+r*cos(a),180+r*sin(a)]
  })
}

function tab() {
  // The short folded end droops away from the seal. Its measured outer
  // tip is at (1.584, 2.108, .045). The broad root goes inside the rim.
  const sections = [
    [-244,-2,45,0,0],[-243,-3,45,6,1.6],[-240,-4,45,10,2.7],
    [-235,-4,45,13,3.3],[-225,-3,44,14.5,4.1],[-213,0,42,16.5,5.2],
    [-199,3,40,18.5,5.6],[-187,5,39,20,4.5],[-177,5,38,19,2.7],
    [-170,5,38,18,2.2],[-165,5,38,16,2.6],[-160,5,38,9,1.9],[-159,5,38,0,0]
  ]
  return skin(sections,18,([x,y,z,w,h],a)=>{
    const q = cos(a)
    const crease = h*(.54*T.MathUtils.smoothstep(w,6,16)*sin(6*q+.038*x)+.32*q)
    return [x,y+w*q,z+crease+h*sin(a),x,w*q+.13*h*sin(a)]
  })
}

export function spiralDecoration(parent) {
  const g = group(parent,'Striped wall decoration',1.828,2.11,0)
  mesh(g,peppermint(),wrapper()).name = 'Puffed spiral and pinched rim'
  mesh(g,mat('vinyl',{color:red,roughness:.41,metalness:.075}),tab()).name = 'Folded red end'
  // No exposed hook is resolved in the footage. Keep the mounting concealed.
  box(g,'paper',0,.009,Math.fround(.0015),.026,.045,.003,.0006,1).name = 'Foam adhesive pad'
  return g
}
