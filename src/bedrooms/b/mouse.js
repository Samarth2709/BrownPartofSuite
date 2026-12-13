import { CanvasTexture, CatmullRomCurve3, SRGBColorSpace, TubeGeometry, Vector3 } from 'three'
import { box, group, mat, mesh, rod, uv } from '../../kit.js'
import { disc, pi, sheet, slab, turn } from '../../common/forms.js'

const x0 = 2.035, top = .780, z0 = .255, yaw = 1.275

// Longitudinal sections in mm, from cord to heel. Each row describes the
// depth, half breadth, parting line, crown and cutout between the buttons.
const sections = [
  [-56, 3.7, 8.9, 8.9, .38], [-55.5, 9.4, 9.2, 12.4, .38],
  [-54, 15.7, 9.3, 14.8, .38], [-51, 21.4, 9.5, 16.8, .38],
  [-47, 25.3, 9.9, 18.7, .38], [-42, 27.9, 10.6, 20.5, .38],
  [-38, 29, 11.3, 22, .38], [-36, 29.3, 11.7, 22.8, .42],
  [-35.2, 29.4, 11.9, 23.1, 2.9], [-34, 29.5, 12.1, 23.6, 4.2],
  [-32, 29.6, 12.6, 24.4, 4.6], [-27, 29.6, 13.7, 26.5, 4.65],
  [-21, 29.3, 15.1, 29, 4.65], [-17, 29.1, 16, 30.6, 4.55],
  [-15.4, 29, 16.4, 31.2, 4.1], [-14.2, 29, 16.6, 31.7, 2.8],
  [-13.5, 29, 16.8, 32, .42], [-9, 29, 17.6, 33.6, .36],
  [-3, 29.2, 18.6, 35.4, .34], [3, 29.7, 19.2, 36.8, .28],
  [4, 29.8, 19.3, 37], [10, 30.4, 19.6, 37.65],
  [17, 30.9, 19.4, 37.5], [24, 31.1, 18.7, 36.3],
  [31, 30.7, 17.6, 34], [38, 29.1, 16.1, 30.7],
  [44, 26, 14.7, 26.8], [49, 21.3, 13.4, 22.7],
  [53, 15, 12.4, 18.3], [55.2, 8.3, 11.8, 14.8], [56, 3.4, 11.6, 11.6]
]

// Clamp the small patch to its unprinted border beyond the palm rest.
// B reflects Z, so type reads toward mouse-local -X with its top toward -Z.
function graphite() {
  const m = mat(0x606770, { name: 'Satin graphite mouse shell', roughness: .39, metalness: .08 })
  if (m.map || typeof document === 'undefined') return m
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const c = canvas.getContext('2d')
  c.fillStyle = '#606770'
  c.fillRect(0, 0, 256, 64)
  c.font = '600 45px Arial, sans-serif'
  c.fillStyle = '#eeefec'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('logitech', 128, 32, 172)
  m.map = new CanvasTexture(canvas)
  m.map.colorSpace = SRGBColorSpace
  m.map.anisotropy = 8
  m.color.setHex(0xffffff)
  return m
}

