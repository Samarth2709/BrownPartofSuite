import { Color, Vector2 } from 'three'
import { mat } from '../../kit.js'

// Mean sRGB and peak roughness. The full-height doors darken toward the
// floor in the reference. Leave that gradient to the room lighting.
const boards = [
  [0xdbb58c, .43], // casework
  [0xe4c29e, .38], // pale worktops
  [0xd4ac82, .46], // warmer bed rails
  [0xcda175, .48]  // edge band and plinth
]

// kit maps upright faces in metres: U follows X or Z and V follows Y.
// On a horizontal top U follows X and V follows Z. For a Z-long top
// and matching edge, make the board X-long and turn it about Y.
export function maple(axis = 'y', variant = 0) {
  const vertical = axis === 'y'
  const [color, roughness] = boards[variant] ?? boards[0]
  // Use the existing V-grained veneer and U-grained maple sets as-is.
  // Tint changes batch together without rotated copies of the three maps.
  return mat(vertical ? 'oak' : 'maple', {
    name: vertical ? 'Maple · vertical grain' : 'Maple · long grain',
    color, roughness
  })
}

// Stock, peak roughness, normal gain. The fine plain weave is subdued on
// sheets and more pronounced on canvas. Keep the pile and yarn highlights
// broad even on the darker folds.
const fabrics = {
  cotton: ['cotton', .97, .34],
  fleece: ['terry', 1, 1],
  knit:   ['wool', .99, .72],
  canvas: ['cotton', .94, .68]
}

export function cloth(hex, kind = 'cotton') {
  const [stock, roughness, relief] = fabrics[kind] ?? fabrics.cotton
  const color = typeof hex === 'number' ? hex : new Color(hex).getHex()
  return mat(stock, {
    name: 'Cloth · ' + kind,
    color, roughness, normalScale: new Vector2(relief, relief)
  })
}
