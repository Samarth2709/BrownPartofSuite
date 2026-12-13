import * as T from 'three'
import {group,mat,mesh} from '../kit.js'
import {seeded,tau} from '../common/forms.js'
import {ease,mix} from './rig.js'

const {abs,cos,sin,exp,sqrt,min,max,hypot,PI}=Math
const bell=x=>exp(-x*x)
const patch=(x,y,w,h)=>bell(x/w)*bell(y/h)
const color=hex=>new T.Color(hex)
const sides=[-1,1]

// The dimensions below are in millimetres in the cap's frame. All surfaces
// are drawn here, including the pigmentation, with no image or model input.
function surface(){
  const positions=[],colors=[],uv=[],index=[]
  function vertex(x,y,z,c,u=(x+112)/224,v=(y+176)/224){
    positions.push(x*.001,y*.001,z*.001)
    colors.push(c.r,c.g,c.b)
    uv.push(u,v)
    return positions.length/3-1
  }
  function quad(a,b,c,d,sign=1){
    if(sign>0)index.push(a,b,c,c,b,d)
    else index.push(a,c,b,c,d,b)
  }
  function build(parent,material,name){
    const g=new T.BufferGeometry()
    for(const [key,values,n] of [['position',positions,3],['uv',uv,2],['color',colors,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(values,n))
    g.setIndex(index)
    g.computeVertexNormals()
    const o=mesh(parent,material,g)
    o.name=name
    return o
  }
  return {vertex,quad,build,index}
}

function texture(bytes,n){
  const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n)
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.anisotropy=4
  t.needsUpdate=true
  return t
}

function beard(x,y){
  const a=abs(x)
  const chin=ease(-88,-111,y)*(1-.87*patch(a-15,y+98,9,6))
  const side=ease(45,70,a)*ease(-18,-52,y)
  const jaw=ease(-68,-95,y+.35*(a-40)) * ease(21,32,a)
  const lip=patch(a-11,y+71+.23*a,11,4.2)
  return min(1,max(chin,side,jaw,.88*lip)+.31*patch(a,y+96,7,5))
}

// A continuous cut across the cheeks and chin. The pigment and relief share
// pore centres. Shaved follicles pick up a cooler, denser inky core.
function complexion(){
  const n=896,rng=seeded(23873),h=new Float32Array(n*n)
  const pigment=new Uint8ClampedArray(n*n*4),relief=new Uint8ClampedArray(n*n*4)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const x=(i+.5)/4-112,y=(j+.5)/4-176
    const stubble=y<-16&&rng()<.116*beard(x,y)
    const pore=rng()**7
    const mottling=.35*sin(.71*x+.46*y)+.24*sin(1.7*x-.93*y)+.41*sin(.81*y+.21*x+sin(x*.8))
    const ridge=sin(9*x+1.2*sin(3*x+.7*y)+y*.51)*patch(x,y+85,21,7)
    h[k]=.071*(rng()-.5)-.139*pore+.05*ridge+(stubble?.093:0)
    const v=240+14*(rng()-.5)+7*mottling-25*pore+8*ridge-(stubble?46+53*rng():0)
    pigment.set([v,v-1.2*mottling,v-1.8*mottling,255],4*k)
  }
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const dx=h[i?k-1:k]-h[i<n-1?k+1:k],dy=h[j?k-n:k]-h[j<n-1?k+n:k]
    const f=127/hypot(1,dx,dy)
    relief.set([128+dx*f,128+dy*f,128+f,255],4*k)
  }
  return mat(0xffffff,{roughness:.61,vertexColors:true,map:texture(pigment,n),normalMap:texture(relief,n)})
}

