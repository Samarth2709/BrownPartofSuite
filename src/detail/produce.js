import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {seeded, sheet, tau} from '../common/forms.js'

const {cos, sin, min, max, hypot, exp} = Math

// Millimetres in the sack's frame. The same flattened ellipsoids guide the
// peel and hold the net off it. X, Z, equatorial and polar radii, tilt, tint.
const fruit = [
  [-44, 31, 43, 40, -.56, 0xc17034],
  [ 43, 36, 43.5, 41, .83, 0xae5726],
  [  3,-43, 42, 38, .38, 0xc96328]
]

// A small periodic tile of pores with a raised rim around each depression.
let peel
function rind() {
  if (peel) return peel
  const n=128, random=seeded(77100), height=new Float32Array(n*n)
  const at=(x,y)=>(x&127)+((y&127)<<7)
  for (let k=0;k<840;k++) {
    const x=n*random(), y=n*random(), r=.7+random()*1.25
    for (let j=Math.floor(y)-3;j<=y+3;j++) for (let i=Math.floor(x)-3;i<=x+3;i++) {
      const d=((i-x)**2+(j-y)**2)/(r*r)
      height[at(i,j)]+=(d-.7)*exp(-2*d)
    }
  }
  const data=new Uint8ClampedArray(n*n*4)
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const x=height[at(i-1,j)]-height[at(i+1,j)]
    const y=height[at(i,j-1)]-height[at(i,j+1)]
    const f=127/hypot(x,y,3)
    data.set([128+x*f,128+y*f,128+3*f,255],4*at(i,j))
  }
  const normalMap=new T.DataTexture(new Uint8Array(data.buffer),n,n)
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping
  normalMap.magFilter=T.LinearFilter
  normalMap.minFilter=T.LinearMipmapLinearFilter
  normalMap.generateMipmaps=true
  normalMap.needsUpdate=true
  peel=mat(0xffffff,{vertexColors:true,normalMap,roughness:.51})
  return peel
}

