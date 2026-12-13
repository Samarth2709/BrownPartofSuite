import * as T from 'three'
import {group, mat, box, rod, uv} from '../kit.js'
import {sheet, turn, seeded, tau} from '../common/forms.js'

const {sin, cos, abs, min, max, round, sqrt} = Math
const radius=.065, height=.264, ply=.00056
const sides=60, lap=8, rows=12

function tile(name,bytes,w,h) {
  const t=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
  t.name=name
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.anisotropy=4
  t.needsUpdate=true
  return t
}

// One tear interval wide, a quarter of the roll high. Both the stipple
// and the rows of deeper press marks follow the sheet out onto the flap.
let stock, cut
function finishes() {
  if (stock) return
  const w=512,h=256,random=seeded(1293)
  const tone=new Uint8ClampedArray(4*w*h).fill(255), relief=new Float32Array(w*h)
  const normal=new Uint8ClampedArray(4*w*h).fill(255)
  const dist=x=>abs(x-round(x))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const u=(i+.5)/w,v=(j+.5)/h,k=j*w+i
    const x=8*u+.075*sin(tau*4*v),y=4*v+.075*sin(tau*8*u)
    const line=min(dist(x+y),dist(x-y))
    const dent=max(0,1-(line*13)**2-(dist(y*6)*2.5)**2)
    const pore=max(0,1-12*(dist(x*8)**2+dist(y*8)**2))
    const slot=max(0,1-dist(u)*265)*min(1,max(0,4-10*dist(12*v)))
    const fibre=random()-.5
    const c=245+9*fibre-10*dent-4*pore-92*slot
    tone[4*k]=c
    tone[4*k+1]=c-1
    tone[4*k+2]=c-5
    relief[k]=.058*fibre-.128*dent-.055*pore-.29*slot
  }
  // Central differences in mm, wrapped on both edges for the tear line.
  const dx=2000*tau*radius/(3*w),dy=2000*height/(4*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const k=j*w+i
    const a=(relief[j*w+(i+w-1)%w]-relief[j*w+(i+1)%w])/dx
    const b=(relief[(k+w*h-w)%(w*h)]-relief[(k+w)%(w*h)])/dy
    const s=127/sqrt(1+a*a+b*b)
    normal[4*k]=128+s*a
    normal[4*k+1]=128+s*b
    normal[4*k+2]=128+s
  }
  const map=tile('Tissue · fibres and perforated tear',tone,w,h)
  map.colorSpace=T.SRGBColorSpace
  stock=mat(0xffffff,{map,normalMap:tile('Tissue · quilted emboss',normal,w,h),
    roughness:.975,userData:{bakeColor:0xf3f2ee}})

  // Viewed from above, one shallow ridge follows each turn of the paper.
  const ridges=new Uint8Array(32*4).fill(255)
  for(let j=0;j<32;j++) {
    const slope=.20*sin(tau*j/32)+.07*sin(2*tau*j/32)
    ridges[4*j]=128
    ridges[4*j+1]=128+127*slope
    ridges[4*j+2]=128+127*sqrt(1-slope*slope)
  }
  const winding=tile('Tissue · wound edges',ridges,1,32)
  winding.repeat.y=1/ply
  cut=mat('paper',{color:0xf2f1eb,roughness:.99,normalMap:winding})
}

// The last winding gains a ply in radius over one revolution. Continue
// past the join, releasing the lower corner a little more than the top.
function surface(i,v,inside=0) {
  const t=i/sides,f=max(0,(i-sides)/lap),bend=f*f
  const a=.48+tau*t+bend*(.012*sin(11*v)+.023*(v-.5)-.03*f)
  const oval=.00061*cos(2*a-.2)+.00024*sin(5*a+.7)
  const lift=bend*(.0048+.004*(1-v)**3+.0012*sin(8*v+.33))
  const r=radius+oval+ply*(min(1,t)**4-inside)+lift
  const y=height*v+bend*(.0008+.0012*f-.0027*v)
  return [sin(a)*r,y,cos(a)*r,3*(t-lap/sides)-.017,4*v]
}

