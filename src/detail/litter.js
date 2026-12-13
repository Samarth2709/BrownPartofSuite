import * as T from 'three'
import { group, mat, mesh, uv } from '../kit.js'
import { seeded, sheet, tau } from '../common/forms.js'

const { sin, cos, abs, hypot, max, min, sqrt } = Math
const clamp = a => max(0, min(1, a))

// Sections in mm. Each corner has the same centre from the recessed base
// up through the drafted sides, the return under the lip and the rolled edge.
const a = 155, b = 122
function pan(p) {
  const section = [
    [13,1], [16,.2], [18,0], [20,.5], [23,2.7], [25,6.8], [26,12],
    [33.7,72], [34.8,75.2], [39.7,75.2], [40.5,71.8], [42,71],
    [43.5,71.8], [44,76], [43.5,78], [41.7,79.5], [39.5,80],
    [34.8,80], [32,79], [30.5,76], [22.3,12], [21.4,8], [19,5], [15,4]
  ]
  const pos=[], normals=[], tex=[], index=[], n=24
  let length=0
  const slopes=section.slice(1).map(([r,h],i)=>{
    const dr=r-section[i][0], dh=h-section[i][1], l=hypot(dr,dh)
    return [dr/l,dh/l,l]
  })
  for(const [j,[r,h]] of section.entries()) {
    const pre=slopes[j-1]??[1,0,0], post=slopes[j]??[-1,0]
    const dr=pre[0]+post[0], dh=pre[1]+post[1], l=hypot(dr,dh)
    length+=pre[2]
    for(let i=0;i<=n;i++){
      const side=Math.floor(i/6), s=side%4, t=(side+(i%6)/5)*tau/4
      const x=(s<2?a:-a)+r*sin(t), z=(s===0||s===3?b:-b)+r*cos(t)
      pos.push(x*.001,h*.001,z*.001)
      normals.push(sin(t)*dh/l,-dr/l,cos(t)*dh/l)
      tex.push(([0,b*2,(a+b)*2,a*2+b*4,(a+b)*4][side]+33*t)*.001,length*.001)
      if(i===n||j===section.length-1)continue
      const k=j*(n+1)+i
      index.push(k,k+1,k+n+1, k+n+1,k+1,k+n+2)
    }
  }
  for(const top of [false,true]) {
    const row=top?section.length-1:0, c=pos.length/3, ny=top?1:-1
    pos.push(0,section[row][1]*.001,0)
    normals.push(0,ny,0)
    tex.push(0,0)
    for(let i=0;i<n;i++){
      const k=(row*(n+1)+i)*3, u=c+1+i, v=c+1+(i+1)%n
      pos.push(pos[k],pos[k+1],pos[k+2])
      tex.push(pos[k],-ny*pos[k+2])
      normals.push(0,ny,0)
      index.push(c,top?u:v,top?v:u)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(index)
  mesh(p,mat('plastic',{color:0xe5e1d6,roughness:.33}),geo).name='Ivory pan · turned over rim'
}

function fill(p) {
  const rand=seeded(954), tint=[]
  const clay=mat('cork',{color:0x948f80,roughness:.99,vertexColors:true,
    normalScale:new T.Vector2(1.85,1.85)})
  const bed=sheet(p,clay,30,26,(u,v,i,j)=>{
    const x=(u*2-1)*181+(i&&i<30?5*(rand()-.5):0)
    const z=(1-v*2)*148+(j&&j<26?5*(rand()-.5):0)
    // Two scooped-out patches at the chair side expose the pale pan bottom.
    const d=min(hypot((x-181)/68,(z-49)/72),hypot((x-181)/39,(z-118)/36))
    const bank=clamp((d-.37)*1.37+(rand()-.5)*.22)
    const ripple=3.2*sin(x*.043+z*.03)+2.4*cos(z*.071-x*.019)+1.4*sin(x*.1+z*.074)
    const y=3.5+bank*(29+ripple+4.4*(rand()-.5))
    // Warp the last two cells into a rounded plan, following the wall draft.
    const r=22.1+.126*y, dx=max(0,(abs(x)-a)/26), dz=max(0,(abs(z)-b)/26)
    const X=Math.sign(x)*(min(abs(x),a)+dx*r*sqrt(1-dz*dz*.5))
    const Z=Math.sign(z)*(min(abs(z),b)+dz*r*sqrt(1-dx*dx*.5))
    const shade=(.85+.30*rand())*(1-.18*max(dx,dz))
    tint.push(shade,shade,shade)
    return [X*.001,y*.001,Z*.001,X*.0007,-Z*.0007]
  })
  bed.name='Raked clay'
  bed.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))

  // The texture supplies fine grit. Seat larger, angular grains directly on
  // individual triangles so they follow the hollows as well as the ridges.
  const {index,attributes}=bed.geometry, pos=[], colors=[]
  const tri=new T.Triangle(), at=new T.Vector3()
  for(let i=0;i<215;i++){
    const k=3*Math.floor(rand()*index.count/3)
    tri.setFromAttributeAndIndices(attributes.position,index.getX(k),index.getX(k+1),index.getX(k+2))
    const u=sqrt(rand()), v=rand()
    at.copy(tri.a).multiplyScalar(1-u).addScaledVector(tri.b,u*(1-v)).addScaledVector(tri.c,u*v)
    if(abs(at.x)>.174||abs(at.z)>.141)continue
    const r=.0011+.0015*rand(), angle=rand()*tau
    const x=at.x, y=max(.0043,at.y), z=at.z
    const top=[x+.26*r,y+.84*r,z], base=[x,y-.56*r,z]
    const rim=[0,1,2].map(j=>[x+r*sin(angle+j*tau/3),y,z+.85*r*cos(angle+j*tau/3)])
    const shade=.32+rand()*1.48
    for(let j=0;j<3;j++){
      const l=rim[j], h=rim[(j+1)%3]
      pos.push(...top,...l,...h,...base,...h,...l)
      for(let t=0;t<6;t++)colors.push(shade,shade,shade)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(p,mat(0x978f7d,{roughness:.97,vertexColors:true}),uv(geo)).name='Coarse clay grains'
}

// A thin pressed basket. The same set of cuts is made in both skins, with
// walls around every slot. The cheeks rise gradually behind the cutting edge.
function basket(p,steel) {
  const cols=[-55,-53,-49,-44]
  for(let i=-35;i<=35;i+=10)cols.push(i-3.4,i+3.4)
  cols.push(44,49,53,55)
  // Distance back from the cutting edge, rise at centre, slot-end inset.
  const rows=[[0,0,0],[7,0,1.7],[9,0,0],[42,0,0],[44,0,1.7],
    [49,0,1.7],[51,0,0],[76,0,0],[86,1,0],[94,4,0],[99,10,0],
    [102,21,0],[103,24,1.7],[105,31,0]]
  const pos=[], tex=[], index=[], w=cols.length, d=rows.length, offset=w*d
  for(const top of [0,1])for(const [z,y,inset] of rows)for(const [i,col] of cols.entries()){
    const side=clamp((abs(col)-40)/15), lift=clamp(z/55)
    const x=side?col-Math.sign(col)*(1.4*top*side*lift+2.5*side*(1-lift)):
      col+(i%2?-inset:inset)
    const Y=y+side**2*(1.3+19*lift)+top*(2.1-.95*side*lift-.6*clamp(y/12))
    const Z=z-1.6*top*clamp(y/10)+side**2*(2-5*clamp(y/19))
    pos.push(x*.001,Y*.001,Z*.001)
    tex.push(col*.001,-(z+y*.65)*.001)
  }
  const solid=(i,j)=>i>=0&&i<w-1&&j>=0&&j<d-1&&
    !(i>=4&&i<=18&&i%2===0&&((j>=1&&j<4)||(j>=5&&j<12)))
  // Duplicate boundary vertices so the sheared metal edge gets a crisp normal.
  function edge(a,b) {
    const k=pos.length/3
    for(const i of [a,b,a+offset,b+offset]){
      pos.push(pos[3*i],pos[3*i+1],pos[3*i+2])
      tex.push(tex[2*i]+tex[2*i+1],i>=offset?.0021:0)
    }
    index.push(k,k+2,k+1,k+1,k+2,k+3)
  }
  for(let j=0;j<d-1;j++)for(let i=0;i<w-1;i++){
    if(!solid(i,j))continue
    const l=j*w+i, t=l+offset
    index.push(l,l+1,l+w, l+w,l+1,l+w+1, t,t+w,t+1, t+w,t+w+1,t+1)
    if(!solid(i,j-1))edge(l,l+1)
    if(!solid(i+1,j))edge(l+1,l+1+w)
    if(!solid(i,j+1))edge(l+1+w,l+w)
    if(!solid(i-1,j))edge(l+w,l)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(p,steel,geo).name='Slotted scoop · folded sides'
}

function scoop(p) {
  // The heel (z=86, y=1) and grip (z=231, y=34) both touch the floor.
  const pitch=Math.atan(33/145)
  const g=group(p,'Scoop by the baseboard',-.133,.086*sin(pitch)-.001*cos(pitch),.181,-.174)
  g.rotation.order='YXZ'
  g.rotation.x=pitch
  const steel=mat('steel',{roughness:.29,color:0xc5c5c0})
  basket(g,steel)
  const grip=mat('plastic',{color:0x22284b,roughness:.51})
  // Oval sections along the spine, a crimped ferrule and a flared grip.
  function handle(material,profile){
    const obj=sheet(g,material,12,profile.length-1,(u,v,i,j)=>{
      const [z,y,w,h]=profile[j]
      return [w*cos(u*tau)*.001,(y+h*sin(u*tau))*.001,z*.001,u*.077,z*.001]
    },1,1,true)
    const geo=obj.geometry, ids=Array.from(geo.index.array)
    // Cap the flat terminal rings using their own plan projection.
    for(const first of [true,false]){
      const k=first?0:13*(profile.length-1)
      for(let i=k;i<=k+12;i++){
        const {position,normal,uv}=geo.attributes
        normal.setXYZ(i,0,0,first?-1:1)
        uv.setXY(i,position.getX(i),position.getY(i))
      }
      for(let j=1;j<11;j++)ids.push(k,k+j+(first?1:0),k+j+(first?0:1))
    }
    geo.setIndex(ids)
    obj.name=material===steel?'Crimped ferrule':'Indigo grip'
  }
  handle(steel,[[99,23,10,2.5],[99,23,13,3.5],[100,23,14,4],[105,24,15,6],
    [112,26,11,5],[122,28,8,5],[138,31,8,5],[140,31,12,7],
    [144,31.8,12,7],[145,32,11.5,6.5],[145,32,10,6]])
  handle(grip,[[142,31.5,9,5],[142,31.5,11,6],[143,32,14,8],[147,33,14.5,9],
    [167,36,13.5,10],[207,42,15,11],[231,45,16,11],[237,46,14,10],
    [241,46.5,10,7],[243,47,5,3],[243.5,47,3,2],[243.5,47,1,.7]])
}

export function litter(g) {
  const tray=group(g,'Litter pan and scoop',.222,0,4.26,.02)
  pan(tray)
  fill(tray)
  scoop(tray)
  return tray
}
