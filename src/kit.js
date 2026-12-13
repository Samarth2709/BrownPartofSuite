// Geometry in SI units. Both the baker and the browser use these constructors.
import * as T from 'three'
import { createMaterial } from './materials/index.js'

const materials=new Map(), solids=new Map(), up=new T.Vector3(0,1,0)
export function mat(key,opts={}) {
  if (key?.isMaterial) return key
  const id=typeof key+'|'+key+'|'+JSON.stringify(opts, (k,v)=>v?.isTexture?v.uuid:v)
  if(!materials.has(id)) materials.set(id,createMaterial(key,opts))
  return materials.get(id)
}
function cached(id,build){
  if (!solids.has(id)) solids.set(id,build())
  return solids.get(id)
}
export function group(parent,name='',x=0,y=0,z=0,yaw=0) {
  const g=new T.Group()
  g.name=name;g.position.set(x,y,z);g.rotation.y=yaw; parent.add(g)
  return g
}
export function mesh(p,m,geometry,x=0,y=0,z=0) {
  const obj=new T.Mesh(geometry,mat(m))
  obj.position.set(x,y,z)
  if(obj.material.userData.noBake) obj.userData.noBake=true
  p.add(obj); return obj
}
export function uv(g,ox=0,oy=0,oz=0){
  if(!g.attributes.normal) g.computeVertexNormals()
  const {position:p,normal:n}=g.attributes,t=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+ox,y=p.getY(i)+oy,z=p.getZ(i)+oz
    const a=n.getX(i),b=n.getY(i),c=n.getZ(i),X=Math.abs(a),Y=Math.abs(b),Z=Math.abs(c)
    if (Y>X && Y>Z){ t[2*i]=x; t[2*i+1]=b>0?-z:z }
    else if(X>Z){ t[2*i]=a>0?-z:z;t[2*i+1]=y }
    else {t[2*i]=c<0?-x:x;t[2*i+1]=y}
  }
  g.setAttribute('uv',new T.BufferAttribute(t,2));return g
}

