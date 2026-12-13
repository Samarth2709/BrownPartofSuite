import * as T from 'three'
import { box, group, mat } from '../../kit.js'
import { seeded } from '../../common/forms.js'

const size = 1024
let print

// A small relief print drawn from the top left. The green plate passes
// behind the stairways, then comes forward through the arcades.
function gardens() {
  const random = seeded(66183)
  const ink = new Uint32Array(size*size).fill(0xf7f6f3)
  const { cos, sin, PI, round } = Math
  const radius=426, centerY=463
  for (let y=centerY-radius; y<centerY+radius; y++) {
    const r = Math.sqrt(radius**2 - (y+.5-centerY)**2)
    ink.fill(0x1c1a21, y*size+round(512-r), y*size+round(512+r))
  }

  // Scan-convert the cuts directly, including in the headless scene.
  const hits=[]
  function cut(color, ...p) {
    let top=size, bottom=0
    for (let i=1; i<p.length; i+=2) {
      top=Math.min(top,p[i])
      bottom=Math.max(bottom,p[i])
    }
    for (let y=round(top); y<round(bottom); y++) {
      let n=0
      for (let i=0, j=p.length-2; i<p.length; j=i,i+=2) {
        const a=p[i+1], b=p[j+1]
        if ((a<y+.5)!==(b<y+.5)) hits[n++]=p[i]+(y+.5-a)*(p[j]-p[i])/(b-a)
      }
      if (n>2) { hits.length=n; hits.sort((a,b)=>a-b) }
      for (let k=0; k<n; k+=2) {
        const a=round(hits[k]), b=round(hits[k+1])
        if (b!==a) ink.fill(color,y*size+Math.min(a,b),y*size+Math.max(a,b))
      }
    }
  }
  function line(color,w,x,y,u,v) {
    const k=w/(2*Math.hypot(u-x,v-y)), a=(v-y)*k, b=(x-u)*k
    cut(color,x+a,y+b,u+a,v+b,u-a,v-b,x-a,y-b)
  }

  const pine=0x39473d, sage=[0x3a483c,0x53604f,0x738264,0x929e7a,0xb4be91,0xdbe2b2]
  function fern(x,y,a,h,tone) {
    const bend=(random()-.5)*1.8, step=h/10
    for (let j=0; j<10; j++) {
      a+=bend*.1
      const u=x+step*cos(a), v=y+step*sin(a)
      for (const sign of [-1,1]) {
        const dir=a+sign*(1.16-.069*j+random()*.15)
        const length=step*(3.2-.17*j)*(.8+.4*random())
        const dx=cos(dir)*length, dy=sin(dir)*length
        const lx=x+.48*dx, ly=y+.48*dy
        const c=tone+(random()<.35 ? 1 : 0)
        cut(sage[c], x,y, lx-.24*dy,ly+.24*dx, x+dx,y+dy, lx+.21*dy,ly-.21*dx)
        cut(sage[c+1], x,y, lx+.19*dy,ly-.19*dx, x+dx,y+dy, lx,ly)
      }
      line(sage[tone+2],1.6,x,y,u,v)
      x=u; y=v
    }
  }
  function grove(x,y,w,h,n,angle) {
    for (let i=0;i<n;i++) {
      const t=random()*2*PI, r=Math.sqrt(random())
      const u=r*cos(t), v=r*sin(t)
      fern(x+w*u,y+h*v,angle+u+.8*v+random()-.5,35+42*random(),
        Math.min(3,Math.floor((i/n)*1.5+random()*2.1)))
    }
  }
  cut(pine,244,362,666,237,653,655,394,574)
  grove(332,363,67,53,34,-2.37)
  grove(527,310,130,48,52,-1.21)
  grove(630,346,57,116,56,-.57)
  grove(608,573,72,60,39,1.07)
  fern(652,261,-.98,97,2)

  const shade=0x48241e, rust=0x88442a, clay=0xb45d2e, sun=0xd77f3b, gilt=0xf9bf72
  // A run of stone arches in local coordinates. Dark intrados under
  // each span, individual wedge stones, parapet and cap courses.
  function arcade(x,y,angle,count) {
    const u=cos(angle), v=sin(angle)
    function block(color,...p) {
      for (let i=0;i<p.length;i+=2) {
        const a=p[i], b=p[i+1]
        p[i]=x+u*a-v*b
        p[i+1]=y+v*a+u*b
      }
      cut(color,...p)
    }
    for (let j=0;j<count;j++) {
      const cx=48+96*j
      for (let i=0;i<15;i++) {
        const a=PI*i/15, b=PI*(i+1)/15
        const arch=(t,r)=>[cx-r*cos(t),95-r*sin(t)]
        const [l,h]=arch(a,38), [r,k]=arch(b,38)
        block(shade,l,h,r,k,r-7,k+10,l-7,h+10)
        block(clay,l,18,r,18,r,k,l,h)
        block(i%2 ? rust : sun,l,h,r,k,...arch(b,46),...arch(a,46))
      }
      for (const s of [-1,1]) {
        const a=cx+s*38, b=cx+s*48
        block(clay,a,18,b,18,b,113,a,113)
        block(sun,a,91,b,91,b,96,a,96)
        block(rust,a,97,b,97,b,100,a,100)
      }
    }
    const w=count*96
    for (const [a,b,c] of [[0,9,rust],[9,12,sun],[12,19,clay],[19,23,shade],[23,26,sun]]) {
      block(c,0,a,w,a,w,b,0,b)
    }
    for(let j=3;j<w;j+=10) block(shade,j,10,j+3,10,j+3,17,j,17)
  }

  function turret(x,y,s) {
    function shape(c,...p) {
      cut(c,...p.map((a,i)=>(i%2 ? y : x)+a*s))
    }
    shape(rust,-38,-7,0,0,35,-14,35,82,0,94,-38,85)
    shape(sun,-37,0,0,8,0,94,-37,84)
    shape(clay,-33,4,-4,10,-4,88,-33,81)
    for(let j=0;j<9;j++) {
      const b=42+j*5
      shape(shade,5,b,31,b-10,31,b-8,5,b+1)
      shape(rust,-32,b-6,-6,b,-6,b+1,-32,b-5)
    }
    for (let i=-3;i<3;i++) {
      const a=i*11+3, b=22-Math.abs(a)*.32
      shape(shade,a,b+21,a,b,a+3,b-5,a+6,b,a+6,b+21)
      shape(sun,a,b+21,a+2,b+1,a+3,b+21)
      for(let j=0;j<3;j++) shape(shade,a,4*j-2,a+6,4*j-2,a+6,4*j,a,4*j)
    }
    shape(shade,-25,83,-25,59,-19,50,-12,61,-12,86)
    shape(sun,-22,82,-22,61,-19,55,-19,83)
    shape(shade,10,70,10,52,16,42,21,48,21,66)
    shape(clay,12,68,12,52,16,46,15,67)
    shape(shade,-46,-9,-8,-65,41,-12,41,-6,0,7,-46,-3)
    shape(clay,-46,-9,-8,-65,0,1)
    shape(rust,0,1,-8,-65,41,-12)
    shape(sun,-46,-9,-8,-65,-34,-11)
    for(let i=1;i<8;i++) {
      const t=i/8
      shape(rust,-8-38*t,-65+56*t,-8+8*t,-65+66*t,-8+8*t,-63+66*t,-8-38*t,-63+56*t)
    }
    shape(gilt,-10,-63,-8,-86,-6,-63)
    shape(sun,-14,-79,-8,-86,-2,-79,-8,-73)
  }

  cut(rust,301,257,406,257,757,518,737,563,316,705,296,665)
  cut(clay,310,259,370,306,358,620,309,664)
  cut(pine,341,382,439,349,614,436,579,572,359,626)
  grove(470,484,78,54,27,-1.19)
  for(let i=0;i<20;i++) {
    const y=389+12*i, x=312+(i%3)*11
    line(i%4 ? rust : sun,2,308,y,341+i*.78,y+10)
    line(shade,1.5,x,y+2,x,y+12)
  }
  cut(clay,306,652,681,522,736,547,317,699)
  for (let i=0;i<38;i++) {
    const x=329+i*9, y=651-i*3.1
    line(i%4 ? rust : sun,2,x,y,x+18,y+32)
  }
  turret(335,639,.82)
  turret(409,620,.47)
  turret(681,492,1.03)
  turret(751,523,.58)
  arcade(675,413,1.89,2)
  grove(441,537,85,66,61,-1.37)
  grove(453,556,72,50,40,1.2)
  cut(clay,309,256,414,278,567,402,512,427,332,364)
  for (let i=0;i<18;i++) {
    const x=370+i*10,y=268+i*7.4
    line(shade,4,x,y,x-21,y+24)
    line(sun,3,x+3,y+3,x-18,y+27)
  }
  arcade(322,307,.136,2)
  turret(344,282,.96)
  turret(430,307,.68)
  turret(319,392,.47)
  for (const [x,y,a] of [[395,490,-2],[449,454,-1.53],[497,472,-1.32],[531,538,-.13],[470,576,1.1]]) {
    fern(x,y,a,79,3)
  }

  const pixels=new Uint8ClampedArray(size*size*4)
  for(let i=0;i<ink.length;i++) {
    const c=ink[i], grain=(random()+random()-1)*8
    pixels[4*i]=(c>>16)+grain
    pixels[4*i+1]=(c>>8&255)+grain
    pixels[4*i+2]=(c&255)+grain
    pixels[4*i+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,size)
  map.name='Hanging gardens and terracotta towers'
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  const paper=mat('paper',{color:0xffffff,map:null,roughness:.91}).clone()
  paper.name='Matte ink on white stock'
  paper.map=map
  paper.userData.bakeColor=0xb8b5b0
  return paper
}

export function orbit(p) {
  const g=group(p,'Circular garden print above floor mirror',1.404,1.786,0)
  const w=.602, h=.602
  print ??= gardens()
  const panel=box(g,print,0,0,.0045,w,h,.009,.00085,2)
  panel.name='White mounted square with black medallion'
  // Reverse U to account for the room reflection. Keep the wrapped
  // edge and the unprinted reverse on the white margin.
  panel.geometry=panel.geometry.clone()
  const {position,uv,normal}=panel.geometry.attributes
  for(let i=0;i<position.count;i++) {
    uv.setXY(i,.5-position.getX(i)/w,.5-position.getY(i)/h)
  }
  const ids=panel.geometry.index.array
  for(let i=0;i<ids.length;i+=3) {
    const [a,b,c]=ids.subarray(i,i+3)
    if(normal.getZ(a)===-1 && normal.getZ(b)===-1 && normal.getZ(c)===-1) {
      for (const id of [a,b,c]) uv.setY(id,0)
    }
  }
  return g
}
