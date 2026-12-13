import * as T from 'three'
import {group, mat} from '../kit.js'
import {sheet} from '../common/forms.js'

// Sections from the wall towards the couch, in mm from the centre of the
// bundle. Follow the underside to the left, double back twice, then let the
// high fold fall into the smaller tuck on the lamp side.
const sections=[
  [72,1, 25,0, -32,0, -71,3, -83,9, -77,15, -48,12, -15,23,
    -39,33, -76,35, -88,43, -81,54, -60,51, -40,46, -23,53,
    -44,65, -63,70, -66,77, -46,81, -18,85, -2,106, 17,118,
    36,110, 43,81, 78,66, 89,52, 68,38, 51,26, 67,16, 81,9],
  [100,0, 41,0, -47,1, -114,0, -133,6, -116,15, -78,14, -31,22,
    -71,27, -106,34, -113,41, -100,49, -78,43, -48,37, -13,40,
    -49,51, -98,62, -108,72, -82,82, -42,74, -20,80, 12,102,
    33,93, 53,78, 97,73, 124,54, 105,40, 86,34, 111,22, 118,12],
  [93,1, 49,0, -56,0, -147,2, -165,11, -152,19, -109,11, -72,20,
    -97,33, -110,37, -117,51, -99,60, -77,44, -38,33, 1,37,
    -20,49, -56,64, -69,70, -46,78, -19,73, 12,92, 52,106,
    69,93, 65,75, 110,59, 128,47, 112,35, 68,28, 99,16, 109,9],
  [109,0, 56,0, -50,0, -128,1, -137,7, -125,16, -83,13, -55,19,
    -68,29, -82,39, -76,51, -57,56, -30,53, -5,47, 33,48,
    12,58, -22,64, -28,70, 6,79, 36,97, 63,88, 80,79,
    106,80, 122,70, 124,60, 112,49, 82,38, 63,27, 101,24, 120,12],
  [92,0, 29,0, -34,0, -87,4, -95,10, -77,14, -42,13, -18,21,
    -35,23, -62,29, -68,38, -48,40, -22,34, 14,27, 51,37,
    27,46, 7,50, 2,59, 18,66, 39,58, 60,63, 82,74,
    102,63, 110,52, 122,43, 117,33, 91,27, 61,19, 96,14, 105,7],
  [64,1, 31,0, -6,0, -20,0, -27,5, -20,10, -9,9, 9,10,
    -5,16, -14,19, -13,23, -2,24, 12,19, 28,15, 41,20,
    27,26, 20,29, 24,36, 35,37, 43,31, 56,29, 75,39,
    84,37, 87,30, 92,28, 93,23, 76,19, 62,13, 74,9, 77,4]
]

const {sin,cos,exp}=Math
const bell=t=>exp(-t*t)
const count=sections[0].length
const bends=[14,22,28,34,54]
const paths=Array.from({length:count/2},(_,i)=>new T.CatmullRomCurve3(
  sections.map(s=>new T.Vector3(s[2*i],s[2*i+1],0)),false,'catmullrom'))

function section(t){
  const curve=new T.CatmullRomCurve3(paths.map(path=>path.getPoint(t)),true)
  return Array.from({length:count},(_,i)=>{
    // Concentrate the samples at the tight turns inside the pleats.
    const pinch=bends.includes(i+1) ? .61 : bends.includes(i-1) ? -.61 : 0
    const {x,y}=curve.getPoint((i+pinch)/count)
    // Fan the two corners out in different directions. The lower edge
    // rests flat while the upper layers draw in and pucker at the ends.
    const lift=Math.min(1,Math.max(0,y/24))
    const z=266*t-128+(1-t)**3*(.0017*x*x-.105*x)
      -t**3*(.00125*x*x+.18*y)+lift*4*sin(.047*x+8*t)
    const pull=t-.43-.0021*x
    const rise=lift*(3*sin(x*.062-18*t)+1.6*cos(x*.128+32*t)
      +bell((x-28)/74)*(8*bell((pull-.08)/.069)-9*bell(pull/.051)))
    const drift=lift*(3.4*sin(22*t+.05*y)+1.6*cos(41*t-.017*x))
    return new T.Vector3(x+drift,Math.max(0,y+rise),z).multiplyScalar(.001)
  })
}

