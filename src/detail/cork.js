import * as T from 'three'
import {mat, mesh} from '../kit.js'
import {seeded, tau} from '../common/forms.js'

const {sin, cos, sqrt, abs, max, min} = Math

// A single 200 mm swatch. Press irregular flakes into a finer ground, then
// cut short, dark pores through it. The same fragments drive all three maps.
let finish
function pressedCork() {
  if (finish) return finish
  const n=384, random=seeded(42691)
  const grain=new Float32Array(n*n), height=new Float32Array(n*n)
  const rgb=new Uint8ClampedArray(n*n*4).fill(255)
  const relief=new Uint8Array(n*n*4).fill(255), rough=new Uint8Array(n*n*2)
  for (let f=0;f<24500;f++) {
    const pore=f>=23000, angle=random()*tau, s=sin(angle), c=cos(angle)
    const x=random()*n, y=random()*n, a=pore ? .7+random()*2.2 : 1+4.6*random()**2
    const b=pore ? .42+random()*.64 : a*(.32+.58*random())
    const tone=pore ? -48-49*random() : 37*(random()+random()-1)
    const skew=random()-.5
    for (let j=max(0,Math.floor(y-a));j<=min(n-1,y+a);j++) {
      for (let i=max(0,Math.floor(x-a));i<=min(n-1,x+a);i++) {
        const u=((i-x)*c+(j-y)*s)/a, v=((j-y)*c-(i-x)*s)/b
        const d=u*u+v*v+skew*u*v
        if (d<.73+.46*random()) grain[j*n+i]=tone+7*u-8*max(0,d-.64)
      }
    }
  }

  // Patchy darkening at two scales, independent of the individual flakes.
  const stain=Float32Array.from({length:25*25},()=>2*random()-1)
  function speckle(x,y) {
    const u=Math.floor(x), v=Math.floor(y), a=v*25+u
    const s=x-u, t=y-v
    return (1-t)*((1-s)*stain[a]+s*stain[a+1])+t*((1-s)*stain[a+25]+s*stain[a+26])
  }
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const i=y*n+x, dx=(x+.5-n/2)*200/n, dy=(y+.5-n/2)*200/n
    const chip=grain[i], dust=random()-.5, pit=max(0,-chip-39)
    const mottling=1.7*speckle(x/16,y/16)+2.2*speckle(16+x/48,y/48)
    // Broken, off-centre contact trace from the foot of a pan.
    const r=sqrt((dx-5)**2+(dy+3)**2)
    const rub=max(0,1-abs(r-64+.45*mottling+dust)/3.7)*max(0,.56+.31*mottling)
    const tint=chip+21*dust+3*mottling
    rgb[4*i]=180+tint-12*rub
    rgb[4*i+1]=139+tint*.96-17*rub
    rgb[4*i+2]=94+tint*.79-13*rub
    height[i]=.0026*chip+.111*dust-.0022*pit-.04*rub
    rough[2*i+1]=min(254,222+17*dust-.34*chip-24*rub)
  }
  // Central differences over two texels, in millimetres.
  const step=400/n
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const i=y*n+x
    const u=x===0 || x===n-1 ? 0 : height[i-1]-height[i+1]
    const v=y===0 || y===n-1 ? 0 : height[i-n]-height[i+n]
    const k=127.5/sqrt(u*u+v*v+step*step)
    relief[4*i]=128+u*k
    relief[4*i+1]=128+v*k
    relief[4*i+2]=128+step*k
  }
  function texture(data,format=T.RGBAFormat) {
    const t=new T.DataTexture(new Uint8Array(data.buffer),n,n,format)
    t.repeat.set(5,5)
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  const map=texture(rgb)
  map.colorSpace=T.SRGBColorSpace
  finish=mat(0xffffff,{map,normalMap:texture(relief),roughnessMap:texture(rough,T.RGFormat),
    roughness:1,vertexColors:true,userData:{bakeColor:0xb2895d}})
  finish.name='Pressed cork'
  return finish
}

export function cork(worktop) {
  const pos=[], normal=[], uv=[], color=[], indices=[]
  const random=seeded(4020), k=Math.SQRT1_2
  // Profile in mm. Concentrate extra samples around a few small edge chips.
  const chips=new Map([[3,.48],[15,.26],[29,.34],[46,.21],[58,.64]])
  const sections=[]
  for (let i=0;i<64;i++) {
    const a=tau*i/64, nick=chips.get(i) ?? 0
    const r=93-(i%16 ? .14*random() : 0)
    const top=.63+.13*sin(5*a)+.25*random(), base=.32+.15*random()
    if (nick) sections.push([a-.018,r,top,base])
    sections.push([a,r-nick,top+nick,base])
    if (nick) sections.push([a+.014,r,top,base])
  }
  const n=sections.length
  for (const [i,[a,r,t,b]] of sections.entries()) {
    const s=sin(a), c=cos(a)
    const rings=[
      [r-t,5,0,1,1], [r-t*(1-k),5-t*(1-k),k,k,1.06], [r,5-t,1,0,.94],
      [r,b,1,0,.81], [r-b*(1-k),b*(1-k),k,-k,.76], [r-b,0,0,-1,.74]
    ]
    // Unroll the bevel and side radially from the top. Only the hidden
    // underside needs a UV seam. Keep the full contact face on y=0.
    let arc=r-t
    for (const [j,[d,y,out,up,tone]] of rings.entries()) {
      if (j) arc+=Math.hypot(d-rings[j-1][0],y-rings[j-1][1])
      pos.push(.001*d*s,.001*y,.001*d*c)
      normal.push(out*s,up,out*c)
      uv.push(.1+.001*arc*s,.1-.001*arc*c)
      color.push(tone,tone,tone)
      if (j) {
        const p=i*6+j, q=((i+1)%n)*6+j
        indices.push(p,q,p-1,p-1,q,q-1)
      }
    }
  }
  const top=pos.length/3, bottom=top+1
  pos.push(0,.005,0,0,0,0)
  normal.push(0,1,0,0,-1,0)
  uv.push(.1,.1,.1,.1)
  color.push(1,1,1,.74,.74,.74)
  for (let i=0;i<n;i++) {
    const j=(i+1)%n, p=3*(6*i+5), x=pos[p], z=pos[p+2]
    pos.push(x,0,z)
    normal.push(0,-1,0)
    uv.push(.1+x,.1+z)
    color.push(.74,.74,.74)
    indices.push(top,i*6,j*6,bottom,bottom+1+j,bottom+1+i)
  }
  const geo=new T.BufferGeometry()
  for (const [key,data,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
  geo.setIndex(indices)
  const pad=mesh(worktop,pressedCork(),geo,.278,0,.245)
  pad.name='Round cork trivet'
  return pad
}