// Catmull-Hermite sections with unequal knot spacing.
function sample(table,x,k){
  let i=1
  while(i<table.length-1&&x>table[i][0])i++
  const a=table[max(0,i-2)],b=table[i-1],c=table[i],d=table[min(table.length-1,i+1)]
  const h=c[0]-b[0],t=(x-b[0])/h
  const p=h*(c[k]-a[k])/(c[0]-a[0]),q=h*(d[k]-b[k])/(d[0]-b[0])
  return mix(b[k],c[k],t*t*(3-2*t))+t*(1-t)*(p*(1-t)-q*t)
}

// Height, half width, side depth, front plane, transverse curvature.
// The angle of the mandible runs forward into a narrower, rounded chin.
const skull=[
  [-129,  9, 68,76,.52],[-127,22,62,85,.47],[-123,33,53,92.2,.44],
  [-117,44,38,96.7,.435],[-111,50,29,97.4,.445],[-104,56,23,96,.46],
  [-97,61,17,95.7,.46],[-88,66.7,13,97.4,.46],[-78,71.1,12,98.7,.47],
  [-65,75.5,12,99.9,.46],[-50,79,13,100.4,.445],[-39,80.6,14,100.7,.435],
  [-26,81,14,100.2,.45],[-13,81.6,14,101.6,.465],[-4,82,13,103,.47],
  [8,82,11,102.6,.48],[25,81,9,99,.49]
]

function browLine(a,s){
  return -10.2+3.16*bell((a-37-1.8*s)/15)-4.45*ease(41,57,a)+.48*s
}

function planes(x,y){
  const a=abs(x),s=Math.sign(x)
  const width=sample(skull,y,1),side=sample(skull,y,2)
  const c=sqrt(max(0,1-(a/width)**2))
  const front=mix(side,sample(skull,y,3),c**(2*sample(skull,y,4)))
  // Supraorbital arch, hollow of the socket, malar pad and buccal hollow.
  const brow=4.7*patch(a-29,y-browLine(a,s),25,7)
  const orbit=-5.5*patch(a-23,y+23,15,8.4)-1.9*patch(a-42,y+23,14,9)
  const cheek=(4.8+.32*s)*patch(a-43,y+42+.06*(a-38),19,13)
    -2.4*patch(a-48,y+69,14,15)
  const fold=a-20+.50*(y+62)+.008*(y+62)**2
  const mouth=-1.28*patch(fold,y+72,3.1,12)-2.85*patch(a-26,y+85,6.4,6.1)
    +1.7*patch(a,y+80,18,14)-1.74*patch(a,y+97,17,4.9)
  const chin=2.6*patch(a,y+112,18,10)-.74*patch(a-.4,y+114,3.2,5.3)
  const philtrum=(.97*bell((a-4.2+.13*(y+72))/2.3)-.53*bell(a/2.4))*bell((y+71)/6.6)
  return front+(brow+orbit+cheek+mouth+chin+philtrum)*ease(0,.5,c)
}