function citrus(p,[x,z,r,h,tilt,tint],k) {
  // Tighter rings at the stem let the lobed calyx sit in the socket as
  // part of the surface, even where the mesh is pulled over the shoulder.
  const angles=[0,.037,.067,.124,.215,.37,.58,.82,1.06,1.31,1.57,1.84,2.1,2.37,2.62,2.86,3.04,Math.PI]
  const n=22, last=angles.length-1, g=new T.SphereGeometry(1,n,last)
  const {position,uv}=g.attributes, colors=[], pt=new T.Vector3()
  const turn=new T.Euler(tilt,.6+k*2.2,.29-.26*k)
  for (let j=0;j<=last;j++) for (let i=0;i<=n;i++) {
    const a=tau*i/n, fold=cos(5*a+k), t=angles[j]*(j===3 ? 1+.31*fold : 1)
    const width=sin(t)*(.992+.006*sin(3*a+2*t)+.002*fold)
    const dip=exp(-33*t*t), rise=exp(-52*(Math.PI-t)**2)
    const y=cos(t)-dip*(.119+.013*fold*sin(t)*5)+rise*.073+(j<2 ? .044 : 0)
    pt.set(width*sin(a),y,width*cos(a)).applyEuler(turn)
    const l=j*(n+1)+i
    position.setXYZ(l,pt.x*r*.001,max(.0004,(h*(1+pt.y)-.45)*.001),pt.z*r*.001)
    uv.setXY(l,i/n*4+k*.31,2-t/Math.PI*2)
    const c=new T.Color(j<2 ? 0x997440 : j<4 ? 0x736427 : tint)
    c.multiplyScalar(1+.045*sin(4*t+a*2)*width-.25*dip-.14*rise)
    c.g*=1+.115*cos(2*a+t+k)*width+.12*pt.y
    colors.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const normal=g.attributes.normal
  for (let j=0;j<=last;j++) {
    const l=j*(n+1), pole=j===0 || j===last
    pt.set(0,0,0)
    for (let i=0;i<=n;i+=pole?1:n) pt.add(new T.Vector3().fromBufferAttribute(normal,l+i))
    pt.normalize()
    for (let i=0;i<=n;i+=pole?1:n) normal.setXYZ(l+i,pt.x,pt.y,pt.z)
  }
  mesh(p,rind(),g,x*.001,0,z*.001).name='Dimpled citrus'
}

const ends=[[-104,16,23],[102,12,32]]
const around=28, rows=40
const node=(i,j)=>j*around+(i+around)%around

// Each ring is offset half a stitch. Relax the four diagonal pulls at
// every junction, keeping both crimps fixed and projecting onto the fruit
// and worktop after every pass. The gaps between the fruit can draw in.
function tension() {
  const knots=[], near=[]
  const [left,right]=ends
  for (let j=0;j<=rows;j++) for (let i=0;i<around;i++) {
    const t=j/rows, a=tau*(i+(j%2)*.5)/around+.32*t-.18*sin(t*6)
    const s=sin(t*Math.PI)**.52
    const x=left[0]+(right[0]-left[0])*t
    const y=(1-s)*(left[1]*(1-t)+right[1]*t)+s*41+(2.5+49*s)*sin(a)
    const z=(1-s)*(left[2]*(1-t)+right[2]*t)+(4+94*s)*cos(a)
    knots.push(new T.Vector3(x,max(.1,y),z))
    const b=i+j%2
    near.push([node(b-1,j-1),node(b,j-1),node(b-1,j+1),node(b,j+1)])
  }
  const avg=new T.Vector3()
  for (let pass=0;pass<88;pass++) for (let j=1;j<rows;j++) for (let i=0;i<around;i++) {
    const l=node(i,j), q=knots[l], [a,b,c,d]=near[l]
    avg.addVectors(knots[a],knots[b]).add(knots[c]).add(knots[d]).multiplyScalar(.25)
    q.lerp(avg,.72)
    for (const [x,z,r,h] of fruit) {
      const dx=q.x-x, dy=q.y-h+.45, dz=q.z-z
      const d=(dx*dx+dz*dz)/(r+1.15)**2+dy*dy/(h+1.15)**2
      if (d<1) {
        const f=1/Math.sqrt(d)-1
        q.x+=dx*f
        q.y+=dy*f
        q.z+=dz*f
      }
    }
    q.y=max(.1,q.y)
  }
  // The excess sleeve does not shrink tight over each piece. Its doubled
  // ridge stands above the contents in the reverse angle at 1:39. Lift
  // only the upper knots, leaving the bearing surface and crimps fixed.
  for(const q of knots){
    const free=T.MathUtils.smoothstep(q.y,34,66)
    const along=exp(-((q.x/77)**4)),fold=q.z-8-.18*q.x-4.5*sin(q.x*.042)
    const height=39*exp(-((fold/21)**2)) + 14*exp(-(((fold-34)/18)**2))
    q.y+=free*along*(height+4.4+2.8*cos(.125*q.x+q.z*.066))
  }
  return knots
}

// Fused plastic diamond net. Four corners per junction are shared by the
// four flat strands, leaving genuine holes and no overlapping crossovers.
function net(p) {
  const knots=tension(), pos=[], uv=[], index=[]
  const dx=new T.Vector3(), da=new T.Vector3()
  for (let j=0;j<=rows;j++) for (let i=0;i<around;i++) {
    const l=node(i,j), q=knots[l], a=4*l, b=i+j%2
    const prev=max(0,j-1), next=min(rows,j+1)
    dx.subVectors(knots[node(i,next)],knots[node(i,prev)]).normalize()
    da.subVectors(knots[node(i+1,j)],knots[node(i-1,j)])
    const w=min(.84,.088*da.length())
    da.normalize()
    if (!j || j===rows) dx.set(1,0,0)
    for (const [v,k] of [[dx,-1],[da,-1],[dx,1],[da,1]]) {
      const x=q.x+k*w*v.x+(!j ? w : j===rows ? -w : 0)
      pos.push(.001*x,.001*max(.045,q.y+k*w*v.y),.001*(q.z+k*w*v.z))
      uv.push(.001*x,.001*(i*12+(j%2)*6+(v===da ? w*k : 0)))
    }
    index.push(a,a+1,a+2,a,a+2,a+3)
    if (j===rows) continue
    const m=4*node(b-1,j+1), n=4*node(b,j+1)
    index.push(a+1,m,m+3,a+1,m+3,a+2, a+2,n+1,n,a+2,n,a+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  mesh(p,mat(0xde4815,{side:T.DoubleSide,roughness:.39}),g).name='Open diamond net'
}

function gather(p,[x,y,z]) {
  const side=Math.sign(x)
  // Rolled metal ferrule and the pleated cut edge of the sleeve. The loose
  // mesh folds down against the quartz under the paper, clear of the clip.
  const rim=[[0,.05],[0,.92],[.5,1],[4.5,1],[5,.92],[5,.05]]
  sheet(p,'aluminum',12,rim.length-1,(u,v,i,j)=>{
    const a=-side*tau*u, [s,r]=rim[j]
    return [(x+s*side)*.001,(y+3.2*r*sin(a))*.001,(z+4.9*r*cos(a))*.001]
  },.026,.013,true).name='Crimp'
  const pleat=[[5,y,2.5,4],[7,y-3,2.9,5],[13,4,2.1,8],[16,1.3,1.2,13],[21,1.65,1,15]]
  const hem=sheet(p,mat(0xe97b19,{side:T.DoubleSide,roughness:.48}),16,4,(u,v,i,j)=>{
    const [s,h,b,d]=pleat[j], a=-side*tau*u
    const crease=v*(.67*cos(5*a+v)+.29*sin(3*a))*sin(a)**2
    return [(x+side*(s+v*1.15*crease))*.001,(h+b*sin(a)+.33*crease)*.001,
      (z+d*cos(a)+v*v*3+.21*crease)*.001]
  },.048,.024,true)
  hem.name='Tucked net hem'
  // The flattened tail makes a sharp return at the two edges. Give the
  // fold the same weight on both faces regardless of triangle area.
  const normals=hem.geometry.attributes.normal
  for (let j=0;j<=4;j++) for (const i of [0,8,16]) {
    const l=max(j-1,0), r=min(j+1,4), s=i===8?-1:1
    const slope=(pleat[r][3]-pleat[l][3]+s*3*(r*r-l*l)/16)/(pleat[r][0]-pleat[l][0])
    const f=1/hypot(1,slope)
    normals.setXYZ(j*17+i,-side*slope*f,0,s*f)
  }
}

function label(p) {
  // From the loose brown end along the counter to the fold over the
  // crimp, then up the pale reverse. The card narrows into the fastener.
  const path=[[-167,1.6,37],[-165,.45,40],[-161,.36,40],[-144,.36,40],
    [-135,1.25,39],[-125,6.4,36],[-114,16.6,34],[-109,19.56,33],
    [-107.5,19.56,33],[-106,19.56,33],[-105,20.9,33],[-105.7,29,33],[-111,65,34],[-115,70,32]]
  const n=6, last=path.length-1, pos=[], tex=[], rgb=[], idx=[]
  const ivory=new T.Color(0xf2ecdc), umber=new T.Color(0x52312c)
  function edge(a,b,c,d) {
    const l=pos.length/3
    for (const i of [a,b,c,d]) {
      pos.push(pos[3*i],pos[3*i+1],pos[3*i+2])
      tex.push(tex[2*i],tex[2*i+1])
      rgb.push(...ivory)
    }
    idx.push(l,l+1,l+2,l+2,l+1,l+3)
  }
  let prev=0
  for (let j=0;j<=last;j++) {
    const [x,y,r]=path[j], a=path[max(0,j-1)], b=path[min(j+1,last)]
    const h=b[1]-a[1], w=b[0]-a[0], d=.36/hypot(h,w)
    const off=pos.length/3
    for (let i=0;i<=n;i++) {
      const s=i*2/n-1, curl=max(0,j-9)*s*s, z=23+r*s
      for (const back of [0,1]) {
        pos.push((x+d*h*back+curl)*.001,(y-d*w*back+.4*curl)*.001,z*.001)
        tex.push(z*.001,(x+y+185)*.001)
        rgb.push(...(back || j>=7 ? ivory : umber))
      }
    }
    for (let i=0;i<n;i++) {
      const c=off+i*2, l=prev+i*2
      if (j) idx.push(l,l+2,c,c,l+2,c+2, l+1,c+1,l+3,l+3,c+1,c+3)
      if (!j) edge(c,c+1,c+2,c+3)
      if (j===last) edge(c,c+2,c+1,c+3)
    }
    if (j) {
      const l=prev+2*n, c=off+2*n
      edge(prev,off,prev+1,off+1)
      edge(l,l+1,c,c+1)
    }
    prev=off
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(p,mat('paper',{color:0xffffff,vertexColors:true,roughness:.48}),g).name='Folded produce tag'
  // Small unlettered bands of cream ink on the flat of the card.
  for (const [x,z,w,h] of [[-158,37,4,14],[-158,12,3,10],[-154,24,1,32],
    [-151,21,1,21],[-149,24,1,27],[-146,23,2,44]]) {
    sheet(p,'paper',1,1,(u,v)=>[(x+(v-.5)*w)*.001,.00044,(z+(u-.5)*h)*.001],
      .001*h,.001*w)
  }
}

export function produce(top) {
  const p=group(top,'Orange mesh produce sack',.387,0,.177,-.836)
  fruit.forEach((f,k)=>citrus(p,f,k))
  net(p)
  for (const end of ends) gather(p,end)
  label(p)
  return p
}
