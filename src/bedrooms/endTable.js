import * as T from 'three'
import { block, box, group, mat, rod } from '../kit.js'
import { disc, pi, seeded, sheet, slab, turn } from '../common/forms.js'

const top = .612

// The cap sets the footprint. The shelf, drawer and pull all stop shy of
// its edge on the aisle side (+X). The lower joinery is estimated.
function cabinet(p) {
  const wood = mat('walnut', {color:0x453632, roughness:.44})
  const edge = mat('walnut', {color:0x382c29, roughness:.39})
  const cap = slab(p, wood, 0,top-.011,0, .288,.022,.392, .009,.0018,4)
  cap.material = [mat('walnut', {color:0x54453c, roughness:.39}), edge]
  cap.name = 'Eased dark veneer'
  for (const z of [-.177,.177]) {
    for (const x of [-.114,.108]) disc(p,'rubber',x,0,z,.007,.006,10,.008)
    box(p,wood,-.003,.298,z, .264,.584,.016, .0017,2)
  }
  box(p,edge,-.1305,.328,0, .009,.524,.338, .001,1)
  box(p,wood,0,.075,0, .252,.018,.338, .0018,2)
  box(p,wood,0,.441,0, .252,.016,.338, .0014,2)

  const drawer = group(p,'Inset drawer',0,.5195,0)
  box(drawer,0x211b1a,-.0115,0,0, .229,.141,.338)
  box(drawer,wood,.111,0,0, .016,.134,.331, .0022,2)
  const metal = mat('steel', {color:0x9c9387, roughness:.31})
  rod(drawer,'blackMetal',.119,0,0,.121,0,0,.014,.013,16)
  turn(drawer,metal,.121,0,0,[
    [.010,0], [.009,.002], [.005,.003], [.005,.011],
    [.013,.015], [.014,.017], [.014,.019], [.012,.020], [0,.021]
  ],16).rotation.z = -pi/2
  block(p,0,top/2,0,.288,top,.392)
}

function uprightBox(p) {
  const g = group(p,'Ivory paper box',.005,top,-.079,-.067)
  const stock = mat('paper', {color:0xfaf9f2, roughness:.69})
  const seam = mat('paper', {color:0xcac4b8})
  box(g, seam, 0,.0015,0, .124,.003,.177, .0007,1)
  box(g, stock, 0,.093,0, .127,.180,.180, .0014,2)
  // Folded paper return, with a fine shadow line under the slip lid.
  box(g, stock, .06383,.092,-.082, .00066,.176,.013, .0002,1)
  box(g, seam, 0,.1835,0, .126,.001,.179)
  box(g, stock, 0,.1955,0, .130,.023,.183, .0013,2)
}

// Two small ink prints in one sheet. A low red sun, layered hills and
// rubbed-through paper replace all lettering and figurative cover art.
let prints
function jackets() {
  if (prints) return prints
  const w = 192, h = 304, data = new Uint8Array(2*w*h*4)
  const rand = seeded(1775)
  for (let j=0; j<h; j++) for (let i=0; i<w*2; i++) {
    const u = (i%w+.5)/w, v = (j+.5)/h
    const grain = rand()-.5
    const d = Math.min(u,1-u,v*1.6,(1-v)*1.6)
    let ink
    if (i<w) {
      ink = v<.12 ? 0x80bb99 : 0x307b78
      if (Math.abs(v-.085)<.006 || Math.abs(v-.94)<.008) ink = 0xe4d5a6
    } else {
      ink = v>.716 ? 0x302624 : 0xdda35e
      const sun = Math.hypot((u-.53)*.63, v-.573)
      if (sun<.216) ink = 0xe4593e
      if (Math.abs(sun-.229)<.004) ink = 0xf4d3a1
      const ridge = .37 + .088*Math.sin(6*u) + .034*Math.cos(17*u) + grain*.018
      if (v<ridge+.11) ink = 0x985434
      if (v<ridge) ink = 0x56322a
      if (v<.23+.063*Math.sin(11*u+3)) ink = 0x2f2720
      if (Math.abs(v-.819)<.004 || Math.abs(v-.85)<.002) ink = 0xd2b479
    }
    const wear = .004 + .016*rand()**3 + .005*Math.sin(107*v+3*u)
    if (d<wear || (Math.abs(u-.042)<.004 && grain>.14)) ink = 0xe9d7b2
    const shade = Math.round(18*grain)
    data.set([(ink>>16)+shade, (ink>>8&255)+shade, (ink&255)+shade, 255], 4*(i+2*w*j))
  }
  const map = new T.DataTexture(data,2*w,h)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.repeat.set(1/.26,1/.20)
  map.needsUpdate = true
  // Linear-light averages of the left and right halves for the GI bake.
  prints = [0x578b80,0x945b41].map(bakeColor =>
    mat('paper',{map, color:0xffffff, roughness:.56, userData:{bakeColor}}))
  return prints
}

function book(p, upper, w, h, length) {
  const cover = mat('paper',{color:upper ? 0x382823 : 0x246564, roughness:.51})
  const board = upper ? .0009 : .0017
  box(p,cover,0,board/2,0,w,board,length,.00038,1)
  box(p,cover,-w/2+.001,h/2,0,.005,h-.0004,length-.0005,.002,2)

  // Slightly uneven signatures in the exposed fore-edge.
  const leaves = (h-2*board)/8
  for (let i=0; i<8; i++) {
    const tint = [0xdcc7a1,0xead8b6,0xdfcdaa,0xe4d3b3][i%4]
    const cut = .004+.00048*Math.sin(5*i)
    box(p,mat('paper',{color:tint}),.001,board+(i+.5)*leaves,0,
      w-cut,leaves,length-cut,.00023,1)
  }

  // Crease at the spine and a dog-eared corner on the upper paperback.
  // Both sides and the cut edges follow the same bend.
  const xs = [0,.026,.042,.061,.72,.86,.94,1], zs = [0,.057,.12,.19,1]
  function point(i,j,dy) {
    const u = xs[i], v = zs[j]
    const curl = upper ? .005*Math.max(0,(u-.72)/.28-v/.19)**2 : 0
    const fold = i===2 && dy===0 ? -.00042 : 0
    return [(u-.5)*w,h+dy+curl+fold,(.5-v)*length, .13*(+upper+u),.20*v]
  }
  const nx = xs.length-1, nz = zs.length-1
  sheet(p,jackets()[+upper],nx,nz,(u,v,i,j)=>point(i,j,0)).name = 'Worn jacket'
  sheet(p,cover,nx,nz,(u,v,i,j)=>point(nx-i,j,-board))
  for (const side of [0,1]) {
    sheet(p,cover,nx,1,(u,v,i)=>point(side ? nx-i : i,side*nz,(v-1)*board).slice(0,3),w,board)
    sheet(p,cover,nz,1,(u,v,j)=>point(side*nx,side ? j : nz-j,(v-1)*board).slice(0,3),length,board)
  }
}

export function endTable(parent,id) {
  if (id !== 'C') return
  const p = group(parent,'Bedside table · C',.332,0,1.258)
  cabinet(p)
  uprightBox(p)
  book(group(p,'Sea green hardback',.018,top,.104,pi/2-.038),false,.139,.025,.219)
  book(group(p,'Paperback',.004,top+.025,.113,pi/2+.064),true,.120,.022,.190)
  return p
}