// Station down the bridge followed by relief at fixed offsets from the
// midline. The last rows sweep under the tip onto the septum and upper lip.
const bridge=[
  [ 0, .1, .1, .1, .1,  0,   0,   0,   0, 0],
  [10,2.1,1.9,1.4, .7, .4,   0,   0,   0, 0],
  [18,4.9,4.3,2.6, .9,-.4, -.6,   0,   0, 0],
  [25,8.8,8.1,5.6,2.5, .2, -.6,   0,   0, 0],
  [36,14.8,14,10,5.6,1.9, .4, .1,   0, 0],
  [45,20.2,19.2,15,9.4,5.4,3.7,1.6, .3, 0],
  [50,24.7,23.8,20,14.1,10.6,9.9,5.6,1.1,0],
  [54,27.8,27.3,24.6,19,15.3,14.7,10.3,2.7,0],
  [57,28.3,27.9,25.4,20.8,17.6,16.7,11.6,3,0],
  [59,27,26.4,23.1,19.2,16.7,16.6,11.3,2.5,0],
  [61,23.7,22.9,19.1,15.8,14.6,15.1,9.6,1.3,0],
  [63,18.6,16.9,12,9.2,8.9,10.2,5.3,.1,0],
  [65,12.2,9.3,4.6,2.1,1.9,2.9,1.2,-.2,0],
  [67,6.2,3.4, .7, .1, 0, 0, 0, 0,0],
  [69,1.2, .6, .1,  0, 0, 0, 0, 0,0],
  [72,0,0,0,0,0,0,0,0,0]
]
const span=[0,3.6,6.3,9,11.7,15.3,18.9,21.6,25.2]
function nose(x,y,c){
  const a=abs(x-.42*bell((y+46)/16))
  if(a>=25.2||y>=0||y<=-72)return 0
  const row=span.map((r,i)=>[r,sample(bridge,-y,i+1)])
  const u=(a-9.65)/5.5,v=(y+61.63+.193*(a-9.65)-.81*u*u)/1.71
  const r=hypot(u,v*(1+.17*u))
  const cavity=1-ease(.44,1.1,r)
  c.lerp(color(0x341518),.7*bell(r/.98)+.29*patch(a-20.9+.12*(y+57),y+57,1.5,4.7))
  c.multiplyScalar(1-.91*cavity)
  return sample(row,a,1)-1.65*patch(a,y+53,9.8,11)+1.3*patch(a-16,y+56,3.1,5)-4.15*(1-ease(.07,1.11,r))+.62*bell((r-1.18)/.26)
}

// Offset from closure, projection of the vermilion, tint, weight and
// shading. The seam doubles back into the lips before rounding out again.
const mouth=[
  [-13,0,0,0,1],[-10,.2,0,0,.92],[-8.4,1.4,0,0,.88],[-7.4,2.2,0xb36b5a,.24,.96],
  [-6.8,3.4,0xb96d60,.84,1],[-5.4,5.3,0xb46a5d,.94,1.08],[-3.8,6,0xb16759,.97,1.07],
  [-2.4,5.8,0xac5f55,1,1],[-1.2,4.95,0x974f46,1,.89],[-.54,3.8,0x753d37,1,.73],
  [-.21,2.7,0x481f1e,1,.46],[0,1.6,0x301518,1,.24],[.33,3.55,0x4b2222,1,.52],
  [.8,5,0x723932,1,.89],[1.55,5.65,0x874941,1,1],[2.9,5.4,0x905046,1,1],
  [4.4,4.25,0x97584c,1,1],[5.6,3.47,0x995c50,.88,1],[6.24,3.2,0xad6a54,.61,1.09],
  [6.85,2.58,0xaf725b,.22,1.05],[8.4,1.37,0,0,1],[10.4,.51,0,0,1],[12,0,0,0,1]
]
function lips(x,d,c){
  const a=abs(x+.65),u=a/26,fade=1-ease(.79,1.07,u)
  const seam=.52*bell(a/3.9)-.68*bell((a-8.3)/5.4)+.96*u*u+.014*x
  const bow=.21*bell((a-6.8)/4)-.093*bell(a/3.5)
  const scale=d>0?1+bow-.77*min(1,u)**1.67:1-.82*min(1,u)**2.33
  const [,z,tint,weight,shade]=mouth.find(row=>abs(row[0]-d)<1e-6)
  c.lerp(color(tint),fade*weight).multiplyScalar(mix(1,shade,fade))
  const y=mix(d,seam+d*scale,(1-ease(8,12,abs(d)))*(1-ease(23,34,a)))
  return [y-85,z*max(0,1-u*u)**1.16+.47*patch(a-7,d-2,5,3)]
}

