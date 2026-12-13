import {BufferGeometry, Float32BufferAttribute} from 'three'
import {group, mat, mesh} from '../kit.js'

// Millimetres down from the bearing plane, setback from the face, elevation
// of the normal, finish value. The top roll starts at Z=42, leaving the
// full flat under the printer feet and the fan. The back is under the sash.
const deck = [
  [0,3,90,1], [.23,1.85,67.5,.99], [.88,.88,45,.96], [1.85,.23,22.5,.92],
  [3,0,0,.87], [6,0,0,.86], [9,0,0,.74], [12,0,0,.89],
  [18,0,0,.86], [21,0,0,.72], [24,0,0,.87], [32,0,0,.88],
  [36,0,0,.79], [40.5,0,0,.85], [41.56,.44,-45,.8], [42,1.5,-90,.7]
]

// A separately fitted apron. Its top beds 0.3 mm into the board behind
// the rolled lip. The small reverse step at the foot finishes at Z=37.
const apron = [
  [41.7,1.3,90,.58], [42.08,.38,45,.7], [43,0,0,.94],
  [49,0,0,1], [56,0,0,.88], [59,0,0,1], [66,0,0,.98],
  [67,.27,-30,.95], [67.73,1,-60,.89], [68,2,-90,.76],
  [68.15,4.6,-65,.69], [68.6,5,-10,.73], [69.5,5,0,.74],
  [69.85,5.15,-45,.71], [70,5.5,-90,.69]
]

// The grain fans out below the iron and pumpkin in the close pass at 1:31.
// Extra stations are confined to that run and the two places a lead turns
// over the edge. Positions on the long board are measured from the left jamb.
function stations(id,half,upper) {
  if(!id) {
    const cuts = [[345],[805],[1110],[1330],[1520],[1675],[1810],[1930],
      [2035],[2180],[2380]]
    if(upper) cuts.push([2652],[2689,.25],[2696,.92],[2702,.46],[2715],[3020])
    cuts.push([3410])
    return cuts.map(([x,rub])=>[x-half,rub])
  }
  if(!upper) return []
  // D is reflected about the transverse axis of the room.
  return id==='D' ? [[-312],[230],[255,.32],[262,.7],[272],[415]]
    : [[-half*.55],[0],[half*.55]]
}

