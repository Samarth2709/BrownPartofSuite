import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {pi, signed} from '../common/forms.js'

// Millimetres, heel to toe (+Z). The last column shifts the centre toward
// the big toe. The instep cuts in on the same side, between heel and ball.
const last = [
  [-139,0,-2], [-137,13,-2], [-131,25,-2], [-122,34,-2], [-110,40,-2],
  [-97,43,-2], [-80,44,-2], [-62,43,-2], [-45,42,-3], [-28,41,-5],
  [-11,42,-5], [6,44,-4], [22,47,-3.5], [39,50,-3], [55,52,-2],
  [72,52.5,-.5], [88,52,1], [102,49,2], [114,44,4], [124,37,7],
  [132,27,11], [137,14,15], [139,0,16]
]
const end = last.length-1
const mix = T.MathUtils.lerp
const swell = t => Math.exp(-t*t)
const lift = z => 7*Math.max(0,(z-87)/52)**2 + 3*Math.max(0,(-z-106)/33)**2

// Both the recessed bed and the lip follow the toe spring of the outsole.
function bed(z,medial) {
  const heel = swell((z+86)/43)
  const arch = swell((z+16)/37) * (3.1+4.3*medial)
  const edge = mix(medial**4,1,Math.max(0,(Math.abs(z)-120)/19)**3)
  const cup = (2.4+3*heel)*edge + 4*swell((z+139)/19)
  return 17.2-.009*z + lift(z) - heel + arch + cup + 2.1*swell((z-102)/10)
}

