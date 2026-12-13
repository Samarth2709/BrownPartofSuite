import * as T from 'three'
import { group, mat, mesh, rod, ball } from '../kit.js'
import { roundPlan, tau, turn } from '../common/forms.js'

// The view over the landing at 00:44.5 shows a broad, plain cap with
// two banks of slots in the lower shoulder. Local +Z faces the room.
function housing() {
  const pos=[],normal=[],uv=[],color=[],index=[]
  const sides=36
  function point(x,y,z,nx,ny,nz,tint,u=x,v=y) {
    pos.push(x*.001,y*.001,z*.001)
    normal.push(nx,ny,nz)
    uv.push(u*.001,v*.001)
    color.push(tint,tint,tint)
    return pos.length/3-1
  }
  function join(a,b) {
    for(let i=0;i<a.length-1;i++)
      index.push(a[i],a[i+1],b[i],b[i],a[i+1],b[i+1])
  }

  // Radius and projection in mm, normal tilt from the face in degrees.
  // Split the grain at the parting line and soften the exposed rolled lip.
  function profile(rows) {
    let length=0,last
    for(const [i,[r,z,tilt,tint=1]] of rows.entries()){
      if(i)length+=Math.hypot(r-rows[i-1][0],z-rows[i-1][1])
      const a=tilt*tau/360,s=Math.sin(a),c=Math.cos(a)
      const ring=Array.from({length:sides+1},(_,j)=>{
        const q=tau*(j%sides)/sides,x=Math.cos(q),y=Math.sin(q)
        const wear=(1-tint)*.06*Math.cos(5*q+.6)*Math.sin(3*q)
        return point(r*x,r*y,z,s*x,s*y,c,tint+wear,tau*rows[0][0]*j/sides,length)
      })
      if(last)join(last,ring)
      last=ring
    }
  }
  function circle(r,z,tint) {
    return Array.from({length:sides},(_,i)=>{
      const q=tau*i/sides
      return point(r*Math.cos(q),r*Math.sin(q),z,0,0,1,tint)
    })
  }
  function fill(outline,holes=[]) {
    const path=ids=>ids.map(i=>new T.Vector2(pos[3*i],pos[3*i+1]))
    const ids=outline.concat(...holes)
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(path(outline),holes.map(path)))
      index.push(ids[a],ids[b],ids[c])
  }

  profile([[61,0,90,.76],[60.7,9.5,85,.96],[60,11,47],[58,11.8,10,.57]])
  profile([[58,11.8,118,.57],[59.3,12.7,99,.92],[59,18,76],
    [56.8,25.8,63],[55,28.1,33],[53.8,28.5,0]])

  // Cut each rounded mouth out of the annulus. Separate normals at the
  // rims keep the plastic bright while the tapered wells remain dark.
  const holes=[]
  for(const side of [0,Math.PI])for(let j=0;j<8;j++){
    const angle=side+(j-3.5)*tau/sides,c=Math.cos(angle),s=Math.sin(angle)
    const length=10.8-.18*(j-3.5)**2
    const width=3.25,radius=1.1
    const path=roundPlan(length,width,radius).getPoints(1).slice(0,-1)
    function rim(scale,z,tint,inside) {
      return path.map(({x,y})=>{
        const u=46.9+scale*x,v=scale*y
        const dx=T.MathUtils.clamp(x,radius-length/2,length/2-radius)-x
        const dy=T.MathUtils.clamp(y,radius-width/2,width/2-radius)-y
        const k=inside ? 1/Math.hypot(dx,dy,.24) : 0
        return point(c*u-s*v,s*u+c*v,z,k*(c*dx-s*dy),k*(s*dx+c*dy),inside ? .24*k : 1,tint)
      })
    }
    holes.push(rim(1,28.5,.92,false))
    const mouth=rim(1,28.5,.42,true),base=rim(.85,24,.035,true)
    join([...mouth,mouth[0]],[...base,base[0]])
    fill(rim(.85,24,.035,false))
  }
  fill(circle(53.8,28.5,1),[circle(40,28.5,.89),...holes])

  profile([[40,28.5,0,.89],[38.5,27,-61,.42]])
  profile([[38.5,27,88,.42],[38,34,84,.92],[36.6,42.9,68],
    [35.1,45.1,32],[32.8,45.8,0]])
  const face=circle(32.8,45.8,1),center=point(0,0,46,0,0,1,1)
  for(let i=0;i<sides;i++)index.push(face[i],face[(i+1)%sides],center)

  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  g.setIndex(index)
  return g
}

const shell=housing()
const ivory=mat('plastic',{color:0xedeae1,roughness:.47,vertexColors:true})
export function alarm(parent,x,y,z,wall=false) {
  const p=group(parent,'Detector',x,y,z)
  const depth=wall?0:.034
  if(!wall){
    p.rotation.x=Math.PI/2
    // The darker collar meets the surface raceway in the 00:48 view.
    const collar=turn(p,mat('whiteMetal',{color:0xa09b90,roughness:.6}),0,0,0,
      [[.060,0],[.059,.030],[.0595,.033],[.061,depth]],36)
    collar.rotation.x=Math.PI/2
    collar.name='Painted surface collar'
  }
  mesh(p,ivory,shell,0,0,depth).name='Slotted ivory housing'
  rod(p,0xbab6ac,.014,0,depth+.0456,.014,0,depth+.0466,.0028,.0024,10)
  ball(p,mat('plastic',{color:0x802c23,roughness:.24}),.014,0,depth+.0466,.0018,.0018,.0014,8)
  return p
}
