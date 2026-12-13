import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three'
import {mat,mesh} from '../kit.js'
import {pi,tau} from '../common/forms.js'

const {sin,cos,hypot}=Math
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

// Build both sides directly into one indexed mesh per finish. Sections are
// in mm. Run the brush grain around the rims and weld normals at the UV cut.
function finish(parent,key,color,roughness){
  const pos=[],uv=[],shades=[],index=[],seams=[]
  function vertex([x,y,z,tint=1],u,v){
    pos.push(x/1000,y/1000,z/1000)
    shades.push(tint,tint,tint)
    uv.push(u/1000,v/1000)
    return pos.length/3-1
  }
  function loft(n,steps,side,point,start,end){
    function seal(ring,center,sign){
      const c=vertex(center,0,0)
      ring.forEach((q,i)=>{
        const r=distance(q,center),a=tau*i/n
        vertex(q,r*cos(a),r*sin(a))
        const l=c+1+i,h=c+1+(i+1)%n
        if(sign>0)index.push(c,l,h)
        else index.push(c,h,l)
      })
    }
    let last,v=0
    for(let j=0;j<=steps;j++){
      const ring=Array.from({length:n},(_,i)=>point(i,j))
      if(j===0&&start)seal(ring,start,-side)
      if(j)v+=distance(ring[0],last)
      last=ring[0]
      let u=0
      for(let i=0;i<=n;i++){
        const q=ring[i%n]
        if(i)u+=distance(q,ring[i-1])
        const r=vertex(q,u,v),l=r-n-1
        if(i===n)seams.push([r-n,r])
        if(!i||!j)continue
        if(side>0)index.push(l-1,l,r-1,l,r,r-1)
        else index.push(l-1,r-1,l,l,r-1,r)
      }
      if(j===steps&&end)seal(ring,end,side)
    }
  }
  function build(){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(pos,3))
    g.setAttribute('color',new Float32BufferAttribute(shades,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setIndex(index)
    g.computeVertexNormals()
    const normals=g.attributes.normal,a=new Vector3(),b=new Vector3()
    for(const [i,j] of seams){
      a.fromBufferAttribute(normals,i).add(b.fromBufferAttribute(normals,j)).normalize()
      normals.setXYZ(i,a.x,a.y,a.z)
      normals.setXYZ(j,a.x,a.y,a.z)
    }
    mesh(parent,mat(key,{color,roughness,vertexColors:true}),g)
  }
  return {loft,build}
}

// Axial offset, vertical and fore-aft radii, shade and gathering strength.
// The rolled cushion turns back under a hard retaining lip.
const pad=[
  [-17,34,25,.51,.15],[-22,41,31,.76,.38],[-20.8,49,38,.92,.6],
  [-15,55,43,1,.86],[-7,57.1,44.75,1,1],[.3,56.55,44.5,1,.93],
  [6,55,43.8,.95,.75],[9,52.9,43,.71,.46],[11,48,39,.36,0]
]
const lip=[[8,51,41,.36],[9.9,52.7,43.1,.74],[11.8,52.2,42.8,.8],[12.7,50.5,42,.32]]
const rim=[[12.7,50.5,42,.52],[13.5,51,42.6,.99],[15,51,42.5,1],
  [20.5,48.8,41.1,.94],[21.2,47.5,40,.62]]
const shell=[[21.2,47.5,40,.34],[22.4,47.6,40.3,.64],[24,47.7,40.4,1],
  [27.5,46,39.2,1],[31,41.4,35.7,1],[33.1,33,28.6,.96],
  [33.4,29,25.4,.9],[32.65,28.2,24.75,.22],[33.35,27.5,24,.66]]

function cup(s,soft,graphite,alloy){
  const c=cos(.19),b=sin(.19)
  const local=(x,y,z,tint)=>[s*(98+x),-2+c*y+b*z,-19-b*y+c*z,tint]
  soft.loft(48,pad.length-1,s,(i,j)=>{
    const [x,h,d,tint,f]=pad[j]
    // Each fold pinches the leather across the roll, then dies at the lip.
    // Vary spacing, lean and depth independently on the two cushions.
    const t=tau*i/48,k=i%4
    const crease=k===0 ? .85+.46*cos(5*t+s)+.23*sin(3*t) : -.13
    const a=t+.024*sin(5*t+s)+.03*sin(3*t-s)+.02*sin(6*t+j*.34)
      +(k===0 ? 0 : (k-2)*.055)
    const dent=f*(crease+.27*sin(9*t+s+j*.37))
    return local(x+.44*dent,(h-dent)*cos(a),(d-dent)*sin(a),tint*(1-.21*f*crease))
  },local(-6,0,0,.27))
  function spinning(layer,rows,end){
    layer.loft(32,rows.length-1,s,(i,j)=>{
      const [x,h,d,tint]=rows[j],a=tau*i/32
      return local(x,h*cos(a),d*sin(a),tint)
    },null,end)
  }
  spinning(graphite,lip)
  spinning(alloy,rim)
  spinning(graphite,shell,local(34,0,0,.72))

  // A bowed fork clears the housing and flares over the two pivot pins.
  const section=[[1,.57],[.67,1],[-.67,1],[-1,.57],[-1,-.57],[-.67,-1],[.67,-1],[1,-.57]]
  graphite.loft(8,16,s,(i,j)=>{
    const a=pi*(j/16-.5),[u,v]=section[i]
    const r=v*(2.18+.56*cos(a)**4-.67*sin(a)**8)
    return local(22.5+u*(3.1+1.2*sin(a)**12),(54.6+r)*cos(a),(43.63+r)*sin(a),.91+.13*v)
  })
  for(const dir of [-1,1]){
    graphite.loft(10,1,s*dir,(i,j)=>{
      const a=tau*i/10,r=j?5.35:5.8
      return local(22.5+r*cos(a),r*sin(a),dir*(37+8.5*j),.59)
    },null,local(22.5,0,dir*45.5,.45))
    alloy.loft(10,1,s*dir,(i,j)=>{
      const a=tau*i/10,r=j?2.7:3.25
      return local(22.5+r*cos(a),r*sin(a),dir*(45.35+.64*j),.8)
    },null,local(22.5,0,dir*45.99,.74))
  }
  // The telescoping rail enters a beveled socket in the end of the band.
  alloy.loft(8,1,s,(i,j)=>{
    const [u,v]=section[i]
    return [s*(120.6-6.3*j+2.45*u),51.5+18*j+.8*u,-29.3+1.05*j-6.2*v,.84]
  })
  graphite.loft(8,2,s,(i,j)=>{
    const [u,v]=section[i],t=[0,.72,4.3][j],r=[.93,1,.96][j]
    return [s*(116.9-.31*t+4.35*r*u),64+t+1.34*r*u,-28.35-8.72*r*v,j===1 ? .88 : .64]
  },[s*116.9,64,-28.35,.45],[s*115.567,68.3,-28.35,.48])
}

function band(soft){
  // Continuous outer crown, turned edge and padded underside. The foam
  // thins towards the slides and bears on the cap at the centre.
  const section=[[6,0,1.14],[5.35,-.86,1.08],[3.8,-1,1],[1,-1,.83],
    [.3,-.91,.41],[-2.5,-.91,.86],[-6,-.72,.98],[-8.7,0,1],
    [-6,.72,.98],[-2.5,.91,.86],[.3,.91,.41],[1,1,.83],[3.8,1,1],[5.35,.86,1.08]]
  function at(u,r,w,tint){
    const a=.292+(pi-.584)*u,h=sin(a)
    const offset=r>0?r:r*(.28+.72*h*h)
    // The sides flex on the slides. Keep the joints fixed, and allow a
    // fraction of a millimetre of compression at the twill and top button.
    const f=Math.max(0,Math.min(1,(h-sin(.292))/.53))
    const settle=f*f*(3-2*f)*(6.62+.90*h**18)
    return [(120+offset)*cos(a),34+(114.84+offset)*h-settle,-30+6*h+(6.7+8.4*h)*w,tint]
  }
  soft.loft(section.length,24,1,(i,j)=>at(j/24,...section[i]),at(0,0,0,.53),at(1,0,0,.53))
}

export function headphones(p){
  const soft=finish(p,'rubber',0x1d1c1e,.55)
  const graphite=finish(p,'blackMetal',0x22262a,.315)
  const alloy=finish(p,'aluminum',0xc4c1b9,.285)
  for(const s of [-1,1])cup(s,soft,graphite,alloy)
  band(soft)
  soft.build()
  graphite.build()
  alloy.build()
}
