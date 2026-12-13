import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { mat, mesh, seeded } from './kit.js'

export function deck(g){
  const cx=-5.414, cz=-2.355, width=10.401, depth=6.227, top=-.5015, bottom=top-.149
  const rand=seeded(876), pos=[], uv=[], colors=[], indices=[], color=new Color()
  function vertex(x,y,z,u,v,tint,gain=1){
    pos.push(x,y,z)
    uv.push(u,v)
    color.setHex(tint).multiplyScalar(gain).toArray(colors,colors.length)
    return pos.length/3-1
  }

  // Measure from the actual edges of the three flashings, the guard shoe
  // and the square exhaust curb. Dirt collects close to their folded hems.
  function clearance(x,z){
    function edge(x0,z0,yaw,u=.88,v=.275,w=.949,d=.346){
      const c=Math.cos(yaw), s=Math.sin(yaw), dx=x-x0, dz=z-z0
      return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s-u)-w),
        Math.max(0,Math.abs(dx*s+dz*c-v)-d))
    }
    return Math.min(edge(-5.516,-1.864,-.055),edge(-2.911,-1.898,.25),
      edge(-6.284,-3.247,.038),edge(-5.516,-1.864,-.055,2.472,.235,.0565,.364),
      edge(-3.56,-2.40,0,0,0,.38304,.38304))
  }

  // A continuous centre sheet bears all the metalwork. Two shallow laps
  // run along its outer margins and die out before the rounded flashing.
  const margin=1.345
  const half=[.21,.42,.61,.77,.96,1.12,margin-.055,margin,margin+.021,1.69,2.05,2.38,2.56,2.65,depth/2]
  const rows=[...half.slice().reverse(),0,...half.map(z=>-z)]
  const nx=32, nz=rows.length-1, stride=nx+1
  for(const dz of rows){
    const lap=Math.abs(dz)===margin
    for(let i=0;i<=nx;i++){
      const x=cx+width*(i/nx-.5), z=cz+dz
      // The inner ellipse is tangent to both long walls at x = -7.608.
      const wall=2.634*(1-Math.hypot(Math.min(0,x+7.608)/2.9755,dz/2.634))
      const fold=lap ? Math.min(1,Math.max(0,(wall-.4)*3)) : 0
      const wash=.96+.08*rand()+.046*Math.sin(1.8*x+.72*z)*Math.cos(2.41*z-.6*x)
      const shade=1-.37*Math.exp(-4.7*Math.max(0,wall))-.32*Math.exp(-5*clearance(x,z))
      const k=vertex(x,top-.0016*fold,z,1.4*x+.31*z,.31*x-1.4*z,
        0x8b837c,wash*shade*(1-.11*fold))
      if(i && k>=stride)indices.push(k-stride-1,k-stride,k-1,k-1,k-stride,k)
    }
  }

  // Close the slab along the same perimeter vertices, with hard arrises
  // and a single fan underneath instead of repeating the surface grid.
  const center=vertex(cx,bottom,cz,cx,cz,0x504843)
  function side(start,step,count){
    let prevTop,prevFoot,prevBase
    for(let i=0;i<=count;i++){
      const j=3*(start+i*step), x=pos[j], z=pos[j+2], u=Math.abs(step)===1 ? x : z
      const rim=vertex(x,pos[j+1],z,u,pos[j+1],0x665b54)
      const foot=vertex(x,bottom,z,u,bottom,0x534942)
      const base=vertex(x,bottom,z,x,z,0x504843)
      if(i)indices.push(prevTop,prevFoot,rim,rim,prevFoot,foot,center,base,prevBase)
      prevTop=rim
      prevFoot=foot
      prevBase=base
    }
  }
  side(0,1,nx)
  side(nx,stride,nz)
  side(nz*stride+nx,-1,nx)
  side(nz*stride,-stride,nz)
  const slab=new BufferGeometry()
  slab.setAttribute('position',new Float32BufferAttribute(pos,3))
  slab.setAttribute('uv',new Float32BufferAttribute(uv,2))
  slab.setAttribute('color',new Float32BufferAttribute(colors,3))
  slab.setIndex(indices)
  slab.computeVertexNormals()
  mesh(g,mat('concrete',{color:0xffffff,vertexColors:true}),slab).name='Service roof · weathered membrane'
}
