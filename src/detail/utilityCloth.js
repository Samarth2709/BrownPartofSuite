import * as T from 'three'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mat } from '../kit.js'
import { sheet, pi } from '../common/forms.js'

const {sin,cos,exp}=Math
const bell=t=>exp(-t*t)

// Sections through each folded textile, in mm from the support. Walk the
// underside towards the viewer, then follow the lips back into each tuck.
// Z, height, relative tone, optional fraction of the slate border.
const yellow=[
  [-58,0,.75,1],[15,0,.75,1],[87,0,.75,1],[107,2,.9,1],
  [118,8,.98,1],[124,18,1,1],[125,29,1.04,1],[122,37,1,1],
  [116,42,.98,1],[107,44,.8,1],[95,45,.48,1],[116,49,.78,1],
  [127,52,.99,1],[130,57,1.04,1],[131,61,1.09,1],[131,63,1.04],
  [129,68,.97],[124,72,.86],[108,74,.51],[99,75,.44],
  [114,78,.77],[133,80,1],[140,84,1.09],[142,89,1.15],
  [141,94,1],[138,96,.87],[136,99,.97],[136,106,1.04],
  [132,117,1.06],[123,125,1.05],[108,128,1],[90,126,.95],
  [72,118,.9],[60,117,.88],[45,122,1],[22,126,1.02],
  [0,122,1],[-26,117,.96],[-51,118,.99],[-69,112,.97],
  [-78,99,.93],[-78,84,.94],[-69,69,.83],[-52,62,.52],
  [-70,58,.82,1],[-81,47,.93,1],[-83,26,1,1],[-79,12,.95,1],[-72,4,.9,1]
]
const purple=[
  [-21,0,.72],[2,0,.72],[22,0,.75],[30,2,.91],[34,6,1.01],
  [35,14,1],[32,21,.95],[27,25,.85],[16,27,.5],[11,30,.47],
  [23,29,.85],[32,30,1.09],[35,33,1.19],[34,36,1.08],
  [30,38,1],[24,38,.93],[23,41,.91],[28,50,1],[29,57,1.06],
  [26,64,1.11],[20,67,1.03],[14,65,.94],[9,57,.81],[6,46,.6],
  [3,55,.79],[1,70,1],[-4,78,1.06],[-13,82,1.05],[-21,79,1],
  [-28,71,.98],[-31,60,.94],[-29,45,.94],[-33,29,1],[-34,16,.99],
  [-30,6,.94]
]

// The middle fold runs diagonally back from the two bright corners visible
// at 18.5 s. Keep the weight behind the shelf tube and let just the upper
// turn project past it.
function shelf(x,z,y){
  const a=y/128, front=bell((z-124)/89)
  const hollow=bell((x+17+.18*(z-110)-.11*(y-94))/21)
  const crest=bell((x-31+.25*(z-102))/34)*front
  const pinch=bell((x+73-.28*(z-83)+.12*y)/10)
  const wave=sin(.077*x+.043*z-.049*y)+.54*cos(.12*x-.061*z+.028*y)
  const rise=9*bell((x+61)/32)-5*bell((x-81)/33)+6*sin(.048*z+.031*x)
  const height=y+a*(rise-41*hollow-9*pinch+3.6*wave+19*crest)
  const depth=z+front*(4.2*wave-29*hollow-6*pinch+5*sin(.036*x+.016*y))
    +4*sin(.056*x+.021*y)+a*12*crest
  return [height,depth,1-.16*hollow-.08*pinch+.022*wave]
}

// A loose length of plum knit pooled in the narrow space by the case.
// The leading edge rolls out while the taller back fold falls sideways.
function floor(x,z,y){
  const a=y/82, tuck=bell((x-38-.39*y-.42*z)/24)
  const curl=sin(.041*x+.057*y)+.44*cos(.096*x-.08*z)
  const height=y*(.83+.13*cos(.037*x-.044*z)-.17*sin(.016*x)-.22*tuck)
    +a*(3.4*curl+4.7*sin(.056*x+.07*z))
  const depth=z*(.94+.052*sin(.048*x+.065*y))+3.8*curl-6*a*tuck+1.8*sin(.018*x)
  const edge=x-124+.13*y+.09*z
  return [height,depth,1+.034*curl+.22*bell(edge/6)-.12*tuck]
}

function folded(parent,profile,half,cy,cz,n,shape,finish,color){
  const m=profile.length, dye=new T.Color(color), border=new T.Color(0x687383)
  const rows=[],arc=new Float32Array(m+1),colors=[],width=[0]
  for(let j=0;j<=n;j++){
    const x=half*cos(pi*j/n)
    const end=Math.min(j,n-j)
    const scale=[.24,.54,.77,.91,.98][end]??1
    const row=profile.map(([z,y,t,b=0])=>{
      const [h,d,k]=shape(x,z,y)
      const tint=dye.clone().lerp(border,b).multiplyScalar(k*t)
      return {p:new T.Vector3(x,cy+(h-cy)*scale,cz+(d-cz)*scale),tint}
    })
    rows.push(row)
    // One common yarn coordinate around the folds, even at the pinched ends.
    if(end>=5)for(let i=1;i<=m;i++)arc[i]+=row[i-1].p.distanceTo(row[i%m].p)/(n-9)
    if(j)width.push(width[j-1]+row.reduce((d,{p},i)=>d+p.distanceTo(rows[j-1][i].p),0)/m)
  }
  for(let i=1;i<=m;i++)arc[i]+=arc[i-1]
  const body=sheet(parent,mat(finish,{color:0xffffff,vertexColors:true}),m,n,(u,v,i,j)=>{
    const {p,tint}=rows[j][i%m]
    colors.push(tint.r,tint.g,tint.b)
    return [p.x,p.y,p.z,arc[i]*.001,width[j]*.001]
  })
  body.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))

  // Close the turned-in ends with a separate UV projection. Triangulate
  // their actual outlines so that the openings between folds stay hollow.
  const cap=new T.BufferGeometry(),pos=[],uv=[],tints=[],indices=[]
  for(const j of [0,n]){
    const start=pos.length/3
    const loop=rows[j].map(({p,tint})=>{
      pos.push(p.x,p.y,p.z)
      uv.push(p.y*.001,(j ? -p.z : p.z)*.001)
      tints.push(tint.r,tint.g,tint.b)
      return new T.Vector2(p.y,p.z)
    })
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(loop,[]))
      indices.push(start+a,start+(j?c:b),start+(j?b:c))
  }
  cap.setIndex(indices)
  cap.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  cap.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  cap.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  cap.computeVertexNormals()
  // Work in mm until the normal split so the two sides of a narrow lip
  // remain distinct, while the weave seam and the rounded ends stay smooth.
  const shell=mergeGeometries([body.geometry,cap])
  body.geometry=mergeVertices(toCreasedNormals(shell,pi*.48),1e-6).scale(.001,.001,.001)
}

export function utilityCloth(g,h){
  const towel=group(g,'Folded yellow terry with a slate border',.002,.2475,0)
  folded(towel,yellow,122,50,18,36,shelf,'terry',0xdec053)
  const knit=group(h,'Plum knit at the foot of the stand',9.263,0,1.071,pi)
  folded(knit,purple,177,26,0,34,floor,'cotton',0x503e69)
}
