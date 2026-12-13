import {updateVolume} from './kit.js'
import {L} from './layout.js'

export const human={radius:.188,height:1.76,eye:1.555,pace:1.32}
export const spawn={x:L.doors.H206.x-.035,z:L.doors.H206.z-1.055,y:L.entry.y,yaw:Math.PI+.022,pitch:-.165}
const cap=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const abs=Math.abs
const tol=.00002

function elevationAt(q,x,z) {
  const dx=x-q.x,dz=z-q.z
  if(abs(dx)>q.dx+tol||abs(dz)>q.dz+tol)return NaN
  const lx=dx*q.c-dz*q.s,lz=dx*q.s+dz*q.c
  if(abs(lx)>q.a+tol||abs(lz)>q.b+tol) return NaN
  return q.y+q.dy*(.5+.5*lz/q.b)
}
export function ground(floors,x,h,z,maxStep=.21) {
  let best=NaN,gap=maxStep
  for(const b of floors) {
    const y=elevationAt(b,x,z)
    if(abs(y-h)<gap){best=y;gap=abs(y-h)}
  }
  return best
}

// Broad phase in world space. Narrow phase in each wall or door's local frame.
// Capsule height prevents the stairway below the avatar from blocking the landing.
function overlaps(b,x,y,z,r,delta) {
  const dx=x-b.x,dz=z-b.z
  if(abs(dx)>r+b.dx||abs(dz)>r+b.dz || b.y-b.half>=y+human.height || b.y+b.half<=y+.085) return false
  const ax=dx*b.c-dz*b.s,az=dx*b.s+dz*b.c
  let u=ax-cap(ax,-b.a,b.a),v=az-cap(az,-b.b,b.b)
  const d2=u*u+v*v
  if(d2>=r*r)return false
  if(delta) {
    if(d2<1e-12) {
      if(b.a-abs(ax)<b.b-abs(az)){u=(ax<0?-1:1)*(b.a+r)-ax;v=0}
      else {v=(az<0?-1:1)*(b.b+r)-az;u=0}
    } else {
      const s=(r+.00001)/Math.sqrt(d2)-1
      u*=s;v*=s
    }
    delta[0]=u*b.c+v*b.s;delta[1]=v*b.c-u*b.s
  }
  return true
}
export function hit(world,x,y,z,r=human.radius,omit=null){
  return world.blocks.find(b=>(!omit||b.leaf!==omit)&&overlaps(b,x,y,z,r))
}

export function setDoor(d,fraction) {
  d.fraction=cap(fraction,0,1)
  d.node.rotation.y=d.closed+d.openAngle*d.fraction
  d.node.updateWorldMatrix(true,true)
  for(const b of d.blocks)updateVolume(b)
}
export function seekDoors(world,open=[],hinges={}) {
  for(const d of world.doors){
    d.target=open.includes('*')||open.includes(d.id)?1:open.includes('-'+d.id)?0:d.initial
    setDoor(d,hinges[d.id]??d.target)
    d.waiting=false
  }
}

const shift=[0,0]
export class Walker {
  constructor(world) {this.world=world;this.reset()}
  reset(){
    seekDoors(this.world);this.place(spawn)
  }
  place(q) {
    this.x=q.x;this.z=q.z;this.y=q.y;this.viewY=q.y
    this.yaw=q.yaw||0;this.pitch=q.pitch||0
    this.vx=this.vz=0;this.distance=0;this.step=0
    this.touching=null
  }
  look(dx,dy){
    this.yaw-=dx;this.pitch=cap(this.pitch-dy,-Math.PI*.482,Math.PI*.482)
  }
  focus() {
    let choice=null,best=4
    const x=-Math.sin(this.yaw),z=-Math.cos(this.yaw)
    for(const leaf of this.world.doors){
      const d=L.doors[leaf.id]
      if(!d||abs(this.y-d.y)>.6)continue
      const points=[d,...leaf.blocks]
      for(const p of points) {
        const dx=p.x-this.x,dz=p.z-this.z
        const along=dx*x+dz*z,side=abs(dx*z-dz*x)
        const distance=Math.hypot(dx,dz)
        if(distance>1.56 || along<-.04|| side>.49+along*.16)continue
        if(along<.05&&distance>.39)continue
        // Reject a leaf around a blind corner. A single nearby handle is a target too.
        let hidden=false
        for(let s=.11;s<distance-.09;s+=.09) {
          if(hit(this.world,this.x+dx*s/distance,this.y,this.z+dz*s/distance,.012,leaf)){hidden=true;break}
        }
        const score=distance+1.3*side
        if(!hidden&&score<best){best=score;choice=leaf}
      }
    }
    return choice
  }
  use(leaf=this.focus()){
    if(!leaf)return false
    leaf.target=leaf.target?0:1
    leaf.waiting=false
    return true
  }
  doors(dt){
    for(const d of this.world.doors) {
      const old=d.fraction
      if(old===d.target)continue
      const speed=(d.target===1?1.65:1.42)*(.53+1.15*Math.sin(Math.PI*old))
      const next=old+cap(d.target-old,-speed*dt,speed*dt)
      setDoor(d,next)
      if(d.blocks.some(b=>overlaps(b,this.x,this.y,this.z,human.radius))){
        // Hold at contact until the walker steps clear of the swing.
        setDoor(d,old);d.waiting=true
      } else d.waiting=false
    }
  }
  advance(dx,dz) {
    const w=this.world,r=human.radius
    let x=this.x+dx,z=this.z+dz
    let y=ground(w.floors,x,this.y,z)
    if(!Number.isFinite(y))y=this.y
    for(let step=0;step<4;step++){
      let touching=false
      for(const b of w.blocks)if(overlaps(b,x,y,z,r,shift)){
        x+=shift[0];z+=shift[1]
        if(b.leaf)this.touching=b.leaf
        touching=true
      }
      if(!touching) break
    }
    y=ground(w.floors,x,this.y,z)
    if(!Number.isFinite(y)) return
    if(hit(w,x,y,z,r-.00015))return
    this.distance+=Math.hypot(this.x-x,this.z-z)
    this.x=x;this.y=y;this.z=z
  }
  move(dx,dz) {
    this.touching=null
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.042))
    for(let i=0;i<count;i++)this.advance(dx/count,dz/count)
  }
  tick(dt,forward=0,side=0,pace=human.pace) {
    const length=Math.max(1,Math.hypot(forward,side))
    const c=Math.cos(this.yaw)*pace/length,s=Math.sin(this.yaw)*pace/length
    const vx=-s*forward+c*side,vz=-c*forward-s*side
    const start=this.distance
    const n=Math.max(1,Math.ceil(dt*90)),t=dt/n
    for(let i=0;i<n;i++){
      this.doors(t)
      const k=1-Math.exp(-t*(forward||side?14:23))
      this.vx+=(vx-this.vx)*k;this.vz+=(vz-this.vz)*k
      if(abs(this.vx)+abs(this.vz)>.0005)this.move(this.vx*t,this.vz*t)
      this.viewY+=(this.y-this.viewY)*(1-Math.exp(-t*20))
    }
    this.step+=(Math.min(1,(this.distance-start)/(dt*human.pace+.00001))-this.step)*(1-Math.exp(-dt*9))
  }
  camera(cam,bob=1){
    const delta=bob*this.step,a=this.distance*4.75
    cam.position.set(this.x, this.viewY+human.eye+.008*delta*Math.sin(2*a),this.z)
    cam.rotation.set(this.pitch,this.yaw,.0018*delta*Math.sin(a),'YXZ')
    cam.updateMatrixWorld()
  }
}
