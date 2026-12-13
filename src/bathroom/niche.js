import * as T from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { disc, pi, seeded, sheet, signed, tau, turn } from '../common/forms.js'

const { sin, cos, hypot } = Math
const pitch = .020
const silver = mat('aluminum', { roughness:.215, metalness:.79 })
const glaze = mat('porcelain', { color:0xecebe6, roughness:.23 })
const cap = mat('black', { color:0x17191e, roughness:.245 })

// The mortar bed runs behind all four liners. Cut the outer course under
// the returns, keeping full two-inch squares through the middle of the field.
function mosaic(p) {
  box(p,0x818284,0,.2295,-.097,.361,.461,.007)
  const pos = [], normal = [], uv = [], index = [], rand = seeded(206)
  for (let j=0; j<9; j++) for (let i=0; i<7; i++) {
    const k = pos.length/3, a = .008*(rand()-.5), b = .008*(rand()-.5)
    const face = -.09225+.00025*rand()
    for (const edge of [true,false]) {
      const r = edge ? .02465 : .02348
      for (const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        const x = (i-3)*.0508+sx*r, y = (j-4)*.0508+sy*r
        pos.push(x,.2295+y,edge ? -.09368 : face-r*(a*sx+b*sy))
        const nx = a+(edge ? sx*.69 : 0), ny = b+(edge ? sy*.69 : 0)
        const len = hypot(nx,ny,1)
        normal.push(nx/len,ny/len,1/len)
        uv.push(x+.1778,y+.2286)
      }
    }
    for (let s=0; s<4; s++) {
      const l = k+s, r = k+(s+1)%4
      index.push(l,r,l+4,l+4,r,r+4)
    }
    index.push(k+4,k+5,k+6,k+4,k+6,k+7)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  mesh(p,mat('mosaic',{roughness:.33}),g).name = 'Bevelled charcoal mosaic'
}

function recess(p) {
  mosaic(p)
  box(p,glaze,0,.4545,-.048,.354,.0105,.095,.0008,1)
  for (const s of [-1,1]) {
    box(p,glaze,s*.1748,.229,-.048,.011,.454,.095,.0008,1)
    box(p,silver,s*.175,.224,-.00045,.0116,.452,.0045,.00075)
  }
  box(p,silver,0,.4556,-.00045,.3616,.0106,.0045,.00075)

  // One local support plane for the slab and all four container bases.
  const sill = group(p,'Pitched sill',0,.018,.012)
  sill.rotation.x = Math.atan(pitch)
  box(sill,glaze,0,-.011,-.054,.361,.022,.108,.00165,2)
  return sill
}

// Shared print sheet, in three columns. Abstract fine print and a generic
// vertical BODY WASH wordmark keep the scale of the graphics in the film.
function artwork() {
  const data = new Uint8Array(384*256*4), rand = seeded(921)
  const ink = 0x1b2429, grey = 0x666c71, paper = 0xf2f0e9
  function rect(x,y,w,h,c) {
    for (let j=y; j<y+h; j++) for (let i=x; i<x+w; i++) {
      const k = 4*(384*j+i)
      data[k] = c>>16
      data[k+1] = c>>8
      data[k+2] = c
      data[k+3] = 255
    }
  }
  function lines(x,y,w,n,c) {
    for (let j=0; j<n; j++) rect(x,y+j*4,Math.floor(w*(.64+.36*rand())),2,c)
  }
  rect(0,0,384,256,paper)
  for (let y=0; y<152; y++) {
    rect(0,y,128,1,0x1253ae+256*Math.floor(90*y/152))
  }
  rect(0,152,128,5,0x19426c)
  rect(30,221,68,10,0x163967)
  rect(45,211,38,4,0x163967)
  lines(22,174,96,6,grey)
  lines(36,108,68,4,paper)
  rect(18,72,92,2,paper)
  lines(22,52,92,3,paper)
  rect(89,9,24,22,paper)
  for (let i=0; i<16; i++) rect(92+i,12,1,15,rand()<.5 ? ink : paper)

  const strokes = [
    '00 04 34 43 42 32 02 32 41 30 00', '10 00 04 44 40 10',
    '00 04 34 43 41 30 00', '04 22 44 22 20',
    '04 10 22 30 44', '00 24 40 31 11', '00 30 41 32 12 03 14 44',
    '00 04 02 42 44 40'
  ]
  strokes.forEach((glyph,i) => {
    const path = glyph.split(' ').map(pair => [Number(pair[0]),Number(pair[1])])
    for (let n=1; n<path.length; n++) {
      const [x,y] = path[n-1], [dx,dy] = path[n]
      for (let t=0; t<=12; t++) {
        rect(191-Math.round(8*(y+(dy-y)*t/12)),
          17+27*i+(i>=4?11:0)+Math.round(5*(x+(dx-x)*t/12)),4,4,ink)
      }
    }
  })
  lines(208,44,39,8,grey)
  lines(208,140,39,11,grey)
  rect(208,209,29,5,ink)
  rect(267,232,106,2,grey)
  rect(269,216,58,7,ink)
  for (const y of [70,108,158,187]) lines(269,y,108,6,grey)
  for (let i=0; i<70; i+=2+Math.floor(3*rand())) rect(272+i,16,1+Math.floor(2*rand()),29,ink)
  const map = new T.DataTexture(data,384,256)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

const print = artwork()
// Keep graphics on the same facets as the plastic, including on the
// rounded rectangle. Leave a sampling gutter between the three labels.
function label(p,col,r,h,y,sides,span,power=1,depth=r) {
  const m = mat(0xffffff,{map:print,roughness:.4,
    userData:{bakeColor:[0x94b3ce,0xd5d5d1,0xd4d2ca][col]}})
  sheet(p,m,span,1,(u,v) => {
    const a = (u-.5)*span*tau/sides
    return [(r+.00032)*signed(sin(a),power),y+v*h,(depth+.00032)*signed(cos(a),power),
      (col+.04+.92*u)/3,.012+.976*v]
  })
}

function bluePair(sill) {
  const g = group(sill,'Cobalt wash',-.134,0,-.051,-.33)
  g.scale.y = 1.125
  const cobalt = mat('plastic',{color:0x1e306b,roughness:.185})
  turn(g,cobalt,0,0,0,[
    [0,.002],[.024,0],[.029,0],[.031,.002],[.032,.007],
    [.032,.172],[.0315,.179],[.029,.185],[.021,.19],[.017,.193]
  ],20)
  label(g,0,.032,.151,.014,20,6)
  const blue = mat('plastic',{color:0x202358,roughness:.25})
  turn(g,blue,0,0,0,[
    [.019,.191],[.021,.192],[.021,.218],[.020,.219],
    [.021,.220],[.021,.224],[.019,.225],[0,.225]
  ],20)
  box(g,blue,0,.221,-.020,.015,.006,.003,.0008,1)

  const small = group(sill,'Travel bottle',-.079,0,-.072,.24)
  small.scale.y = 1.12
  turn(small,'plastic',0,0,0,[
    [0,0],[.016,0],[.019,.003],[.019,.089],[.018,.094],[.014,.099],[.009,.102],[.009,.109]
  ],14)
  disc(small,mat('plastic',{color:0xc7c8c4}),0,.104,0,.0105,.027,14,.010)
  disc(small,'plastic',0,.1305,0,.0099,.0015,14,.0092)
}

function darkPair(sill) {
  const g = group(sill,'Pump wash',.064,0,-.046,-.11)
  g.scale.y = 1.18
  const green = mat('plastic',{color:0x142929,roughness:.185})
  turn(g,green,0,0,0,[
    [0,.003],[.025,0],[.030,0],[.033,.003],[.034,.008],
    [.034,.162],[.033,.17],[.029,.178],[.022,.183],[.014,.186],[.014,.19]
  ],20)
  label(g,1,.034,.143,.014,20,8)
  turn(g,cap,0,0,0,[
    [.014,.1855],[.0158,.187],[.0158,.207],[.015,.209],[.009,.209],[.008,.216]
  ])
  disc(g,'aluminum',0,.215,0,.007,.013)
  const lever = group(g,'Dispenser lever',0,.229,0,.28)
  disc(lever,cap,0,-.002,0,.010,.012,16)
  box(lever,cap,-.015,.008,0,.047,.008,.015,.003,2).rotation.z = -.04
  box(lever,cap,-.035,.004,0,.009,.009,.012,.002,1)
  disc(lever,0x080908,-.035,-.001,0,.003,.002,10)

  const amber = group(sill,'Amber flip-top',.134,0,-.057,-.13)
  amber.scale.y = 1.17
  const brown = mat('plastic',{color:0x30211d,roughness:.225})
  const sections = [[.001,.001],[.024,0],[.028,.002],[.029,.006],[.029,.151],
    [.0275,.157],[.022,.162],[.014,.165],[.014,.17]]
  sheet(amber,brown,20,sections.length-1,(u,v,i,j) => {
    const [r,h] = sections[j]
    return [r*signed(sin(tau*u),.48),h,r*.91*signed(cos(tau*u),.48),u*.205,h]
  },1,1,true)
  label(amber,2,.029,.126,.016,20,2,.48,.029*.91)
  turn(amber,cap,0,0,0,[
    [.014,.166],[.016,.168],[.016,.199],[.015,.2],[.016,.201],
    [.0158,.205],[.0145,.206],[0,.206]
  ],16)
}

// Follow the doubled scrub cloth from the long free hem, around the loose
// loop on the shelf, under its own weight and back over the lip on the left.
// Sections are centre XYZ, half width, loft and pleat depth in metres.
function drape(p) {
  const path = [
    [-.009,-.251,.035,.064,.005,.015],
    [-.009,-.248,.035,.064,.006,.015],
    [-.008,-.233,.034,.061,.007,.014],
    [-.006,-.211,.033,.055,.008,.013],
    [-.004,-.176,.032,.051,.009,.013],
    [-.002,-.135,.032,.045,.010,.012],
    [-.001,-.090,.033,.041,.010,.011],
    [ .001,-.055,.034,.038,.011,.011],
    [ .002,-.022,.036,.036,.012,.010],
    [ .002, .007,.039,.036,.013,.009],
    [-.001, .038,.042,.038,.015,.010],
    [-.006, .065,.039,.042,.017,.011],
    [-.014, .087,.029,.046,.018,.012],
    [-.019, .098,.011,.047,.019,.013],
    [-.020, .100,-.011,.045,.018,.012],
    [-.018, .092,-.033,.040,.016,.011],
    [-.017, .077,-.052,.037,.014,.009],
    [-.016, .058,-.061,.036,.012,.007],
    [-.019, .041,-.058,.036,.010,.005],
    [-.027, .030,-.045,.036,.009,.005],
    [-.039, .026,-.029,.039,.009,.005],
    [-.053, .026,-.011,.042,.010,.006],
    [-.065, .029, .004,.039,.011,.006],
    [-.074, .029, .019,.035,.009,.005],
    [-.081, .021, .028,.033,.008,.005],
    [-.086, .011, .030,.032,.008,.007],
    [-.091,-.001, .031,.031,.007,.008],
    [-.094,-.012, .030,.029,.005,.009],
    [-.095,-.020, .029,.027,.004,.009],
    [-.095,-.022, .029,.027,.003,.009]
  ]
  const last = path.length-1, length = [0]
  for (let j=1; j<=last; j++) {
    const [x,y,z] = path[j], [a,b,c] = path[j-1]
    length.push(length[j-1]+hypot(x-a,y-b,z-c))
  }
  const cloth = mat('terry',{color:0x171923,roughness:.89,side:T.DoubleSide,vertexColors:true})
  const color = []
  const obj = sheet(p,cloth,88,last,(u,v,i,j) => {
    const [x,y,z,w,h,d] = path[j], t = length[j]
    const before = path[Math.max(0,j-1)], after = path[Math.min(last,j+1)]
    const dy = after[1]-before[1], dz = after[2]-before[2], l = hypot(dy,dz)
    const a = u*tau, s = sin(a), c = cos(a)
    const twist = .73*sin(10*t+1.5)+.32*cos(17*t+3*s)
    const fold = .72*sin(9.5*s+twist)+.33*sin(16*s-7*t+.6)+.19*cos(25*s+13*t)
    const r = h*c*(1+.17*sin(14*s+8*t))+d*(fold*(1-.68*s**8)+.23*s)
    const drop = Math.max(0,-y/.251), end = j>24 ? (.011-y)/.033 : 0
    const skew = drop**3*(.015*sin(4.9*s-.73)+.006*cos(8*s+.5)+.002*sin(17*s)+.0015*c)
      +end*(.010*s+.004*sin(6*s+.5))
    const px = x+w*(s+.033*cos(4*s+t*13))
    let py = y-r*dz/l+skew
    const pz = z+r*dy/l
    if (j>=18 && j<=23) py = Math.max(py,.01806+pitch*(.012-pz))
    const hem = j===0 || j===last
    const lightness = (hem ? 1.46 : 1)+.22*drop**5+.08*sin(26*a+1.2)
    color.push(lightness,lightness,lightness)
    return [px,py,pz,.334*u,t]
  },1,1,true)
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
  obj.name = 'Gathered midnight washcloth'
}

export function buildNiche(parent) {
  // Local +Z is into the stall. The opening is .359 wide by .459 high.
  const p = group(parent,'Recessed shower shelf',6.122,.994,.2055,pi/2)
  const sill = recess(p)
  bluePair(sill)
  darkPair(sill)
  drape(p)
  return p
}