function canopy(p) {
  const n = 14, end = sections.length - 1
  const firstJoin = sections.findIndex(row => !row[4])
  const halves = []
  for (const side of [1, -1]) {
    const cap = sheet(p, graphite(), n, end, (u, v, i, j) => {
      const [z, w, rim, crown, gap = 0] = sections[j]
      const a = Math.asin(gap / w)
      const angle = a + (pi / 2 - a) * (side > 0 ? 1 - u : u)
      const s = Math.sin(angle), x = side * w * s
      const y = rim + (crown - rim) * Math.cos(angle) * (1 + .21 * s * s)
      return [x * .001, y * .001, z * .001, .5 - x / 32, .5 + (27 - z) / 8]
    })
    cap.name = side > 0 ? 'Left button and palm shell' : 'Right button and palm shell'
    halves.push(cap.geometry.attributes.normal)
  }
  // The split ends just beyond the wheel. Share the highlight over the heel.
  const normal = new Vector3()
  for (let j = firstJoin; j <= end; j++) {
    const k = j * (n + 1)
    normal.fromBufferAttribute(halves[0], k + n).add(new Vector3().fromBufferAttribute(halves[1], k))
    normal.x = 0
    normal.normalize()
    halves[0].setXYZ(k + n, 0, normal.y, normal.z)
    halves[1].setXYZ(k, 0, normal.y, normal.z)
  }

  // A recessed dark channel with vertical walls along the button edges.
  const well = mat(0x121418, { roughness: .62 })
  const split = sheet(p, well, 3, firstJoin, (u, v, i, j) => {
    const [z, w, rim, crown, gap = .28] = sections[j]
    const edge = rim + (crown - rim) * Math.sqrt(1 - (gap / w) ** 2) * (1 + .21 * (gap / w) ** 2)
    const inset = i === 0 || i === 3 ? 0 : Math.min(gap * 1.2 + .1, 4)
    return [(i < 2 ? gap : -gap) * .001, (edge - inset - (j === firstJoin ? .1 : 0)) * .001, z * .001]
  }, .01, .060)
  split.name = 'Recessed wheel well and button split'
  split.geometry = split.geometry.toNonIndexed()
  split.geometry.computeVertexNormals()
}

function lowerShell(p) {
  const dark = mat('plastic', { color: 0x383a40, roughness: .52 })
  const rim = sections.map(([z, w, y]) => [w, y, z])
  const loop = rim.concat(rim.slice().reverse().map(([x, y, z]) => [-x, y, z]))
  // Inset lip, shadow line, shallow grip hollow, then the chamfer under the heel.
  const rings = [[1, 0], [.98, .12], [.978, .78], [.995, 1.07], [.996, 1.53],
    [.97, 0], [.944, 3.1], [.918, 1.55], [.864, .72]]
  sheet(p, dark, loop.length, rings.length - 1, (u, v, i, j) => {
    const [x, y, z] = loop[i % loop.length]
    const [s, h] = rings[j]
    const height = j < 5 ? y - h : j === 5 ? y * .49 : h
    return [x * s * .001, height * .001, z * (.45 + .55 * s) * .001]
  }, .276, .019, true).name = 'Charcoal lower shell with inset joint'
  sheet(p, dark, 1, rim.length - 1, (u, v, i, j) => {
    const [x, , z] = rim[j]
    return [(2 * u - 1) * x * .000864, .00072, z * .0009252]
  }, .054, .104).name = 'Mouse base'
  for (const side of [-1, 1]) for (const z of [-.035, .034]) {
    const foot = slab(p, 'black', side * .015, .00036, z, .013, .00072, .007, .003, 0, 2)
    foot.rotation.y = side * Math.sign(z) * .32
    foot.name = 'Low friction glide'
  }
  disc(p, 'black', 0, .00045, 0, .0058, .0004, 16)
  box(p, mat(0x421820, { roughness: .15 }), 0, .00036, 0, .004, .0002, .006, .00009, 1)
    .name = 'Optical window'
}

function roller(p) {
  const rubber = mat('rubber', { color: 0x27292d, roughness: .59 })
  const wheel = group(p, 'Scroll wheel', 0, .0223, -.025)
  wheel.rotation.z = pi / 2
  turn(wheel, rubber, 0, 0, 0, [
    [.005, -.0036], [.0085, -.0036], [.0096, -.0027], [.0098, 0],
    [.0096, .0027], [.0085, .0036], [.005, .0036]
  ], 32)
  rod(wheel, 'black', 0, -.0037, 0, 0, .0037, 0, .0053, .0053, 12)
  for (let i = -3; i <= 7; i++) {
    const a = i * pi / 16
    const tread = box(wheel, rubber, .00978 * Math.cos(a), 0, -.00978 * Math.sin(a),
      .00032, .0048, .00077)
    tread.rotation.y = a
  }
}

// Keep closely spaced samples at the desk edge and long spans in the drop.
class Lead extends CatmullRomCurve3 {
  getUtoTmapping(u) { return u }
}

