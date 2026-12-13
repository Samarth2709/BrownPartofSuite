import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded, tau } from '../common/forms.js'
import { L } from '../layout.js'

// Each section locates a pair of heat-welded edges. X, Z and elevation
// above the floor, half width, trapped air depth on each side (mm), roll.
// The profiles taper down to narrow folded ends at both welds.
const lobes = [
  ['Flattened against the back wall',32, .48, [
    [380, 40, 26,14, 0,-12], [410, 84, 51,57,40,-19],
    [423,169, 62,78,52,-13], [433,260, 60,73,49,-19],
    [443,334, 53,61,42,-27], [434,388, 32,18, 0, -5]
  ]],
  ['Buckled return',28, .79, [
    [210,149, 19,17, 0, 16], [230,198, 35,46,35,  8],
    [247,265, 57,46,39,-12], [236,329, 48,45,41,  8],
    [194,362, 34,39,31, 21], [145,370, 18,18, 0, 19]
  ]],
  ['Loose curled end',26, .52, [
    [111, 22, 21,20, 0, 15], [ 89, 65, 39,51,34,  4],
    [ 77,127, 56,57,49,-11], [ 63,182, 54,51,45,-16],
    [ 66,244, 36,44,32, -6], [ 92,284, 21,12, 0,-32]
  ]],
  ['Crumpled tail by the skirting',26, 1.3, [
    [477,416, 17,12, 0, 32], [495,466, 37,55,35,  0],
    [511,515, 40,57,32, -7], [531,561, 57,72,38,-41],
    [547,622, 79,74,45,-52], [538,693, 19,42,21, -7],
    [546,724,  4,18, 0, 14]
  ]],
  ['Folded arch',50, .8, [
    [ 38,523, 32,24, 0,  4], [ 96,514, 56,51,53, 32],
    [170,516, 55,53,52, 22], [229,536, 92,50,42,  7],
    [264,597,118,55,47,-21], [262,674,120,54,53,-30],
    [231,752, 64,58,56, -4], [180,785, 48,45,47, 20],
    [141,792, 31,25,17, 17], [111,789, 17,10, 0, -6]
  ]],
  ['Indented diagonal fold',26, .93, [
    [ 30,432,  7,16, 0, 15], [ 54,491,128,43,38, 27],
    [ 83,557,156,54,47, 11], [126,614,124,52,49,-28],
    [157,667, 77,39,37,-40], [163,714, 14,11, 0,-38]
  ]],
  ['Rolled outer lip',24, .7, [
    [ 42,578, 19,17, 0,-11], [ 58,629, 43,42,35,-18],
    [ 58,685, 54,46,47,-12], [ 65,737, 43,41,31, 11],
    [ 77,788, 42,39,33, 44], [ 73,836, 34,16, 0, 35]
  ]]
]

// Hermite interpolation with one-sided tangents at the cut ends.
function sample(rows,t) {
  const i=Math.min(Math.floor(t),rows.length-2), u=t-i
  const a=rows[i-1], b=rows[i], c=rows[i+1], d=rows[i+2]
  return b.map((v,j)=>{
    const m=a ? (c[j]-a[j])*.5 : c[j]-v
    const n=d ? (d[j]-v)*.5 : c[j]-v
    return v+(c[j]-v)*u*u*(3-2*u)+u*(1-u)*((1-u)*m-u*n)
  })
}

// Distance between the nearest two cell fronts gives sharp valley lines.
// Stretch cells along the taut centre of the film and bunch up at the weld.
function wrinkles(rand,length) {
  const seeds=[]
  for(let i=-1;i<=Math.ceil(length/48);i++) for(let j=-3;j<=2;j++)
    seeds.push([(i+rand())*48,(j+rand())*34])
  return (s,w)=>{
    let a=Infinity,b=Infinity
    for(const [x,y] of seeds){
      const d=(x-s)**2+(y-w)**2
      if(d<a){b=a;a=d}
      else if(d<b)b=d
    }
    const gap=Math.sqrt(b)-Math.sqrt(a)
    return 1-2*Math.exp(-gap*.115)
  }
}

// Keep a smooth reflection on the balloon faces, but split the normal where
// the film doubles back sharply. A shared average here would shade the back
// of the flange as if it faced the light.
function creaseNormals(positions,uv,colors,indices) {
  const sums=Array.from({length:positions.length/3},()=>new T.Vector3())
  const tri=new T.Triangle(), face=new T.Vector3()
  function direction(i) {
    tri.a.fromArray(positions,3*indices[i])
    tri.b.fromArray(positions,3*indices[i+1])
    tri.c.fromArray(positions,3*indices[i+2])
    return tri.getNormal(face)
  }
  for(let i=0;i<indices.length;i+=3){
    direction(i)
    for(let j=i;j<i+3;j++)sums[indices[j]].add(face)
  }
  const normals=[]
  for(const n of sums)n.normalize().toArray(normals,normals.length)
  for(let i=0;i<indices.length;i+=3){
    direction(i)
    for(let j=i;j<i+3;j++){
      const k=indices[j]
      if(sums[k].dot(face)>.68)continue
      indices[j]=positions.length/3
      positions.push(positions[3*k],positions[3*k+1],positions[3*k+2])
      colors.push(colors[3*k],colors[3*k+1],colors[3*k+2])
      uv.push(uv[2*k],uv[2*k+1])
      face.toArray(normals,normals.length)
    }
  }
  return normals
}

