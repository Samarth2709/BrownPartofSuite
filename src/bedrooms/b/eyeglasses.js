import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Shape, Vector3 } from 'three'
import { ball, box, group, mat, mesh, pipe, rod, uv } from '../../kit.js'
import { disc, extrude, slab, tau } from '../../common/forms.js'

const desktop = .780
const bronze = mat(0x493833, { roughness: .26, metalness: .56 })
const wire = mat(0x665249, { roughness: .23, metalness: .72 })
const nickel = mat(0xbbaea2, { roughness: .22, metalness: .76 })
const resin = mat(0x30292c, { roughness: .21, metalness: .12 })
const optic = mat('glass', { color: 0xb9cad1, roughness: .065, opacity: .13 })

// Join successive closed sections without a split in the highlight. The
// lens ends are shallow fans, while the rim closes back on its first section.
function sections(p, material, name, rings, ends) {
  const g = new BufferGeometry(), n = rings[0].length, last = n * (rings.length - 1)
  const vertices = rings.flat(2), indices = []
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    for (let a = 0; a < last || (!ends && a === last); a += n) {
      const b = a === last ? 0 : a + n
      indices.push(a+i, a+j, b+i, b+i, a+j, b+j)
    }
    if (ends) indices.push(last+n, j, i, last+n+1, last+i, last+j)
  }
  if (ends) vertices.push(...ends[0], ...ends[1])
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  mesh(p, material, uv(g)).name = name
}

// Work in the plane of the spectacles, with +Z towards the wearer.
// Both lenses use the actual inner bevel of the asymmetric eyewire.
const sweep = x => .003 * (x / .066) ** 2
function lens(p, side) {
  const shape = [
    [.062, .006], [.060, .015], [.047, .0185], [.027, .018],
    [.014, .015], [.009, .008], [.010, -.004], [.016, -.013],
    [.028, -.017], [.047, -.017], [.057, -.013], [.061, -.006]
  ]
  const curve = new CatmullRomCurve3(shape.map(([x,y]) => new Vector3(side*x, y, 0)), true)
  const n = 36, cx = side * .035
  const edge = Array.from({length:n}, (_, i) => {
    const t = side === 1 ? i/n : 1-i/n
    const {x,y} = curve.getPoint(t), tangent = curve.getTangent(t)
    const brow = Math.max(0, Math.min(1, (y + .006) / .018))
    const r = .00061 + .00054 * brow
    return {x, y, dx: side*tangent.y*r, dy: -side*tangent.x*r, depth: .00086 + .00053*brow}
  })
  const rim = Array.from({length:8}, (_, i) => {
    const a = tau*i/8, c = Math.cos(a), s = Math.sin(a)
    return edge.map(({x,y,dx,dy,depth}) => [x + dx*c, y + dy*c, sweep(x) + depth*s])
  })
  sections(p, bronze, 'Rolled bronze eyewire', rim)

  // The two optical surfaces share a curved meniscus and a cut edge.
  const surface = (x,y,k,back) => {
    const half = k === 1 ? .00034 : .00056
    return [x, y, sweep(x) + .00135*(k*k-1) + (back ? half : -half)]
  }
  const blank = []
  for (const back of [false, true]) {
    for (const k of back ? [1, .99, .68, .34] : [.34, .68, .99, 1]) {
      blank.push(edge.map(({x,y,dx,dy}) => surface(cx + k*(x-cx-.68*dx), k*(y-.68*dy), k, back)))
    }
  }
  sections(p, optic, 'Clear curved lens', blank, [surface(cx,0,0,false), surface(cx,0,0,true)])
}

function pad(p, side) {
  const x = side * .0083
  pipe(p, wire, [[side*.0091, .003, .0009], [side*.009, .002, .003],
    [x, .0003, .006], [x, -.002, .007]], .00057, 7, 6).name = 'Bent nose pad stem'
  ball(p, nickel, x, -.002, .007, .001, .00165, .0012, 7).name = 'Pad mount'
  const pad = ball(p, mat('glass', {color:0xe6ddd2, opacity:.56, roughness:.36}),
    side*.0073, -.002, .0074, .00135, .0054, .0029, 10)
  pad.rotation.set(-.25, -.18*side, -.23*side)
  pad.name = 'Translucent silicone nose pad'
}

