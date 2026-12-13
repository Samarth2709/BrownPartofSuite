import * as T from 'three'
import { mat, mesh } from '../kit.js'
import { seeded } from '../common/forms.js'
import { L } from '../layout.js'

// A folded return just inboard of each roll on the free edge. Distances
// from the tangent, depth in mm, slope of the recess and exposed undercoat.
// The middle of the edge stays flat for the 26 mm latch plate.
const fold=[
  [.62,0,0,0],[1.06,.055,-.23,.28],[1.44,.13,0,1],
  [1.82,.055,.23,.28],[2.26,0,0,0]
]

export function enamelLeaf(panel,w,height,thick,id){
  const latch=-L.doors[id].hinge, wc=id==='WC'
  let seed=206
  for(const c of id)seed=Math.imul(seed,31)+c.charCodeAt(0)
  const rand=seeded(seed)
  const half=(w-.007)/2, depth=thick/2, center=.01+height/2
  const roll=.0027, end=.0016, x=half-roll, z=depth-roll
  const pos=[],normal=[],tex=[],color=[],index=[]
  function vertex(X,y,Z,nx,ny,nz,u,v,tone,warm=0){
    pos.push(X,y-center,Z)
    normal.push(nx,ny,nz)
    tex.push(u,v)
    color.push(tone,tone-warm*.41,tone-warm)
    return pos.length/3-1
  }

  // Unwrap the roller texture around the whole thickness. Each broad
  // plane runs left to right as seen from that side of the leaf.
  const path=[]
  let u=rand()*.63
  function point(X,Z,nx,nz,dip=0,slope=0,wear=0){
    const prev=path.at(-1)
    if(prev)u+=Math.hypot(X-prev.X,Z-prev.Z)
    path.push({X,Z,nx,nz,dip,slope,wear,u})
  }
  function corner(s,f){
    for(let i=0;i<=5;i++){
      const a=(s===f?i:5-i)*Math.PI/10
      const nx=s*Math.sin(a),nz=f*Math.cos(a)
      point(s*x+roll*nx,f*z+roll*nz,nx,nz)
    }
  }
  for(const s of [1,-1]){
    corner(s,s)
    if(s===latch)for(const t of [s,-s]){
      for(const [gap,dip,slope,wear] of t===s?fold:[...fold].reverse()){
        point(s*half,t*(z-gap*.001),s,0,dip*.001,t*slope,wear)
      }
    }
    corner(s,-s)
  }
  point(x,depth,0,1)

  // Faint handling behind the lever return, a thin rub at the free
  // edge and, on the unplated WC door, a low shoe scuff. Partition the
  // enamel itself so even the centre of each mark stays on the seat plane.
  function rub(rim,a,lo,hi){
    const face=Math.sign(a.Z), side=latch*face
    let cx,cy,rx,ry,tilt,loss
    if(lo<.947 && hi>.947){
      cx=side*(half-.166-rand()*.04); cy=.937+rand()*.016
      rx=.033+rand()*.012; ry=.019; tilt=side*.009; loss=.07
    }else if(lo<1.15 && hi>1.15){
      cx=side*(x-.004); cy=1.105+rand()*.084
      rx=.0025; ry=.004+rand()*.007; tilt=-side*.002; loss=wc?.33:.19
    }else if(wc && lo<.09 && hi>.09){
      cx=side*(half-.125-rand()*.18); cy=.065+rand()*.048
      rx=.042; ry=.006; tilt=rand()*.018-.009; loss=.115
    }else return false
    const outline=[[-x,lo],[x,lo],[x,hi],[-x,hi]].map(p=>new T.Vector2(...p))
    const mark=(q,y,d)=>vertex(face*q,y,a.Z,0,0,face,a.u+q+x,y,1-d,d*.21)
    const hole=[[1,.03],[.32,.84],[-.5,1],[-1,-.15],[-.2,-1],[.58,-.65]]
      .map(([i,j])=>new T.Vector2(cx+i*rx,cy+j*ry+i*tilt))
    const mid=mark(cx,cy,loss)
    const edge=hole.map(p=>mark(p.x,p.y,0))
    rim.push(...edge)
    for(const tri of T.ShapeUtils.triangulateShape(outline,[hole]))index.push(...tri.map(i=>rim[i]))
    for(let i=0;i<edge.length;i++)index.push(mid,edge[i],edge[(i+1)%edge.length])
    return true
  }

  // Roll over the head and the lower hem, leaving the original 10 mm
  // undercut. The fold dies into the end bends, clear of the hinge seats.
  let last,lo
  function row(y,angle=0,run=1){
    const c=Math.cos(angle),ny=Math.sin(angle),inset=end*(1-c)
    const heel=Math.max(0,(.028-y)/.018)
    const contact=Math.max(0,1-Math.abs(y-.99)/.235)
    const ids=path.map(({X,Z,nx,nz,u,dip,slope,wear})=>{
      const k=c/Math.hypot(1,run*slope)
      // At 02:06 a dark inner fold contrasts with the warmer worn edge
      // toward the vanity. The cupboard returns are much less exposed.
      const worn=wear*run*contact
      const loss=.14*wear*run+worn*(wc && Z<0 ? .62 : .19)
      const warm=.024*heel+(wc && Z>0 ? .29*worn : 0)
      return vertex(X-nx*(inset+dip*run),y,Z-nz*inset,nx*k,ny,(nz+run*slope)*k,
        u,y+end*(angle-ny),1-.14*heel-loss,warm)
    })
    if(last){
      for(let i=0;i<ids.length-1;i++){
        const a=path[i],b=path[i+1]
        const rim=[last[i],last[i+1],ids[i+1],ids[i]]
        if(a.X*b.X<0 && rub(rim,a,lo,y))continue
        index.push(rim[0],rim[1],rim[3],rim[1],rim[2],rim[3])
      }
    }
    last=ids
    lo=y
  }
  for(const s of [-1,1]){
    const top=center+s*height/2
    if(s>0)for(const y of [.028,.24,.76,.89,.99,1.035,1.08,1.23,top-.019])row(y)
    for(let j=0;j<=3;j++){
      const angle=s*(s<0?3-j:j)*Math.PI/6
      row(top-s*end+end*Math.sin(angle),angle,0)
    }
    const tone=s<0 ? .86 : 1, warm=s<0 ? .024 : 0
    const cap=vertex(0,top,0,0,s,0,0,0,tone,warm)
    const ring=path.map(({X,Z,nx,nz})=>{
      const a=X-end*nx,b=Z-end*nz
      return vertex(a,top,b,0,s,0,a,-s*b,tone,warm)
    })
    for(let i=1;i<ring.length;i++){
      if(s>0)index.push(cap,ring[i-1],ring[i])
      else index.push(cap,ring[i],ring[i-1])
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['normal',normal,3],['uv',tex,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(index)
  const leaf=mesh(panel,mat('whiteMetal',{roughness:.37,vertexColors:true}),g,0,center)
  leaf.name='Rolled enamel leaf · '+id
  return leaf
}
