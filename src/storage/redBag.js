import { Float32BufferAttribute, Vector3 } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'

const { sin, cos, exp, min, max, hypot, sqrt } = Math
const bell = a => exp(-a*a)
const mix = (a,b,t) => a+(b-a)*t
const length = (a,b) => hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

// Sections in mm, read left to right facing the cubby. Start each circuit
// under the bundle, climb its front and return down the hidden side.
function loft(parent,name,material,rows) {
  rows.reverse()
  const n = rows[0].length, last = rows.length-1, colors = []
  const mid = rows[Math.floor(last/2)], around = [0], across = [0]
  for (let i=0;i<n;i++) around.push(around[i]+length(mid[i],mid[(i+1)%n]))
  for (let j=1;j<=last;j++) {
    const span = rows[j].reduce((sum,p,i)=>sum+length(p,rows[j-1][i]),0)
    across.push(across[j-1]+span/n)
  }
  const obj = sheet(parent,material,n,last,(u,v,i,j)=>{
    const [x,y,s,dye] = rows[j][i%n]
    colors.push(dye,dye,dye)
    return [x*.001,y*.001,-s*.001,around[i]*.001,across[j]*.001]
  },1,1,true)
  obj.name = name
  const g = obj.geometry
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  // The outermost stations meet at points. Close each with a single fan.
  g.setIndex(Array.from(g.index.array).filter((_,k)=>
    k<6*n ? k%6>=3 : k>=6*n*(last-1) ? k%6<3 : true))
  for (const start of [0,last*(n+1)]) {
    const avg = new Vector3(), tmp = new Vector3(), normal = g.attributes.normal
    for (let i=0;i<=n;i++) avg.add(tmp.fromBufferAttribute(normal,start+i))
    avg.normalize()
    for (let i=0;i<=n;i++) normal.setXYZ(start+i,avg.x,avg.y,avg.z)
  }
}

// The weight spreads the foot to the right. Corresponding cuts at the foot
// and mouth carry the hard diagonal pleat all the way up to the raised ear.
const stations = [
  [0,0],[4,1.5],[12,4],[23,9],[36,16],[49,27],[63,42],[78,58],[91,73],
  [102,89],[110,102],[116,112],[121,120],[126,127],[132,132],[140,139],
  [151,145],[158,150],[166,157],[176,167],[190,182],[207,199],[223,218],
  [227,225],[230,228.4],[231,230],[233,232.9],[235,235],[238,241],
  [250,254],[268,271],[280,286],[290,296],[298,306],
  [304,317],[309,327],[312,337],[317,348],[322,360],[327,371],[331,381],
  [335,386],[339,389],[343,391],[349,393],[360,395],[372,397],[388,399],
  [400,402],[408,407],[414,412],[417,416],[419,419]
]