const skin=color(0xb68668),flush=color(0xba7159),shave=color(0x55474a),socket=color(0x814c3b)
function pigment(x,y){
  const a=abs(x)
  const warm=.52*patch(a-42,y+47,19,13)+.45*patch(a,y+55,18,9)
  const shadow=.19*patch(a-25,y+82,3.8,4)+.3*patch(a,y+65,17,3)
    +.27*patch(a-19,y+55,3.3,7)+.17*patch(a,y+96,17,4.4)
  const red=skin.clone().lerp(flush,warm).lerp(socket,.77*patch(a-30,y+22,26,12))
  red.lerp(shave,.4*beard(x,y))
  const brow=patch(a-33,y-browLine(a,Math.sign(x))-1,20,3.1)
  red.multiplyScalar(1-.62*brow)
  const mottling=.021*sin(x*.58+y*.31)+.022*cos(x*.21-y*.47)+.015*sin(x*.85-y*.41)
  return red.multiplyScalar((1-shadow)*(.99+mottling-.27*ease(-25,9,y)-.19*ease(56,80,a)))
}

// Keep the fine horizontal spacing over the nose and lips and spend fewer
// samples under the ear pads. Leave two openings for the mobile lids.
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const columns=[...range(29,i=>i*.9),...range(15,i=>27.2+i*2),59,63,67,71,74,76,78,79.4,80.4,81]
const inner=14,outer=43,steps=6,count=outer-inner+2*steps
const rows=[
  -129,-128,-127,-125,-123,-120,-117,-114,-111,-108,-105,-102,-100,-99,
  ...mouth.map(([d])=>d-85),-71.5,-70,-69,...range(25,i=>-68+i*.625),
  -51.5,-49.5,-47.5,-45,-42.5,...range(13,i=>-40+i*2.5),-8,-6,-4,-2,1,5,9,15,23
]
function sculpt(parent,material){
  const base=surface(),n=columns.length-1,grid=[],rear=[]
  const middle=rows.indexOf(-25)
  for(let j=0;j<rows.length;j++){
    const y=rows[j],width=sample(skull,y,1),line=[]
    const k=abs(j-middle),turn=(13+6*ease(-73,-104,y))*ease(-128,-93,y)
    for(let i=-n;i<=n;i++){
      const a=abs(i),r=columns[a],s=Math.sign(i)
      if(k<steps&&a>inner&&a<outer)continue
      const x=s*r*mix(width/81,1,ease(-95,-50,y)*ease(81,56,r))
      let yy=y,z=0
      const c=pigment(x,y)
      if(y>=-98&&y<=-73)[yy,z]=lips(x,y+85,c)
      z+=planes(x,yy)+nose(x,yy,c)
      // Return the edge behind the sideburn and curve under the jaw.
      const t=ease(76,81,r)
      z-=t*turn
      const u=x+.48*s*max(0,65-z)*ease(21,52,abs(x))
      const v=yy-.55*max(0,86-z)*ease(-93,-124,y)
      const id=base.vertex(x,yy,z,c,(u+112)/224,(v+176)/224)
      line[n+i]=id
      if(j&&i>-n){
        const prev=grid[j-1],l=n+i
        if(prev[l-1]!=null&&prev[l]!=null&&line[l-1]!=null)
          base.quad(prev[l-1],prev[l],line[l-1],id)
      }
    }
    grid.push(line)
    // Wrap the underside into the collar. This return is under the
    // hair above the jaw angle, even on the extended upward glance.
    if(y<=-36){
      const roll=[line[2*n]],side=sample(skull,y,2)-turn
      const depth=8+15*ease(-128,-116,y)+28*ease(-111,-71,y)
      for(let l=1;l<22;l++){
        const a=PI*l/22,x=(width-9*ease(-77,-39,y)*sin(a)**.6)*cos(a),z=side-depth*sin(a)
        const c=pigment(x,y).multiplyScalar(1-.27*sin(a))
        roll.push(base.vertex(x,y,z,c,(x+112)/224,(y+136)/224))
      }
      roll.push(line[0])
      if(j)for(let i=0;i<22;i++)
        base.quad(rear[j-1][i],rear[j-1][i+1],roll[i],roll[i+1])
      rear.push(roll)
    }
  }
  const under=base.vertex(0,-129.57,68,pigment(0,-129))
  const rim=grid[0].concat(rear[0].slice(1))
  for(let i=1;i<rim.length;i++)base.index.push(under,rim[i],rim[i-1])
  const obj=base.build(parent,material,'Cheeks, nose and jaw')
  // Match the positions and normals of the two rings exactly at the cut.
  const {position,normal,color:rgb}=obj.geometry.attributes
  return (s,d,i)=>{
    const col=inner+max(0,min(outer-inner,i-steps))
    const row=middle+d*min(i,steps,count-i),q=grid[row][n+s*col]
    return {x:s*position.getX(q)*1000,y:position.getY(q)*1000,z:position.getZ(q)*1000,
      c:new T.Color().fromBufferAttribute(rgb,q),n:new T.Vector3().fromBufferAttribute(normal,q)}
  }
}

