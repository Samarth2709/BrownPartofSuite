import * as T from 'three'
import { group, mat, mesh } from '../../kit.js'
import { signed, tau } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos, PI } = Math
const point = (x,y,z) => new T.Vector3(x,y,z)

// Closed sections with a sharp cut at each end. The two copies at the
// texture seam share a normal, but the flat ends have their own normals.
function loft(parent, name, material, rows, tex, reverseCut=0) {
  const pos = [], uv = [], index = [], n = rows[0].length
  for (let j=0; j<rows.length; j++) {
    let run = 0
    for (let i=0; i<=n; i++) {
      const p = rows[j][i%n], a = pos.length/3
      if (i) run += p.distanceTo(rows[j][i-1])
      pos.push(p.x,p.y,p.z)
      uv.push(...tex(i,j,run,p))
      if (!i || !j) continue
      if (j<=reverseCut) index.push(a-n-2,a-n-1,a, a-n-2,a,a-1)
      else index.push(a-n-2,a-n-1,a-1, a-1,a-n-1,a)
    }
  }
  for (const end of [0,1]) {
    const row = end ? rows.at(-1) : rows[0]
    const c = row.reduce((s,p) => s.add(p),point(0,0,0)).divideScalar(n)
    const base = pos.length/3
    const u = row[0].clone().sub(c).normalize()
    const v = row[Math.floor(n/4)].clone().sub(c)
    v.addScaledVector(u,-v.dot(u)).normalize()
    pos.push(c.x,c.y,c.z)
    uv.push(.5,.5)
    row.forEach((p,i) => {
      const d = p.clone().sub(c)
      pos.push(p.x,p.y,p.z)
      uv.push(.5+d.dot(u),.5+d.dot(v))
      const a = base+1+i, b = base+1+(i+1)%n
      if (end) index.push(base,a,b)
      else index.push(base,b,a)
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  const normal = g.attributes.normal
  for (let j=0; j<rows.length; j++) {
    const a = j*(n+1), b = a+n
    const avg = new T.Vector3().fromBufferAttribute(normal,a)
      .add(new T.Vector3().fromBufferAttribute(normal,b)).normalize()
    for (const i of [a,b]) normal.setXYZ(i,avg.x,avg.y,avg.z)
  }
  mesh(parent,material,g).name = name
}

// A small gold imprint on the shiny near panel. Its wording in the film
// is indistinct. Increasing Z reads left to right after the room reflection.
let coating
function laminate() {
  if (coating) return coating
  const color = 0x25242b
  coating = mat('vinyl',{name:'Ink black coated tote', color, roughness:.39,
    normalScale:new T.Vector2(.12,.12)}).clone()
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 128
    const ink = c.getContext('2d')
    ink.fillStyle = '#25242b'
    ink.fillRect(0,0,c.width,c.height)
    ink.fillStyle = '#b59864'
    ink.textAlign = 'center'
    ink.font = '42px Georgia, serif'
    ink.fillText('EVERYDAY TOTE',192,80,335)
    coating.color.set(0xffffff)
    coating.map = new T.CanvasTexture(c)
    coating.map.colorSpace = T.SRGBColorSpace
    coating.map.anisotropy = 8
    coating.map.repeat.set(1/.153,1/.051)
    coating.map.offset.set(.035,-1.70)
  }
  return coating
}

// Corresponding floor and mouth coordinates in the flat-bottomed bag's
// frame. The mouth has collapsed toward the wall and the rear corner dips.
// The close-spaced knots on the front form the bright vertical crease.
const pattern = [
  // base X,Z       rim X,Y,Z
  [ .143,-.146,   .142,.264,-.002],
  [ .153,-.112,   .140,.260, .012],
  [ .155,-.059,   .134,.251, .029],
  [ .151, .002,   .129,.246, .039],
  [ .154, .030,   .126,.244, .043],
  [ .148, .038,   .119,.242, .049],
  [ .134, .080,   .099,.222, .086],
  [ .097, .121,   .077,.207, .102],
  [ .063, .125,   .057,.199, .103],
  [ .010, .117,   .005,.191, .105],
  [-.057, .105,  -.046,.173, .114],
  [-.145, .075,  -.164,.126, .135],
  [-.163, .055,  -.174,.125, .117],
  [-.164,-.014,  -.147,.142, .037],
  [-.168,-.089,  -.152,.149,-.042],
  [-.144,-.169,  -.121,.156,-.071],
  [-.090,-.179,  -.069,.172,-.061],
  [-.030,-.179,  -.014,.193,-.036],
  [ .033,-.170,   .039,.216,-.049],
  [ .119,-.157,   .131,.254,-.013]
]

function body(bag) {
  const columns = []
  pattern.forEach((a,i) => {
    const b = pattern[(i+1)%pattern.length]
    columns.push(a,a.map((x,k) => (x+b[k])/2))
  })
  // Match the folds and triangle diagonals on both sides of the laminate
  // so the lining follows even the deepest darts without crossing the face.
  const heights = [.04,.09,.15,.23,.33,.43,.54,.65,.76,.85,.929,.94,.947,.987]
  const inside = heights.map(t => [t,.978])
  inside.push([.995,.981])
  const outside = heights.map(t => [t,t===.94 ? .9985 : 1]).reverse()
  const lip = inside.length+2
  const profile = [[0,.942,.005],...inside,[1,.983],[1,.992,.0006],[1,1],
    ...outside,[.012,.984],[0,.954]]
  const rings = profile.map(([t,s,lift=0]) => columns.map(([x,z,X,h,Z],i) => {
    const a = tau*i/columns.length
    const fold = sin(PI*t)*(.005*sin(6*a+4*t)+.0025*cos(9*a-12*t))
    const dart = .005*sin(8*a+14*t)*sin(PI*t)**2
    return point(s*(x+(X-x)*t+fold),h*t+lift,
      s*(z+(Z-z)*t+dart+.006*sin(PI*t)*cos(4*a))+(1-s)*t*.049)
  }))
  loft(bag,'Pleated shell with turned lip',laminate(),rings,(i,j) => {
    const t = profile[j][0]
    return [i*.010,j<lip ? .462-.23*t : .23*t+(j===lip ? .001 : 0)]
  },inside.length)
}

// Ribbon webbing twists from edge-on to broadside over the arch. Transport
// the section along the strap to avoid a flip at either inflection.
function handle(bag,name,knots,twist) {
  const path = new T.CatmullRomCurve3(knots.map(p => point(...p)))
  const length = path.getLength(), count = 34
  let previous = path.getTangentAt(0)
  const width = point(1,0,.62)
  width.addScaledVector(previous,-width.dot(previous)).normalize()
  const rings = Array.from({length:count+1},(_,j) => {
    const t = j/count, c = path.getPointAt(t), tangent = path.getTangentAt(t)
    width.applyQuaternion(new T.Quaternion().setFromUnitVectors(previous,tangent))
    previous = tangent
    const u = width.clone().applyAxisAngle(tangent,twist(t))
    const v = new T.Vector3().crossVectors(tangent,u)
    return Array.from({length:8},(_,i) => {
      const a = tau*(i+.5)/8
      return c.clone().addScaledVector(u,.0095*signed(cos(a),.28))
        .addScaledVector(v,.0011*signed(sin(a),.28))
    })
  })
  loft(bag,name,mat('cotton',{color:0x1c1920,roughness:.57}),rings,
    (i,j,run) => [run,length*j/count])
}

function folded(p,name,material,x,y,z,w,h,d,phase,roll=0) {
  const g = group(p,name,x,y,z)
  const profile = [[.71,1],[.83,1],[.90,1],[.955,.985],[.991,.87],[1,.64],[.989,.47],
    [1,.34],[.992,.14],[.965,.025],[.92,0]]
  const rows = profile.map(([r,t]) => Array.from({length:36},(_,i) => {
    const a = tau*i/36, edge = .005*sin(5*a+phase)+.0015*cos(9*a+2*t)
    const slack = .002*sin(3*a+phase)*sin(PI*t)
    const px = (w*.5*r+edge)*signed(cos(a),.27)
    const pz = (d*.5*r+edge)*signed(sin(a),.27)
    // The free end springs up at the wall side, clear of the bag's base.
    const curl = roll*T.MathUtils.smoothstep(-pz,.190,.240)*
      (1-T.MathUtils.smoothstep(Math.abs(px),.088,.182))
    return point(px, (h+curl)*t+slack,pz)
  }))
  loft(g,'Turned double fold',material,rows,(i,j,run,v) => [v.x+.2*v.y,-v.z+.7*v.y])
}

export function tote(p) {
  const stack = group(p,'Tote and folded fabric on wardrobe',.500,2.010,.450)
  folded(stack,'Folded stone cotton',cloth(0x958d80),.021,0,.020,.460,.021,.701,1)
  folded(stack,'Folded charcoal canvas',cloth(0x36343b,'canvas'),.011,.021,-.026,.394,.025,.511,3,.038)
  const bag = group(stack,'Dark shopping tote',0,.046,0)
  body(bag)
  handle(bag,'Upright ribbon handle',[
    [.134,.240,-.009],[.142,.265,-.004],[.149,.313,.019],[.154,.350,.045],
    [.137,.368,.086],[.116,.392,.116],[.086,.387,.143],[.060,.348,.154],
    [.069,.276,.133],[.079,.210,.101],[.073,.181,.095]
  ],t => -.90*t+.32*sin(tau*t))
  handle(bag,'Lower ribbon handle',[
    [-.006,.166,.105],[-.013,.195,.112],[-.057,.243,.108],[-.109,.266,.112],
    [-.148,.286,.127],[-.173,.247,.169],[-.169,.191,.158],
    [-.157,.135,.136],[-.152,.106,.122]
  ],t => .60*(1-t)**6-1.2*t-.56*sin(tau*t))
  return stack
}
