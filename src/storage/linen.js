import { block, box, group, rod } from '../kit.js'
import { slab } from '../common/forms.js'
import { L } from '../layout.js'

// Finished faces in metres. Looking into this closet, the right bay is west.
const west = 4.997, split = 5.497, east = 5.983
const front = 4.982, back = 5.397
const deck = 3.609, top = 4.910, stock = .020
const rightBay = [west+stock, split-.019], leftBay = [split+.019, east-stock]

function panel(p, name, x0, x1, y0, y1, z0, z1, radius = .001, segments = 1) {
  const board = box(p, 'white', (x0+x1)/2, (y0+y1)/2, (z0+z1)/2,
    x1-x0, y1-y0, z1-z0, radius, segments)
  board.name = name
}

function cupboard(parent, floor) {
  const p = group(parent, 'Linen · recessed kick and closed cupboard')
  const sill = floor + .080, ledge = deck - stock - .019
  // The kick returns sit just inside the cheeks, clear of the wall coves.
  panel(p, 'Toe kick', west+.009, east-.009, floor, sill, 5.039, 5.057)
  for (const x of [west+.018, split, east-.018]) {
    panel(p, 'Plinth bearer', x-.009, x+.009, floor, sill, 5.057, back-.009, 0)
  }
  panel(p, 'Bottom', west, east, sill, sill+.019, 5.003, back)
  panel(p, 'Back', west, east, sill+.019, ledge, back-.008, back, 0)
  for (const x of [west+.0095, split, east-.0095]) {
    panel(p, 'Upright', x-.0095, x+.0095, sill+.019, ledge, 5.003, back-.008)
  }
  panel(p, 'Front ledge', west, east, ledge, deck-stock, front+.001, back, .0014, 2)

  // Full overlay doors with a 3 mm meeting gap and a slight alignment offset.
  panel(p, 'West door', west+.001, split-.0015, sill-.001, ledge-.0025,
    front, front+.019, .0016, 2)
  panel(p, 'East door', split+.0015, east-.001, sill-.0006, ledge-.0021,
    front+.0004, front+.0194, .0016, 2)
  for (const x of [west+.020, east-.020]) {
    for (const y of [sill+.095, ledge-.095]) {
      box(p, 'steel', x, y, 5.010, .018, .032, .020)
    }
  }
}

function support(p, x, dir, y, z) {
  // A 5 mm steel shank enters the cheek. Its flat spoon bears on the shelf.
  rod(p, 'steel', x-dir*.006, y-.0041, z, x+dir*.010, y-.0041, z, .0025, .0025, 8)
  slab(p, 'steel', x+dir*.006, y-.00095, z, .010, .0019, .008, .0028, .00025, 2)
}

function bay(parent, name, x0, x1) {
  const p = group(parent, name)
  panel(p, 'Fixed deck', x0, x1, deck-stock, deck, 5.034, back-.008, .0012, 2)
  panel(p, 'Top', x0, x1, top-stock, top, 5.034, back-.008, .0012, 2)
  for (const y of [4.004, 4.294, 4.584]) {
    // Leave fitting clearance at both ends and set the shelf behind the edges.
    panel(p, 'Adjustable shelf', x0+.001, x1-.001, y-stock, y, 5.038, back-.011, .0012, 2)
    for (const z of [5.075, 5.349]) {
      support(p, x0, 1, y-stock, z)
      support(p, x1, -1, y-stock, z)
    }
  }
}

export function linen(parent) {
  const p = group(parent, 'Upper landing · fitted linen cabinet')
  const floor = L.closets.linen.y
  block(p, (west+east)/2, (floor+top)/2, (front+back)/2, east-west, top-floor, back-front)
  cupboard(p, floor)

  // Paired 19 mm gables give the wide centre line visible in t388. The east
  // end has an 8 mm finish panel centred at 5.979 over a 12 mm bearing liner.
  panel(p, 'Upper back', west, east, deck-stock, top, back-.008, back, .0005)
  for (const [a,b] of [[west,rightBay[0]], [rightBay[1],split],
    [split,leftBay[0]], [leftBay[1],5.975], [5.975,east]]) {
    panel(p, 'Upper upright', a, b, deck-stock, top, 5.034, back-.008, .0011, 2)
  }
  bay(p, 'Right · west', ...rightBay)
  bay(p, 'Left · east', ...leftBay)
  return p
}