function filmSection([foot,rim]) {
  const p = rim/419
  const end = max(0,1-rim/30,1-(419-rim)/22)
  const r = sqrt(1-end*end)
  const ear = bell((rim-395)/30)
  const dent = bell((rim-346)/30)
  const crimp = bell((rim-132)/13)
  const back = -157+18*cos(7*p)-11*sin(15*p)
  const face = 106+30*p+11*sin(3.4*p)+10*ear
  const height = 92+39*p+14*bell((rim-201)/84)-14*dent+23*ear
    +2.4*sin(.044*rim)+1.6*cos(.093*rim)-3*crimp
  const fold = bell((foot-335)/8)
  const pinch = bell((foot-315)/16)
  const lip = face-7+6*sin(11*p)+3*cos(25*p)+9*ear-8*dent
  let section = []
  function add(x,y,t,tone=1) {
    const s = mix(foot,rim,t)
    const seam = face-23-13*p
    const wave = .025*sin(.12*s+.055*y)+.014*cos(.31*s-.132*y)
    section.push([mix(seam,x,r),mix(height*(.69-.23*p),y,r),s,tone*(1+wave)])
  }
  add(back+19,0,0,.78)
  add(27,0,0,.86)
  add(face-24,0,0,.88)
  for (const t of [.018,.06,.13,.23,.34,.46,.57,.67,.76,.84,.90,.935]) {
    const s = mix(foot,rim,t)
    const tension = sin(Math.PI*t)
    const diagonal = (16*fold-19*pinch)*bell((t-.49)/.4)
    const tuck = -18*crimp*bell((t-.48)/.29)+10*bell((foot-153)/10)*bell((t-.29)/.26)
    const pleat = -7*bell((s-235+31*t)/9)*tension+5*sin(17*p+4*t)*tension
    const slack = 2.2*cos(.14*s-5*t)+1.4*sin(.24*s+6*t)+1.1*cos(.081*s+17*t)
    const x = mix(face-4,lip,t)-12*bell(t/.064)
      +min(1,(1-t)*7)*(9*tension+diagonal+tuck+pleat+slack)
    add(x,t*height,t,1+.012*(diagonal+tuck)+.007*pleat)
  }
  // An irregular folded-over mouth with a short split in the doubled edge.
  const snag = 4.3*bell((rim-230)/2.95)-1.1*bell((rim-233)/1.9)+2.7*bell((rim-150)/6)
  add(lip+1.7,height-4.5-snag*.4,.973,.77)
  add(lip+4-snag*.23,height-1.9-snag*.7,1,1.05)
  add(lip+5-snag*.38,height+1.6-snag,1,1.06)
  add(lip+3-snag*.38,height+2.4-snag,1)
  add(lip-1-snag*.38,height-1.8-snag,1,.83)
  add(lip-6,height-8.4,1,.68)
  add(lip-10,height-10.2,1,.57)
  add(lip-14,height-7,1,.79)
  add(lip-25,height-5+3*sin(p*14),1)
  add(lip-47,height-7-9*ear,.97)
  add(42,height-9+6*cos(11*p),.89)
  add(-5,height-17+9*sin(15*p),.81)
  add(-66,height-20+9*cos(13*p),.76)
  add(back+19,height*.69,.68)
  add(back,height*.49,.51)
  add(back+6,height*.13,.13)
  add(back+12,3,.04,.84)
  // Ease the folded lip into the side welds as the gussets flatten.
  const n = section.length
  for (let i=0;i<8*end*end;i++) {
    const weight = min(1,8*end*end-i)*.25
    section = section.map((point,k)=>point.map((value,c)=>
      value+weight*(section[(k+n-1)%n][c]-2*value+section[(k+1)%n][c])))
  }
  return section
}

// The cloth has a low, twisted left end and a fuller fold resting against
// the right side of the bay. The two long folds fan out towards the foot.
function linenSection(s) {
  const edge = max(0,(s-363)/43)
  const r = sqrt(1-edge*edge)
  const right = bell((s-367)/25)
  const height = 40+104/(1+exp((116-s)/37))+14*right+4*cos(.058*s)+3*sin(.12*s)
  const back = -102+9*sin(.027*s)
  const front = 103+11*sin(.023*s)+5*cos(.079*s)-18*right
  const split = 43+27*sin(.023*s+1)+10*sin(.041*s)
  const row = []
  function add(x,f,tone=1) {
    const y = height*f
    const pleat = (10*bell((s-156-.68*y)/22)-13*bell((s-193-.69*y)/13)
      +8*bell((s-218-.58*y)/15)-9*bell((s-351+.37*y)/13))*sin(Math.PI*f)
    const wrinkle = 3.3*sin(.079*s+.053*x+6*f)+2.5*cos(.051*s-9*f)
    const dx = (pleat+wrinkle)*min(1,max(0,(x+14)/85))
    const lift = min(1,max(0,(f-.4)*2))*(wrinkle+5*cos(.049*x+.028*s))
    row.push([mix(10,x+dx,r),mix(height*.41,y+lift,r),s,tone*(1+.011*pleat)])
  }
  const tuck = .13+.28*split/85
  const depth = min(1,(s-66)/55)
  add(back+16,0)
  add(21,0)
  add(front-26,0)
  add(front-7,.024)
  add(front,.068)
  add(front+1,tuck-.047)
  add(front-4*depth,tuck-.026,.93)
  add(front-9*depth,tuck-.01,.72)
  add(front-11*depth,tuck+.012,.53)
  add(front-10*depth,tuck+.037,.69)
  add(front-1,tuck+.060,.98)
  add(front+4,tuck+.096,1.05)
  add(front+5,tuck+.14)
  add(front+1,tuck+.24)
  add(front-6,.76)
  add(front-15,.87)
  add(front-28,.95)
  for (let i=1;i<7;i++) add(mix(front-28,back+17,i/7),.98)
  add(back+17,.87)
  add(back,.59)
  add(back+2,.14)
  return row
}