function timber(p,id,W,upper) {
  const profile=upper ? deck : apron, half=W*500, front=upper ? 45 : 42
  const end=half+(upper ? 9 : 7), back=upper ? -235 : -.4
  const radius=4.2, steps=id ? 2 : 3
  const cuts=stations(id,half,upper), phase=id ? (id.charCodeAt(0)-64)*287 : 173
  const pos=[], normals=[], tex=[], colors=[], indices=[]
  function vertex(x,y,z,nx,ny,nz,u,v,tone,rub=0) {
    pos.push(x*.001,y*.001,z*.001)
    normals.push(nx,ny,nz)
    tex.push(u*.001,v*.001)
    colors.push(tone+.09*rub, tone**1.45+.14*rub, tone**2+.21*rub)
    return pos.length/3-1
  }
  function strip(a,b) {
    for(let i=1;i<a.length;i++)
      indices.push(a[i-1],b[i-1],a[i], a[i],b[i-1],b[i])
  }

  // Follow the section by arc length so the fibres and tangent-space relief
  // continue over the roll. The two textures have perpendicular grain axes.
  let travel=0, previous, rear
  for(const [j,[drop,inset,angle,tone]] of profile.entries()) {
    const [d,s]=profile[Math.max(0,j-1)]
    travel+=Math.hypot(drop-d,inset-s)
    const tilt=angle*Math.PI/180, side=Math.cos(tilt), up=Math.sin(tilt)
    const row=[], outline=[], ends=[]
    // The foot is tucked in 5 mm at the front but only 3 mm at the ends.
    const step=drop>68 ? 2 : 0
    const z=front-inset, r=radius-inset+step, xEnd=end-inset+step
    const [start,span,amplitude]=upper ? [3,37.5,1] : [43,23,.5]
    const bow=amplitude*Math.sin(Math.PI*Math.max(0,Math.min(1,(drop-start)/span)))
    function edge(x,depth,nx,nz,u,w=0) {
      const rub=w*Math.max(0,1-Math.abs(drop-2.4)/2.4)
      // The dark summerwood streaks curve gently across the upright face.
      // Only their spacing changes, keeping the face itself flat.
      const t=x+phase
      const drift=Math.abs(x)<half ? bow*(3.2*Math.sin(t*.008)+1.6*Math.cos(t*.016)) : 0
      const y=-drop+drift
      const uv=upper ? [u+phase,130-travel] : [310+travel-.5*step*Math.abs(nx),u+phase]
      row.push(vertex(x,y,depth-.19*rub,nx*side,up,nz*side,...uv,tone,rub))
      outline.push([x,y,depth])
    }
    function corner(sign) {
      for(let i=0;i<=steps;i++) {
        const a=(sign<0 ? steps-i : i)*Math.PI/(2*steps)
        const nx=sign*Math.sin(a), nz=Math.cos(a)
        const x=sign*(xEnd-r)+nx*r, depth=z-r+nz*r
        // Keep the UV span of the little foot through its final bevel,
        // where the physical radius shrinks from 1.2 to 0.7 mm.
        edge(x,depth,nx,nz,sign*(xEnd-r+a*Math.max(r,1.2)))
      }
    }
    corner(-1)
    for(const [x,w] of cuts) edge(x,z,0,1,x,w)
    corner(1)
    if(previous) strip(previous,row)
    previous=row

    // A fresh UV cut where the rounded corner meets the sawn return.
    // Bend the vertical grain around an off-centre heart on each end.
    const rearRow=[]
    for(const sign of [-1,1]) {
      const x=sign*xEnd, y=-drop, arc=.009*(drop-(upper ? 17 : 53))**2
      function cut(depth) {
        const across=sign*depth+arc
        const uv=upper ? [phase-travel,360+across] : [480-across,phase-travel+step]
        return vertex(x,y,depth,sign*side,up,0,...uv,.88*tone)
      }
      const pair=[cut(back),cut(z-r)]
      if(sign>0) pair.reverse()
      if(ends.length===0) outline.unshift([x,y,back])
      else outline.push([x,y,back])
      ends.push(pair)
      rearRow.unshift(vertex(x,y,back,0,0,-1,-x,y,.81))
    }
    if(rear) {
      strip(rear[0],ends[0])
      strip(rear[1],ends[1])
      strip(rear[2],rearRow)
    }
    rear=[...ends,rearRow]

    // Flat caps get independent normals, including at the square rear cut.
    if(j===0 || j===profile.length-1) {
      const sign=j ? -1 : 1
      const face=(x,y,z)=>vertex(x,y,z,0,sign,0,x+phase,130+sign*(front-inset-z),tone)
      const loop=outline.map(point=>face(...point)), center=face(0,-drop,(z+back)/2)
      if(j) loop.reverse()
      for(let i=0;i<loop.length;i++) indices.push(center,loop[i],loop[(i+1)%loop.length])
    }
  }
  const geo=new BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['normal',normals,3],['uv',tex,2],['color',colors,3]])
    geo.setAttribute(key,new Float32BufferAttribute(data,size))
  geo.setIndex(indices)
  const finish=upper ? mat('maple',{color:id ? 0xd0a475 : 0xba864b,roughness:id ? .32 : .23,vertexColors:true})
    : mat('oak',{color:0xc08e5a,roughness:.38,vertexColors:true})
  const part=mesh(p,finish,geo)
  part.name=upper ? 'Satin maple sill and rolled nose' : 'Rebated apron and eased foot'
  part.userData.planarBake=true
}

export function windowBoard(p,r,W,H) {
  const board=group(p,'Jointed window board')
  timber(board,r.id,W,true)
  timber(board,r.id,W,false)
  return board
}
