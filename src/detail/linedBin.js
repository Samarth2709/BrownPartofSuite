import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {block, group, mat} from '../kit.js'
import {sheet, tau} from '../common/forms.js'

const {abs, sin, cos, exp, hypot, max} = Math
const bell = t => exp(-t*t)

// Rounded, very slightly bowed panels. Sections below are in millimetres.
// Use the same radial lines for the basket, stretched film and packed paper.
function section(a,w,y,d) {
  const x=sin(a),z=cos(a),r=(abs(x)**5.6+abs(z)**5.6)**(-1/5.6)
  return [x*r*w,y,z*r*d]
}

function wrap(p,name,m,n,count,point,band) {
  const last=[],along=Array(n+1).fill(0)
  // A fixed perimeter keeps vertical texels aligned through the gathers.
  // Use a planar projection instead on the crumpled top of the pile.
  const around=[0]
  if(band!==undefined){
    let prev=point(0,band)
    for(let i=1;i<=n;i++){
      const q=point(tau*(i%n)/n,band)
      around[i]=around[i-1]+hypot(q[0]-prev[0],q[2]-prev[2])
      prev=q
    }
  }
  const obj=sheet(p,m,n,count-1,(u,v,i,j)=>{
    const [x,y,z]=point(tau*(i%n)/n,j)
    if(band===undefined)return [x*.001,y*.001,z*.001,x*.001,-z*.001]
    if(j)along[i]+=hypot(x-last[i][0],y-last[i][1],z-last[i][2])
    last[i]=[x,y,z]
    return [x*.001,y*.001,z*.001,around[i]*.001,along[i]*.001]
  },1,1,true)
  obj.name=name
  return obj
}

