import * as T from 'three'
import { group, mesh } from '../../kit.js'
import { seeded, tau } from '../../common/forms.js'

const { abs, cos, exp, floor, hypot, max, min, sin } = Math
const bell = t => exp(-t*t)
const fade = t => T.MathUtils.smoothstep(t, 0, 1)
const tile = .59

// The raised locks and the individual fibres between them follow the same
// alternating sweeps. Coordinates here are fractions of a seamless repeat.
function direction(u, v) {
  const a = tau*u, b = tau*v
  return .93*sin(2*a+3*b+.9*cos(4*b)) + .72*cos(4*a-b) + .36*sin(5*a-7*b)
}

let charcoal
function pileMaterial() {
  const n = 512, rand = seeded(20653), loft = new Float32Array(n*n)
  const at = (x,y) => (x & (n-1)) + n*(y & (n-1))
  // Slightly splayed groups of cut yarn. Deposit each stroke with subpixel
  // coverage so fine strands survive at oblique angles and in the mip chain.
  for (let k=0; k<8700; k++) {
    const x = rand()*n, y = rand()*n
    const angle = direction(x/n,y/n) + (rand()-.5)*1.22
    const dx = cos(angle), dy = sin(angle), curl = (rand()-.5)*13
    const length = 11+rand()*22, mass = .4+rand()
    for (let j=0; j<5; j++) {
      const steps = floor(length*(.7+.5*rand())), splay = 3*(rand()-.5)
      const offset = (j-2)*1.48+rand(), weight = mass*(.48+rand())
      for (let i=0; i<steps; i++) {
        const t = i/steps, w = weight*(.26+t*(1.7-1.2*t))
        const side = offset+t*(splay+curl*(1-t))
        const u = x+i*dx-side*dy, v = y+i*dy+side*dx
        const a = floor(u), b = floor(v), f = u-a, g = v-b
        loft[at(a,b)] += w*(1-f)*(1-g)
        loft[at(a+1,b)] += w*f*(1-g)
        loft[at(a,b+1)] += w*(1-f)*g
        loft[at(a+1,b+1)] += w*f*g
      }
    }
  }
  const dye = new Uint8Array(n*n*4), relief = new Uint8Array(dye.length)
  let sum = 0
  for (let i=0; i<loft.length; i++) {
    const tone = floor(27 + 228*loft[i]/(loft[i]+1.95))
    dye[4*i] = dye[4*i+1] = dye[4*i+2] = tone
    dye[4*i+3] = 255
    sum += tone
  }
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const i = 4*at(x,y)
    const du = .006*(dye[4*at(x-1,y)]-dye[4*at(x+1,y)])
    const dv = .006*(dye[4*at(x,y-1)]-dye[4*at(x,y+1)])
    const f = 127/Math.sqrt(1+du*du+dv*dv)
    relief[i] = 128+du*f
    relief[i+1] = 128+dv*f
    relief[i+2] = 128+f
    relief[i+3] = 255
  }
  function texture(data) {
    const map = new T.DataTexture(data,n,n)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.generateMipmaps = true
    map.minFilter = T.LinearMipmapLinearFilter
    map.magFilter = T.LinearFilter
    map.anisotropy = 8
    map.needsUpdate = true
    return map
  }
  const color = 0x51515a
  return new T.MeshPhysicalMaterial({
    name:'Charcoal cut pile', color:new T.Color(color).multiplyScalar(255*n*n/sum),
    map:texture(dye), normalMap:texture(relief), roughness:.98, ior:1.21,
    vertexColors:true, userData:{bakeColor:color}
  })
}

// Broad, curved tracks through the aisle catch the light differently from
// the more tangled pile at the desk. Warp the fibre repeat along with them.
function nap(x,z) {
  const wave = sin(11*x+5*z+.87*cos(13*z-3*x))
  const drift = cos(13*z-7*x+1.3*sin(6*x+z))
  const r = z-1.18-.066*sin(4*x)-.024*wave
  const sweep = (.44*bell(r/.067)-.30*bell((r+.11)/.061)+.28*bell((r-.22)/.06))
    * (.86+.28*drift)
  return {
    u:(x+.023*drift+.011*wave)/tile, v:(-z+.021*wave+.012*drift)/tile,
    shade:1+.14*drift+.11*wave+sweep+.06*sin(41*x-28*z+wave)
  }
}

// Allow for the fan straddling the end of the rug, the desk pedestal,
// floor lamps and the rolling path of the chair.
function height(x,z) {
  const fan = fade((hypot(x-4.518,z-1.459)-.16)/.08)
  const desk = max(2.63-x,x-3.25,z-.70)
  const chair = abs(hypot(x-2.31,z-.991)-.298)-.105
  const free = fade(min(desk,chair)/.06)
  return .006+fan*(.006+free*.00076*sin(29*x+4*z)*cos(36*z-7*x))
}

