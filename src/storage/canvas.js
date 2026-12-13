import { Color, Float32BufferAttribute, Vector3 } from 'three'
import { group, mat } from '../kit.js'
import { levels } from '../layout.js'
import { sheet } from '../common/forms.js'

const { abs, sin, cos, exp, hypot, min, max, sqrt } = Math
const bell = t => exp(-t*t)
const ecru = new Color(0xeee4cd), red = new Color(0xb21d32)

// Cross-section in mm. Start on the upper lip, follow the exposed panel up
// over the red bottom, then come back along the floor and inside the mouth.
const profile = [
  [66,410],[69,411],[72,409],[77,405],[80,405],[82,402],[84,402],
  [90,405],[98,407],[106,402],[113,397],[121,398],[137,398],
  [162,391],[192,382],[222,371],[248,358],[266,349],[279,342],
  [284,339],[288,337],[292,335],[301,325],[307,309],[308,286],
  [301,242],[287,200],[271,181],[256,172],[251,172],[248,171],
  [215,160],[163,151],[101,157],[46,176],[17,195],[4,213],
  [0,237],[0,331],[0,371],[3,389],[10,398],[18,404],[22,404],
  [25,401],[28,384],[33,362],[39,356],[45,362],[54,385],[60,402]
]
// Densely sample both edges of each tape so the webbing can lift away
// from its stitching without cutting across a diagonal wrinkle.
const stations = [
  3,5,9,16,26,39,53,64,66,68,71,82,93,96,98,100,116,132,151,168,
  180,191,205,218,220,222,225,236,247,250,252,254,269,282,296,308,
  317,325,331,335,338,339
]

function section(s) {
  const t = s/340, edge = max(0,1-(s-3)/34,1-(339-s)/24)
  const r = sqrt(1-edge*edge), shoulder = bell((s-262)/59)
  const stripe = min(abs(s-82),abs(s-236))
  const tape = stripe <= 16, seam = stripe===14
  const weight = stripe<=11 ? 1 : seam ? .28 : stripe===16 ? .66 : 0
  const rows = profile.map(([h,d],i)=>{
    const v = h/308
    const front = i<23 || i>=45
    const webbing = tape && (i<=19 || i>=30 && i<=43)
    const cap = i>=20 && i<=29
    const bind = i===20 || i===29
    const pinch = bell((s-266+.47*h)/13)
    const pleat = bell((s-292+.43*h)/22)
    const twist = bell((s-137-.33*h)/28)
    const slack = 5*sin(.05*s-.036*h)+2.2*cos(.091*s+.059*h)
    const fold = (9*pleat-12*pinch-8*twist+slack)*sin(v*2.88)
    const ripple = 6*sin(s*.047)+3.7*cos(.107*s)+8*bell((s-296)/17)
    const lip = front ? bell((h-63)/48) : 0
    const pucker = lip*(3.5*sin(s*.078+.12*h)+2.3*cos(s*.11-.14*h))
    const rise = -37+38*t+14*shoulder+5*sin(11*t)
    const lift = webbing ? 2.1*weight : bind ? 1.8 : 0
    const y = h+v*v*rise+(front ? .34*fold+lip*ripple+pucker : 0)
      + (front ? .4*lift : 0)
    const lean = max(0,h-80)*(.29+.13*t)
    const ear = 24*bell((s-324)/47)*min(1,h/90)*(1-.94*bell((h-193)/92))
    const z = d+lean+ear+(front ? 44*(t-.45)+fold+pucker+lift+3*sin(13*t)
      : 9*cos(10*t+v)-slack-lift)
    let tone = 1+.021*sin(.06*s+.05*d)+.018*cos(.09*s-.13*h)
    if (i>43) tone *= [.74,.45,.28,.18,.28,.51,.76][i-44]
    if (i===5 || i===10 || i===19 || i===30) tone *= .78
    if (webbing && seam) tone *= 1.19
    if (bind) tone *= 1.08
    if (front) tone *= 1+.009*fold
    const color = cap || webbing ? red : ecru
    return [s,118+(y-118)*r,339+(z-339)*r,color,tone]
  })
  // Ease the opening closed at the two corners.
  const shut = min(1,max(0,(s-278)/34,(59-s)/32))
  for(let i=43;i<=50;i++) {
    const fraction = (i-42)/9
    for(let j=1;j<=2;j++) {
      const line = rows[42][j]*(1-fraction)+rows[0][j]*fraction
      rows[i][j] += shut*(line-rows[i][j])
    }
  }
  // Soften the two gathered side seams and close up the slit at each ear.
  for (let k=0;k<10*edge**2;k++) {
    const points = rows.map(p=>p.slice(1,3))
    const n = rows.length
    rows.forEach((p,i)=>{
      for (let j=0;j<2;j++) p[1+j]+=.22*(points[(i+n-1)%n][j]+points[(i+1)%n][j]-2*points[i][j])
    })
  }
  return rows
}

