import * as T from 'three'
import {block, box, group, mat, mesh} from '../kit.js'
import {pi, sheet} from '../common/forms.js'

const {sin,cos}=Math
const satin=mat('white',{color:0xf3f2ed,roughness:.433})
const grip=mat('white',{color:0xefeee9,roughness:.337})
const liner=mat('whiteMetal',{color:0xdad9d3,roughness:.465})

// A section through the 22 mm slab, viewed from the end. The small flat
// on top rolls back into a 45 degree cut so fingers can get behind the lip.
function panel(p,name,finish,x,bottom,front,w,h) {
  const path=[]
  function arc(z,y,r,a,b,n) {
    for(let i=0;i<=n;i++) {
      const t=(a+(b-a)*i/n)*pi/180, nz=cos(t), ny=sin(t)
      path.push({z:z+r*nz,y:y+r*ny,nz,ny})
    }
  }
  // Put the texture seam on the back, clear of the continuous highlight.
  arc(-.0206,.0014,.0014,180,270,3)
  arc(-.0014,.0014,.0014,270,360,3)
  const lip=path.length
  arc(-.0018,h-.0018,.0018,0,90,4)
  arc(-.006,h-.0024,.0024,90,135,2)
  arc(-.0196,h-.016,.0024,135,180,2)

  // Carry the same profile around the two end fillets. Offset along its
  // analytic normal so even the little corners remain tangent on both axes.
  const pos=[],norm=[],uv=[],index=[],r=.00095,half=w/2-r
  const angles=[-pi/2,-pi/4,0,0,pi/4,pi/2]
  const stride=angles.length,n=path.length
  let length=0
  for(let j=0;j<=n;j++) {
    const {y,z,ny,nz}=path[j%n]
    if(j)length+=Math.hypot(y-path[j-1].y,z-path[j-1].z)
    for(const [i,t] of angles.entries()) {
      const s=i<stride/2?-1:1,d=r*(1-cos(t))
      pos.push(s*half+r*sin(t),y-d*ny,z-d*nz)
      norm.push(sin(t),cos(t)*ny,cos(t)*nz)
      uv.push(x+s*half+r*t,bottom+length)
      if(j===n||i===stride-1)continue
      const a=j*stride+i,b=a+stride
      index.push(a,a+1,b,b,a+1,b+1)
    }
  }
  const end=path.map(({z,y,nz,ny})=>new T.Vector2(z-r*nz,y-r*ny))
  const cap=T.ShapeUtils.triangulateShape(end,[])
  for(const s of [-1,1]) {
    const start=pos.length/3
    for(const {x:z,y} of end) {
      pos.push(s*w/2,y,z)
      norm.push(s,0,0)
      uv.push(-s*z,bottom+y)
    }
    for(const [a,b,c] of cap)index.push(start+a,start+(s<0?b:c),start+(s<0?c:b))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  // Only the handled edge has been rubbed smoother than the satin face.
  const row=(stride-1)*6,back=(n-1)*row
  geo.addGroup(0,lip*row,0)
  geo.addGroup(lip*row,back-lip*row,1)
  geo.addGroup(back,index.length-back,0)
  const obj=mesh(p,finish,geo,x,bottom,front)
  obj.material=[finish,grip]
  obj.name=name
}

// A continuous pale channel behind each reveal. Both bends are tangent to
// the web, with a straight return tucked behind the adjacent front.
function channel(p,w,front,lo,hi,underCounter=false) {
  const rows=[[-.022,lo,0,1]]
  for(const sign of [-1,1]) {
    const y=sign<0?lo+.009:hi-.009
    for(let i=0;i<=4;i++) {
      const t=(i+(sign<0?-4:0))*pi/8
      rows.push([-.028-.009*cos(t),y+.009*sin(t),cos(t),-sin(t)])
    }
  }
  // The upper bend meets the stone tangentially. A flat return there
  // would overlap the underside of the quartz.
  if(!underCounter)rows.push([-.022,hi,0,-1])
  const normals=[]
  let length=0
  const rail=sheet(p,liner,1,rows.length-1,(u,v,i,j)=>{
    const [z,y,nz,ny]=rows[j]
    if(!i&&j)length+=Math.hypot(z-rows[j-1][0],y-rows[j-1][1])
    normals.push(0,ny,nz)
    return [(u-.5)*w,y,front+z,u*w,length]
  })
  rail.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  rail.name='Recessed finger channel'
}

export function lower(p,a,b,depth,h,count=2,sink=false) {
  const w=b-a,g=group(p,'Satin slab cabinets',(a+b)/2,0,0)
  block(g,0,h*.5,depth/2,w,h,depth)
  const front=depth-.024,under=h-.032,back=.006,caseFront=front-.022
  const inside=w-.042,base=.093,toe=depth*.868
  // Recess the plinth behind the overhanging deck. A softer, slightly
  // proud foot strip seals the laminate against the floor.
  box(g,mat('rubber',{color:0x88847d}),0,.003,(back+toe+.002)/2,
    w-.016,.006,toe+.002-back,.001,2)
  box(g,mat('white',{color:0xbab6ae,roughness:.585}),0,(base+.006)/2,(back+toe)/2,
    w-.018,base-.006,toe-back,.0016,2)
  for(const s of [-1,1])box(g,'white',s*(inside+.018)/2,(base+under)/2,
    (back+caseFront)/2,.018,under-base,caseFront-back,.0012,2)
  // Leave the case hollow for the undermount bowl, flange and waste.
  box(g,'white',0,base+.009,(back+caseFront)/2,inside,.018,caseFront-back,.001,1)
  box(g,'white',0,(under+base+.018)/2,back+.006,inside,under-base-.018,.012)
  const top=under-.015,drawerBottom=h-.231,doorTop=drawerBottom-.0135
  channel(g,inside,front,top-.022,under,true)
  channel(g,inside,front,doorTop-.022,drawerBottom+.011)
  panel(g,sink?'Fixed sink apron':'Full-width drawer',satin,0,drawerBottom,front,
    w-.006,top-drawerBottom)
  const pitch=w/count,bottom=.0955
  for(let i=0;i<count;i++) {
    const x=(i+.5)*pitch-w/2
    const finish=i%2?satin:mat('white',{color:0xf2f1ec,roughness:.462})
    panel(g,'Slab door',finish,x,bottom,front,pitch-.0034,doorTop-bottom)
    if(i) {
      // A shallow stop closes the vertical reveal without crossing the bowl.
      const lo=base+.018,hi=doorTop-.023
      box(g,'white',x-pitch/2,(hi+lo)/2,caseFront-.009,.028,hi-lo,.018,.001,1)
    }
  }
  if(!sink)box(g,'quartz',0,h-.016,depth/2,w,.032,depth,.003,2)
}