// Radial fibres, the dark limbus and a broken amber collarette around
// the pupil. Two small window reflections share the same corneal UVs.
function cornea(){
  const n=384,data=new Uint8ClampedArray(n*n*4),shine=new Uint8ClampedArray(n*n*4)
  const rng=seeded(7835)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
    const x=40*((i+.5)/n-.5),y=40*((j+.5)/n-.5),r=hypot(x,y),a=Math.atan2(y,x)
    const q=a+.017*sin(11*a+r*1.2)+.012*cos(17*a-2*r)
    const ray=.21*sin(74*q)+.13*sin(129*q+1.1)+.18*cos(51*q)+.08*cos(197*q)+.4*(rng()-.5)
    const gold=bell((r-3.25-.32*sin(17*q)-.11*sin(5*q))/.84)
    const f=(1+ray+.42*gold+.16*cos(9*a))*mix(1,.34,ease(4.7,5.76,r))
    const pupil=ease(2.32,2.61,r+.036*ray),white=ease(5.57,6.19,r+.08*ray)
    const channel=(a,b,c)=>mix(mix(a,b*f,pupil),c,white)
    data.set([channel(12,70,190),channel(8,42,181),channel(8,24,170),255],k)
    const light=patch(x+1.72,y-1.68,.62,.49)+.57*patch(x+1.01,y-1.94,.21,.32)
      +.42*patch(x-2.58,y+.59,.28,.19)+.051*patch(x,y-2.76,3.9,1.48)
    shine.set([255*light,247*light,233*light,255],k)
  }
  const map=texture(data,n)
  map.colorSpace=T.SRGBColorSpace
  return mat(0xffffff,{map,roughness:.23,vertexColors:true,emissive:0xffffff,
    emissiveMap:texture(shine,n),emissiveIntensity:.76})
}

const globe=(u,v)=>99.35-.211*u-.0241*u*u-.026*v*v
const iris=(u,v)=>.72*bell((u*u+v*v)/26)
function corner(t,s){
  const a=PI*t,w=sin(a),u=mix(-cos(a),2*t-1,.17)
  const x=32.3+15.4*u
  const y=-24.54+1.09*u+.19*s-.71*bell((t-.18)/.132)*ease(.04,.19,t)
  return {x,y,w:w**1.54*ease(0,.079,min(t,1-t)),u}
}

// Each row starts at the wet edge. The upper tarsal plate rolls into
// a crease and the lower edge into a shallower fold above the cheek.
// Distance toward the socket boundary, relief, tint, amount of tint.
const upper=[
  [0,0,0x723632,1],[.021,.84,0x63372d,1],[.053,1.35,0x37201b,1],
  [.098,1.62,0x784538,.9],[.18,1.94,0xa46a50,.7],[.27,1.56,0x935a44,.6],
  [.336,.41,0x653529,.8],[.379,.24,0x593125,.72],[.451,1.16,0x996049,.55],
  [.586,1.37,0xaf7358,.39],[.77,.53,0xb07758,.19],[1,0,0,0]
]
const lower=[
  [0,0,0x824237,1],[.027,.84,0xb46a5d,1],[.054,1.17,0xc38973,.97],
  [.094,1.37,0x955b49,.77],[.149,1.45,0x935743,.51],[.26,1.22,0xb0795e,.49],
  [.414,.79,0x905747,.45],[.485,.61,0x885342,.4],[.60,.67,0x97654e,.43],
  [.74,.36,0xb8775a,.26],[.855,.14,0xb8775a,.13],[1,0,0,0]
]
function moving(obj,keys){
  const g=obj.geometry
  g.computeBoundingSphere()
  g.boundingSphere.radius+=.008
  for(const k of keys)g.attributes[k].setUsage(T.DynamicDrawUsage)
  return g
}

