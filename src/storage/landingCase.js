import { CatmullRomCurve3, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mat, mesh, pipe, rod } from '../kit.js'
import { sheet } from '../common/forms.js'
import { levels } from '../layout.js'

const { sin, cos, exp, PI } = Math
const mm = (x,y,z) => new Vector3(x*.001,y*.001,z*.001)
const bell = x => exp(-x*x)
const spline = points => new CatmullRomCurve3(points.map(q=>mm(...q)),false,'catmullrom',.42)

// Stations in mm from the landing corner of the pile. The two sprung
// rims bow apart. On the stair side the rim buckles under the paper.
const far = spline([
  [503,22,45],[559,78,60],[614,146,146],[661,217,262],[645,255,320],
  [592,273,375],[526,252,435],[471,213,486],[412,176,558],[345,150,609],
  [322,120,632],[309,66,648],[301,29,653]
])
const near = spline([
  [166,20,47],[152,77,44],[144,115,62],[139,167,112],[147,205,160],
  [154,231,223],[156,232,261],[145,194,299],[118,132,338],[89,76,384],
  [77,42,436],[69,28,513],[68,16,603]
])
const left = spline([
  [482,6,66],[470,2,88],[458,0,119],[453,2,162],[449,2,221],[442,4,286],
  [421,5,349],[407,2,414],[388,2,472],[339,3,545],[319,6,584],[297,3,620],[284,4,637]
])
const right = spline([
  [193,5,83],[207,5,111],[222,2,141],[225,4,174],[219,3,214],[211,0,259],
  [196,3,301],[178,2,347],[157,2,395],[131,2,448],[110,2,502],[99,4,554],[88,4,601]
])

const n = 48
function carryall(g) {
  const twill=mat('denim',{color:0x1d1d22,roughness:.73,side:DoubleSide,vertexColors:true})
  const binding=mat('cotton',{color:0x303034,roughness:.66})
  const cord=mat('cotton',{color:0xa9aaae,roughness:.53})
  const tape=mat('navy',{color:0x202025,side:DoubleSide,roughness:.69})

  // Slack in the floor gathers in two long ridges between the taut seams.
  sheet(g,tape,n,9,(u,v)=>{
    const q=right.getPoint(u).lerp(left.getPoint(u),v)
    const t=v+.085*sin(6*u)+.048*sin(14*u+2*v)
    const fold=.017*bell((t-.36)/.10)+.028*bell((t-.74)/.09)
    q.y+=sin(PI*v)*(.004+.003*cos(26*u+15*v)+fold)*(.22+.78*sin(PI*u))
    return [q.x,q.y,q.z,q.z,q.x]
  }).name='Slack floor of carryall'

  function panel(foot,rim,side,start,end) {
    const seam=[], hand=[], under=[], colors=[]
    const steps=15, row=9
    const fabric=sheet(g,twill,n,steps,(u,v,i,j)=>{
      const a=foot.getPoint(u), b=rim.getPoint(u)
      // Two consecutive rows separate around the cutout. The fabric on
      // either side of the handhold still shares all its seam vertices.
      const t=Math.min(i-start,end-i), span=side>0 ? .117 : .173
      const gap=t<=0 ? .024 : span*Math.sqrt(1-Math.max(0,1-t/2.6)**2)
      const center=side>0 ? .727 : .514
      const h=j<=row ? (center-gap)*j/row : center+gap+(1-center-gap)*(j-row-1)/(steps-row-1)
      const q=a.clone().lerp(b,h)
      const slack=sin(PI*h)*Math.min(1,(a.distanceTo(b)/.19)**2)
      const sweep=u+.083*sin(h*3+u*5)+.12*h*side
      const ripple=.006*sin(sweep*38)+.004*sin(sweep*61-h*6)
      const pinch=bell((h-.24-.105*sin(8*u))/.093)
      const tuck=bell((u-.82+.17*h)/.064)
      const ridge=.018*bell((u-.51-.19*h)/.09)-.016*tuck-.014*pinch
      q.x+=side*slack*(ridge+ripple+.005*sin(17*h-12*u))
      q.y+=slack*(.005*cos(15*h+8*u)+.002*sin(sweep*38))
      q.z+=slack*(.005*sin(sweep*26)-.007*tuck)
      if(j===steps) seam.push(q)
      if(i>=start&&i<=end) {
        if(j===row) under.push(q)
        if(j===row+1) hand.push(q)
      }
      const tone=(j===steps ? .53 : 1)+slack*(.11*sin(sweep*38)-.26*tuck-.16*pinch)
      colors.push(tone,tone,tone)
      return [...q.toArray(),u*.86,h*.235]
    })
    const geo=fabric.geometry
    const offset=(row*n+start)*6
    const indices=Array.from(geo.index.array)
    indices.splice(offset,(end-start)*6)
    // Orient both inner faces toward the open cavity, like the floor.
    if(side<0) indices.reverse()
    geo.setIndex(indices)
    geo.computeVertexNormals()
    geo.setAttribute('color',new Float32BufferAttribute(colors,3))
    fabric.name='Buckled twill side with open grip'
    const grip=new CatmullRomCurve3([...hand,...under.reverse()],true)
    const roll=new TubeGeometry(grip,36,.0027,5,true)
    const uv=roll.attributes.uv, length=grip.getLength()
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*length,uv.getY(i)*.017)
    mesh(g,binding,roll).name='Turned handhold'
    pipe(g,cord,seam,.004,48,5).name='Grey welt'
  }
  panel(left,far,1,6,14)
  panel(right,near,-1,2,12)

  const a=near.getPoint(.5), b=far.getPoint(7/12)
  const brace=mat('aluminum',{color:0xc4c6cb,roughness:.37})
  rod(g,brace,...a.toArray(),...b.toArray(),.0038,.0038,9).name='Exposed cross stay'
  for(const [p,q] of [[a,b],[b,a]]) {
    const end=p.clone().lerp(q,.062)
    rod(g,binding,...p.toArray(),...end.toArray(),.007,.005,8).name='Stay pocket'
  }
}

