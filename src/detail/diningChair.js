import * as T from 'three'
import {block, group, mat, mesh} from '../kit.js'
import {seeded} from '../common/forms.js'
import {pullover} from './pullover.js'

const {abs, max, hypot, sign, SQRT1_2} = Math
const V = (x,y,z) => new T.Vector3(x,y,z)
const ease = T.MathUtils.smoothstep

// Work in chair-local millimetres. Transport the stock's normals through
// the same bends as its vertices, including along the small routed edges.
function stock() {
  const pos=[], norm=[], uv=[], color=[], index=[]
  function surface(shape) {
    const basis=new T.Matrix4(), normal=new T.Matrix3()
    return (x,y,z,nx,ny,nz,u,v,tone) => {
      const du=shape(x+.1,y,z).sub(shape(x-.1,y,z))
      const dv=shape(x,y+.1,z).sub(shape(x,y-.1,z))
      const dw=shape(x,y,z+.1).sub(shape(x,y,z-.1))
      normal.getNormalMatrix(basis.makeBasis(du,dv,dw))
      const i=pos.length/3
      pos.push(...shape(x,y,z).multiplyScalar(.001))
      norm.push(...V(nx,ny,nz).applyNormalMatrix(normal))
      uv.push(u*.001,v*.001)
      color.push(tone, tone, tone*(.85+.15*tone))
      return i
    }
  }
  function quad(a,b,c,d) { index.push(a,b,d, d,b,c) }
  function join(a,b) {
    for(let i=1;i<a.length;i++) quad(a[i-1],a[i],b[i],b[i-1])
  }
  function geometry() {
    const g=new T.BufferGeometry()
    for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',color,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size))
    g.setIndex(index)
    return g
  }
  return {surface,quad,join,index,geometry}
}

// Two veneer faces and one continuous edge. Separate UVs run along
// the cut, with a darker inner ply between the two eased shoulders.
function panel(wood,shape,xs,ys,r,t,b,phase) {
  const vertex=wood.surface(shape)
  const mirror=a=>[...a.slice(1).reverse().map(x=>-x),...a]
  const x=mirror(xs), y=mirror(ys), w=x.length-1, h=y.length-1
  const a=x[w]-r+b, c=y[h]-r+b
  const grid=y.map(v=>x.map(u=>{
    const dx=sign(u)*max(0,abs(u)-a), dy=sign(v)*max(0,abs(v)-c)
    const len=hypot(dx,dy), cut=max(0,len-(r-b))
    const nx=len ? dx/len : 0, ny=len ? dy/len : 0
    return [u-cut*nx,v-cut*ny,nx,ny]
  }))
  for(const s of [-1,1]) {
    const ids=grid.map(row=>row.map(([u,v])=>
      vertex(u,v,t*s,0,0,s,phase+u*s,v+90,s>0 ? 1 : .95)))
    for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
      const p=ids[j], q=ids[j+1]
      if(s>0) wood.quad(p[i],p[i+1],q[i+1],q[i])
      else wood.quad(q[i],q[i+1],p[i+1],p[i])
    }
  }
  const rim=[]
  for(let i=0;i<w;i++)rim.push(grid[0][i])
  for(let j=0;j<h;j++)rim.push(grid[j][w])
  for(let i=w;i>0;i--)rim.push(grid[h][i])
  for(let j=h;j>=0;j--)rim.push(grid[j][0])
  const d=b*SQRT1_2
  let previous
  for(const [offset,z,nz,tone] of [
    [0,-t,-1,.95], [d,-t+b-d,-SQRT1_2,1.05], [b,b-t,0,.94],
    [b,-1.3,0,.98], [b,0,0,.69], [b,1.3,0,1.01],
    [b,t-b,0,1.06], [d,t-b+d,SQRT1_2,1.12], [0,t,1,1]
  ]) {
    let length=0
    const ring=rim.map(([u,v,nx,ny],i)=>{
      if(i) length+=hypot(u-rim[i-1][0],v-rim[i-1][1])
      const radial=Math.sqrt(1-nz*nz)
      return vertex(u+nx*offset,v+ny*offset,z,nx*radial,ny*radial,nz,
        phase+length,450+z*2,tone)
    })
    if(previous) wood.join(previous,ring)
    previous=ring
  }
}

// Solid maple members, grain down their length. The post caps expose
// a crosscut with arcing figure. The rail ends are housed in the legs.
function member(wood,shape,w,d,r,rows,phase) {
  const vertex=wood.surface(shape)
  const path=[]
  for(const [x,z] of [[1,1],[1,-1],[-1,-1],[-1,1]]) {
    const corner=(nx,nz)=>path.push([(w/2-r)*x+r*nx,(d/2-r)*z+r*nz,nx,nz])
    if(x===z) corner(0,z)
    else corner(x,0)
    if(rows.length>2) corner(x*SQRT1_2,z*SQRT1_2)
    if(x===z) corner(x,0)
    else corner(0,z)
  }
  path.push(path[0])
  let previous
  for(const [y,inset=0] of rows) {
    const end=y===rows[0][0] ? -1 : 1
    let length=0
    const ring=path.map(([x,z,nx,nz],i)=>{
      if(i) length+=hypot(x-path[i-1][0],z-path[i-1][1])
      return vertex(x-inset*nx,y,z-inset*nz,nx,inset ? end : 0,nz,
        phase+y,185+length,inset ? .86 : .94)
    })
    if(previous) wood.join(previous,ring)
    previous=ring
    if(y!==rows[0][0] && y!==rows.at(-1)[0]) continue
    const cap=(x,z)=>vertex(x,y,z,0,end,0,phase+x,636+2*hypot(x+14,z+39),.84)
    const center=cap(0,0)
    const edge=path.map(([x,z,nx,nz])=>cap(x-inset*nx,z-inset*nz))
    for(let i=1;i<edge.length;i++) {
      if(end>0) wood.index.push(center,edge[i-1],edge[i])
      else wood.index.push(center,edge[i],edge[i-1])
    }
  }
}