function eyes(parent,skinMaterial,eyeMaterial,boundary){
  const lid=surface(),lens=surface(),seams=[],bands=[],pixels=[],lashes=surface(),tufts=[]
  const rng=seeded(5436)
  for(const s of sides){
    const ends=[[],[]]
    const arcs=range(count+1,i=>({...corner(i/count,s),i,s}))
    for(const d of sides){
      const section=d>0?upper:lower
      let prev
      for(let j=0;j<section.length;j++){
        const [t,height,tint,strength]=section[j],strip=[]
        for(const arc of arcs){
          const {i,x,y,w}=arc,edge=boundary(s,d,i)
          // Follow the rounded eye first. Turn out into the rectangular
          // skin grid only beyond the lower orbital fold and brow bone.
          const out=t*t*ease(.41,1,t)
          const X=mix(x+arc.u*t*(5.28+1.02*arc.u)*(1-.25*(1-t)*arc.u**4),edge.x,out)
          const Y=mix(y+d*12.39*t*sin(PI*i/count)**.68+.36*t*arc.u**9,edge.y,out)
          const Z=planes(s*X,Y)+nose(s*X,Y,skin.clone())
          const f=ease(.10,d>0?.71:.83,t),c=pigment(s*X,Y)
          c.lerp(color(tint),strength*(.41+.59*w)).multiplyScalar(.89+.109*f)
          const end=i===0||i===count
          if(end&&d>0){
            // Both halves have the same number of stations at a canthus.
            strip[i]=ends[+(i===count)][j]
          }else{
            const id=lid.vertex(s*X,Y,t===1?edge.z:Z,c.lerp(edge.c,ease(.63,1,t)))
            strip[i]=id
            if(end)ends[+(i===count)].push(id)
            if(t===1)seams.push({id,edge})
            else{
              const slope=(planes(s*X,Y+.25)-planes(s*X,Y-.25))*2
              bands.push({id,arc,d,t,X,Y,Z,height,f,slope})
            }
          }
          if(i&&j){
            const a=prev[i-1],b=prev[i],l=strip[i-1],r=strip[i]
            if(i===1)lid.quad(b,r,a,l,s*d)
            else lid.quad(a,b,l,r,s*d)
          }
        }
        prev=strip
      }
    }
    // The cornea is meshed only over the visible aperture. The first and
    // last columns each collapse to one tear duct, never a fan of slivers.
    let previous
    for(const arc of arcs){
      const {x,y,i,u}=arc,col=[]
      for(let j=0;j<=12;j++){
        if((!i||i===count)&&j)col.push(col[0])
        else{
          const v=j/12,red=bell((i-3)/2.35),side=ease(.5,1,abs(u))
          const c=color(0xfffcfa).lerp(color(0xbc7a69),side*.8+.38*red)
          const shadow=.96-.64*ease(.42,1,v)-.29*ease(.37,0,v)-.21*side
          const id=lens.vertex(s*x,y,globe(x-32.3,y+24.5),c.multiplyScalar(shadow))
          col.push(id)
          pixels.push({id,arc,v})
        }
        if(j&&i){
          const a=previous[j-1],b=col[j-1],l=previous[j],r=col[j]
          if(i===1||i===count){
            if(s>0)lens.index.push(a,b,i===1?r:l)
            else lens.index.push(a,i===1?r:l,b)
          }else lens.quad(a,b,l,r,s)
        }
      }
      previous=col
    }
    for(const d of sides){
      const n=d>0?69:28
      for(let j=0;j<n;j++){
        const t=.221+.671*(j+rng())/n
        const arc={...corner(t,s),s},len=(d>0?3.7:1.9)*(.47+.65*rng())*sin(PI*(t-.12))
        const width=.054+.07*rng(),lean=(t-.45)*.85+.36*rng()
        const c=color(d>0?0x2b1c18:0x57372b).multiplyScalar(.68+rng()*.53)
        let a
        for(let k=0;k<=2;k++){
          const id=lashes.vertex(s*arc.x,arc.y,100,c)
          if(k<2)lashes.vertex(s*arc.x,arc.y,100,c)
          tufts.push({id,arc,d,len,width,lean,k})
          if(k===1)lashes.quad(a,a+1,id,id+1,s*d)
          if(k===2)lashes.index.push(a,s*d>0?a+1:id,s*d>0?id:a+1)
          a=id
        }
      }
    }
  }
  const lids=moving(lid.build(parent,skinMaterial,'Upper and lower eyelids'),['position','normal'])
  const glass=lens.build(parent,eyeMaterial,'Brown irises and corneas')
  const eyes=moving(glass,['position','normal','uv'])
  const fringe=moving(lashes.build(parent,mat(0xffffff,{roughness:.78,vertexColors:true,side:T.DoubleSide}),
    'Eyelashes'),['position','normal'])

  function update(geometry){
    geometry.attributes.position.needsUpdate=true
    geometry.computeVertexNormals()
  }
  return (blink,lookX,lookY,alert)=>{
    const px=5.76*lookX,py=4.82*lookY
    const {position,normal}=lids.attributes
    const {position:eye,uv}=eyes.attributes
    const hair=fringe.attributes.position
    // Both margins meet along one curved line at full closure. The upper
    // travels much further and follows a downward glance more closely.
    function aperture(arc){
      const {w,u,s,y,x}=arc
      const closed=-2.55-.49*u+.38*lookY
      const open=4.25-1.57*u+2.55*lookY+1.08*alert+.22*s
      const bottom=-3.79-1.02*u+1.52*lookY-.55*alert
      arc.top=y+w*mix(open,closed,blink)
      arc.bottom=y+w*mix(bottom,closed,blink)
      arc.dx=x-32.3-s*px+1.09-.68*alert
    }
    for(const p of pixels){
      const {id,arc,v}=p
      if(v===0)aperture(arc)
      // Keep a finite strip behind the touching rims for a closed eye.
      const {top,bottom,x,dx}=arc
      const y=mix(bottom,top,v)+.23*blink*arc.w*(v-.5),dy=y+24.54-py
      eye.setXYZ(id,arc.s*x*.001,y*.001,.001*(globe(x-32.3,y+24.54)+iris(dx,dy)-.24*blink))
      uv.setXY(id,.5+arc.s*dx/40,.5+dy/40)
    }
    for(const b of bands){
      const {id,arc,d,t,X,Y,Z,height,f,slope}=b
      const y=Y+((d>0?arc.top:arc.bottom)-arc.y)*(1-t)
      const z=globe(X-32.3,y+24.54)+iris(arc.dx+X-arc.x,y+24.54-py)
      const fold=height*(d>0?1-.51*blink-.19*max(lookY,0):.72)*(.14+.86*arc.w**.51)
      position.setXYZ(id,.001*arc.s*X,.001*y,.001*(mix(z,Z+slope*(y-Y),f)+fold))
    }
    for(const {id,arc,d,len,width,lean,k} of tufts){
      if(!k)aperture(arc)
      const y=d>0?arc.top:arc.bottom,u=k*.5
      const z=globe(arc.x-32.3,y+24.54)+iris(arc.dx,y+24.54-py)
      const x=arc.x+len*u*lean
      const Y=.001*(y+d*(.29+u*len*(.24+.35*u-(d>0?.94*blink:0))))
      const Z=.001*(z+.8+len*u*(1.14-.33*u))
      const r=k===2?0:width*(1-.73*u)
      hair.setXYZ(id,arc.s*(x-r)*.001,Y,Z)
      if(k<2)hair.setXYZ(id+1,arc.s*(x+r)*.001,Y,Z)
    }
    update(lids)
    for(const {id,edge} of seams)normal.setXYZ(id,edge.n.x,edge.n.y,edge.n.z)
    glass.visible=blink<1
    update(eyes)
    uv.needsUpdate=true
    update(fringe)
  }
}