function bundle(p,cloth){
  // Closely spaced rows for the stitch channels at the two turned edges.
  const steps=[0,.013,.025,.032,.04,...Array.from({length:27},(_,i)=>(i+2)/30),
    .96,.968,.975,.987,1]
  const rows=steps.map(section), last=rows.length-1
  const across=[0], along=[0]
  // Measure the weave around the returns instead of projecting it from
  // above, which would smear the twill down each steep side of a pleat.
  for(let i=0;i<count;i++){
    const arc=rows.reduce((a,row)=>a+row[i].distanceTo(row[(i+1)%count]),0)
    across.push(across[i]+arc/rows.length)
  }
  for(let j=1;j<=last;j++){
    const arc=rows[j].reduce((a,v,i)=>a+v.distanceTo(rows[j-1][i]),0)
    along.push(along[j-1]+arc/count)
  }
  const colors=[]
  const body=sheet(p,cloth,count,last,(u,v,i,j)=>{
    const k=i%count, r=last-j, edge=Math.min(j,r)
    const shade=1-.34*bell((k-14)/2)-.42*bell((k-28)/2)-.29*bell((k-54)/2)
    const dye=shade*(edge===3?.59:edge<3?.90:1)
    colors.push(dye,dye,dye)
    return [...rows[r][k],across[i],along[last]-along[r]]
  },1,1,true)
  body.name='Collapsed folds · ink twill'
  const geo=body.geometry
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const binding=mat('denim',{color:0x3e3c53,roughness:.81,side:T.DoubleSide})
  for(const end of [0,last]){
    const row=rows[end]
    const rim=[[0,0],[.00034,.00029],[.00037,.00054],[.0001,.00075],[-.00032,.00075]]
    sheet(p,binding,count,rim.length-1,(u,v,i,j)=>{
      const k=(end?count-i:i)%count, [out,inset]=rim[j]
      const tangent=row[(k+1)%count].clone().sub(row[k]).normalize()
      tangent.add(row[k].clone().sub(row[(k+count-1)%count]).normalize())
      const n=new T.Vector3(-tangent.y,tangent.x,0).normalize()
      const q=row[k].clone().addScaledVector(n,-inset)
      q.z+=end?out:-out
      return [...q,end?across[count]-across[count-i]:across[i],.00065*j]
    },1,1,true).name='Turned fabric edge'
  }
  return rows
}

// The small opening silhouetted against the floor at 1:00. A strip of
// doubled cloth rolls over as it drops back into the fold.
function loop(p,rows){
  const points=[rows[5][46],new T.Vector3(.086,.094,-.109),
    new T.Vector3(.119,.103,-.097),new T.Vector3(.137,.09,-.066),
    new T.Vector3(.125,.084,-.022),rows[15][48]]
  const path=new T.CatmullRomCurve3(points)
  const width=[[0,0,1],[.16,.26,1],[.53,.6,.7],[.7,.58,.2],[.85,.05,.58],[.25,-.4,1]]
  const twist=new T.CatmullRomCurve3(width.map(v=>new T.Vector3(...v)))
  const cloth=mat('denim',{color:0x424059,roughness:.76,side:T.DoubleSide})
  const length=path.getLength()
  sheet(p,cloth,4,26,(u,v,i)=>{
    if(v===0||v===1){
      const edge=rows[(v?13:3)+i][v?48:46]
      return [...edge,.024*u,v*length]
    }
    const w=twist.getPoint(v).normalize(), d=u-.5
    const n=path.getTangent(v).cross(w).normalize()
    const q=path.getPoint(v).addScaledVector(w,.024*d)
      .addScaledVector(n,.004*d*d+(i===1||i===3?-.00045:0))
    return [...q,.024*u,v*length]
  }).name='Folded cloth loop'
}

export function floorFabric(g){
  const p=group(g,'Loose fabric beside the TV',1.043,0,-.256)
  const cloth=mat('denim',{color:0x47445e,roughness:.79,side:T.DoubleSide,vertexColors:true})
  const rows=bundle(p,cloth)
  loop(p,rows)
  return p
}
