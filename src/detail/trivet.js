import * as T from 'three'
import {group, mat, mesh, rod, uv} from '../kit.js'
import {slab} from '../common/forms.js'

const rake = .48

// Keep the outline at the cut dimensions. Only the face retreats at the
// chamfer, so the mitre and the pale edge strips meet along their full length.
function timber(g, name, finish, outline, depth, bevel, angle=0) {
  const geo = new T.ExtrudeGeometry(outline, {
    depth:depth-2*bevel, bevelThickness:bevel, bevelSize:bevel,
    bevelOffset:-bevel, bevelSegments:2, curveSegments:4
  })
  geo.translate(0,0,bevel-depth/2)
  // Rotate only the UV projection to align the grain. Both halves of the
  // mitre keep exactly the same vertex coordinates on their mating faces.
  const stock = angle ? geo.clone().rotateZ(-angle) : geo
  geo.setAttribute('uv',uv(stock,.34+angle*.41,.18).attributes.uv)
  mesh(g,finish,geo).name = name
}

export function trivet(p,f) {
  const g = group(p,'A-shaped trivet',f.rangeX-.122,1.882,f.wall+.187,-.1)
  const edging = mat('oak',{color:0xead2a8,roughness:.44})
  const peg = mat('oak',{color:0xab7748,roughness:.56})
  const sole = mat('cork',{color:0xa77b52})
  const bottom = .0022, top = .173, heel = .0865
  const crown = heel-rake*(top-bottom)

  for(const s of [-1,1]) {
    const angle = s*Math.atan(rake)
    const oak = mat('oak',{color:s>0 ? 0xd4ae75 : 0xd9b47d,roughness:.51})
    const leg = new T.Shape()
    leg.moveTo(0,top)
    leg.lineTo(s*crown,top)
    leg.lineTo(s*heel,bottom)
    leg.lineTo(s*.027,bottom)
    leg.quadraticCurveTo(s*.023,bottom,s*.0225,.0065)
    leg.lineTo(s*.0145,.068)
    leg.quadraticCurveTo(s*.014,.072,s*.012,.076)
    leg.lineTo(s*.002,.098)
    leg.quadraticCurveTo(0,.102,0,.106)
    leg.closePath()
    timber(g,'Mitred oak leg',oak,leg,.048,.0016,angle)

    const rim = new T.Shape()
    rim.moveTo(s*crown,top)
    rim.lineTo(s*heel,bottom)
    rim.quadraticCurveTo(s*.096,bottom,s*.092,.0105)
    rim.lineTo(s*.016,.165)
    rim.quadraticCurveTo(s*.012,top,s*crown,top)
    timber(g,'Pale hardwood edging',edging,rim,.047,.0011,angle)

    slab(g,sole,s*.055,bottom/2,0,.053,bottom,.039,.005,.00045,3).name = 'Cork foot'
    rod(g,peg,s*.028,.056,-.0245,s*.028,.056,.0245,.0035,.0035,12).name = 'Through dowel'
  }

  // The recessed crosspiece extends under both dowels. Leave the small
  // tapered opening above it and the broad, square-ended notch below.
  const bar = new T.Shape()
  bar.moveTo(-.034,.042)
  bar.lineTo(.034,.042)
  bar.lineTo(.034,.071)
  bar.lineTo(-.034,.071)
  bar.closePath()
  timber(g,'Inset crosspiece',mat('maple',{color:0xdab57e,roughness:.5}),bar,.044,.0015)
  return g
}