// Six flat faces, 12 rolled edges, 8 spherical triangular patches. Tessellation
// only follows curvature. A fine highlight needn't subdivide an entire panel.
function fillet(w,h,d,r,k){
  const half=[w/2-r,h/2-r,d/2-r]
  const pos=[],norm=[],tex=[],idx=[]
  let face=0
  function point(s,v){
    const f=1/Math.hypot(...v),n=v.map(x=>x*f)
    const p=s.map((x,i)=>half[i]*x+r*n[i])
    pos.push(...p);norm.push(...n)
    if(face===0) tex.push(-s[0]*p[2],p[1])
    if(face===1) tex.push(p[0],-s[1]*p[2])
    if(face===2) tex.push(s[2]*p[0],p[1])
    return pos.length/3-1
  }
  function tri(a,b,c){
    let A=a*3,B=b*3,C=c*3
    const x=pos[B]-pos[A],y=pos[B+1]-pos[A+1],z=pos[B+2]-pos[A+2]
    const u=pos[C]-pos[A],v=pos[C+1]-pos[A+1],w=pos[C+2]-pos[A+2]
    if((y*w-z*v)*norm[A]+(z*u-x*w)*norm[A+1]+(x*v-y*u)*norm[A+2]>0)idx.push(a,b,c)
    else idx.push(a,c,b)
  }
  const pm=[-1,1]
  for(let a=0;a<3;a++){
    const b=(a+1)%3,c=(a+2)%3
    for(const sign of pm){
      const n=[0,0,0],s=[0,0,0]; n[a]=s[a]=sign
      face=a
      let q=[]
      for(const t of pm)for(const u of pm){ s[b]=t;s[c]=u;q.push(point(s,n)) }
      tri(q[0],q[1],q[2]);tri(q[2],q[1],q[3])
    }
    for(const i of pm)for(const j of pm){
      const s=[0,0,0],n=[0,0,0]
      s[a]=i;s[b]=j
      face=a
      let l0,r0
      for(let t=0;t<=k;t++){
        n[a]=i*(k-t);n[b]=j*t
        s[c]=-1;const l=point(s,n)
        s[c]=1;const right=point(s,n)
        if(t){tri(l0,r0,l);tri(right,l,r0)}
        l0=l;r0=right
      }
    }
  }
  face=2
  for(const i of pm) for(const j of pm) for(const l of pm){
    const s=[i,j,l],rows=[]
    for(let a=0;a<=k;a++){
      const row=[]
      for(let b=0;b<=k-a;b++){
        const v=point(s,[i*a,j*b,l*(k-a-b)])
        row.push(v)
        if(a){
          const prev=rows[a-1]
          tri(prev[b],prev[b+1],v)
          if(b)tri(row[b-1],v,prev[b])
        }
      }
      rows.push(row)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(idx);g.type='FilletBox'; g.parameters={width:w,height:h,depth:d,radius:r,segments:k}
  return g
}
export function box(p,m,x,y,z,w,h,d,bevel=0,segments=2){
  const r=Math.min(bevel,.499*Math.min(w,h,d))
  const k=Math.max(1,Math.round(segments))
  const worldUV=['floor','slate','tile','mosaic'].includes(m?.name??m)
  const id=['b',w,h,d,r,k].join(',')
  let g=cached(id,()=>r>0?fillet(w,h,d,r,k):uv(new T.BoxGeometry(w,h,d)))
  if(worldUV && !r) g=uv(g.clone(),x,y,z)
  return mesh(p,m,g,x,y,z)
}
export function rod(p,m,x1,y1,z1,x2,y2,z2,r,r2=r,sides=12){
  const a=new T.Vector3(x2-x1,y2-y1,z2-z1),len=Math.max(.00001,a.length())
  const g=cached(['r',r,r2,len,sides].join(','),()=>{
    const geo=new T.CylinderGeometry(r2,r,len,sides)
    const q=geo.attributes.uv
    for(let i=0;i<q.count;i++){
      const cap=Math.abs(geo.attributes.normal.getY(i))>.999
      q.setXY(i,q.getX(i)*(r+r2)*(cap?1:Math.PI),q.getY(i)*(cap?r+r2:len))
    }
    return geo
  })
  const obj=mesh(p,m,g,(x2+x1)/2,(y2+y1)/2,(z2+z1)/2)
  obj.quaternion.setFromUnitVectors(up,a.normalize())
  return obj
}
export function ball(p,m,x,y,z,rx,ry=rx,rz=rx,segments=16) {
  const g=cached(['s',rx,ry,rz,segments].join(','),()=>{
    const g=new T.SphereGeometry(1,segments,Math.max(4,Math.ceil(segments*.625)))
    g.scale(rx,ry,rz)
    const q=g.attributes.uv
    for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)*Math.PI*(rx+rz),q.getY(i)*Math.PI*ry)
    return g
  })
  return mesh(p,m,g,x,y,z)
}
export function pipe(p,m,points,r,segments=0,sides=8){
  const knots=points.map(b=>b.isVector3?b:new T.Vector3(...b))
  const curve=new T.CatmullRomCurve3(knots)
  const geo=new T.TubeGeometry(curve,segments||Math.max(knots.length*3,8),r,sides,false)
  const q=geo.attributes.uv,len=curve.getLength()
  for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)*len,q.getY(i)*Math.PI*r*2)
  return mesh(p,m,geo)
}
export function tag(p,text,x,y,z,w,h,yaw=0,fg='#eeeeea',bg='#393b41',options={}){
  const paper=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.FrontSide,toneMapped:false})
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas')
    c.width=Math.max(128,Math.min(1024,Math.ceil(w*3000)))
    c.height=Math.max(32,Math.round(c.width*h/w))
    const g=c.getContext('2d')
    if(bg&&bg!=='transparent'){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)}
    g.fillStyle=fg;g.textAlign=options.align||'center';g.textBaseline='middle'
    const size=Math.round(c.height*(options.size??.43))
    g.font=(options.weight||'bold')+' '+size+'px '+(options.font||'Arial')
    const lines=String(text).split('\n')
    for(let i=0;i<lines.length;i++)g.fillText(lines[i],c.width*(g.textAlign==='left'?.07:g.textAlign==='right'?.93:.5),
      c.height*(options.top??.52)+size*1.1*(i-(lines.length-1)/2),c.width*.90)
    paper.map=new T.CanvasTexture(c);paper.map.colorSpace=T.SRGBColorSpace;paper.map.anisotropy=4
  }
  const a=mesh(p,paper,new T.PlaneGeometry(w,h),x,y,z)
  a.name='Sign · '+text;a.rotation.y=yaw;a.userData.noBake=true
  return a
}

