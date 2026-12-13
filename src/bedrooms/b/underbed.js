import { Path, Shape } from 'three'
import { box, group, mat, pipe, rod } from '../../kit.js'
import { disc, extrude, sheet, signed, tau, turn } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos } = Math
const alloy = mat('aluminum', { color: 0xc6c4c0, metalness: .57, roughness: .39 })
const trim = mat('aluminum', { color: 0xe6e5df, metalness: .68, roughness: .27 })
const latch = mat('steel', { color: 0xeceae2, metalness: .48, roughness: .29 })

function flatCarton(p) {
  const g = group(p, 'Flattened kraft carton', 3.492, 0, 2.142, -.103)
  const board = mat('cardboard', {color: 0xc38b55})
  const edge = mat('cardboard', {color: 0x95623d})
  box(g, board, 0, .0015, 0, .344, .003, .359, .0007, 1)
  box(g, edge, 0, .004, 0, .342, .002, .357)
  for (const s of [-1, 1]) {
    box(g, board, s * .0865, .0065, 0, .171, .003, .359, .0007, 1)
    box(g, edge, s * .161, .004, 0, .020, .0045, .358)
  }
}

// Only the round profile, gathered shoulders and depressed centre can be
// seen. Keep the broad reflection continuous across the shallow puckers.
function silverGear(p) {
  const g = group(p, 'Round silver cushion', 3.492, .008, 2.142)
  const skin = mat('aluminum', {color: 0xbcbdbd, roughness: .43, metalness: .50})
  const rings = [
    [.006, 0], [.142, 0], [.170, .003], [.196, .011], [.217, .025],
    [.232, .044], [.243, .069], [.247, .101], [.246, .131], [.240, .156],
    [.230, .177], [.216, .192], [.200, .202], [.187, .207], [.163, .213],
    [.124, .215], [.092, .213], [.071, .209], [.056, .201], [.046, .191],
    [.031, .186], [.006, .184]
  ]
  sheet(g, skin, 48, rings.length - 1, (u, v, i, j) => {
    const [r, h] = rings[j], a = u * tau
    const gather = Math.exp(-Math.pow((j - 11) / 2.2, 2))
    const crease = .0017 * sin(17*a - j*.16) + .0012 * cos(11*a + j*.39)
    const radius = r * (1 + .006 * sin(4*a) + .004 * cos(7*a)) + gather * crease
    return [radius * sin(a), h + gather * crease * .56, radius * cos(a), u * 1.54, v * .81]
  }, 1, 1, true).name = 'Gathered silver shell'
  disc(g, skin, 0, 0, 0, .0065, .184, 12)
}

const lidTop = .180

// Stamped ribs turn the corners of both halves. The wider bands meet
// either side of the dark gasket, between the two catches.
function ribs(g, rows) {
  const outline = []
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i <= 3; i++) {
      const a = (k + i/3) * tau/4
      outline.push([k < 2 ? .228 : -.228, k === 0 || k === 3 ? .136 : -.136, sin(a), cos(a)])
    }
  }
  sheet(g, trim, outline.length, rows.length - 1, (u, v, i, j) => {
    const [x, z, nx, nz] = outline[i % outline.length], [y, lift] = rows[j]
    const r = .012 + lift
    // Use arc length around the corners so the brushing keeps its pitch.
    const arc = .012 * tau / 4
    const k = Math.floor(i/4)
    const along = k*arc + Math.ceil(k/2)*.272 + Math.floor(k/2)*.456 + (i%4)*arc/3
    return [x + r * nx, y, z + r * nz, along, y]
  }, 1, 1, true)
}

