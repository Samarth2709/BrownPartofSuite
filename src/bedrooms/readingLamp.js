import { Vector3 } from 'three'
import { box, group, mat, pipe, rod } from '../kit.js'
import { disc, extrude, roundPlan, sheet, slab } from '../common/forms.js'

// The pin runs across the short dimension of the light bar. A central
// knuckle on the upright turns between two leaves on the foot or head.
function pivot(p, housing, alloy, direction) {
  rod(p, 'black', 0, 0, -.021, 0, 0, .021, .0108, .0108, 16)
  for (const side of [-1, 1]) {
    const axle = (m, start, end, r, r2, n) =>
      rod(p, m, 0, 0, side*start, 0, 0, side*end, r, r2, n)
    box(p, housing, 0, direction*.006, side*.016, .019, .012, .009, .002, 1)
    axle(housing, .0117, .0212, .0112, .0112, 16)
    axle(alloy, .0211, .0219, .0075, .0069, 14)
    axle('black', .0218, .0223, .0055, .0049, 12)
    axle('rubber', .0222, .02245, .0023, .0023, 6)
  }
}

function controls(p) {
  const ink = mat(0xaaaead, { roughness: .45 })
  const pad = group(p, 'Touch dimmer', .059, .013, 0)
  slab(pad, 'smoke', 0, 0, 0, .064, .0016, .054, .009, .0004, 3)
  // Broken circle and stroke, minus, plus, and an unlit graduated scale.
  sheet(pad, ink, 20, 1, (u,v) => {
    const a = .55 + (2*Math.PI-1.1)*u, r = .0036 + v*.00085
    return [r*Math.sin(a), .00092, -.010-r*Math.cos(a)]
  }, .021, .00085)
  const stroke = (x,z,w,d) => box(pad, ink, x, .00087, z, w, .00014, d)
  stroke(0, -.013, .0009, .005)
  for (const x of [-.019, .019]) stroke(x, .009, .0065, .00085)
  stroke(.019, .0072, .00085, .0028)
  stroke(.019, .0108, .00085, .0028)
  for (let i=0; i<5; i++) stroke((i-2)*.0045, .009, .0012, .0018+i*.0009)
}

function chargingPort(p, alloy) {
  const port = group(p, 'USB charging port', .0098, .070, 0, Math.PI/2)
  const shell = roundPlan(.027, .015, .0024)
  shell.holes.push(roundPlan(.0148, .0068, .001))
  // The cutout faces along the arm, with a dark back and inset contact tongue.
  extrude(port, 'black', shell, 0, 0, .001, .0026, .00032, 2).rotation.x = Math.PI/2
  box(port, 0x090a0b, 0, 0, .0001, .016, .008, .0004)
  for (const y of [-.0031,.0031]) box(port, alloy, 0, y, .0013, .014, .00038, .0016)
  box(port, alloy, 0, .0012, .0009, .0114, .0016, .0015, .0002, 1)
}

function powerCord(room, p, alloy) {
  const lead = group(room, 'Reading lamp · DC lead and adapter')
  rod(p, alloy, -.041, .007, 0, -.045, .007, 0, .005, .0048, 12)
  rod(p, 'black', -.044, .007, 0, -.058, .007, 0, .0045, .004, 10)
  rod(p, 'rubber', -.057, .007, 0, -.066, .007, 0, .0036, .002, 8)
  p.updateMatrix()
  const jack = x => new Vector3(x, .007, 0).applyMatrix4(p.matrix)
  // Fall over the back edge and rest the excess in the gap behind the fridge.
  pipe(lead, 'rubber', [
    jack(-.065), jack(-.072), [.235,.658,1.182], [.224,.647,1.186],
    [.218,.612,1.187], [.217,.311,1.159], [.226,.057,1.143],
    [.226,.011,1.117], [.226,.0028,1.075], [.226,.002,1.038],
    [.229,.002,.976], [.231,.002,.908], [.24,.003,.872], [.258,.009,.872]
  ], .0018, 64, 6)
  rod(lead, 'rubber', .255,.008,.872, .264,.012,.872, .0026,.004,8)
  box(lead, 'black', .287, .014, .872, .048, .028, .036, .0035, 2)
  for (const z of [.8656, .8784]) box(lead, alloy, .318, .014, z, .015, .006, .0015)
}

export function readingLamp(parent, id) {
  if (id !== 'D') return
  const room = group(parent, 'Folding LED reading lamp · D')
  const p = group(room, 'Weighted foot', .317, .655, 1.131, .600)
  const housing = mat('blackMetal', { color: 0x303236, metalness: .35, roughness: .34 })
  const alloy = mat('steel', { color: 0x87898b, roughness: .32 })
  const opal = mat('plastic', { color: 0xdeddd7, roughness: .49 })

  slab(p, 'rubber', .027, .001, 0, .126, .002, .079, .012, 0, 2)
  slab(p, housing, .027, .0071, 0, .138, .0106, .090, .016, .0017, 4)
  controls(p)
  powerCord(room, p, alloy)

  disc(p, 'black', 0, .0122, 0, .026, .003, 20)
  disc(p, housing, 0, .015, 0, .0255, .006, 20, .023)
  const mount = group(p, 'Swivel', 0, .032, 0)
  pivot(mount, housing, alloy, -1)
  const mast = group(mount, 'Upright')
  mast.rotation.z = .110
  const length = .291
  for (const y of [.009, length-.009]) {
    box(mast, 'black', 0, y, 0, .019, .012, .022, .001, 1)
  }
  box(mast, housing, 0, length/2, 0, .020, length-.024, .041, .0032, 2)
  box(mast, 'black', 0, length/2, .02035, .011, length-.027, .0008, .00035, 1)
  chargingPort(mast, alloy)

  const head = group(mast, 'Adjustable light bar', 0, length, 0)
  head.rotation.z = -.342
  pivot(head, housing, alloy, 1)
  slab(head, housing, .129, .017, 0, .292, .012, .045, .007, .0015, 3)
  // Two frosted strips sit just inside the lower lip. The lamp is off.
  const rim = roundPlan(.245, .037, .004)
  rim.holes.push(roundPlan(.236, .029, .003))
  extrude(head, 'black', rim, .143, .0105, 0, .0026, .00045, 2)
  for (const z of [-.0074, .0074]) {
    slab(head, opal, .143, .0106, z, .236, .002, .0135, .0026, .0004, 2)
  }
  return room
}
