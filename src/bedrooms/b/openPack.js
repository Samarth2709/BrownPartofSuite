import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector2, Vector3 } from 'three'
import { box, group, mat, mesh, pipe } from '../../kit.js'
import { sheet, signed, tau } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos, exp, abs, PI, max } = Math
const v = (x, y, z) => new Vector3(x, y, z)
const bell = x => exp(-x*x)

// The rings run around a padded panel or a strap. Keep the cut ends flat,
// independent of the smooth normals along the fabric and across the UV seam.
function loft(p, name, m, rings, start = true, end = true) {
  const n = rings[0].length, pos = [], uv = [], ix = []
  let along = 0
  rings.forEach((ring, j) => {
    if (j) along += ring[0].distanceTo(rings[j-1][0])
    let around = 0
    for (let i = 0; i <= n; i++) {
      const a = pos.length / 3, q = ring[i%n]
      if (i) around += q.distanceTo(ring[i-1])
      pos.push(q.x, q.y, q.z)
      uv.push(around, along)
      if (i && j) ix.push(a-n-2, a-n-1, a-1, a-1, a-n-1, a)
    }
  })
  function cap(row, sign) {
    const c = row.reduce((s, q) => s.add(q), v(0,0,0)).divideScalar(n)
    const u = row[0].clone().sub(c).normalize()
    const w = row[Math.floor(n/4)].clone().sub(c)
    w.addScaledVector(u, -w.dot(u)).normalize()
    const a = pos.length / 3
    pos.push(c.x,c.y,c.z)
    uv.push(0,0)
    row.forEach((q,i) => {
      const d = q.clone().sub(c)
      pos.push(q.x,q.y,q.z)
      uv.push(d.dot(u),d.dot(w))
      ix.push(a, a+1+i, a+1+(i+sign+n)%n)
    })
  }
  if (start) cap(rings[0], -1)
  if (end) cap(rings.at(-1), 1)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos,3))
  g.setAttribute('uv', new Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  g.computeVertexNormals()
  const normal = g.attributes.normal
  for (let j = 0; j < rings.length; j++) {
    const a = j*(n+1)
    const q = v().fromBufferAttribute(normal,a).add(v().fromBufferAttribute(normal,a+n)).normalize()
    for (const i of [a, a+n]) normal.setXYZ(i, q.x,q.y,q.z)
  }
  mesh(p, m, g).name = name
}

// Rounded out at the open end, squared off against the dresser. Pinch the
// side gussets in at the binding and leave the front wall slumped forward.
function wall(a, t, scale = 1, lift = 0) {
  const x = sin(a), z = cos(a), k = 3.3 + 1.04*z
  const rim = .148 + .014*z - .011*x + .008*sin(3*a+.4) + .004*cos(6*a)
    - .011*bell((a-3.55)/.26) + .009*bell((a-2.21)/.19)
  const folds = .045*sin(5*a + 3*t) + .021*cos(11*a-4*t) + .02*sin(8*a+12*t)
    - .082*bell((a-2.28-.29*t)/.12) - .068*bell((a-4.08+.25*t)/.16)
  const r = scale * (1 + folds*sin(PI*t) + t*.025*cos(7*a)) /
    (abs(x)**k + abs(z)**k)**(1/k)
  const sag = .014*bell((a-4.74)/.66)*sin(PI*t)
  const back = .030*max(0,z)**4*bell((x+.34)/.49)
  return v(.164*x*r - .005*t-sag, t*rim+lift, .159*z*r - .006*t+back)
}