function temple(p, side) {
  // Each temple has its own folding angle. One passes under the other
  // before the curved acetate earpieces curl back towards the rim.
  const x = side * .067
  pipe(p, bronze, [[side*.061, .012, .0026], [side*.065, .0127, .0033],
    [x, .0127, .005], [x, .0127, .007]], .00148, 6, 7).name = 'Swept endpiece'
  disc(p, wire, x, .010, .007, .00158, .0054, 9).name = 'Hinge barrel'
  disc(p, nickel, x, .0154, .007, .00106, .0003, 8).name = 'Hinge screw'
  const path = side === 1 ? [
    [x,.0127,.007], [.061,.0125,.008], [.044,.012,.0095], [.012,.0116,.0104],
    [-.023,.011,.0108], [-.038,.008,.011], [-.049,.002,.009],
    [-.061,-.005,.0062], [-.067,-.011,.0019]
  ] : [
    [x,.0127,.007], [-.060,.012,.009], [-.044,.010,.013], [-.019,.009,.016],
    [.009,.007,.023], [.026,.004,.024314], [.043,-.001,.019],
    [.054,-.009,.014], [.064,-.015,.009]
  ]
  const curve = new CatmullRomCurve3(path.map(q => new Vector3(...q)))
  const radii = [.00146,.00132,.00096,.0008,.00086,.00114,.00162,.00196,.0016]
  const rings = []
  for (let i = 0; i <= 24; i++) {
    const t = i/24, center = curve.getPoint(t), tangent = curve.getTangent(t)
    const a = new Vector3(0,0,1).cross(tangent).normalize()
    const b = tangent.clone().cross(a)
    const j = Math.min(7, Math.floor(i/3))
    const radius = radii[j] + (radii[j+1]-radii[j])*(i/3-j)
    rings.push(Array.from({length:8}, (_, k) => {
      const u = tau*k/8
      return center.clone().addScaledVector(a, radius*Math.cos(u))
        .addScaledVector(b, radius*.73*Math.sin(u)).toArray()
    }))
  }
  sections(p, resin, 'Folded temple with hooked tip', rings, [path[0],path.at(-1)])
  ball(p, resin, ...path.at(-1), .00146, .00146, .00125, 7).name = 'Polished ear tip'
}

function spectacles(p) {
  const glasses = group(p, 'Folded bronze eyeglasses', 2.097, desktop, .482, 1.18)
  // Near rim and folded arm on the maple, far rim on the 8.4 mm plug.
  const frame = group(glasses, 'Frame and optics', 0, .0162123, 0)
  frame.rotation.set(.98, 0, .100215, 'ZXY')
  for (const side of [-1,1]) {
    lens(frame, side)
    pad(frame, side)
    temple(frame, side)
  }
  pipe(frame, wire, [[-.0085,.007,-.00036],[-.0065,.010,-.0012],[0,.0108,-.002],
    [.0065,.010,-.0012],[.0085,.007,-.00036]], .00105, 12, 8).name = 'Arched saddle bridge'
  return glasses
}

