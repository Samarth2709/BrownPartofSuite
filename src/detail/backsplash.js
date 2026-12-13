import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {sheet} from '../common/forms.js'

const {sin,cos,hypot,PI}=Math
const stone=mat('quartz',{roughness:.305,normalScale:new T.Vector2(.8,.8)})
const enamel=mat('white',{vertexColors:true})
const silicone=mat('plastic',{color:0xdedcd5,roughness:.43})
// Half a micron at adjacent tangent faces keeps their rolled edges apart
// after conversion to single precision in the shared scene.
const fit=.0000005,deck=.914+fit

// Walk an orthogonal cut line with stock on the left. A clockwise turn
// rounds an inside corner, including the four corners of a socket seat.
function outline(path,r,steps=3) {
  const edge=path.map(([x,y],i)=>{
    const [u,v]=path[(i+1)%path.length]
    return [Math.sign(v-y),Math.sign(x-u)]
  })
  const points=[]
  for(const [i,[x,y]] of path.entries()){
    const [ax,ay]=edge.at(i-1),[bx,by]=edge[i]
    const radius=r*(ax*by-ay*bx)
    for(let j=0;j<=steps;j++){
      const t=j*PI/(2*steps),nx=ax*cos(t)+bx*sin(t),ny=ay*cos(t)+by*sin(t)
      points.push([x+radius*(nx-ax-bx),y+radius*(ny-ay-by),nx,ny])
    }
  }
  return points
}

// Depth, inset, tilt and edge tint. Keep the flat mounting face at zero.
function roll(z,r,back=false,steps=3) {
  return Array.from({length:steps+1},(_,i)=>{
    const t=(i-(back?steps:0))*PI/(2*steps)
    return [z+r*sin(t),r*(1-cos(t)),t]
  })
}
const quartzEdge=[...roll(.00024,.00024,true,2),...roll(.00338,.00062)]

function panel(p,name,finish,profile,loops) {
  const pos=[],norm=[],uv=[],rgb=[],index=[]
  function vertex(x,y,z,nx,ny,nz,u,v,tone=1) {
    pos.push(x,y,z)
    norm.push(nx,ny,nz)
    uv.push(u,v)
    if(finish.vertexColors)rgb.push(tone,tone,tone)
  }
  // Unwrap each edge separately. Keep both broad faces planar right to
  // the tangent of the roll, with no diagonal through a curved highlight.
  for(const loop of loops){
    const n=loop.length
    let v=0
    for(const [j,[z,inset,t,tone]] of profile.entries()){
      if(j)v+=hypot(z-profile[j-1][0],inset-profile[j-1][1])
      let u=0
      for(let i=0;i<=n;i++){
        const [x,y,nx,ny]=loop[i%n]
        if(i)u+=hypot(x-loop[i-1][0],y-loop[i-1][1])
        const a=pos.length/3,b=a+n+1
        vertex(x-inset*nx,y-inset*ny,z,nx*cos(t),ny*cos(t),sin(t),u,v,tone)
        if(i<n && j<profile.length-1)index.push(a,a+1,b,b,a+1,b+1)
      }
    }
  }
  for(const sign of [-1,1]){
    const [z,inset]=sign<0?profile[0]:profile.at(-1),start=pos.length/3
    const [face,...holes]=loops.map(loop=>loop.map(([x,y,nx,ny])=>{
      const X=x-inset*nx,Y=y-inset*ny
      vertex(X,Y,z,0,0,sign,sign*X,Y)
      return new T.Vector2(X,Y)
    }))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(face,holes))
      index.push(start+a,start+(sign>0?b:c),start+(sign>0?c:b))
  }
  const geo=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',rgb,3]])
    if(data.length)geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
  geo.setIndex(index)
  const part=mesh(p,finish,geo)
  part.name=name
  part.userData.planarBake=true
}

export function galleyBack(north,a) {
  const p=group(north,'Galley splash and refrigerator end')
  // The 11 mm drop is exposed behind the range. Elsewhere the skin
  // bears on the two 914 mm work surfaces, clear of their rolled ends.
  const back=outline([[a+fit,deck],[4.022,deck],[4.022,.903],[4.784,.903],
    [4.784,deck],[6,deck],[6,1.403],[a+fit,1.403]],.0012)
  // Both 74 × 118 covers stay on the original wall plane. Rout through
  // the stone so its face doesn't swallow the moulded nylon shoulder.
  const seats=[3.45,5.18].map(x=>outline([
    [x-.0374,1.0756],[x-.0374,1.1944],[x+.0374,1.1944],[x+.0374,1.0756]
  ],.0054,4))
  panel(p,'Quartz · recessed duplex seats',stone,quartzEdge,[back,...seats])

  // A small recessed glue line separates the edge band from the sheet,
  // just behind the two millimetre roll on the exposed front.
  const band=[...roll(.0012,.0012,true,2),[.32335,0,0],
    [.32357,.00013,0,.78],[.32379,0,0,.97],...roll(.324,.002,false,4)]
  const end=outline([[a-.024,.868],[a,.868],[a,2.22],[a-.024,2.22]],.0028,4)
  panel(p,'Edge-banded white gable',enamel,band,[end])
  return p
}

export function sinkBack(side,end) {
  const p=group(side,'Sink splash and partition joint')
  // The north deck ends at .409. Only the raked back of the sink deck
  // takes the 3 mm lap. Scribe around the three banks of open shelves.
  const low=1.405-fit,mid=1.688-fit
  const back=outline([[0,deck],[.411,deck],[.411,.911],[end,.911],
    [end,low],[1.1305,low],[1.1305,mid],[.4245,mid],
    [.4245,low],[.0965,low],[.0965,1.701],[0,1.701]],.0012)
  panel(p,'Quartz · stepped sink return',stone,quartzEdge,[back])

  // Tool the 3 mm gap to the partition from the tangent on the front
  // roll to the wall. The deck carries its own horizontal seal.
  const r=.00362,normals=[]
  const seal=sheet(p,silicone,8,2,(u,v,i,j)=>{
    const t=u*PI/2,y=[deck,low-.0012,low][j]
    normals.push(-sin(t),0,cos(t))
    return [end-.00062+r*sin(t),y,.004+r*(1-cos(t)),r*t,y]
  })
  seal.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  seal.name='Tooled silicone at partition'
  return p
}