function shell(p, nylon, binding, liner) {
  const row = ([t, s, y]) => Array.from({length:56}, (_,i) => wall(tau*i/56,t,s,y))
  const lip = [1,.962,.001]
  loft(p, 'Black canvas gussets and rolled opening', nylon, [
    [0,.74], [0,.835], [.035,.907], [.13,.967], [.22,.988], [.25,.981],
    [.28,1], [.43,1.01], [.60,1], [.76,.98], [.88,1], [.965,1],
    [1,.994], [1,.978,.0015], lip
  ].map(row), true, false)
  loft(p, 'Pearl gray padded lining', liner, [
    lip, [.982,.942], [.92,.928], [.77,.91], [.55,.902], [.41,.857],
    [.34,.768], [.34,.62], [.355,.48], [.36,.30], [.37,.13]
  ].map(row), false, true)
  const rim = Array.from({length:29}, (_,i) => wall(PI*(.5+i/28),1,.994,.001))
  pipe(p, binding, rim, .0022, 36, 6).name = 'Open zipper coil'
  const crease = Array.from({length:9}, (_,i) => wall(tau*(15+i)/56,.86,.916))
  pipe(p, liner, crease, .005, 12, 6).name = 'Rolled seam in the right gusset'
  pipe(p, binding, crease.map(q => q.clone().add(v(-.003,.004,.001))), .0014, 12, 5)
    .name = 'Inner pocket trim'
  // A folded divider sits higher than the lining, below the lifted flap.
  const fold = x => .086 + .004*cos(29*x) - .011*bell((x+.027)/.009)
  const pad = [-.139,-.131,-.107,-.081,-.051,-.035,-.027,-.021,-.013,.015,.053,.085,.112,.131,.136]
  loft(p, 'Fold in the inner sleeve', liner, pad.map(x => {
    const z = -.141 + .061*(x/.139)**2, y = fold(x) - .015*(x/.139)**6
    return [v(x,y-.010,z), v(x,y-.003,z+.005), v(x,y,z+.015),
      v(x,y+.003,z+.041), v(x,y,-.012), v(x,y-.003,.022), v(x,y-.007,.035),
      v(x,(y+.039)/2,.040), v(x,.043,.035), v(x,.039,.021),
      v(x,.039,z+.026), v(x,.042,z+.009)]
  }))
  pipe(p, cloth(0x909299), [[-.027,.078,-.124],[-.027,.081,-.093],[-.027,.079,-.045],
    [-.027,.075,.016]], .0013, 10, 5).name = 'Stitched sleeve channel'
}

// Longitudinal sections of the flap. The near cut edge curls upward over
// the gray sleeve. The offset pocket zipper pulls a trough into the crown.
const zip = .38
function flapPoint(x, z, h) {
  const edge = x**6
  const tuck = .017*bell((abs(x)-.76+1.8*z)/.095)*bell((z+.043)/.054)
    + .014*bell((x-.58-1.74*z)/.09)*bell((z-.10)/.055)
  const crease = .006*bell((x-zip)/.035)
  const ripple = .003*cos(6*x+17*z) + edge*.004*sin(43*z+2*x)
  // The unzipped flap rolls down to the right. Its loose lip lifts over the
  // sleeve on the left, and the filled end rests against the drawer.
  const tilt = .145*(z+.055) - .013*x + .012*bell((x+.67)/.26)
  const y = .136 + (h-.136)*(1-.15*x*x-.59*edge) - .006*edge + tilt
    + ripple - (tuck+crease)*Math.min(1, max(0,(h-.14)*25))
  const heel = (.007+.021*bell((x+.64)/.38))*max(0,z/.152)**3
  return v(.164*x-.004+.004*sin(17*z)*(1-edge), y,
    z+(.048-z)*.47*edge+.004*sin(4*x)+heel-.009*bell((x+.6)/.4))
}

