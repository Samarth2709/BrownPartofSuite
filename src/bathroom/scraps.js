import { DoubleSide, Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'
import { L } from '../layout.js'

const paper = mat(0xf5f4ef, { roughness:.97, side:DoubleSide, vertexColors:true })

// Sections in mm, ordered from +Z to -Z. The torn margin turns back over
// itself, then settles on the tile on either side of a travelling crease.
function scrap(p, name, x, z, yaw, sections) {
  const colors = []
  const strip = sheet(p, paper, 8, 2*(sections.length-1), (u,v,i,j) => {
    const row = sections[j>>1]
    const [depth,left,right,curl,ridge,lip,lift] = j%2
      ? row.map((n,k) => (n+sections[(j+1)>>1][k])/2) : row
    const w = right-left, r = Math.min(.64*curl,.14*w)
    const fold = .53+.09*Math.sin(6*v+yaw)
    const dx = [1.25*r,.48*r,0,.24*r,1.36*r,w*fold,w*(fold+.10),w*.84,w][i]
    const h = [.84*curl,curl,.69*curl,.23*curl,0,ridge,.72*ridge,0,lip][i]
    // Short, uneven fibres break up both long tears and the two free ends.
    const fibre = Math.sin(17*i+23*j+yaw)*Math.cos(3*i+5*j)
    const tear = (i===0 || i===8) ? Math.min(.42,.09*w)*fibre : 0
    const end = (j===0 || v===1) ? .045*w*fibre : 0
    const shade = i===3 || i===4 ? .88 : i===7 ? .94 : 1
    const tone = shade+.025*fibre
    colors.push(tone,tone,tone)
    return [(left+dx+tear)*.001,(h+lift)*.001,(depth+end)*.001]
  }, .016, .024)
  strip.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  strip.name = name
  strip.position.set(x,0,z)
  strip.rotation.y = yaw
}

export function scraps(p) {
  const g = group(p,'WC · torn tissue',0,L.baths.wc.y,0)
  // At 2:06 the broad, blunt end is under the dispenser. Its opposite
  // corner trails off into a single narrow point.
  scrap(g,'Tapered scrap',9.537,1.053,0,[
    [ 15.2, -1.6,  9.6, 2.1, 1.4,  .8, 1.6],
    [ 13.3, -3.8, 10.1, 3.5, 1.2,  .5,  .4],
    [  8.9, -5.1, 10.3, 4.2,  .8,  .3,   0],
    [  4.6, -6.3,  9.9, 3.6, 1.6,  .7, .16],
    [  1.7, -7.5,  6.8, 2.4, 2.3, 1.1,   0],
    [ -1.3, -8.3,  1.8, 1.4, 1.8,  .4, .17],
    [ -4.5, -9.4, -3.5, 1.1, 1.1,  .2,   0],
    [ -7.1,-10.6, -7.7,  .8,  .4,  .6,  .3],
    [ -8.2,-11.2, -9.6,  .4,  .2,  .5, 1.1]
  ])
  // A shorter cupped piece with an open notch along the inside bend.
  scrap(g,'Cupped scrap',9.458,.940,-2.11,[
    [ 11.4,  3.4,  5.6,  .5,  .3,  .7, 1.2],
    [  9.2, -1.5,  6.2, 1.1,  .5, 1.6,  .5],
    [  6.0, -5.1,  6.1, 1.4,  .7, 2.8,   0],
    [  3.1, -6.7,  4.9, 2.1,  .6, 2.4, .12],
    [   .1, -7.1,  3.6, 2.7, 1.3, 1.2,   0],
    [ -3.1, -5.7,  3.8, 3.1, 1.7,  .4,  .2],
    [ -7.2, -3.1,  4.1, 2.4,  .8,  .3,   0],
    [-10.4,  -.8,  3.9, 1.5,  .4,  .8,  .6],
    [-12.2,   .7,  2.9,  .6,  .2,  .7, 1.8]
  ])
  return g
}
