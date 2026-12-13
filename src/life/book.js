import * as T from 'three'
import {box,group,mat,mesh} from '../kit.js'
import {sheet} from '../common/forms.js'

// Millimetres from the fold. Sample the tight turn into the sewing much
// more densely than the long, nearly flat arc out to the thumb.
const cuts=[0,1.2,3,6,10,16,24,36,50,67,85,101,115,126,134,138.7]
const last=cuts.length-1,width=cuts[last],depth=108.3,rows=8
const {sin,exp,abs,PI}=Math
function crown(x,side){
  return 14.2+6.2*(1-exp(-x/7))+(9.7+.45*side)*sin(2.25*x/width)
}

// The open leaves stay pinned in the gutter and lift at opposite corners.
function leaf(s,i,v){
  const x=cuts[i],t=x/width,z=1-2*v
  const lift=1.65*sin(PI*t)+t**6*(.35+2.8*((1+s*z)/2)**6)
  return [s*x,crown(x,s)+lift,z*depth]
}

// Head, tail and fore edge all share the same cuts through the gatherings.
// A small step between sections catches the light even at a grazing angle.
function pages(p){
  const pos=[],uv=[],color=[],index=[]
  function panel(n,m,reverse,point){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [x,y,z,u,v,tint]=point(i,j)
      pos.push(x*.001,y*.001,z*.001)
      uv.push(u*.001,v*.001)
      color.push(tint,tint,tint)
      if(!i||!j)continue
      const a=pos.length/3-1,b=a-n-1
      if(reverse)index.push(b-1,a-1,b,b,a-1,a)
      else index.push(b-1,b,a-1,b,a,a-1)
    }
  }
  const layers=[0,.06,.15,.17,.28,.30,.41,.43,.55,.57,.68,.70,.81,.83,.92,.94,1]
  const end=layers.length-1
  for(const s of [-1,1]){
    function section(i,j){
      const t=layers[j],x=cuts[i],step=j%2 ? -.16 : .08
      const trim=step-.54*sin(PI*t)
      const y=2+t*(crown(x,s)-2)
      const tint=(j%2 ? .71 : .95)-.28*exp(-x/6)
      return [s*x*(1+trim/width),y,108+step,tint]
    }
    for(const sign of [-1,1])panel(last,end,s!==sign,(i,j)=>{
      const [x,y,z,c]=section(i,j)
      return [x,y,z*sign,x,y,c]
    })
    panel(1,end,s>0,(i,j)=>{
      const [x,y,z,c]=section(last,j)
      return [x,y,z*(2*i-1),z*(2*i-1),y,c]
    })
    for(const layer of [0,end])panel(last,1,layer===end?s>0:s<0,(i,j)=>{
      const [x,y,z]=section(i,layer)
      return [x,y,z*(2*j-1),x,z*(2*j-1),.84-.54*exp(-abs(x)/10)]
    })
    // The three exposed hems of each lifted leaf.
    for(const sign of [-1,1])panel(last,1,s!==sign,(i,j)=>{
      const [x,y,z]=leaf(s,i,(1-sign)/2)
      return [x,y+.18*j,z,x,y+.18*j,.97]
    })
    panel(rows,1,s<0,(i,j)=>{
      const [x,y,z]=leaf(s,last,i/rows)
      return [x,y+.18*j,z,z,y+.18*j,.97]
    })
  }
  // Match the diagonals of the ruled face, even at the turned-up corners.
  panel(last*2,rows,true,(i,j)=>{
    const [x,y,z]=leaf(i<last?-1:1,abs(i-last),j/rows)
    return [x,y,z,x,z,.71]
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(p,mat('paper',{color:0xeee3cc,vertexColors:true}),geo).name='Gathered ivory paper'
}

// Mipmapped ruling stays on the curled sheet and fades out at a distance.
// The entire pattern consists of parallel rules inside two blank margins.
function ruling(){
  const w=128,h=1024,data=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=abs(i+.5-w/2),z=abs(j+.5-h/2)
    const ink=x>9&&x<56&&z<412&&abs((z+24)%48-24)<1
    const k=1-.56*exp(-x/3.4)
    const a=4*(j*w+i)
    data[a]=k*(ink?139:255)
    data[a+1]=k*(ink?164:255)
    data[a+2]=k*(ink?184:255)
    data[a+3]=255
  }
  const map=new T.DataTexture(data,w,h)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.repeat.set(500/width,500/depth)
  map.needsUpdate=true
  return map
}

let ruledPaper
function spread(p){
  ruledPaper??=mat('paper',{color:0xf2ead8,map:ruling()})
  sheet(p,ruledPaper,last*2,rows,(u,v,i)=>{
    const [x,y,z]=leaf(i<last?-1:1,abs(i-last),v)
    return [x*.001,(y+.18)*.001,z*.001,(x+width)*.001,(depth-z)*.001]
  }).name='Springing leaves'
}

export function book(parent){
  // Same nested pivots and XYZ order as the wrist rig. The heel of each
  // palm is fully weighted to the forearm. The thumbs move independently
  // of that plane, so the paper ends just inside their swept inner edge.
  const back=group(parent,'Notebook · spine pivot',0,.704,.009)
  const shoulders=group(back,'Notebook · shoulder pivot',0,.208,.053)
  const arms=group(shoulders,'Notebook · forearm pivot',0,-.118,.100)
  const wrists=group(arms,'Notebook · wrist pivot',0,.047,.130)
  const p=group(wrists,'Pocket notebook',0,.05366,.07514)
  p.rotation.x=-24*PI/180
  const cloth=mat('denim',{color:0x683438,roughness:.79})
  for(const s of [-1,1]){
    box(p,cloth,s*.0735,-.00052,0,.137,.0052,.227,.001,2).name='Cloth board'
  }
  box(p,mat('denim',{color:0x52272a}),0,-.00155,0,.0126,.0075,.228,.0024,3).name='Rounded binding'
  pages(p)
  spread(p)
  return function update(bend,yaw,pitch,elbow,wrist){
    back.rotation.x=bend
    shoulders.rotation.set(pitch,yaw,0)
    arms.rotation.x=elbow
    wrists.rotation.x=wrist
  }
}
