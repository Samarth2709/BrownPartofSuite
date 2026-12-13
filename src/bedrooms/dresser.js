import {block, box, group, mat, rod} from '../kit.js'
import {disc, pi, sheet, signed, slab, tau} from '../common/forms.js'

const front = 2.181, top = .658, underside = .633, foot = .024

// Half of the bowed grip, measured outwards from its centre. Each station
// sets X, projection from the drawer, bend angle, half thickness and half height.
const grip = [
  [0,    .0230,  0, .0030, .0074],
  [.020, .0227,  2, .0030, .0073],
  [.034, .0220,  5, .0031, .0070],
  [.041, .0210, 14, .0033, .0068],
  [.045, .0194, 30, .0036, .0066],
  [.048, .0168, 52, .0039, .0065],
  [.050, .0130, 73, .0041, .0065],
  [.051, .0080, 84, .0043, .0066],
  [.0513,.0040, 88, .0047, .0069],
  [.0514,.0022, 90, .0053, .0075],
  [.0514,.0012, 90, .0056, .0078]
]

function pull(p, detailed) {
  const half = detailed ? grip : [grip[0], grip[2], grip[4], grip[6], [.0514,0,90,.0056,.0078]]
  const path = half.slice(1).reverse().map(([x,d,a,r,h]) => [-x,d,-a,r,h]).concat(half)
  const distance = [0]
  for (let i=1; i<path.length; i++) {
    const [x,d] = path[i], [px,pd] = path[i-1]
    distance.push(distance[i-1]+Math.hypot(x-px,d-pd))
  }
  const metal = mat('aluminum', {color:0xd3d2cd, roughness:.32})
  // Sweep a softened rectangular section around both returns. Run the
  // brushing along the arch and leave a clear finger space behind it.
  const handle = sheet(p,metal,detailed ? 16 : 8,path.length-1,(u,v,i,j) => {
    const [x,d,a,r,h] = path[j], angle = a*pi/180, section = tau*u-pi/2
    const t = r*signed(Math.cos(section),.62)
    return [x+t*Math.sin(angle), h*signed(Math.sin(section),.62), -d-t*Math.cos(angle), distance[j], u*.036]
  },1,1,true)
  handle.name = 'Satin bridge pull'
  if (detailed) {
    for (const x of [-.0514,.0514])
      rod(p,'steel',x,0,0,x,0,-.0012,.009,.0084,12)
  }
}

function drawers(p, maple, detailed) {
  // Three closed fronts. Offset a private copy of the UVs so the maple
  // figure follows the stack without repeating on each identical board.
  for (const y of [.153,.345,.537]) {
    const drawer = group(p,'Maple drawer',0,y,front)
    const panel = box(drawer,maple,0,0,.0105,.900,.187,.021,.0027,detailed ? 3 : 1)
    panel.geometry = panel.geometry.clone()
    const uv = panel.geometry.attributes.uv
    for (let i=0; i<uv.count; i++) uv.setY(i,uv.getY(i)+y)
    pull(drawer,detailed)
  }
}

function base(p, id, edging, detailed) {
  // A short recessed plinth carries the bottom rail. The front glides in C
  // are wound in to accommodate the rug under the lip of the case.
  box(p,edging,0,.0325,2.408,.908,.017,.388,.0015,1)
  box(p,edging,0,.049,2.394,.908,.016,.424,.0017,detailed ? 2 : 1)
  for (const x of [-.451,.451]) for (const z of [2.242,2.573]) {
    const floor = 0
    if (detailed) {
      disc(p,'rubber',x,floor,z,.015,.004,12,.017)
      disc(p,'blackMetal',x,floor+.004,z,.013,foot-floor-.007,12)
      disc(p,'blackMetal',x,foot-.003,z,.016,.003,12,.018)
    } else {
      disc(p,'rubber',x,0,z,.015,foot,6,.018)
    }
  }
}

export function dresser(parent,id) {
  const p = group(parent,'Maple dresser · '+id,2.038)
  const detailed = id === 'D' || id === 'C'
  const maple = mat('maple',{color:id === 'C' ? 0xe6c99e : 0xdfb989,roughness:.245})
  const edging = mat('maple',{color:id === 'C' ? 0xd7b483 : 0xd1a473,roughness:.36})
  const ends = mat('maple',{color:id === 'C' ? 0xdcba90 : 0xd5a974,roughness:.43})

  const cap = slab(p,maple,0,(top+underside)/2,2.3855,.956,top-underside,.449,
    .011,.0018,detailed ? 6 : 2)
  cap.material = [maple,edging]
  cap.name = 'Dresser top · eased maple edge'

  // Turn each end board on edge for vertical grain. The inset dark core
  // closes the reveals 21 mm behind the fronts, inside the two uprights.
  for (const sign of [-1,1]) {
    const side = box(p,ends,sign*.464,(foot+underside)/2,2.390,
      underside-foot,.020,.432,.0018,detailed ? 3 : 1)
    side.rotation.z = sign*pi/2
  }
  box(p,0x654838,0,.345,2.398,.908,.576,.392)
  box(p,ends,0,.345,2.600,.908,.576,.012)
  base(p,id,edging,detailed)
  drawers(p,maple,detailed)
  block(p,0,top/2,2.3825,.956,top,.455)
  return p
}
