import * as T from 'three'
import { group, mat, mesh, uv } from '../kit.js'
import { tau } from '../common/forms.js'

// Section dimensions in mm. +Z points towards the player. Each station runs
// from the outside parting line over the deck and inlay to the inside of the
// grip. The sections fan around the shoulder, then turn down towards the seat.
//    rim X Z Y    deck X Z Y    inlay X Z Y    inside X Z Y    belly height
const stations = [
  [ 0,-44,31,       0,-36,45,       0,-13,43,       0,19,28,    13],
  [16,-44,31,      15,-36,45,      14,-13,43,      13,20,28,    13],
  [36,-44,31,      34,-36,45,      28,-13,43,      24,21,28,    12],
  [50,-43,30,      48,-35,45,      33,-10,43,      31,21,28,    10],
  [61,-40,30,      57,-32,44.5,    36, -6,42.5,    35,22,27,     8],
  [68,-34,29,      63,-27,44,      38, -1,42,      38,24,26,     7],
  [72,-25,28,      66,-19,43,      40,  5,41,      40,27,24,     6],
  [75,-13,26,      68, -9,42,      43, 12,39,      42,31,22,     5],
  [77,  1,24,      69,  1,41,      46, 20,36,      45,37,19,     4],
  [79, 15,21,      69, 14,38,      49, 29,32,      49,44,16,     2],
  [80, 28,18,      68, 26,34,      53, 38,27,      54,50,12,      .5],
  [79, 40,14,      68, 38,28,      57, 46,22,      59,55, 9,     0],
  [77, 49,11,      68, 47,22,      61, 52,17,      63,58, 7,      .5],
  [75, 54, 9,      69, 53,16,      65, 56,13,      66,59, 7,     2],
  [73, 57, 8,      70, 56,12,      68, 58,10,      68,59.3,7,    4]
]

const ivory = mat('plastic',{color:0xf0f1f4,roughness:.46})
const inset = mat('black',{color:0x24252b,roughness:.48})
const joint = mat('black',{color:0x101116,roughness:.32})
const rim = mat('black',{color:0x767985,roughness:.38})
const key = mat('plastic',{color:0xc4c7d1,roughness:.21})
const tire = mat('rubber',{color:0x34353a,roughness:.81})

