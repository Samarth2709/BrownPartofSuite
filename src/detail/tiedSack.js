import * as T from 'three'
import {block, group, mat, mesh} from '../kit.js'
import {tau} from '../common/forms.js'

const {abs, cos, exp, hypot, min, sin} = Math
const bell = x => exp(-x*x)
const mix = (a,b,t) => a+(b-a)*t

// Sections in the sack's local millimetres. From the low, loose corner
// around the wall side and back along the face visible from the kitchen.
// X/Z at the belly, then X/Y/Z at the shoulder of the contents.
const sections = [
  [  9, 210,   21,153, 190], [ 95, 211,   98,174, 187],
  [163, 181,  153,183, 158], [201, 117,  195,202, 102],
  [215,  28,  199,232,  32], [190, -72,  170,245, -54],
  [140,-179,  128,262,-152], [ 80,-217,   87,254,-199],
  [  4,-237,   14,250,-212], [-82,-246,  -61,240,-214],
  [-171,-224, -129,215,-177], [-201,-168, -148,195,-129],
  [-198, -85, -162,184, -67], [-178, -12, -159,178,   4],
  [-144,  96, -120,163,  80], [ -82, 169,  -68,154, 136]
]

// Radius, fraction of shoulder height, blend to shoulder, spread of
// the flattened gusset. The two close returns form the weld at the toe.
const side = [
  [.77,0,0,0], [.865,0,0,.53], [.905,.012,0,.88], [.922,.038,0,1],
  [.925,.054,0,.98], [.923,.067,0,.9], [.917,.089,0,.64],
  [.944,.128,0,.17], [.983,.208,0,0], [1,.323,0,0],
  [1.006,.448,.045,0], [.999,.598,.10,0], [.978,.692,.18,0],
  [.992,.749,.26,0], [1,.825,.43,0], [1,.926,.65,0], [1,1,1,0]
]

// Progress towards the tie, elevation gained and normal displacement
// available to the pleats. The broad faces pull tight over the contents.
const crown = [
  [.047,.115,1], [.112,.195,1], [.178,.26,1], [.246,.332,1],
  [.31,.381,1], [.375,.421,1], [.442,.475,.97], [.512,.529,.91],
  [.582,.587,.83], [.652,.638,.75], [.719,.68,.67], [.78,.732,.59],
  [.845,.79,.5], [.91,.865,.4], [.968,.952,.28], [1,1,.15]
]

// The pinches do not radiate equally. Some end partway up the shoulder,
// others fan out from the twist. Sector, drift, half width, depth, peak,
// run. The displaced bank beside each channel catches a thin reflection.
const pleats = [
  [  .24, .57,.22,14,.47,.53], [ 1.34,-.09,.18, 9,.78,.32],
  [ 2.68, .37,.26,13,.36,.44], [ 3.86, .16,.18, 9,.7,.32],
  [ 5.21,-.26,.28,16,.46,.41], [ 6.6,  .3,.17,12,.7,.58],
  [ 8.45, .46,.18,14,.56,.41], [ 9.7, -.3,.25,11,.21,.43],
  [10.35, .25,.17,14,.61,.46], [11.18,-.3,.23,21,.37,.42],
  [11.67, .21,.16, 9,.74,.32], [12.61, .6,.19,18,.42,.58],
  [13.03, .43,.17,13,.35,.32], [13.85,.19,.2, 15,.64,.39],
  [14.72,-.16,.22,21,.33,.44], [15.35,.22,.17,11,.68,.37]
]

