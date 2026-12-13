import { box, group, mat, rod } from '../kit.js'
import { extrude, pi, roundPlan, slab, turn } from '../common/forms.js'

const enamel = mat(0xf5f6f3, {roughness:.18})
const frame = mat('plastic', {color:0xe5e5df, roughness:.37})
const faceZ = .0155

function magnet(p,x,y,r,color) {
  const cap = mat('plastic', {color, roughness:.33})
  // The rolled lip sits just proud of the flat centre.
  rod(p,cap,x,y,faceZ,x,y,faceZ+.0082,r*.8,r*.8,24)
  turn(p,cap,x,y,faceZ,[
    [r*.79,.0012], [r*.94,.0015], [r,.0025], [r,.0065],
    [r*.97,.0078], [r*.90,.00855], [r*.81,.00865], [r*.78,.0081]
  ],24).rotation.x = pi/2
}

// Local +Z faces the room. The return conceals the right edge in the walk.
export function boardReturn(p) {
  const w = .456, h = .546
  const board = group(p,'Dry-erase board',1.60+w/2,1.264+h/2)
  box(board,0xb8b7b1,0,0,.0015,w-.012,h-.012,.003,.001,1)

  // A continuous moulding overlaps the enamel, leaving a shallow reveal.
  const rim = roundPlan(w-.002,h-.002,.012)
  rim.holes.push(roundPlan(w-.018,h-.018,.005))
  extrude(board,frame,rim,0,0,.01125,.017,.001,5).rotation.x = pi/2
  slab(board,enamel,0,0,.00925,w-.017,.0125,h-.017,.005,.00045,4).rotation.x = pi/2

  // The grey disc projects near (247,318) at 1:08.5. The fainter one
  // above and to its left is less certain.
  magnet(board,-.116,.135,.0185,0x999b99)
  magnet(board,-.179,.241,.012,0xdadbd6)
  return board
}