// Individual short hairs change direction from the inner brush to the
// tail. The lower hairs rise into the arch and overlap the upper row.
function eyebrows(parent){
  const brush=surface(),rng=seeded(7531),moves=[]
  function point(s,a,y,d,c){
    const x=s*a,relief=planes(x,y)+nose(x,y,c.clone())+d
    const id=brush.vertex(x,y,relief,c)
    const dy=.45+.55*bell((a-23)/22)
    moves.push({id,x,y,z:relief,dy,slope:(planes(x,y+.3)-planes(x,y-.3))/.6})
    return id
  }
  for(const s of sides){
    for(let j=0;j<525;j++){
      const t=(j+rng())/525,b=2*rng()-1,x=11.7+41.56*t+.51*s+3.55*(rng()-.5)
      const a=b*(3.16+.39*s)*(.25+.88*sin(PI*t)**.49)
      const start=browLine(x,s)+a+1.86*(rng()-.5)
      const l=2.57+4*rng(),h=.084+.14*rng()
      const dx=l*(.265+.7*ease(.03,.5,t))+1.71*(rng()-.5)
      const dy=l*(.86-.99*ease(0,.69,t)-.29*b)+1.62*(rng()-.5)
      const c=color(0x352119).multiplyScalar(.54+.77*rng()+.44*b*b)
      let last
      for(let k=0;k<3;k++){
        const u=k/2,ox=x+dx*u,oy=start+dy*u+.67*sin(PI*u)
        const px=h*(1-u)*dy/l,py=h*(1-u)*dx/l
        const d=.24+.37*sin(PI*u)+.16*rng()
        const id=point(s,ox-px,oy+py,d,c)
        if(k<2)point(s,ox+px,oy-py,d,c)
        if(k===1)brush.quad(last,last+1,id,id+1,s)
        if(k===2)brush.index.push(last,s>0?last+1:id,s>0?id:last+1)
        last=id
      }
    }
  }
  const brow=moving(brush.build(parent,mat(0xffffff,{vertexColors:true,roughness:.75,side:T.DoubleSide}),
    'Arched brows'),['position'])
  const a=brow.attributes.position
  return (time,blink,alert)=>{
    const lift=2.54*alert-1.49*blink+.25*sin(1.58*time)
    for(const {id,x,y,z,dy,slope} of moves){
      const h=dy*(lift+.46*alert*Math.sign(x))
      a.setXYZ(id,x*.001,(y+h)*.001,(z+h*slope-.064*h*h)*.001)
    }
    a.needsUpdate=true
  }
}

let skinMaterial,eyeMaterial
export function face(p){
  const root=group(p,'Reader’s face')
  const boundary=sculpt(root,skinMaterial??=complexion())
  const gaze=eyes(root,skinMaterial,eyeMaterial??=cornea(),boundary)
  const brows=eyebrows(root)
  function pose(time,blinkOrFlinch=0,lookX=0,lookY=0,alert=0){
    gaze(blinkOrFlinch,lookX,lookY,alert)
    brows(time,blinkOrFlinch,alert)
  }
  pose(0)
  return pose
}
