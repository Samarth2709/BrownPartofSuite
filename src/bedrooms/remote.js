import * as T from 'three'
import { ball, box, group, mat, mesh, uv } from '../kit.js'
import { disc, sheet, slab } from '../common/forms.js'

// Rounded sections in mm. Each station gives axial distance, edge inset
// and optional tint. The inset follows the corner radii into the split line.
function mould(p, finish, width, depth, left, right, steps, color, stations) {
  const xyz = [], rgb = [], normals = [], indices = []
  const n = 4 * (steps + 1)
  const end = stations.length - 1
  const slope = stations.slice(1).map(([y, d], j) =>
    Math.atan2(d - stations[j][1], y - stations[j][0]))
  for (let j = 0; j <= end; j++) {
    const [y, inset, tint = color] = stations[j]
    const c = new T.Color(tint)
    const a = j === 0 ? -Math.PI/2 : j === end ? Math.PI/2 : (slope[j-1] + slope[j])/2
    for (let i = 0; i < n; i++) {
      const q = Math.floor(i / (steps + 1))
      const angle = (q + (i % (steps + 1))/steps) * Math.PI/2
      const dx = Math.sin(angle), dz = Math.cos(angle)
      const r = q < 2 ? right : left
      const cx = (width/2 - r) * (q < 2 ? 1 : -1)
      const cz = (depth/2 - r) * (q === 0 || q === 3 ? 1 : -1)
      xyz.push((cx + dx*(r-inset))*.001, y*.001, (cz + dz*(r-inset))*.001)
      normals.push(dx*Math.cos(a), Math.sin(a), dz*Math.cos(a))
      rgb.push(c.r, c.g, c.b)
      const k = j*n + i, next = j*n + (i+1)%n
      if (j) indices.push(k-n, next-n, k, k, next-n, next)
      if (j === 0) indices.push((end+1)*n, next, k)
      if (j === end) indices.push((end+1)*n+1, k, next)
    }
  }
  for (const j of [0, end]) {
    xyz.push(0, stations[j][0]*.001, 0)
    normals.push(0, j ? 1 : -1, 0)
    rgb.push(...new T.Color(stations[j][2] ?? color).toArray())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  return mesh(p, finish, uv(g))
}

function handset(p) {
  const shell = mat(0xffffff, {vertexColors:true, roughness:.41})
  const split = 0x0d0e11
  mould(p, shell, 89, 37, 17.9, 10, 5, 0x27282a, [
    [0, 6.1], [.4, 3.8], [1.65, 2], [4.3, .55], [6.4, .12],
    [6.85, .18], [7.03, .62, split], [7.54, .62, split],
    [7.74, .09], [8.1, 0], [10.4, .17], [11.6, .75], [12.25, 1.9], [12.4, 3]
  ]).name = 'Satin remote housing'
  ball(p, mat('smoke', {color:0x23191f}), -.0439, .0081, 0, .0016, .0022, .0054, 10)
  disc(p, 'screen', -.038, .01231, 0, .00085, .00017, 10)

  // The dark rubber skirt rolls up into the rounded edge of each key.
  const rubber = mat(0xffffff, {vertexColors:true, roughness:.68})
  const ink = mat(0xd7d6cf, {roughness:.58})
  function key(x, z, power = false) {
    const k = group(p, power ? 'Power' : 'Silicone key', x, .0124, z)
    mould(k, rubber, 12.2, 11.8, 5.7, 5.7, 3, power ? 0x93918e : 0x78797a, [
      [-.1, .42, split], [.22, .08, split], [.34, .74, 0x373739],
      [1.45, .97], [1.93, 1.34], [2.08, 1.98]
    ])
    return k
  }
  function mark(k, outline) {
    const shape = new T.Shape(outline.map(([x,z]) => new T.Vector2(x*.001, -z*.001)))
    mesh(k, ink, new T.ShapeGeometry(shape), 0, .00213).rotation.x = -Math.PI/2
  }
  function arc(k, start, length) {
    sheet(k, ink, 16, 1, (u,v) => {
      const a = start + length*u, r = .00235 - .00062*v
      return [-r*Math.cos(a), .00213, r*Math.sin(a)]
    }, .012, .00062)
  }
  const power = key(-.0308, 0, true)
  arc(power, .57, 2*Math.PI - 1.14)
  mark(power, [[-3,-.35],[-.4,-.35],[-.4,.35],[-3,.35]])
  for (const side of [-1, 1]) {
    const z = side*.00775
    const speed = key(-.013, z)
    const d = .36, w = 2.3
    mark(speed, side < 0 ? [[-d,-w],[d,-w],[d,w],[-d,w]] :
      [[-d,-w],[d,-w],[d,-d],[w,-d],[w,d],[d,d],[d,w],[-d,w],[-d,d],[-w,d],[-w,-d],[-d,-d]])
    const arrow = key(.0065, z)
    mark(arrow, [[-2.46,-.68*side],[-2,-1.23*side],[0,.52*side],
      [2,-1.23*side],[2.46,-.68*side],[0,1.52*side]])
  }
  const timer = key(.026, -.00775)
  arc(timer, 0, 2*Math.PI)
  mark(timer, [[-1.46,-.27],[.14,-.27],[.96,.87],[.5,1.18],[-.14,.27],[-1.46,.27]])
  const fan = key(.026, .00775)
  for (let i = 0; i < 3; i++) {
    const a = i*2*Math.PI/3
    disc(fan, ink, .00147*Math.cos(a), .00206, .00147*Math.sin(a), .00108, .00005, 8)
  }
}

function earbuds(p) {
  // Rest on the broad back. Sweep towards the lid so its reveal continues
  // around both shoulders, with pale hard plastic visible inside the sleeve.
  const lilac = mat(0xffffff, {vertexColors:true, roughness:.31})
  const rim = 0xf5eaf6, slot = 0x745f80
  const body = mould(p, lilac, 39, 22, 10.5, 10.5, 6, 0xd1b5db, [
    [-23, 8.4], [-22.7, 5.6], [-21.5, 3.25], [-19.6, 1.54],
    [-17, .49], [-10, 0], [7.1, 0], [8.07, .18], [8.45, .85, rim],
    [9.18, .85, rim], [9.38, 1.36, slot], [9.84, 1.36, slot],
    [10.02, .85, rim], [10.5, .85, rim], [10.95, .22], [11.65, .07],
    [15.1, .29], [18.6, 1.09], [21, 2.92], [22.55, 5.35], [23, 8.2]
  ])
  body.name = 'Lavender charging case and lid'
  body.rotation.x = Math.PI/2
  body.position.y = .011
  disc(p, mat('smoke', {color:0x706075}), 0, .02184, .0034, .00084, .00027, 12)
  const port = group(p, 'Charging socket', 0, .011, -.023)
  port.rotation.x = -Math.PI/2
  slab(port, 'aluminum', 0, 0, 0, .009, .00032, .0036, .0017, 0, 3)
  slab(port, 'black', 0, .00016, 0, .0081, .00019, .00284, .00135, 0, 3)
  box(port, 'steel', 0, .00024, 0, .0053, .00011, .00052)
}

export function remote(parent, id) {
  if (id !== 'D') return
  const p = group(parent, 'Bedside electronics · D', 0, .655, 0)
  handset(group(p, 'Black remote', .595, 0, 1.215, .244))
  earbuds(group(p, 'Earbud case', .519, 0, 1.230, .626))
  return p
}
