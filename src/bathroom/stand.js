import { Shape } from 'three'
import { box, group, mat, pipe } from '../kit.js'
import { disc, extrude, sheet, slab, tau, turn } from '../common/forms.js'

const { sin, cos } = Math
const deck = .019
const shell = mat('plastic', { color: 0xf6f6f3, roughness: .31 })
const milk = mat('plastic', { color: 0xf1f0e9, roughness: .38 })
const pet = mat('glass', { color: 0xe3ebe8, roughness: .16, opacity: .30 })
const ink = mat(0x252b30, { roughness: .48 })

// Outer corners of the deep pocket roll around the base. The two corners
// meeting the shallow lip are much tighter, with a thin return on the inside.
function pocket(inset) {
  const s = new Shape()
  const l = -.0894 + inset, r = -.0186 - inset, d = .0629 - inset
  const a = .0104 - inset, b = .0035 - inset
  s.moveTo(l+a,-d)
  s.lineTo(r-b,-d)
  s.quadraticCurveTo(r,-d,r,-d+b)
  s.lineTo(r,d-b)
  s.quadraticCurveTo(r,d,r-b,d)
  s.lineTo(l+a,d)
  s.quadraticCurveTo(l,d,l,d-a)
  s.lineTo(l,-d+a)
  s.quadraticCurveTo(l,-d,l+a,-d)
  return s
}

function organizer(p) {
  const gray = mat('plastic', { color: 0xa4a5a2, roughness: .49 })
  const base = group(p, 'Drain tray and divided white caddy')
  slab(base, gray, 0,.007,0, .1788,.014,.1258, .011,.0017,4)
  for (const x of [-.054,0,.054]) {
    box(base,0x535452,x,.0124,.06265, .013,.0028,.0008,.00038,1)
  }
  slab(base, shell, 0,.0165,0, .176,.005,.123, .009,.00045,3)
  const high = pocket(0)
  high.holes.push(pocket(.0019))
  extrude(base, shell, high, 0,.050,0, .072,.0006,4)
  // The shallow shelf wraps directly into the tall pocket on both ends.
  const lip = new Shape()
  lip.moveTo(-.020,-.0628)
  lip.lineTo(.079,-.0628)
  lip.quadraticCurveTo(.0894,-.0628,.0894,-.0524)
  lip.lineTo(.0894,.0524)
  lip.quadraticCurveTo(.0894,.0628,.079,.0628)
  lip.lineTo(-.020,.0628)
  lip.lineTo(-.020,.061)
  lip.lineTo(.079,.061)
  lip.quadraticCurveTo(.0876,.061,.0876,.0524)
  lip.lineTo(.0876,-.0524)
  lip.quadraticCurveTo(.0876,-.061,.079,-.061)
  lip.lineTo(-.020,-.061)
  lip.closePath()
  extrude(base, shell, lip, 0,.023,0, .018,.0006,4)
  box(base,shell,-.054,.052,.014, .067,.066,.0024,.0009,1)
}

// Small fields of print follow the actual cylinder, including around the side.
function band(p, color, r, y, h, a, span, n=8) {
  return sheet(p,color,n,1,(u,v) => {
    const t = a + (u-.5)*span
    return [r*sin(t),y+h*v,r*cos(t)]
  },r*span,h,span===tau)
}

