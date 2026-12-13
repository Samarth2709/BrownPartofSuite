import { group, mat, pipe, rod } from '../../kit.js'
import { disc, sheet, tau, turn } from '../../common/forms.js'

const chrome = mat('chrome', { roughness: .119, metalness: .92 })
const orange = mat(0xff7208, { roughness: .155 })
const white = mat(0xf3f2ed, { roughness: .45 })
const sides = 48

function stand(p) {
  // A narrow return under the polished disc leaves just the pad against the pile.
  disc(p, 'rubber', 0, 0, 0, .070, .0026, 40).name = 'Orange lamp foot pad'
  turn(p, chrome, 0, 0, 0, [
    [.068, .002], [.072, .002], [.0735, .0025], [.0743, .0038],
    [.0745, .005], [.0745, .011], [.0742, .0123], [.0735, .0131],
    [.0722, .0135], [.068, .0136], [.009, .0136], [.006, .0135]
  ], sides).name = 'Orange lamp chrome base'
  turn(p, chrome, 0, 0, 0, [
    [.0096, .013], [.0096, .0148], [.0092, .0154], [.0076, .016],
    [.0069, .0173], [.0068, .020], [.0068, .222], [.007, .224],
    [.011, .226], [.016, .227], [.017, .228], [.017, .236]
  ], 20).name = 'Orange lamp stem and socket'
}

// The window side has a lighter, irregular patch. Follow the lower dome's
// actual lathe rings, breaking the outline at the two edges of the patch.
function palePatch(p, rings) {
  const edge = [.32, .69, .57, .98, .82, .24, .47, .28, .75, .68, .92, .45, .59, .13]
  sheet(p, mat(0xffac59, { roughness: .54 }), edge.length - 1, 10, (u, v, i, j) => {
    const a = (10 + i) * tau / sides
    const k = Math.min(3 + j, 12)
    const [r, y] = rings[k], [nextR, nextY] = rings[k + 1]
    const f = j === 10 ? edge[i] : j === 0 ? edge[edge.length - 1 - i] : 0
    const radius = r + (nextR - r) * f + .00042
    return [radius * Math.sin(a), y + (nextY - y) * f, radius * Math.cos(a)]
  }, .147, .058).name = 'Orange lamp pale patch'
}

function shade(p) {
  const g = group(p, 'B orange lamp shade', 0, .298, 0)
  // Roll the two shells inward to a recessed joint at the waist.
  const lower = [
    [.013, -.064], [.031, -.064], [.050, -.0625], [.064, -.059],
    [.074, -.0545], [.0815, -.0485], [.086, -.042], [.0882, -.035],
    [.0885, -.029], [.0873, -.0225], [.0843, -.016], [.080, -.011],
    [.074, -.0066], [.067, -.0032], [.062, -.0014], [.059, -.0012],
    [.056, -.0012]
  ]
  turn(g, orange, 0, 0, 0, lower, sides).name = 'B orange lamp lower dome'
  palePatch(g, lower)
  disc(g, mat(0xca4706, { roughness: .32 }), 0, -.002, 0, .061, .004, 40)
    .name = 'Orange lamp shade joint'
  turn(g, orange, 0, 0, 0, [
    [.056, .0012], [.059, .0012], [.062, .0014], [.067, .0032],
    [.074, .0066], [.080, .011], [.0845, .017], [.0872, .0235],
    [.088, .030], [.0874, .037], [.085, .044], [.080, .051],
    [.072, .057], [.061, .0615], [.046, .0645], [.026, .066],
    [.0002, .0665]
  ], sides).name = 'B orange lamp upper dome'
}

function cord(p) {
  rod(p, white, .016, .007, .071, .018, .0063, .079, .0033, .0023, 10)
    .name = 'Orange lamp cord sleeve'
  // Loop out across the rug, clear the back of the shade and rise to the
  // white connector on the side of the desk. The strip owns the plug.
  const path = [
    [.017, .0066, .075], [.021, .005, .088], [.028, .0022, .104],
    [.045, .0018, .132], [.072, .002, .144], [.103, .0019, .139],
    [.123, .0018, .118], [.125, .0019, .089], [.108, .002, .061],
    [.087, .0018, .025], [.081, .0019, -.008], [.069, .002, -.047],
    [.041, .0026, -.088], [.003, .011, -.118], [-.015, .041, -.129],
    [-.021, .112, -.127], [-.020, .191, -.121], [-.025, .276, -.124],
    [-.026, .343, -.112], [-.022, .392, -.104], [-.025, .450, -.091],
    [-.018, .536, -.082], [-.021, .608, -.078], [-.029, .640, -.073],
    [-.030, .648, -.069], [3.073 - p.position.x, .665 - p.position.y, .519 - p.position.z]
  ]
  pipe(p, white, path, .00155, 110, 7).name = 'B orange lamp power cord'
}

export function orangeLamp(p) {
  const lamp = group(p, 'B orange lamp', 3.103, .012, .585)
  stand(lamp)
  shade(lamp)
  cord(lamp)
  return lamp
}
