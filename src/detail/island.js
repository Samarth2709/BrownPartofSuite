import * as T from 'three'
import {box, group, mat, mesh} from '../kit.js'
import {pi, sheet} from '../common/forms.js'

const {cos,sin,hypot}=Math
const satin=mat('white',{color:0xf3f2ed,roughness:.433})
const band=mat('white',{color:0xf3f2ed,roughness:.415,vertexColors:true})
const liner=mat('whiteMetal',{color:0xdad9d3,roughness:.465})
// Allow one micron across fitted parts to keep opposing fillets clear after
// the mesh coordinates are rounded to single precision.
const fit=.000001

// Rounded sections in the Z,Y plane. Straight spans join successive arcs
// tangentially. Keep distinct samples at either end of each broad flat.
function arc(z,y,r,from,to,n) {
  return Array.from({length:n+1},(_,i)=>{
    const a=(from+(to-from)*i/n)*pi/180
    return [z+r*cos(a),y+r*sin(a),cos(a),sin(a)]
  })
}

// Sweep a convex section along X, rolling the profile onto both end faces.
// The smaller end radius leaves a continuous flat right up to each corner.
function board(p,name,m,x,y,z,w,path,r,steps,rub=0) {
  const pos=[],norm=[],uv=[],color=[],index=[]
  const half=w/2-r,columns=[]
  for(const s of [-1,1]){
    for(let i=0;i<=steps;i++){
      const t=s*pi*.5*(s<0?1-i/steps:i/steps)
      columns.push([s*half+r*sin(t),t,0])
    }
    // Rubbed section on the rolled lip of a frequently used grip.
    if(s<0&&rub)for(const [dx,amount] of [[-.14,0],[-.03,1],[.065,.67],[.13,0]])
      columns.push([rub+dx,0,amount])
  }
  const stride=columns.length,n=path.length
  let v=0
  for(let j=0;j<=n;j++){
    const [pz,py,nz,ny]=path[j%n]
    if(j)v+=hypot(pz-path[j-1][0],py-path[j-1][1])
    for(const [i,[px,t,wear]] of columns.entries()){
      const inset=r*(1-cos(t))
      pos.push(px,py-inset*ny,pz-inset*nz)
      norm.push(sin(t),ny*cos(t),nz*cos(t))
      uv.push(px,v)
      if(rub){
        const touch=wear*Math.max(0,ny)*(.58+.42*nz)
        color.push(1-.042*touch,1-.054*touch,1-.075*touch)
      }
      if(j===n||i===stride-1)continue
      const a=j*stride+i,b=a+stride
      index.push(a,a+1,b,b,a+1,b+1)
    }
  }
  for(const s of [-1,1]){
    const start=pos.length/3
    const outline=path.map(([pz,py,nz,ny])=>new T.Vector2(pz-r*nz,py-r*ny))
    for(const q of outline){
      pos.push(s*w/2,q.y,q.x)
      norm.push(s,0,0)
      uv.push(-s*q.x,q.y)
      if(rub)color.push(1,1,1)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[]))
      index.push(start+a,start+(s>0?c:b),start+(s>0?b:c))
  }
  const geo=new T.BufferGeometry()
  for(const [key,values,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',color,3]])
    if(values.length)geo.setAttribute(key,new T.Float32BufferAttribute(values,size))
  geo.setIndex(index)
  const obj=mesh(p,m,geo,x,y,z)
  obj.name=name
  return obj
}

// The visible edge is only 5.5 mm across before it slopes back into the
// finger recess. Both the door and the apron keep their original face plane.
function front(p,name,x,y,w,h,rub){
  board(p,name,band,x,y,.0255,w,[
    ...arc(.0215,.0015,.0015,-90,0,2),
    ...arc(.0205,h-.0175,.0025,0,45,2),
    ...arc(.0055,h-.0025,.0025,45,90,2),
    ...arc(.0017,h-.0017,.0017,90,180,3),
    ...arc(.0014,.0014,.0014,180,270,2)
  ],.00095,2,rub)
}

function recess(p,w,lo,hi){
  // Tangent returns meet the front edge of the backing without lying
  // across it. The upper channel meets the underside of the quartz.
  const rows=[...arc(.0485,lo+.017,.017,-90,0,6),...arc(.0485,hi-.017,.017,0,90,6)]
  const span=w-.101-fit,normals=[]
  let v=0
  const rail=sheet(p,liner,1,rows.length-1,(u,_,i,j)=>{
    const [z,y,nz,ny]=rows[j]
    if(!i&&j)v+=hypot(z-rows[j-1][0],y-rows[j-1][1])
    normals.push(0,-ny,-nz)
    return [w/2+(.5-u)*span,y,z,u*span,v]
  })
  rail.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  rail.name='Recessed pull liner'
}

function plinth(p,w,d){
  const seal=mat('rubber',{color:0xb2afa6,roughness:.69})
  const foot=mat('white',{color:0xe9e7e0,roughness:.54})
  // The white shoe wraps three sides. Its ends stop short of the working
  // face, leaving the kick board another 15.5 mm behind them.
  const shoe=[
    ...arc(.022,.002,.002,-90,0,2),...arc(.022,.053,.002,0,90,2),
    ...arc(.006,.049,.006,90,180,4),...arc(.002,.002,.002,180,270,2)
  ]
  box(p,seal,w/2,.0025,d/2+.02375,w-.094-fit,.005,d-.1335,.001,1)
  box(p,foot,w/2,.04325,d/2+.02375,w-.094-fit,.0765,d-.1315,.0014,2)
  for(const s of [-1,1]){
    const x=w/2+s*(w/2-.023)
    board(p,'Rounded end shoe',foot,x,0,d/2+.016,d-.116,shoe,.0013,2).rotation.y=-s*pi/2
    box(p,satin,x-s*.01675,.06825,d/2+.016,.0145,.0265,d-.116,.0009,1)
  }
  board(p,'Back shoe',foot,w/2,0,d-.018,w-.046,shoe,.0013,2).rotation.y=pi
  box(p,satin,w/2,.065,d-.03225,w-.064,.020,.0195,.0009,1)
}

export function islandCase(g,w,d,h){
  const p=group(g,'Island · satin melamine case')
  const under=h-.034,base=.0815,deck=under-.0095
  plinth(p,w,d)
  // Finished end cheeks, inset bed for the slab and one unbroken socket
  // panel. Socket plates overlap its outside plane at d - 22.5 mm.
  for(const s of [-1,1])box(p,satin,w/2+s*(w/2-.041),(base+deck)/2,d/2-.00375,
    .019,deck-base-fit,d-.0755,.00135,2)
  box(p,satin,w/2,(under+.075)/2,d-.032,w-.064,under-.075,.019,.0014,2)
  box(p,'white',w/2,(under+deck)/2,d/2+.014,w-.067,under-deck,d-.111,.001,2)
  box(p,'white',w/2,(base+deck)/2,d/2+.0125,w-.101,deck-base-fit,d-.108-fit,.001,1)

  const apron=h-.2245,doorTop=.6495,pitch=(w-.113)/3
  recess(p,w,doorTop-.021,apron+.012)
  recess(p,w,h-.0765,under)
  for(const [lo,hi] of [[base,doorTop-.021],[apron+.012,h-.0765]])
    box(p,'white',w/2,(lo+hi)/2,.0575,w-.101,hi-lo,.018,.0008,1)
  for(let i=0;i<3;i++){
    const x=.0565+(i+.5)*pitch
    front(p,'Drawer apron',x,apron,pitch-.005,.169,[-.026,.043,-.011][i])
    front(p,'Slab door',x,.0865,pitch-.005,doorTop-.0865,[.105,-.063,-.095][i])
  }
  // Separate radii for the eased top edge, underside and slab ends.
  const slab=board(p,'Honed quartz','quartz',w/2,under,0,w,[
    ...arc(d-.0032,.0032,.0032,-90,0,4),...arc(d-.004,.030,.004,0,90,5),
    ...arc(.004,.030,.004,90,180,5),...arc(.0032,.0032,.0032,180,270,4)
  ],.0027,4)
  slab.userData.clearFinish=.27
  slab.userData.glossField=[.043,.299]
  return p
}
