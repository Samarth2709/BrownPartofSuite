import { Shape } from 'three'
import { box, group, mat } from '../../kit.js'
import { extrude, sheet, slab } from '../../common/forms.js'

// Two edges of a folded strip, sampled along the bend. Close the cut edges
// separately so the thickness catches light without rounding the creases.
function strip(p, material, rows, thickness, name) {
  const n = rows.length - 1
  function point(i, v, h) {
    const [a,b,c, d,e,f] = rows[i]
    const x = a + (d-a)*v, z = c + (f-c)*v
    return [x, b + (e-b)*v + thickness*h, z, x, -z]
  }
  sheet(p, material, n, 4, (u,v,i) => point(i,v,1)).name = name
  sheet(p, material, n, 4, (u,v,i) => point(i,1-v,0))
  for (const side of [0,1]) {
    sheet(p, material, n, 1, (u,h,i) => {
      const [x,y,z] = point(side ? n-i : i,side,h)
      return [x,y,z,x-z,y]
    })
    sheet(p, material, 4, 1, (v,h) => {
      const [x,y,z] = point(side*n,side ? v : 1-v,h)
      return [x,y,z,x-z,y]
    })
  }
}

function envelope(p) {
  const g = group(p, 'White envelope with red lining', .052, 0, .103, .038)
  const white = mat('paper', { color: 0xf7f5ef })
  const red = mat('paper', { color: 0xe62b3e, roughness: .67 })
  // The long bed-side edge and the wall end rest on solid enamel, spanning
  // the recessed controls. The cut end exposes a wedge of the liner.
  const outline = new Shape()
  outline.moveTo(-.109,-.021)
  outline.lineTo(.109,-.021)
  outline.lineTo(.109,.021)
  outline.lineTo(-.083,.021)
  outline.lineTo(-.104,-.003)
  outline.closePath()
  extrude(g, white, outline, 0,.00034,0,.00068,0,1)
  extrude(g, red, outline, 0,.00079,0,.00022,0,1)
  strip(g, white, [
    [-.106,.0018,.0208, -.064,.0115,-.0190],
    [-.098,.0012,.0208, -.059,.0073,-.0198],
    [-.083,.0009,.0208, -.049,.0035,-.0199],
    [-.058,.0009,.0208, -.030,.0013,-.0203],
    [-.020,.0009,.0208,  .004,.0009,-.0207],
    [ .047,.0009,.0208,  .055,.0009,-.0207],
    [ .082,.0009,.0208,  .083,.0015,-.0181],
    [ .098,.0009,.0208,  .096,.0029,-.0167],
    [ .109,.0017,.0208,  .108,.0041,-.0189]
  ], .00035, 'Lifted paper flap')
}

function redCase(p) {
  const g = group(p, 'Red card holder with black clip', .034, 0, -.059, -.19)
  const graphite = mat('blackMetal', { color: 0x26242b, roughness: .33 })
  const red = mat('plastic', { color: 0xb42033, roughness: .39 })
  slab(g, graphite, 0,.0025,0,.054,.005,.087,.004,.0007,3)
  slab(g, 0xdcd7c9, 0,.0056,0,.053,.0012,.085,.003,.0002,2)
  slab(g, 0x481d29, 0,.0071,0,.0535,.0018,.086,.003,.0003,2)
  slab(g, red, 0,.0095,0,.054,.003,.087,.004,.0006,3)
  slab(g, mat('brass', { color: 0xc6ad80, metalness: .52 }),
    0,.0112,.030,.011,.0004,.008,.0016,.0001,2)
  // The dark taper is visible from both the window and desk approaches.
  const profile = [
    [.016,.0118,.007], [.012,.011,.0075], [.004,.0114,.008],
    [-.014,.0123,.011], [-.029,.012,.018], [-.039,.011,.023],
    [-.042,.011,.022]
  ]
  strip(g, graphite, profile.map(([z,y,w]) => [w,y,z,-w,y,z]),
    .0016, 'Tapered spring clip')
}

function grayCase(p) {
  const g = group(p, 'Small ribbed gray case', -.095, 0, -.019, .45)
  const rim = mat('plastic', { color: 0xdad9d4, roughness: .24 })
  const body = mat('plastic', { color: 0xb9b9b6, roughness: .34 })
  const inset = mat('plastic', { color: 0xa3a29f, roughness: .37 })
  slab(g, rim, 0,.002,0,.087,.004,.059,.003,.0008,2)
  slab(g, body, 0,.0075,0,.085,.007,.057,.002,.0007,2)
  slab(g, rim, 0,.012,0,.087,.002,.059,.003,.0004,2)
  slab(g, inset, 0,.014,0,.084,.002,.056,.002,.0004,2)
  slab(g, body, 0,.020,0,.085,.010,.057,.002,.0008,2)
  slab(g, rim, 0,.026,0,.087,.002,.059,.003,.0004,2)
  // Keep only the visible divisions and lengthwise channels under the lid.
  for (let i = 0; i < 4; ++i) {
    const z = (i-1.5)*.013
    box(g, body, -.012,.0276,z,.052,.0012,.011,.00045,1)
    box(g, inset, -.012,.0285,z,.048,.0006,.006,.00025,1)
    for (const x of [.022,.034])
      box(g, body, x,.0276,z,.010,.0012,.010,.00045,1)
  }
  const frost = mat('plastic', { color: 0xe3e5e3, roughness: .27,
    transparent: true, opacity: .32, depthWrite: false })
  slab(g, frost, 0,.0288,0,.087,.0036,.059,.003,.0008,3).name = 'Frosted cover'
}

export function slips(p) {
  const items = group(p, 'Loose items on the radiator', 4.670, .794, 1.200)
  envelope(items)
  redCase(items)
  grayCase(items)
  return items
}