function brushes(p) {
  const brush = group(p,'Covered toothbrush',-.075,deck,.034,-.35)
  const graphite = mat('plastic', { color: 0x24272c, roughness: .39 })
  const grip = mat('rubber', { color: 0x1d2025, roughness: .56 })
  turn(brush,graphite,0,0,0,[
    [.0088,0],[.0104,.0015],[.0104,.083],[.0116,.0834],
    [.0116,.163],[.011,.168],[.008,.172],[.004,.174],[0,.1745]
  ],14)
  band(brush,grip,.0107,.061,.0215,0,tau,14)
  for (const y of [.152,.1555,.159]) band(brush,grip,.01186,y,.0011,.94,.64,4)

  // Only the curved neck and tip of the spare head project above the rim.
  const spare = group(p,'Spare brush head',-.052,deck,.042,.98)
  turn(spare,grip,0,0,0,[
    [.006,0],[.0065,.05],[.0058,.065],[.0033,.071],[.0022,.076]
  ],10)
  pipe(spare,graphite,[[0,.075,0],[0,.081,.001],[0,.087,.0038]],.0021,4,6)
  box(spare,graphite,0,.087,.004,.005,.009,.0037,.0015,1)
  for (const dy of [-.0028,0,.0028]) {
    const bristles = dy===0 ? ink : mat(0x40565c, { roughness: .74 })
    box(spare,bristles,0,.087+dy,.008,.0047,.0023,dy===0?.0052:.006,.0005,1)
  }
  const loop = group(p,'Polished grooming loop',-.030,deck,.036,.16)
  pipe(loop,'chrome',[[0,0,-.010],[0,.063,-.010],[0,.073,-.006],
    [0,.075,.001],[0,.071,.009],[0,.055,.013],[0,0,.013]],.0016,13,7)
}

function pumpBottle(p) {
  const g = group(p,'Amber cleanser and blue pump',-.051,deck,-.019,.44)
  const blue = mat('plastic',{ color: 0x205baa, roughness: .26 })
  const fluid = mat(0xc1b575,{ roughness: .23 })
  turn(g,fluid,0,0,0,[
    [.022,.001],[.0274,.004],[.0274,.118],[.0266,.119],[0,.119]
  ],20)
  turn(g,pet,0,0,0,[
    [.023,0],[.0278,.0018],[.029,.005],[.029,.124],
    [.028,.128],[.025,.131],[.014,.133],[.012,.134],[.012,.138]
  ],20)
  disc(g,milk,0,.014,0,.0018,.141,8)
  disc(g,0xa8ad99,0,.128,0,.008,.009,14,.011)
  band(g,0xe5dda7,.02935,.087,.019,0,tau,20)
  band(g,0x948657,.0296,.093,.002,-.14,.98)
  band(g,0x948657,.0296,.098,.003,-.35,.57)
  band(g,0xeee4a4,.0294,.072,.0023,.13,1.48)
  turn(g,blue,0,0,0,[
    [.010,.134],[.0125,.135],[.0125,.148],[.011,.149],
    [.006,.149],[.0057,.157],[.008,.158],[.008,.164],[.006,.165],[0,.165]
  ],16)
  box(g,blue,0,.159,.013,.011,.005,.023,.0017,2).rotation.x = .22
  box(g,blue,0,.155,.022,.008,.004,.005,.001,1)
  disc(g,ink,0,.1529,.022,.00145,.0004,8)
}

function solution(p) {
  const g = group(p,'Clear solution bottle',.055,deck,.014,-.18)
  const fill = mat(0xd6d8d2, { roughness: .24 })
  turn(g,fill,0,0,0,[
    [.023,0],[.027,.0035],[.028,.008],[.028,.103],[.0275,.104],[0,.103]
  ],20)
  turn(g,pet,0,0,0,[
    [.024,0],[.028,.002],[.0298,.006],[.0298,.125],[.0292,.130],
    [.027,.134],[.022,.136],[.013,.138],[.011,.140],[.011,.149]
  ],20)
  const label = mat(0xe3e4de,{ roughness: .35 })
  band(g,label,.0301,.015,.083,0,tau,20)
  band(g,ink,.03055,.018,.033,-.05,.86)
  for (const y of [.026,.031,.040]) band(g,0x53565a,.03078,y,.0018,-.07,.48,5)
  for (const y of [.024,.043,.062]) band(g,0xa4aaa5,.03055,y,.012,-.79,.18,3)
  band(g,0xd0d1ce,.03045,.084,.004,0,1.56,10)
  turn(g,0xd3d4cc,0,0,0,[
    [0,.135],[.007,.135],[.009,.138],[.009,.143],[.0106,.144],[.0106,.148]
  ],14)
  turn(g,milk,0,0,0,[
    [.010,.146],[.0116,.147],[.0116,.151],[.0111,.1514],
    [.0116,.152],[.0107,.163],[.009,.1645],[0,.1647]
  ],16)
}

