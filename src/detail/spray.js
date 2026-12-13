import * as T from 'three'
import {group, mat, mesh, pipe, rod} from '../kit.js'
import {sheet, tau, turn} from '../common/forms.js'

const {sin,cos,abs,max}=Math
const ivory=mat('plastic',{color:0xf3f2ec,roughness:.31})
const pearl=mat('plastic',{color:0xdedfd9,roughness:.39})
const milk=mat('plastic',{color:0xf7f7f0,roughness:.34,opacity:.91,transparent:true,
  depthWrite:false,userData:{noBake:true}})

// Closed mouldings. Each row gives height, left and right limits and half
// depth in mm. Change the section from a rounded rectangle to a circle as
// the bottle narrows. The broad faces rise into the arched shoulder.
function section([y,left,right,depth,power=3.4,rise=0,flute=0],a,i) {
  const s=sin(a),c=cos(a),k=(abs(s)**power+abs(c)**power)**(-1/power)
  const r=k*(i%3===1?1-flute:1),u=s*r
  return new T.Vector3((left+right+(right-left)*u)/2,
    y+rise*max(0,1-1.5*u*u),depth*c*r).multiplyScalar(.001)
}

function mould(g,name,finish,n,rows,point=section) {
  const rings=rows.map(row=>Array.from({length:n},(_,i)=>point(row,tau*i/n,i)))
  const pos=[],norm=[],tex=[],idx=[],length=Array(n).fill(0)
  const last=rows.length-1
  for(let j=0;j<=last;j++){
    const ring=rings[j]
    let around=0
    for(let i=0;i<=n;i++){
      const k=i%n,q=ring[k],v=pos.length/3
      if(i)around+=q.distanceTo(ring[i-1])
      if(j&&i<n)length[k]+=q.distanceTo(rings[j-1][k])
      // Weight turns equally to keep a highlight at the foot of a long wall.
      const du=ring[(k+1)%n].clone().sub(ring[(k+n-1)%n])
      const dv=new T.Vector3()
      if(j)dv.add(q.clone().sub(rings[j-1][k]).normalize())
      if(j<last)dv.add(rings[j+1][k].clone().sub(q).normalize())
      pos.push(q.x,q.y,q.z)
      du.cross(dv).normalize().toArray(norm,v*3)
      tex.push(around,length[k])
      if(i<n&&j<last)idx.push(v,v+1,v+n+1,v+n+1,v+1,v+n+2)
    }
  }
  for(const j of [0,last]){
    const start=pos.length/3,sign=j?1:-1
    for(const [i,q] of rings[j].entries()){
      pos.push(q.x,q.y,q.z)
      norm.push(0,sign,0)
      tex.push(q.x,-sign*q.z)
      if(i>1)idx.push(start,start+i-(j?1:0),start+i-(j?0:1))
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(idx)
  const part=mesh(g,finish,geo)
  part.name=name
  return part
}

// A muted green crown, white swoop and blocks of broken grey ink. No glyphs.
function labelStock() {
  const w=192,h=240,rgba=new Uint8Array(w*h*4).fill(255)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i/w,y=j/h,line=Math.floor(j/5)
    let rgb=0xf1f0ed
    if(y>.855+.053*x){
      const wave=y-.87-.05*x-.025*sin(4*x)
      rgb=wave<.008?0x639b91:wave<.018?0xc8e1cd:wave<.062?0x40786f:0x295a58
    }else if(y>.795){
      rgb=y<.813?0xd1d2d0:0xe3e3ea
      if(i<74&&j>201&&j<205)rgb=0x80828b
    }else if(x>.04&&x<.96&&y>.043&&y<.77){
      if(x>.772&&y<.37){
        if(i>155&&i<178&&j>24&&j<79)rgb=sin(i*.88)>.18?0x929590:0xb3b6b2
      }else if(j%5<3&&line%9!==0&&x<.954-.15*(line%9===1?1:0)){
        rgb=line%9===8?0x969a99:0xb4b5b2
        if(sin(i*.31+line*7)+sin(i*.7-line)>1.22)rgb=0xdededa
      }
    }
    const k=4*(j*w+i)
    rgba[k]=rgb>>16
    rgba[k+1]=(rgb>>8)&255
    rgba[k+2]=rgb&255
  }
  const map=new T.DataTexture(rgba,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.repeat.set(1/.09,1/.11)
  map.needsUpdate=true
  return mat('paper',{color:0xffffff,roughness:.54,map,userData:{bakeColor:0xd3d6d1}})
}
const stock=labelStock()

function bottle(g) {
  const lower=[16,-55,55,34],upper=[103,-55,55,34,3.4,23]
  mould(g,'Milky polyethylene · recessed heel and finger grip',milk,32,[
    [2.4,-42,42,23],[1.8,-47,47,27],[0,-50,50,29],[0,-52,52,31],
    [.9,-53.6,53.6,32.6],[3.1,-54.7,54.7,33.7],[8,-55,55,34],lower,upper,
    [111,-54.4,54.4,33.5,3.3,20],[120,-52,51.5,31.3,3,15],
    [128,-48.3,46.8,28.5,2.7,11],[135,-43,38,25,2.45,8],
    [141,-39.6,31.5,23.2,2.3,6],[147,-36.5,29.8,22.2,2.2,4],
    [154,-33,30.3,21.8,2.2],[159,-30.5,32.2,21.7,2.2],
    [165,-27.5,30.7,21.3,2.2],[171,-24.7,30.5,21,2.2],
    [177,-22,33.4,21,2.2],[184,-19,31.9,20.7,2.2],
    [190,-16,32.1,20.5,2.2],[196,-13.4,35.2,20.5,2.1],
    [202,-11,34,20.2,2.1],[207,-9,32.3,19.7,2.1],
    [211,-8,30.5,18.2,2],[214,-6,27,16.4,2],[216,-5,25,15,2],[220,-5,25,15,2]
  ])
  // Use the same panel vertices as the shell, offset by the stock thickness.
  sheet(g,stock,8,1,(u,v,i,j)=>{
    const q=section(j?upper:lower,(i-4)*tau/32,i)
    return [q.x,q.y,q.z+.00038,q.x+.045,q.y-.016]
  }).name='Arched teal and grey label'
  mould(g,'Contents behind the frosted wall',pearl,16,[
    [3,-49,49,28],[7,-52,52,31],[93,-52,52,31],[94,-51,51,30]
  ])
  pipe(g,pearl,[[.01,.223,0],[.008,.18,0],[-.004,.135,.001],[-.019,.091,.005]],.0023,8,6).name='Intake tube'
}

// Elevation and width fractions from the underside to the rounded spine.
// A projecting lip catches the light just below the inset on either side.
const hoodEdge=[[0,0],[.018,.58],[.092,.88],[.26,.97],[.35,1],[.39,1],
  [.42,.912],[.55,.916],[.71,.896],[.85,.805],[.95,.63],[.99,.33],[1,0]]
function hoodSection([x,top,bottom,depth],a,i) {
  const [h,w]=hoodEdge[i<=12?i:24-i]
  return new T.Vector3(bottom+(top-bottom)*h,x,(i<12?-1:1)*depth*w).multiplyScalar(.001)
}

function sprayer(g) {
  const pump=group(g,'Pump and trigger',.01,0,0)
  mould(pump,'Fluted screw collar',ivory,60,[
    [218,-15,15,15,2],[218.6,-17.5,17.5,17.5,2],
    [220,-18.1,18.1,18.1,2,0,.042],[236,-18.1,18.1,18.1,2,0,.042],
    [238,-17.5,17.5,17.5,2],[239,-15.4,15.4,15.4,2],[244,-15,15,15,2]
  ])
  // Lay the hood along the nozzle axis. Its tail curves down over the collar.
  mould(pump,'Swept pump housing',ivory,24,[
    [-36,-245,-243,7],[-34,-249,-241,11],[-27,-257,-240,14],
    [-13,-272,-240,17],[-5,-278,-240.3,17.5],[9,-283.5,-241.3,17],
    [19,-286,-243,16.2],[28,-287,-245,15],[32,-286.5,-248,14],
    [35,-285,-259,12.5],[36,-283,-264,11.5]
  ],hoodSection).rotation.z=-tau/4
  const nozzle=mat('plastic',{color:0xdfdfd8,roughness:.32,vertexColors:true})
  const tip=turn(pump,nozzle,0,.274,0,[
    [.009,.035],[.01,.0366],[.0102,.044],[.009,.045],[.006,.045],
    [.0054,.0437],[.0025,.0437],[.001,.0436],[.0002,.0429]
  ],16)
  tip.name='Recessed spray outlet'
  tip.rotation.z=-tau/4
  const tint=[]
  for(const t of [.65,.97,1,1,.94,.49,.75,.31,.05])
    for(let i=0;i<=16;i++)tint.push(t,t,t)
  tip.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  mould(pump,'Curled trigger',pearl,12,[
    [220,43,46,5],[221,39,47.5,7],[223,34,46,8.2],[228,27,39,8.5],
    [235,22,34,8.3],[241,20.5,33,8.2],[247,20,34.5,9],[256,21,34,9]
  ])
  rod(pump,pearl,.014,.242,0,.025,.241,0,.004,.004,10).name='Piston'
}

export function spray(p,x,y,z) {
  const g=group(p,'Trigger spray',x,y,z,1.56)
  bottle(g)
  sprayer(g)
  return g
}
