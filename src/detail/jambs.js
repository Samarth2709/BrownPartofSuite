import * as T from 'three'
import {mat,mesh} from '../kit.js'
import {seeded} from '../common/forms.js'

// Sections in mm, looking down. R runs out of the opening into the wall,
// Z toward the swing. Each bend gives the angle of its outward normal and
// optionally a different R at the head. Square folds use the facet normal.
function casing(j,half,face,trim){
  const edge=trim ? [
    [j,half-2],[38.4,half-2,null,36.9],[39.5,half-.9,0,38],
    [39.5,half+9.5,0,38],[39.17,half+10.75,30,37.67],
    [38.25,half+11.67,60,36.75],[37,half+12,90,35.5],
    // Keep the two chamfers under the hinge and strike returns.
    [.5,half+12,90,0],[-1.5,half+10,180,-2],
    [-1.5,half,180,-2],[0,half-2,180]
  ] : [
    // PL has just the painted 21 mm throat on the hall side.
    [j,half+1,0],[j-1,half+2,90],[1.8,half+2,90],
    [.53,half+1.47,135],[0,half+.2,180]
  ]
  if(face===1)return edge
  return edge.reverse().map(([r,z,a,h])=>[r,-z,a==null?null:-a,h])
}

function rebate(z){
  // The stop is folded from the web. Recess the foot of the gasket
  // between the two narrow lands on the face toward the leaf.
  return [
    [0,11,180],[-.44,9.94,135],[-1.5,9.5,90],
    [-3.7,9.5,90],[-4.15,9.05,180],[-4.15,6.4,180],[-4.55,6,90],
    [-9.45,6,90],[-9.85,6.4,0],[-9.85,9,0],[-10.1,9.25,90],
    [-10.75,8.71,150,-11.75],[-11,7.8,180,-12],
    [-11,-7.7,180,-12],[-10.47,-8.97,225,-11.47],
    [-9.2,-9.5,270,-10.2],[-1.5,-9.5,270],[-.44,-9.94,225],[0,-11,180]
  ].map(([r,d,a,h])=>[r,z+d,a,h])
}

function gasket(z,pin){
  // Both heels bear on the channel floor. Leave 0.01 mm at the crown
  // so rounding the closed leaf and the seal to floats can't cross them.
  return [
    [-4.95,z+6],[-4.45,z+6.72,0],[-4.45,z+9.45],
    [-3.71,z+9.91,-48],[-3.5,z+10.35,0],[-3.85,z+10.96,48],
    [-5.22,z+11.72,74],[-7,pin-50.01,90],[-8.78,z+11.72,106],
    [-10.15,z+10.96,132],[-10.5,z+10.35,180],[-10.29,z+9.91,228],
    [-9.55,z+9.45],[-9.55,z+6.72,180],[-9.05,z+6],[-7,z+6.28]
  ]
}

// Cut both legs and the lintel on the same mitre lines. At each bend the
// three runs share exact positions, but retain their own normals and UVs.
function sweep(d,profile,normal,paint){
  const half=d.w*500, top=d.h*1000
  const pos=[],norm=[],tex=[],color=[],index=[]
  function vertex(x,y,z,nx,ny,nz,u,v,wear=0){
    pos.push(x*.001,y*.001,normal*z*.001)
    norm.push(nx,ny,normal*nz)
    tex.push(u*.001,v*.001)
    if(paint)color.push(1-wear*.85,1-wear,1-wear*1.13)
    return pos.length/3-1
  }
  function tri(sign,a,b,c){
    if(sign===normal)index.push(a,b,c)
    else index.push(a,c,b)
  }
  function quad(sign,a,b,c,e){
    tri(sign,a,b,c)
    tri(sign,a,c,e)
  }
  const foot=profile.map(([r,z])=>new T.Vector2(r,z))
  const cap=T.ShapeUtils.triangulateShape(foot,[])
  const rand=seeded(206+d.id.charCodeAt(0)*997)
  // A little heel grime and a short rub on the latch-side return. Colour
  // the fold itself, so the mark can't lift off the enamel at an angle.
  const rub=1010+rand()*88, span=5+rand()*8
  for(const sign of [-1,1]){
    const rim=profile.map(([r,z])=>vertex(sign*(half+r),0,z,0,-1,0,sign*r,z))
    for(const [a,b,c] of cap)tri(sign,rim[a],rim[b],rim[c])
    const rows=[0]
    if(paint){
      rows.push(22+rand()*19)
      if(sign===-d.hinge)rows.push(rub-span,rub,rub+span)
    }
    rows.push(top)
    let u=0
    for(let i=0;i<profile.length;i++){
      const a=profile[i],b=profile[(i+1)%profile.length]
      const dr=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dr,dz)
      const flat=Math.atan2(-dr,dz)
      function point([r,z,angle,h=r],v,side,y,head){
        const t=angle==null?flat:angle*Math.PI/180
        const n=Math.cos(t),nz=Math.sin(t), x=side*(half+r)
        if(head)return vertex(x,top+h,z,0,n,nz,v,x)
        const height=y===top?top+h:y
        let wear=paint && y===0 ? .09 : 0
        if(y===rub && z>0 && r===-1.5)wear=.18
        return vertex(x,height,z,side*n,0,nz,v,height,wear)
      }
      let prev
      for(const y of rows){
        const l=point(a,u,sign,y,false),r=point(b,u+length,sign,y,false)
        if(prev!==undefined)quad(sign,prev,l,r,prev+1)
        prev=l
      }
      if(sign===1)quad(-1,point(a,u,-1,top,true),point(a,u,1,top,true),
        point(b,u+length,1,top,true),point(b,u+length,-1,top,true))
      u+=length
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['uv',tex,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  if(paint)g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(index)
  return g
}

export function jambs(frame,d,jamb,depth,normal,hingeZ,stopZ,m,trimmed){
  const z=normal*stopZ*1000, pin=normal*hingeZ*1000
  const face=s=>casing(jamb*1000,depth*500,s,trimmed.includes(s*normal))
  const section=[...face(1),...rebate(z),...face(-1)]
  mesh(frame,mat(m,{vertexColors:true}),sweep(d,section,normal,true)).name='Pressed steel jamb and head · '+d.id
  mesh(frame,'rubber',sweep(d,gasket(z,pin),normal,false)).name='Recessed door seal · '+d.id
}
