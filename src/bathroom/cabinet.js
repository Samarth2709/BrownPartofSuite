import * as T from 'three'
import { box, group, mat, mesh, mirror, rod, uv } from '../kit.js'
import { slab } from '../common/forms.js'

const steel = mat('steel', {color:0xc3c2bf, roughness:.34, metalness:.79})
const chrome = mat('chrome', {color:0xd4d7d6, roughness:.206})
const seal = mat('rubber', {color:0x414341, roughness:.56})

// Run a folded section [inset, face height] in mm around a rectangle.
// The brush grain follows each length. Draw the two ends of each rail
// into the mitre a fraction of a millimetre to catch a line of light.
function rim(parent, material, w, h, profile, crease=0) {
  const pos=[], tex=[], idx=[], smooth=[]
  const rows=profile.map(([a,z],i)=>{
    if (!crease || !i || i===profile.length-1) return [a,z,0,0]
    const [x0,y0]=profile[i-1], [x1,y1]=profile[i+1]
    const k=crease/Math.hypot(x1-x0,y1-y0)
    return [a,z,(y1-y0)*k,(x0-x1)*k]
  })
  const cuts=crease ? [[-1,0],[-1,.00072],[1,.00072],[1,0]] : [[-1,0],[1,0]]
  for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    const length=(dx?w:h)/2, radius=(dx?h:w)/2
    let v=0
    for (let j=1;j<rows.length;j++) {
      const [a,z]=rows[j-1], [b,t]=rows[j]
      const next=v+.001*Math.hypot(b-a,t-z)
      for (let c=1;c<cuts.length;c++) {
        const start=pos.length/3
        for (const r of [j-1,j]) for (const [sign,gap] of [cuts[c-1],cuts[c]]) {
          const [inset,depth,da,dz]=rows[r], joint=gap===0
          const offset=.001*(inset+(joint?da:0))
          const u=sign*(length-offset-gap)
          const d=radius-offset
          // The inset of the seam follows the section normal. Use the same
          // tangent on both sides of each bend, leaving the mitre crisp.
          if (c===2 && (da || dz))
            smooth.push([pos.length/3,dy*da/crease,-dx*da/crease,-dz/crease])
          pos.push(dx*u+dy*d,dy*u-dx*d,.001*(depth+(joint?dz:0)))
          tex.push(u,r===j?next:v)
        }
        idx.push(start,start+1,start+2, start+2,start+1,start+3)
      }
      v=next
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  for (const [i,x,y,z] of smooth) geo.attributes.normal.setXYZ(i,x,y,z)
  return mesh(parent,material,geo)
}

function support(parent, x) {
  const q=group(parent,'Shelf support',x,1.131,-.3)
  box(q,steel,0,-.0255,.006,.030,.034,.012,.0024,3)
  slab(q,steel,0,-.0017,.067,.023,.0034,.11,.007,.0008,3)

  // Tapered pressed web, relieved along its lower edge above the fixing.
  const web=new T.Shape()
  web.moveTo(.0125,-.0039)
  web.lineTo(.115,-.0039)
  web.quadraticCurveTo(.115,-.006,.111,-.0066)
  web.lineTo(.041,-.014)
  web.quadraticCurveTo(.024,-.016,.018,-.024)
  web.quadraticCurveTo(.016,-.026,.0125,-.026)
  web.closePath()
  const geo=new T.ExtrudeGeometry(web,{depth:.003,bevelThickness:.0005,
    bevelSize:.0005,bevelSegments:2,curveSegments:4})
  geo.translate(0,0,-.0015).rotateY(-Math.PI/2)
  mesh(q,steel,uv(geo))
  rod(q,steel,0,-.034,.012,0,-.034,.0129,.0056,.0052,16)
  rod(q,chrome,0,-.034,.0129,0,-.034,.0144,.0042,.0031,16)
  box(q,seal,0,-.034,.01445,.0043,.00075,.00015).rotation.z=x*4
}

export function reflectedCabinet(parent,x) {
  const g=group(parent,'Beveled medicine cabinet',x,.024,0)
  const width=.493,top=1.916,low=1.141,H=top-low,Y=.5*(top+low)
  const liner=mat('steel',{color:0x999a97,roughness:.43,metalness:.67})
  const edge=mat('chrome',{color:0xb5cfc7,roughness:.16,metalness:.69})
  box(g,steel,0,Y,-.2835,width-.002,H-.002,.033,.0026,3)
  box(g,seal,0,Y,-.26635,width-.005,H-.005,.0013,.0005,1)
  box(g,liner,0,Y,-.2638,width-.007,H-.007,.0038,.0011)

  const frame=group(g,'Folded surround',0,Y,-.2579)
  rim(frame,steel,width,H,[
    [3,-7.8],[1.2,-7.8],[.5,-7.6],[.12,-7.1],[0,-6.4],
    [0,2],[.14,2.72],[.55,3.35],[1.17,3.77],[1.9,3.9],
    [7.8,3.54],[8.5,3.42],[9.04,3.15],[9.4,2.67],[9.55,2.1],
    [9.55,-1.4],[9.75,-1.82],[10.2,-2],[10.2,-4]
  ],.21).name='Mitred stainless door'
  rim(frame,liner,width,H,[
    [9.7,-2.3],[9.7,.34],[9.9,.61],[10.22,.71],[10.5,.56],[10.5,-4]
  ]).name='Recessed liner return'
  rim(frame,seal,width,H,[
    [10.4,-2],[10.4,.62],[10.53,.89],[10.79,.97],[11.02,.84],[11.16,.57],[11.16,-2]
  ]).name='Glazing gasket'
  rim(frame,edge,width,H,[
    [11.12,-4],[11.12,-.56],[11.32,-.26],[11.82,-.03],[12,0]
  ]).name='Ground glass edge'
  const glass=mesh(g,chrome,new T.PlaneGeometry(width-.024,H-.024),0,Y,-.2579)
  glass.name='Silvered mirror'
  mirror(glass)

  // The flat deck and the rolled apron meet flush at the shelf contacts.
  const ledge=box(g,steel,0,1.135,-.214,.508,.008,.154)
  const apron=rim(g,steel,.514,.160,[
    [3,-8],[3,-14.3],[3.35,-14.85],[5.65,-14.85],[6,-15.2],[6,-16],
    [5.5,-16.5],[1.45,-16.5],[.73,-16.32],[.18,-15.77],[0,-15.05],
    [0,-1.9],[.14,-1.17],[.56,-.56],[1.17,-.14],[1.9,0],[3,0]
  ],.18)
  apron.name='Rolled shelf apron'
  apron.rotation.x=-Math.PI/2
  apron.position.set(0,1.139,-.214)
  for (const k of [-1,1]) support(g,k*.184)
  ledge.name='Recessed shelf · top 1.163'
  return g
}
