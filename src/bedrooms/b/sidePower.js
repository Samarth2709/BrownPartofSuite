import { Path } from 'three'
import { box, group, mat, pipe, rod } from '../../kit.js'
import { extrude, roundPlan, slab, tau, turn } from '../../common/forms.js'

const shell = mat('plastic', { color: 0x343337, roughness: .38 })
const recess = mat(0x0c0c10, { roughness: .8 })
const cord = mat(0x1e1d21, { roughness: .54 })
const blue = mat(0x254cba, { roughness: .38 })
const white = mat(0xf3f2ed, { roughness: .45 })
const face = 3.023

// The shallow face moulding sits over a dark backing. Its local plan axes
// run down and toward the front edge of the desk after the quarter turn.
function receptacle(s, y, z) {
  for (const sign of [-1, 1]) {
    const x = -y, v = -z + sign * .00635
    const h = sign > 0 ? .004 : .00325
    const slot = new Path()
    slot.moveTo(x - h, v - .001)
    slot.lineTo(x + h, v - .001)
    slot.lineTo(x + h, v + .001)
    slot.lineTo(x - h, v + .001)
    slot.closePath()
    s.holes.push(slot)
  }
  const earth = new Path()
  earth.absarc(-y + .0119, -z, .0025, 0, tau)
  s.holes.push(earth)
}

function panel(p) {
  const g = group(p, 'Six-outlet strip on two mounting tabs', 2.993, .688, .469)
  for (const z of [-.081, .075]) {
    box(g, 'black', .0025, .008, z, .005, .103, .021, .0015, 1)
    box(g, cord, .005, .053, z, .003, .009, .019, .001, 1)
  }
  box(g, 'black', .0009, -.141, .051, .0018, .083, .019, .0007, 1)
    .name = 'Black adhesive tab'

  slab(g, cord, .009, 0, 0, .094, .0084, .216, .0115, .0015, 3).rotation.z = -Math.PI / 2
  slab(g, recess, .0135, 0, 0, .092, .001, .214, .011, 0, 2).rotation.z = -Math.PI / 2
  slab(g, shell, .021, 0, 0, .094, .0144, .216, .0115, .002, 3).rotation.z = -Math.PI / 2
  const fascia = roundPlan(.0898, .2118, .0095)
  box(g, recess, .02825, 0, -.017, .0003, .071, .098).name = 'Socket backing'
  for (const y of [.022, -.016])
    for (const z of [-.055, -.017, .021]) receptacle(fascia, y, z)
  extrude(g, shell, fascia, .0291, 0, 0, .0018, 0, 4).rotation.z = -Math.PI / 2

  const rocker = group(g, 'Reset rocker and pilot lenses', .030, 0, -.085)
  box(rocker, recess, .0003, 0, 0, .001, .031, .013, .0004, 1)
  box(rocker, cord, .0016, 0, 0, .0038, .026, .0108, .001, 1).rotation.z = .084
  for (const y of [-.005, .005]) {
    rod(rocker, 0x6995c8, .0031 - y * .084, y, 0, .0041 - y * .084, y, 0, .0011, .0009, 8)
  }
}

function rearLeads(p) {
  // The two cords feed into a small black pass-through on the end panel,
  // below the desktop grommet. The heavy one comes out of the strip end.
  const port = group(p, 'Rubber cable entry', 2.993, .504, .085)
  rod(port, recess, 0, 0, 0, .001, 0, 0, .015, .015, 16)
  turn(port, cord, 0, 0, 0, [
    [.017, 0], [.017, .0017], [.015, .0035], [.0123, .0035], [.0118, .0008]
  ], 18).rotation.z = -Math.PI / 2
  rod(p, cord, 3.009, .688, .362, 3.009, .688, .348, .0072, .0054, 10)
  pipe(p, cord, [
    [3.009, .688, .349], [3.009, .686, .325], [3.013, .671, .286],
    [3.017, .621, .213], [3.017, .575, .152], [3.020, .535, .111],
    [3.021, .517, .095], [3.014, .510, .086], [2.9938, .509, .085]
  ], .0046, 30, 8).name = 'Heavy supply cord'

  const plug = group(p, 'Low-profile angled plug', face, .669, .452)
  box(plug, cord, .007, 0, 0, .014, .024, .026, .005)
  rod(plug, 'black', .0085, 0, -.010, .0085, 0, -.027, .006, .0029, 9)
  pipe(p, 'black', [
    [3.0315, .669, .426], [3.031, .668, .401], [3.029, .657, .356],
    [3.010, .640, .300], [3.007, .616, .265], [3.008, .572, .228],
    [3.006, .554, .191], [3.007, .545, .160], [3.009, .523, .132],
    [3.014, .500, .102], [3.010, .498, .087], [2.9938, .499, .085]
  ], .00215, 36, 7).name = 'Rear accessory lead'
}

