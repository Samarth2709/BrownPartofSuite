import { DoubleSide, Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { seeded, sheet } from '../common/forms.js'
import { levels } from '../layout.js'

// Section from the floor around the turned edge and into the short pile.
// Inset, height (mm) and relative tint. The underside is against the deck.
const edge = [
  [0,0,.60], [.34,1.8,.68], [1,3.15,.83], [2.4,3.85,.94],
  [4.7,3.96,.93], [6.1,3.46,.76], [8,4.12,1]
]
const radius = edge.at(-1)[0]

function stations(span, count) {
  const lip = edge.map(([inset]) => inset)
  const step = (span-2*radius)/count
  const face = Array.from({length:count-1}, (_,i) => radius+(i+1)*step)
  return [...lip, ...face, ...lip.map(d => span-d).reverse()]
}

// The small grey scrap between the rack foot and the canvas shoe. The
// silhouette persists through the turn at 11 s. Keep the folds low.
function scrap(p) {
  const g = group(p,'Grey scrap',5.09,0,.624,.32)
  // Each transverse section runs from one ragged edge over a pinched fold.
  const rows = [
    [-19,-11, 2, 9, 1,2,0],
    [-13,-21, 0,19, 0,4,1],
    [ -4,-24,-5,22, 2,7,0],
    [  3,-19,-2,25, 0,5,2],
    [ 12,-20, 4,17, 1,3,0],
    [ 18, -8, 7,12, 3,1,2]
  ]
  const grey = mat('cotton',{color:0x88868a,side:DoubleSide})
  sheet(g,grey,4,rows.length-1,(_,__,i,j) => {
    const [station,a,b,c,l,h,r] = rows[j]
    const x = station+1.6*Math.sin(i*4+j)
    const z = [a,(a+b)/2,b,b+3,c][i]
    const y = [l,.35*h+.4,h,.38*h,r][i]
    return [x*.001,y*.001,z*.001,z*.001,x*.001]
  }).name = 'Crumpled edge'
}

export function entryMat(parent) {
  const g = group(parent,'Entry · charcoal mat',0,levels.entry,0)
  // The film cuts off the long run. Fit the short edge beside the sneaker
  // and keep the back edge clear of the west jamb as it enters the opening.
  const p = group(g,'Bound mat',5.175,0,.510,6*Math.PI/180)
  const length = 680, width = 326
  const xs = stations(length,28), zs = stations(width,14)
  const nx = xs.length-1, nz = zs.length-1
  const rand = seeded(1075), colors = []
  const charcoal = mat('wool',{color:0x1d1d20,roughness:.97,vertexColors:true})
  const top = sheet(p,charcoal,nx,nz,(_,__,i,j) => {
    const k = Math.min(i,j,nx-i,nz-j,edge.length-1)
    const [,height,tint] = edge[k]
    let x = xs[i], z = zs[j]
    // Round the four corners concentrically through the entire binding.
    const dx = x-Math.max(radius,Math.min(x,length-radius))
    const dz = z-Math.max(radius,Math.min(z,width-radius))
    if (dx && dz) {
      const scale = Math.max(Math.abs(dx),Math.abs(dz))/Math.hypot(dx,dz)
      x += dx*(scale-1)
      z += dz*(scale-1)
    }
    const nap = Math.sin(.047*x+.016*z)*Math.cos(.035*z-.009*x)
    const wear = Math.exp(-(((x-124)/72)**2+((z-233)/47)**2))
    const tone = tint*(1+.074*nap+.17*(rand()-.5)+.19*wear)
    colors.push(tone,tone,tone)
    const y = height*(1+.031*nap-.047*wear)
    return [x*.001,y*.001,-z*.001,x*.001,z*.001]
  })
  // Run each corner diagonal up the roll. The default sheet diagonal on
  // these two corners would leave a sliver coplanar with the floor.
  for (let k=0; k<edge.length-1; k++) {
    for (const [i,j] of [[k,k],[nx-1-k,nz-1-k]]) {
      const a = j*(nx+1)+i, b = a+nx+1
      top.geometry.index.array.set([a,a+1,b+1,a,b+1,b],6*(j*nx+i))
    }
  }
  top.geometry.computeVertexNormals()
  top.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  top.name = 'Worn charcoal pile and turned binding'
  scrap(g)
  return g
}
