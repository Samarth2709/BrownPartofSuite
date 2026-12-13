import { box, group, mat } from '../../kit.js'
import { disc, sheet, slab, turn } from '../../common/forms.js'

const daffodil = mat('plastic', { color: 0xffc52c, roughness: .36 })
const alloy = mat('aluminum', { color: 0xd2d1cb, metalness: .48, roughness: .38 })
const chrome = mat('chrome', { metalness: .79, roughness: .19 })
const graphite = mat('plastic', { color: 0x3c393e, roughness: .46 })
const glass = mat('smoke', { color: 0x526074, metalness: .38, roughness: .095 })

function casework(p) {
  turn(p, graphite, 0, 0, 0, [
    [.036, 0], [.041, 0], [.043, .0015], [.043, .004], [.042, .0046],
    [.043, .0052], [.043, .008], [.042, .0086], [.043, .0092],
    [.043, .012], [.042, .013], [.034, .014]
  ], 28).name = 'Stepped turntable foot'

  // Flat across the controls, then round over into the viewer mount.
  // Each station gives height, half width, half depth and corner radius.
  const stations = [
    [.010, .030, .024, .016], [.011, .036, .030, .019],
    [.014, .041, .034, .020], [.019, .044, .037, .020],
    [.026, .045, .038, .019], [.071, .045, .038, .019],
    [.078, .044, .037, .020], [.085, .041, .034, .022],
    [.091, .036, .030, .023], [.096, .029, .025, .022],
    [.099, .021, .019, .017], [.100, .013, .012, .011]
  ]
  sheet(p, daffodil, 28, stations.length - 1, (u, v, i, j) => {
    const [y, w, d, r] = stations[j]
    const corner = Math.floor((i % 28) / 7)
    const a = (corner + (i % 7) / 6) * Math.PI / 2
    const x = (corner < 2 ? 1 : -1) * (w - r)
    const z = (corner === 0 || corner === 3 ? 1 : -1) * (d - r)
    return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
  }, .30, .11, true).name = 'Daffodil enamel casing'
  turn(p, daffodil, 0, 0, 0, [
    [.018, .098], [.018, .100], [.017, .102], [.015, .103],
    [.013, .105], [.013, .112], [.017, .114], [.017, .119]
  ], 20).name = 'Viewer mount'
  disc(p, alloy, 0, .106, 0, .0136, .0025, 20).name = 'Swivel collar'
}

function controls(p) {
  const plate = group(p, 'Tuning panel', 0, .056, .0378)
  plate.rotation.x = Math.PI / 2
  slab(plate, graphite, 0, .001, 0, .051, .003, .022, .003, .00065, 2)
    .name = 'Recessed dial surround'
  box(plate, 'screen', .008, .0026, 0, .027, .0006, .012, .00025, 1)
    .name = 'Smoked scale window'
  for (let i = 0; i < 7; i++) {
    box(plate, alloy, -.0025 + i * .0035, .003, -.002, .0006, .0003,
      i % 3 ? .002 : .004).name = 'Scale graduation'
  }
  box(plate, daffodil, .011, .0031, .0015, .001, .0004, .006).name = 'Slider'
  turn(plate, chrome, -.015, 0, 0, [
    [.0075, .0023], [.0075, .005], [.007, .0056], [.0055, .0056],
    [.005, .005], [.0002, .005]
  ], 18).name = 'Tuning knob'
  disc(plate, daffodil, -.015, .0049, 0, .0048, .00065, 16).name = 'Knob inlay'
}

function viewer(p) {
  const head = group(p, 'Twin lens viewer', 0, .138, .002)
  head.rotation.z = .145
  // A single continuous silver hood carries both parallel optical barrels.
  const hood = group(head, 'Optical housing')
  hood.rotation.x = Math.PI / 2
  slab(hood, alloy, 0, 0, 0, .097, .053, .050, .0235, .005, 5)
    .name = 'Satin silver hood'
  for (const x of [-.023, .023]) {
    turn(hood, chrome, x, .026, 0, [
      [.021, -.002], [.0217, .0005], [.0217, .002], [.0208, .003],
      [.0197, .0033], [.0197, .006], [.0192, .007], [.0182, .0075],
      [.016, .0075], [.0152, .0067], [.0152, .004]
    ], 28).name = 'Rolled chrome lens bezel'
    turn(hood, 'black', x, .026, 0, [
      [.0154, .004], [.0154, .0063], [.0148, .0069],
      [.0133, .0069], [.0127, .005]
    ], 24).name = 'Lens retaining ring'
    turn(hood, glass, x, .026, 0, [
      [.013, .0054], [.011, .0065], [.008, .0075],
      [.004, .0082], [.00015, .0084]
    ], 24).name = 'Convex smoked optic'
  }
}

export function trinket(p) {
  const ornament = group(p, 'B windowsill trinket', 4.930, 1.010, 1.115, -.970)
  casework(ornament)
  controls(ornament)
  viewer(ornament)
  return ornament
}
