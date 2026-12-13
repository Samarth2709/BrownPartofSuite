import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group, mat, mesh, pipe} from '../kit.js'
import {extrude, turn} from '../common/forms.js'

// Roll-formed strip, 0.94 mm stock. The crown runs the length of the blade.
// Only the hanging blades in C and D show the punched lift-cord slots.
function blade(width, holes) {
  const xs=[-width/2,...holes.flatMap(x=>[x-.0048,x+.0048]),width/2]
  const zs=[-.01347,-.013,-.006,0,.006,.013,.01347]
  const pos=[], normal=[], uv=[], indices=[]
  const vertex=(x,y,z,nx,ny,nz,u,v)=>{
    const k=1/Math.hypot(nx,ny,nz)
    pos.push(x,y,z)
    normal.push(nx*k,ny*k,nz*k)
    uv.push(u,v)
    return pos.length/3-1
  }
  const crown=.00135/(.013*.013)
  const last=zs.length-1
  const rows=xs.map(x=>zs.map((z,j)=>{
    const tip=j===0||j===last
    const y=tip?-.00135:-crown*z*z
    return [1,-1].map(side=>tip
      ? vertex(x,y,z,0,0,Math.sign(z),x,-side*z)
      : vertex(x,y+side*.00047,z,0,side,side*2*crown*z,x,-side*z))
  }))
  // A fresh normal on the sheared edges keeps the enamel highlight tight.
  function cut(i,j,k,l) {
    const a=rows[i][j],b=rows[k][l]
    const dx=xs[k]-xs[i],dz=zs[l]-zs[j]
    const edge=id=>{
      const [x,y,z]=pos.slice(3*id,3*id+3)
      return vertex(x,y,z,-dz,0,dx,dx?x:z,y)
    }
    const at=edge(a[0]),bb=edge(b[1])
    if(j!==0&&j!==last)indices.push(at,edge(a[1]),bb)
    if(l!==0&&l!==last)indices.push(at,bb,edge(b[0]))
  }
  for(let i=0;i<xs.length-1;i++){
    for(let j=0;j<last;j++){
      if(i%2 && (j===2||j===3)){
        cut(i,j+1,i,j)
        cut(i+1,j,i+1,j+1)
        continue
      }
      const [a,b]=rows[i][j], [c,d]=rows[i][j+1]
      const [e,f]=rows[i+1][j], [g,h]=rows[i+1][j+1]
      indices.push(a,c,e,e,c,g, b,f,d,f,h,d)
    }
    if(i%2){
      cut(i,2,i+1,2)
      cut(i+1,4,i,4)
    }
  }
  const end=xs.length-1
  for(let j=0;j<last;j++){
    cut(0,j,0,j+1)
    cut(end,j+1,end,j)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  return g
}

// Sections in mm [distance down, distance into the room]. The spring clips
// bridge the gap to the soffit and hook under the rolled upper bead.
function rails(p,width,bottom,ladders) {
  const enamel=mat('whiteMetal',{color:0xd9d8cf,roughness:.39})
  const trim=mat('plastic',{color:0xc7c5bc,roughness:.45})
  function profile(m,x,drop,w,points) {
    const outline=new T.Shape(points.map(([d,z])=>new T.Vector2(.001*d,-.001*z)))
    const rail=extrude(p,m,outline,x,-drop,0,w,0)
    rail.rotation.z=-Math.PI/2
    return rail
  }
  profile(enamel,0,0,width,[
    [3,-24],[3,24],[4,25.5],[7,25.5],[8,24],[10,24],[11,25],
    [33,25],[37,24.5],[40,23],[42,19],[42,-20],[41,-23],[38,-24]
  ]).name='Recessed headrail'
  profile(enamel,0,bottom,width-.004,[
    [0,-13],[0,13],[1,15],[4,15],[5,14],[11,13.5],[14,11],
    [15,7],[15,-8],[14,-11],[11,-14],[2,-14]
  ]).name='Weighted lower channel'
  for(const x of ladders){
    profile(trim,x,0,.024,[
      [0,-25],[0,26],[2,28],[8,28],[10,26],[10,24.5],[8,24.5],
      [7,26],[3.15,26],[3.15,-25]
    ]).name='Spring clip'
  }
}

// Preserve a ring at each knot, especially at the sharp turn from the
// vertical run around the pack, instead of resampling by arc length.
class LadderPath extends T.CatmullRomCurve3 {
  getUtoTmapping(u) { return u }
}

// The free rungs lie on the chords under the curved slats. The lift line
// passes independently through the holes, disappearing into the nested pack.
function suspension(p,ladders,rows,angle,stack,bottom,punched) {
  const pack=stack[0].drop
  const s=Math.sin(angle),c=Math.cos(angle)
  const yarn=mat('cotton',{color:0xd9d6ca,roughness:.84})
  const lines=[]
  function strand(points,r,sides=4) {
    const knots=points.map(v=>new T.Vector3(...v))
    const g=new T.TubeGeometry(new LadderPath(knots),knots.length-1,r,sides)
    const uv=g.attributes.uv
    let run=0
    for(let i=0;i<knots.length;i++){
      if(i)run+=knots[i].distanceTo(knots[i-1])
      for(let j=0;j<=sides;j++)uv.setXY(i*(sides+1)+j,run,2*Math.PI*r*j/sides)
    }
    lines.push(g)
  }
  for(const x of ladders){
    const back=-.01347*c-.00135*s-.0012,front=.01347*c-.00135*s+.0012
    const knot=(d,z)=>[x,-d-(z*s+.00234)/c,z]
    for(const d of rows)strand([knot(d,back),knot(d,front)],.00051)
    // The short folded rungs are pressed up into the curve of each blade.
    for(const {drop,tilt,shift} of stack){
      const end=z=>[x,-drop-.00086-.11*Math.abs(z-shift)-(z-shift)*tilt,z]
      strand([end(-.0157),[x,-drop-.00086,shift],end(.0157)],.00029,3)
    }
    strand([[x,-pack+.01276,-.0152],[x,-pack-.00155,.0152]],.00047)
    for(const [side,z] of [[-1,back],[1,front]]){
      const low=knot(rows.at(-1),z)
      const bend=side<0?.014:.004
      strand([[x,-.041,z],low,[x,-pack+bend,side*.0151],
        [x,-bottom-.003,side*.016],[x,-bottom-.011,side*.0148],
        [x,-bottom-.014,side*.009]],.00078)
    }
    if(punched)strand([[x,-.041,0],[x,-pack+.00051,0]],.00085)
  }
  mesh(p,yarn,mergeGeometries(lines)).name='Braided ladders and lift lines'
}

function pull(p,x,drop) {
  const cord=mat('cotton',{color:0xd2cfc4})
  const cap=mat('plastic',{color:0xc5c4bc,roughness:.34})
  for(const side of [-1,1]){
    pipe(p,cord,[[x+side*.005,-.041,.018],[x+side*.0036,-.106,.022],
      [x+side*.002+.002,-drop*.69,.023],[x+side*.0016,-drop+.018,.022]],
      .0011,4,5)
  }
  turn(p,cap,x,-drop,.022,[
    [.0002,0],[.0036,0],[.0044,.0013],[.004,.016],[.0031,.020],[.0002,.020]
  ],7).name='Pull ferrule'
}

// +Z faces the room. The three common blinds are lifted separately. Only
// the right-hand pull hangs prominently in front of a mullion at 1:21.
export function blinds(p,r,W,H) {
  const common=!r.id, d=r.id==='D', c=r.id==='C', b=r.id==='B', punched=c||d||b
  const breaks=common?[-.5,-.211,.211,.5]:[-.5,.5]
  const paint=mat('whiteMetal',{color:b?0xebe8db:common?0xd6d6ce:0xb1b3b4,roughness:.49})
  for(let i=0;i<breaks.length-1;i++){
    const left=W*breaks[i],right=W*breaks[i+1],width=right-left-.014
    const a=group(p,'Venetian blinds',(left+right)/2,H,-.097)
    const ladders=(common?[-.34,0,.34]:[-.355,.355]).map(t=>t*width)
    const count=d?15:c?8:b?7:common&&i===0?3:2
    const pitch=punched ? .0212 : .0185
    const angle=d ? 1.09 : c ? 1.075 : b ? 1.31 : 1.02
    const rows=Array.from({length:count},(_,j)=>.059+j*pitch)
    const pack=rows.at(-1)+.0252
    const layers=common?[7,5,7][i]:7
    const spacing=common?[.00285,.0024,.00274][i]:.00225
    const bottom=pack+(layers-1)*spacing+.003
    rails(a,width,bottom,ladders)
    const strip=blade(width-.004,[])
    const open=punched?blade(width-.004,ladders):strip
    const parts=rows.map(y=>open.clone().rotateX(angle).translate(0,-y,0))
    // The lowest loose leaf tips back as it settles onto the stack.
    parts.push(open.clone().rotateX(.44).translate(0,-pack+.0082,0))
    // The leaves gathered on the bottom bar sit almost flat, with a little
    // play at their edges where the folded ladders bunch up.
    const stack=Array.from({length:layers},(_,k)=>({
      drop:pack+k*spacing, tilt:.024+.014*Math.cos(k*1.6+i), shift:.00042*Math.sin(k*2.4)
    }))
    for(const {drop,tilt,shift} of stack)
      parts.push(strip.clone().rotateX(tilt).translate(0,-drop,shift))
    mesh(a,paint,mergeGeometries(parts)).name='Rolled slats'
    suspension(a,ladders,rows,angle,stack,bottom,punched)
    pull(a,common?-width/2+.019:width/2-.027,common?[.364,.394,.477][i]:.419)
  }
}
