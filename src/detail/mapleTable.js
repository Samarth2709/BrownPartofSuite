import { BufferGeometry, Float32BufferAttribute } from 'three'
import { block, box, group, mat, mesh, rod } from '../kit.js'
import { disc, pi, sheet } from '../common/forms.js'
import { surfaces } from '../materials/surfaces.js'

const thickness = .034, post = .061, glide = .008, overlap = .0003
const [grainLength, grainWidth] = surfaces.maple
const { sin, cos, hypot } = Math

// The edge is more polished at the seats, with a few small rubs through the
// amber finish. Locations are fractions along each straight, starting at +X.
const rubs = [
  [[.31, .071, .46], [.68, .010, .95], [.73, .058, .45]],
  [[.39, .067, .62], [.71, .012, .8]],
  [[.23, .061, .42], [.43, .009, .76], [.73, .081, .58]],
  [[.21, .008, .81], [.46, .085, .7], [.72, .048, .32]]
]

function outline(w, d) {
  const radius = .031, a = w/2-radius, b = d/2-radius
  const points = []
  function add(x, z, nx, nz, wear) {
    const last = points.at(-1)
    const u = last ? last.u + hypot(x-last.x, z-last.z) : 0
    points.push({x, z, nx, nz, wear, u})
  }
  for (let k=0; k<4; k++) {
    const cx = k<2 ? a : -a, cz = k===0 || k===3 ? b : -b
    for (let i=0; i<=8; i++) {
      const angle = (k+i/8)*pi/2, nx = sin(angle), nz = cos(angle)
      add(cx+radius*nx, cz+radius*nz, nx, nz, .46*sin(pi*i/8))
    }
    const {x, z, nx, nz} = points.at(-1)
    for (const [at, width, amount] of rubs[k]) {
      for (const sign of [-1, 0, 1]) {
        const along = 2*(k%2 ? a : b)*at + sign*width
        add(x+nz*along, z-nx*along, nx, nz, sign ? 0 : amount)
      }
    }
  }
  const first = points[0]
  add(first.x, first.z, first.nx, first.nz, first.wear)
  return points
}

