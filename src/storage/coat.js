import { Float32BufferAttribute, Vector3 } from 'three'
import { group, mat } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { sin, cos, exp, min, max, hypot } = Math
const bell = x => exp(-x*x)
const distance = (a,b) => hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2])

// Each row makes one circuit of the cloth. Measure the weave along the
// curved surface, including the turn back up inside the hanging cuff.
function sweep(parent, name, color, rows) {
  const n = rows[0].length, last = rows.length-1
  const warp = [0], weft = [0], tint = []
  const middle = rows[Math.floor(last/2)]
  for (let i=0; i<n; i++) weft.push(weft[i]+distance(middle[i],middle[(i+1)%n]))
  for (let j=1; j<=last; j++) {
    let length = 0
    for (let i=0; i<n; i++) length += distance(rows[j][i],rows[j-1][i])
    warp.push(warp[j-1]+length/n)
  }
  const yarn = mat('wool',{color,vertexColors:true})
  const cloth = sheet(parent,yarn,n,last,(u,v,i,j)=>{
    const [x,y,z,t] = rows[j][i%n]
    tint.push(t,t,t)
    return [x,y,z,weft[i],warp[j]]
  },1,1,true)
  cloth.name = name
  const g = cloth.geometry, normal = g.attributes.normal
  g.setAttribute('color',new Float32BufferAttribute(tint,3))
  // The two end rows converge to points. Retain just the closed fans
  // and smooth the split UV copies of their centre normals.
  const stride = n*6
  g.setIndex(Array.from(g.index.array).filter((_,k) =>
    k<stride ? k%6>=3 : k>=(last-1)*stride ? k%6<3 : true))
  for (const first of [0,last*(n+1)]) {
    const avg = new Vector3(), tmp = new Vector3()
    for (let i=0; i<n; i++) avg.add(tmp.fromBufferAttribute(normal,first+i))
    avg.normalize()
    for (let i=0; i<=n; i++) normal.setXYZ(first+i,avg.x,avg.y,avg.z)
  }
}

// X and Y relative to the shelf lip, Z across the bay, half breadth,
// half loft, angle of the bend. The broad bunched end bears the weight.
const drape = [
  [-.304,.032,.307,0,0,0],
  [-.299,.032,.307,.081,.024,0],
  [-.281,.036,.309,.108,.039,0],
  [-.243,.039,.317,.121,.045,0],
  [-.201,.037,.325,.124,.044,0],
  [-.160,.034,.323,.119,.041,0],
  [-.125,.030,.313,.124,.035,0],
  [-.093,.024,.306,.110,.030,0],
  [-.067,.024,.310,.096,.027,0],
  [-.041,.027,.319,.082,.029,0],
  [-.020,.029,.325,.077,.030,0],
  [0,.029,.327,.073,.027,0],
  [.012,.027,.328,.071,.026,20],
  [.023,.021,.329,.070,.026,40],
  [.031,.011,.330,.069,.026,60],
  [.035,-.001,.331,.069,.026,80],
  [.036,-.014,.332,.068,.026,90],
  [.038,-.032,.334,.070,.027,90],
  [.042,-.055,.337,.071,.029,90],
  [.046,-.084,.340,.073,.032,90],
  [.050,-.118,.341,.074,.034,90],
  [.052,-.155,.340,.074,.035,90],
  [.051,-.191,.336,.075,.035,90],
  [.048,-.224,.332,.077,.034,90],
  [.043,-.261,.328,.076,.031,90],
  [.040,-.301,.326,.074,.028,90],
  [.041,-.343,.324,.074,.029,90],
  [.044,-.388,.322,.075,.030,90],
  [.048,-.434,.320,.076,.029,90],
  [.049,-.480,.321,.077,.029,90],
  [.047,-.521,.323,.079,.030,90],
  [.046,-.553,.325,.080,.031,90],
  [.045,-.577,.326,.081,.031,90],
]

function hanging(parent) {
  const path = drape.slice()
  // A sunken line of stitching, a rolled edge and a recessed lining.
  for (const [y,scale,shade] of [
    [-.584,1,1],[-.586,.969,.62],[-.588,1.004,1.08],
    [-.601,1,1],[-.605,.989,1],[-.607,.978,.93],[-.6079,.960,.84],
    [-.6078,.935,.72],[-.606,.910,.61],[-.601,.865,.52],[-.582,.79,.39],
    [-.569,.56,.31],[-.562,.33,.29],[-.559,.15,.28],[-.558,0,.27]
  ]) path.push([.045,y,.326,.081,.031,90,scale,shade])

  // A felled seam sits just to the south of the long, twisting fold.
  const angles = []
  for (let i=0; i<40; i++) {
    const a = tau*(i/40-.5)
    if (i!==25) angles.push([a,0,1])
    else for (const [offset,rise,tone] of [
      [-.071,0,1],[-.041,.0014,1.10],[0,-.0011,.65],[.035,.0008,1.08],[.067,0,1]
    ]) angles.push([a+offset,rise,tone])
  }
  const rows = path.map(([x,y,z,w,h,bend,scale=1,shade=1])=>{
    const angle = bend*tau/360, inside = min(1,max(0,-x/.12))
    const fall = min(1,max(0,-y/.553)), free = min(1,fall*5)
    const stitch = min(1,max(0,(y+.601)/.013),max(0,(scale-.86)/.08))
    const gather = min(1,max(0,(x+.299)/.058))
    return angles.map(([a,rise,tone])=>{
      const s = sin(a)*scale, c = cos(a)*scale
      const ridge = s-.21*sin(5*fall+.5)+.12*inside
      const fold = .011*sin(5.1*ridge+.52)+.004*cos(10*ridge-3*fall)
        -.008*bell((ridge+.21)/.16)+.003*cos(13*fall+4*s)
      const bunch = .042*bell((s+.70)/.21)*bell((x+.127)/.046)
        +.011*sin(6*s+29*x)+.005*cos(14*s-41*x)
      const pleat = gather*((.21+.79*free)*fold + inside*bunch)
      const slack = .04*cos(7*a+9*fall)+.07*sin(4*a-5*fall)
      const depth = pleat+c*h*(1+slack)+rise*stitch*gather
      const px = x+sin(angle)*depth+.006*free
      // The south corner hangs lowest, 21 mm above the lower shelf.
      const cant = (.017*(1-s)+.003*(1-s*s)*(1+cos(5*s)))*fall**2
      const py = y+cos(angle)*depth+cant
      const dye = w*scale ? shade*tone*(1+.08*sin(4*a-3*fall)+.04*cos(9*a+7*inside)) : shade
      return [px, bend ? Math.max(0,py)+.821*Math.min(0,py) : max(0,py), z+w*s, dye]
    })
  })
  sweep(parent,'Espresso wool · draped sleeve and turned hem',0x342526,rows)
}

