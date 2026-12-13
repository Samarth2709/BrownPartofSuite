import { DoubleSide, Float32BufferAttribute, Vector3 } from 'three'
import { box, group, mat } from '../kit.js'
import { sheet, signed, slab, tau } from '../common/forms.js'
import { levels } from '../layout.js'

const { sin, cos, exp, max, hypot } = Math
const bell = x => exp(-x*x)

function packet(p) {
  const g = group(p,'Charcoal folio · blank paper panels',.003,0,.646,.156)
  const cover = mat('paper',{color:0x2d303a,roughness:.54})
  const edge = mat('paper',{color:0xb5afa4})
  for (const y of [.0007,.0083])
    slab(g,cover,0,y,0,.278,.0014,.153,.004,.0004,2)
  slab(g,edge,-.0005,.0045,-.001,.272,.0062,.147,.002,.00045,2)
  box(g,cover,0,.0045,.0747,.276,.0082,.004,.0017,2)
  box(g,mat('paper',{color:0x22252c}),0,.0091,.068,.271,.0002,.0016)

  // The two pale patches are different sizes. One loose corner curls up
  // towards the viewer, exposing the edge of the dark board below.
  const label = mat('paper',{color:0xf0ede7,side:DoubleSide})
  function patch(x,z,w,d,angle,curl) {
    const slip = sheet(g,label,7,6,(u,v)=>[
      w*(u-.5),.00924+curl*((1-u)*(1-v))**4+.00018*sin(8*u+v)*v*v,d*(.5-v)
    ],w,d)
    slip.position.set(x,0,z)
    slip.rotation.y = angle
  }
  patch(-.081,-.004,.068,.126,-.014,.0033)
  patch(.042,-.008,.134,.108,.031,.0009)
}

// Closed loops around successive sections of a garment. Space the weft
// by arc length on a full section and carry it into the compressed folds.
function cloth(p,name,material,steps,seam,rows,section) {
  // A pair of raised edges with a sunken line of stitching. Cut the
  // extra samples into the surface so the seam follows every crease.
  const angles = []
  for (let i=0;i<steps;i++) {
    const a = tau*i/steps
    if (i!==seam) angles.push([a,0,1])
    else for (const [offset,relief,tone] of [
      [-.057,0,1],[-.032,.009,1.16],[0,-.008,.55],[.023,.006,1.07],[.048,0,1]
    ]) angles.push([a+offset,relief,tone])
  }
  const n = angles.length
  const rings = rows.map(row=>angles.map(([a,relief,tone])=>{
    const [x,y,z,t] = section(row,a,relief)
    return [x,y,z,t*tone]
  }))
  const dist = (a,b) => hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  const u = [0], v = [0], dye = [], end = rows.length-1
  const guide = rings[Math.round(end*.64)]
  for (let i=0;i<n;i++) u.push(u[i]+dist(guide[i],guide[(i+1)%n]))
  for (let j=1;j<=end;j++)
    v.push(v[j-1]+rings[j].reduce((s,q,i)=>s+dist(q,rings[j-1][i]),0)/n)
  const obj = sheet(p,material,n,end,(_,__,i,j)=>{
    const [x,y,z,tone] = rings[j][i%n]
    dye.push(tone,tone,tone)
    return [x,y,z,u[i],v[j]]
  },1,1,true)
  obj.name = name
  const g = obj.geometry, normal = g.attributes.normal
  g.setAttribute('color',new Float32BufferAttribute(dye,3))
  // At either pole only one triangle in each quad has area.
  g.setIndex(Array.from(g.index.array).filter((_,k)=>
    k<6*n ? k%6>=3 : k>=6*n*(end-1) ? k%6<3 : true))
  for (const first of [0,end*(n+1)]) {
    const sum = new Vector3(), tmp = new Vector3()
    for (let i=0;i<=n;i++) sum.add(tmp.fromBufferAttribute(normal,first+i))
    sum.normalize()
    for (let i=0;i<=n;i++) normal.setXYZ(first+i,sum.x,sum.y,sum.z)
  }
}

// Z, centre X, half width, loft, support height. The narrow end is
// pinched over the far corner of the folio. The broad end fans out flat.
const blue = [
  [.636,.102,0,0,.018],[.640,.102,.014,.009,.014],
  [.646,.100,.025,.016,.011],[.650,.098,.027,.018,.010,.63],
  [.654,.098,.032,.022,.010],[.668,.099,.046,.037,.0096],
  [.681,.100,.060,.054,.0095],[.697,.103,.072,.064,.0092],
  [.712,.106,.082,.073,.0092],[.721,.108,.088,.083,.0092],
  [.728,.108,.091,.095,.004],
  [.736,.106,.098,.105,0],[.749,.106,.104,.126,0],
  [.761,.104,.109,.118,0],[.774,.105,.111,.127,0],
  [.787,.107,.111,.136,0],[.801,.112,.109,.147,0],
  [.813,.117,.102,.146,0],[.820,.121,.090,.124,.007],
  [.825,.126,.067,.090,.021],[.827,.122,.031,.042,.045],
  [.828,.119,0,0,.065]
]

