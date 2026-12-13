import * as T from 'three'
import { box, group, mat, mesh, rod } from '../../kit.js'
import { disc, extrude, pi, roundPlan, sheet, slab } from '../../common/forms.js'

const pitch = .0188, keyZ = -.050, padZ = .064
const shell = 0x615a60, cap = 0x202126

// Key widths are in units of the letter pitch. X decreases toward the reader's
// right in this room. The same layout drives both the caps and the printing.
function layout() {
  const rows = [
    [['esc', 1.5], ...Array.from({length: 12}, (_, i) => 'F' + (i + 1)), ['', 1.5]],
    ['`~','1!','2@','3#','4$','5%','6^','7&','8*','9(','0)','-_','=+', ['delete', 2]],
    [['tab', 1.5], ...'QWERTYUIOP', '[{', ']}', ['\\|', 1.5]],
    [['caps lock', 1.75], ...'ASDFGHJKL', ';:', "'\"", ['return', 2.25]],
    [['shift', 2.25], ...'ZXCVBNM', ',<', '.>', '/?', ['shift', 2.75]],
    ['fn', 'control', 'option', ['command', 1.25], ['', 5.5], ['command', 1.25], 'option']
  ]
  const keys = []
  rows.forEach((row, i) => {
    let x = 0
    for (const item of row) {
      const [text, w] = Array.isArray(item) ? item : [item, 1]
      keys.push([text, x + w / 2, i + .5, w, 1])
      x += w
    }
  })
  for (const [arrow, x, y] of [['←',12.5,5.75], ['↑',13.5,5.25], ['↓',13.5,5.75], ['→',14.5,5.75]])
    keys.push([arrow, x, y, 1, .5])
  return keys
}

// Original single-colour function symbols, centred over their F numbers.
function functionMark(c, fn, x, y) {
  c.save()
  c.translate(x, y)
  c.lineWidth = 2.8
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = c.fillStyle
  c.beginPath()
  if (fn <= 2) {
    const r = fn === 1 ? 6 : 9
    c.arc(0, 0, r, 0, 2 * pi)
    for (let i = 0; i < 8; i++) {
      c.moveTo(r + 5, 0)
      c.lineTo(r + 9, 0)
      c.rotate(pi / 4)
    }
  } else if (fn === 3) {
    c.rect(-16, -12, 32, 24)
    c.rect(-10, -6, 8, 12)
    c.rect(3, -6, 7, 5)
  } else if (fn === 4) {
    c.arc(-3, -3, 11, 0, 2 * pi)
    c.moveTo(5, 5)
    c.lineTo(15, 15)
  } else if (fn === 5) {
    c.roundRect(-5, -16, 10, 21, 5)
    c.moveTo(11, 0)
    c.arc(0, 0, 11, 0, pi)
    c.moveTo(0, 11)
    c.lineTo(0, 16)
  } else if (fn === 6) {
    c.moveTo(-1, -14)
    c.bezierCurveTo(-22, -10, -13, 26, 14, 8)
    c.bezierCurveTo(1, 10, -6, -3, -1, -14)
  } else if (fn <= 9) {
    if (fn === 7) c.scale(-1, 1)
    for (const dx of fn === 8 ? [-14] : [-16, 0]) {
      c.moveTo(dx, -10)
      c.lineTo(dx + 14, 0)
      c.lineTo(dx, 10)
      c.closePath()
    }
    if (fn === 8) for (const dx of [6, 13]) c.rect(dx, -9, 2, 18)
    c.fill()
  } else {
    c.moveTo(-16, -5)
    for (const [u,v] of [[-10,-5],[-2,-12],[-2,12],[-10,5],[-16,5]]) c.lineTo(u, v)
    c.closePath()
    for (let j = 0; j < fn - 10; j++) {
      const r = 9 + 7 * j
      c.moveTo(r * Math.cos(.78), -r * Math.sin(.78))
      c.arc(0, 0, r, -.78, .78)
    }
  }
  c.stroke()
  c.restore()
}