function towel(g) {
  sheet(g,stock,sides+lap,rows,(u,v,i)=>surface(i,v)).name='Outer winding and loose leaf'
  sheet(g,stock,lap,rows,(u,v,i)=>surface(sides+lap-i,v,1)).name='Inside of loose leaf'
  for(const end of [0,1]) {
    sheet(g,cut,lap,1,(u,v,i)=>{
      const [x,y,z]=surface(sides+i,end,end?v:1-v)
      return [x,y,z,.054*u,ply*v]
    }).name='Cut edge of loose leaf'
  }

  // Match the coarse wrap exactly at the base of this 2.3 mm strip.
  // The tabs between the perforations leave little torn points.
  sheet(g,mat('paper',{color:0xf3f2ee}),3,96,(u,v,i,j)=>{
    const back=i>=2?1:0, k=min(rows-1,Math.floor(v*rows)),t=v*rows-k
    const a=surface(sides+lap,k/rows,back),b=surface(sides+lap,(k+1)/rows,back)
    const x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]),z=a[2]+t*(b[2]-a[2])
    const length=i===1||i===2?.0023+.00035*(j%2)+.00012*sin(5*j):0
    const angle=Math.atan2(x,z)+.16
    return [x+length*cos(angle),y,z-length*sin(angle),[0,.0023,.0023+ply,.0046+ply][i],y]
  }).name='Torn paper bridges'

  const core=.021
  // Flatten the first ridge at the lap, where the high and low ends
  // of the spiral meet the two faces of the free sheet.
  const face=[0,.032,.11,.42,.73,.974,1]
  sheet(g,cut,sides,face.length-1,(u,v,i,j)=>{
    const [x,,z]=surface(i,1),r=Math.hypot(x,z),base=r-ply*u**4
    const q=j?base+(core-base)*face[j]:r
    const y=height+[0,.00026*min(1,i,sides-i),.00008,0,0,-.00008,-.00068][j]
    return [x*q/r,y,z*q/r,tau*radius*u,radius-q+ply*u]
  },1,1,true).name='Spiral cut face'
  sheet(g,'paper',sides,1,(u,v,i)=>{
    const [x,,z]=surface(i,0),scale=v?1:core/Math.hypot(x,z)
    return [x*scale,v?0:.00036,z*scale,x*scale,z*scale]
  },1,1,true).name='Lower cut face'
  const tube=turn(g,mat('cardboard',{color:0xb99a77}),0,0,0,[
    [core,.26332],[.0207,.26352],[.0193,.26352],[.019,.26319],
    [.019,.00052],[.01935,.0001],[core,.00036]
  ],sides)
  tube.rotation.y=.48
  tube.name='Hollow kraft core'
}

// Sweep rounded rectangular sections along Z. A fine reveal separates
// the silver rail from the yellow shell. The pink tint wraps the opposite edge.
function casing(g,profile,silver) {
  const n=24,last=profile.length-1
  const metal=mat(0xdddace,{roughness:.225,metalness:.83})
  const plastic=mat(0xffffff,{roughness:.265,vertexColors:true,userData:{bakeColor:0xefd584}})
  const yellow=new T.Color(0xf7e576),pink=new T.Color(0xe696a0)
  const colors=[],normals=[]
  const body=sheet(g,silver?metal:plastic,n,last,(u,v,i,j)=>{
    const [z,r]=profile[j],k=Math.floor((i%n)/6)
    const a=tau*(k+(i%6)/5)/4
    const x=(k===0||k===3?.0205:-.0205)+r*cos(a)
    const y=(k<2?.002:-.002)+r*sin(a)
    const prev=profile[max(0,j-1)],next=profile[min(last,j+1)]
    const slope=(Math.atan2(r-prev[1],z-prev[0])+Math.atan2(next[1]-r,next[0]-z))/(j===0||j===last?1:2)
    normals.push(cos(a)*cos(slope),sin(a)*cos(slope),-sin(slope))
    if(!silver) {
      const c=yellow.clone().lerp(pink,T.MathUtils.smoothstep(z,.002,.022))
      colors.push(c.r,c.g,c.b)
    }
    return [x,y,z]
  })
  body.name=silver?'Rounded silver rail':'Two-tone moulded shell'
  const geo=body.geometry,index=Array.from(geo.index.array)
  const start=silver?0:last*(n+1)
  for(let i=1;i<n-1;i++) {
    if(silver)index.push(0,i+1,i)
    else index.push(start,start+i,start+i+1)
  }
  geo.setIndex(index)
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  if(!silver)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  uv(geo)
}

function accessory(roll) {
  const g=group(roll,'Pink and yellow accessory',.002,.277,.010,.065)
  casing(g,[
    [-.0255,.0011],[-.0255,.0023],[-.02485,.005],[-.0227,.0083],
    [-.0192,.01035],[-.0167,.011],[-.0162,.011],[-.016,.0107]
  ],true)
  casing(g,[
    [-.016,.0107],[-.0157,.011],[-.015,.011],[.002,.011],[.009,.011],
    [.015,.011],[.0192,.01035],[.0227,.0083],[.02485,.005],[.0255,.0023],[.0255,.0011]
  ],false)

  const end=group(g,'Oval yellow end',-.0315,0,.003)
  end.rotation.z=Math.PI/2
  end.scale.x=.61
  turn(end,mat(0xf3d563,{roughness:.25}),0,0,0,[
    [.0109,-.0016],[.0109,.001],[.0099,.00175],[.0099,.0048],
    [.0093,.0084],[.0082,.0116],[.0068,.013],[.0054,.0134],
    [.0029,.0134],[.0025,.013],[.0025,.0105]
  ],20)
  const inset=mat(0x63513b,{roughness:.52})
  rod(end,inset,0,.0102,0,0,.0105,0,.0025,.0025,20)
  box(g,inset,.0316,0,-.0108,.00035,.0066,.0025,.00016,1)
}

export function paperRoll(top) {
  const roll=group(top,'Paper towel roll',.388,0,.383,.21)
  finishes()
  towel(roll)
  accessory(roll)
  return roll
}

