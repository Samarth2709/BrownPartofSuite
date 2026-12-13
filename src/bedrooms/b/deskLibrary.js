import { CanvasTexture, Shape, SRGBColorSpace } from 'three'
import { box, group, mat, pipe, rod } from '../../kit.js'
import { extrude, sheet, slab, tau } from '../../common/forms.js'

const title = 'BREAKING THE RING'
const spine = [6, 6, 132, 936], jacket = [150, 6, 350, 525]
const pad = [150, 550, 310, 410], strip = [470, 550, 38, 410]
const turns = 20
let atlas

// One sheet of original artwork. The narrow spine has twice the linear
// resolution of the cover so the condensed capitals survive minification.
function artwork() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const c = canvas.getContext('2d')
  c.fillStyle = '#cebd9e'
  c.fillRect(0, 0, 512, 1024)
  function capitals(text, x, y, width, size) {
    c.save()
    c.translate(x, y)
    c.font = '900 ' + size + 'px "Arial Black", Arial, sans-serif'
    c.scale(width / c.measureText(text).width, 1)
    c.fillStyle = c.strokeStyle = '#241e1a'
    c.lineWidth = size * .028
    c.lineJoin = 'round'
    c.fillText(text, 0, 0)
    c.strokeText(text, 0, 0)
    c.restore()
  }
  c.save()
  c.translate(41, 219)
  c.rotate(Math.PI / 2)
  capitals(title, 0, 0, 562, 114)
  c.restore()
  c.fillStyle = '#795944'
  for (const y of [194, 201, 797]) c.fillRect(41, y, 80, 4)
  c.fillStyle = '#e7d8b8'
  for (const x of [10, 131]) c.fillRect(x, 16, 2, 915)
  capitals('BREAKING', 185, 101, 287, 100)
  capitals('THE RING', 185, 183, 287, 100)
  for (let i = 0; i < 7; i++) {
    c.beginPath()
    c.arc(328, 350, 36 + 16*i, -.53 + i*.05, tau - .92 + i*.05)
    c.lineWidth = i === 4 ? 13 : 7
    c.strokeStyle = i === 4 ? '#994332' : '#433531'
    c.stroke()
  }
  c.fillStyle = '#ad7944'
  c.fillRect(144, 544, 322, 423)
  c.fillStyle = '#573924'
  c.textAlign = 'center'
  c.font = 'bold 24px Georgia, serif'
  c.fillText('Notebook', 305, 734)
  c.fillRect(215, 748, 180, 2)
  for (let i = 0; i < turns; i++) {
    c.beginPath()
    c.arc(156 + (i + .12)*298/turns, 560, 3.25, 0, tau)
    c.fill()
  }
  // Keep only the alternating colour fields on the narrow folded insert.
  c.fillStyle = '#23232f'
  c.fillRect(466, 544, 46, 423)
  for (let i = 0; i < 8; i++) {
    c.save()
    c.translate(489, 575 + 51*i)
    c.fillStyle = i < 5 ? '#42485b' : '#b8e0ea'
    c.fillRect(-16, -22, 32, 44)
    c.strokeStyle = i < 5 ? '#75585a' : '#bc5261'
    c.lineWidth = 5
    c.beginPath()
    c.arc(-9, 5, 16, -1.6, 1.2)
    c.stroke()
    c.restore()
  }
  const map = new CanvasTexture(canvas)
  map.name = 'Desk shelf · book, pad and folded insert'
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

function printed(name, color) {
  const m = mat(color, { name, roughness: .64 })
  if (typeof document !== 'undefined' && !m.map) {
    m.map = atlas ??= artwork()
    m.color.setHex(0xffffff)
  }
  return m
}

function wrap(obj, [x, y, w, h], coords) {
  // kit boxes share geometry with other objects. Keep their metric UVs intact.
  obj.geometry = obj.geometry.clone()
  const { position: pos, uv } = obj.geometry.attributes
  for (let i = 0; i < pos.count; i++) {
    const [u, v] = coords(pos.getX(i), pos.getY(i), pos.getZ(i))
    uv.setXY(i, (x + u*w)/512, 1 - (y + v*h)/1024)
  }
}