let print
function legends(keys) {
  if (print) return print
  const base = mat(cap, {roughness:.48, userData:{bakeColor:0x28292d}})
  if (typeof document === 'undefined') return base
  const canvas = document.createElement('canvas')
  canvas.width = 15 * 128
  canvas.height = 6 * 128
  const c = canvas.getContext('2d')
  c.fillStyle = '#202126'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function ink(str, x, y, size, width) {
    c.fillStyle = '#e4e4e6'
    c.font = '500 ' + size + 'px Arial, sans-serif'
    c.fillText(str, x, y, width)
  }
  for (const [text, u, v, units, height] of keys) {
    if (!text) continue
    const x = 128 * u, y = 128 * v, w = 128 * units
    if (v < 1 && text !== 'esc') {
      ink(text, x, y + 28, 19, 74)
      functionMark(c, Number(text.slice(1)), x, y - 13)
    } else if (height < 1) {
      ink(text, x, y - 1, 32, 88)
    } else if (text.length === 2 && text !== 'fn') {
      ink(text[1], x, y - 22, 26, 80)
      ink(text[0], x, y + 23, 26, 80)
    } else if (text.length === 1) {
      ink(text, x, y + 2, 32, 84)
    } else {
      const offset = v > 5 ? 0 : (u < 7.5 ? -1 : 1) * (w / 2 - 24 - text.length * 5)
      ink(text, x + offset, y + 27, 20, w - 33)
    }
  }
  print = base.clone()
  print.color.setHex(0xffffff)
  print.map = new T.CanvasTexture(canvas)
  print.map.name = 'Graphite notebook keyboard legends'
  print.map.colorSpace = T.SRGBColorSpace
  print.map.anisotropy = 8
  return print
}

