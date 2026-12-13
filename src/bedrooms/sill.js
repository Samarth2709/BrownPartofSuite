import { CircleGeometry } from 'three'
import { box, group, mat, mesh, uv } from '../kit.js'
import { sheet, tau, turn } from '../common/forms.js'
import { L } from '../layout.js'

const paper = color => mat('paper', { color, roughness:.56 })

function spot(p, ink, x, y, z, r) {
  mesh(p, ink, uv(new CircleGeometry(r, 20)), x, y, z)
}

// A folded end flap leaves a sliver of unprinted board at the tuck.
function carton(p, name, x, z, angle, w, h, d, color) {
  const g = group(p, name, x, 0, z, angle)
  const stock = paper(color)
  box(g, stock, 0, (h-.001)/2, 0, w, h-.001, d, .0011, 1)
  box(g, paper(0xc8b49a), 0, h-.00083, 0, w-.0016, .00034, d-.0015)
  box(g, stock, 0, h-.00033, -.0003, w-.0008, .00066, d-.0012, .00025, 1)
  box(g, stock, w/2+.00016, h/2, .008-d/2, .00032, h-.004, .012)
  return g
}

function cartons(p) {
  const yellow = carton(p, 'Lemon sleeve', 1.117, -.091, -.022,
    .103, .283, .091, 0xf2cc49)
  // Overprinted crescent, nearly tone on tone on the sunlit face.
  spot(yellow, paper(0xe6ae32), .011, .093, .04569, .035)
  spot(yellow, paper(0xf7d65d), .002, .102, .04588, .032)
  box(yellow, paper(0xe0a234), 0, .011, .0456, .1005, .006, .0002)

  const plum = carton(p, 'Plum paperboard box', 1.261, -.088, .056,
    .157, .113, .101, 0x493958)
  const cream = paper(0xefe3c9)
  box(plum, paper(0x796179), 0, .097, .05064, .154, .012, .00028)
  box(plum, cream, -.035, .052, .05066, .061, .046, .00032)
  spot(plum, paper(0xcb887d), -.032, .054, .05098, .014)

  const small = carton(p, 'Ivory tuck box', 1.195, .002, -.14,
    .074, .052, .052, 0xeee0c9)
  const coral = paper(0xb4544b)
  box(small, coral, 0, .009, .02614, .071, .013, .00028)
  spot(small, coral, -.015, .032, .02618, .009)
  const slim = carton(p, 'Slim blue carton', 1.291, .003, .081,
    .09, .028, .055, 0x323c54)
  box(slim, cream, .019, .014, .02764, .012, .025, .00028)
  box(slim, cream, .019, .02812, 0, .012, .00024, .054)
}

function pouch(p) {
  const g = group(p, 'Cobalt gusset bag', .957, 0, -.094, .036)
  const film = mat('vinyl', { color:0x293e86, roughness:.47, metalness:0 })
  // Height, half-width, half-depth, sideways drift. The pleats flatten
  // into a narrow heat seal above the zipper and open out at the foot.
  const rows = [
    [0,.089,.034,0], [.004,.093,.038,0], [.022,.094,.041,.001],
    [.059,.092,.042,.002], [.148,.091,.042,.003], [.236,.089,.042,.005],
    [.247,.089,.039,.005], [.263,.090,.015,.005], [.268,.090,.004,.006],
    [.272,.090,.002,.006], [.274,.090,.003,.006], [.277,.090,.001,.006],
    [.288,.090,.001,.006], [.292,.090,.0006,.006]
  ]
  const end = rows.length-1
  function face(t, j, side) {
    const [y,w,d,shift] = rows[j]
    const edge = Math.max(0, Math.abs(t)*2-1)
    const crease = edge * (.12 + .052*Math.sin(2*j+side+t*8))
    const sweep = Math.max(0, y-.236)*.14
    return [t*w+shift, y, side*d*(1-crease)-sweep]
  }
  for (const s of [-1,1]) {
    sheet(g, film, 12, end, (u,v,i,j) => {
      const [x,y,z] = face((2*u-1)*s, j, s)
      return [x,y,z,s*x,y]
    })
    sheet(g, film, 4, end, (u,v,i,j) => {
      const [x,y,a] = face(s, j, s), b = face(s, j, -s)[2]
      const fold = j===0 || j===end ? 0 : .24*(1-Math.abs(u*2-1))*Math.abs(b-a)
      return [x-s*fold,y,a+(b-a)*u,u*.084,y]
    })
    const j = s>0 ? end : 0
    sheet(g, film, 12, 1, (u,v) => face(2*u-1, j, s*(1-2*v)), .18, 2*rows[j][2])
  }

  // Two cream panels on the flat centre of the bag. A low sun over
  // overlapping ridgelines keeps the large panel legible without text.
  const ivory = paper(0xebe1c9)
  box(g, ivory, .009, .218, .0422, .061, .023, .0004)
  box(g, ivory, .009, .143, .0422, .070, .091, .0004)
  spot(g, paper(0xd59746), .022, .159, .04261, .012)
  for (const [ink,z,heights] of [
    [0x97adb2,.0428,[.144,.152,.146,.149,.139,.154,.14]],
    [0x455b74,.0430,[.129,.126,.131,.141,.137,.132,.125]]
  ]) {
    sheet(g, paper(ink), heights.length-1, 1, (u,v,i) =>
      [.009+(u-.5)*.060, v ? heights[i] : .108, z], .060, .046)
  }
  spot(g, paper(0x455b74), .009, .218, .0426, .007)
}

