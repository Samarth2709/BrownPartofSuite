import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {seeded, tau} from '../common/forms.js'

const {sin, cos, min, max, floor, hypot} = Math

// One continuous wrap of the rind. The fine pigment streaks run up the
// lobes, while the dry, pale scuffs break up both the colour and the gloss.
let skin
function rind() {
  if (skin) return skin
  const w=384, h=256, random=seeded(1173)
  const field=Float32Array.from({length:65536},()=>2*random()-1)
  function noise(u,v,n,m) {
    const x=u*n, y=v*m, i=floor(x), j=floor(y)
    const l=(i+n)%n, r=(l+1)%n, a=(j&255)*256, b=((j+1)&255)*256
    let s=x-i, t=y-j
    s*=s*(3-2*s); t*=t*(3-2*t)
    return (1-t)*((1-s)*field[a+l]+s*field[a+r])+t*((1-s)*field[b+l]+s*field[b+r])
  }
  const pigment=new Uint8ClampedArray(w*h*4).fill(255), height=new Float32Array(w*h)
  const relief=new Uint8Array(w*h*4).fill(255), gloss=new Uint8Array(w*h*2)
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const i=y*w+x, u=(x+.5)/w, v=(y+.5)/h
    const drift=u+.0024*noise(u,v,19,7)+.0007*noise(u,v,42,23)
    const bloom=noise(u,v,13,9), streak=noise(drift,v,114,8)
    const grain=noise(u,v,93,76), pore=random()-.5
    const scuff=max(0,grain+.42*bloom+.4*pore-.91)*2
    const spot=max(0,-grain-.5*pore-.93)*3
    const tint=5*bloom+4*streak+3*grain+6*pore-32*spot
    pigment[4*i]=222+tint+12*scuff
    pigment[4*i+1]=105+1.2*tint+55*scuff
    pigment[4*i+2]=22+.6*tint+82*scuff
    height[i]=.039*grain+.028*streak+.032*pore+.089*scuff-.065*spot
    gloss[2*i+1]=125+10*bloom+7*streak+15*pore+51*scuff
  }
  for (let i=0;i<w*h;i++) {
    const dx=height[i%w ? i-1 : i+w-1]-height[(i+1)%w ? i+1 : i+1-w]
    const dy=height[i<w ? i : i-w]-height[i>=w*(h-1) ? i : i+w]
    const s=127/hypot(1,dx,dy)
    relief[4*i]=128+s*dx
    relief[4*i+1]=128+s*dy
    relief[4*i+2]=128+s
  }
  function texture(data,format=T.RGBAFormat) {
    const t=new T.DataTexture(new Uint8Array(data.buffer),w,h,format)
    t.wrapS=T.RepeatWrapping
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  const map=texture(pigment)
  map.colorSpace=T.SRGBColorSpace
  skin=mat(0xc0b49a,{map, vertexColors:true, normalMap:texture(relief),
    roughness:1, roughnessMap:texture(gloss,T.RGFormat), userData:{bakeColor:0xa54d10}})
  skin.name='Pumpkin rind'
  return skin
}