function keyboard(p) {
  const keys = layout()
  // A single indexed set of lightly tapered, rolled keycaps. The open ends
  // sit down in the black key well. Keep a gutter around each printed legend.
  const positions = [], normals = [], coords = [], indices = []
  for (const [text, u, v, w, d] of keys) {
    const x = (7.5 - u) * pitch, z = keyZ + (v - 3) * pitch
    const base = positions.length / 3
    for (const [y, inset, side] of [[.01252,0,.988],[.01455,.00031,.848],[.01504,.00091,-.036]]) {
      const r = .0021 - inset, ny = Math.sqrt(1 - side * side)
      for (let corner = 0; corner < 4; corner++) for (let k = 0; k < 3; k++) {
        const a = (corner + k / 2) * pi / 2, c = Math.cos(a), s = Math.sin(a)
        const dx = (corner === 0 || corner === 3 ? 1 : -1) * (w * pitch / 2 - .00285) + c * r
        const dz = (corner < 2 ? 1 : -1) * (d * pitch / 2 - .00285) + s * r
        positions.push(x + dx, y, z + dz)
        normals.push(c * side, ny, s * side)
        coords.push((u - dx / pitch) / 15, 1 - (v + dz / pitch) / 6)
      }
    }
    for (let i = base; i < base + 24; i++) {
      const j = (i - base) % 12 === 11 ? i - 11 : i + 1
      indices.push(i, i + 12, j, j, i + 12, j + 12)
    }
    // Very shallow dishes catch a narrow highlight on the far rim.
    const centre = positions.length / 3
    positions.push(x, .01488, z)
    normals.push(0, 1, 0)
    coords.push(u / 15, 1 - v / 6)
    for (let i = 0; i < 12; i++) indices.push(centre, base + 24 + (i + 1) % 12, base + 24 + i)
    if (text === 'F' || text === 'J')
      box(p, 0x34343a, x, .01507, z + .0057, .0041, .00024, .00076, .00011, 1)
    if (!text && v === .5) {
      disc(p, 0x111215, x, .01494, z, .0064, .00028, 20)
      disc(p, mat(0x2b2c30, {roughness:.34}), x, .01522, z, .0058, .00012, 20)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  g.setIndex(indices)
  mesh(p, legends(keys), g).name = 'Six rows of printed keys'
}

function sockets(p, side, alloy, dark) {
  const right = side < 0
  const edge = group(p, right ? 'Video, USB and card reader' : 'Charge, USB and audio',
    side * .178, .0085, .002, side * pi / 2)
  const wall = new T.Shape()
  wall.moveTo(-.108, -.0038)
  wall.lineTo(.108, -.0038)
  wall.lineTo(.108, .0038)
  wall.lineTo(-.108, .0038)
  wall.closePath()
  const nickel = mat(0x83838a, {metalness:.74, roughness:.33})
  // Cut through the side panel and return each edge to a dark socket floor.
  function port(z, shape, segments = 3) {
    const x = -side * (z - .002)
    const points = shape.getPoints(segments)
    points.at(-1).copy(points[0]) // Close the circular jack exactly at 2π.
    wall.holes.push(new T.Path(points.map(v => new T.Vector2(x + v.x, v.y))))
    sheet(edge, dark, points.length - 1, 1, (u, v, i) =>
      [x + points[i].x, points[i].y, -.0024 * v, .03 * u, .0024 * v], 1, 1, true)
    return x
  }
  for (const z of right ? [-.071] : [-.074, -.058]) {
    const x = port(z, roundPlan(.0092, .00365, .00178))
    box(edge, nickel, x, 0, -.00159, .0066, .00065, .00135)
  }
  if (right) {
    const video = new T.Shape()
    video.moveTo(-.0075, -.0008)
    video.lineTo(-.0058, -.0027)
    video.lineTo(.0058, -.0027)
    video.lineTo(.0075, -.0008)
    video.lineTo(.0075, .0027)
    video.lineTo(-.0075, .0027)
    video.closePath()
    const x = port(-.089, video)
    box(edge, 0x3c3b40, x, .00045, -.0018, .0113, .00096, .0015)
    port(-.046, roundPlan(.027, .00294, .00085))
  } else {
    const x = port(-.093, roundPlan(.015, .0043, .002))
    for (let i = -2; i <= 2; i++)
      rod(edge, 'brass', x + i * .0022, 0, -.00245, x + i * .0022, 0, -.00126, .00053, .00053, 6)
    const jack = new T.Shape()
    jack.absarc(0, 0, .00202, 0, 2 * pi, false)
    port(-.041, jack, 8)
  }
  box(edge, dark, 0, 0, -.0026, .211, .0066, .00042)
  mesh(edge, alloy, new T.ShapeGeometry(wall)).name = 'Machined socket openings'
}

let grille
function speakers(p) {
  // A tiny repeated perforation tile keeps the rows of holes stable in motion.
  if (!grille) {
    const pixels = new Uint8Array(16 * 16 * 4)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const r = Math.hypot(x - 7.5, y - 7.5)
      const k = r < 3.5 ? 25 : r < 4.4 ? 133 + 15 * (y - 7.5) : 255
      pixels.set([k, k, k, 255], (16 * y + x) * 4)
    }
    const map = new T.DataTexture(pixels, 16, 16)
    map.name = 'Speaker perforations'
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(15, 86)
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.anisotropy = 4
    map.needsUpdate = true
    grille = mat(shell, {map, metalness: .47, roughness: .4})
  }
  const face = new T.PlaneGeometry(.0195, .1118).rotateX(-pi / 2)
  for (const s of [-1, 1])
    mesh(p, grille, face, .16 * s, .01459, keyZ).name = 'Perforated speaker grille'
}

function chassis(p, alloy, dark) {
  for (const x of [-.151, .151]) for (const z of [-.092, .096])
    disc(p, 'rubber', x, 0, z, .0074, .002, 12, .0084).name = 'Rubber foot'
  slab(p, alloy, 0, .00318, .002, .3548, .00256, .2368, .0105, .001, 4)
  slab(p, dark, 0, .00458, .002, .3549, .00032, .2369, .0105, 0, 3)
  const body = slab(p, alloy, 0, .0085, .002, .356, .0076, .238, .011, 0, 4)
  // Keep the curved corners. Replace just the two straight flanks with the
  // perforated panels so the openings read from oblique angles, too.
  const n = body.geometry.attributes.normal, index = []
  for (let i = 0; i < n.count; i += 3)
    if (Math.abs(n.getX(i)) < .99999) index.push(i, i + 1, i + 2)
  body.geometry.setIndex(index)
  for (const side of [-1, 1]) sockets(p, side, alloy, dark)

  const plate = roundPlan(.3553, .2373, .01065)
  const lip = new T.Path()
  lip.moveTo(-.167, -.11865)
  lip.lineTo(-.034, -.11865)
  lip.bezierCurveTo(-.029, -.11865, -.030, -.11545, -.024, -.11545)
  lip.lineTo(.024, -.11545)
  lip.bezierCurveTo(.030, -.11545, .029, -.11865, .034, -.11865)
  lip.lineTo(.167, -.11865)
  plate.curves.splice(0, 1, ...lip.curves)
  function recess(w, d, r, z) {
    const outline = roundPlan(w, d, r).getPoints(3)
    plate.holes.push(new T.Path(outline.map(v => v.set(v.x, v.y + .002 - z))))
  }
  recess(.285, .1145, .0042, keyZ)
  recess(.165, .099, .005, padZ)
  extrude(p, alloy, plate, 0, .01335, .002, .0022, .00035, 4).name = 'Palm rest and finger scoop'
  slab(p, dark, 0, .0124, keyZ, .286, .00032, .1155, .0046, 0, 3)
  slab(p, dark, 0, .0124, padZ, .166, .00032, .1, .0055, 0, 3)
  const pad = mat(0x626268, {metalness:.16, roughness:.42})
  slab(p, pad, 0, .01337, padZ, .1629, .0018, .0969, .0043, .00024, 4).name = 'Etched glass trackpad'
  keyboard(p)
  speakers(p)
  for (const s of [-1, 1]) {
    box(p, dark, s * .078, .01446, -.1135, .133, .00032, .003)
    for (let i = 0; i < 10; i++)
      box(p, alloy, s * (.017 + .0134 * i), .01459, -.1135, .00135, .00028, .0032)
  }
}

function display(p, alloy, dark) {
  rod(p, dark, -.127, .0107, -.1186, .127, .0107, -.1186, .00442, .00442, 16)
  for (const side of [-1, 1])
    rod(p, alloy, .127 * side, .0107, -.1186, .146 * side, .0107, -.1186, .00436, .00436, 14)
  const lid = group(p, 'Graphite display lid', 0, .0105, -.121)
  lid.rotation.x = -.156
  const frame = group(lid, 'Rounded display housing', 0, .123)
  frame.rotation.x = pi / 2
  slab(frame, alloy, 0, -.00056, 0, .356, .0041, .255, .0105, .00108, 5)
  const bezel = mat('screen', {color:0x101015, roughness:.2, metalness:.09})
  slab(frame, bezel, 0, .00195, 0, .3546, .00114, .2536, .0098, .00032, 5)
  disc(frame, dark, 0, .00252, -.1231, .00191, .00011, 16)
  disc(frame, mat(0x172132, {roughness:.12, metalness:.4}), 0, .00263, -.1231, .00124, .0001, 16)

  // The interaction layer uses the pane's local +Z for reflection and hit
  // testing. Flip U only, with the top left of the desktop at high X, high Y.
  const pane = new T.PlaneGeometry(.343, .226)
  const uv = pane.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  const glass = mat('screen', {color:0x0b0b12, roughness:.078, metalness:.23})
  mesh(lid, glass, pane, 0, .1285, .00272).name = 'B graphite display'
}

export function graphite(p) {
  const laptop = group(p, 'Open graphite laptop', 2.378, .780, .446)
  const alloy = mat(shell, {roughness:.34, metalness:.47})
  const dark = mat(0x0c0d11, {roughness:.57})
  chassis(laptop, alloy, dark)
  display(laptop, alloy, dark)
  return laptop
}
