import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded, sheet, tau } from '../common/forms.js'

const { sin, cos, abs, min, max, hypot, exp } = Math
const clamp = t => min(1,max(0,t))
const bell = t => exp(-t*t)

// At a tight crease, area-weighted smoothing can put a small triangle's
// shading normal behind its own face. Limit the grazing angle there.
function creaseNormals(geo) {
  const {position,normal}=geo.attributes, index=geo.index.array
  const tri=new T.Triangle(), face=new T.Vector3(), v=new T.Vector3()
  for(let i=0;i<index.length;i+=3) {
    tri.setFromAttributeAndIndices(position,index[i],index[i+1],index[i+2]).getNormal(face)
    for(let j=i;j<i+3;j++) {
      const k=index[j], dot=v.fromBufferAttribute(normal,k).dot(face)
      if(dot>=.08)continue
      v.addScaledVector(face,.08-dot).normalize()
      normal.setXYZ(k,v.x,v.y,v.z)
    }
  }
}

// Section dimensions in mm. The centres of the four drawn corners stay
// fixed as the steel flares out from the floor and curls back under the rim.
const a=190, b=129, bed=1.48
function pan(p) {
  const profile=[
    [3,0],[5.4,.55],[7.1,2.4],[10.6,16.6],[11.8,19.1],[14.1,19.6],
    [14.9,17.6],[16.7,16.8],[18.7,17.3],[20,19.1],[19.7,20.8],
    [18.4,21.9],[16.8,22.2],[12.9,22.2],[10.8,21.5],[9.5,19.7],
    [6,4.2],[5,2.1],[3,1.2]
  ]
  const pos=[], normal=[], uv=[], faces=[], n=28
  let length=0
  function tangent(j) {
    const dr=profile[j+1][0]-profile[j][0], dy=profile[j+1][1]-profile[j][1]
    const l=hypot(dr,dy)
    return [dr/l,dy/l,l]
  }
  for(let j=0;j<profile.length;j++) {
    const [r,y]=profile[j]
    const prev=j?tangent(j-1):[1,0,0], next=j===profile.length-1?[-1,0]:tangent(j)
    const dr=prev[0]+next[0],dy=prev[1]+next[1],l=hypot(dr,dy)
    length+=prev[2]
    for(let i=0;i<=n;i++) {
      const side=Math.floor((i%n)/7),ang=(side+(i%7)/6)*tau/4
      const x=(side<2?a:-a)+r*sin(ang), z=(side===0||side===3?b:-b)+r*cos(ang)
      pos.push(x*.001,y*.001,z*.001)
      normal.push(sin(ang)*dy/l,-dr/l,cos(ang)*dy/l)
      const straight=i===n ? 4*(a+b) : [0,2*b,2*(a+b),2*a+4*b][side]
      uv.push((straight+16*(i===n?tau:ang))*.001,length*.001)
      if(i===n||j===profile.length-1)continue
      const k=j*(n+1)+i,h=k+n+1
      faces.push(k,k+1,h,h,k+1,h+1)
    }
  }
  // Planar caps share the exact outline, with a separate projection for the grain.
  for(const top of [false,true]) {
    const c=pos.length/3, start=top?(profile.length-1)*(n+1):0
    pos.push(0,top ? .0012 : 0,0)
    normal.push(0,top?1:-1,0)
    uv.push(0,0)
    for(let i=0;i<n;i++) {
      const k=3*(start+i), u=c+1+i, v=c+1+(i+1)%n
      pos.push(pos[k],pos[k+1],pos[k+2])
      normal.push(0,top?1:-1,0)
      uv.push(pos[k],-pos[k+2])
      faces.push(c,top?u:v,top?v:u)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  mesh(p,mat('steel',{color:0xb8b7b5,roughness:.32}),geo).name='Pressed steel · rolled bead'
}

// Press the foil flat under both portions and leave more slack on the
// empty end, with a few corners folded over.
function liner(p) {
  const rand=seeded(822)
  const foil=mat('foil',{side:T.DoubleSide,roughness:.256,metalness:.87,
    normalScale:new T.Vector2(.57,.57),vertexColors:true})
  const lip=[0,2,4,5.5,7.6,9.8,14,19,27]
  function axis(i,steps,half,t) {
    const d=abs(i)-steps
    if(d<=0)return half*i/steps+(d<0?3.4*(rand()-.5):0)
    const loose=.5+.5*sin(t*.025+i*.015)
    const extent=i<0 ? .32+.5*loose : .14+.54*loose
    const extra=lip[d]+max(0,lip[d]-9.8)*(extent*2-1)
    return Math.sign(i)*(half+extra)
  }
  const colors=[]
  const obj=sheet(p,foil,52,40,(u,v,i,j)=>{
    const x=axis(i-26,18,a,(20-j)*11), z=axis(20-j,12,b,(i-26)*10)
    const dx=max(0,abs(x)-a), dz=max(0,abs(z)-b), r=hypot(dx,dz)
    const crease=abs(sin(.052*x+.037*z)+.54*cos(.107*z-.013*x))
    const free=clamp(max((-x-54)/55,(abs(z)-104)/22,(x-182)/8))
    const floor=bed+free*(1.4*crease+.7*(rand()-.5)+.65*cos(.057*z+.01*x))
    const climb=clamp((r-1)/6.6), edge=clamp((r-6)/12)
    const pleat=sin(.123*x+.143*z)+.53*cos(.223*z-.184*x)+.52*(rand()-.5)
    const slack=5.1*bell((x+a)/38)+4*bell((z-b)/30)+4*sin(.038*x-.023*z)
    const turn=clamp((r-23)/10)
    // Let individual troughs touch the steel without laying a whole
    // triangle coplanar with the floor of the pan.
    const support=(i+2*j)%5===0 ? 1.2 : 1.43
    const y=max(support,floor)+climb*(21.25+max(0,1.05+pleat+edge*(slack+2.5*pleat)))
      -turn*(8.6+7.5*cos(.034*x+.04*z))
    const tint=1-.06*free*crease-.12*climb*(1-edge)
    colors.push(tint,tint,tint)
    return [x*.001,y*.001,z*.001,(x+Math.sign(x)*13*clamp(dx/8))*.001,
      -(z+Math.sign(z)*13*clamp(dz/8))*.001]
  })
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  creaseNormals(obj.geometry)
  obj.name='Foil · pressed centre and gathered edges'
}

// A 96 mm tile. Stamp overlapping flakes, small broken grains and popped
// pores into the same height and toast fields, wrapping across every edge.
let crust
function breading() {
  if(crust)return crust
  const n=256, count=n*n, rand=seeded(1157)
  const height=new Float32Array(count), toast=new Float32Array(count)
  const index=(x,y)=>(x&255)+n*(y&255)
  for(const [number,size,rise,shade] of [[96,32,.19,.38],[950,8,.52,.52],[4600,3,.26,.65]]) {
    for(let i=0;i<number;i++) {
      const x=n*rand(),y=n*rand(),angle=rand()*tau
      const c=cos(angle),s=sin(angle),w=size*(.29+.71*rand()),h=w*(.33+.67*rand())
      const hole=rand()<.23
      const lift=rise*(.4+.6*rand())*(hole?-1:1)
      const tone=shade*(hole?-.93:2*rand()-.81)
      for(let j=Math.floor(y-w);j<=y+w;j++)for(let k=Math.floor(x-w);k<=x+w;k++) {
        const u=((k-x)*c+(j-y)*s)/w, v=((j-y)*c-(k-x)*s)/h
        const r=1-u*u-v*v
        if(r<=0)continue
        const q=index(k,j), chip=min(1,2.6*r)
        height[q]+=lift*chip*(.72+.26*u+.18*r)
        toast[q]+=tone*chip
      }
    }
  }
  const albedo=new Uint8ClampedArray(count*4).fill(255)
  const normal=new Uint8ClampedArray(count*4).fill(255)
  const rough=new Uint8ClampedArray(count*4).fill(255)
  const mean=new T.Color(0)
  const linear=Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r)
  for(let i=0;i<count;i++)height[i]+=.16*(rand()-.5)
  for(let i=0;i<count;i++) {
    const x=i%n,y=i>>8,k=4*i
    const t=toast[i]+.38*(rand()-.5)
    albedo[k]=221+46*t-29*max(0,-t)
    albedo[k+1]=159+65*t
    albedo[k+2]=62+39*t+23*max(0,t)
    mean.r+=linear[albedo[k]]
    mean.g+=linear[albedo[k+1]]
    mean.b+=linear[albedo[k+2]]
    const dx=height[index(x-1,y)]-height[index(x+1,y)]
    const dy=height[index(x,y-1)]-height[index(x,y+1)]
    const z=192/n, scale=127.5/hypot(dx,dy,z)
    normal[k]=127.5+scale*dx
    normal[k+1]=127.5+scale*dy
    normal[k+2]=127.5+scale*z
    rough[k+1]=186+36*t+19*(rand()-.5)
  }
  function map(data,name) {
    const tex=new T.DataTexture(new Uint8Array(data.buffer),n,n)
    tex.name='Baked crumb · '+name
    if(data===albedo)tex.colorSpace=T.SRGBColorSpace
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.repeat.setScalar(1/.096)
    tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.magFilter=T.LinearFilter
    tex.anisotropy=4
    tex.needsUpdate=true
    return tex
  }
  crust=mat(0xffffff,{map:map(albedo,'golden flakes'),normalMap:map(normal,'relief'),
    roughnessMap:map(rough,'roughness'),roughness:1,vertexColors:true,
    userData:{bakeColor:mean.multiplyScalar(1/count).getHex()}})
  return crust
}

// Plan outlines from the island and pitcher views. Leave a narrow gap
// between the two wider shoulders near the right end of the sheet.
const portions=[
  {name:'Rounded piece · split crust',cx:16,cz:8,h:31,outline:[
    [13,68],[36,64],[55,55],[61,43],[73,31],[71,13],[77,1],[69,-24],
    [55,-32],[51,-45],[31,-53],[9,-49],[-6,-38],[-27,-29],[-38,-11],
    [-42,9],[-36,17],[-37,37],[-26,53],[-5,57]
  ]},
  {name:'Tapered piece · thin end',cx:131,cz:19,h:23,outline:[
    [134,93],[152,85],[163,70],[168,45],[177,28],[174,8],[165,-3],
    [166,-21],[158,-42],[155,-57],[141,-66],[126,-60],[114,-42],
    [115,-24],[110,-11],[92,4],[87,24],[93,39],[89,56],[105,73],[122,77]
  ]}
]

function portion(p,{name,cx,cz,h,outline},id) {
  const rand=seeded(919+id), n=56
  const path=new T.CatmullRomCurve3(outline.map(([x,z])=>new T.Vector3(x,0,z)),true)
  const pos=[], uv=[], colors=[], faces=[], chips=[]
  function vertex(x,y,z,tint,u=x,v=-z) {
    pos.push(.001*x,.001*y,.001*z)
    uv.push(.001*u,.001*v)
    colors.push(tint,tint**1.42,tint**1.65)
    return pos.length/3-1
  }
  // A brown undercut and a shallow puffed crown. Continue the UVs around
  // the equator so the grain doesn't stretch down the nearly vertical wall.
  const rings=[[.74,0,1.42],[.87,.065,1.31],[.958,.21,1.21],[1,.41,1.11],
    [.993,.62,1.035],[.952,.75,.962],[.892,.84,.892]]
  for(let j=10;j>0;j--) {
    const r=.081*j
    rings.push([r,1-.165*r*r,r])
  }
  function surface(x,z) {
    const u=x-cx,v=z-cz
    const ridge=id ? .21*bell((v+54)/24)+.1*bell((u-8)/13)
      : .21*bell((u+.36*v+3*sin(v*.21)-6)/5)*bell((v-9)/35)
    return .055*sin(.095*x+.13*z)+.034*cos(.24*x-.14*z)
      +.058*cos(.22*z+.7*sin(x*.26))-.034*sin(.4*x-.3*z)-ridge
  }
  for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++) {
    const [r,e,s]=rings[j]
    const t=(i+.26*rand()+.27*(j%2))/n
    const q=path.getPointAt(t)
    const scale=r*(1+.032*(rand()-.5))
    const x=cx+scale*(q.x-cx),z=cz+scale*(q.z-cz)
    const noise=surface(x,z)+.104*(rand()-.5)*min(1,r*2.2)
    const y=bed-.065+h*e*(1+noise)
    const tint=(id?1.055:1)*(.48+.52*clamp(1.46*e))*(1+.72*noise+.27*(rand()-.5))
    const k=vertex(x,y,z,tint,cx+s*(q.x-cx),-cz-s*(q.z-cz))
    if(j) {
      const next=j*n+(i+1)%n
      faces.push(k-n,next-n,k,k,next-n,next)
    }
    if(j>=5&&j<14&&rand()<.094)chips.push([x,y,z,tint])
  }
  const bottom=vertex(cx,bed-.065,cz,.4), top=vertex(cx,bed+h*(1+surface(cx,cz)),cz,1)
  const end=(rings.length-1)*n
  for(let i=0;i<n;i++) {
    const j=(i+1)%n
    faces.push(bottom,j,i,top,end+i,end+j)
  }
  // Silhouette-scale crumbs, embedded at sampled crust vertices. A few
  // smaller broken flakes lie on the pressed-down foil beside each piece.
  function chip(x,y,z,tint,loose=false) {
    const r=(loose ? .6 : 1)*(1.1+2*rand()), tilt=tau*rand()
    const k=vertex(x,y+r*.85,z,tint*1.13)
    vertex(x,y-(loose ? .09 : r*.38),z,tint*.65)
    for(let i=0;i<5;i++) {
      const t=tau*i/5, u=r*sin(t)*(.92+.45*rand()),v=r*cos(t)*(.43+.37*rand())
      const a=vertex(x+u*cos(tilt)+v*sin(tilt),y+r*.22*rand(),
        z+v*cos(tilt)-u*sin(tilt),tint*(.73+rand()*.32))
      const b=k+2+(i+1)%5
      faces.push(k,a,b,k+1,b,a)
    }
  }
  for(const args of chips)chip(...args)
  for(const [x,z] of id ? [[96,70],[101,76],[89,-34],[165,-53],[128,96],[97,73]]
    : [[-31,64],[-34,59],[-23,65],[5,74],[71,-40],[82,17],[29,-63],[32,-60]])
    chip(x,bed,z,.58+.49*rand(),true)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  creaseNormals(geo)
  mesh(p,breading(),geo).name=name
}

export function foodTray(p,x,z) {
  const g=group(p,'Sheet pan with crinkled foil',x,0,z,-.07)
  pan(g)
  liner(g)
  portions.forEach((piece,i)=>portion(g,piece,i))
  return g
}
