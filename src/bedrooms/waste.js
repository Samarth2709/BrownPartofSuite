import { DoubleSide, Shape, ShapeGeometry, Vector2 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, group, mat, mesh } from '../kit.js'
import { pi, sheet } from '../common/forms.js'

const floor = .007

function lengths(path) {
  const distances = [0]
  for (let j=1; j<path.length; j++) {
    const [x,y] = path[j]
    distances.push(distances[j-1] + Math.hypot(x-path[j-1][0], y-path[j-1][1]))
  }
  return distances
}

// Follow the metal from the recessed underside, around the standing seam
// and the turned-down lip, then back down the inside to the pressed floor.
function basket(p, a, b, h, slim) {
  const finish = mat('blackMetal', { color:0x1e2125, roughness:.385 })
  const taper = slim ? .020 : .026
  const foot = (y, offset) => [y, taper + offset, .019 - offset]
  const lip = (drop, inset) => [h - drop, inset, .033 - inset]
  const profile = [
    foot(.003,.010), foot(.003,.008), foot(.0006,.0065),
    foot(0,.005), foot(0,.003), foot(.001,.001), foot(.003,0), foot(.009,0),
    lip(.015,.0103), lip(.007,.010), lip(.0045,.0085), lip(.0035,.005),
    lip(.0045,.003), lip(.0105,.0025), lip(.0115,.0015), lip(.011,.0004),
    lip(.010,0), lip(.005,0), lip(.0025,.0007), lip(.0007,.0025),
    lip(0,.005), lip(0,.008), lip(.001,.011), lip(.003,.012), lip(.007,.0125),
    foot(.012,.0025), foot(.009,.0035), foot(.0075,.006), foot(floor,.010)
  ]
  const steps = slim ? 4 : 7
  const n = 4 * (steps + 1)
  function ring([y, inset, r]) {
    const row = []
    for (let k=0; k<4; k++) {
      const x = (k<2 ? 1 : -1) * (a - inset - r)
      const z = (k===0 || k===3 ? 1 : -1) * (b - inset - r)
      for (let i=0; i<=steps; i++) {
        const angle = (k + i/steps) * pi/2
        row.push([x + r*Math.sin(angle), y, z + r*Math.cos(angle)])
      }
    }
    return row
  }

  // Keep the paint scale continuous around the flats and the folded edge.
  const rows = profile.map(ring)
  const rim = ring(lip(0,0)).map(([x,,z]) => [x,z])
  const around = lengths([...rim,rim[0]]), up = lengths(profile)
  sheet(p, finish, n, rows.length-1, (u,v,i,j) =>
    [...rows[j][i%n], around[i], up[j]], 1, 1, true).name = 'Tapered steel with rolled lip'

  for (const sign of [-1,1]) {
    const row = sign>0 ? rows.at(-1) : rows[0]
    const plan = new Shape(row.map(([x,,z]) => new Vector2(x,-sign*z)))
    const panel = new ShapeGeometry(plan).rotateX(-sign*pi/2)
    mesh(p, finish, panel, 0, row[0][1], 0).name = sign>0 ? 'Inside floor' : 'Recessed base'
  }
}

// Folded sheets stand on two creases apiece. Curl the free edges and
// skew the ridges across the paper without lifting the contact lines.
function scraps(parent, slim) {
  const p = group(parent, 'Folded scraps', 0, floor, 0, slim ? pi : 0)
  function fold(color, z, width, path) {
    const paper = mat('paper', { color, side:DoubleSide })
    const along = lengths(path)
    const scrap = sheet(p, paper, slim ? 5 : 9, path.length-1, (u,v,i,j) => {
      const [x,y] = path[j], t = 2*u-1
      const wave = Math.sin(5*t + 13*v + z*40)
      const curl = t*t*t + .32*wave
      return [x*(slim ? .72 : 1) + .004*curl, y*(1 + .09*curl + .085*t*Math.cos(7*v)),
        z + width*t/2 + .003*Math.sin(8*v), u*width, along[j]]
    })
    scrap.geometry = toCreasedNormals(scrap.geometry, .85)
    scrap.name = 'Creased paper'
  }
  fold(0xe8e3d7, -.057, .082, [
    [-.060,.047],[-.065,.009],[-.060,0],[-.049,.004],[-.035,.083],
    [-.028,.088],[-.024,.086],[.004,.003],[.010,0],[.016,.031]
  ])
  fold(0x98adba, .050, .089, [
    [-.046,.083],[-.064,.027],[-.062,0],[-.055,.003],[-.038,.040],
    [-.033,.042],[-.009,.002],[-.002,0],[.018,.054],[.012,.068]
  ])
  if (!slim) fold(0xb0946d, -.012, .142, [
    [.033,.096],[.037,.012],[.040,0],[.046,.003],[.055,.023],
    [.060,.001],[.064,0],[.071,.058],[.066,.121],[.058,.115],[.054,.091]
  ])
}

export function waste(parent, id) {
  if (id !== 'D' && id !== 'C') return
  // In C only the narrow strip beyond the desk carpet (X=4.482) is bare.
  const slim = id === 'C'
  const [x,z,a,b,h] = slim ? [4.581,1.530,.091,.141,.652] : [4.206,.803,.120,.153,.376]
  const p = group(parent, 'Open wastebasket · '+id, x, 0, z)
  basket(p, a, b, h, slim)
  scraps(p, slim)
  block(p, 0, h/2, 0, 2*a, h, 2*b)
  return p
}