function mould() {
  // Shared vertices give a continuous highlight within each finish. Parting
  // lines and the lip of each cap deliberately break the normal across it.
  const surfaces=new Map()
  function tri(material,a,b,c) {
    if(!surfaces.has(material)) surfaces.set(material,{points:new Map(),indices:[]})
    const {points,indices}=surfaces.get(material)
    for(const p of [a,b,c]){
      if(!points.has(p)) points.set(p,points.size)
      indices.push(points.get(p))
    }
  }
  function strip(a,b,finish) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      const m=typeof finish==='function'?finish(i):finish
      tri(m,a[i],a[j],b[i])
      tri(m,b[i],a[j],b[j])
    }
  }
  function cap(loop,center,finish,bottom=false) {
    loop.forEach((p,i)=>{
      const q=loop[(i+1)%loop.length]
      const m=typeof finish==='function'?finish(i):finish
      tri(m,center,bottom?q:p,bottom?p:q)
    })
  }

  // One closed skin from tip to tip. The outer seam and the dark sweep down
  // the inner grip share edges with the white shell, including at the crotch.
  function section(row,s) {
    const [rx,rz,ry, dx,dz,dy, sx,sz,sy, ix,iz,iy, low]=row
    const point=(x,y,z)=>[s*x,y,z]
    const shoulder=(t,v)=>point(rx+(dx-rx)*t,ry+(dy-ry)*v,rz+(dz-rz)*t)
    const face=(t,h)=>point(sx+(ix-sx)*t,h,sz+(iz-sz)*t)
    const back=(t,h)=>point(ix+(rx-ix)*t,h,iz+(rz-iz)*t)
    const lift=Math.min(1,(ry-low)/12)
    return [
      shoulder(0,0),shoulder(.002,.043),shoulder(.11,.52),shoulder(.45,.88),
      shoulder(1,1),point((dx+sx)/2,(dy+sy)/2+.55*lift,(dz+sz)/2),face(0,sy),
      face(.035,sy-.67*lift),face(.47,sy-(sy-iy)*.14),
      face(.78,sy-(sy-iy)*.32),face(.95,sy-(sy-iy)*.58),face(1,iy),
      back(.022,iy-(iy-low)*.4),back(.095,low+(iy-low)*.25),
      back(.24,low+(iy-low)*.05),back(.48,low),back(.70,low+(ry-low)*.05),
      back(.87,low+(ry-low)*.26),back(.97,ry-(ry-low)*.43)
    ]
  }
  const center=section(stations[0],1)
  for(const s of [-1,1]){
    let prev=center
    for(let j=1;j<stations.length;j++){
      const row=section(stations[j],s)
      strip(s>0?prev:row,s>0?row:prev,i=>{
        if(i===0) return rim
        if(i<6) return j<=2?joint:ivory
        if(i===6) return joint
        return i<=11?inset:ivory
      })
      prev=row
    }
    cap(prev,[s*70.8,7,59.5],i=>i>=6&&i<=11?inset:ivory,s<0)
  }

  // Sweep a convex outline through [scale, height, finish] rings, ending
  // in a crown or shallow dish. The lower edges seat inside the moulding.
  const circle=n=>Array.from({length:n},(_,i)=>[Math.sin(tau*i/n),Math.cos(tau*i/n)])
  function button(plan,x,z,base,profile,top,tilt=0,close=false) {
    let last
    for(const [r,h,m] of profile){
      const loop=plan.map(([u,v])=>[x+u*r,base+h+tilt*v*r,z+v*r])
      if(last) strip(last,loop,m)
      else if(close) cap(loop,[x,base+h,z],m,true)
      last=loop
    }
    cap(last,[x,base+top,z],profile.at(-1)[2])
  }

  // The touch surface flares at the shoulders and rolls over the rear edge.
  const padEdge=[ [24,14],[27,13.5],[29,12],[30,9],[33,-11],
    [32.7,-13.6],[31,-15],[26,-15.5] ]
  const reflected=half=>[...half,...half.slice().reverse().map(([u,v])=>[-u,v])]
  button(reflected(padEdge),0,-28,45,[
    [.97,-13],[1.039,-8,joint],[1.036,.45,joint],[1,.65,rim],[.996,1.25,ivory],[.968,1.9,ivory]
  ],2.2,-.065)

  const shoulder=reflected([[8,6],[11,5],[12.5,3],[12,-2],[10,-4.5],[5,-5.8]])
  const rocker=reflected([[2.9,4.4],[3.8,3.4],[3.8,-1.6],[3.2,-2.6],[.65,-4.7]])
  for(const s of [-1,1]){
    // The two lower triggers and both grip heels rest on the support plane.
    const rear=shoulder.map(([u,v])=>[u,v+.16*s*u])
    button(rear,s*49,-44,0,[
      [.55,0,joint],[.69,.8,joint],[.85,6,inset],[.95,19,inset],[.96,23,joint]
    ],23,0,true)
    button(rear,s*49,-43,0,[
      [1,24,joint],[1.06,25,joint],[1.07,35,inset],[1.01,38,inset],[.84,39.2,inset]
    ],39.6,0,true)

    // Concentric socket, pivot and narrow neck below a dished rubber pad.
    button(circle(18),s*23.6,4,40,[
      [14.4,-7],[14.3,-1.3,inset],[13.1,.25,inset],[12.6,1.7,inset],[11.4,2.05,joint],
      [10.2,1.6,joint],[9.5,1.8,tire],[7.2,4.8,tire],[5.2,6,joint],
      [5.1,10,joint],[8.7,12,tire],[9.6,13,tire],[9.65,15.2,tire],
      [8.7,16.1,tire],[7,16.1,tire],[6.2,15.45,tire]
    ],14.8,-.105)

    // Slender auxiliary key next to the upper edge of the touch surface.
    const slot=circle(10).map(([u,v])=>[u*1.7-.45*s*v,v*3.6])
    button(slot,s*37.6,-30,44.7,[
      [1.3,-1.5],[1.23,.42,rim],[1,.48,joint],[.95,1.95,key],[.8,2.22,key]
    ],2.3,-.074)

    for(let i=0;i<4;i++){
      const a=tau*i/4, c=Math.cos(a), d=Math.sin(a)
      const x=s*51.5+d*(s<0?6.9:10.25), z=-19.5+c*(s<0?6.9:10.25)
      const y=43.9-.084*(z+19.5)
      // Four individual tapered directional keys point toward a common well.
      const plan=s<0?rocker.map(([u,v])=>[u*c+v*d,v*c-u*d]):circle(12).map(([u,v])=>[4.55*u,4.55*v])
      button(plan,x,z,y,[
        [1.15,-2.6],[1.12,.52,rim],[1,.64,rim],[.98,2.65,key],[.84,3.22,key]
      ],3.42,-.084)
    }
  }
  // The unmarked center key and the small speaker grille sit between the sticks.
  button(circle(14),0,1,40.8,[[4.6,-1],[4.5,.52,joint],[3.95,.64,rim],[3.8,1.55,inset]],1.72,-.16)
  for(const z of [-8.5,-5.8]){
    const n=z<-7?5:4
    for(let i=0;i<n;i++) button(circle(7),(i-(n-1)/2)*2.9,z,41.1-.1*z,
      [[.76,-.6],[.72,.18,joint]],.14,-.1)
  }
  const mute=circle(12).map(([u,v])=>[u*5.9,v*1.75])
  button(mute,0,9.6,39,[[1.22,-2],[1.18,.45,joint],[1,.6,rim],[.93,1.3,key]],1.4,-.22)

  const parts=[]
  for(const [material,{points,indices}] of surfaces){
    const geometry=new T.BufferGeometry()
    const positions=Array.from(points.keys()).flat().map(v=>v*.001)
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setIndex(indices)
    parts.push([material,uv(geometry)])
  }
  return parts
}

let parts
export function pad(p,x,y,z,yaw) {
  const g=group(p,'Game controller',x,y,z,yaw)
  parts??=mould()
  for(const [material,geometry] of parts) mesh(g,material,geometry)
  return g
}