function floorLeads(p) {
  const plug = group(p, 'Straight plug with ribbed boot', face, .708, .414)
  rod(plug, 'black', -.0002, 0, 0, .005, 0, 0, .013, .0125, 12)
  box(plug, cord, .013, 0, 0, .019, .018, .021, .004, 1)
  rod(plug, 'black', .021, 0, 0, .034, 0, 0, .006, .003, 10)
  for (let i = 0; i < 4; i++) {
    const x = .022 + i * .003, r = .0066 - i * .0007
    rod(plug, cord, x, 0, 0, x + .0014, 0, 0, r, r, 8)
  }
  pipe(p, cord, [
    [3.056, .708, .414], [3.068, .705, .413], [3.079, .692, .409],
    [3.081, .659, .405], [3.078, .591, .398], [3.066, .494, .390],
    [3.054, .420, .373], [3.047, .328, .365], [3.031, .225, .341],
    [3.018, .132, .324], [3.015, .081, .327], [3.022, .041, .309],
    [3.044, .021, .292], [3.072, .0156, .288], [3.103, .0153, .296],
    [3.111, .0152, .322], [3.097, .0152, .342], [3.065, .019, .348]
  ], .0031, 74, 8).name = 'Black flex curled on the rug'
  const end = group(p, 'Appliance coupler', 3.065, .019, .348)
  rod(end, cord, .001, 0, 0, -.009, 0, 0, .0033, .0055, 8)
  box(end, 'black', -.020, 0, 0, .024, .014, .019, .003, 1)
  for (const z of [-.004, .004])
    rod(end, recess, -.0319, 0, z, -.0323, 0, z, .0026, .0026, 8)

  const charger = group(p, 'Graphite laptop power adapter', face, .693, .495)
  const satin = mat(0x44434c, { metalness: .25, roughness: .29 })
  box(charger, cord, .002, 0, 0, .004, .064, .030, .0016, 1)
  box(charger, satin, .032, 0, 0, .058, .066, .033, .005, 3)
  box(charger, 'black', .0608, 0, 0, .0024, .060, .027, .0011)
  rod(charger, cord, .045, -.032, 0, .045, -.044, 0, .0039, .0024, 9)
  // Cross behind the orange shade, in the narrow gap next to the maple.
  pipe(p, 'black', [
    [3.068, .650, .495], [3.068, .628, .492], [3.062, .584, .491],
    [3.044, .522, .501], [3.017, .476, .526], [3.005, .441, .553],
    [3.002, .395, .585], [3.003, .321, .604], [3.007, .213, .607],
    [3.004, .125, .593], [3.003, .057, .566], [3.004, .026, .542],
    [3.005, .0152, .518], [3.005, .0143, .486], [3.005, .015, .465]
  ], .00195, 49, 7).name = 'Charger output lead'
  const tip = group(p, 'Charging tip', 3.005, .015, .465)
  box(tip, cord, 0, 0, -.010, .010, .006, .021, .0014, 1)
  box(tip, 'steel', 0, 0, -.0235, .008, .0025, .0065, .0006, 1)
}

function usb(p) {
  const ports = group(p, 'USB charging bank', face, .688, .552)
  for (const y of [.022, 0, -.022])
    box(ports, recess, .0003, y, 0, .001, .0065, .015, .0004, 1)
  box(ports, 0x898993, .0009, 0, 0, .0005, .0016, .012)
  box(ports, white, .010, -.022, 0, .019, .008, .0156, .0017)
  rod(ports, white, .019, -.022, 0, .024, -.022, 0, .003, .0018, 8)
  pipe(p, white, [
    [3.046, .666, .552], [3.054, .668, .551], [3.065, .672, .546],
    [3.072, .674, .532], [3.073, .670, .522], [3.073, .665, .519]
  ], .00155, 17, 7).name = 'White adapter to orange lamp lead'
  rod(p, white, 3.073, .668, .5208, 3.073, .662, .5172, .00215, .00195, 9)
    .name = 'White cord sleeve'

  box(ports, blue, .009, .022, 0, .017, .008, .015, .0015)
  rod(ports, blue, .017, .022, 0, .022, .022, 0, .0036, .0025, 8)
  pipe(p, blue, [
    [3.044, .710, .552], [3.051, .708, .553], [3.056, .698, .556],
    [3.057, .669, .561], [3.055, .637, .560], [3.054, .615, .556]
  ], .00235, 18, 7).name = 'Blue USB lead'
  const keeper = group(p, 'Three-way cable keeper', 3.054, .612, .556)
  box(keeper, white, 0, 0, 0, .007, .010, .022, .002, 1)
  rod(keeper, blue, .0034, 0, 0, .004, 0, 0, .0031, .0031, 10)
  for (const i of [-1, 0, 1]) {
    const x = 3.054 + i * .011, y = .534 + i * .003, z = .552 + i * .006
    pipe(p, blue, [
      [3.054, .608, .556 + .006 * i], [x, .594, .570 + .008 * i],
      [x + .004, .572, .577 + .009 * i], [x + .003, .551, z + .018],
      [x, y + .0025, z + .003]
    ], .0017, 16, 7).name = 'Looped blue branch'
    const tip = group(p, 'Blue charging plug', x, y, z)
    tip.rotation.set(.85, 0, -.14)
    box(tip, blue, 0, 0, 0, .0086, .012, .005, .0011, 1)
    box(tip, i === 1 ? 'brass' : 'steel', 0, -.008, 0, .0068, .0044, .002)
  }
}

export function sidePower(p) {
  const g = group(p, 'Desk-end power strip, adapters and cables')
  panel(g)
  rearLeads(g)
  floorLeads(g)
  usb(g)
  return g
}
