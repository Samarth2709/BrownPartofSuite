import { Float32BufferAttribute, Vector3 } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'
import { L } from '../layout.js'

// Give the folded surface a back and a separately shaded cut edge. The
// profiles specify the low side of each ply, including its contacts at y=0.
function ply(parent, name, finish, nx, nz, thickness, point) {
  const obj = sheet(parent,finish,nx,nz,(_,__,i,j) => {
    const [x,y,z] = point(i,j)
    return [x*.001,y*.001,z*.001]
  })
  obj.name = name
  const g = obj.geometry, {position,normal} = g.attributes
  const n = position.count, stride = nx+1, pos = [], uv = [], idx = [...g.index.array]
  const v = new Vector3(), d = new Vector3(), last = new Vector3()
  for (const side of [1,-1]) {
    for (let k=0; k<n; k++) {
      v.fromBufferAttribute(position,k)
      d.fromBufferAttribute(normal,k).multiplyScalar(thickness*.5)
      v.y += Math.abs(d.y)
      v.addScaledVector(d,side)
      pos.push(v.x,v.y,v.z)
      // Follow the roll, so that the paper grain continues into the curl.
      const s = k%stride ? uv.at(-2)+last.distanceTo(v) : 0
      uv.push(s,-position.getZ(k-k%stride))
      last.copy(v)
    }
  }
  for (let k=0; k<g.index.count; k+=3) idx.push(n+idx[k],n+idx[k+2],n+idx[k+1])
  function rim(a,b) {
    const start = pos.length/3
    const length = v.fromArray(pos,3*a).distanceTo(last.fromArray(pos,3*b))
    for (const k of [a,a+n,b,b+n]) pos.push(pos[k*3],pos[k*3+1],pos[k*3+2])
    uv.push(0,0,0,-thickness,length,0,length,-thickness)
    idx.push(start,start+1,start+2,start+2,start+1,start+3)
  }
  for (let i=0; i<nx; i++) {
    rim(i,i+1)
    rim(n-1-i,n-2-i)
  }
  for (let j=0; j<nz; j++) {
    rim((j+1)*stride,j*stride)
    rim(j*stride+nx,(j+1)*stride+nx)
  }
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.deleteAttribute('normal')
  g.setIndex(idx)
  g.computeVertexNormals()
  return obj
}

// Millimetres from the fold at 2:15. The rolled left edge narrows into
// the high rear tip. A much flatter torn corner trails off to the right.
// z, left, crease, right, roll height, ridge height, lip height, lift
const tissue = [
  [ 37,-12, -7, -3,  3,  2, 1,  3],
  [ 33,-16, -6,  1,  6,  4, 2, .6],
  [ 28,-19, -6,  6,  8,  6, 3,  0],
  [ 22,-22, -4, 12, 11,  8, 2, .4],
  [ 17,-26, -1, 21, 10,  9, 1,  0],
  [ 12,-27,  2, 34, 13,  8, 2, .5],
  [  7,-29,  4, 46, 14,  6, 4,  0],
  [  2,-27,  3, 55, 11,  7, 3, .2],
  [ -3,-26,  0, 52,  9, 10, 1,  0],
  [ -8,-20, -2, 37,  7, 13, 2, .4],
  [-13,-12,  0, 26,  8, 14, 3,  0],
  [-19,-11,  3, 20, 12, 14, 4, .7],
  [-26,-12,  4, 16, 14, 10, 5,  0],
  [-34, -9,  4, 13, 13,  7, 4,  3],
  [-41, -4,  5, 11,  9,  6, 2,  8],
  [-47, -1,  4, 10,  4,  3, 1, 14]
]

function fold(i,j) {
  const [z,left,crease,right,roll,ridge,lip,lift] = tissue[j]
  const w = crease-left, r = right-crease
  const peak = Math.min(.39*r,9+1.5*Math.sin(j))
  const x = i<7 ? left+w*[.48,.29,.105,0,.10,.36,.74][i]
    : crease+[0,.55*peak,peak,peak+.18*r,.72*r,.875*r,r][i-7]
  const height = [.73*roll,roll,.875*roll,.58*roll,.26*roll,0,.24*roll,
    .14*ridge,.66*ridge,ridge,.78*ridge,.15*ridge,0,Math.min(lip,.13*r)][i]
  const ripple = Math.sin(3.9*i+1.7*j)*Math.cos(.8*i-.91*j)
  return [x,lift+height*(1+.065*ripple),z+(i===0 || i===13 ? .45 : .05)*ripple]
}

export function vanityPaper(parent) {
  const p = group(parent,'Loose paper below the sinks',7.9,L.baths.vanity.y,.159)
  const paper = mat('paper',{color:0xf3f2ee,roughness:.96})
  ply(p,'Crumpled tissue',paper,13,tissue.length-1,.00019,fold)

  // A faint fleck west of the large piece, also visible at t269 and t270.
  const fleck = ply(p,'Torn fleck',paper,5,4,.00015,(i,j) => {
    const z = [3.1,1.6,.3,-1.2,-2.8][j]
    const w = [3.5,9,14,10,4][j]
    return [i*w/5-.5*w+z*.38,[.4,0,.2,.47,0,.29][i]+[.65,.2,0,0,.35][j],z]
  })
  fleck.position.set(-.084,0,.012)

  // The small diamond is duller than the tissue, with a flattened centre
  // and two corners curling away from the tile.
  const film = mat('vinyl',{color:0xb6b6b8,roughness:.52,metalness:.09})
  const wrapper = ply(p,'Folded wrapper',film,7,7,.00031,(i,j) => {
    const x = [-17,-15,-11,-4,1,10,15,17][i]
    const z = [22,20,15,6,-3,-14,-20,-22][j]
    const curl = Math.max(0,(x*z-165)/80)
    const ridge = Math.max(0,1-Math.abs(x+.24*z)/12)*Math.max(0,1-Math.abs(z)/21)
    const seal = Math.abs(z)===20 || Math.abs(x)===15
    return [x,curl+ridge*2.1+(seal ? 0 : .42+.37*Math.sin(2*i+3*j)),z]
  })
  wrapper.position.set(.076,0,-.123)
  wrapper.rotation.y = -.66
  return p
}