// Profile in millimetres, measured along the surface for the V coordinate.
// Close both ends with fans, and smooth across the UV cut behind the fruit.
function shell(g,material,profile,n,point) {
  const positions=[], colors=[], tex=[], ids=[]
  let length=0
  const distance=profile.map(([r,y],j)=>{
    if (j) length+=hypot(r-profile[j-1][0],y-profile[j-1][1])
    return length
  })
  const last=profile.length-1
  for (let j=0;j<=last;j++) {
    const v=distance[j]/length, pole=j===0 || j===last
    const start=positions.length/3
    for (let i=0;i<=(pole ? 0 : n);i++) {
      const u=pole ? .5 : i/n
      const [x,y,z,red,green,blue]=point(profile[j],(u-.5)*tau,v)
      positions.push(x*.001,y*.001,z*.001)
      colors.push(red,green,blue)
      tex.push(u,v)
    }
    if (!j) continue
    for (let i=0;i<n;i++) {
      const a=start+i, b=a-n-1
      if (j===1) ids.push(0,a+1,a)
      else if (j===last) ids.push(b,b+1,start)
      else ids.push(b,b+1,a,a,b+1,a+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  const normal=geo.attributes.normal, s=new T.Vector3(), t=new T.Vector3()
  for (let i=1;i<normal.count-1;i+=n+1) {
    s.fromBufferAttribute(normal,i).add(t.fromBufferAttribute(normal,i+n)).normalize()
    normal.setXYZ(i,s.x,s.y,s.z)
    normal.setXYZ(i+n,s.x,s.y,s.z)
  }
  return mesh(g,material,geo)
}

function fruit(g) {
  // A shallow recess under the blossom end leaves a broad contact ring
  // at y=0. The upper shoulder rolls back down into the stem socket.
  const profile=[
    [0,3.4],[11,2.9],[22,.9],[29,0],[35,.45],[41,2.5],[48,7],[55,14],
    [61,23],[66.5,34],[70.5,46.5],[72.8,61],[73.5,76],[72.7,91.5],
    [70.3,106],[66.7,119],[61.5,131],[55,141],[47,149],[38,155.5],
    [30,159],[23,160.2],[17,159.4],[12,157.5],[7,155.5],[0,155]
  ]
  shell(g,rind(),profile,96,([radius,y],a,v)=>{
    const h=y/160, q=radius/73.5
    const angle=a+.048*sin(3*a+.5)+.024*cos(5*a+v)+.054*sin(5*v+a)
    const crease=(.5+.5*cos(12*a+.8))**2
    const depth=crease*(2.8+.62*sin(5*a+1.2)+.46*sin(3*a-7*v))
    const r=radius+q*(1.28*sin(3*angle+3*v)+.78*cos(2*angle-.3)-depth)
    const x=r*sin(angle)-3.6*h*h
    const z=.983*r*cos(angle)+1.6*h
    const lift=q*(1.7*sin(2*a+.43)+1.1*sin(5*a-2*v)-depth*1.7)
    const py=y+lift*h**3+q*depth*min(y/6,1)*(1-h)**5
    const tint=1-.068*crease+.031*cos(5*a+v)-.13*(1-q)**4
    return [x,py,z,tint,tint+.042*sin(3*a+4*v),tint]
  }).name='Twelve shallow lobes'
}

function stem(g) {
  // The ribs spread at the root, then twist into a short leaning stalk.
  // The lighter cut face has a thin dry rim and a slightly hollow centre.
  const profile=[
    [0,151],[13,153],[18,157.8],[17,160],[14,162.5],[12,167],[11,174],
    [10.5,181],[10.7,187],[10.2,188.5],[8.9,188.8],[7.8,188.3],[4,187.6],[0,187.4]
  ]
  const bark=mat(0xffffff,{vertexColors:true,roughness:.83,userData:{bakeColor:0x8b724a}})
  shell(g,bark,profile,30,([radius,y],a,v)=>{
    const h=max(0,min(1,(y-159)/29))
    const rib=cos(5*a+.29*sin(3*a)+.42)
    const r=radius*(1+(.086+.092*(1-h)**4)*rib+.032*sin(8*a))
    const angle=a+.32*h
    const x=r*sin(angle), z=r*cos(angle)
    const py=y+h**3*(.12*x-.09*z+.44*sin(9*a)*radius/10)
    const tint=v>.825 ? new T.Color(radius>8 ? 0xd3b57e : 0xb59b6e) :
      new T.Color(0x806741).multiplyScalar(1+.33*rib+.18*sin(13*a+v)+.13*h)
    return [x-3.6-9*h*h,py,z+1.6+4*h,tint.r,tint.g,tint.b]
  }).name='Fluted stem with cut end'
}

export function pumpkin(p,x) {
  const g=group(p,'Small orange pumpkin',x,0,-.033)
  fruit(g)
  stem(g)
  return g
}