function body() {
  const rim = k => new T.CatmullRomCurve3(sections.map(s =>
    k ? new T.Vector3(s[2],s[3],s[4]) : new T.Vector3(s[0],0,s[1])),true)
  const waist=rim(0), shoulder=rim(1)
  const rows=Array.from({length:side.length+crown.length},()=>[])
  for(let i=0;i<96;i++) {
    const u=i/96, a=tau*u, t=u*16
    const base=waist.getPoint(u), high=shoulder.getPoint(u)
    const toe=bell((t>8?t-16:t)/.48)
    const nx=sin(a), nz=cos(a)
    const gather=sin(7*a-.3)+.63*cos(11*a+.8)+.35*sin(17*a)
    for(const [j,[r,h,b,spread]] of side.entries()){
      const load=min(1,h*5)
      const line=h-.36-.117*sin(2*a+1.3)-.09*cos(a*3)+.037*sin(7*a)
      const lip=bell((line+.105)/.085)-1.5*bell(line/.077)
      const slack=sin(a*4+5*h)+.56*sin(7*a-10*h)+.23*cos(14*a+15*h)
      const ripple=abs(sin(8*a-3*h+sin(a*3+h*6)))-.65
      const d=load*(5.2*slack+8*lip+7.5*ripple+4*b*gather)
      const x=r*mix(base.x,high.x,b)+nx*d-5*spread*toe
      const z=r*mix(base.z,high.z,b)+nz*d+79*spread*toe
      const y=h*high.y+load*(4*slack+2.1*sin(15*a-h*6)+2*gather)
      const weld=j===4 ? .63 : j===5 ? 1.14 : 1
      rows[j].push([x,y*(1-.59*toe*spread),z,weld*(.97+.09*lip+.06*ripple)])
    }
    for(const [j,[s,rise,amp]] of crown.entries()){
      let fold=0
      for(const [at,bend,w,d,peak,run] of pleats){
        const gap=t-at-bend*s-.062*sin(8*s+at)
        const v=(gap-16*Math.round(gap/16))/w
        fold+=d*bell((s-peak)/run)*(.56*bell((v-1.22)/1.08)-bell(v))
      }
      const pull=sin(9*a+2.2*s+.5*sin(5*a-6*s))
      const fine=abs(sin(11*a+sin(a*4-4*s)+1.5*s))-.63
      // The weight at the front has drawn two diagonal folds across
      // the long face. Let the mesh turn along both folded edges.
      const along=(t<5.52?t+16:t)-13.52
      const cross=bell((along/2.58)**2)
      const drift=-cross*along*.105*sin(Math.PI*s)**.8
      const ridge=cross*(12*bell((s-.115)/.068)-12*bell((s-.186)/.06)
        +17*bell((s-.297)/.066)-15*bell((s-.383)/.068))
      const d=amp*(fold*(1-.91*cross*bell((s-.3)/.45))+3.7*pull+4.5*fine+2.2*sin(4*a-14*s))
      const x=mix(high.x,101+nx*19,s+drift)
      const z=mix(high.z,-62+nz*22,s+drift)
      const y=mix(high.y,359,rise+.79*drift)+16*sin(Math.PI*s)*(1+.42*sin(a*3-1))
      const steep=.73-.53*sin(Math.PI*s)
      const bank=d*steep+ridge*.37
      rows[j+side.length].push([x+nx*bank,y+ridge*.81+d*(1-.61*steep),z+nz*bank,
        .98+fold*.006+.05*fine+.008*ridge])
    }
  }
  return rows
}

// A folded, hollow mouth flares out of the cinch, leaning back to the
// left. The rim turns back inside the film and closes deep in the throat.
function mouth() {
  const path=[
    // centre X/Y/Z, radii, offset from vertical across the opening
    [102,354,-62,15,14,0], [103,370,-62,23,16,2],
    [101,385,-59,30,21,3], [ 95,395,-57,42,23,3],
    [ 88,408,-53,50,27,4], [ 80,418,-53,58,30,6],
    [ 77,429,-53,65,32,9], [ 76,436,-53,68,31,11],
    [ 74,440,-54,70,32,12], [73,442,-55,70,33,12],
    [ 73,443,-55,67,31,12]
  ]
  for(const j of [7,6,5,4,3,2]){
    const [x,y,z,w,h,b]=path[j]
    path.push([x,y,z,w*.86,h*.86,b])
  }
  return path.map(([cx,cy,cz,w,h,b],j)=>Array.from({length:40},(_,i)=>{
    const a=i*tau/40, p=(cy-385)/55, f=a+.23*p
    const ripple=sin(6*f+1)+.53*sin(a*9+p)+.46*cos(a*4-p*1.4)
    const r=1+.148*ripple+.102*cos(3*a+2*p)
    const x=cx+r*w*sin(a), z=cz+r*h*cos(a)+.17*(x-cx)
    const y=cy+b*(.64*cos(a)-.46*sin(a)+.52*ripple)+8*p
    return [x,y,z,(j>10 ? .65 : .99)+.09*ripple]
  }))
}