function looseFabric(g) {
  // One end flops over the high shoulder. The free part pools inside
  // the case, with the folds spreading and turning as they hit the base.
  const folds=mat('cotton',{color:0x252629,side:DoubleSide,roughness:.91})
  const over=[[31,-68],[32,-58],[25,-26],[18,-7],[10,3],[2,7],[-8,8],[-19,2]]
  const fall=[[.07,31],[.18,43],[.34,54],[.56,64],[.75,70],[.84,97],
    [.83,122],[.86,158],[.91,172]]
  sheet(g,folds,19,16,(u,v,i,j)=>{
    const k=(4.05+2.27*u)/12
    const q=far.getPoint(k)
    const phase=14*u+2*sin(6*v+u)+1.8*v
    const pleat=sin(phase)+.43*cos(23*u-4*v)+.24*sin(38*u+2*v)
    if(j<over.length) {
      const [dx,dy]=over[j],edge=(1-j/7)**2
      q.x+=.001*dx+edge*.009*pleat
      q.y+=.001*dy+.002*(1+sin(phase))+edge*(.016*sin(7*u)+.006*pleat)
    } else {
      const [t,depth]=fall[j-over.length]
      q.lerp(left.getPoint(k),t)
      q.x-=.001*depth+.013*pleat+.011*t*sin(6*u)
      q.z-=t*(.037+.021*(1-u))+.005*pleat
      q.y+=.005*pleat+.008*sin(5*u+v*15)
    }
    q.y+=.0007
    return q.toArray()
  },.193,.485).name='Loose black fabric over the rim'

  // A short webbing tab turns under itself on the landing.
  const strap=mat('navy',{color:0x242329,roughness:.76,side:DoubleSide})
  const bends=[[-2,0,0],[-9,-9,0],[75,52,375],[71,36,390],[69,17,394],
    [66,6,395],[55,3,396],[40,3,401],[37,2.4,402],[37,.7,402],[40,0,401],[49,.5,399]]
  sheet(g,strap,7,bends.length-1,(u,v,i,j)=>{
    const [x,y,z]=bends[j], w=u-.5
    if(j<2) return near.getPoint(.695+.055*u).add(mm(x,y,z)).toArray()
    return mm(x+5*w,y-w*Math.max(0,17-3*j)+1.2*sin(PI*u)*sin(PI*v),z+37*w).toArray()
  },.037,.116).name='Folded webbing tab'
}

// Crushed shopping sack lying on its side. Each section lists the distance
// along the bag, half width, lower and upper skins and gusset depth, in mm.
const sections=[
  [392,92,65,161, 2],[397,96,61,163, 4],[410,98,53,171, 6],
  [434,97,44,174, 8],[451,99,40,171,11],[459,97,38,166,13],
  [473,99,35,168,12],[494,97,31,163, 9],[511,98,28,161, 9],
  [530,96,25,150,13],[548,97,23,143,19],[579,99,20,132,23],
  [606,97,17,119,26],[627,94,14,105,35],[652,96, 9, 89,38],
  [669,98, 5, 79,41],[674,98, 4, 79,41]
]
const width=[-1,-.97,-.82,-.59,-.44,-.27,-.1,.11,.29,.48,.68,.96,1]
const height=[0,.036,.22,.45,.5,.55,.77,.96,1]

