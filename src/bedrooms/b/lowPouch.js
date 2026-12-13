import { Shape, ShapeGeometry } from 'three'
import { box, group, mat, mesh, pipe, rod } from '../../kit.js'
import { sheet } from '../../common/forms.js'
import { cloth } from './finishes.js'

// Sections from the back of the pouch towards the pinched corner at
// the shelf lip. The ridge drifts independently of the flattened base.
// Z, centre X, half breadth, height, ridge offset.
const sections = [
  [-.175, .045, .012, .033, -.004], [-.165, .044, .025, .077, -.008],
  [-.142, .042, .034, .104, -.011], [-.118, .038, .039, .107, -.007],
  [-.096, .036, .039, .101, -.002], [-.078, .030, .036, .106,  .003],
  [-.056, .024, .036, .114,  .005], [-.034, .016, .037, .109,  .003],
  [-.017, .010, .036, .097, -.003], [ .003, .000, .035, .093, -.008],
  [ .023,-.009, .034, .082, -.006], [ .044,-.017, .031, .067, -.003],
  [ .060,-.024, .026, .055,  .000], [ .078,-.033, .020, .038,  .002],
  [ .094,-.042, .013, .023,  .002], [ .107,-.048, .006, .007,  .000]
]

function pouchBody(p) {
  const nylon = mat('vinyl', { color: 0x34353a, roughness: .63, metalness: 0 })
  // Gather both faces towards the zip. The lower gusset spreads wider
  // at the base and stays flat against the maple.
  const side = [[.55, 0], [.83, .02], [.96, .09], [1, .22], [.92, .37],
    [.88, .49], [.74, .62], [.67, .75], [.46, .87], [.24, .96], [0, 1]]
  const outline = [...side, ...side.slice().reverse().map(([x,y]) => [-x,y])]
  const n = outline.length
  function point(i, j) {
    const [z, x, w, h, lean] = sections[j]
    const [s, v] = outline[i % n]
    const fold = .11 * Math.sin(2.3 * j + 8 * v + 2 * s) + .06 * Math.cos(j - 16 * v)
    const binding = (i < n / 2 ? 1 : -1) * .003
    const edge = binding + s * (w - .003) * (1 + fold * Math.sin(Math.PI * v))
    return [x + edge + lean * v, h * v, z]
  }
  sheet(p, nylon, n, sections.length - 1, (u, v, i, j) => {
    const [x, y, z] = point(i, j)
    return [x, y, z, .29 * u, z]
  }, 1, 1, true).name = 'Creased charcoal nylon and flat gusset'
  for (const j of [0, sections.length - 1]) {
    const end = new Shape()
    for (let i = 0; i < n; i++) {
      const [x, y] = point(i, j)
      if (i) end.lineTo(j ? x : -x, y)
      else end.moveTo(j ? x : -x, y)
    }
    const face = new ShapeGeometry(end)
    if (!j) face.rotateY(Math.PI)
    mesh(p, nylon, face, 0, 0, sections[j][0]).name = 'Folded end panel'
  }

  const zip = [[.003,-.001], [.003,.0007], [.0012,.0007], [0,.0015],
    [-.0012,.0007], [-.003,.0007], [-.003,-.001]]
  sheet(p, 'rubber', zip.length - 1, sections.length - 1, (u,v,i,j) => {
    const [z,x,,h,lean] = sections[j], [dx,dy] = zip[i]
    const tuck = j === 0 || j === sections.length - 1 ? .002 : 0
    return [x + lean + dx, h + dy - tuck, z, u * .010, z]
  }).name = 'Raised coil zip and binding'
  const pull = group(p, 'Gunmetal zipper pull', -.040, .026, .092)
  pull.rotation.set(.81, -.47, 0, 'YXZ')
  box(pull, 'blackMetal', 0, 0, 0, .009, .005, .011, .0015, 1)
  box(pull, 'steel', 0, .003, -.008, .004, .0016, .016, .0006, 1)
}

