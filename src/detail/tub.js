import * as T from 'three'
import {box, group, mat, mesh, rod} from '../kit.js'
import {disc, seeded, sheet, slab, tau, turn} from '../common/forms.js'

const {sin,cos,hypot,exp}=Math
const seat=.095

function surface(pixels,w,h,name) {
  const map=new T.DataTexture(pixels,w,h)
  map.name=name
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// Close a horizontal contour from turn or sheet. Keep its flat normal and
// planar UVs separate from the rolled edge, including at the wrap seam.
function cap(body,n,top,m) {
  const p=body.geometry.attributes.position, start=top?p.count-n-1:0
  const pos=[0,p.getY(start),0], uv=[0,0], index=[]
  for(let i=0;i<n;i++){
    const x=p.getX(start+i),z=p.getZ(start+i)
    pos.push(x,p.getY(start+i),z)
    uv.push(x,top?-z:z)
    const a=i+1,b=(i+1)%n+1
    index.push(0,top?a:b,top?b:a)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return mesh(body.parent,m,geo)
}

// Keep the blue nearly solid at room scale. Close up, two tonal inks
// overlap in a low wave and meet at a fine vertical lap in the stock.
let stock
function wrapper() {
  if(stock)return stock
  const w=512,h=160,pixels=new Uint8Array(w*h*4).fill(255)
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    const a=tau*i/w, k=4*(j*w+i)
    const edge=j-40-8*sin(2*a+.4)-5*cos(3*a)
    const wave=j-36+6*cos(2*a-.3)
    const tone=(edge<0?-4:0)+(wave<0?-3:0)+(edge>=0&&edge<1.6?5:0)
      +(i===252?-7:i===253?4:0)
    pixels[k]=42+tone
    pixels[k+1]=85+tone
    pixels[k+2]=160+tone
  }
  const map=surface(pixels,w,h,'Cobalt wrap · tonal waves')
  map.colorSpace=T.SRGBColorSpace
  map.repeat.set(1/(tau*.0489),1/.094)
  stock=mat('plastic',{color:0xffffff,map,roughness:.46,userData:{bakeColor:0x29549e}})
  return stock
}

function container(g) {
  const blue=mat('plastic',{color:0x29549e,roughness:.46})
  const gold=mat('plastic',{color:0xe2cc85,roughness:.32,metalness:.29})
  const n=48
  const shell=turn(g,wrapper(),0,0,0,[
    [.041,.0017],[.042,.0016],[.0435,.0003],[.0445,0],[.0458,0],
    [.0473,.0007],[.0482,.0021],[.0485,.004],[.0485,.006],
    [.0489,.080],[.0489,.0818],[.0484,.0827],[.0484,.083]
  ],n)
  shell.name='Cobalt tub · rounded heel'
  cap(shell,n,false,blue).name='Recessed base'

  // A rolled lower edge and a narrow crown. The phone bridges the dark
  // inset, touching the crown on opposite sides of the tub.
  const rim=turn(g,gold,0,0,0,[
    [.0484,.083],[.0498,.083],[.0505,.0835],[.0507,.0843],
    [.0505,.0849],[.0502,.0855],[.0502,.0925],[.0499,.0936],
    [.0491,.09445],[.048,.0949],[.0473,seat],[.0464,.09475],
    [.0458,.0941],[.0454,.0932],[.0446,.0928]
  ],n)
  rim.name='Champagne gold · double rolled rim'
  cap(rim,n,true,mat('black',{color:0x252634,roughness:.4})).name='Inset lid panel'
}

// Low contrast wipe arcs break up the reflected light on the unlit glass.
// Only roughness varies. There is no display image or lettering.
let cover
function screen() {
  if(cover)return cover
  const w=96,h=192, pixels=new Uint8Array(w*h*4).fill(255),rand=seeded(4073)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5-w/2)*.75,z=(j+.5-h/2)*.76
    const r=hypot(x+63,z+28),s=hypot(x-47,z-34)
    const wipe=exp(-(((r-71)/11)**2))*(.72+.16*sin(2.9*r)+.12*sin(5*r))
    const trace=exp(-(((s-51)/8)**2))*(.65+.25*sin(2*s)+.1*cos(7*s))
    pixels[4*(j*w+i)+1]=97+76*wipe+55*trace+13*rand()
  }
  const map=surface(pixels,w,h,'Cover glass · wipe marks')
  map.repeat.set(1/.072,1/.146)
  map.offset.set(.5,.5)
  cover=mat('screen',{color:0x10121c,roughness:.28,roughnessMap:map,metalness:.16})
  return cover
}

function phone(p) {
  // The axis through the two short ends is about 60 degrees from island +Z.
  const g=group(p,'Phone · graphite bumper',.009,seat,.005,1.21)
  const rubber=mat('rubber',{color:0x25262c,roughness:.54})
  const trim=mat('blackMetal',{color:0x41434b,roughness:.31,metalness:.5})
  const dark=mat('black',{color:0x090a0e,roughness:.56})

  // Fixed corner centres, with the rubber turning in over the glass.
  // Rows give corner radius and elevation in millimetres.
  const rows=[[10,0],[11.5,.35],[12.65,1.45],[13,2.8],[13,9.8],
    [12.9,11.6],[12.4,12.65],[11.6,13.2],[10.85,13.25],[10.45,13],
    [10.05,12.3],[9.95,11.85]]
  const n=32
  let length=0
  const frame=sheet(g,rubber,n,rows.length-1,(u,v,i,j)=>{
    const side=Math.floor((i%n)/8),a=(side+i%8/7)*tau/4,[r,y]=rows[j]
    if(i===0&&j)length+=hypot(r-rows[j-1][0],y-rows[j-1][1])
    const x=(side<2?26:-26)+r*sin(a),z=(side===0||side===3?63:-63)+r*cos(a)
    const straight=i===n?356:[0,126,178,304][side]
    return [x*.001,y*.001,z*.001,(straight+13*(i===n?tau:a))*.001,length*.001]
  },1,1,true)
  frame.name='Soft case · raised lip'
  cap(frame,n,false,rubber).name='Flat case back'
  cap(frame,n,true,screen()).name='Unlit glass'

  // Split rocker, sleep button and a short switch on the opposite rail.
  for(const [side,z,d] of [[1,-.023,.018],[-1,-.015,.011],[-1,-.029,.011],[-1,-.045,.006]]){
    box(g,trim,side*.0392,.0064,z,.00155,.0034,d,.00073,2).name='Side key'
  }
  slab(g,dark,0,.01193,-.0648,.011,.00028,.0034,.00168,.00008,3).name='Sensor window'
  disc(g,mat('screen',{color:0x26344c}),.0034,.01207,-.0648,.001,.00012,10).name='Front lens'
  box(g,dark,0,.012,-.071,.010,.00038,.0009,.00016,1).name='Earpiece'
  const port=slab(g,dark,0,.0063,.0761,.0105,.00052,.004,.0019,.00014,3)
  port.rotation.x=Math.PI/2
  port.name='Charging socket'
  box(g,trim,0,.0063,.07638,.0068,.00068,.0002).name='Connector tongue'
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const x=side*(.009+i*.00235)
    rod(g,dark,x,.0063,.0759,x,.0063,.0762,.00074,.00074,8).name='Grille'
  }
}

export function tub(top) {
  const g=group(top,'Blue tub and phone',1.032,0,.448,-.16)
  container(g)
  phone(g)
  return g
}
