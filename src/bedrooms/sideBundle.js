import { CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three'
import { block, group, mat } from '../kit.js'
import { pi, sheet, tau } from '../common/forms.js'

const { cos, sin, exp, hypot } = Math
const bell = x => exp(-x*x)

// Rise, spread, lift in mm and relative dye. Start on the floor, roll the
// hem inwards at the top and descend into the dark folds under the loop.
const sections = [
  [0,0,0,.46],[0,.83,0,.56],[.006,.94,0,.70],[.018,.986,0,.85],
  ...Array.from({length:16},(_,i)=>[.04+.044*i,1,0,1]),
  [.713,1,0,1],[.722,1,0,1],[.733,1,0,1],
  [.744,1,0,1],[.788,1,0,1],[.832,1,0,1],[.876,1,0,1],[.92,1,0,1],
  [.941,1,0,1],[.949,.994,0,.65],[.957,1.004,0,1.04],[.986,1.012,0,1],
  [.995,1.006,0,1.08],[1,.987,0,1.14],[1,.959,0,.85],[1,.938,-1.5,.65],
  [1,.916,-5,.47],[1,.888,-6,.52],[1,.847,-5,.85],[1,.78,-4,1],
  [1,.67,-9,.84],[1,.54,-15,.77],
  [1,.41,-19,.72],[1,.27,-23,.57],[1,.13,-24,.49],[1,0,-24,.48]
]

function bundle(g,cloth) {
  const wine = new Color(0x762333), charcoal = new Color(0x19191e), colors = []
  // Extra samples on either side of the tucked seam facing the fan.
  const angles = Array.from({length:60},(_,i)=>i)
  angles.splice(40,1,39.7,39.9,40.1,40.3)
  const n = angles.length, arc = [0]
  for(let j=1;j<sections.length;j++){
    const [t,r,h] = sections[j], [s,q,k] = sections[j-1]
    arc.push(arc[j-1]+hypot(365*(t-s)+h-k,95*(r-q)))
  }
  const body = sheet(g,cloth,n,sections.length-1,(_,v,i,j)=>{
    const [t,r,h,tint] = sections[j], u = i===n ? 1 : angles[i]/60
    const theta = tau*u, bend = sin(pi*t)
    const angle = theta+.09*bend*sin(theta+3*t)-.12*(1-t)
    const a = sin(angle)*(1+.44*cos(angle)**2), b = cos(angle)*(1+.44*sin(angle)**2)
    const seam = 60*u-40, pinch = bell(seam/.39)
    // The bottom sits just inside the bend of the power lead. The weight
    // gathers the door-facing panel into two long, unequal diagonal pleats.
    const crease = b+.49-.88*t+.09*sin(7*t)
    const slack = 3.1*cos(6*theta+9*t)+1.8*sin(10*theta-11*t)
      +2.4*sin(4*theta-19*t)+bend*(5*bell((t-.22+.19*b)/.061)-7*bell((t-.29+.17*b)/.049))
    const face = (1-a)/2
    const folds = slack*(.43+.57*face)+face*(7*bell((crease-.16)/.14)
      -12*bell(crease/.12)-7*bell((b-.69+.36*t)/.12))-4*pinch
    // The charcoal fold hangs over the narrow end. The burgundy fabric
    // below it falls back towards the cove and spreads against the floor.
    const flap = u<2/3 && u>.025
    const roll = (1-b)*(2*bell((t-.744)/.026)-1.5*bell((t-.713)/.014))
    const radius = r*(1+(.35+.65*a*a)*(folds*(1-.28*t**5)+roll)/67)
    const tuck = 35/(1+exp(15*(t-.61)))
    const x = -25+117*t+radius*(9*b*(1-t)+a*(73-18*t+6*bend-17*face*t**3))
    const z = -19+30*t+tuck+radius*(b*(102+26*t-tuck)+3*a*bend)
    const lip = 19*b+9*a+6*sin(4*theta+.6)+4*cos(7*theta)+5*face*(1-b*b)
    const gather = 10*sin(5*theta+3*r)+5*cos(9*theta-2*r)
    const y = 356*t+h+r*r*(3-2*r)*(t*t*lip+3*bend*sin(3*theta+15*t)
      +gather*bell((r-.65)/.155)*t**4)
    const dark = (flap && t>.72) || (t===1 && r<.95)
    const dye = dark ? charcoal : wine
    const shade = tint*(1+.017*folds*r)*(1-.35*pinch*r)
    colors.push(dye.r*shade,dye.g*shade,dye.b*shade)
    return [x*.001,y*.001,z*.001,u*.62,arc[j]*.001]
  },1,1,true)
  body.name = 'Burgundy cloth and tucked charcoal folds'
  const geo = body.geometry, index = geo.index.array
  // One triangle per sector at the centres of the underside and crown.
  geo.setIndex(Array.from(index).filter((_,k)=>
    k<6*n ? k%6>=3 : k>=index.length-6*n ? k%6<3 : true))
  // All UV copies meet at the same shallow hollow under the tape.
  const normal = geo.attributes.normal
  for(let i=normal.count-n-1;i<normal.count;i++) normal.setXYZ(i,0,1,0)
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
}

function loop(g,cloth) {
  // A short folded length of pale tape tipped back towards the wall.
  const curve = new CatmullRomCurve3([
    [119,326,-41],[124,355,-40],[126,366,-18],[129,378,10],
    [126,388,35],[110,393,47],[94,388,35],[86,376,9],
    [69,363,-15],[56,345,-25],[49,309,-32]
  ].map(p=>new Vector3(...p)))
  const profile = [[7,0],[6,1],[0,1.35],[-6,1],[-7,0],[-6,-1],[0,-1.35],[6,-1]]
  const ecru = new Color(0xdbc599), colors = []
  let center, across, normal, length = 0
  const tape = sheet(g,cloth,8,40,(u,v,i)=>{
    if(!i){
      const p = curve.getPoint(v), tangent = curve.getTangent(v)
      if(center) length+=p.distanceTo(center)
      center=p
      across=new Vector3(0,.72,-.69).cross(tangent).normalize()
        .applyAxisAngle(tangent,.49*sin(8*v+.5))
      normal=tangent.cross(across)
    }
    const [w,h] = profile[i%8], shade = 1-.21*(w/7)**6
    colors.push(ecru.r*shade,ecru.g*shade,ecru.b*shade)
    const p = center.clone().addScaledVector(across,w).addScaledVector(normal,h)
    return [...p.multiplyScalar(.001),.031*u,length*.001]
  },1,1,true)
  tape.name = 'Soft cotton loop'
  tape.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
}

export function sideBundle(parent,id) {
  if(id!=='D') return
  const g = group(parent,'Burgundy bundle · D',1.4,0,2.46)
  const cloth = mat('cotton',{color:0xffffff,vertexColors:true})
  bundle(g,cloth)
  loop(g,cloth)
  block(g,.019,.177,-.004,.224,.354,.232)
  return g
}