// Annotations remain attached while the builder rotates and moves each group.
// The flattened entries are made once all transforms have been resolved.
export function block(p,x,y,z,w,h,d){
  const b={x,y,z,w,h,d}; (p.userData.blocks??=[]).push(b);return b
}
export function floor(p,x,z,w,d,y,yEnd=y){
  const b={x,z,w,d,y,yEnd};(p.userData.floors??=[]).push(b);return b
}
export function door(p,id,openAngle,initial=0){
  p.userData.dynamic=true
  p.userData.door={id,closed:p.rotation.y,openAngle,initial}
  p.rotation.y+=initial*openAngle
  return p
}
export function light(p,x,y,z,color,intensity,radius=.16,range=5) {
  const a=group(p,'Emitter',x,y,z)
  a.userData.source={color,intensity,radius,range};return a
}
export function mirror(obj,kind='silver'){
  obj.userData.noBake=true;obj.userData.mirror=kind;return obj
}

export function updateVolume(b) {
  const e=b.node.matrixWorld.elements,s=b.local
  b.x=e[0]*s.x+e[4]*s.y+e[8]*s.z+e[12]
  b.y=e[1]*s.x+e[5]*s.y+e[9]*s.z+e[13]
  b.z=e[2]*s.x+e[6]*s.y+e[10]*s.z+e[14]
  const u=Math.hypot(e[0],e[2]),v=Math.hypot(e[8],e[10])
  b.c=e[0]/u;b.s=-e[2]/u;b.a=Math.abs(s.w*u*.5);b.b=Math.abs(s.d*v*.5)
  b.half=(s.h??0)*Math.abs(e[5])*.5
  b.dy=((s.yEnd??s.y)-s.y)*e[5]
  b.dx=Math.abs(b.c*b.a)+Math.abs(b.s*b.b)
  b.dz=Math.abs(b.s*b.a)+Math.abs(b.c*b.b)
  return b
}

export function collect(scene) {
  const state={scene,blocks:[],floors:[],lights:[],mirrors:[],doors:[]}
  scene.updateMatrixWorld(true)
  function visit(node,leaf){
    const u=node.userData
    if(u.door){
      leaf={...u.door,node,blocks:[],fraction:u.door.initial,target:u.door.initial}
      state.doors.push(leaf)
    }
    if(u.source){const q=new T.Vector3().setFromMatrixPosition(node.matrixWorld)
      state.lights.push({x:q.x,y:q.y,z:q.z,...u.source})
    }
    if (node.material?.userData?.noBake)u.noBake=true
    if (u.mirror)state.mirrors.push(node)
    for(const list of ['blocks','floors']){
      if(!u[list]) continue
      for(const local of u[list]){
        const b=updateVolume({node,local,leaf})
        state[list].push(b)
        if(leaf)leaf.blocks.push(b)
      }
    }
    for(const sub of node.children)visit(sub,leaf)
  }
  visit(scene,null)
  return state
}
