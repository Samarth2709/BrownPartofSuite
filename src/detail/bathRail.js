import * as T from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { sheet } from '../common/forms.js'

// The close view at 2:11.5 shows a deep pleat by the bracket and two
// shallower gathers opening into a broad, rounded end with a small tag.
// Millimetres from the hinge-side selvedge, loft over the rail, front
// reach from its centre, and rise of the free hem.
const folds = [
  [0,1,9,8], [3,.4,13,10], [10,2,22,15], [18,3,30,19], [25,2,35,22],
  [31,.6,35,26], [34,0,30,30], [37,1,18,32], [40,2,8,35], [44,3,9,33],
  [47,3,21,28], [50,3.4,29,23], [55,2.6,33,18], [62,.3,30,13],
  [67,0,23,10], [71,.6,21,8], [75,2,25,6], [80,3.2,30,4], [86,2.4,31,2],
  [92,.6,26,1], [99,0,23,0], [105,.4,25,0], [114,1.6,31,1], [124,2.5,34,3],
  [134,2,33,7], [143,1.2,28,14], [150,.2,20,22], [155,0,13,31], [158,.6,8,37]
]

// Section round the square tube. A flat contact patch at the top gives
// way to a soft radius at either shoulder. Last pair is the outward normal.
const crown = [
  [0,-14.5,0,-1], [7,-13.7,.21,-.978], [11,-11.5,.71,-.704],
  [12.65,-7.6,1,0], [12.5,0,1,0], [12.65,7.6,1,0],
  [11,11.5,.71,.704], [7,13.7,.21,.978], [0,14.5,0,1]
]
const rear = [.06,.18,.38,.59,.78,.90,-12,-9,-5,0]
const front = [.045,.125,.25,.39,.54,.70,.84,.92,-14,-11,-8,-4,0]
const { sin, cos, exp, PI } = Math

function towel(p) {
  const positions=[], colors=[], uv=[], index=[]
  const nx=folds.length, ny=rear.length+crown.length+front.length, layer=nx*ny
  function vertex(x,y,z,u,v,shade) {
    positions.push(x*.001,y*.001,z*.001)
    uv.push(u*.001,v*.001)
    colors.push(shade,shade,shade)
    return positions.length/3-1
  }
  function quad(a,b,c,d) { index.push(a,b,d,b,c,d) }

  // Work from the back hem up over the rail and down the front. The
  // compressed pile releases below the bar and twists towards the tips.
  let u=0
  for (const side of [1,-1]) for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
    const [s,loft,reach,rise]=folds[i]
    const k=j-rear.length, back=k<0
    const edge=i===0||i===nx-1
    const nap=.025*sin(1.05*s+.86*j)+.017*cos(.33*s-1.72*j)
    let x=286-s, y,z, shade=1+nap, v
    if(k>=0 && k<crown.length) {
      const [h,r,a,b]=crown[k]
      const offset=loft+side*3.5
      y=h+a*offset
      z=r+b*offset
      v=295+[0,7,12,17,24,31,36,41,48][k]
    } else {
      const row=back?rear[-1-k]:front[k-crown.length]
      const length=back?295-7*sin(.071*s)-.28*rise:338-rise
      const t=row>0?row:1+row/length
      const open=1-(1-t)**3
      const end=row<=0, stitch=row===-11 || row===-9
      const tuck=exp(-(((s-41)/8)**2))
      const twist=sin(2.9*t+.031*s)
      x+=t*(back?4+4*twist:6-.08*s+3*twist)+1.8*sin(6*t)*sin(.06*s)
      y=-length*t
      const free=back?22+6*cos(.104*s+.9*t)+3*twist:reach+4*twist
      const ripple=sin(PI*t)*(2.1*cos(.16*s-3*t)+1.1*sin(.31*s+7*t))
      const depth=(14.5+loft)*(1-open)+open*free+ripple
      const thickness=end?(stitch?2.3:2.9):3.5+.85*open
      z=(back?-1:1)*(depth+side*thickness)
      shade*=1-(back ? .08 : .43*tuck)*open
      if(end) shade*=stitch ? .71 : .87
      v=back?295*(1-t):343+338*t
    }
    if(edge) shade*=.87
    if(side<0) shade*=.71
    // Follow the actual arc across each pleat so the nap doesn't stretch
    // across the steep walls. Allow for the binding on the reverse.
    u=i?u+Math.hypot(x-1000*positions.at(-3),y-1000*positions.at(-2),z-1000*positions.at(-1)):0
    vertex(x,y,z,side>0?u:u*1.09-7,side>0?v:v*1.021-7,shade)
    if(i && j) {
      const d=positions.length/3-1, a=d-nx-1
      if(side>0) quad(a,a+1,d,d-1)
      else quad(a,d-1,d,a+1)
    }
  }

  // Two extra rings turn the pile under all four edges, including the
  // corners. Both skins and the binding share vertices and smooth normals.
  const rim=[]
  for(let i=0;i<nx-1;i++) rim.push(i)
  for(let j=0;j<ny-1;j++) rim.push(j*nx+nx-1)
  for(let i=nx-1;i>0;i--) rim.push(layer-nx+i)
  for(let j=ny-1;j>0;j--) rim.push(j*nx)
  let prev=rim
  for(const f of [.28,.72,1]) {
    const next=rim.map(id=>{
      if(f===1) return id+layer
      const i=id%nx, j=Math.floor(id/nx)
      const x=i===0?1:i===nx-1?-1:0
      const y=j===0||j===ny-1?-1:0
      const r=1.9+.35*sin(.94*id)
      const mix=(a,n,k)=>1000*((1-f)*a[id*n+k]+f*a[(id+layer)*n+k])
      return vertex(mix(positions,3,0)+r*x,mix(positions,3,1)+r*y,mix(positions,3,2),
        mix(uv,2,0),mix(uv,2,1),.82+.06*cos(id*2.4))
    })
    for(let i=0;i<rim.length;i++) {
      const k=(i+1)%rim.length
      quad(prev[k],prev[i],next[i],next[k])
    }
    prev=next
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  g.computeVertexNormals()
  mesh(p,mat('terry',{color:0x7d7d89,vertexColors:true}),g).name='Folded grey hand towel'

  // A small unprinted cotton tab curled over the lower binding.
  const hem=i=>new T.Vector3().fromBufferAttribute(g.attributes.position,layer-nx+i)
  const tab=[[6,-2],[4,1],[0,3],[-6,4],[-12,3],[-16,0],[-17,-3],[-15,-6],[-8,-8],[1,-4]]
  sheet(p,mat('cotton',{color:0xe3dfd4,side:T.DoubleSide}),3,tab.length-1,(u,v,i,j)=>{
    const [h,d]=tab[j]
    const root=hem(22).lerp(hem(u<.5?21:23),1.5*Math.abs(.5-u))
    return [root.x-.0015*sin(PI*v),root.y+.001*h,root.z+.001*d+.0005*cos(8*u)]
  },.014,.048).name='Care loop'
}

export function bathRail(p) {
  // The PL return group supplies +X towards the hinges and +Z into the room.
  const g=group(p,'Bathroom towel rail',0,1.32,.064)
  const steel=mat('steel',{color:0xc5c4c0,roughness:.305,metalness:.77})
  for(const x of [-.30,.30]) {
    box(g,steel,x,0,-.059,.044,.046,.010,.0028,2)
    box(g,steel,x,0,-.020,.016,.024,.071,.0016,1)
  }
  box(g,steel,0,0,0,.586,.018,.018,.0014,2)
  towel(g)
}
