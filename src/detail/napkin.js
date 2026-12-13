import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { tau } from '../common/forms.js'

// The entry view gives the height of the white bundle. On the turn back
// past the sill the edge away from the laptop is standing up and folded in.
// Sections are [depth, height] in mm, from that edge towards the laptop.
const base = [
  [-57,10],[-54,4],[-48,1],[-41,0],[-34,0],[-23,0],[-13,0],[-3,0],
  [8,0],[20,0],[30,0],[38,0],[46,1],[51,2],[55,5],[57,9]
]
const face = [
  [-61,44],[-47,46],[-42,43],[-37,41],[-28,40],[-21,41],[-11,44],[-2,43],
  [8,39],[16,40],[26,45],[34,48],[42,47],[50,44],[55,40],[58,35]
]

// Walk out and back around the free edge. The hollow under this return
// stays open all along the width. The two close samples are the cut ply.
const lap = [
  face[0],[-63,53],[-60,60],[-55,64],[-48,65],[-40,63],[-33,62],[-25,61],
  [-18,60],[-15,59],[-13,58.4],[-13,57.5],[-15,57.6],[-18,57.4],
  [-25,56],[-33,55],[-43,53],[-48,51],face[1]
]
const rows = [0,.22,.39,.48,.61,.85,1]
const folds = [0,.8,-.5,-1,.46,1,0]
const n = 36, last = base.length-1
const { sin, cos, abs, exp, max, min } = Math
const bell = x => exp(-x*x)

// A full, tucked end facing the hall and a flatter, dog-eared end by
// the bottle. Wrinkles follow diagonal lines of compression from the ends.
function paper(u,z,y,inset=0) {
  const a = tau*u, end = (2*u-1)**6
  const crush = .98-.34*u+.11*sin(1.6*a)-.095*end
  const curl = bell((u-.89)/.17)*bell((z+28)/37)
  const corner = bell((u-.08)/.11)*bell((z-34)/26)
  const w = u*206 + .3*z
  const pinch = bell((w-48)/5)-.57*bell((w-57)/7)
    + .85*bell((w-154+.8*z)/9) - .63*bell((w-168+.8*z)/11)
  const pleat = abs(sin(w*.105-min(y,42)*.042))-.59
  const ripple = sin(5*a-z*.19)+.46*cos(11*a+.23*z+.065*min(y,43))
  // One short V-shaped crease across the broad face dies out before
  // reaching the raised lip, where the top ply can move independently.
  const tuck = bell((z-17)/30)*(5.6*bell((w-99+.54*z)/6)+3.5*bell((w-103-.34*z)/5))
  const fold = 3.8*pinch+2.7*pleat+1.15*ripple-tuck
  const edge = (z/65)**4
  const flap = min(1,max(0,(y-46)/10))
  const tip = flap*bell((z+14)/22)
  const h=min(y,55)
  const x = (u-.5)*206+inset + 1.6*sin(.09*z+.045*h+a)
    + end*(.058*z+1.2*cos(.09*h-.05*z))
  const depth = z*(1-.105*end)+3*sin(2*a+.4)+1.2*cos(3*a-.09*h)
    + edge*(fold*.45+1.65*sin(.16*y+a)) + tip*(6*sin(2*a+1)+2*cos(5*a)+6*bell((u-.27)/.13))
  const lift = 8*corner+10*curl+end*(3.3+2.4*sin(.063*z+a))
  const height = y*crush + lift + min(1,y/40)*(fold+3.5*sin(a+.066*z))
    + flap*(1.25*cos(4*a+.08*z)+.8*pinch)+tip*(2*sin(3*a)+5.5*bell((u-.7)/.072))
  return new T.Vector3(x,max(0,height-.36),depth).multiplyScalar(.001)
}

