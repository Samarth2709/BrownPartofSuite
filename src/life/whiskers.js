import * as T from 'three'
import {group,mat,mesh} from '../kit.js'
import {seeded,tau} from '../common/forms.js'
import {V,ease,mix} from './rig.js'

// Coordinates below are thousandths of a head-local unit in Poppy's bind
// pose. Group by finish so both sides of the face share each draw.
function layer(parent,name,material,positions,colors,indices,normals){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  g.setIndex(indices)
  if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  else g.computeVertexNormals()
  const surface=mesh(parent,material,g)
  surface.name=name
  surface.userData.noBake=true
  return g
}

// Measured around the painted eyes. The right edge of the positive-X
// iris extends farther towards the ear. Keep the painted iris and pupil
// underneath a thin reflective dome, including during a partial blink.
function dome(x,y){
  const dx=x-97,dy=y-170
  return 350.3-.284*dx-.0093*dx*dx-.0144*dy*dy
}

function eyes(parent){
  const glass=[],tint=[],lens=[],skin=[],fur=[],lids=[],columns=[]
  const width=20,height=10
  const rim=[0x09090b,0x252122,0x171619,0x111114,0x131316,0x131416,0x111214,0x101113].map(c=>new T.Color(c))
  function strip(index,start,rows,sign,stride=rows+1){
    for(let j=0;j<rows;j++){
      const a=start+j,b=a+stride
      if(sign>0)index.push(a,b,a+1,a+1,b,b+1)
      else index.push(a,a+1,b,a+1,b+1,b)
    }
  }
  for(const side of [-1,1])for(let i=0;i<=width;i++){
    const u=.998*(2*i/width-1),q=1-u*u
    const x=side<0?93.5+40.5*u:99+46*u
    const y=169.4+(side<0?3.5*u-.5*u*u:5.5*u+2.4*u*u)
    const h=(side<0?23.5:24.7)*Math.sqrt(q)
    const corner=ease(.89,1,Math.abs(u))
    const inset=(u<0?3:12)*corner
    if(i<width)strip(lens,glass.length/3,height,side)
    for(let j=0;j<=height;j++){
      const v=2*j/height-1,py=y+v*h
      glass.push(side*x,py,dome(x,py)-inset)
      // Let just a little of the lower iris scatter the incident light.
      const scatter=ease(.08,-.68,v)
      tint.push(.038*scatter,.046*scatter,.009*scatter,.92*ease(1,.68,Math.abs(v))*(1-corner))
    }
    for(const dir of [-1,1]){
      const start=skin.length/3
      columns.push({start,x,y,h,dir,inset,seam:-6*q,side})
      for(const c of rim){
        skin.push(side*x,0,0)
        fur.push(c.r,c.g,c.b,1)
      }
      // Upper and lower columns alternate, so join across the other lid.
      if(i<width)strip(lids,start,rim.length-1,side*dir,2*rim.length)
    }
  }
  layer(parent,'Corneal reflections',mat(0xffffff,{vertexColors:true,roughness:.055,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}),glass,tint,lens)

  // The lids slide around the dome. Their first two rows roll into a fine
  // dark margin and the last rows disappear beneath the surrounding coat.
  const lidsGeo=layer(parent,'Eyelids',mat(0xffffff,{vertexColors:true,roughness:.89,
    emissive:0x484b50,emissiveIntensity:.039}),skin,fur,lids)
  const p=lidsGeo.attributes.position.setUsage(T.DynamicDrawUsage)
  lidsGeo.attributes.normal.setUsage(T.DynamicDrawUsage)
  let last=-1
  function close(amount){
    if(amount===last)return
    last=amount
    for(const {start,x,y,h,dir,inset,seam,side} of columns){
      const edge=mix(h,dir*seam-.5,amount)
      for(let j=0;j<rim.length;j++){
        const v=j<2?edge+j*.85:mix(edge+2,h+9,(j-2)/(rim.length-3))
        const py=y+dir*v
        const roll=j===0?1.05:j===1?1.86:2.14
        const z=dome(x,py)+roll+.22*dir-inset-12*ease(h,h+9,v)
        p.setXYZ(start+j,side*x,py,z)
      }
    }
    p.needsUpdate=true
    lidsGeo.computeVertexNormals()
  }
  close(0)
  return close
}

// Root, tip, then vertical and forward bow at mid-length. Three staggered
// rows emerge from each white pad. The outer strands sweep back by the cheek.
const pads=[
  [54,53,395, 248,-62,452, 18,25],
  [72,55,390, 301,-49,392, 29,42],
  [82,59,383, 335,-25,313, 22,45],
  [60,65,394, 347,  4,443, 22,43],
  [75,69,387, 377, 25,369, 19,54],
  [85,71,379, 349, 55,283, 14,49],
  [51,76,397, 285, 75,476, 10,24],
  [64,80,391, 364, 94,411, 12,47],
  [79,83,379, 371,118,333, 10,48],
  [56,90,391, 320,142,422,  6,30],
  [69,94,380, 314,167,355,  2,46]
]
const brows=[
  [91,222,335, 120,338,386,  3,17],
  [106,232,325, 173,355,354, 10,22],
  [123,226,319, 207,325,334, 10,18],
  [136,219,313, 221,285,317,  9,16]
]
function vibrissae(parent){
  const random=seeded(4819),positions=[],normals=[],colors=[],indices=[]
  for(const side of [-1,1])for(const row of [pads,brows]){
    const fine=row===brows,steps=fine?7:10
    for(const [x,y,z,tx,ty,tz,arch,bow] of row){
      const dx=side*(tx-x)*(.94+.12*random())
      const dy=ty-y+15*(random()-.5),dz=tz-z+25*(random()-.5)
      const radius=(fine?.66:1.04)*(.81+.31*random())
      const shade=(fine?.66:1)*(.62+.35*random())
      for(let i=0;i<=steps;i++){
        const t=i/steps,bend=4*t*(1-t),slope=4-8*t
        const point=V(side*x+dx*t,y+dy*t+arch*bend,z+dz*t+bow*bend)
        const tangent=V(dx,dy+arch*slope,dz+bow*slope).normalize()
        const across=V(-tangent.y,tangent.x,0).normalize()
        const up=V().crossVectors(tangent,across)
        const r=radius*(.16+.84*(1-t)**.85)
        const value=shade*(.29+.71*ease(0,.18,t))
        const start=positions.length/3
        for(let k=0;k<4;k++){
          const a=tau*k/4
          const n=across.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
          positions.push(...n.clone().multiplyScalar(r).add(point).toArray())
          normals.push(...n.toArray())
          colors.push(.84*value,.79*value,.70*value,1)
          const l=start+k,m=start+(k+1)%4
          if(i<steps)indices.push(l,m,l+4,l+4,m,m+4)
        }
      }
    }
  }
  layer(parent,'Whiskers and brow hairs',mat(0xffffff,{roughness:.56,vertexColors:true}),
    positions,colors,indices,normals)
}

export function whiskers(head){
  const face=group(head,'Muzzle and eyes')
  face.scale.setScalar(.001)
  vibrissae(face)
  const close=eyes(face)
  return function blink(time){
    const t=time%19.4
    // A quick closure, brief contact and gentler release. The slower
    // blink has a shallow follow-up before the eyes settle fully open.
    const pulse=(start,down,hold,up)=>ease(start,start+down,t)*(1-ease(start+down+hold,start+down+hold+up,t))
    close(pulse(3.49,.116,.046,.198)+pulse(9.17,.205,.09,.36)+
      .43*pulse(9.96,.117,.013,.213)+pulse(16.81,.105,.04,.201))
  }
}
