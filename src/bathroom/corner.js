import * as T from 'three'
import { block, box, group, mat, mesh } from '../kit.js'
import { disc, pi } from '../common/forms.js'
import { L } from '../layout.js'

const radius = .243, thickness = .014
const levels = [.050, .383, .728]

// Follow the two straight backs and the circular front. The small end
// radii blend tangentially into the front where it meets the tile.
function shelfGeometry() {
  const outline = [], corner = .0035, ease = .0012
  function arc(x,z,r,start,end,steps,joined=false) {
    for (let i=joined ? 1 : 0; i<=steps; i++) {
      const a = start+(end-start)*i/steps
      const nx = Math.cos(a), nz = Math.sin(a)
      outline.push([x+r*nx,z+r*nz,nx,nz])
    }
  }
  const a = Math.asin(corner/(radius-corner)), span = (radius-corner)*Math.cos(a)
  arc(corner,corner,corner,pi,1.5*pi,4)
  arc(span,corner,corner,-pi/2,a,4)
  arc(0,0,radius,a,pi/2-a,40,true)
  arc(corner,span,corner,pi/2-a,pi,4,true)

  // Each face gets a separate planar UV island so the laminate stays
  // flat right to the roll.
  const n = outline.length, pos = [], norm = [], uv = [], index = []
  for (const side of [1,-1]) {
    const y = side>0 ? 0 : -thickness
    const center = pos.length/3, c = radius*.4
    pos.push(c,y,c)
    norm.push(0,side,0)
    uv.push(c,-side*c)
    outline.forEach(([x,z,nx,nz],i) => {
      const u = x-ease*nx, v = z-ease*nz
      pos.push(u,y,v)
      norm.push(0,side,0)
      uv.push(u,-side*v)
      const j = center+1+i, k = center+1+(i+1)%n
      if (side>0) index.push(center,k,j)
      else index.push(center,j,k)
    })
  }

  // Sweep a small roundover at the top and bottom of the edge band.
  // Analytic normals prevent the long vertical face flattening the roll.
  for (let row=0; row<8; row++) {
    const top = row<4, angle = (top ? row : 7-row)*pi/6
    const out = Math.sin(angle), up = (top ? 1 : -1)*Math.cos(angle)
    const inset = ease*(1-out), y = (top ? -ease : ease-thickness)+ease*up
    let distance = 0
    for (let i=0; i<=n; i++) {
      const [x,z,nx,nz] = outline[i%n]
      if (i) distance += Math.hypot(x-outline[i-1][0],z-outline[i-1][1])
      const j = pos.length/3, k = j+n+1
      pos.push(x-inset*nx,y,z-inset*nz)
      norm.push(nx*out,up,nz*out)
      uv.push(distance,-y)
      if (i<n && row<7) index.push(j,j+1,k, k,j+1,k+1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  return g
}

export function corner(parent) {
  const {x0,y,z0} = L.baths.wc
  const unit = group(parent,'WC · three-tier corner shelf',x0+.001,y,z0+.001)
  const white = mat('white',{color:0xf4f4f2,roughness:.49})
  const board = shelfGeometry()
  for (const [i,level] of levels.entries()) {
    mesh(unit,white,board,0,level,0).name = 'Laminate shelf '+(i+1)
    if (!i) continue
    // Narrow wall-side uprights stop short of the eased ends. The two
    // butt joints read as fine seams under the overhang of each shelf.
    const h = level-thickness-levels[i-1], mid = levels[i-1]+h/2
    box(unit,white,.200,mid,.009,.064,h,.013,.0009)
    box(unit,white,.009,mid,.200,.013,h,.064,.0009)
  }
  // The feet are hidden in the footage. Keep them inset under the bottom.
  for (const [x,z] of [[.183,.017],[.017,.183],[.144,.144]])
    disc(unit,white,x,0,z,.012,levels[0]-thickness,16,.014)

  // Single tangent face across the approach, clear of both tiled walls.
  const stop = group(unit,'Rounded shelf clearance',0,0,0,pi/4)
  const height = levels[2], halfWidth = .060, depth = radius-halfWidth
  block(stop,0,height/2,radius-depth/2,2*halfWidth,height,depth)
  return unit
}