export function shag(p) {
  const rug = group(p,'Charcoal shag rug',3.27,0,.835)
  const rand = seeded(20626), finish = charcoal ??= pileMaterial()
  const pos = [], uv = [], color = [], index = []
  function point(x,y,z,tint=1) {
    const {u,v,shade} = nap(x,z), value = shade*tint
    pos.push(x-rug.position.x,y,z-rug.position.z)
    uv.push(u,v)
    color.push(value,value,value)
    return pos.length/3-1
  }
  function quad(a,b,c,d) { index.push(a,b,c,c,b,d) }
  function layer(name) {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setIndex(index)
    g.computeVertexNormals()
    mesh(rug,finish,g).name = name
    pos.length = uv.length = color.length = index.length = 0
  }

  // Follow the baseboard return at the window pier. Soften the five outer
  // corners, and keep the binding under the back foot of the desk.
  const nx = 55, nz = 35, cutX = 50, cutZ = 4
  const rows = [], rim = []
  for (let j=0; j<=nz; j++) {
    const row = rows[j] = []
    for (let i=0; i<=(j<cutZ ? cutX : nx); i++) {
      const sx = i===0 ? -1 : i===nx || (i===cutX && j<=cutZ) ? 1 : 0
      const sz = j===nz ? 1 : j===0 || (j===cutZ && i>=cutX) ? -1 : 0
      const inset = sx && sz && (i!==cutX || j!==cutZ) ? .011 : 0
      let x = i<=cutX ? 2.077+i*(4.225-2.077)/cutX : 4.225+(i-cutX)*(4.463-4.225)/(nx-cutX)
      let z = j<=cutZ ? .072+j*.048 : .264+(j-cutZ)*(1.598-.264)/(nz-cutZ)
      x -= sx*(inset+.0014*sin(31*z))
      z -= sz*(inset+.0013*cos(23*x))
      if (j===0) z += (.058-z)*fade((.345-abs(x-2.85))/.10)
      const y = height(x,z)
      const id = point(x,y,z,.89+.22*rand())
      row.push({x,y,z,sx,sz,id})
      if (i && j && rows[j-1][i]) quad(rows[j-1][i-1].id,row[i-1].id,rows[j-1][i].id,id)
    }
  }
  rim.push(...rows[0])
  for (let j=1; j<cutZ; j++) rim.push(rows[j][cutX])
  rim.push(...rows[cutZ].slice(cutX))
  for (let j=cutZ+1; j<nz; j++) rim.push(rows[j][nx])
  rim.push(...rows[nz].slice().reverse())
  for (let j=nz-1; j>0; j--) rim.push(rows[j][0])
  for (const a of rim) {
    const {x,y,z,sx,sz} = a
    const d = min(.004,z-.0555)/hypot(sx,sz)
    a.lip = point(x+d*sx,y*.64,z+d*sz,.75)
    a.foot = point(x+.7*d*sx,0,z+.7*d*sz,.48)
  }
  for (let i=0; i<rim.length; i++) {
    const a = rim[i], b = rim[(i+1)%rim.length]
    quad(a.id,b.id,a.lip,b.lip)
    quad(a.lip,b.lip,a.foot,b.foot)
  }
  layer('Combed underpile and rolled binding')

  // Low, bent ribbons emerge from below the continuous nap, broaden at
  // the crest and turn down into it again. No upright cones or open gaps.
  for (let i=0; i<3000; i++) {
    const x = 2.125+rand()*2.29, z = .116+rand()*1.44
    if ((x>4.176 && z<.31) || (x>4.36 && z>1.29) ||
        (x>2.65 && x<3.22 && z<.67) || abs(hypot(x-2.31,z-.991)-.298)<.074) {
      i--
      continue
    }
    const {u,v} = nap(x,z)
    const angle = direction(u,v)+(rand()-.5)*1.28
    const dx = cos(angle), dz = -sin(angle)
    const length = .015+.025*rand(), w = .0016+.0032*rand()
    const rise = .002+.0049*rand(), bend = (rand()-.5)*.009
    const tint = .81+.43*rand()
    function pair(t,side,width,dy,value) {
      const px = x+t*length*dx-side*dz, pz = z+t*length*dz+side*dx
      const y = height(px,pz)+dy
      point(px+width*dz,y,pz-width*dx,value*tint)
      return point(px-width*dz,y,pz+width*dx,value*tint)-1
    }
    const root = pair(0,0,w*.74,-.002,.72)
    const crest = pair(.48, bend, w, rise, 1.14)
    const tip = pair(1,bend*.6,w*(.12+.38*rand()),rise*rand()-.001,1)
    quad(root,root+1,crest,crest+1)
    quad(crest,crest+1,tip,tip+1)
  }
  // Irregular overlapping ends spill over all the way around the hem.
  for (let i=0; i<rim.length; i++) {
    const a = rim[i], b = rim[(i+1)%rim.length]
    const length = hypot(b.x-a.x,b.z-a.z), count = Math.ceil(length/.00272)
    const dx = (b.x-a.x)/length, dz = (b.z-a.z)/length
    for (let j=0; j<count; j++) {
      const t = (j+.26+.48*rand())/count
      const x = a.x+t*(b.x-a.x), z = a.z+t*(b.z-a.z), y = a.y+t*(b.y-a.y)
      const w = (.49+.37*rand())*length/count, tip = w*(.1+.47*rand())
      const reach = min(.004+.011*rand(),z-.0558)
      const curl = (rand()-.5)*reach*.76
      const px = x+dz*reach+dx*curl, pz = z-dx*reach+dz*curl
      const py = y*(.19+.81*rand()), tint = .62+.57*rand()
      const l = point(x-dx*w-dz*.0006,y-.0004,z-dz*w+dx*.0006)
      const r = point(x+dx*w-dz*.0006,y-.0004,z+dz*w+dx*.0006)
      const endL = point(px-dx*tip,py,pz-dz*tip,tint)
      const endR = point(px+dx*tip,py,pz+dz*tip,tint)
      quad(l,r,endL,endR)
    }
  }
  layer('Swept locks and frayed ends')
  return rug
}