function lenses(p) {
  const g = group(p,'Twin contact lens case',.011,deck,.0435,-.12)
  box(g,milk,0,.004,0, .029,.0035,.014,.0015,1)
  for (const side of [-1,1]) {
    const x = side*.0136
    disc(g,milk,x,0,0,.0101,.010,14,.0118)
    const lid = side<0 ? shell : mat('plastic',{ color: 0x75c782, roughness: .37 })
    turn(g,lid,x,0,0,[
      [.0116,.0088],[.0128,.0095],[.0128,.016],[.012,.0171],
      [.010,.0176],[.009,.0171],[0,.0171]
    ],16)
  }
}

function toothpaste(p) {
  // The cap balances on its left edge and the shoulder rests on the divider.
  const lean = .108
  const y0 = deck+.0125*sin(lean)
  const x0 = -.018 + (.0854-y0)*Math.tan(lean) + .017/cos(lean)
  const g = group(p,'Leaning toothpaste tube',x0,y0,.005)
  g.rotation.z = lean
  const cap = mat('plastic',{ color: 0xf3f3f0, roughness: .35 })
  turn(g,cap,0,0,0,[
    [.0125,0],[.013,.001],[.013,.006],[.0126,.0064],
    [.013,.0069],[.013,.016],[.0164,.019],[.017,.022]
  ],16)
  box(g,cap,0,.0065,-.013,.008,.005,.002,.0006,1)
  const foil = mat('vinyl',{ color: 0x9dd1ea, roughness: .29, metalness: .17 })
  const navy = mat(0x244865, { roughness: .32 })
  const gold = mat('vinyl',{ color: 0xf4ba3c, roughness: .31 })

  // A circular shoulder opens into a squeezed oval and then a flat heat seal.
  // Print uses the same cross sections as the wrapper.
  function skin(t,y,offset=0) {
    const k = Math.max(0,(y-.069)/.100)
    const wave = .00085*sin(5*t+47*y)*sin(k*Math.PI)
    const x = (.017+.006*k+wave)*sin(t)
    const z = (.017-.0163*k*k+wave)*cos(t)
    return [x,y,z+offset]
  }
  sheet(g,gold,20,1,(u,v)=>skin(u*tau,.022+.035*v),.107,.035,true)
  const rows = [.057,.069,.090,.109,.127,.144,.155,.163,.169]
  sheet(g,foil,20,rows.length-1,(u,v,i,j)=>skin(u*tau,rows[j]),.121,.108,true)

  // Curved red seal, cream centre and abstract bands, without lettering.
  function roundel(color,inner,outer,lift) {
    sheet(g,color,24,2,(u,v) => {
      const r = inner+(outer-inner)*v
      return skin(r*sin(u*tau)/.017,.059+r*cos(u*tau),lift)
    },outer*tau,outer-inner,true)
  }
  roundel(milk,.0001,.009,.00048)
  roundel(0xa33839,.009,.014,.00048)
  roundel(milk,.014,.0148,.00048)
  roundel(navy,.0022,.004,.00078)
  function stripe(color,t,width,y,h,lift=.00048) {
    sheet(g,color,5,5,(u,v) => skin(t+width*u+.08*v,y+v*h,lift),.018*width,h)
  }
  stripe(milk,-.45,.82,.082,.057)
  stripe(navy,-.38,.19,.085,.052,.00082)
  stripe(navy,-.10,.28,.086,.021,.00082)
  stripe(navy,-.10,.38,.110,.024,.00082)
  stripe(milk,-.64,.86,.031,.0032)
  stripe(milk,.35,.27,.031,.009)
  sheet(g,milk,4,6,(u,v) =>
    skin(-1.1+.65*v*v+.18*u*v+.02*u,.128+.04*v,.00051),.004,.040)
  box(g,cap,0,.1725,0,.046,.0075,.0019,.00055,1)
  box(g,navy,.001,.1725,.00098,.0036,.006,.0003)
}

export function buildStand(parent) {
  const p = group(parent,'Shared toothbrush organizer',7.83,.873,-.1785)
  organizer(p)
  brushes(p)
  pumpBottle(p)
  toothpaste(p)
  solution(p)
  lenses(p)
  return p
}