function books(p) {
  const pale = group(p, 'Ivory paperback', .072, 0, .001, -.012)
  const ivory = mat('paper', { color: 0xf1ecdf })
  const edge = mat('paper', { color: 0xe1d6bd })
  box(pale, edge, 0, .1095, -.0006, .042, .218, .151, .0006, 1)
  for (const side of [-1, 1])
    box(pale, ivory, side*.0214, .1095, 0, .0008, .219, .154, .0003, 1)
  box(pale, ivory, 0, .1095, .0768, .0436, .219, .0028, .00135)
  for (const y of [.077, .099])
    box(pale, 0xa39a84, 0, y, .0783, .041, .00085, .00022)
  box(pale, 0xa39a84, 0, .088, .0783, .004, .004, .00022).rotation.z = Math.PI/4

  const book = group(p, 'Breaking the Ring · hardcover', .030, 0, .014)
  const h = .236, half = .0165
  const cloth = mat('paper', { color: 0xcebd9e, roughness: .64 })
  box(book, edge, 0, h/2, -.0006, .029, h-.005, .148, .0007, 1)
  for (const side of [-1, 1]) {
    const board = box(book, side === 1 ? cloth : printed('Ring jacket', 0xb9a88b),
      side*.0155, h/2, -.0015, .002, h, .153, .00048)
    // In mirrored B, the front board faces -X. Its right edge is at -Z.
    if (side === -1) wrap(board, jacket, (x,y,z) => [.5-z/.153, .5-y/h])
    box(book, 0x694734, side*.0143, h/2, .074, .0006, h-.001, .002)
  }
  // Curved binding with a recessed headband between the jacket and pages.
  const s = new Shape()
  s.moveTo(-half, -.075)
  s.quadraticCurveTo(0, -.081, half, -.075)
  s.lineTo(half, -.0737)
  s.quadraticCurveTo(0, -.0797, -half, -.0737)
  s.closePath()
  const binding = extrude(book, printed('Tan printed spine', 0xbba98a), s, 0, h/2, 0, h, 0, 10)
  binding.name = title
  // +Z faces the aisle, where increasing X is the reader's left.
  wrap(binding, spine, (x,y) => [.5-x/(2*half), .5-y/h])
  for (const y of [.0023, h-.0023])
    rod(book, 0x684739, -.014, y, .074, .014, y, .074, .0009, .0009, 8)
}

function notebook(p) {
  const lean = .078, h = .225, d = .172, radius = .0074
  const g = group(p, 'Ochre top spiral notebook', .005, .005*Math.sin(lean), .016)
  g.rotation.z = lean
  box(g, 'paper', 0, h/2, 0, .0084, h-.0006, d-.0005, .00035, 1)
  box(g, 'cardboard', -.0046, h/2, 0, .0008, h, d)
  const cover = box(g, printed('Notebook', 0xad7944), .0046, h/2, 0, .0008, h, d)
  wrap(cover, pad, (x,y,z) => [.5+z/d, .5-y/h])
  // A continuous coated wire passes through each punch and ends in the block.
  sheet(g, mat(0xeeeae5, { roughness: .35, metalness: .27 }), 6, turns*12, (u,v) => {
    const a = tau*(v*turns-.25), r = radius + .00052*Math.cos(tau*u)
    return [r*Math.cos(a), h+.001+r*Math.sin(a), (v-.5)*.165-.00052*Math.sin(tau*u)]
  }, .0033, .94, true).name = 'White wire spiral'
}

