import * as T from 'three'
import {box,group,mat,mesh,rod,uv} from '../kit.js'
import {extrude,seeded,tau} from '../common/forms.js'

const white=mat('white',{vertexColors:true})
const nickel=mat('steel',{metalness:.65,roughness:.35})

// The bent tab carries the board on its flat upper return. The rivet is
// centred 9 mm below the shelf, in the middle of the three adjustment holes.
const tab=new T.Shape([[0,-13],[1.35,-13],[1.35,-4.6],[4.7,-1.55],
  [10.6,-1.55],[11.3,-1],[11.3,0],[1.25,0],[0,-1.25]]
  .map(([x,y])=>new T.Vector2(x*.001,y*.001)))
function support(g,x,y,z,yaw) {
  const p=group(g,'Shelf pin and bearing',x,y,z,yaw)
  extrude(p,nickel,tab,0,0,0,.0094,0).rotation.x=Math.PI/2
  rod(p,nickel,-.0048,-.009,0,.00136,-.009,0,.0024,.0024,8)
  rod(p,nickel,.00136,-.009,0,.0023,-.009,0,.0036,.0029,8)
}

// Keep the broad planar faces flat for the lightmap. Use the geometric
// normals for metre UV projections before smoothing just the rolled edges.
function joinery() {
  const pos=[],rgb=[],smooth=[]
  function tri(...points) {
    for(const [x,y,z,t=1,n] of points) {
      if(n)smooth.push([pos.length/3,n])
      pos.push(x,y,z)
      rgb.push(t,t*(.94+.06*t),t*(.85+.15*t))
    }
  }
  function strip(a,b) {
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length
      tri(a[i],a[j],b[i])
      tri(b[i],a[j],b[j])
    }
  }
  function finish(g) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    uv(geo)
    for(const [i,n] of smooth)geo.attributes.normal.setXYZ(i,...n)
    mesh(g,white,geo).name='Eased melamine boards and blind pin holes'
  }
  return {tri,strip,finish}
}

// Local u runs up the left panel and down the right. Both sets of holes
// are blind, with a narrow broken edge, a bored wall and a dark bottom.
function drill({tri,strip},a,b,c,d,holes,dir) {
  const path=[a,b,c,d].map(([,y,z])=>new T.Vector2(dir*y,z))
  const openings=[]
  for(const [y,z] of holes) {
    const ring=(r,depth,t)=>Array.from({length:8},(_,i)=>{
      const q=-tau*i/8
      return [a[0]-dir*depth,y+dir*r*Math.cos(q),z+r*Math.sin(q),t]
    })
    const lip=ring(.00285,0,1),wall=ring(.0025,.0004,.41),end=ring(.0025,.006,.08)
    openings.push(lip.map(([,y,z])=>new T.Vector2(dir*y,z)))
    strip(wall,lip)
    strip(end,wall)
    for(let i=1;i<7;i++)tri(end[0],end[i+1],end[i])
  }
  const pts=path.concat(...openings).map(({x,y})=>[a[0],dir*x,y])
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(path,openings))tri(pts[i],pts[j],pts[k])
}

function board(stock,x0,y0,x1,y1,depth,random,dir=0,holes=[]) {
  const {tri,strip}=stock,r=dir?.0014:.0015
  const l=x0+r,h=y1-r,b=y0+r,right=x1-r
  // Trace the four sides counterclockwise. Extra samples localise the
  // small abrasions to the eased top edge or the outer edge of an upright.
  const edge=[[l,b,0,-1],[right,b,0,-1],[right,b,1,0],[right,h,1,0],
    [right,h,0,1],[l,h,0,1],[l,h,-1,0],[l,b,-1,0]]
  const k=dir===1?6:dir===-1?2:4
  const run=dir?h-b:right-l
  const wear=[]
  for(const u of [.14+.27*random(),.64+.23*random()]) {
    const span=(.002+.004*random())/run
    for(const [f,t] of [[u-span,1],[u,.55+.28*random()],[u+.63*span,1]]) {
      const [x,y,nx,ny]=edge[k]
      wear.push([x-ny*run*f,y+nx*run*f,nx,ny,t])
    }
  }
  edge.splice(k+1,0,...wear)
  function loop(z,radius,angle,shade=1,scuff=false) {
    const s=Math.sin(angle),c=Math.cos(angle)
    return edge.map(([x,y,nx,ny,t=1])=>[
      x+nx*radius,y+ny*radius,z,shade*(scuff?t:1),[nx*c,ny*c,s]
    ])
  }
  const rear=loop(0,.00025,-Math.PI/2),start=loop(r,r,0)
  const end=loop(depth-.0025,r,0),seam=loop(depth-.00222,r-.00011,0,.79)
  const band=loop(depth-r,r,0,.985,true)
  const roll=loop(depth-.00036,r*.78,Math.PI/4,.996,true)
  const front=loop(depth,.00022,Math.PI/2)
  strip(rear,start)
  for(let i=0;i<edge.length;i++) {
    const j=(i+1)%edge.length
    const a=start[i],b=start[j],c=end[j],d=end[i]
    if(holes.length && edge[i][2]===dir && edge[j][2]===dir)drill(stock,a,b,c,d,holes,dir)
    else {tri(a,b,d);tri(d,b,c)}
    tri([(x0+x1)/2,(y0+y1)/2,0],rear[j],rear[i])
    tri([(x0+x1)/2,(y0+y1)/2,depth],front[i],front[j])
  }
  strip(end,seam)
  strip(seam,band)
  strip(band,roll)
  strip(roll,front)
}

export function uppers(p,a,b,shelves,depth,top=2.22,first=true) {
  const g=group(p,'Open storage',a,0,0),w=b-a,y0=shelves[0]
  const stock=joinery(),random=seeded(Math.round(a*10000))
  const back=box(g,white,w/2,(y0+top)/2,.008,w-.007,top-y0,.016)
  back.geometry=back.geometry.clone()
  const colors=new Float32Array(back.geometry.attributes.position.count*3).fill(1)
  back.geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  const holes=[]
  for(const y of shelves.slice(1)) {
    for(const z of [.059,depth-.061]) {
      for(const offset of [-.033,0,.033])holes.push([y-.009+offset,z])
      if(first)support(g,.018,y,z,0)
      support(g,w-.018,y,z,Math.PI)
    }
    // A shared stile can stop at the higher opening over the range or sink.
    // Seat the other end in the 16 mm back, independent of the next unit.
    if(!first)support(g,.037,y,.016,-Math.PI/2)
  }
  if(first)board(stock,0,y0,.018,top,depth,random,1,holes)
  board(stock,w-.018,y0,w,top,depth,random,-1,holes)
  for(const y of shelves)board(stock,first?.018:0,y,w-.018,y+.019,depth,random)
  stock.finish(g)
  return g
}
