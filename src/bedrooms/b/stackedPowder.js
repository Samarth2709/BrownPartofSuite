import { CanvasTexture, SRGBColorSpace } from 'three'
import { box, group, mat } from '../../kit.js'
import { sheet, signed, tau, turn } from '../../common/forms.js'

// Draw the wraps in millimetres. The baker uses a mean albedo for each
// stock, and the live material adds the printed artwork on the same mesh.
const prints = new Map()
function printed(name, w, h, bakeColor, roughness, draw, metalness = 0) {
  if (prints.has(name)) return prints.get(name)
  const m = mat(0xffffff, { name, roughness, metalness, userData: { bakeColor } }).clone()
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = w * 4
    canvas.height = h * 4
    const c = canvas.getContext('2d')
    c.scale(4, 4)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    draw(c)
    m.map = new CanvasTexture(canvas)
    m.map.name = name
    m.map.colorSpace = SRGBColorSpace
    m.map.anisotropy = 8
  }
  prints.set(name, m)
  return m
}

function type(c, text, x, y, size, width, ink, weight = 700) {
  c.fillStyle = ink
  c.font = weight + ' ' + size + 'px Arial, sans-serif'
  c.fillText(text, x, y, width)
}

function panel(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

function blueWrap(c) {
  const ink = '#202331', white = '#f6f6f3'
  panel(c, white, 0, 0, 260, 120)
  const blue = c.createLinearGradient(0, 0, 0, 120)
  blue.addColorStop(0, '#213d7a')
  blue.addColorStop(.57, '#4268b6')
  blue.addColorStop(1, '#233a78')
  c.fillStyle = blue
  c.beginPath()
  c.moveTo(0, 102)
  c.bezierCurveTo(65, 93, 78, 52, 95, 0)
  c.lineTo(171, 0)
  c.lineTo(171, 120)
  c.lineTo(0, 120)
  c.fill()
  panel(c, blue, 171, 102, 89, 18)
  type(c, 'Dietary', 40, 35, 13, 65, ink)
  type(c, 'Supplement', 40, 46, 10, 68, ink)

  // The reverse panel faces the aisle. Only its heading was readable.
  panel(c, white, 101, 4, 60, 30)
  c.strokeStyle = ink
  c.lineWidth = .45
  c.strokeRect(102, 5, 58, 28)
  type(c, 'Supplement Facts', 131, 10.5, 7.1, 55, ink, 900)
  panel(c, ink, 103, 15, 56, 1.6)
  type(c, 'Dietary Supplement', 131, 23, 4.3, 53, ink, 400)
  panel(c, ink, 103, 29, 56, .6)
  // Four small roundels along the foot, with original water motifs.
  for (const x of [73, 93, 113, 133]) {
    c.fillStyle = white
    c.beginPath()
    c.arc(x, 108, 7.9, 0, tau)
    c.fill()
    c.strokeStyle = '#294782'
    c.lineWidth = .6
    c.beginPath()
    c.arc(x, 108, 6.6, 0, tau)
    c.stroke()
    c.beginPath()
    c.moveTo(x, 103.6)
    c.bezierCurveTo(x + 10, 114, x - 10, 114, x, 103.6)
    c.fillStyle = '#557ab5'
    c.fill()
  }
}

function blackWrap(c) {
  const gold = c.createLinearGradient(0, 0, 0, 110)
  gold.addColorStop(0, '#e0d498')
  gold.addColorStop(.74, '#beac63')
  gold.addColorStop(1, '#9b8035')
  panel(c, '#28262a', 0, 0, 260, 110)
  panel(c, '#38373a', 113, 0, 51, 110)
  panel(c, gold, 0, 81, 260, 26)
  panel(c, '#dac983', 0, 108, 260, .65)
  panel(c, '#b7b08a', 48, 5, 42, 94)
  panel(c, '#a19a7a', 49, 7, 40, 10)
  type(c, 'Powdered', 69, 29, 6.4, 37, '#383630')
  type(c, 'Supplement', 69, 36, 5.8, 37, '#383630')
  panel(c, '#716c59', 51, 43, 36, .6)
  panel(c, '#d9cfac', 119, 83, 35, 21)
  type(c, 'Powdered', 136.5, 91, 5.2, 32, '#302d25')
  type(c, 'Supplement', 136.5, 97, 5.2, 32, '#302d25')
  // Nested arcs on the far side of the sleeve, above the foil stripe.
  c.strokeStyle = gold
  for (const radius of [14, 18, 22]) {
    c.lineWidth = 1.8
    c.beginPath()
    c.arc(212, 32, radius, 3.48, 6.09)
    c.stroke()
  }
  type(c, 'Powdered', 212, 43, 14, 84, '#f0e8c9')
  type(c, 'Supplement', 212, 60, 14, 84, gold)
}

function orangeWrap(c) {
  const blue = c.createLinearGradient(0, 0, 0, 49)
  blue.addColorStop(0, '#294577')
  blue.addColorStop(.48, '#5276a9')
  blue.addColorStop(1, '#ebf0f4')
  panel(c, '#f4f2ec', 0, 0, 196, 72)
  panel(c, blue, 66, 1, 64, 48)
  panel(c, '#ef6727', 66, 50, 64, 10)
  panel(c, '#ed8f4c', 66, 62, 64, .6)
  type(c, 'Supplement', 98, 17, 9.2, 57, '#ffffff')
  c.strokeStyle = '#f1f7ff'
  c.lineWidth = .85
  for (const r of [6, 9, 12]) {
    c.beginPath()
    c.arc(98, 30, r, .22, 2.92)
    c.stroke()
  }
}

// Each profile runs from the underside up. Close the horizontal end
// rings with a fan, leaving the intermediate edges for the adjoining part.
function molded(p, name, m, profile, n, end) {
  const obj = turn(p, m, 0, 0, 0, profile.map(([r, h]) => [r / 1000, h / 1000]), n)
  obj.name = name
  if (!end) return
  const g = obj.geometry, idx = Array.from(g.index.array)
  const a = end > 0 ? (n + 1) * (profile.length - 1) : 0
  for (let i = 1; i < n - 1; i++) {
    if (end > 0) idx.push(a, a + i, a + i + 1)
    else idx.push(a, a + i + 1, a + i)
  }
  g.setIndex(idx)
}

function sleeve(p, m, n, r, y0, y1) {
  // Local -Z faces the room. After B's reflection, +X is reading right.
  sheet(p, m, n, 1, (u, v) => [
    r * Math.sin(tau * u), v ? y1 : y0, r * Math.cos(tau * u), 1 - u, v
  ], 1, 1, true).name = m.name
}

function tub(p, upper) {
  const h = upper ? 142 : 150, n = 36
  const resin = mat('plastic', { color: upper ? 0x242226 : 0xf5f4ef, roughness: .34 })
  const m = upper
    ? printed('Charcoal and gold supplement wrap', 260, 110, 0x696044, .35, blackWrap, .13)
    : printed('Blue wrap with Supplement Facts', 260, 120, 0xb7c3db, .44, blueWrap)
  molded(p, 'Recessed base and standing ring', resin, [
    [28, 1.5], [31, 1.5], [33, 0], [37.5, 0], [40.3, .9], [41.6, 3], [41.7, 5]
  ], n, -1)
  sleeve(p, m, n, .0417, .005, (h - 26) / 1000)
  molded(p, 'Rolled shoulder and neck', resin, [
    [41.7, h - 26], [41.7, h - 24.6], [40.8, h - 22.7], [38, h - 21.3], [38, h - 20]
  ], n)
  const lid = mat('plastic', { color: 0x1b191f, roughness: .23 })
  // A shallow recessed crown on the exposed lid. The lower lid has a
  // flat bearing face to take the upper tub's entire standing ring.
  const crown = upper ? [[37.8, h], [37.2, h - .35], [36.2, h - .35]] : []
  molded(p, 'Black screw lid with rolled skirt', lid, [
    [38, h - 20], [40.8, h - 20], [41.5, h - 19.3], [41.5, h - 17.5],
    [41.1, h - 17], [41.1, h - 1.6], [40.7, h - .5], [39.8, h], [38.8, h], ...crown
  ], n, 1)
  if (upper) {
    const nick = box(p, mat(0xbebbb3, { roughness: .72 }),
      -.022, .14172, .014, .0015, .00023, .0008, .0001, 1)
    nick.name = 'Small scuff on the lid'
    nick.rotation.y = -.48
  }
}

function smallJar(p) {
  const resin = mat('plastic', { color: 0xf3f2ed, roughness: .41 })
  const cap = mat('plastic', { color: 0xf7660a, roughness: .31 })
  const n = 28
  molded(p, 'White jar foot', resin, [
    [20, 1], [23, 1], [25, 0], [28, 0], [30.5, 1.3], [31.2, 3.5], [31.2, 6]
  ], n, -1)
  sleeve(p, printed('Blue and orange supplement label', 196, 72, 0xdad6d5, .48, orangeWrap),
    n, .0312, .006, .078)
  molded(p, 'Rounded white shoulder', resin, [
    [31.2, 78], [31.2, 82], [30.3, 86], [28, 89], [22, 92.5], [21, 94], [21, 97]
  ], n)
  molded(p, 'Orange collar', cap, [[21, 97], [24.6, 97], [25, 97.7], [25, 99]], n)
  // The grip's denser end rings follow the chords of the 28-sided rims.
  const heights = [.099, .0998, .1136, .1143]
  sheet(p, cap, 112, 3, (u, v, i, j) => {
    const r = j === 1 || j === 2 ? .025 + (i % 2) * .00032
      : .025 * Math.cos(Math.PI / n) / Math.cos((i % 4 - 2) * tau / 112)
    return [r * Math.sin(tau * u), heights[j], r * Math.cos(tau * u)]
  }, .157, .0153, true).name = 'Orange lid finger grip'
  molded(p, 'Orange lid crown', cap, [
    [25, 114.3], [24.4, 115.5], [23.5, 116], [22, 116]
  ], n, 1)
}

function skinCare(p) {
  const n = 24
  const frost = mat('plastic', { color: 0xd4d0c8, roughness: .48 })
  const film = mat('plastic', { color: 0xf8f8f4, roughness: .39 })
  molded(p, 'Frosted flip cap and closure seam', frost, [
    [17, .7], [18, .7], [19, 0], [21, 0], [22.8, 1.4], [23, 7.5],
    [22.3, 8], [23, 8.6], [23.4, 23.6], [23, 24.5], [20, 24.5]
  ], n, -1)
  box(p, frost, 0, .009, .0225, .012, .008, .0026, .0007, 1).name = 'Flip cap hinge'
  box(p, frost, 0, .0068, -.0227, .011, .0025, .002, .0008, 1).name = 'Thumb catch'
  const m = printed('La Roche-Posay skin care tube', 152, 120, 0xeeeeeb, .39, c => {
    panel(c, '#f8f8f4', 0, 0, 152, 120)
    panel(c, '#118fd0', 69.5, 9, 13, 17)
    type(c, 'LA ROCHE-POSAY', 76, 31, 6.75, 55, '#34363a', 600)
    panel(c, '#8e9499', 49, 36, 54, .55)
    type(c, 'Skin Care', 68, 72, 6.7, 33, '#525763', 500)
    panel(c, '#86a2b3', 52, 78, 38, .8)
    panel(c, '#94bbd6', 54, 96, 24, 1.4)
  })
  // Round neck to flattened crimp. Project the ink onto the front in
  // physical units so the letters stay straight as the tube widens.
  const rows = [[24.5, 20, 20], [25.4, 20, 20], [27.5, 23.7, 23.7],
    [31, 24.6, 24], [55, 27, 21.5], [85, 31, 15.4], [113, 34, 8],
    [131, 36.3, 3.4], [141, 37, .8]]
  const body = sheet(p, m, n, rows.length - 1, (u, v, i, j) => {
    const [y, rx, rz] = rows[j]
    const a = tau * u, x = rx * Math.sin(a)
    const z = rz * signed(Math.cos(a), 1 - .55 * v ** 4) + 1.8 * v * v
    const s = u < .25 || u > .75 ? 1 - u : .5 + x / 152
    return [x / 1000, y / 1000, z / 1000, s, (y - 24.5) / 120]
  }, 1, 1, true)
  body.name = 'Printed tapered squeeze tube'
  // At the two pinched tips the last strip has no opposing triangles
  // to average against. Use the tangent of the side seam instead.
  const last = (rows.length - 1) * (n + 1)
  const [[y0, x0], [y1, x1]] = rows.slice(-2)
  const slope = (x1 - x0) / (y1 - y0), side = 1 / Math.hypot(1, slope)
  body.geometry.attributes.normal.setXYZ(last + n / 4, side, -slope * side, 0)
  body.geometry.attributes.normal.setXYZ(last + 3 * n / 4, -side, -slope * side, 0)
  box(p, film, 0, .143, .0018, .0745, .0045, .0019, .00045, 1).name = 'Heat seal'
  for (const y of [.142, .1436])
    box(p, frost, 0, y, .0008, .073, .00045, .00032).name = 'Crimp impression'
}

export function stackedPowder(p) {
  const set = group(p, 'Stacked tubs and skin care', 1.878, .655, 2.561)
  tub(group(set, 'Blue dietary supplement tub', 0, 0, 0, -.085), false)
  tub(group(set, 'Black and gold powdered supplement tub', .0008, .150, 0, .08), true)
  smallJar(group(set, 'Orange-cap supplement jar', .001, 0, -.098, .68))
  skinCare(group(set, 'La Roche-Posay squeeze tube', .083, 0, -.008, .36))
  return set
}