function wristLoop(p) {
  // A continuous doubled strip turns back underneath the shelf edge.
  // Both ends disappear into the side seam, leaving a gap at the bend.
  const path = [
    [.030,.065,-.023], [.050,.073,.006], [.054,.077,.042], [.056,.078,.079],
    [.061,.076,.098], [.073,.070,.115], [.077,.061,.130], [.077,.045,.145],
    [.076,.020,.161], [.074,-.011,.177], [.073,-.023,.181], [.073,-.029,.179],
    [.073,-.032,.173], [.073,-.030,.166], [.074,-.022,.162], [.075,.008,.153],
    [.076,.034,.142], [.076,.053,.128], [.072,.064,.114], [.061,.069,.098],
    [.055,.067,.077], [.053,.063,.044], [.049,.060,.009], [.028,.053,-.022]
  ]
  const cross = [[.008,0], [.007,.0013], [-.007,.0013], [-.008,0], [-.007,-.0013], [.007,-.0013]]
  let run = 0
  sheet(p, cloth(0x25262a, 'canvas'), cross.length, path.length - 1, (u,v,i,j) => {
    const [x,y,z] = path[j], [w,t] = cross[i % cross.length]
    const a = path[Math.max(0,j-1)], b = path[Math.min(path.length-1,j+1)]
    const dy = b[1] - a[1], dz = b[2] - a[2], r = t / Math.hypot(dy, dz)
    if (!i) run += Math.hypot(x-a[0], y-a[1], z-a[2])
    return [x+w, y+r*dz, z-r*dy, .034*u, run]
  }, 1, 1, true).name = 'Woven wrist strap over shelf lip'
  const keeper = group(p, 'Sliding strap keeper', .076, .052, .134)
  keeper.rotation.x = .79
  for (const side of [-1,1]) {
    box(keeper, 'blackMetal', side*.009, 0, 0, .002, .011, .013, .0007, 1)
    box(keeper, 'blackMetal', 0, side*.0055, 0, .019, .002, .013, .0007, 1)
  }
}

function accessories(p) {
  const graphite = mat('plastic', { color: 0x303139, roughness: .41 })
  const edge = mat('aluminum', { color: 0x77767c, roughness: .33 })
  const folio = group(p, 'Graphite tablet in a folio', .114, 0, -.003)
  box(folio, 'rubber', 0, .097, 0, .019, .194, .244, .005)
  box(folio, edge, -.001, .098, .1195, .013, .189, .006, .0028)
  box(folio, graphite, -.009, .097, 0, .004, .191, .24, .0019, 1)
  for (const y of [.121,.140])
    box(folio, 'blackMetal', 0, y, .1227, .003, .014, .001, .00045, 1)

  const bank = group(p, 'Black portable battery', .083, 0, .051, -.022)
  box(bank, graphite, 0, .074, 0, .031, .148, .082, .005)
  box(bank, 'black', 0, .140, .039, .027, .015, .005, .002, 1)
  box(bank, 'aluminum', 0, .139, .0415, .017, .008, .0017, .0007, 1)
  box(bank, 'rubber', 0, .139, .0424, .013, .005, .0004)
  for (let i=0; i<4; i++)
    rod(bank, edge, .006-i*.004, .124, .0408, .006-i*.004, .124, .0414, .0008, .0008, 6)

  const pen = group(p, 'Fine black pen', -.117, .0046, .027, -.047)
  rod(pen, 'black', 0, 0, -.07, 0, 0, .055, .0046, .0046, 12)
  rod(pen, graphite, 0, 0, .055, 0, 0, .067, .0046, .0012, 12)
  rod(pen, 'steel', 0, 0, .067, 0, 0, .070, .0012, .0004, 8)
  box(pen, 'blackMetal', .001, .0045, -.050, .003, .0015, .034, .0006, 1)
}