function flap(p, nylon, binding, hardware) {
  const section = [
    [-.062,.137],[-.063,.156],[-.059,.174],[-.049,.187],[-.027,.196],
    [.009,.201],[.039,.202],[.069,.201],[.093,.198],[.118,.192],
    [.134,.181],[.145,.166],[.152,.155],[.152,.136],[.137,.122],
    [.096,.116],[.04,.116],[-.016,.118],[-.046,.122],[-.060,.127]
  ]
  const cuts = [-1,-.986,-.96,-.92,-.86,-.80,-.75,-.70,-.62,-.49,-.34,-.18,
    -.03,.09,.22,.316,.345,zip,.415,.444,.48,.56,.61,.70,.75,.80,.86,.92,.96,.986,1]
  loft(p, 'Soft raised front pocket', nylon, cuts.map(x => section.map(([z,h]) => flapPoint(x,z,h))))
  const crown = section.slice(0,13)
  const track = mat('rubber',{color:0x383840, roughness:.40})
  const line = (x,j) => {
    const [z,h] = crown[j], q = flapPoint(x,z,h)
    return q.add(v(0,.0018, j<3 ? -.0019 : j>9 ? .0018 : 0))
  }
  sheet(p, track, 2, crown.length-1, (u,t,i,j) =>
    line(zip+.046*(1-2*u),j).toArray(), .015,.25).name = 'Coated pocket zipper tape'
  for (const x of [zip-.023, zip+.023])
    pipe(p, binding, crown.map((_,j)=>line(x,j)), .00125, 19, 5).name = 'Pocket zipper teeth'
  pipe(p, binding, cuts.map(x=>flapPoint(x,-.062,.135)), .003, 36, 6).name = 'Bound flap edge'
  const slider = line(zip,10)
  box(p, hardware, slider.x,slider.y+.003,slider.z, .012,.006,.018,.0018,1)
    .rotateX(.58).name = 'Gunmetal zipper slider'
  const pull = [line(zip-.022,10),line(zip-.049,9),line(zip-.100,8),line(zip-.115,7),
    line(zip-.060,7),line(zip-.026,8),line(zip+.015,9),line(zip+.022,10)]
  pull.slice(1,-1).forEach(point=>point.y+=.004)
  pipe(p, binding, pull, .0016, 18, 5).name = 'Cord loop on the slider'
  const stop = line(zip,0)
  box(p, 'rubber', stop.x,stop.y,stop.z,.013,.019,.009,.002,1).name = 'Zipper end stop'
}

// A changing ribbon section gives the pad a crown and the thinner tails
// a half twist as the webbing turns on its edge beside the pack.
function strap(p, name, m, points, width, depth, steps, twist = () => 0, across) {
  const path = new CatmullRomCurve3(points.map(q=>v(...q)))
  const rows = []
  for (let j = 0; j <= steps; j++) {
    const t = j/steps, q = path.getPoint(t), forward = path.getTangent(t)
    const side = across ? across.clone().projectOnPlane(forward) : forward.clone().cross(v(0,1,0))
    side.normalize().applyAxisAngle(forward,twist(t))
    const up = side.clone().cross(forward)
    const pad = depth > .005
    const w = width*.5*(pad ? 1-.27*t**4 : 1)
    rows.push(Array.from({length:pad ? 12 : 8}, (_,i) => {
      const a = tau*i/(pad ? 12 : 8)
      const point = q.clone().addScaledVector(side,w*signed(sin(a),.48))
        .addScaledVector(up,depth*.5*signed(cos(a),pad ? .84 : .35))
      point.y = max(0,point.y-(pad ? .0008 : 0))
      return point
    }))
  }
  loft(p, name, m, rows)
}

function harness(p, binding, hardware) {
  const pad = cloth(0x19191f,'canvas')
  // The loose end of the harness trails past the nearer slide. The buckle
  // lies flat and the adjustment tape doubles back along the rug binding.
  strap(p, 'Left padded shoulder strap', pad, [
    [-.035,.018,-.107],[-.076,.012,-.132],[-.117,.007,-.151],
    [-.151,.0065,-.165],[-.178,.007,-.181],[-.202,.009,-.203]
  ], .057,.012,21,t=>.12*sin(t*tau))
  strap(p, 'Right padded shoulder strap', pad, [
    [.086,.018,-.067],[.118,.014,-.081],[.149,.008,-.082],
    [.174,.0065,-.071],[.188,.008,-.052]
  ], .055,.012,15)
  strap(p, 'Left adjustment webbing', binding, [
    [-.133,.024,-.029],[-.177,.018,-.055],[-.203,.010,-.091],
    [-.209,.009,-.131],[-.211,.012,-.168],[-.203,.010,-.206]
  ], .015,.0022,24, t => 1.36*sin(PI*t)**1.25)
  strap(p, 'Loose webbing end', binding, [
    [-.204,.011,-.203],[-.202,.015,-.219],[-.186,.012,-.235],
    [-.153,.004,-.238],[-.113,.001,-.228],[-.061,.001,-.221],
    [-.017,.001,-.214],[.003,.0012,-.211]
  ], .014,.002,28, t => -1.15*bell((t-.20)/.11))
  strap(p, 'Right adjustment webbing', binding, [
    [.188,.009,-.052],[.198,.013,-.031],[.192,.015,-.005],
    [.175,.023,.029],[.147,.031,.045]
  ], .018,.002,22, t => -1.34*sin(t*PI)**1.5)
  for (const [x,z,yaw] of [[-.202,-.204,.81],[.188,-.052,.5]]) {
    const buckle = group(p, 'Shoulder strap adjuster', x,.010,z,yaw)
    for (const s of [-1,1])
      box(buckle, hardware, s*.013,0,0,.003,.006,.024,.001,1).name = 'Adjuster cheek'
    for (const s of [-1,0,1])
      box(buckle, hardware, 0,s ? 0 : .003,s*.01,.025,.004,.004,.001,1).name = 'Webbing bar'
  }
}

