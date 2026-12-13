import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { turn } from '../common/forms.js'

const sides = 32

// The recessed centre of the stamp is flat. Give it a radial fan and planar
// UVs so there is neither a pinhole nor a collapsed row of quads at the axis.
function closeStamp(obj, underside) {
  const g = obj.geometry, { position, normal, uv } = g.attributes
  const index = [...g.index.array], center = position.count
  const ring = underside ? 0 : center - sides - 1
  const sign = underside ? -1 : 1
  // Keep the bevel normals at the inside edge of the embossing. Only the
  // new vertices belonging to the central disc face straight up or down.
  const p = [...position.array, 0, position.getY(ring), 0]
  const n = [...normal.array, 0, sign, 0], t = [...uv.array, 0, 0]
  for (let i = 0; i < sides; i++) {
    const x = position.getX(ring+i), z = position.getZ(ring+i)
    p.push(x, position.getY(ring), z)
    n.push(0, sign, 0)
    t.push(x, -sign*z)
    const a = center+1+i, b = center+1+(i+1)%sides
    if (underside) index.push(center, b, a)
    else index.push(center, a, b)
  }
  g.setAttribute('position', new Float32BufferAttribute(p,3))
  g.setAttribute('normal', new Float32BufferAttribute(n,3))
  g.setAttribute('uv', new Float32BufferAttribute(t,2))
  g.setIndex(index)
}

export function cup(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Red picnic cup · D',3.804,.748,.557)
  // Sections are [radius, height] in mm, traced from the underside up
  // the outside, around the rolled edge and back down the white lining.
  function skin(name, finish, rows) {
    const obj = turn(p,finish,0,0,0,rows.map(([r,h]) => [r*.001,h*.001]),sides)
    // Close the UV cut exactly, including at the junctions with the bead.
    const pos = obj.geometry.attributes.position
    for (let i = sides; i < pos.count; i += sides+1) pos.setX(i,0)
    obj.name = name
    return obj
  }
  const red = mat('plastic',{color:0xd41432,roughness:.27})
  const white = mat('plastic',{color:0xfff2ee,roughness:.32})
  const pearl = mat(0xfff8f3,{roughness:.21,transparent:true,opacity:.89,depthWrite:false})
  const outside = [45.3,112.8], inside = [44.8,112.8]
  const shell = [
    [16.8,1.8],[18,2.18],[19.2,1.8],[26.1,1.8],[27.8,0],[29.6,0],
    [30.35,.76],[31.1,6],[32.075,7]
  ]
  // Two grip beads between the lower and upper stacking shoulders.
  for (const h of [20,48,54,98]) {
    const r = 31.2 + h/8
    shell.push([r,h],[r+.69,h+.55],[r+.82,h+1.6],[r+.27,h+2.16])
  }
  shell.push(outside)
  closeStamp(skin('Tapered ribbed shell and standing ring',red,shell),true)

  skin('Translucent rolled bead',pearl,[
    outside,[46.35,112.38],[47.35,112.64],[47.94,113.57],[47.86,114.74],
    [47.16,115.59],[46.25,115.86],[45.34,115.46],[44.93,114.75],inside
  ])
  closeStamp(skin('Inner lip and embossed floor',white,[
    inside,[44.58,111.6],[44.33,110.1],[31.6,7.25],[30.66,6.25],
    [29.94,1.22],[29.25,.55],[28,.55],[26.34,2.35],
    [19.2,2.35],[18,2.73],[16.8,2.35]
  ]),false)
  return p
}
