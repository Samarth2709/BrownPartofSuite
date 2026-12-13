import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded, pi, tau } from '../common/forms.js'

const { sin, cos, asin, atan, sqrt, hypot, SQRT2 } = Math
const radius = .117, stripe = .11
const lip = .0032 / radius, edge = .00165 / radius

// A 34 mm repeat of slightly irregular moulded pebbles. Use the same height
// field for the worn crowns, rougher valleys and physical normal gradients.
let leather
function finish() {
  if (leather) return leather
  leather = mat(0xffffff, { vertexColors:true, roughness:.82 }).clone()
  leather.name = 'Pebbled basketball leather'
  if (typeof document === 'undefined') return leather
  const n = 128, pitch = .034, rand = seeded(388)
  const h = new Float32Array(n*n), at = (x,y) => (x & (n-1)) + n*(y & (n-1))
  for (let j=0; j<16; j++) for (let i=0; i<14; i++) {
    const cx = (i + .5*(j%2) + .14*(rand()-.5))*n/14, cy = j*8 + rand()-.5
    const a = 4.1 + .55*rand(), b = 3.9 + .54*rand(), height = .88 + .12*rand()
    for (let y=Math.floor(cy)-4; y<=cy+5; y++) for (let x=Math.floor(cx)-4; x<=cx+5; x++) {
      const q = ((x-cx)/a)**2 + ((y-cy)/b)**2
      if (q<1) h[at(x,y)] = Math.max(h[at(x,y)],height*(1-q*q)**2)
    }
  }
  const dye = new Uint8Array(4*n*n), normal = new Uint8Array(dye.length), rough = new Uint8Array(dye.length)
  const gain = .00023*n/(2*pitch)
  let sum = 0
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const i = 4*at(x,y), crown = h[i/4], grain = rand()-.5
    const dx = gain*(h[at(x-1,y)]-h[at(x+1,y)]), dy = gain*(h[at(x,y-1)]-h[at(x,y+1)])
    const s = 127 / hypot(dx,dy,1)
    normal.set([128+s*dx,128+s*dy,128+s,255], i)
    const c = Math.round(212 + 36*crown + 11*grain)
    dye.set([c,c,c,255],i)
    rough.set([0,242 - 52*crown + 19*grain,0,255],i)
    sum += c
  }
  function tile(data) {
    const tex = new T.DataTexture(data,n,n)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.repeat.setScalar(1/pitch)
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.magFilter = T.LinearFilter
    tex.generateMipmaps = true
    tex.anisotropy = 4
    tex.needsUpdate = true
    return tex
  }
  leather.map = tile(dye)
  leather.color.multiplyScalar(255*n*n/sum)
  leather.normalMap = tile(normal)
  leather.roughnessMap = tile(rough)
  return leather
}

// In each half panel, u follows the diagonal channel from the end of the
// ball and v is angular distance from it. The cream insert has constant
// width on the sphere, then rounds into the diagonal at a tangent.
const middle = u => atan(sin(u))
function border(i, offset) {
  const join = .39, u = join + Math.max(0,i-3)*(pi/2-join)/11
  const a = asin(SQRT2*sin(stripe-offset)/hypot(1,sin(u)))
  const v = middle(u)-a
  if (i>=3) return [u,v]
  const slope = cos(u)*(1+sin(u)*Math.tan(a))/(1+sin(u)**2)
  const center = u+v*slope, r = hypot(v*slope,v)
  const start = asin(lip/r), t = start+(asin(v/r)-start)*i/3
  return [center-r*cos(t),r*sin(t)]
}