function trim(p, binding, hardware) {
  // The short grab strap bows away from the side above the shoulder pad.
  strap(p, 'Slumped side handle', binding, [
    [.149,.107,.079],[.174,.105,.056],[.186,.092,.010],
    [.185,.068,-.044],[.175,.079,-.087],[.138,.109,-.106]
  ], .033,.005,18, t => PI/2 + .3*sin(t*tau))
  strap(p, 'Folded tab on the loose corner', binding, [
    [.112,.123,-.058],[.129,.146,-.058],[.154,.161,-.058],
    [.169,.164,-.058],[.176,.160,-.058],[.17,.152,-.058],
    [.153,.144,-.058],[.14,.133,-.058]
  ], .044,.003,18, t=>.08*sin(PI*t), v(0,0,1))
  strap(p, 'Loop below the opening', binding, [
    [.091,.088,-.141],[.082,.064,-.169],[.055,.051,-.184],
    [.019,.062,-.178],[.007,.081,-.155]
  ], .012,.0025,15, t => 1.18+.6*t)
  // The free cord and its grip hang off the right side of the open rim.
  const slider = wall(2.32,1,1.006,.003)
  box(p, hardware, ...slider.toArray(), .016,.008,.010,.002,1)
    .rotateY(-.81).name = 'Open compartment slider'
  pipe(p, binding, [slider.clone().add(v(.003,0,.003)),v(.116,.127,-.143),v(.095,.103,-.170),
    v(.066,.073,-.203),v(.055,.062,-.211),v(.046,.061,-.207),
    v(.059,.076,-.189),v(.084,.104,-.162),v(.108,.128,-.136),slider.clone().add(v(-.003,0,-.003))],
    .0019, 24, 6).name = 'Hanging zipper pull'
  box(p, 'rubber', .055,.069,-.201, .008,.026,.009,.002,1)
    .rotateY(.57).rotateX(.84).name = 'Pull grip'
  const edge = wall(4.22,.915,1.007)
  const tab = group(p, 'Reflective seam tab', ...edge.toArray(),1.12)
  box(tab, binding, 0,0,0,.023,.012,.004,.001,1).name = 'Folded tape'
  box(tab, 'aluminum', 0,.0005,-.0022,.014,.004,.001,.0004,1).name = 'Reflective inset'
}

export function openPack(p) {
  const bag = group(p, 'Open black backpack with gray lining', 2.185,0,1.937,.20)
  bag.scale.set(1.17,1,1.17)
  const nylon = mat('cotton',{color:0x19191f,roughness:.67,normalScale:new Vector2(.33,.33)})
  const binding = cloth(0x101016,'canvas')
  const liner = cloth(0xbcbcc4)
  const hardware = mat('blackMetal',{color:0x36363c, roughness:.36})
  shell(bag, nylon, binding, liner)
  flap(bag, nylon, binding, hardware)
  harness(bag, binding, hardware)
  trim(bag, binding, hardware)
  return bag
}