export function slide(p,x,z,yaw) {
  const g = group(p,'Green pool slide',x,0,z,yaw)
  // The shoe at the lower X anchor has its medial edge facing local +X.
  const hand = x < 4.122 ? 1 : -1
  const pos=[], uv=[], color=[], index=[], tint=new T.Color()
  function vertex(x,y,z,hex,shade=1,u=x,v=-z) {
    const id = pos.length/3
    pos.push(x*.001,y*.001,z*.001)
    uv.push(u*.001,v*.001)
    tint.setHex(hex).multiplyScalar(shade).toArray(color,id*3)
    return id
  }
  function join(a,b,loop=false) {
    for(let i=0;i<a.length-(loop?0:1);i++){
      const j=(i+1)%a.length
      if(a[i]!==a[j]) index.push(a[i],a[j],b[i])
      if(b[i]!==b[j]) index.push(b[i],a[j],b[j])
    }
  }

  // Roll the sidewall in over the heel cup. A shallow mould parting groove
  // runs just above the darker, denser layer of rubber at the floor.
  let lower, rim
  const wall = [
    [2.3,2.6,0x153e31], [.6,4.1,0x194e3c], [.3,6,0x1d5341],
    [1,6.9,0x153f34], [.2,7.8,0x215c46], [0,-1.2,0x24614a],
    [.7,.6,0x28674f], [2.3,1.5,0x2a6951], [4.6,1.35,0x245f49],
    [7,0,0x1f5844]
  ]
  for(const [j,[inset,level,hex]] of wall.entries()) {
    const row = Array.from({length:2*end},(_,i)=>{
      const [z,r,c]=last[Math.min(i,2*end-i)]
      const side=i<end?-1:1
      const top=bed(z,r ? hand*side : 0)
      const y=(j<5 ? lift(z) : top)+level
      const x=hand*c+r*side*(1-inset/50)
      const depth=z*(1-inset/139)
      const wrap=.55*(top-y)
      return vertex(x,y,depth,hex,1,x+side*r/50*wrap,-depth-z/139*wrap)
    })
    if(rim) join(rim,row,true)
    else lower=row
    rim=row
  }
  const left=(row,i)=>row[i], right=(row,i)=>row[(2*end-i)%(2*end)]

  // Span the rim across the shoe so the arch support fades into a hollow
  // heel. Soften the colour beneath the strap on this probe-lit prop.
  let previous
  for(let i=0;i<=end;i++){
    const [z,r,c]=last[i]
    const row = Array.from({length:13},(_,j)=>{
      if(!r || j===0) return right(rim,i)
      if(j===12) return left(rim,i)
      const q=1-j/6, shade=1-.47*swell((z-49)/38)-.08*q**4
      return vertex(hand*c+.86*r*q,bed(z,q*hand),z*(1-7/139),0x246049,shade)
    })
    if(previous) join(previous,row)
    previous=row
  }

  // Transverse flex grooves open at the sides. Stitch the fine tread to
  // the coarser sidewall with fans so even the toe has a closed underside.
  const rib=[[.13,.35],[.21,0],[.79,0],[.87,.35],[1,1.35]]
  previous=tread(...last[0],1.35)
  for(let i=0;i<end;i++){
    const [z0,r0,c0]=last[i], [z1,r1,c1]=last[i+1]
    const a=[left(lower,i),right(lower,i)], b=[left(lower,i+1),right(lower,i+1)]
    const supports=[a,b]
    if(z1-z0>11){
      const z=(z0+z1)/2
      const mid=[-1,1].map(s=>vertex(hand*(c0+c1)/2+s*.95*(r0+r1)/2,lift(z)+2,z*.979,0x153e31))
      index.push(mid[0],b[0],a[0],mid[1],a[1],b[1])
      supports.splice(1,0,mid)
    }
    const n=supports.length-1
    for(let k=0;k<n;k++){
      const rows=[previous]
      for(const [f,h] of (r0>14 && r1>14 ? rib : [[1,1.35]])){
        const t=(k+f)/n
        rows.push(tread(mix(z0,z1,t),mix(r0,r1,t),mix(c0,c1,t),h))
      }
      for(let j=1;j<rows.length;j++) join(rows[j-1],rows[j])
      previous=rows.at(-1)
      for(const side of [0,1]){
        const bottom=rows.map(row=>row[side])
        const skirt=rows.map((_,j)=>supports[j<rows.length/2 ? k : k+1][side])
        if(side===0) join(bottom,skirt)
        else join(skirt,bottom)
      }
    }
  }
  function tread(z,r,c,h) {
    const tip=s=>vertex(hand*c+s*r*(.919+.011*h),lift(z)+h,z*.975,0x184735,.93)
    const a=tip(-1)
    return [a,r?tip(1):a]
  }

  // Sweep a padded strap with rolled edges and a lower, wider toe opening.
  // The three pale inlays share the skin's topology, including the shallow
  // lateral crease. No separate decal planes or extra draw calls.
  const section=[[0,-1.5],[1.4,-.25],[4,0]]
  for(const start of [10,30,50]){
    section.push([start,0],[start+.7,.55,true],[start+13.3,.55,true],[start+14,0])
  }
  section.push([70,0],[72.6,-.25],[74,-1.5],[74,-4.2],[72.4,-5.8],
    [69,-6.3],[54,-6.4],[37,-6.6],[20,-6.4],[5,-6.3],[1.6,-5.8],[0,-4.2])
  const half=[0,.009,.035,.057,.065,.105,.113,.125,.167,.22,.277,.34,.415,.5]
  const angles=[...half,...half.slice(0,-1).reverse().map(u=>1-u)]
  previous=null
  for(const u of angles){
    const q=signed(Math.cos(pi*u),.91), rise=Math.sin(pi*u)**.91
    const side=Math.min(u,1-u)
    const row=section.map(([s,depth,white])=>{
      const t=s/74, crease=swell((side-.113)/.008)
      const z=7+s+rise*(6-4*t)+2*hand*q+(side===0 ? .02*(37-s) : 0)
      const i=last.findIndex(a=>a[0]>=z)
      const [z0,r0,c0]=last[i-1], [z1,r1,c1]=last[i]
      const f=(z-z0)/(z1-z0)
      const radius=mix(r0,r1,f)-1.6+4.2*T.MathUtils.clamp((rise-.04)*6,0,1)
      const offset=(side===0 ? mix(depth,-3.2,.17) : depth)-.65*crease
      const x=hand*mix(c0,c1,f)+q*(radius+offset)+hand*rise*2
      const y=14+rise*(66-18*t+offset+3*hand*q)
      const stripe=white && side>.058 && crease<.8
      const hex=stripe ? 0xefece2 : depth<-3 ? 0x153e32 : 0x1f5e48
      const across=u*185+(side===0 ? x-58*q : depth*q)
      const along=side===0 ? z-7 : s+.32*depth*(1-2*t)
      return vertex(x,y,z,hex,1-.2*crease-.18*(1-rise)**4,across,along)
    })
    if(previous) join(row,previous,true)
    if(u===0 || u===1){
      const cap=row.map(k=>new T.Vector2(pos[k*3],pos[k*3+2]))
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(cap,[])) index.push(row[a],row[b],row[c])
    }
    previous=row
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const rubber=mat('rubber',{color:0xffffff,roughness:.67,vertexColors:true})
  mesh(g,rubber,geo).name='Contoured sole and striped strap'
  return g
}