// Both skins follow the same wavering perimeter. An extra strip beyond
// each pinched line forms the thin, slightly curled flange of the heat seal.
const across=[-1.1,-1,-.965,-.85,-.68,-.47,-.235,0,.235,.47,.68,.85,.965,1,1.1]
function inflate(parent,[name,count,slack,rows],seed) {
  const rand=seeded(seed), phase=tau*rand(), stride=across.length
  const positions=[], uv=[], colors=[], indices=[]
  const track=[]
  let length=0
  for(let i=0;i<=count;i++){
    const t=(rows.length-1)*i/count
    const p=sample(rows,t)
    if(i)length+=Math.hypot(...p.slice(0,3).map((v,k)=>v-track[i-1][k]))
    track.push([...p,length])
  }
  const cells=wrinkles(rand,length)
  function vertex(x,y,z,u,v,tint) {
    positions.push(x,y,z)
    uv.push(u*.001,v*.001)
    colors.push(tint,tint,tint)
    return positions.length/3-1
  }
  function quad(a,b,c,d) {
    indices.push(a,b,c,c,b,d)
  }
  for(const side of [1,-1]) for(let i=0;i<=count;i++) {
    const [x,z,y,r,h,roll,s]=track[i]
    const prev=track[Math.max(0,i-1)], next=track[Math.min(count,i+1)]
    const angle=Math.atan2(next[1]-prev[1],next[0]-prev[0])
    const dx=Math.sin(angle),dz=-Math.cos(angle)
    const tilt=roll*Math.PI/180,ct=Math.cos(tilt),st=Math.sin(tilt)
    const end=Math.min(1,h/40)
    for(let j=0;j<stride;j++){
      const q=across[j],f=Math.min(1,Math.abs(q)),lip=Math.abs(q)>1
      const w=f*r+(lip ? 5.4 : 0)
      const ripple=Math.sin(.215*s+phase+3*q)+.44*Math.cos(.389*s+6*q)
      const u=Math.sign(q)*w*(1+.026*slack*ripple*f*f)
      const v=cells(s,u*(.78+.4*f))
      const pucker=slack*(.8+2.4*f**4)*ripple
      const bow=6*Math.sin(s*.033+phase)*q*q
      const mid=pucker+bow+(lip ? 1.6*ripple : 0)
      const rise=(1-f*f)**.59
      const fold=Math.abs(Math.sin(.034*s+.048*u+phase))-.56
      const dent=slack*end*(3.8*v+7*fold+1.3*ripple)
      const depth=.56+rise*(h+dent*side)
      const height=mid+side*depth
      const span=ct*u-st*height
      const tint=lip ? .84 : f===1 ? .57 : .97+.04*v-.08*f**4
      const k=vertex(x+dx*span,y+st*u+ct*height,z+dz*span,s,side*u,tint)
      if(i&&j) {
        if(side>0)quad(k-stride-1,k-1,k-stride,k)
        else quad(k-stride-1,k-stride,k-1,k)
      }
    }
  }

  // Close the narrow cut edge, leaving a crisp normal break along the seam.
  const offset=(count+1)*stride, rim=[]
  for(let i=0;i<count;i++)rim.push(i*stride)
  for(let j=0;j<stride-1;j++)rim.push(count*stride+j)
  for(let i=count;i>0;i--)rim.push(i*stride+stride-1)
  for(let j=stride-1;j>0;j--)rim.push(j)
  let dist=0
  for(let i=0;i<=rim.length;i++){
    const k=rim[i%rim.length]
    if(i)dist+=Math.hypot(...[0,1,2].map(j=>positions[3*k+j]-positions[3*rim[i-1]+j]))
    for(const v of [0,1]){
      const a=3*(k+v*offset)
      vertex(positions[a],positions[a+1],positions[a+2],dist,v*1.12,.69)
    }
    const t=positions.length/3-2
    if(i)quad(t-2,t-1,t,t+1)
  }

  const geometry=new T.BufferGeometry()
  const normals=creaseNormals(positions,uv,colors,indices)
  for(let i=0;i<positions.length;i++)positions[i]*=.001
  for(const [key,data,size] of [['position',positions,3],['uv',uv,2],['color',colors,3],['normal',normals,3]])
    geometry.setAttribute(key,new T.Float32BufferAttribute(data,size))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  const silver=mat('foil',{color:0xebeae7,metalness:.91,roughness:.16+.04*slack,
    normalScale:new T.Vector2(.32,.32),vertexColors:true})
  const object=mesh(parent,silver,geometry)
  object.name=name
  object.position.y=-geometry.boundingBox.min.y
}

export function buildFoil(parent) {
  const g=group(parent,'Deflating silver foil',8.847,L.levels.entry,.15)
  lobes.forEach((item,i)=>inflate(g,item,206+i*137))
  return g
}
