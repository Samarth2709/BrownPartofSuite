import * as T from 'three'
import {mat,mesh} from '../kit.js'
import {seeded} from '../common/forms.js'

// Unroll a tread and its riser onto one strip. At 0:24 and 0:41 the little
// highlights are about 1/30 of a flight width apart, clear of both bends.
const width=960, height=512, pitch=32, insert=268, coinRows=4
let rubber
function finish(){
  if(rubber)return rubber
  const rand=seeded(20641), size=width*height
  const color=new Uint8ClampedArray(size*4).fill(255)
  const normal=new Uint8ClampedArray(size*4).fill(255)
  const rough=new Uint8ClampedArray(size*2)
  for(let j=0;j<height;j++){
    // The rolled edge and the crown of each coin are polished by shoes.
    const roll=Math.max(0,1-Math.abs(j-215)/47)
    let streak=0
    for(let i=0;i<width;i++){
      const k=j*width+i
      let nx=0,ny=0,cap=0
      if(j>=insert&&j<insert+coinRows*pitch){
        const x=i%pitch-15.5,y=(j-insert)%pitch-15.5
        const r=Math.sqrt(x*x+y*y), t=T.MathUtils.clamp((r-5)/3.5,0,1)
        cap=1-t*t*(3-2*t)
        // Gradient of a 0.48 mm raised disc with a radiused shoulder.
        const slope=.48*6*t*(1-t)/(3.5*r)
        nx=x*slope;ny=y*slope
      }
      const grain=rand()-.5
      streak=streak*.94+grain
      let tint=4*grain+.8*streak+1.8*cap, gloss=94-27*roll-23*cap+9*grain+2*streak
      // The exposed undercoat along the C/D transition at 3:25. This
      // narrow part of the strip is used only on that landing's top edge.
      if(j>438){
        const chip=Math.sin(i*.064)+.75*Math.sin(i*.175)+.46*Math.sin(i*.43)+grain
        const edge=Math.abs(j-451-1.5*Math.sin(i*.026))
        if(edge<3+3.3*chip){tint+=78+streak*6;gloss+=21}
        else if(j>460&&j<479)tint-=21+3*streak
        else if(Math.abs(j-483)<1.8+chip)tint+=31
      }
      color[4*k]=96+tint; color[4*k+1]=105+tint; color[4*k+2]=109+tint
      const scale=127.5/Math.sqrt(1+nx*nx+ny*ny)
      normal[4*k]=127.5+nx*scale+1.8*grain
      normal[4*k+1]=127.5+ny*scale+1.8*(rand()-.5)
      normal[4*k+2]=127.5+scale
      rough[2*k+1]=gloss
    }
  }
  // Broken heel arcs and fine sliding marks. Shift by whole coin pitches
  // on successive steps, so the embossing lines up and the scuffs do not.
  for(let n=0;n<103;n++){
    const x=rand()*width,y=19+rand()*391, length=7+rand()*44
    const slope=rand()-.5,bend=rand()*4-2, radius=.6+rand()**3*3
    const shade=rand()<.35?-15:9
    for(let i=0;i<length;i++){
      const t=2*i/length-1, mid=y+i*slope+bend*t*t
      for(let j=Math.max(0,Math.ceil(mid-radius));j<=mid+radius;j++){
        const k=j*width+Math.floor(x+i)%width
        const a=(1-t*t)*(1-((j-mid)/radius)**2)*(.5+.5*rand())
        for(let c=0;c<3;c++)color[4*k+c]+=shade*a
        rough[2*k+1]+=a*28
      }
    }
  }
  function texture(data,format=T.RGBAFormat){
    const t=new T.DataTexture(new Uint8Array(data.buffer),width,height,format)
    t.wrapS=T.RepeatWrapping
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  const map=texture(color)
  map.colorSpace=T.SRGBColorSpace
  // The shared material cache needn't serialize the generated texels.
  rubber=mat(0x60696d,{roughness:1,vertexColors:true}).clone()
  rubber.setValues({color:0xffffff,map,normalMap:texture(normal),roughnessMap:texture(rough,T.RGFormat)})
  rubber.name='Moulded stair rubber'
  return rubber
}

// Millimetres measured uphill from the slab riser and up from the tread.
// Angle runs from the horizontal tread (0) to the upright face (90).
function section(s,i){
  const rise=s.rise*1000, going=s.going*1000, last=i===s.risers-1
  const path=[]
  if(!i)path.push([-8,-rise,90,0,.62],[-8,-rise+5,90,5,.96])
  else for(let k=0;k<=5;k++){
    const a=k*Math.PI/10
    path.push([-39+31*Math.sin(a),-rise+31*(1-Math.cos(a)),18*k,9*k,.93+.04*k/5])
  }
  // A fine recessed joint under the skirt, then the return below the roll.
  path.push([-8,-.5*rise,90,106,1],[-8,-44,90,161,.97],[-6.9,-42.8,90,162,.56],[-8,-41.6,90,164,.94],
    [-8,-26,90,179,1],[-8.6,-23.7,123,181,.92],[-15.9,-20.8,147,188,.9],
    [-17.5,-19.3,119,190,.97],[-18,-17.4,90,192,1])
  for(let k=5;k>=0;k--){
    const a=k*Math.PI/10
    path.push([-11-7*Math.sin(a),-5.8+7*Math.cos(a),18*k,215-2.3*k,1.05])
  }
  if(last){
    // The landing has a plain 38 mm transition overlapping the wood deck.
    const worn=s.to==='cd'
    // Switch UVs at the top tangent without stretching the last arc segment.
    if(worn)path.at(-1).push(442)
    const v=offset=>worn?442+offset:215+offset*.72
    path.push([14.8,1.2,0,v(25),1],[16,.65,0,v(26),.64],[17.6,2.5,0,v(28),1],
      [49,2.5,0,v(58),1],[53,1.3,-24,v(62),.96],[54,.4,-64,v(63),.8])
  }else{
    path.push([14.5,.65,-2,240,1.04],[16,0,0,241,.96],[44,0,0,insert,1.04],
      [going-74,0,0,insert+coinRows*pitch,1.04],[going-39,0,0,430,.93])
  }
  return path
}

export function treads(p,s){
  const {x0,x1,z0,z1,y,dir,going,rise,risers}=s
  const w=x1-x0, start=dir===1?z0:z1
  const pos=[],norm=[],uv=[],tint=[],index=[]
  const across=[0,.009,.2,.5,.8,.991,1]
  const contact=[.67,1,1.015,1.04,1.015,1,.67]
  const tri=(a,b,c)=>dir===1?index.push(a,b,c):index.push(a,c,b)
  function vertex(x,[z,h],nx,ny,nz,u,v,tone){
    pos.push(x*w,h,z*dir)
    norm.push(nx,ny,nz*dir)
    uv.push(u,v)
    tint.push(tone,tone,tone)
    return pos.length/3-1
  }
  for(let i=0;i<risers;i++){
    const path=section(s,i), last=i===risers-1
    const shift=(7*i+Math.round(y*10))/30
    const edge=path.map(([z,h])=>[i*going+z*.001,(i+1)*rise+h*.001])
    const front=edge.length
    // Close the backing inside the slab. Adjacent sections meet at the
    // tangent of the cove and share that edge without internal faces.
    edge.push([edge.at(-1)[0],(i+1)*rise-.016],[i*going+.001,(i+1)*rise-.016])
    if(i)edge.push([i*going+.001,i*rise-.016],[edge[0][0],i*rise-.016])
    else edge.push([.001,0])
    function row(j,v=path[j][3]){
      const a=path[j][2]*Math.PI/180, tone=path[j][4], base=pos.length/3
      for(const [k,x] of across.entries())
        vertex(x,edge[j],0,Math.cos(a),-Math.sin(a),x+shift,v/height,tone*contact[k])
      return base
    }
    let prev=row(0)
    for(let j=1;j<front;j++){
      const next=row(j)
      for(let k=0;k<across.length-1;k++){
        const a=prev+k, b=next+k
        tri(a,b,a+1);tri(a+1,b,b+1)
      }
      prev=path[j][5]===undefined?next:row(j,path[j][5])
    }
    for(let j=front-1;j<edge.length;j++){
      if((j===front-1&&!last)||(j===edge.length-1&&i))continue
      const a=edge[j], b=edge[(j+1)%edge.length]
      const dz=b[0]-a[0],dh=b[1]-a[1],len=Math.hypot(dz,dh)
      let prev
      for(const x of across){
        const l=vertex(x,a,0,dz/len,-dh/len,x,0,1)
        const r=vertex(x,b,0,dz/len,-dh/len,x,len,1)
        if(prev!==undefined){tri(prev,prev+1,l);tri(l,prev+1,r)}
        prev=l
      }
    }
    const cap=T.ShapeUtils.triangulateShape(edge.map(([z,h])=>new T.Vector2(z,h)),[])
    for(const side of [-1,1]){
      const base=pos.length/3
      for(const v of edge)vertex((side+1)/2,v,side,0,0,v[0],v[1],.84)
      for(const [a,b,c] of cap)tri(base+a,base+(side<0?b:c),base+(side<0?c:b))
    }
  }
  const geo=new T.BufferGeometry()
  for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',tint,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  geo.setIndex(index)
  const run=mesh(p,finish(),geo,x0,y,start)
  run.name='Coved treads and landing nosing'
  run.userData.planarBake=true
}