function backDepth(x,y) {
  const q=(x/224)**2
  return -265+43*q+(839-8*q-y)*22/166
}

function maple() {
  const wood=stock()
  // Match the jersey's sample spacing at the shoulder of each rounded
  // corner as well as the wider stations along the original bowed crown.
  const step=224/6, radius=step/3
  panel(wood,(x,v,z)=>{
    const y=756+v-8*(x/224)**2
    return V(x,y,backDepth(x,y)+z)
  },[0,step,2*step,3*step,4*step,5*step,224-radius,221.5],[0,83-radius,80.5],radius,8,2.5,0)

  // Keep the 457.5 mm bearing plane for the reader and the folded sleeve.
  // The seat rises at its sides, turns down over the front and is relieved
  // at the two rear corners to clear the continuous stiles.
  panel(wood,(x,v,t)=>{
    const lift=3.4*ease(abs(x),138,217)+2*ease(v,93,207.5)-2.1*ease(-v,158,217)
    const relief=24*ease(abs(x),124,160)*ease(v,97,207.5)
    return V(x,443+t+lift*(t+14.5)/29,10-v+relief)
  },[0,80,136,148,160,190,199.3,212.5],[0,92,145,180.5,189.8,203],27,14.5,4.5,673)

  for(const s of [-1,1]) {
    member(wood,(x,y,z)=>V(187*s+x,y,185.25-(y-12)*.025+z),
      34,37,2.7,[[11,1.35],[12.35],[429]],391*s)
    member(wood,(u,y,z)=>{
      const x=176*s+u
      const bottom=-153-(y-10)*.095+z
      const depth=31.5-6*ease(y,665,795)
      const top=backDepth(x,y)-7.1+depth*(z/41-.5)
      return V(x,y,T.MathUtils.lerp(bottom,top,ease(y,411,665)))
    },37,41,3,[[10,1.5],[11.5],[411],[493],[583],[665],[734],[793.5],[795,1.5]],816*s)
    for(const [height,w,h] of [[406,22,46],[177,18,29]]) {
      member(wood,(x,z,v)=>V(s*(176+(z+175)*.031)+x,height-v,z),
        w,h,2.2,[[-178],[168]],s*height)
    }
  }
  for(const [y,z,width,h,d] of [[402,175,348,54,26],[402,-178,324,54,25],[199,-171,324,29,21]]) {
    member(wood,(u,x,v)=>V(x,y-u,z+v),h,d,2.5,[[-width/2],[width/2]],z)
  }
  return wood.geometry()
}

function glides() {
  const pads=stock()
  for(const s of [-1,1])for(const [x,z,h] of [[176,-153,10],[187,185.25,11]]) {
    member(pads,(u,y,v)=>V(x*s+u,y,z+v),29,29,9,[[0],[h+.4]],0)
  }
  return pads.geometry()
}

// Share the frame buffers across all six chairs. Only the grain origin
// varies, so the same streaks don't repeat on adjacent backs.
// Back heights fitted at 1:31, 1:33 and 1:35.5. Shorten only the stiles
// between the seat and crest. The draped knit follows this same map,
// keeping its sleeve on the seat and the full curve of the top intact.
function fitBack(geometry) {
  const {position,normal}=geometry.attributes, n=new T.Vector3()
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)
    if(y<=.488)continue
    const u=Math.min(1,(y-.488)/.236)
    position.setY(i,y-.039*u*u*(3-2*u))
    n.fromBufferAttribute(normal,i)
    n.y/=1-.039*6*u*(1-u)/.236
    n.normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  geometry.boundingBox=geometry.boundingSphere=null
  return geometry
}
const frame=fitBack(maple()), feet=glides()
export function chair(p,x,z,yaw,coat=false) {
  const g=group(p,'Dining chair · bowed back',x,0,z,yaw)
  block(g,0,.385,0,.423,.77,.441)
  const offset=seeded(Math.round(100000*x+1000*z+100*yaw))()*1.85
  const wood=new T.BufferGeometry().setIndex(frame.index)
  for(const key of ['position','normal','color']) wood.setAttribute(key,frame.attributes[key])
  const uv=frame.attributes.uv.clone()
  for(let i=0;i<uv.count;i++) uv.setX(i,uv.getX(i)+offset)
  wood.setAttribute('uv',uv)
  const finish=mat('maple',{color:0xc6883e,roughness:.39,vertexColors:true})
  mesh(g,finish,wood).name='Bent maple back, seat and frame'
  mesh(g,'rubber',feet).name='Inset glides'
  if(coat) {
    pullover(g).traverse(o=>{
      if(o.isMesh)fitBack(o.geometry)
    })
  }
}