function blueFold(p) {
  const twill = mat('denim',{color:0x466683,roughness:.91,vertexColors:true})
  cloth(p,'Washed blue twill · pinched hem',twill,42,6,blue,([z,x,w,h,base,shade=1],a,ridge)=>{
    const t = (z-.636)/.192, s = signed(sin(a),.78), c = signed(cos(a),.72)
    const high = max(0,(c+.81)/1.81)
    const bend = a+.23*sin(5*t)+.13*t
    const fullness = Math.min(1,w/.05,(.828-z)/.022)
    const gather = fullness*(.065*sin(5*bend-3*t)+.042*cos(8*bend+9*t)
      +.041*sin(5*a+18*t)-.14*bell((s-.39-.22*cos(5*t))/.16))
    // A lower layer doubles back just inside the near edge.
    const tuck = fullness*bell((c+.29+.14*sin(8*t))/.17)*max(0,s)
    const dx = s*(1+.44*gather-.13*tuck+ridge)+.055*high*sin(8*t)
    return [x-w*dx,base+h*high*(1+gather+ridge),z,
      shade*(1+.73*gather-.42*tuck-.19*(1-high))]
  })
}

// The dark sleeve turns back into itself at the cuff, then flattens
// against the floor before rising into the bunched body of the garment.
// X, centre Z, half width, loft, underside, optional seam tone.
const dark = [
  [-.194,.929,0,0,.033,.28],[-.201,.929,.034,.011,.027,.33],
  [-.217,.928,.052,.022,.021,.45],[-.230,.928,.059,.030,.017,.62],
  [-.234,.928,.063,.038,.013,.83],[-.235,.928,.066,.047,.008,1.1],
  [-.232,.928,.070,.055,.004],[-.226,.928,.072,.060,.002],
  [-.203,.930,.075,.066,0],[-.199,.930,.073,.064,0,.63],
  [-.195,.930,.077,.071,0],[-.184,.932,.084,.087,0],
  [-.173,.936,.090,.114,0],[-.155,.942,.103,.135,0],
  [-.137,.945,.098,.149,0],[-.119,.944,.105,.182,0],
  [-.101,.942,.099,.229,0],[-.077,.943,.101,.261,0],
  [-.056,.946,.111,.279,0],[-.037,.946,.104,.282,0],
  [-.017,.947,.113,.324,0],[.003,.948,.108,.337,0],
  [.025,.949,.111,.363,0],[.047,.950,.112,.374,0],
  [.070,.949,.116,.371,0],[.093,.951,.110,.355,0],
  [.119,.952,.112,.364,0],[.142,.953,.109,.341,0],
  [.163,.954,.103,.329,0],[.184,.956,.097,.311,0],
  [.201,.958,.093,.271,.006],[.218,.960,.073,.226,.020],
  [.226,.958,.050,.155,.048],[.230,.957,.029,.079,.083],
  [.231,.958,0,0,.126]
]

function darkFold(p) {
  const knit = mat('cotton',{color:0x191c22,roughness:.95,vertexColors:true})
  cloth(p,'Black knit · rolled cuff and loose folds',knit,44,39,dark,([x,z,w,h,base,shade=1],a,ridge)=>{
    const s = signed(sin(a),.78), c = signed(cos(a),.82)
    const high = max(0,(c+.79)/1.79)
    const loose = Math.min(1,max(0,(x+.202)*13),(.231-x)/.051)
    const bias = a+.37*sin(18*x)+.17*cos(30*x)
    const valley = bell((c-.25-.38*sin(18*x+1))/.18)
    const ripples = .08*sin(6*bias+14*x)+.043*cos(9*bias-27*x)
      +.035*cos(5*a+54*x)-.15*valley
    const tuck = .04*cos(3*a+11*x)+loose*ripples
    const roll = high*(.018*sin(4*a+10*x)+.64*tuck+.18*ridge)
    const lean = -.044*loose*high
    return [x,base+h*(high+roll),z+w*(s*(1+tuck+.72*ridge)+lean),
      shade*(1+.87*tuck-.17*(1-high)-.18*loose*valley)]
  })
}

export function booklet(parent) {
  const p = group(parent,'Storage · folio and loose laundry',8,levels.ef,0)
  packet(p)
  blueFold(p)
  darkFold(p)
  return p
}
