import * as T from 'three'
import { block, box, group, mat, mesh, pipe, rod, uv } from '../kit.js'
import { extrude, pi, tau, turn } from '../common/forms.js'

const front = 4.19, middle = 2.1535, bay = .853
const bottom = .356, top = 1.980, hingeHeights = [.478, 1.17, 1.862]
const inset = .022
// The 431 mm leaves overlap their hinge axes by 7.5 mm, leaving a 6 mm seam.
const heel = -.0075, edge = .4235, cup = .016

// Maple runs along U. Turn the stock across the cabinet on the horizontal
// boards, and up the grain on each of the two full-height ends.
function crosspiece(p, m, x, y, length, height, depth, bevel, segments = 1) {
  const board = box(p, m, x, y, 0, length, height, depth, bevel, segments)
  board.rotation.y = -pi/2
  return board
}

// Folded aluminium finger pull. The deep return leaves a real finger recess
// behind the bright lip. The drawer uses the same section turned on its side.
function pull(p, x, y, z, drawer = false) {
  const profile = new T.Shape()
  profile.moveTo(-.026, 0)
  profile.lineTo(-.026, .0018)
  profile.lineTo(-.002, .0018)
  profile.lineTo(-.002, .017)
  profile.lineTo(-.004, .019)
  profile.lineTo(-.018, .019)
  profile.lineTo(-.018, .0215)
  profile.lineTo(-.002, .0215)
  profile.lineTo(0, .020)
  profile.lineTo(0, 0)
  profile.closePath()
  const handle = extrude(p, 'aluminum', profile, x, y, z, .101, .00036)
  if (drawer) handle.rotation.set(0, pi/2, pi/2, 'YXZ')
}

function drawer(p, maple, detailed) {
  const slide = group(p, 'Wardrobe · sliding drawer', front+inset, 0, middle)
  crosspiece(slide, maple, .0105, .184, bay-.006, .278, .021, .0025, 2)
  pull(slide, 0, .323, 0, true)
  if (!detailed) return

  // The drawer is seated in the photograph. Set the tray back just behind
  // the front, with the fixed slide channels left on the case.
  crosspiece(slide, maple, .290, .081, .819, .012, .538, 0)
  crosspiece(slide, maple, .552, .174, .791, .174, .014, 0)
  for (const s of [-1, 1]) {
    box(slide, maple, .290, .174, s*.4025, .538, .174, .014)
    box(p, 'steel', 4.505, .122, middle+s*.420, .510, .034, .013)
    box(slide, 'aluminum', .289, .122, s*.4115, .502, .018, .004)
  }
}

function hangingRail(p) {
  const rail = group(p, 'Wardrobe · hanging rail', 4.475, 1.723, middle)
  rod(rail, 'chrome', 0, 0, -.421, 0, 0, .421, .0125, .0125, 16)
  for (const s of [-1, 1]) {
    const end = s*bay/2
    const socket = turn(rail, 'steel', 0, 0, end, [
      [.026, 0], [.026, .002], [.024, .0035], [.016, .0035],
      [.015, .005], [.015, .016], [.014, .017], [.0124, .017]
    ], 14)
    socket.rotation.x = -s*pi/2
    for (const x of [-.020, .020])
      rod(rail, 'steel', x, 0, end-s*.003, x, 0, end-s*.0044, .003, .002, 8)
  }
}

function casework(p, maple, id) {
  const detailed = (id === 'D' || id === 'C')
  const carcass = group(p, 'Wardrobe · case', 0, 0, middle)
  block(carcass, 4.508, 1.005, 0, .636, 2.01, .901)
  const plinth = mat('maple', {color:0xb48c62, roughness:.51})
  crosspiece(carcass, plinth, 4.518, .025, .876, .030, .580, .0015)
  for (const x of [4.26, 4.77]) for (const z of [-.40, .40]) {
    // The front window-side glide sits on the corner of C's desk rug.
    const floor = id === 'C' && x < 4.482 && z < 0 ? .009 : 0
    box(carcass, 'rubber', x, (.010+floor)/2, z, .045, .010-floor, .045)
  }
  crosspiece(carcass, maple, 4.508, 1.997, .901, .026, .636, .002, 2)
  const setback = detailed ? 0 : inset
  for (const s of [-1, 1]) {
    const side = box(carcass, maple, 4.519+setback/2, 1.012, s*.4385,
      1.944, .614-setback, .024, .0017, 2)
    side.rotation.z = s*pi/2
  }
  crosspiece(carcass, maple, 4.513, .341, bay, .018, .602, .0013)
  if (detailed) {
    // Top recess, apron and continuous back. Keep the hanging bay clear
    // from the floor of the cabinet at .350 to the shelf underside at 1.796.
    box(carcass, maple, 4.820, 1.012, 0, 1.944, .012, bay).rotation.z = pi/2
    crosspiece(carcass, maple, 4.224, 1.937, bay, .094, .024, .0018, 2)
    crosspiece(carcass, maple, 4.535, 1.806, bay, .020, .558, .0015, 2)
    crosspiece(carcass, maple, 4.525, .050, bay, .020, .578, .001)
    hangingRail(p)
  } else {
    // Only the narrow shadow lines around the shut fronts are exposed.
    box(carcass, 0x604531, 4.537, 1.167, 0, .578, 1.634, bay)
    box(carcass, 0x604531, 4.537, .186, 0, .578, .292, bay)
  }
  drawer(p, maple, detailed)
}

