import * as T from 'three'
import {group, mat} from '../kit.js'
import {seeded, sheet, tau} from '../common/forms.js'

const {sin,cos,exp,min}=Math
const bell=x=>exp(-x*x)
const width=1.152, height=.436

// Free edge in mm, [x, drop from ceiling, z]. The front lip lifts over
// the longer back corner. The two do not meet, even at the narrow ends.
const rim=new T.CatmullRomCurve3([
  [-39,521,-48],[-9,482,-59],[30,453,-75],[66,455,-90],
  [105,456,-69],[137,462,-53],[172,467,-36],[192,481,-22],
  [211,476,2],[188,463,23],[174,468,55],[145,467,66],
  [108,479,82],[62,485,92],[17,468,81],[31,400,129],
  [-2,413,138],[-29,464,123],[-56,498,106],[-91,472,88],
  [-123,459,94],[-153,453,83],[-171,439,59],[-188,450,29],
  [-207,444,9],[-199,427,-16],[-169,431,-32],[-149,428,-55],
  [-121,435,-73],[-92,448,-79],[-77,465,-68],[-61,495,-51]
].map(v=>new T.Vector3(...v)),true,'catmullrom',.41)

// Height fraction, outward relief (mm), distance along the cloth at
// the turn. The last few rows round over and return inside the shade.
const rows=[
  [0,0],[.005,1.3],[.014,1.7],[.023,0],[.039,-.4],
  ...Array.from({length:18},(_,j)=>[.065+.052*j,0]),
  [.976,0],[.98,-.5],[.985,.25],[.997,.56],
  [1,-.35,1],[.999,-1.55,1.003],[.995,-2.1,1.007],[.98,-2.3,1.022]
]
const end=rows.at(-1)[2]

// A deep pleat just right of centre runs out into the lifted lip.
function pleat(u,t) {
  return bell((u-.435-.034*t*t)/(.012+.005*t))
}

function drape(u,v,i,j) {
  const [t,relief,s=t]=rows[j], a=tau*(u-.5)
  const {x,y,z}=rim.getPoint(u)
  const release=T.MathUtils.smoothstep(t,.035,.43)
  const loose=release*(1-t**3)
  const wave=7.8*sin(7*a+1.5*t)+4.3*sin(11*a-2.6*t+.4)
    +2.3*cos(17*a+3*t)+1.4*sin(6*a+21*t)
  const hem=t>=.976
  const dr=(hem?0:relief)+loose*(wave-19*pleat(u,t))
  const sweep=t*t*(2-t)
  const rx=175-5*release, rz=175-32*release
  let X=-sin(a)*(rx*(1-sweep)+dr)+x*sweep+5*loose
  let Z=cos(a)*(rz*(1-sweep)+dr)+z*sweep
  if(hem){
    // Follow the folded edge around the dart, where a radial inset
    // would run through the adjacent layer.
    const tangent=rim.getTangent(u%1)
    const scale=relief/Math.hypot(tangent.x,tangent.z)
    X+=scale*tangent.z
    Z-=scale*tangent.x
  }
  const drop=23+436*t+(y-459)*t**3
  return [X*.001,-drop*.001,Z*.001,width*u,height*s]
}

let fabric
function textile() {
  if(fabric) return fabric
  // Reflected light uses the common cotton maps. Vary transmission too,
  // including the doubled hem, the thinner corner and the individual yarns.
  const w=768,h=320, data=new Uint8ClampedArray(w*h*4), random=seeded(147)
  const warp=Array.from({length:w},(_,i)=>{
    const u=(i+.5)/w, a=tau*(u-.5), seam=u>.5?u-1:u
    return {u,a,yarn:random()-.5,top:bell((u-.5)/.109),side:bell(cos(a)/.38),
      crease:bell((u-.426)/.013),back:bell(seam/.035),lip:bell((seam-.05)/.031),tip:bell(seam/.013)}
  })
  for(let j=0;j<h;j++){
    const t=(j+.5)*end/h, weft=random()-.5
    const lamp=bell((t-.015)/.134)
    const falloff=.76+1.33/(1+3.5*t*t)
    const band=1-.48*T.MathUtils.smoothstep(t,.976,.984)-.20*bell((t-.979)/.004)
    const overlap=.29*T.MathUtils.smoothstep(t,.4,.72)
    const through=.65*bell((t-.93)/.097), inside=bell((t-.796)/.092)
    const thin=T.MathUtils.smoothstep(t,.954,.979)
    for(let i=0;i<w;i++){
      const thread=warp[i], {u,a}=thread
      const crown=lamp*thread.top
      const grain=1+.096*thread.yarn+.069*weft+.125*(random()-.5)
      const folds=.92+.126*sin(7*a+1.5*t)+.067*sin(11*a-2.6*t+.4)
        -.50*pleat(u,t)*min(1,t*4)-(.135+.26*t)*thread.side-overlap*thread.crease
      const lip=thread.back*through+thread.lip*inside
      const tip=thread.tip*thin
      const value=grain*band*folds*falloff
      const k=4*(j*w+i)
      data[k]=69*(value+2.12*crown+1.37*lip+2.9*tip)
      data[k+1]=244*(grain*crown**2+.027*lip+.83*tip)
      data[k+2]=210*(.003*value+grain*crown**1.55+.132*lip+.78*tip)
      data[k+3]=255
    }
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
  map.name='Crimson cotton · transmitted light'
  map.wrapS=T.RepeatWrapping
  map.repeat.set(1/width,1/(height*end))
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  fabric=mat('cotton',{side:T.DoubleSide,color:0xab0615,normalScale:new T.Vector2(.46,.46),
    emissive:0xffa7c8,emissiveIntensity:3.7,userData:{noBake:true}}).clone()
  fabric.emissiveMap=map
  return fabric
}

export function redShade(p) {
  const g=group(p,'Red cotton shade')
  g.userData.noBake=true
  sheet(g,textile(),128,rows.length-1,drape,width,height,true).name='Gathered cloth and turned hem'
  return g
}
