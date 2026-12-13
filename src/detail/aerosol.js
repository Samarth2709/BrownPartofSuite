import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {seeded, sheet, tau, turn} from '../common/forms.js'

const {cos, sin, abs, hypot} = Math
const mm=.001, sides=24
const alloy=mat('aluminum',{roughness:.245,metalness:.8})
const wraps=new Map()

// The room sees the ruled panel on the green can and a short navy band on
// the blue one. Keep the colour continuous around the seam behind each can.
function enamel(tint,green){
  if(wraps.has(tint))return wraps.get(tint)
  const n=320, ink=new Uint32Array(n*n).fill(tint), rand=seeded(283)
  const paper=green?0xf5f2e3:0xe2edf2, dark=green?0x365429:0x293f63
  const light=green?0xb9ce66:0xcbdfe9, mid=green?0x699437:0x8caec9
  for(let i=0;i<n;i++){
    const a=tau*i/n, rise=48+18*sin(2*a+.7)+9*cos(a)
    for(let j=0;j<90;j++){
      if(j<rise)ink[j*n+i]=mid
      if(j<38+12*sin(2*a-1.1))ink[j*n+i]=light
      if(abs(j-rise)<1.6)ink[j*n+i]=paper
    }
  }
  function rect(x,y,w,h,c){
    for(let j=y;j<y+h;j++)ink.fill(c,j*n+x,j*n+x+w)
  }
  function oval(x,y,r,h,slope,c){
    for(let i=-r;i<=r;i++){
      const b=h*Math.sqrt(1-(i/r)**2)
      for(let j=Math.ceil(slope*i-b);j<=slope*i+b;j++)ink[(y+j)*n+x+i]=c
    }
  }
  // Two sprays of leaves or clusters of translucent bubbles on the reverse.
  for(const x of [44,267]){
    if(green){
      for(let j=0;j<4;j++){
        const s=j%2?1:-1
        oval(x+12*s,107+24*j,15,8,.76*s,j%2?light:dark)
        oval(x+10*s,105+24*j,12,1,.76*s,mid)
      }
      oval(x,101,11,14,.2,0xefc45a)
      oval(x-4,106,3,5,-.4,0xffefab)
    }else for(let i=0;i<22;i++){
      const cx=x+Math.round(56*rand()-28), cy=54+Math.round(179*rand()), r=3+Math.floor(11*rand()**3)
      oval(cx,cy,r,r,0,paper)
      oval(cx+1,cy-1,r-1,r-1,0,i%3?light:tint)
    }
  }
  // Broken ink strokes and rules, without characters, numbers or codes.
  const start=green?96:53, count=green?20:13
  rect(127,start,66,8*count+6,green?dark:light)
  rect(129,start+2,62,8*count+2,paper)
  for(let k=0;k<count;k++){
    const y=start+5+k*8
    if(k%6===1)rect(131,y,58,green?3:1,green?0x525849:mid)
    else for(let x=133;x<185;){
      const width=Math.min(186-x,3+Math.floor(10*rand()))
      rect(x,y,width,2,green?0x858778:0x9aafc1)
      x+=width+2
    }
  }
  if(green){
    rect(131,244,58,8,0x48513a)
    oval(156,55,17,17,0,dark)
    oval(156,55,15,15,0,light)
    oval(157,55,9,5,.78,dark)
    oval(156,55,8,1,.78,paper)
  }else{
    rect(121,193,78,14,dark)
    rect(121,209,78,2,mid)
    oval(142,200,7,3,.24,light)
    oval(152,200,5,2,-.3,paper)
  }
  const pixels=new Uint8ClampedArray(4*n*n).fill(255), mean=new T.Color(0,0,0)
  const linear=Array.from({length:256},(_,i)=>new T.Color(i<<16).r)
  for(let i=0;i<ink.length;i++){
    const c=ink[i], d=(rand()+rand()-1)*4, k=4*i
    pixels[k]=(c>>16)+d
    pixels[k+1]=((c>>8)&255)+d
    pixels[k+2]=(c&255)+d
    mean.r+=linear[pixels[k]]
    mean.g+=linear[pixels[k+1]]
    mean.b+=linear[pixels[k+2]]
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
  map.name=green?'Leaf print':'Mist print'
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  const finish=mat(0xffffff,{map,roughness:.32,metalness:.095,userData:{bakeColor:mean.multiplyScalar(1/ink.length).getHex()}})
  wraps.set(tint,finish)
  return finish
}

// Sections in mm, from the underside to the crown. A zero radius terminates
// the part with a triangle fan. The moulded tops lean towards the nozzle (+Z).
function mould(g,m,n,rows){
  const pos=[],uv=[],idx=[],colors=[]
  let length=rows[0][0]
  for(const [j,[r,y,depth=r,offset=0,slope=0,color=0xffffff]] of rows.entries()){
    const first=pos.length/3, c=new T.Color(color)
    if(j)length+=hypot(r-rows[j-1][0],y-rows[j-1][1])
    for(let i=0;i<(r?n:1);i++){
      const a=tau*i/n, z=depth*cos(a)
      pos.push(mm*r*sin(a),mm*(y+slope*z),mm*(z+offset))
      // Unroll the dished underside radially so its brushed texture has no cut.
      if(m===alloy)uv.push(mm*length*sin(a),mm*length*cos(a))
      else uv.push(mm*tau*rows[1][0]*i/n,mm*length)
      if(m.vertexColors)colors.push(c.r,c.g,c.b)
    }
    if(!j)continue
    for(let i=0;i<n;i++){
      const a=first+i,b=first+(i+1)%n
      if(!r)idx.push(a-n,b-n,first)
      else if(!rows[j-1][0])idx.push(a,first-1,b)
      else idx.push(a-n,b-n,a,a,b-n,b)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(g,m,geo)
}

function actuator(g,green){
  const cap=mat(green?0xf3d732:0xb1cce1,{roughness:.355})
  // A low yellow thumb button on the cooking spray. The taller blue shroud
  // has a projecting lip, a sloping press pad and a shallow thumb hollow.
  const rows=green?[
    [0,202],[10.6,202],[11.8,203],[12,205],[11.7,223,11.7,0,.11],
    [11.1,226,11.1,0,.12],[9.4,227.778,9.4,0,.13],[7,227,7,0,.13],[0,225.7]
  ]:[
    [23.5,183],[25.4,184.2],[25.5,186],[24.2,188],[21,212,24,2,.23],
    [21.6,216,27,5,.24],[22.2,218.5,29,8,.26],[21.6,220.5,28,8,.26],
    [19.5,222.24,26,8,.26],[14.5,222,20,5,.25],[0,218]
  ]
  mould(g,cap,green?16:24,rows).name=green?'Thumb button':'Sloped spray hood'
  // The annular surround rolls back into a dark, recessed spray aperture.
  const insert=mat(0xffffff,{roughness:.415,vertexColors:true,userData:{bakeColor:0xc8c9c5}})
  const nozzle=mould(g,insert,10,[
    [4.4,-1.1,4.4,0,0,0x687478],[4.35,1.35],[3.75,1.8],
    [1.42,1.8,1.42,0,0,0xd9dcd7],[.94,1.25,.94,0,0,0x343938],[0,1.25,0,0,0,0x181a19]
  ])
  nozzle.name='Inset spray outlet'
  nozzle.rotation.x=Math.PI/2
  nozzle.position.set(0,green?.216:.213,green?.011:.0254)
}

export function aerosol(p,x,z,y,tint){
  const green=tint===0x83b446
  const g=group(p,green?'Cooking spray':'Blue aerosol',x,y,z)
  mould(g,alloy,sides,[
    [0,5.1],[22,3.4],[27.8,.34],[28.6,0],[29.6,.18],[30.1,1.04],[30,2.35],[29.3,2.9]
  ]).name='Dished base and rolled foot'
  const wall=green?[
    [29.3,2.9],[30.8,4.6],[31.4,7.2],[31.4,179],[30.6,184],[27.8,189],[22.6,193],[16,195]
  ]:[
    [29.3,2.9],[30.8,4.6],[31.4,7.2],[31.4,158],[30.9,167],[29.2,174],[26.1,180]
  ]
  sheet(g,enamel(tint,green),sides,wall.length-1,(u,v,i,j)=>{
    const [r,h]=wall[j], a=tau*(u-.5)
    return [mm*r*sin(a),mm*h,mm*r*cos(a),u-(green?.026:.06),h/wall.at(-1)[1]]
  },1,1,true).name='Printed enamel and drawn shoulder'
  const collar=green?[
    [16,195],[16.6,195.6],[16.6,197.2],[15.7,198],[14.3,197.8],[12.6,195.9],
    [6.5,196.4],[4,199.4],[4,202.3]
  ]:[[26.1,180],[26.7,180.7],[26.7,182.1],[25.9,183],[23.5,183]]
  turn(g,alloy,0,0,0,collar.map(([r,h])=>[r*mm,h*mm]),sides).name='Crimped valve seat'
  actuator(group(g,'Dispenser',0,0,0,green?-.68:-tau/6),green)
  return g
}
