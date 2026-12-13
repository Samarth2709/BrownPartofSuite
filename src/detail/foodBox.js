import * as T from 'three'
import {box, group, mat, mesh, rod} from '../kit.js'
import {extrude, pi, roundPlan} from '../common/forms.js'

const {atan2, cos, hypot, sin} = Math

// Sweep a section around four fixed corner centres. Each row gives the
// inset from the outer glass lip, elevation (both mm), and glass edge tint.
function mould(g,name,m,w,d,rows,ring=false) {
  const r=20.5, a=w/2-r*.001, b=d/2-r*.001
  const corner=6, n=4*corner, pos=[], norm=[], uv=[], index=[], tint=[]
  const sides=[0,2*b,2*(a+b),2*(a+2*b),4*(a+b)]
  const slope=rows.slice(1).map(([s,y],i)=>atan2(y-rows[i][1],rows[i][0]-s))
  const last=rows.length-1
  let length=0
  for(let j=0;j<=last;j++){
    const [s,y,edge=0]=rows[j]
    if(j)length+=.001*hypot(s-rows[j-1][0],y-rows[j-1][1])
    // Equal tangent weights preserve the small highlights beside long flats.
    const inAngle=slope[j-1]??(ring?slope.at(-1):0)
    const outAngle=slope[j]??(ring?slope[0]:pi)
    const delta=outAngle-inAngle
    const angle=inAngle+.5*atan2(sin(delta),cos(delta))
    for(let i=0;i<=n;i++){
      const k=Math.floor(i/corner), t=(k+i%corner/(corner-1))*pi/2
      const x=(k%4<2?a:-a)+(r-s)*.001*sin(t)
      const z=(k%4===0||k===3?b:-b)+(r-s)*.001*cos(t)
      const v=pos.length/3
      pos.push(x,y*.001,z)
      norm.push(sin(t)*sin(angle),-cos(angle),cos(t)*sin(angle))
      uv.push(sides[k]+r*.001*t,length)
      if(m.vertexColors)tint.push(1-.57*edge,1-.39*edge,1-.41*edge,.34+.66*edge)
      if(j<last&&i<n)index.push(v,v+1,v+n+1,v+n+1,v+1,v+n+2)
    }
  }
  // Keep the underside and the interior floor in the same glass draw.
  if(!ring)for(const j of [0,last]){
    const centre=pos.length/3, sign=j?1:-1
    pos.push(0,rows[j][1]*.001,0)
    norm.push(0,sign,0)
    uv.push(0,0)
    if(m.vertexColors)tint.push(1,1,1,.34)
    for(let i=0;i<n;i++){
      const q=(n+1)*j+i, v=pos.length/3
      const x=pos[3*q],z=pos[3*q+2]
      pos.push(x,rows[j][1]*.001,z)
      norm.push(0,sign,0)
      uv.push(x,-sign*z)
      if(m.vertexColors)tint.push(...tint.slice(q*4,q*4+4))
      const next=centre+1+(i+1)%n
      index.push(centre,j?v:next,j?next:v)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(tint.length)geo.setAttribute('color',new T.Float32BufferAttribute(tint,4))
  geo.setIndex(index)
  mesh(g,m,geo).name=name
}

function vessel(g,w,d,h) {
  const clear=mat('glass',{color:0xd2e1df,opacity:.58,vertexColors:true,roughness:.09})
  // Recessed base, bearing ring, radiused heel, drafted walls and rolled lip.
  mould(g,'Pressed glass · hollow dish',clear,w,d,[
    [18,1.25,.1],[16,1.25,.18],[14.6,.22,.6],[13.6,0,.78],[11.8,0,.59],
    [9.5,.7,.42],[8,2.5,.4],[7,5.5,.21],[6.5,8.5,.03],
    [2.8,h-8],[2.5,h-6,.17],[.7,h-5,.8],[0,h-4,.91],[0,h-1.7,.58],
    [.6,h-.5,.38],[1.7,h,.34],[4.75,h,.29],[5.9,h-.6,.2],[6.5,h-1.7,.13],
    [6.65,h-6],[10.3,10.6,.04],[11.55,7.7,.26],[14.6,6.15,.22],[17,6.05,.1]
  ])
}

function cover(g,w,d,h,color) {
  const seal=mat('rubber',{color:new T.Color(color).multiplyScalar(.52),roughness:.54})
  mould(g,'Compressed silicone seal',seal,w,d,[
    [4.7,h-9.5],[1.8,h-9.5],[.2,h-9],[-.2,h-7.6],[.3,h-6.8],
    [5.6,h-6.8],[4.7,h-9.5]
  ],true)
  const frost=mat('glass',{color:new T.Color(color).lerp(new T.Color(0xebece9),.58),
    opacity:.51,roughness:.29,metalness:.01})
  mould(g,'Frosted lid · raised stacking rim',frost,w,d,[
    [13,h-5.4],[9,h-5.4],[6,h-6.8],[.2,h-6.8],[-1.2,h-5.6],
    [-1.2,h-3.6],[-.45,h-2],[1,h-.55],[2.5,h],[4.5,h],[6,h-.65],
    [8,h-2.5],[10,h-3.1],[13,h-3.1]
  ])
}

function catches(g,w,d,h,color) {
  const resin=mat('plastic',{color:new T.Color(color).multiplyScalar(.61),roughness:.34})
  const pin=mat('plastic',{color,roughness:.29})
  for(let i=0;i<4;i++){
    const end=i%2, span=end?d*.335:w*.385, edge=(end?w:d)/2
    const hinge=group(g,end?'Open end latch':'Locking flap',0,h-.0052,0,i*pi/2)
    const shape=roundPlan(span,.021,.004)
    if(end)shape.holes.push(roundPlan(span-.012,.010,.003))
    extrude(hinge,resin,shape,0,-.0103,edge-.0016,.0026,.00052,end?1:2).rotation.x=pi/2
    rod(hinge,pin,-span*.45,0,edge-.0023,span*.45,0,edge-.0023,.0023,.0023,8)
    // The return hooks under the bead, leaving the lower edge free to pull.
    box(hinge,resin,0,end?-.0168:-.0116,edge-.0041,span*.74,.0018,.0045)
  }
}

export function foodBox(g,x,y,z,yaw,w,d,h,lid) {
  const p=group(g,lid==null?'Open glass tray':'Glass food container',x,y,z,yaw)
  // Only the charcoal counter lid has visible folding latches. Reserve
  // their reach inside the given footprint, including the hinge barrels.
  const clipped=lid===0x737b79
  const inset=lid==null ? 0 : clipped ? .0042 : .0012
  const width=w-2*inset, depth=d-2*inset
  vessel(p,width,depth,h*1000-(lid==null?0:9.5))
  if(lid!=null)cover(p,width,depth,h*1000,lid)
  if(clipped)catches(p,w,d,h,lid)
  return p
}