function canvas(p) {
  const rows = stations.map(section).reverse()
  const n = profile.length, end = rows.length-1, arc = [0], colors = []
  for (let i=0;i<n;i++) {
    const [y,z] = profile[i], [a,b] = profile[(i+1)%n]
    arc.push(arc[i]+hypot(y-a,z-b))
  }
  const cloth = mat('linen',{color:0xffffff,roughness:.95,vertexColors:true})
  const body = sheet(p,cloth,n,end,(u,v,i,j)=>{
    const [x,y,z,c,tone] = rows[j][i%n]
    colors.push(c.r*tone,c.g*tone,c.b*tone)
    return [x*.001,y*.001,z*.001,arc[i]*.001,(339-x)*.001]
  },1,1,true)
  body.name = 'Slumped canvas · folded mouth and reinforced heel'
  const g = body.geometry
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  // One fan at each end, with a common normal at the collapsed station.
  g.setIndex(Array.from(g.index.array).filter((_,i)=>
    i<6*n ? i%6>=3 : i>=6*n*(end-1) ? i%6<3 : true))
  for (const j of [0,end]) for (let i=0;i<=n;i++)
    g.attributes.normal.setXYZ(j*(n+1)+i,j===0?1:-1,0,0)
}

// The strap turns through its own width. Each station gives the centre
// and the direction across the weave, allowing a twist at the slack end.
function loop(p,upper,path) {
  const centers = path.map(q=>new Vector3().fromArray(q))
  const cross = [[15,0],[14,1.2],[12,.85],[9,1.3],[0,1.5],[-9,1.3],
    [-12,.85],[-14,1.2],[-15,0],[-13,-1.1],[0,-1.35],[13,-1.1]]
  const n = cross.length, last = path.length-1, colors = []
  let length = 0
  const rails = centers.map((center,j)=>{
    if (j) length+=center.distanceTo(centers[j-1])
    const tangent = centers[min(last,j+1)].clone().sub(centers[max(0,j-1)]).normalize()
    const side = new Vector3().fromArray(path[j],3).projectOnPlane(tangent).normalize()
    const normal = tangent.cross(side)
    return {center,side,normal,length}
  })
  const twill = mat('denim',{color:0xb21d32,roughness:.89,vertexColors:true})
  const strap = sheet(p,twill,n,last,(u,v,i,j)=>{
    const {center,side,normal,length} = rails[j]
    const [w,h] = cross[i%n]
    const q = center.clone().addScaledVector(side,w).addScaledVector(normal,h)
    const c = abs(w)===12 ? 1.22 : abs(w)===15 ? .77 : 1+.035*sin(.21*length)
    colors.push(c,c,c)
    return [q.x*.001,q.y*.001,q.z*.001,(i<=8 ? 15-w : 45+w)*.001,length*.001]
  },1,1,true)
  strap.name = upper ? 'Folded red carry strap' : 'Lower strap resting on floor'
  strap.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
}

export function canvasBag(parent) {
  const p = group(parent,'Storage · canvas market bag',7.86,levels.ef,.077)
  canvas(p)
  loop(p,false,[
    [82,11,387,1,0,0],[79,12,404,1,0,0],[78,13,417,1,0,-.14],
    [82,10,429,1,.15,-.64],[92,6,438,.53,.18,-.85],[105,2,442,.19,0,-1],
    [120,1.35,443,0,0,-1],[144,1.35,441,0,0,-1],[176,1.35,437,0,0,-1],
    [200,1.5,434,0,0,-1],[218,2,430,-.44,0,-1],[231,4,423,-.7,.06,-.7],
    [235,8,412,-1,.15,-.24],[236,12,399,-1,0,0],[236,14,386,-1,0,0]
  ])
  loop(p,true,[
    [82,74,390,1,0,0],[82,64,407,1,.07,.07],[84,56,422,1,.28,-.08],
    [88,46,434,1,.38,-.15],[97,37,441,.9,.52,-.3],[112,30,444,.48,.68,-.66],
    [130,26,445,0,.89,-.46],[147,24,446,0,1,-.15],[168,22,444,0,.94,-.34],
    [192,21,441,0,.72,-.66],[215,18,441,0,.51,-.9],[241,12,443,0,.28,-1],
    [260,8,442,0,.13,-1],[277,8,440,0,.19,-1],[291,12,436,0,.47,-.9],
    [301,21,434,-.7,.8,-.29],[303,34,435,-1,.33,.09],[297,47,438,-1,-.5,.04],
    [286,55,440,-.86,-.79,0],[272,59,441,-.65,-.9,.29],
    [254,62,439,-.63,-.65,.68],[242,66,432,-1,-.3,.54],[236,73,418,-1,-.04,.11],
    [236,80,399,-1,0,0]
  ])
  return p
}