function dropper(p) {
  const g = group(p, 'Smoked glass dropper', 1.106, 0, .001, .24)
  const amber = mat(0x352320, { roughness:.17, metalness:.06 })
  turn(g, amber, 0,0,0, [
    [0,.0015],[.015,.0015],[.017,0],[.019,0],[.021,.002],[.0215,.006],
    [.0215,.058],[.021,.062],[.019,.066],[.013,.070],[.011,.073],[.011,.08],[0,.08]
  ], 20)
  turn(g, paper(0x594038), 0,0,0, [[.02172,.011],[.02172,.056]], 20)
  turn(g, 'brass', 0,0,0, [[.02185,.014],[.02185,.0155]], 20)
  const cap = mat('plastic', { color:0x25242a, roughness:.42 })
  // Mould the knurl into the collar, tapering it off at both rolled edges.
  const collar = [
    [.010,.075],[.013,.075],[.0138,.076],[.0138,.078,.00045],
    [.0138,.090,.00045],[.0138,.092],[.013,.093],[.007,.093]
  ]
  sheet(g, cap, 60, collar.length-1, (u,v,i,j) => {
    const [radius,y,ridge=0] = collar[j]
    const r = radius + (i%3 ? ridge : 0)
    return [r*Math.sin(tau*u),y,r*Math.cos(tau*u)]
  }, .088, .028, true)
  turn(g, 'rubber', 0,0,0, [
    [.008,.093],[.007,.098],[.006,.113],[.005,.117],[.003,.119],[0,.1195]
  ], 14)
}

function tin(p) {
  const g = group(p, 'Oval graphite tin', .963, 0, .001, -.054)
  const metal = mat('blackMetal', {color:0x242635, roughness:.37})
  turn(g, metal, 0,0,0, [
    [0,0],[.052,0],[.058,.003],[.061,.009],[.061,.042],[.060,.046]
  ], 24).scale.z = .55
  turn(g, mat('blackMetal',{color:0x202128,roughness:.26}), 0,0,0, [
    [.060,.046],[.061,.046],[.063,.047],[.063,.056],[.060,.063],
    [.052,.066],[.044,.066],[.042,.065],[0,.065]
  ], 24).scale.z = .55
}

export function sill(parent, id) {
  if (id !== 'D') return
  const room = L.rooms.D
  // Match windows.js. From the plaster face the maple projects 45 mm
  // into the room and the bottom sash seal starts 160.5 mm behind it.
  // Local +X runs towards the left jamb in D and +Z faces the room.
  const p = group(parent, 'Maple sill contents · D', room.window.x-room.x0,
    room.window.sill-room.y, 0, -Math.PI/2)
  cartons(p)
  pouch(p)
  dropper(p)
  tin(p)
  return p
}