// Align the cuts through the pile and keep contact heights linear in X
// so the pressure surfaces agree even where two folds differ in depth.
const cuts = [-.090,-.072,-.054,-.036,-.018,-.012,-.008,-.004,0,
  .004,.008,.014,.032,.050,.068,.086,.104,.122]

function level(i,x,z) {
  const wave = .007*sin(34*z+.81)+.003*cos(61*z-1.60)
  if (i===0) return 0
  if (i===1) return .060+wave+.011*sin(18*z-1.12)+.015*x
  if (i===2) return .118-wave*.5-.028*bell((z-.019)/.036)-.024*x
  if (i===3) return .159+wave-.010*sin(23*z+1.15)+.018*x
  return .193+.012*cos(32*z-6*x)+.009*sin(61*z+18*x)+.006*cos(97*z-31*x)
}

// A folded end viewed in section. Two rounded noses tuck back together
// at the crease. The opposite, hidden end has one broad turn.
const knit = [
  [-.91,.08,.79],[-.78,0,.78],[-.38,0,.91],[0,0,1],[.42,0,.96],[.78,0,.90],
  [.92,.028,.96],[.985,.120,1],[1,.235,1.06],[.986,.338,1],[.954,.411,.77],
  [.929,.449,.52],[.929,.521,.53],[.96,.570,.78],[.997,.638,1],[1,.780,1.05],[.974,.905,1],
  [.90,.983,.99],[.74,1,1],[.36,1,1],[0,1,1],[-.41,1,1],[-.84,.98,.96],
  [-.97,.83,.91],[-1,.56,.88],[-.992,.27,.86]
]

function folded(parent, i, name, color, cx, cz, depth, width, skew) {
  const rows = [], phase = 1.7*i
  const middle = cuts.filter(z=>Math.abs(z-cz)<.845*width)
  const ends = [.88,.955,.99,1]
  const sections = [...ends.map(s=>cz-width*s).reverse(),...middle,...ends.map(s=>cz+width*s)]
  for (const z of sections) {
    const s = z===sections[0] ? -1 : z===sections.at(-1) ? 1 : (z-cz)/width
    const edge = max(0,(Math.abs(s)-.48)/.52)
    const radius = Math.sqrt(1-edge**4)
    const wave = sin(7*s+phase)+.55*cos(15*s-phase)
    const stripe = i===3 && (z===-.012 || z===-.008 || z===.004 || z===.008)
    rows.push(knit.map(([a,t,shade])=>{
      const front = max(0,a)
      const roll = .5-.5*cos(Math.PI*t)
      const tuck = .006*sin(10*s+phase)+.004*cos(15*s-2*phase)+.004*wave
      const x = cx+skew*s+radius*(depth*a+front*tuck+.011*(roll-.5)*sin(5*s-phase))
      const base = level(i,x,z), top = level(i+1,x,z)
      const relief = (.06*wave+.05*cos(9*s+phase)*front)*sin(t*Math.PI)
      const fraction = .5+radius*(t-.5+relief)
      const y = max(0,base+(top-base)*fraction)
      const dye = (1+(shade-1)*radius)*(1+.063*wave)*(stripe ? 3.9 : 1)
      return [x,y,z,dye]
    }))
  }
  sweep(parent,name,color,rows)
}

export function coat(parent) {
  const p = group(parent,'Storage · wool and folded knits',0,4.525,0)
  hanging(group(p,'Hanging garment',5.360,0,.208))
  const pile = group(p,'Folded stack',5.194,0,.966)
  pile.scale.set(1,.915,1.32)
  folded(pile,0,'Ink blue pullover',0x1c1e2b,0,.010,.133,.135,.006)
  folded(pile,1,'Folded ivory jersey',0xc4bcb0,-.006,.022,.130,.099,.007)
  folded(pile,2,'Black knit',0x19191f,.007,.016,.130,.121,-.009)
  folded(pile,3,'Heather knit · cream selvedge',0x464343,.003,.038,.122,.103,-.013)
  return p
}