export function napkin(desk) {
  const g = group(desk,'Folded white paper',-.101,0,.389,.085)
  const positions=[], uv=[], index=[], colors=[]
  function vertex(p,s,t,value=1) {
    positions.push(...p)
    uv.push(s,t)
    colors.push(value,value,value)
    return positions.length/3-1
  }
  function quad(a,b,c,d,reverse) {
    if(reverse)index.push(a,c,b,b,c,d)
    else index.push(a,b,c,b,d,c)
  }

  // The side walls and inset ends share the same corner points. Drawing
  // the middle of each end back forms two triangular gussets at the tuck.
  function wall(u,j,k) {
    const t=rows[k], [z,y]=base[j], [Z,Y]=face[j]
    const fold = folds[k]
    const side = (2*j/last-1)**5
    const inset = (2*u-1)**7 * (1-abs(side)) * fold * (u<.5?8:5)
    return paper(u,z+t*(Z-z)+side*fold*2.35,y+t*(Y-y),inset)
  }

  // A single perimeter from the underside, up the near side, across the
  // folded top and down the far side. Unwrap in metres along this path.
  const rings=[]
  for(let i=0;i<=n;i++) {
    const u=i/n, ring=[]
    let distance=0, previous
    function point(p,shade,flip=false) {
      if(previous)distance+=p.distanceTo(previous)
      const k=vertex(p,.206*u,distance,shade)
      const j=ring.length
      if(i&&j) {
        const a=rings[i-1][j-1], b=rings[i-1][j]
        // The two sides of the thin lip need matching diagonals.
        if(flip)quad(k-1,k,a,b)
        else quad(a,k-1,b,k)
      }
      ring.push(k)
      previous=p
    }
    for(const [z,y] of base)point(paper(u,z,y),.94)
    for(let k=1;k<rows.length-1;k++)point(wall(u,last,k),k===3 ? .86 : .99)
    for(let j=last;j>=1;j--)point(paper(u,...face[j]),j<=3 ? .84 : 1)
    for(let j=lap.length-2;j>=0;j--)
      point(paper(u,...lap[j]),j>=14 ? .78 : j>=11 ? .92 : 1,j<10)
    for(let k=rows.length-2;k>=0;k--)point(wall(u,0,k),k===3 ? .86 : .99)
    rings.push(ring)
  }

  for(const u of [0,1]) {
    for(let k=0;k<rows.length;k++) for(let j=0;j<=last;j++) {
      const p=wall(u,j,k)
      const shade=k===3 ? .72 : k===2 ? .91 : 1
      const id=vertex(p,(u ? -.001 : .001)*base[j][0],rows[k]*(u ? .039 : .06),shade)
      if(!j||!k)continue
      // Run the corner diagonal into the tuck, away from the turned edge.
      const rising=folds[k]>folds[k-1]
      if((j===1&&rising)||(j===last&&!rising))quad(id-last-1,id,id-last-2,id-1,u===1)
      else quad(id-last-2,id-last-1,id-1,id,u===1)
    }
    const cut = lap.map(([z,y])=>paper(u,z,y))
    const ids = cut.map(p=>vertex(p,u?-p.z:p.z,p.y,.93))
    const loop = cut.map(p=>new T.Vector2(p.z,p.y))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(loop,[])) {
      if(u)index.push(ids[a],ids[c],ids[b])
      else index.push(ids[a],ids[b],ids[c])
    }
  }
  // Give the narrow cut and deep folds their own normals. Averaging with
  // a much wider adjacent face can otherwise turn the paper inside out.
  const sum=Array.from({length:positions.length/3},()=>new T.Vector3())
  const triangle=new T.Triangle(), normals=[], directions=[]
  for(let i=0;i<index.length;i+=3) {
    triangle.a.fromArray(positions,index[i]*3)
    triangle.b.fromArray(positions,index[i+1]*3)
    triangle.c.fromArray(positions,index[i+2]*3)
    const direction=triangle.getNormal(new T.Vector3())
    directions.push(direction)
    for(let j=i;j<i+3;j++)sum[index[j]].add(direction)
  }
  for(const v of sum)normals.push(...v.normalize())
  for(let i=0;i<index.length;i++) {
    const j=index[i], normal=directions[Math.floor(i/3)]
    if(sum[j].dot(normal)>.62)continue
    index[i]=vertex(triangle.a.fromArray(positions,j*3),uv[2*j],uv[2*j+1],colors[3*j])
    normals.push(...normal)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  const stock=mat('paper',{color:0xf5f4f0,roughness:.87,normalScale:new T.Vector2(.8,.8),vertexColors:true})
  mesh(g,stock,geo).name='Turned paper edge and tucked ends'
  return g
}