// The cinched strip crosses itself in front, tucks under the back and
// reappears as the stubby, doubled-over end to the right. The last two
// numbers are half width across the roll and thickness into the knot.
function tie(){
  const path=[
    [91,352,-88,11,9], [77,349,-76,11,10], [72,347,-55,12,11],
    [81,348,-36,12,10], [103,355,-30,14,11], [130,370,-40,14,11],
    [139,372,-62,16,12], [129,371,-85,15,12], [101,376,-95,15,11],
    [68,384,-88,14,10], [52,387,-60,14,11], [63,383,-31,14,10],
    [94,373,1,15,10], [125,358,-2,16,10], [155,357,-22,17,9],
    [170,366,-44,20,7], [182,377,-61,20,6], [186,390,-78,15,4]
  ]
  const curve=k=>new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p.slice(k,k+3))),false,'catmullrom')
  const cord=curve(0), section=curve(3)
  return Array.from({length:43},(_,j)=>{
    const t=j/42,p=cord.getPoint(t),axis=cord.getTangent(t),r=section.getPoint(t)
    const across=new T.Vector3(0,1,0).cross(axis).normalize()
    across.applyAxisAngle(axis,.35*sin(10*t)+1.6*t**7)
    const up=axis.clone().cross(across)
    return Array.from({length:14},(_,i)=>{
      const a=i*tau/14
      const pinch=sin(5*a+8*t)+.46*sin(3*a-19*t)+.3*cos(19*t+2*a)
      const q=p.clone().addScaledVector(across,r.y*cos(a)*(1+.27*pinch))
        .addScaledVector(up,r.x*sin(a)*(1+.21*pinch))
      return [...q,.94+.088*pinch]
    })
  })
}

// Wrapped sections in increasing order. Use physical lengths for the UVs
// and angle-limited smoothing so that a narrow return retains a dark edge.
function film(g,name,rows,material){
  const n=rows[0].length, positions=[], colors=[], uv=[], index=[]
  const add=([x,y,z,c],u,v)=>{
    positions.push(.001*x,.001*y,.001*z)
    colors.push(c,c,c)
    uv.push(.001*u,.001*v)
    return positions.length/3-1
  }
  const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  let length=0
  const width=rows.map(row=>row.reduce((sum,p,i)=>sum+distance(p,row[(i+1)%n]),0))
  const span=Math.max(...width)
  rows.forEach((row,j)=>{
    if(j)length+=row.reduce((s,p,i)=>s+distance(p,rows[j-1][i]),0)/n
    for(let i=0;i<=n;i++){
      const k=add(row[i%n],span*i/n,length)
      if(j&&i)index.push(k-n-2,k-n-1,k-1,k-1,k-n-1,k)
    }
  })
  for(const top of [false,true]){
    const j=top?rows.length-1:0, start=j*(n+1)
    const center=[0,1,2].map(k=>rows[j].reduce((s,p)=>s+p[k],0)/n)
    const k=add([...center,.65],span*.5,top?length+width[j]/tau:-width[j]/tau)
    for(let i=start;i<start+n;i++) index.push(k,top?i:i+1,top?i+1:i)
  }
  const tri=new T.Triangle(),normal=new T.Vector3(),normals=[]
  const sums=Array.from({length:positions.length/3},()=>new T.Vector3())
  const face=i=>{
    tri.a.fromArray(positions,3*index[i])
    tri.b.fromArray(positions,3*index[i+1])
    tri.c.fromArray(positions,3*index[i+2])
    return tri.getNormal(normal)
  }
  for(let i=0;i<index.length;i+=3){
    face(i)
    for(let j=i;j<i+3;j++) sums[index[j]].add(normal)
  }
  for(let k=0;k<rows.length*(n+1);k+=n+1){
    sums[k].add(sums[k+n])
    sums[k+n].copy(sums[k])
  }
  for(const v of sums) v.normalize().toArray(normals,normals.length)
  for(let i=0;i<index.length;i+=3){
    face(i)
    for(let j=i;j<i+3;j++){
      const k=index[j]
      if(sums[k].dot(normal)>.61)continue
      index[j]=positions.length/3
      positions.push(...positions.slice(k*3,k*3+3))
      colors.push(...colors.slice(k*3,k*3+3))
      uv.push(uv[k*2],uv[k*2+1])
      normals.push(...sums[k].clone().lerp(normal,.52).normalize())
    }
  }
  const geo=new T.BufferGeometry()
  for(const [key,data,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
  geo.setIndex(index)
  mesh(g,material,geo).name=name
}

export function tiedSack(g){
  const bag=group(g,'Tied waste sack',.048,0,.518,.35)
  block(bag,0,.149,0,.359,.298,.418)
  const plastic=mat('vinyl',{color:0x1d1c1b,metalness:0,roughness:.31,vertexColors:true})
  film(bag,'Loaded sack and flattened weld',body(),plastic)
  film(bag,'Folded mouth and turned lip',mouth(),plastic)
  film(bag,'Twisted overhand knot',tie(),plastic)
  return bag
}