function paperPoint(s,h,j) {
  const [d,w,lo,hi,depth]=sections[j], t=(d-392)/282
  const pleat=1-Math.abs(h*2-1), face=1-s*s, twist=sin(t*PI)
  const kink=sin(11*s+8*t)+.63*cos(17*s-13*t)+.44*cos(26*s+29*t)
  const valley=bell((s+.66-.76*t)/.12)+.73*bell((s-.52+.16*t)/.11)
  const dent=(3.5*kink-11*valley)*twist+3.8*t*sin(9*s+t)
  const x=163+9*t+s*(w-depth*pleat)+pleat*(2*sin(21*t+4*h)+3*t)
  const sag=3.1*(s+1)**2*bell((t-.26)/.21)+4*t**8*bell((s+.1)/.55)
    -1.65*bell((t-.47)/.12)*bell((s+1)/.22)-.5*bell((t-.92)/.08)*bell((s-.68)/.18)
  const y=lo+h*(hi-lo)+h*(s*(4-15*t)+dent)+(1-h)*(face*twist*(1.7*cos(13*s)+3)-sag)
  const z=d-s*(20+5*t)+t*t*(9*sin(6*s+2*h)+3*cos(15*s))+.8*kink
  return mm(x,Math.max(0,y),z)
}

function parcel(g) {
  const kraft=mat('paper',{color:0xd3ab77,roughness:.85,side:DoubleSide})
  const profile=[]
  const nx=width.length-1, ny=height.length-1, last=sections.length-1
  for(let i=0;i<nx;i++) profile.push([width[i],0])
  for(let j=0;j<ny;j++) profile.push([1,height[j]])
  for(let i=nx;i>0;i--) profile.push([width[i],1])
  for(let j=ny;j>0;j--) profile.push([-1,height[j]])
  const count=profile.length
  const sack=sheet(g,kraft,count,last,(u,v,i,j)=>{
    const [s,h]=profile[i%count]
    const edge=i<nx ? (s+1)*.096 : i<nx+ny ? .192+h*.105 :
      i<2*nx+ny ? .297+(1-s)*.096 : .489+.105*(1-h)
    return [...paperPoint(s,h,j).toArray(),edge,(sections[j][0]-392)*.001]
  },1,1,true)
  sack.geometry=toCreasedNormals(sack.geometry,.78)
  sack.name='Creased kraft with tucked gussets'

  // The two diagonal score lines run in from the corners to the base fold.
  sheet(g,kraft,nx,ny,(u,v,i,j)=>{
    const s=width[i], h=height[ny-j], q=paperPoint(s,h,0)
    const score=bell((Math.abs(s)-.52-.96*Math.abs(h-.5))/.081)
    q.z+=sin(PI*h)*(1-s*s)*(.007*score-.004+.003*cos(9*s))
    return [...q.toArray(),s*.092,h*.096]
  }).name='Diamond-fold base'

  const rim=mat('cardboard',{color:0xc39965,side:DoubleSide})
  const lip=sheet(g,rim,count,2,(u,v,i,j)=>{
    const [s,h]=profile[i%count], q=paperPoint(s,h,last)
    const inner=paperPoint(s,h,last-1)
    q.lerp(inner,j===2?1:0)
    const move=j===0?0:1
    q.x-=move*s*.0021
    q.y+=move*(1-2*h)*.00085
    return q.toArray()
  },.594,.006,true)
  lip.geometry=toCreasedNormals(lip.geometry,.54)
  lip.name='Turned paper lip'

  // A small unprinted sticker follows exactly the same diagonals as the
  // wrinkled backing, including where the centre crease lifts one edge.
  sheet(g,mat('paper',{color:0xf5ebd4}),2,2,(u,v,i,j)=>{
    const q=paperPoint(width[8-i],1,6+j)
    q.y+=.0006+.0016*(u*v)**4
    return q.toArray()
  },.038,.038).name='Blank seal'
}

export function landingCase(parent) {
  const g=group(parent,'Upper landing · collapsed carryall',7.4,levels.ef,1.9)
  carryall(g)
  parcel(g)
  looseFabric(g)
  return g
}