// Continue the left end through a reverse bend, compressed where it turns
// up off the shelf. Each cut specifies run, rise, slope, centre and radii.
const curl = [
  [18,79,36,82,0,0],[19,80,35,82,23,3],[22,82,29,82,33,6],
  [26,84,18,83,37,7],[34,85,-3,83,39,7],[41,83,-26,82,41,7],
  [46,79,-53,81,42,7],[48,73,-77,81,43,7],[48,68,-99,80,44,7.5],
  [45,61,-121,80,45,8],[39,53,-126,79,46,9],[34,45,-111,78,47,10],
  [32,38,-90,77,48,11],[33,31,-68,75,50,12],[38,24,-40,71,55,14],
  [45,20,-15,64,62,17],[54,20,0,52,72,20],[63,23,0,39,82,23],
  [74,29,0,24,95,29]
]

function curlSection([s,y,angle,center,w,h]) {
  const a = angle*Math.PI/180
  // Match the perimeter samples of the wider section, running out the
  // deep tuck to a shallow ridge where the hem doubles back on itself.
  const outline = [
    [-.77,-1],[0,-1],[.73,-1],[.87,-.92],[.95,-.79],[.99,-.66],[.98,-.55],
    [.96,-.49],[.95,-.43],[.96,-.37],[.99,-.30],[1,-.22],[1,-.1],[.99,.23],
    [.95,.54],[.87,.79],[.72,.93],[.51,.98],[.29,1],[.07,1],[-.15,1],
    [-.37,.99],[-.59,.95],[-.84,.82],[-1,.27],[-.99,-.66]
  ]
  return outline.map(([u,v])=>{
    const slack = 1.6*sin(4*u+.08*y)+.7*sin(11*u-.04*s)
    const rise = h*(v+.065*sin(5*u+.018*y)*(1+v))
    const bend = w/50*slack
    return [center+w*u,y+cos(a)*rise+sin(a)*bend,s-sin(a)*rise+cos(a)*bend,1+.03*slack]
  })
}

export function redBag(parent) {
  const p = group(parent,'Storage · red bag and loose cloth',5.2,4.84,1.65)
  const vinyl = mat('vinyl',{color:0xa3081c,roughness:.34,metalness:0,vertexColors:true})
  loft(p,'Scarlet film · folded mouth and pinched gusset',vinyl,stations.map(filmSection))
  const lower = group(p,'Back of upper cubby',-.15,-.315,-.004)
  const cotton = mat('cotton',{color:0xeff0ed,roughness:.94,vertexColors:true})
  const cuts = [86,101,116,131,145,158,169,183,195,205,219,232,
    242,252,262,274,289,301,313,326,338,349,359,367,375,382,389,396,401,404,406]
  loft(lower,'White cotton · rumpled folds',cotton,[...curl.map(curlSection),...cuts.map(linenSection)])
  return p
}