function cable(p, name, finish, radius, points) {
  const path = new Lead(points.map(([x, y, z]) => new Vector3(x - x0, y - top, z - z0)))
  const geometry = new TubeGeometry(path, (points.length - 1) * 3, radius, 8)
  mesh(p, finish, uv(geometry)).name = name
}

function mouseLead(p, body, grey) {
  rod(body, grey, 0, .0057, -.053, 0, .0057, -.061, .0028, .00185, 10)
    .name = 'Cord grommet'
  cable(p, 'Mouse cord to floor cables', grey, .00155, [
    [x0 - .060 * Math.sin(yaw), .7857, z0 - .060 * Math.cos(yaw)],
    [1.962, .784, .233], [1.944, .7818, .229], [1.921, .7817, .225],
    [1.906, .782, .221], [1.898, .7809, .218], [1.893, .775, .216],
    [1.890, .765, .215], [1.888, .739, .214], [1.887, .642, .217],
    [1.879, .505, .227], [1.872, .378, .265], [1.878, .235, .297],
    [1.892, .127, .324], [1.886, .078, .342], [1.885, .055, .343]
  ])
}

function usbLead(p, grey) {
  // The plug beside the laptop lies on its narrow edge. A short black
  // adapter and bright collar extend past the fluted grey overmould.
  const plug = group(p, 'Loose USB plug with black adapter', 2.193 - x0, .007, .2205 - z0, -1.093)
  const black = mat('plastic', { color: 0x232429, roughness: .37 })
  const nickel = mat('steel', { color: 0xd6d3ce, metalness: .67 })
  box(plug, grey, 0, 0, .005, .0076, .014, .028, .00175)
  for (let i = 0; i < 6; i++) {
    box(plug, grey, 0, .00704, -.005 + i * .0026, .0046, .00034, .0011)
  }
  box(plug, nickel, 0, 0, -.0105, .006, .012, .003, .00045, 1)
  box(plug, black, 0, 0, -.020, .0078, .0138, .016, .0015)
  box(plug, nickel, 0, 0, -.0308, .0026, .0083, .0056, .0012, 2)
  box(plug, 'black', 0, 0, -.03362, .00175, .0073, .0001)
  rod(plug, grey, 0, 0, .0189, 0, 0, .030, .0035, .002, 10)
  for (const z of [.021, .024, .027])
    rod(plug, grey, 0, 0, z, 0, 0, z + .0008, .0032, .0032, 8)
  // Keep the USB lead on the desk. Only the mouse cord drops to the floor.
  // Its separate neighbour beside the glasses belongs to eyeglasses.js.
  const jacket = mat('rubber', { color: 0x3e424b, roughness: .52 })
  cable(p, 'USB cable across desk', jacket, .0016, [
    [2.167, .787, .234], [2.154, .7844, .239], [2.139, .7819, .241],
    [2.117, .7818, .238], [2.085, .7825, .222], [2.050, .790, .204],
    [2.008, .797, .187], [1.972, .798, .181], [1.945, .793, .178],
    [1.928, .785, .166], [1.921, .782, .142], [1.922, .782, .104],
    [1.936, .784, .068], [1.963, .790, .048], [1.986, .796, .041],
    [1.998, .799, .044], [2.002, .800, .054]
  ])
  rod(p, jacket, -.033, .020, -.202, -.033, .020, -.196, .0022, .0032, 10)
  box(p, black, -.033, .020, -.19175, .012, .006, .0105, .001, 1).name = 'Rear cable plug'
}

export function mouse(p) {
  const assembly = group(p, 'Wired mouse and loose USB lead', x0, top, z0)
  const body = group(assembly, 'Graphite Logitech mouse', 0, 0, 0, yaw)
  const grey = mat('rubber', { color: 0x545964, roughness: .54 })
  lowerShell(body)
  canopy(body)
  roller(body)
  mouseLead(assembly, body, grey)
  usbLead(assembly, grey)
  return assembly
}