// Keep the UV seam around the walls out of the end faces. A centre fan
// also accommodates the concave outline left by the folds in the paper.
function cap({geometry},n,row) {
  const {position,normal,uv}=geometry.attributes
  const pos=Array.from(position.array),norm=Array.from(normal.array)
  const tex=Array.from(uv.array),index=Array.from(geometry.index.array)
  const c=position.count,start=row*(n+1),dir=row?1:-1
  for(let i=-1;i<n;i++) {
    const x=i<0?0:position.getX(start+i),z=i<0?0:position.getZ(start+i)
    pos.push(x,position.getY(start),z)
    norm.push(0,dir,0)
    tex.push(x,-dir*z)
    if(i<0)continue
    const a=c+1+i,b=c+1+(i+1)%n
    if(row)index.push(c,a,b)
    else index.push(c,b,a)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geometry.setIndex(index)
}

function basket(g) {
  const plastic=mat('plastic',{color:0x161519,roughness:.46})
  // Recessed underside, bearing ring, heel, wall draft and turned rim.
  const rows=[
    [84,3,97],[88,0,101],[94,0,107],[97,1.5,110],[99,5,112],
    [100,13,113],[100.6,21,113.7],[125,354,141],[125.7,363,141.7],
    [127,365,143],[133,366,149],[135,368.5,151],[135,377,151],
    [133,380,149],[131,381,147],[125,381,141],[122,378,138],
    [122,364,138],[96,12,109]
  ]
  const n=32
  const body=wrap(g,'Moulded wastebasket',plastic,n,rows.length,(a,j)=>section(a,...rows[j]),7)
  cap(body,n,0)
  cap(body,n,rows.length-1)
}

const segments=64
const seat=[102,331]

function liner(g) {
  const film=mat('vinyl',{color:0x1a1a1d,roughness:.295,metalness:0,side:T.DoubleSide})
  // Half-width, height, share of hem drop, pleat depth. Follow the tucked
  // edge out and up over the lip, then into the dark gap around the paper.
  const rows=[
    [126,315,1,.30],[133,307,1,.60],[140,306,1,.76],[143,310,.97,.94],
    [140,320,.88,1],[138,329,.72,.77],[144,337,.61,1],[147,343,.53,1],
    [141,354,.34,.85],[141,363,.20,.68],[139,374,.06,.39],[136,382.5,0,.28],
    [129,381,0,.20],[125,384,0,.28],[118,381,0,.46],[114,370,0,.55],
    [110,356,0,.73],[107,343,0,.49],[...seat,0,0]
  ]
  wrap(g,'Black liner and loose turned cuff',film,segments,rows.length,(a,j)=>{
    const [w,h,hang,amp]=rows[j]
    const right=bell((a-1.06)/.43),left=bell((a-5.42)/.31)
    const sag=10*sin(3*a-1.4)+5*cos(7*a-.6)+3*sin(12*a)-31*right+5*left
    const fold=5*sin(8*a+5*hang)+3.1*cos(15*a-4*hang)+2.2*sin(23*a+8*hang)
    // Excess film catches on the near corners. One side pulls down in a
    // diagonal and the other flares out just below the lip.
    const ear=j<12?14*right*bell((hang-.62)/.33)+21*left*bell((hang-.38)/.24):0
    const pinch=sin(4*a+hang*8)+.53*cos(11*a-6*hang)
    const r=w+amp*(fold+3*pinch)+ear
    // The taut shoulder seats on the four flats and lifts over the corners.
    if(j===12)return section(a,w,h+(1-cos(4*a))*(1.05+.45*sin(13*a)),w+16)
    const y=h+hang*sag+amp*(2.3*sin(14*a+hang*6)+1.5*cos(27*a))
    const width=j<12?max(r,y>365?135.6:126.5):j>13?Math.min(r,120):r
    return section(a,width,y,width+16)
  },12)
}

function contents(g) {
  // A compressed layer sits in the bottom of the visible liner pocket.
  // Its centre supports the curled sheets, whose ends tuck into the creases.
  const base=mat('paper',{color:0xbab6ad})
  const rows=[[...seat,0],[99,347,4],[93,359,7],[72,368,7],[48,373,7],[25,370,5],[10,369,0]]
  const heap=wrap(g,'Compressed paper',base,segments,rows.length,(a,j)=>{
    const [w,h,depth]=rows[j],q=j*.85
    const wrinkle=sin(5*a+q)+.64*cos(9*a-q)+.54*sin(3*a-2*q)
    const r=w+depth*.29*wrinkle
    return section(a,r,h+depth*wrinkle,r+16*w/seat[0])
  })
  cap(heap,segments,rows.length-1)

  const white=mat('paper',{color:0xf3f1ec,side:T.DoubleSide,roughness:.94})
  const ivory=mat('paper',{color:0xe6e2d9,side:T.DoubleSide,roughness:.91})
  // Pairs of edge points describe the path of each folded napkin across
  // the heap. Displace the ridge as the paper buckles. Short returns at
  // the free edges roll the exposed ply back underneath the napkin.
  function scrap(m,seed,rails,reverse=false) {
    const path=[0]
    for(let j=1;j<rails.length;j++){
      const [a,b,c,d,e,f]=rails[j].map((x,k)=>x-rails[j-1][k])
      path.push(path[j-1]+.5*(hypot(a,b,c)+hypot(d,e,f)))
    }
    const strip=sheet(g,m,12,rails.length-1,(u,_,i,j)=>{
      const v=path[j]/path.at(-1)
      const [x,y,z,X,Y,Z,lift]=rails[j]
      const ridge=.46+.16*sin(4*v+seed)
      const arch=1-abs(u-ridge)/(u<ridge?ridge:1-ridge)
      const wave=sin(11*u+3*v+seed)+.6*cos(19*u-6*v+seed)
      const px=x+(X-x)*u+1.9*wave
      const py=y+(Y-y)*u+lift*arch+2.8*wave
      const pz=z+(Z-z)*u+2.3*sin(5*v+8*u+seed)+.29*lift*arch
      return [px*.001,py*.001,pz*.001,(reverse?1-u:u)*.095,path[j]*.001]
    })
    if(reverse)strip.geometry.index.array.reverse()
    strip.geometry=toCreasedNormals(strip.geometry,1.08)
    strip.name='Folded paper towel'
  }
  scrap(ivory,1,[
    [-69,342,-43, -7,339,-42,5],[-82,375,-50, 26,374,-46,12],
    [-84,397,-69, 24,381,-77,17],[-72,401,-84, 11,403,-91,9],
    [-55,417,-90, 4,405,-97,3],[-66,444,-114, -12,416,-107,-6],
    [-66,443,-116, -12,415,-109,-6],[-64,437,-114, -10,411,-107,-6]
  ])
  scrap(white,3,[
    [15,338,-83, 28,353,-2,3],[34,376,-97, 29,373,-1,-7],
    [45,411,-109, 36,394,3,-11],[56,408,-90, 66,389,7,14],
    [67,437,-71, 75,404,-14,-8],[85,422,-68, 94,395,-24,-9],
    [92,393,-68, 93,380,-4,1],[92,348,-65, 84,347,-8,6]
  ])
  scrap(ivory,6,[
    [48,342,12, 86,344,10,1],[33,378,28, 92,388,35,9],
    [39,390,37, 89,396,51,-8],[26,402,55, 91,403,69,-14],
    [29,388,81, 88,396,95,6],[24,395,117, 67,378,109,10],
    [24,393,119, 67,376,109,10],[25,389,114, 68,374,105,10]
  ],true)
  scrap(white,2,[
    [-86,346,15, -25,349,6,2],[-93,375,26, 0,382,9,8],
    [-66,399,36, 15,392,18,14],[-68,408,50, 18,415,32,6],
    [-72,403,70, 0,404,50,9],[-92,391,102, -19,387,69,13],
    [-92,389,103, -20,385,69,13],[-88,387,99, -18,383,65,13]
  ],true)
  scrap(white,4,[
    [-14,343,-33, 13,345,5,3],[-14,380,-37, 26,383,22,-8],
    [-27,410,-35, 18,426,19,-12],[-40,413,-43, -5,418,29,9],
    [-69,413,-48, -32,407,14,10],[-103,432,-51, -61,407,6,-7],
    [-98,404,-22, -85,400,18,-5]
  ],true)
}

export function linedBin(p,x,z) {
  const g=group(p,'Small wastebasket',x,0,z,.12)
  block(g,0,.186,0,.26,.372,.247)
  basket(g)
  liner(g)
  contents(g)
  return g
}
