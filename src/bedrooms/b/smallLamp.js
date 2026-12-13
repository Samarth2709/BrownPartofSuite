import { Path, Shape, Vector3 } from 'three'
import { ball, box, group, mat, pipe, rod } from '../../kit.js'
import { disc, extrude, tau, turn } from '../../common/forms.js'

const enamel = mat('whiteMetal', { color: 0xc4c5c3, roughness: .39 })
const white = mat('whiteMetal', { color: 0xe0dfda, roughness: .31 })
const silver = mat('aluminum', { color: 0xd3d1cb, metalness: .68, roughness: .29 })
const flex = mat('plastic', { color: 0x29272a, roughness: .52 })

function foot(p) {
  disc(p, 'rubber', 0, 0, 0, .058, .0025, 32).name = 'Felted underside'
  turn(p, white, 0, 0, 0, [
    [.055, .0023], [.061, .0023], [.0626, .0032], [.063, .0045],
    [.063, .011], [.0621, .0128], [.0602, .0135], [.0554, .0135],
    [.053, .0142], [.0512, .0171], [.048, .0196], [.040, .020], [.0002, .020]
  ], 32).name = 'Stepped weighted base'
  turn(p, silver, -.029, .020, .028, [
    [.009, 0], [.009, .0014], [.0074, .0023], [.0063, .0033],
    [.0063, .011], [.0057, .0116], [.004, .0116]
  ], 12).name = 'Stem ferrule'
}

// The round end visible from the window is the back of the shade. Its
// six punched holes open onto the dark space behind the bulb holder.
function back(p) {
  const cap = new Shape()
  cap.moveTo(.029, 0)
  for (let i = 1; i < 32; i++) {
    const a = tau * i / 32
    cap.lineTo(.029 * Math.cos(a), .029 * Math.sin(a))
  }
  cap.closePath()
  for (let i = 0; i < 6; i++) {
    const a = tau * i / 6, hole = new Path()
    hole.absarc(.0198 * Math.cos(a), .0198 * Math.sin(a), .0032, 0, tau, true)
    cap.holes.push(hole)
  }
  extrude(p, enamel, cap, 0, -.0009, 0, .0018, 0, 6).name = 'Perforated rear cap'
  disc(p, 'black', 0, -.006, 0, .0325, .001, 24).name = 'Socket backing'
  disc(p, silver, 0, 0, 0, .0082, .0014, 16, .0077).name = 'Switch bezel'
  disc(p, 'rubber', 0, .0014, 0, .0056, .001, 16).name = 'Switch bushing'
  const key = turn(p, silver, 0, 0, 0, [
    [.0046, .0023], [.0047, .005], [.0056, .0058],
    [.0056, .013], [.0049, .0138], [.0002, .0138]
  ], 12)
  key.scale.z = 1.25
  key.name = 'Rotary switch'
}

function head(p) {
  const shade = group(p, 'Gray reading lamp shade · B', .034, .312, -.082)
  // Tilt down toward the desk and wall, exposing the vents to the aisle.
  shade.quaternion.setFromUnitVectors(new Vector3(0, 1, 0),
    new Vector3(.090, .020, .017).normalize())
  turn(shade, enamel, 0, 0, 0, [
    [.0447, -.0865], [.0448, -.088], [.0457, -.0888], [.0468, -.0885],
    [.0474, -.0874], [.047, -.083], [.043, -.061], [.038, -.032],
    [.0344, -.007], [.0335, -.0034], [.032, -.0012], [.0305, -.0002],
    [.029, 0]
  ], 32).name = 'Flared gray shade with rolled rim'
  turn(shade, white, 0, 0, 0, [
    [.014, -.011], [.032, -.011], [.0362, -.032],
    [.0412, -.061], [.0448, -.083], [.0447, -.0865]
  ], 32).name = 'White reflector'
  disc(shade, 'porcelain', 0, -.038, 0, .0143, .031, 18, .016).name = 'Bulb holder'
  ball(shade, mat('plastic', { color: 0xf2efe7, roughness: .51 }),
    0, -.054, 0, .023, .028, .023, 16).name = 'Frosted bulb'
  back(shade)

  const socket = new Vector3(.025, -.040, .029).applyQuaternion(shade.quaternion)
    .add(shade.position)
  const collar = socket.clone().add(new Vector3(.001, -.009, .007))
  rod(p, silver, ...socket, ...collar, .007, .0058, 12).name = 'Shade swivel'
  pipe(p, silver, [
    [-.029, .030, .028], [-.028, .049, .027], [-.021, .088, .018],
    [-.009, .145, -.004], [-.004, .206, -.026], [-.002, .245, -.042], collar
  ], .0047, 20, 10).name = 'Curved silver gooseneck'
}

function cord(p) {
  // The wall plate is part of the room. The lower socket is 23 mm below
  // its centre and the slots are 4 mm above the centre of the insert.
  const plug = group(p, 'Right-angle lamp plug', .054, .274, -.173)
  box(plug, flex, 0, -.002, .006, .029, .027, .012, .0035).name = 'Plug flange'
  box(plug, flex, 0, -.005, .017, .021, .029, .016, .005).name = 'Moulded grip'
  rod(plug, flex, 0, -.016, .021, 0, -.032, .025, .005, .0032, 10)
    .name = 'Flexible boot'
  for (let i = 0; i < 3; i++) {
    const y = -.021 - i * .0036, z = .021 + (-y - .016) / 4
    rod(plug, flex, 0, y, z, 0, y - .0014, z + .00035,
      .0051 - .0004 * i, .0051 - .0004 * i, 10).name = 'Grip ridge'
  }
  // A loose return beside the pedestal, then a wider arc along the rug
  // binding. The last straight section enters the side of the weight.
  pipe(p, flex, [
    [.054, .243, -.148], [.054, .203, -.143], [.050, .119, -.144],
    [.038, .056, -.142], [.015, .019, -.136], [-.015, .004, -.121],
    [-.043, .0023, -.105], [-.052, .0023, -.087], [-.042, .0023, -.072],
    [-.022, .0023, -.073], [.021, .0023, -.094], [.070, .0023, -.115],
    [.096, .0023, -.110], [.106, .0023, -.086], [.092, .0023, -.063],
    [.067, .0055, -.045]
  ], .00215, 60, 7).name = 'Black power cord along rug edge'
  rod(p, flex, .067, .0055, -.045, .051, .0065, -.034, .0031, .0043, 10)
    .name = 'Cord grommet'
}

export function smallLamp(p) {
  const lamp = group(p, 'Small reading lamp · B', 3.081, .012, .185)
  foot(lamp)
  head(lamp)
  cord(lamp)
  return lamp
}
