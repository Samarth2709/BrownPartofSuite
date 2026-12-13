import { MeshBasicMaterial, PlaneGeometry } from 'three'
import { block, box, group, mat, mesh, mirror, pipe, rod } from '../kit.js'
import { disc, extrude, roundPlan, turn } from '../common/forms.js'

// In the 2:48 view the long black side faces the aisle. The door opens
// toward the desk (+X), with its finger pull recessed into the upper edge.
function fridgeDoor(p, trim, seal) {
  const door = group(p, 'Mini-fridge · closed door')
  const graphite = mat('steel', { color: 0x454649, metalness: .55, roughness: .33 })
  const face = mat('blackMetal', { color: 0x252629, metalness: .32, roughness: .21 })

  // Two compressed folds of the magnetic seal, set back from the casing.
  for (const x of [.658, .6635]) {
    box(door, seal, x, .336, 0, .0066, .603, .417, .0028, 2)
  }
  box(door, graphite, .6865, .322, 0, .042, .594, .433, .004, 3)
  box(door, 'black', .6865, .026, 0, .041, .007, .431, .002, 1)

  // The opening goes all the way through the moulding to a dark, lowered
  // floor. A rounded return under the leading edge gives the grip its lip.
  const cap = roundPlan(.039, .430, .005)
  cap.holes.push(roundPlan(.024, .381, .010))
  extrude(door, trim, cap, .6865, .6365, 0, .037, .0014, 4).name = 'Recessed pull'
  box(door, seal, .6865, .6195, 0, .031, .003, .390, .001, 1)
  box(door, trim, .697, .649, 0, .006, .009, .361, .0025, 2)

  // Fine bright reveal between the wrapped steel edge and painted face.
  box(door, mat('steel', { color: 0x929395 }), .708, .3385, 0,
    .003, .627, .433, .0014, 2)
  box(door, face, .70975, .3385, 0, .0025, .623, .429, .0012, 2)
  for (const y of [.021, .649]) {
    box(door, trim, .657, y, -.201, .043, .008, .029, .003, 2)
    disc(door, graphite, .668, y-.005, -.201, .006, .010, 12)
  }
}

function servicePanel(p, trim, seal) {
  // The back is out of view. Keep the louvres and coiled lead inside the
  // rear setback and the space between the levelling feet.
  const back = group(p, 'Recessed compressor grille and lead')
  box(back, seal, .251, .091, 0, .007, .125, .388, .003, 1)
  for (let i = 0; i < 8; i++) {
    box(back, trim, .245, .047 + .0135*i, .022, .002, .011, .317).rotation.z = -.61
  }
  for (const z of [-.139, .022, .183]) {
    box(back, trim, .245, .094, z, .009, .116, .006, .001, 1)
  }
  rod(back, seal, .250, .089, -.166, .241, .089, -.166, .011, .006, 10)
  pipe(back, 'rubber', [
    [.244, .089, -.166], [.242, .078, -.166], [.242, .026, -.159],
    [.253, .007, -.149], [.275, .0042, -.141], [.335, .0036, -.116], [.444, .0036, -.052],
    [.462, .0036, .051], [.363, .0036, .128], [.291, .0036, .092],
    [.299, .0036, .013], [.344, .0042, -.009], [.367, .008, -.011]
  ], .0033, 48, 6)
  box(back, seal, .381, .008, -.011, .033, .016, .026, .004, 2)
  for (const z of [-.017, -.005]) box(back, 'brass', .405, .008, z, .016, .006, .0015)
}

export function nightstand(parent, id) {
  if (id !== 'D') return
  const p = group(parent, 'Bedside mini-fridge · D', 0, 0, 1.244)
  block(p, .4735, .3275, 0, .475, .655, .436)

  const enamel = mat('blackMetal', { color: 0x1c1d1e, metalness: .18, roughness: .19 })
  const trim = mat('plastic', { color: 0x303133, roughness: .42 })
  const seal = mat('rubber', { color: 0x101113 })
  box(p, enamel, .4545, .3365, 0, .403, .629, .435, .005, 3)
  // The aisle-facing panel catches the rug, drawstring and folded green
  // nylon. Keep the rolled corners and recesses in the opaque shell.
  const side=mesh(p,new MeshBasicMaterial({transparent:true,depthWrite:false}),
    new PlaneGeometry(.393,.619),.4545,.3365,.21754)
  side.name='Polished black side · D'
  mirror(side,'lacquer')
  box(p, enamel, .245, .405, 0, .018, .492, .428, .003, 1)
  box(p, enamel, .446, .6525, 0, .420, .005, .436, .0021, 2).name = 'Enamel top'
  for (const x of [.286, .624]) for (const z of [-.181, .181]) {
    turn(p, 'rubber', x, 0, z, [
      [.014, 0], [.016, .002], [.016, .009], [.014, .012],
      [.009, .012], [.009, .018], [.014, .018], [.014, .023]
    ], 10)
  }
  fridgeDoor(p, trim, seal)
  servicePanel(p, trim, seal)
  return p
}