// Bore the three 35 mm blind hinge cups into the inside lamination only.
// The outer veneer stays uninterrupted, including at the backs of the cups.
function boredPanel(leaf, maple) {
  const b = .001, face = new T.Shape()
  face.moveTo(heel+b, bottom+b)
  face.lineTo(edge-b, bottom+b)
  face.lineTo(edge-b, top-b)
  face.lineTo(heel+b, top-b)
  face.closePath()
  for (const y of hingeHeights) {
    face.holes.push(new T.Path(Array.from({length:16}, (_, i) => {
      const a = tau*i/16
      return new T.Vector2(cup+.0185*Math.cos(a), y+.0185*Math.sin(a))
    })))
  }
  const inside = new T.ExtrudeGeometry(face, {
    depth:.010, bevelSegments:1, bevelSize:b, bevelThickness:b
  })
  uv(inside.rotateZ(-pi/2)).rotateZ(pi/2)
  mesh(leaf, maple, inside, 0, 0, .009)
}

function hinge(leaf, jamb, y, angle) {
  const bore = group(leaf, 'Recessed hinge cup', cup, y, 0)
  const rim = turn(bore, 'steel', 0, 0, 0, [
    [.017, .0085], [.017, .020], [.020, .0201], [.020, .0216],
    [.019, .0223], [.0145, .0223], [.0135, .021], [.0135, .010], [.0002, .010]
  ], 14)
  rim.rotation.x = pi/2
  for (const sign of [-1, 1]) {
    const v = sign*.024
    box(bore, 'steel', 0, v, .021, .017, .012, .002)
    rod(bore, 'aluminum', 0, v, .022, 0, v, .0236, .0036, .0028, 8)
    box(bore, 'blackMetal', 0, v, .0237, .004, .0008, .00025).rotation.z = sign*.67
  }

  // The fixed plate sits on the inside of the cabinet side. Form the bent
  // link from points on the moving cup to the plate in the jamb's X,-Z plane.
  box(jamb, 'steel', .057, y, -.003, .048, .042, .006, .0013, 1)
  const c = Math.cos(angle), s = Math.sin(angle)
  const at = (depth, u) => [depth*c-u*s, depth*s+u*c]
  const link = new T.Shape()
  link.moveTo(...at(.014, cup-.005))
  link.lineTo(...at(.014, cup+.005))
  link.lineTo(...at(.034, cup+.005))
  link.lineTo(.025, .026)
  link.lineTo(.041, .015)
  link.lineTo(.073, .015)
  link.lineTo(.073, .006)
  link.lineTo(.038, .006)
  link.lineTo(.020, .018)
  link.lineTo(...at(.026, cup-.005))
  link.closePath()
  extrude(jamb, 'steel', link, 0, y, 0, .015, .0006)
  const [x, z] = at(.028, cup)
  rod(jamb, 'aluminum', x, y-.009, -z, x, y+.009, -z, .0035, .0035, 8)
}

function hook(leaf, x, y) {
  const g = group(leaf, 'Wardrobe · garment hook', x, y, 0)
  box(g, 'plastic', 0, .013, -.003, .022, .061, .006, .0028, 2)
  pipe(g, 'plastic', [[0, .005, -.004], [0, -.004, -.014],
    [0, -.004, -.026], [0, .006, -.034], [0, .015, -.034]], .004, 9, 7)
  rod(g, 'plastic', 0, .014, -.034, 0, .018, -.034, .004, .003, 7)
}

function hingedLeaf(p, maple, side, degrees) {
  const left = side > 0, z = middle+side*bay/2, angle = degrees*pi/180
  const name = left ? 'Wardrobe · left leaf' : 'Wardrobe · right leaf'
  const leaf = group(p, name, front, 0, z, side*(pi/2+angle))
  // Both local frames follow the leaf from its hinge towards the closing
  // edge. In D the outer face is Z=0, inside Z=.020. Y stays relative to floor.
  leaf.scale.z = side
  const depth = degrees ? .008 : .020
  const face = degrees ? 0 : inset
  const panel = box(leaf, maple, (heel+edge)/2, (top+bottom)/2, face+depth/2,
    top-bottom, edge-heel, depth, .0018, 2)
  panel.rotation.z = side*pi/2
  pull(leaf, edge, 1.19, face)
  if (!degrees) return
  block(leaf, (heel+edge)/2, (top+bottom)/2, .010, edge-heel, top-bottom, .020)
  boredPanel(leaf, maple)
  const jamb = group(p, 'Wardrobe · hinge plates', front, 0, z)
  jamb.scale.z = side
  for (const y of hingeHeights) hinge(leaf, jamb, y, angle)
  if (left) hook(leaf, .18, 1.64)
  else hook(leaf, .20, 1.50)
}

export function wardrobe(parent, id) {
  const p = group(parent, 'Wardrobe · '+id)
  const open = (id === 'D' || id === 'C')
  const maple = mat('maple', {color:0xe0bc89, roughness:.415})
  casework(p, maple, id)
  // Estimated from the free edges and drawer corners at 2:40 and 2:42.
  hingedLeaf(p, maple, 1, id==='C'?84:open ? 53 : 0)
  hingedLeaf(p, maple, -1, id==='C'?91:open ? 59 : 0)
  return p
}