function chargers(p) {
  const brick = group(p, 'Charging brick and coiled lead', -.061, 0, -.157)
  const shell = group(brick, 'Moulded two-piece housing', 0, 0, 0, -.62)
  box(shell, 'black', 0, .026, 0, .054, .052, .108, .006)
  box(shell, 'rubber', 0, .0263, .045, .0546, .0525, .002, .0008, 1)
  box(shell, 'blackMetal', 0, .026, .054, .022, .012, .0018, .0008, 1)
  box(shell, 'rubber', 0, .026, .055, .014, .006, .0006)
  rod(shell, 'rubber', 0, .026, -.053, 0, .026, -.070, .005, .003, 10)
  // Loose overlapping turns at the back of the cubby, with one end
  // winding back out between the charger and the pen.
  pipe(brick, 'rubber', [
    [.039,.026,-.055], [.056,.019,-.080], [.102,.006,-.088], [.160,.004,-.122],
    [.163,.019,-.173], [.105,.052,-.209], [.022,.089,-.197], [-.032,.074,-.158],
    [-.003,.047,-.112], [.084,.035,-.088], [.153,.044,-.115], [.145,.063,-.165],
    [.076,.079,-.184], [.008,.056,-.151], [.032,.033,-.103], [.103,.021,-.082],
    [.149,.044,-.061], [.119,.104,-.039], [.049,.099,-.042], [-.016,.074,-.051],
    [-.048,.037,-.018], [-.054,.012,.041], [-.037,.004,.074], [-.018,.0035,.092]
  ], .0024, 86, 6).name = 'Loose black charging lead'
  const plug = group(brick, 'USB plug', -.018, .0035, .092, .68)
  box(plug, 'rubber', 0, 0, .009, .013, .007, .021, .002, 1)
  box(plug, 'steel', 0, 0, .023, .009, .003, .007, .001, 1)
  box(plug, 'black', 0, 0, .0265, .007, .0016, .0003)

  // The dark lead crosses the opening in a shallow U. Its endpoints
  // are obscured in the walkthrough, so fit them to the two devices.
  const lead = group(p, 'Black USB lead across cubby', .113, .194, .086)
  box(lead, 'rubber', 0, .008, 0, .007, .016, .012, .0014, 1)
  rod(lead, 'black', 0, .016, 0, 0, .022, 0, .003, .002, 8)
  const tip = group(lead, 'Right-angle strain relief', -.206, -.168, -.198, -.62)
  box(tip, 'rubber', 0, 0, .009, .014, .008, .018, .0015, 1)
  rod(tip, 'black', 0, 0, .018, 0, .005, .024, .0035, .002, 8)
  pipe(lead, 'rubber', [
    [0,.021,0], [.001,.027,.008], [.002,.024,.025], [.003,.010,.039],
    [-.006,-.004,.048], [-.038,-.026,.060], [-.088,-.045,.064],
    [-.124,-.047,.063], [-.163,-.038,.057], [-.198,-.022,.043],
    [-.219,-.016,.020], [-.226,-.025,-.020], [-.227,-.061,-.076],
    [-.221,-.117,-.137], [-.220,-.151,-.172], [-.220,-.163,-.178]
  ], .002, 50, 6).name = 'Drape above pouch'

  const spare = group(p, 'Coiled blue-grey USB cable', -.021, 0, -.277)
  const jacket = mat('rubber', { color: 0x485769, roughness: .59 })
  pipe(spare, jacket, [
    [-.057,.004,-.055], [-.011,.006,-.079], [.042,.026,-.069], [.056,.057,-.026],
    [.032,.086,.018], [-.023,.093,.031], [-.066,.063,.008], [-.071,.034,-.046],
    [-.036,.027,-.084], [.008,.044,-.071], [.036,.086,-.029], [.011,.115,.023],
    [-.046,.106,.028], [-.078,.071,.002], [-.082,.032,.032], [-.072,.010,.055],
    [-.066,.0035,.069]
  ], .0019, 58, 6).name = 'Smaller cable loops'
  for (const [x,z,yaw] of [[-.057,-.055,-1.07],[-.066,.069,.37]]) {
    const end = group(spare, 'USB terminal', x, .0035, z, yaw)
    box(end, jacket, 0, 0, .007, .012, .007, .016, .002, 1)
    box(end, 'steel', 0, 0, .018, .008, .0028, .006, .001, 1)
  }
}

export function lowPouch(p) {
  const shelf = group(p, 'Lower desk cubby contents', 2.845, .090, .500)
  const pouch = group(shelf, 'Charcoal zip pouch with wrist strap')
  pouchBody(pouch)
  wristLoop(pouch)
  accessories(shelf)
  chargers(shelf)
  return shelf
}