function papers(p) {
  const g = group(p, 'Folded papers in a brown folder', -.043, 0, -.062)
  // Cross-section from the foot on the shelf, around the dogleg and up
  // the fanned ends. The leaves curl farther inwards toward the cover.
  function bundle(start, end, depth, color) {
    const profile = t => [
      [.021+.014*t, 0], [-.028+.014*t, .055], [-.032+.014*t, .061],
      [-.035+.014*t, .070], [-.0355+.014*t, .079], [-.031+.015*t, .141],
      [-.026+.017*t, .188], [-.025+.020*t, .198-.008*t]
    ]
    const section = new Shape()
    for (const [i, [x,y]] of [...profile(start), ...profile(end).reverse()].entries())
      if (i === 0) section.moveTo(x,y)
      else section.lineTo(x,y)
    section.closePath()
    const stack = extrude(g, mat('paper', {color}), section, 0, 0, 0, depth, 0)
    stack.rotation.x = Math.PI/2
  }
  bundle(0, .08, .232, 0x56322b)
  bundle(.08, .42, .229, 0xe0d6bd)
  bundle(.42, .56, .226, 0xf0ead9)
  bundle(.56, .91, .230, 0xe9e2cf)
  bundle(.91, 1, .233, 0x654336)

  // The back flap folds under the stack. Its upper lip curls over to
  // meet the leaning pad, short of the exposed white edge of the sheets.
  const brown = mat('paper', {color: 0x56322b})
  box(g, brown, -.006, .0005, -.026, .054, .001, .170)
  const lip = new Shape()
  lip.moveTo(-.008, .180)
  lip.quadraticCurveTo(.019, .203, .02865, .182)
  lip.quadraticCurveTo(.028, .155, .013, .162)
  lip.quadraticCurveTo(.027, .157, .0277, .182)
  lip.quadraticCurveTo(.019, .201, -.008, .179)
  lip.closePath()
  extrude(g, brown, lip, 0,0,-.016, .170,0,8).rotation.x = Math.PI/2
}

function clip(p) {
  const clip = group(p, 'Black foldback clip', -.061, 0, .031, -Math.PI/2+.11)
  const body = new Shape()
  body.moveTo(.013, 0)
  body.lineTo(-.014, 0)
  body.lineTo(-.014, .018)
  body.lineTo(.013, .003)
  body.lineTo(.013, .0024)
  body.lineTo(-.0134, .017)
  body.lineTo(-.0134, .0006)
  body.lineTo(.013, .0006)
  body.closePath()
  extrude(clip, 'blackMetal', body, 0, 0, 0, .029, 0).rotation.x = Math.PI/2
  for (const upper of [false, true]) {
    const y = upper ? .00385 : .00128
    rod(clip, 'blackMetal', .013,y,-.0145, .013,y,.0145, .00128,.00128,10)
    const loop = [[0,-15],[5,-13],[14,-6],[21,-7],[27,-5],[29,0],
      [27,5],[21,7],[14,6],[5,13],[0,15]]
    pipe(clip, 'steel', loop.map(([x,z]) =>
      [.013+x*(upper ? .00065 : .001), y+x*(upper ? .00076 : 0), z*.001]),
      .00087, 22, 6)
  }
}

function darkCase(p) {
  const g = group(p, 'Deep green pocket case', -.119, 0, .006, -.006)
  const shell = mat('plastic', { color: 0x193535, roughness: .32 })
  for (const side of [-1, 1])
    slab(g, shell, side*.0039, .089, 0, .178,.007,.188,.012,.0018,4).rotation.z = Math.PI/2
  slab(g, 'rubber', 0,.089,0, .176,.0008,.186,.011,0,4).rotation.z = Math.PI/2
  rod(g, 'steel', 0,.089,.093, 0,.089,.0945, .00185,.00165,10)

  const insert = group(p, 'Patterned folded card', -.096, 0, .069)
  const fold = new Shape()
  const line = [[-.051,.112],[-.047,.035],[-.044,.012],[-.039,.004],[-.028,0],
    [.004,0],[.032,.002],[.052,.006]]
  fold.moveTo(...line[0])
  for (const [z,y] of line.slice(1)) fold.lineTo(z,y)
  for (const [z,y] of line.reverse()) fold.lineTo(z+.0007,y+.0007)
  fold.closePath()
  const card = extrude(insert, printed('Geometric colour strip', 0x606177), fold, 0,0,0, .026,0)
  wrap(card, strip, (z,x,y) => [.5+x/.026, (.164+z-y)/.216])
  card.rotation.set(Math.PI/2, 0, Math.PI/2)
}

export function deskLibrary(p) {
  const g = group(p, 'Upper desk shelf reading materials', 2.845, .420, .500)
  books(g)
  notebook(g)
  papers(g)
  clip(g)
  darkCase(g)
  return g
}
