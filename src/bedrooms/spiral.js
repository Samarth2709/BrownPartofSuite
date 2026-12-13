import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { group, mat, mesh, uv } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

// Inferred desk items. Omit a placement to leave that desk bare.
const placements = {
  A: [3.046, .379, -.083, 0x354961],
  E: [3.093, .356, -.121, 0xb99062]
}

// Notebook-local dimensions in mm. The wire starts and ends inside a punch.
const turns = 24, pitch = 9.5, wire = .54, radius = 6.5
const center = radius + wire, half = 3.7

function binding(p) {
  const steel = mat('blackMetal',{color:0x25272a,roughness:.33,metalness:.49})
  const slope = pitch/(tau*radius), scale = 1/Math.hypot(1,slope)
  const normals = []
  // Sweep in the plane normal to the helix. Use the radial normals directly
  // so the enamel highlight stays smooth with four vertices per section.
  const coil = sheet(p,steel,4,turns*12,(u,v)=>{
    const a = tau*turns*v, b = tau*u
    const x = Math.cos(a), y = Math.sin(a), c = Math.cos(b), s = Math.sin(b)*scale
    const nx = c*x - s*slope*y, ny = c*y + s*slope*x, nz = -s
    normals.push(nx,ny,nz)
    return [(-95.5+radius*x+wire*nx)*.001, (center+radius*y+wire*ny)*.001,
      ((v-.5)*turns*pitch+wire*nz)*.001]
  },tau*wire*.001,turns*tau*radius*.001/scale)
  // The two sheared ends have planar normals and their own UVs.
  const g = coil.geometry, {position,uv} = g.attributes
  const xyz = [...position.array], tex = [...uv.array], index = [...g.index.array]
  for (const sign of [-1,1]) {
    const start = sign<0 ? 0 : position.count-5, n = xyz.length/3
    for (let j=0; j<4; j++) {
      const i = start+(4+sign*j)%4
      xyz.push(position.getX(i),position.getY(i),position.getZ(i))
      normals.push(0,sign*scale,sign*slope*scale)
      tex.push(position.getX(i),-sign*position.getZ(i))
    }
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('normal',new Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new Float32BufferAttribute(tex,2))
  g.setIndex(index)
  coil.name = 'Black enamel spiral'
}

function notebook(p, color, kraft) {
  const cover = new Color(color), rubbed = new Color(kraft ? 0xd6b589 : 0x67778a)
  const paper = new Color(0xeeeae0), rule = new Color(0xb6bcbf)
  const core = new Color(0x57504a)
  const xyz = [], rgb = [], index = []
  function polygon(...points) {
    const i = xyz.length/3
    for (const [x,y,z,tint] of points) {
      xyz.push(.001*x,.001*y,.001*z)
      rgb.push(tint.r,tint.g,tint.b)
    }
    for (let j=2; j<points.length; j++) index.push(i,i+j-1,i+j)
  }

  // The spine rides on the coil. The rest settles flat on the worktop.
  function base(x) {
    if (x <= -82) return center-half
    if (x < -62) return .86+(-62-x)*(center-half-.86)/20
    return .86*Math.max(0,(-36-x)/26)
  }
  const xs = [-95,-91.7,-87.9,-84,-83,-82,-62,-36,75,76,84,94,95]
  const zs = [122.5,121.5,113.5,103.5,102.5,-121.5,-122.5]
  const thick = 2*half, card = .55
  function point(x,z,h,tint,inset=0,folded=h>=thick-card) {
    const corner = x===95 && Math.abs(z)===122.5
    const dx = corner ? .38 : 0
    const lift = kraft && folded ? Math.max(0,x+z-197.5)*.105 : 0
    return [(x-dx)*(1-inset/95),base(x)+h+lift,
      (z-Math.sign(z)*dx)*(1-inset/122.5),tint]
  }
  function face(x,z,h) {
    const edge = x===95 || (x>-84 && Math.abs(z)===122.5)
    const crease = kraft && h===thick && x+z===197.5
    const wear = crease ? .48 : edge ? .21+.08*Math.cos(.38*x+.19*z) : x===-83 ? .09 : 0
    return point(x,z,h,cover.clone().lerp(rubbed,wear))
  }
  function panel(left,right,front,back) {
    const corners = [[left,front],[right,front],[right,back],[left,back]]
    polygon(...corners.map(([x,z])=>face(x,z,thick)))
    polygon(...corners.reverse().map(([x,z])=>face(x,z,0)))
  }

  // Cut through both covers and the paper in one pass. The dark inner
  // walls leave a small clearance around each sloping turn.
  const left = xs[1], right = xs[2]
  panel(-95,left,122.5,-122.5)
  let last = 122.5
  for (let i=0; i<=turns; i++) {
    const z = (turns/2-i)*pitch, front = z+2, back = z-2
    panel(left,right,last,front)
    const rim = [[left,front],[right,front],[right,back],[left,back]]
    for (let j=0; j<4; j++) {
      const a = rim[j], b = rim[(j+1)%4]
      polygon(point(...a,0,core),point(...a,thick,core),point(...b,thick,core),point(...b,0,core))
    }
    last = back
  }
  panel(left,right,last,-122.5)
  panel(right,-84,122.5,-122.5)
  for (let i=3; i<xs.length-1; i++) for (let j=0; j<zs.length-1; j++)
    panel(xs[i],xs[i+1],zs[j],zs[j+1])

  // Keep the edges of the covers crisp. The faint blue-grey rules recur
  // between slightly uneven groups of leaves along the cut faces.
  function edges(across,depth,rows) {
    const loop = []
    for (const side of [1,-1]) {
      const xx = side>0 ? across : [...across].reverse()
      const zz = side>0 ? depth : [...depth].reverse()
      for (const x of xx.slice(0,-1)) loop.push([x,zz[0]])
      for (const z of zz.slice(0,-1)) loop.push([xx.at(-1),z])
    }
    for (let i=0; i<loop.length; i++) {
      const a = loop[i], b = loop[(i+1)%loop.length]
      for (let j=1; j<rows.length; j++) {
        const lo = rows[j-1], hi = rows[j]
        polygon(point(...a,...lo),point(...b,...lo),point(...b,...hi),point(...a,...hi))
      }
    }
  }
  const cut = cover.clone().lerp(rubbed,.32)
  edges(xs,zs,[[0,cut],[card,cut],[card,cover,.78]])
  edges(xs,zs,[[thick-card,cover,.78],[thick-card,cut],[thick,cut]])
  edges([-95,-82,-62,-36,94,95],[122.5,121.5,-121.5,-122.5],[
    [card,paper,.78],[1.29,paper,.71],[1.46,rule,.85],[1.65,paper,.78],
    [2.7,paper,.72],[2.88,rule,.83],[3.1,paper,.76],[4.22,paper,.74],
    [4.4,rule,.86],[4.6,paper,.8],[5.64,paper,.74],[5.82,rule,.85],
    [6.04,paper,.76],[thick-card,paper,.78,false]
  ])
  if (kraft) {
    // The grid diagonals follow x+z=197.5. Only the cover bends here,
    // revealing a sliver of the flat first page under the raised corner.
    const tip = [[75,122.5],[94,122.5],[95,122.5],[95,121.5],[95,102.5]]
    polygon(...tip.map(q=>point(...q,thick-card,paper,.78,false)))
    polygon(...tip.reverse().map(q=>point(...q,thick-card,cover,.78)))
  }
  const g = new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new Float32BufferAttribute(rgb,3))
  g.setIndex(index)
  const stock = mat('paper',{color:0xffffff,vertexColors:true,roughness:kraft ? .87 : .71})
  mesh(p,stock,uv(g)).name = kraft ? 'Creased kraft cover and pages' : 'Worn navy cover and pages'
}

export function spiral(parent,id) {
  if (!Object.hasOwn(placements,id)) return
  const [x,z,yaw,color] = placements[id]
  const p = group(parent,'Spiral notebook · '+id,x,.748,z,yaw)
  // E's room transform mirrors X. Keep the binding on the sitter's left.
  if (id==='E') p.scale.x = -1
  notebook(p,color,id==='E')
  binding(p)
  return p
}