function casing() {
  const pos = [], uv = [], colors = [], indices = [], smooth = []
  const orange = new T.Color(0xba512e), cream = new T.Color(0xf1e2be)
  const rubber = new T.Color(0x261e1b)
  const p = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  const read = (i,out) => out.fromArray(pos,3*i)
  function vertex(dir,depth,color,swap,radial=true) {
    const i = pos.length/3, r = radius-depth
    const {x,y,z} = dir
    pos.push(r*x,r*y,r*z)
    color.toArray(colors,3*i)
    // The chart follows the cream stripe, with its cut in the diagonal
    // channel. Continue the very same projection over the valve surround.
    uv.push(radius*Math.atan2(x,Math.abs(swap?z:y)),radius*asin(swap?y:z))
    if (radial) smooth.push(i)
    return i
  }
  // Mirrored patches alternate winding.
  function tri(i,j,k) {
    read(i,a); read(j,b); read(k,c)
    if (b.sub(a).cross(c.sub(a)).dot(a)>0) indices.push(i,j,k)
    else indices.push(i,k,j)
  }
  function connect(row,next,plug=false) {
    if (!row) return
    const m = row.length-1, n = next.length-1
    let i=0, j=0
    while (i<m || j<n) {
      if (plug && i===2 && j===2) {
        valve([row[i],row[i+1],next[j+1],next[j]])
        i++; j++
      } else if (j===n || (i<m && (i+1)*n <= (j+1)*m)) {
        tri(row[i],row[i+1],next[j])
        i++
      } else {
        tri(row[i],next[j],next[j+1])
        j++
      }
    }
  }

  // Replace one leather quad with a pressed annulus and recessed needle port.
  function valve(corners) {
    const axis = new T.Vector3()
    for (const i of corners) axis.add(read(i,p))
    axis.normalize()
    const swap = Math.abs(axis.z)>Math.abs(axis.y)
    const x = read(corners[0],new T.Vector3()).projectOnPlane(axis).normalize()
    const y = new T.Vector3().crossVectors(axis,x)
    if (read(corners[1],p).dot(y)<0) y.negate()
    const ring = (r,d,tint) => {
      const shade = new T.Color(tint)
      return Array.from({length:16},(_,j)=>{
        const s = r*cos(tau*j/16), t = r*sin(tau*j/16)
        p.copy(axis).multiplyScalar(radius).addScaledVector(x,s).addScaledVector(y,t).normalize()
        return vertex(p,d,shade,swap,d===0)
      })
    }
    let prev = ring(.005,0,0x9f4126)
    for (let i=0; i<4; i++) {
      const l = corners[i], r = corners[(i+1)%4], k = 4*i
      tri(l,r,prev[k+2])
      for (let j=0; j<4; j++) tri(j<2?l:r,prev[k+j],prev[(k+j+1)%16])
    }
    for (const [r,d,color] of [[.0041,.00064,0x321e17],[.0036,.00033,0x49322b],
      [.0013,.00036,0x332421],[.00072,.00165,0x120e0c]]) {
      const next = ring(r,d,color)
      connect([...prev,prev[0]],[...next,next[0]])
      prev = next
    }
    const center = vertex(axis,.00172,new T.Color(0x0d0b09),swap)
    for (let i=0; i<16; i++) tri(center,prev[i],prev[(i+1)%16])
  }

  for (const sx of [-1,1]) for (const sy of [-1,1]) for (const sz of [-1,1]) for (const swap of [false,true]) {
    function point(u,v,color,depth=0,radial=depth===0) {
      const x = sx*cos(u)*cos(v), y = (sin(u)*cos(v)+sin(v))/SQRT2, z = (sin(u)*cos(v)-sin(v))/SQRT2
      p.set(x,sy*(swap?z:y),sz*(swap?y:z))
      return vertex(p,depth,color,swap,radial)
    }
    const diagonal = []
    let pale, band, panel, channel
    function insert(u,v,fold,steps) {
      const row = Array.from({length:steps+1},(_,k)=>{
        const f = steps ? k/steps : 0
        return point(u+(fold-u)*f,v+(middle(fold)-v)*f,cream)
      })
      connect(pale,row)
      pale = row
      if (v<=lip+1e-8) diagonal.push([u,row[0]])
    }
    const tip = asin(Math.tan(lip))
    insert(tip,lip,tip,0)
    insert(.133,lip,.102,1)
    for (let i=0; i<=14; i++) {
      const [u,v] = border(i,-lip), [cu,cv] = border(i,lip)
      insert(cu,cv,i<3 ? .178+(.39-.178)*i/3 : cu,2)
      const steps = Math.ceil((v-lip)/.108 - 1e-6)
      const row = Array.from({length:steps+1},(_,k)=>point(u,lip+(v-lip)*k/(steps||1),orange))
      connect(panel,row, i===10 && sx===1 && sy===1 && sz===1 && swap)
      panel = row
      const groove = [pale[0]]
      for (const d of [edge,-edge]) {
        const [su,sv] = border(i,d)
        const id = point(su,sv,rubber,.00124)
        groove.push(id)
        if (!i) diagonal.push([su,id])
      }
      groove.push(row[steps])
      connect(band,groove)
      band = groove
      diagonal.push([u,row[0]])
    }
    for (const [u,id] of diagonal) {
      const first = u===tip
      const line = [point(first?0:u,0,rubber,.0015,true),
        point(first?asin(Math.tan(edge)):u,edge,rubber,.00124),id]
      connect(channel,line)
      channel = line
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  // Retain the channel walls' own normals without pulling a crease across
  // the crowns of the leather panels.
  for (const i of smooth) {
    read(i,p).normalize()
    g.attributes.normal.setXYZ(i,p.x,p.y,p.z)
  }
  return g
}

export function basketball(parent) {
  const root = group(parent,'Linen closet · basketball',5.159,3.726,5.19)
  const ball = mesh(root,finish(),casing())
  // Looking south, the cream cross falls to the right. Roll the ball onto
  // a leather crown at the equator for exact contact with the 3.609 m shelf.
  const pitch = pi/4 - (lip + (pi/4-stripe-2*lip)*5/6)
  ball.rotation.set(pi/2-pitch,pi-.62,0,'YXZ')
  return root
}