function caseHardware(g) {
  for (const s of [-1, 1]) {
    const x = s * .158
    box(g, 'steel', x, .105, -.151, .052, .052, .007, .003, 1)
    box(g, latch, x, .103, -.1555, .040, .049, .0045, .0018, 2)
    box(g, trim, x, .125, -.159, .033, .009, .005, .001, 1)
    rod(g, 'steel', x, .100, -.1575, x, .100, -.160, .009, .007, 12)
    box(g, 'blackMetal', x, .100, -.1603, .0024, .008, .0007)
    for (const t of [-1, 1])
      rod(g, trim, x + t*.016, .085, -.1575, x + t*.016, .085, -.1588, .002, .0016, 8)

    box(g, 'steel', x, .108, .149, .060, .042, .003)
    rod(g, trim, x - .031, .109, .152, x + .031, .109, .152, .004, .004, 8)
    box(g, alloy, s*.070, .086, -.153, .023, .031, .011, .003, 1)
    rod(g, trim, s*.058, .086, -.162, s*.082, .086, -.162, .007, .007, 10)
  }
  pipe(g, alloy, [
    [-.070,.086,-.162], [-.066,.061,-.165], [-.057,.055,-.166],
    [.057,.055,-.166], [.066,.061,-.165], [.070,.086,-.162]
  ], .005, 16, 8).name = 'Folding case handle'
  rod(g, trim, -.049, .055, -.166, .049, .055, -.166, .008, .008, 12)
}

function equipmentCase(p) {
  const g = group(p, 'Ribbed aluminum equipment case', 4.303, 0, 2.350, .126)
  // The fan lead passes below the left end, outboard of both feet.
  for (const x of [-.153, .153]) for (const z of [-.11, .11])
    disc(g, 'rubber', x, 0, z, .011, .011, 10, .014)
  box(g, alloy, 0, .0595, 0, .480, .097, .296, .012, 3)
  box(g, 'rubber', 0, .109, 0, .479, .003, .295, .001, 1)
  box(g, alloy, 0, .1435, 0, .480, .067, .296, .012, 3)
  for (let i = -3; i <= 3; i++)
    box(g, alloy, 0, lidTop-.002, i*.039, .441, .004, .017, .0019, 1)
  for (const y of [.025, .041, .057, .138, .154])
    ribs(g, [[y-.003,-.0005],[y-.001,.0018],[y+.001,.0018],[y+.003,-.0005]])
  for (const y of [.108, .110]) {
    const d = y < .109 ? -1 : 1
    const rim = [[y,-.010],[y,.001],[y+.002*d,.003],[y+.007*d,.003],[y+.010*d,-.001]]
    ribs(g, d < 0 ? rim.reverse() : rim)
  }
  caseHardware(g)
  return g
}

function navyBundle(p, base) {
  const {x, z} = base.position
  const bag = group(p, 'Navy fabric bag', x - .109, lidTop, z - .016, base.rotation.y)
  const nylon = mat('vinyl', {color: 0x232858, roughness: .67, metalness: 0})
  const binding = cloth(0x191d46, 'canvas')
  // Radius and height stations run from the flattened underside up through
  // a pinched binding to a loose crown. The left end overhangs the lid.
  const sections = [
    [.00035,0], [.44,0], [.65,0], [.81,.007], [.92,.018], [.98,.039],
    [1,.066], [.986,.077], [.982,.083], [.990,.089], [.998,.098], [.95,.136],
    [.85,.157], [.70,.168], [.45,.176], [.22,.177], [.00035,.175]
  ]
  function point(u, j, extra = 0, hem = 0) {
    const [radius, y] = sections[j], a = tau * u
    const w = Math.min(1, radius * 2)
    const folds = w * (.026*sin(7*a + y*17) + .045*cos(5*a - y*12) + .017*sin(11*a + y*33))
    const r = radius + folds + extra
    const dx = .289 * r * signed(sin(a), .67)
    const dz = .182 * r * signed(cos(a), .67) + dx*.16
    const sag = Math.max(0, -dx - .168) * .31 + Math.max(0, -dz - .150) * .19
    const ripple = w * (.007*sin(3*a + y*22) + .004*cos(6*a - y*41))
    return [dx + y*.13, y + Math.min(1, y*38)*(ripple - sag) + hem, dz]
  }
  sheet(bag, nylon, 40, sections.length - 1, (u,v,i,j) => point(u,j), 1.54,.71,true)
  const band = [[7,-.003,-.003],[7,.006],[8,.009],[9,.006],[9,-.003,.003]]
  sheet(bag, binding, 40, band.length - 1, (u,v,i,j) => point(u,...band[j]), 1.54,.016,true)

  // Narrow webbing caught under the seam and spilling down the left end.
  const strap = [
    [-.186,.041,-.077],[-.171,.016,-.073],[-.157,-.012,-.067],
    [-.153,-.055,-.059],[-.159,-.106,-.073],[-.153,-.152,-.075],
    [-.156,-.170,-.077],[-.167,-.178,-.084],[-.185,-.174,-.095],
    [-.193,-.164,-.093],[-.187,-.151,-.090],[-.177,-.144,-.085]
  ]
  sheet(bag, binding, 8, strap.length - 1, (u,v,i,j) => {
    const [x,y,z] = strap[j], a = tau*u
    const phi = j < 6 ? 0 : (j-6)*.76
    const t = .002 * signed(sin(a), .39)
    return [x + t*cos(phi), y - t*sin(phi), z - .014*signed(cos(a), .5)]
  }, .061, .305, true)
  box(bag, 'linen', -.159, .011, -.177, .033,.004,.032,.001,1).rotation.z = .23
}