function lead(p) {
  const cable = group(p, 'Loose black cable and plug', 2.085, desktop, .4515)
  const jacket = mat('rubber', {color:0x29292e, roughness:.53})
  const grip = mat(0x36353b, {roughness:.39})
  const plug = group(cable, 'Tapered plug', 0, .0042, 0, -.26)
  const outline = new Shape()
  outline.moveTo(-.013, -.0036)
  outline.bezierCurveTo(-.008,-.0036,-.007,-.0075,-.002,-.0075)
  outline.lineTo(.0115,-.0075)
  outline.quadraticCurveTo(.013,-.0075,.013,-.006)
  outline.lineTo(.013,.006)
  outline.quadraticCurveTo(.013,.0075,.0115,.0075)
  outline.lineTo(-.002,.0075)
  outline.bezierCurveTo(-.007,.0075,-.008,.0036,-.013,.0036)
  outline.closePath()
  extrude(plug, grip, outline, 0,0,0, .0084,.001,4).name = 'Moulded grip'
  box(plug, 'steel', .019, 0, 0, .010, .0042, .012, .00055, 1).name = 'Connector shell'
  box(plug, 'black', .02405, 0, 0, .00012, .0029, .0108).name = 'Recessed socket'
  rod(plug, jacket, -.014,0,0, -.022,0,0, .004,.0028,10).name = 'Flex relief'
  for (const x of [-.018,-.020])
    rod(plug, grip, x,0,0, x-.0007,0,0, .0036,.00345,9).name = 'Grip rib'
  const tie = group(cable, 'Folded cable tag', -.036, .0024, -.0087, -.24)
  const flag = box(tie, grip, 0,0,.005, .012,.0006,.010)
  const patch = box(tie, nickel, 0,.00033,.0051, .006,.00018,.006)
  flag.name = 'Black tag'
  patch.name = 'Silver patch'
  flag.rotation.x = patch.rotation.x = .395
  const cord = pipe(cable, jacket, [
    [-.021,.0042,-.0056],[-.029,.0037,-.0078],[-.042,.00235,-.011],
    [-.063,.00205,-.016],[-.091,.00202,-.023],[-.114,.002005,-.029],
    [-.126,.002,-.034],[-.141,.002,-.045],[-.156,.002,-.050],
    [-.175,.002,-.051],[-.183,.002,-.051],[-.189,-.0008,-.050],
    [-.192,-.007,-.049],[-.193,-.024,-.048],[-.190,-.036,-.048],
    [-.182,-.042,-.048],[-.169,-.043,-.048]
  ], .002, 58, 8)
  cord.name = 'Cord draped over the desk end'
  // The last visible length turns under the maple at the silver crossbar.
  rod(cable, grip, -.174,-.043,-.048, -.167,-.043,-.048, .0032,.0045,10).name = 'Under-desk sleeve'
}

function rearCase(p) {
  const base = group(p, 'Rounded silver desktop enclosure', 2.035, desktop, .1145)
  const alloy = mat('aluminum', {color:0xd5d2cb, metalness:.48, roughness:.38})
  slab(base, 'rubber', 0,.00175,0, .108,.0035,.076,.016,.00055,3).name = 'Recessed foot'
  slab(base, alloy, 0,.026,0, .131,.045,.092,.020,.0011,5).name = 'Satin silver shell'
  for (const x of [.035,.021])
    box(base,'black',x,.017,.0461,.0089,.0033,.0003,.00012,1).name = 'Front port'
  rod(base,'black',-.032,.017,.0459,-.032,.017,.0463,.00195,.00195,10).name = 'Round jack'

  const item = group(p, 'Smoky gray case with coral corner', 2.042, desktop+.0485, .1145, -.54)
  const gray = mat('plastic', {color:0x464552, roughness:.51})
  slab(item, resin, 0,.0017,0, .097,.0034,.049,.009,.00085,3).name = 'Dark lower shell'
  slab(item, gray, 0,.0066,0, .097,.0064,.049,.009,.00145,4).name = 'Tinted upper shell'
  const coral = mat('rubber', {color:0xf05b59, roughness:.61})
  slab(item, coral, .036,.0101,.0145, .018,.0006,.012,.004,.00016,3).name = 'Coral insert'
  slab(item, resin, .036,.01048,.0145, .012,.00016,.006,.0028,.00005,2).name = 'Inset recess'
  box(item,'black',-.0485,.0051,0,.0005,.003,.010,.00015,1).name = 'End slot'
}

export function eyeglasses(p) {
  const glasses = spectacles(p)
  lead(p)
  rearCase(p)
  return glasses
}