// Keep the broad face planar and separate from the tightly sampled edge so
// the lightmap can resolve shadows from the objects resting on it.
function face(p, path, y, inset, up) {
  const pos = [0, y, 0], uv = [.23, grainWidth/2], index = []
  const count = path.length-1
  for (let i=0; i<count; i++) {
    const q = path[i], x = q.x-inset*q.nx, z = q.z-inset*q.nz
    pos.push(x, y, z)
    uv.push(.23+z, grainWidth/2+up*x)
    const a = i+1, b = (i+1)%count+1
    if (up>0) index.push(0, a, b)
    else index.push(0, b, a)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const finish = up>0 ? {color:0xdab786, roughness:.205} : {color:0xd6aa72, roughness:.48}
  const panel=mesh(p, mat('maple', finish), geometry)
  panel.name = up>0 ? 'Satin maple face' : 'Maple underside'
  if(up>0){
    panel.userData.glossField=[.035,.177]
    panel.userData.clearFinish=.98
  }
}

function tabletop(p, w, d, h) {
  const path = outline(w, d)
  // Close the band on a full repeat, including the tangent-space relief.
  const perimeter = path.at(-1).u
  const scale = Math.round(perimeter/grainLength)*grainLength/perimeter
  // Inset, drop, normal angle and finish tone. The top roll is a little
  // wider than the underside. The upright band stays straight between them.
  const profile = [
    [.0025, thickness, -pi/2, .79], [.00125, thickness-.000335, -pi/3, .81],
    [.000335, thickness-.00125, -pi/6, .84], [0, thickness-.0025, 0, .86],
    [0, .008, 0, .89], [0, .004, 0, .9], [.000304, .002469, pi/8, .93],
    [.001172, .001172, pi/4, .96], [.002469, .000304, 3*pi/8, .99], [.004, 0, pi/2, 1]
  ]
  face(p, path, h, profile.at(-1)[0], 1)
  face(p, path, h-thickness, profile[0][0], -1)
  const lengths = [.24], normals = [], colors = []
  for (let j=1; j<profile.length; j++) {
    const [x, y] = profile[j], [u, v] = profile[j-1]
    lengths.push(lengths[j-1]+hypot(x-u,y-v))
  }
  const finish = mat('maple', {color:0xdcb786, roughness:.26, vertexColors:true})
  const rim = sheet(p, finish, path.length-1, profile.length-1, (u,v,i,j) => {
    const {x, z, nx, nz, wear, u:distance} = path[i]
    const [inset, drop, angle, tone] = profile[j]
    const rub = wear*Math.max(0, 1-Math.abs(drop-.003)/.003)
    const offset = inset+.00026*rub
    normals.push(nx*cos(angle), sin(angle), nz*cos(angle))
    colors.push(tone+.04*rub, tone**1.5+.085*rub, tone**2+.15*rub)
    return [x-offset*nx, h-drop, z-offset*nz, distance*scale, lengths[j]]
  })
  rim.geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  rim.geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  rim.name = 'Worn maple edge band'
}

// Mill every member along local Y, then turn the aprons into position.
// Swap the metre UVs on a private copy so maple fibres follow the member
// on all four long faces without changing the kit's cached boxes.
function timber(p, name, finish, x, y, z, w, length, d, bevel, phase) {
  const part = box(p, finish, x, y, z, w, length, d, bevel, 2)
  part.name = name
  part.geometry = part.geometry.clone()
  // Center the cut within one of the five boards in the maple texture.
  const uv = part.geometry.attributes.uv, center = (.5+Math.floor(phase*5))*grainWidth/5
  for (let i=0; i<uv.count; i++) uv.setXY(i, uv.getY(i)+phase, center-uv.getX(i))
  return part
}

// The outer faces are clean. The recessed corner plates and hanger bolts
// are inferred, tucked behind the aprons with local +Z facing inward.
function corner(p, x, z, h) {
  const yaw = Math.atan2(-Math.sign(x), -Math.sign(z))
  const mount = group(p, 'Inside corner brace', x, h-.079, z, yaw)
  const zinc = mat('steel', {color:0x989590, roughness:.46})
  box(mount, zinc, 0, 0, .084, .161, .053, .0024, .00055, 1)
  rod(mount, zinc, 0, 0, .04, 0, 0, .097, .0038, .0038, 8)
  rod(mount, 'steel', 0, 0, .0851, 0, 0, .0867, .011, .0105, 12)
  rod(mount, zinc, 0, 0, .0866, 0, 0, .0935, .0078, .0078, 6)
}

export function mapleTable(g, f) {
  const {w, d, h} = f, r = w/2-.063, b = d/2-.063
  block(g, 0, h/2, 0, w, h, d)
  const p = group(g, 'Maple dining table')
  tabletop(p, w, d, h)
  const legs = mat('maple', {color:0xc9955b, roughness:.42})
  const rails = mat('maple', {color:0xd4a36a, roughness:.44})
  const underside = h-thickness, bottom = h-.122
  const apron = underside-bottom+overlap, y = bottom+apron/2
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = s*r, z = t*b
      timber(p, 'Square maple leg', legs, x, (underside+glide)/2, z,
        post, underside-glide+2*overlap, post, .0035, .5+.34*s+.11*t)
      disc(p, 'rubber', x, 0, z, .019, .0055, 12, .022)
      disc(p, 'steel', x, .0054, z, .021, glide-.0054, 12, .020)
      corner(p, x, z, h)
    }
    // Recess the apron faces 6.5 mm from the outsides of the posts.
    timber(p, 'End apron', rails, 0, y, s*(b+.01),
      apron, 2*r-post+2*overlap, .028, .002, .54+s*.23).rotation.z = -pi/2
    timber(p, 'Side apron', rails, s*(r+.01), y, 0,
      .028, 2*b-post+2*overlap, apron, .002, .37+s*.24).rotation.x = pi/2
  }
  return p
}