function fileFront(g, dark, kraft) {
  const panel = new Shape()
  panel.moveTo(-.042,.002)
  panel.lineTo(.042,.002)
  panel.lineTo(.042,.337)
  panel.lineTo(-.042,.337)
  panel.closePath()
  const hole = new Path()
  hole.absarc(0,.268,.015,0,tau,true)
  panel.holes.push(hole)
  extrude(g, kraft, panel, 0,0,-.086,.002,0,8).rotation.x = tau/4
  extrude(g, dark, panel, 0,0,-.0875,.001,0,8).rotation.x = tau/4
  turn(g, 'paper', 0,.268,-.088, [
    [.019,-.0002], [.019,.0007], [.018,.0012], [.015,.0012],
    [.014,.0004], [.014,-.0035], [.016,-.0035], [.016,-.003]
  ], 16).rotation.x = -tau/4
}

function folders(p) {
  // Seen from the return angle, the two thin upright edges flank an open
  // brown interior. Keep the covers and the narrow tab free of writing.
  const g = group(p, 'Open green-edged file carton', 2.6225, 0, 2.506, .034)
  const dark = mat('paper', {color: 0x282529, roughness: .52})
  const kraft = mat('cardboard', {color: 0x987554})
  const lime = mat('paper', {color: 0xc6d872})
  const mint = mat('paper', {color: 0x89cbad})
  box(g, kraft, 0,.0015,0, .084,.003,.176,.0007,1)
  fileFront(g, dark, kraft)
  box(g, kraft, 0,.170,.086, .083,.335,.002)
  box(g, dark, 0,.169,.0875, .084,.335,.001)
  for (const s of [-1, 1]) {
    const edge = s < 0 ? mint : lime
    box(g, kraft, s*.0405,.170,0,.002,.335,.171)
    box(g, dark, s*.0415,.169,0,.001,.335,.172)
    box(g, edge, 0,.337,s*.0865, .084,.006,.0037,.0007,1)
    box(g, 'paper', 0,.326,s*.0847, .077,.017,.001)
  }
  box(g, 'paper', 0,.064,-.0883, .082,.120,.0008)
  box(g, mint, -.022,.070,-.0889, .024,.082,.0005)
  box(g, lime, .004,.042,-.0889, .022,.026,.0005)
  // The two loose files stand on the base.
  for (const s of [-1, 1]) {
    const h = s < 0 ? .355 : .319
    const cover = s < 0 ? mat('paper', {color: 0xe2e0d6}) : dark
    const file = group(p, s < 0 ? 'Ivory tab folder' : 'Charcoal folder')
    file.position.set(s*.031,.003,0).applyQuaternion(g.quaternion).add(g.position)
    file.rotation.y = g.rotation.y
    box(file, 'paper', 0,h/2,0,.011,h-.007,.145,.0005,1)
    for (const t of [-1, 1])
      box(file, cover, t*.006,h/2,0,.001,h,.154,.0004,1)
    box(file, cover, 0,h/2,-.076,.011,h,.002,.0006,1)
    box(file, s < 0 ? mint : lime, -.006,h+.003,.038,.001,.008,.058,.0004,1)
  }
}

export function underbed(p) {
  const g = group(p, 'Underbed storage and bedside files')
  flatCarton(g)
  silverGear(g)
  const base = equipmentCase(g)
  navyBundle(g, base)
  folders(g)
  return g
}
