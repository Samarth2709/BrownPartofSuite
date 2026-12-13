import * as T from 'three'
import { mat, mesh } from '../kit.js'
import { seeded } from '../common/forms.js'
import { L } from '../layout.js'
import { surfaces } from '../materials/surfaces.js'

const [sheetWidth,sheetHeight]=surfaces.veneer
const quarter=Math.PI/2

export function walnutLeaf(panel,w,height,thick,stain,id){
  const base=mat(stain)
  // Start with the nominal stain, before the browser's albedo-map correction.
  const color=new T.Color(base.userData.bakeColor).multiply(new T.Color(.84,.74,.82))
  const finish=mat('walnut',{color:color.getHex(),roughness:base.roughness+.075,vertexColors:true})
  const rand=seeded(997*id.charCodeAt(0))
  const {hinge,swing}=L.doors[id]
  const radius=.0027, end=.0015, x=(w-.007)/2-radius, z=thick/2-radius
  const h=height/2-end, center=.01+height/2
  const pos=[],normal=[],uv=[],colors=[],index=[]

  // The map contains four full-height cuts. Keep each strip inside one cut,
  // varying its start along the grain without modifying the shared maps.
  function stock(i,width,tone){
    const span=sheetWidth/4
    return {u:(i%4)*span+.008+rand()*(span-width-.016),v:rand()*sheetHeight,tone}
  }
  function vertex(x,y,z,nx,ny,nz,u,v,tone,rub=0){
    pos.push(x,y,z)
    normal.push(nx,ny,nz)
    uv.push(u,v)
    colors.push(tone*(1+rub),tone*(1+rub*1.65),tone*(1+rub*2.1))
    return pos.length/3-1
  }
  const caps=[-1,1].map(s=>vertex(0,s*height/2,0,0,s,0,0,0,.9))

  // Sweep a vertical strip between two points of the rounded plan. The small
  // head and foot rolls leave a flat seat for the closer and kick plates.
  function strip(a,b,cut,marks=[]){
    const {u,v,tone}=cut
    const length=Math.hypot(b.x-a.x,b.z-a.z)
    function station(p,d,s,step){
      const angle=step*quarter/2,c=Math.cos(angle),t=Math.sin(angle)
      const X=p.x-end*(1-c)*p.nx,Z=p.z-end*(1-c)*p.nz
      if(step===2){
        const cap=vertex(X,s*height/2,Z,0,s,0,X,-s*Z,.9)
        return {cap,i:vertex(X,s*height/2,Z,0,s,0,u+d,v+s*(h+end*angle),tone)}
      }
      return {i:vertex(X,s*(h+end*t),Z,p.nx*c,s*t,p.nz*c,u+d,v+s*(h+end*angle),tone)}
    }
    const rim=[]
    for(const s of [-1,1]){
      let l=station(a,0,s,0),r=station(b,length,s,0)
      if(s<0)rim.push(l.i,r.i)
      else rim.push(r.i,l.i)
      for(let j=1;j<=2;j++){
        const m=station(a,0,s,j),n=station(b,length,s,j)
        if(s>0)index.push(l.i,r.i,m.i,m.i,r.i,n.i)
        else index.push(m.i,n.i,l.i,l.i,n.i,r.i)
        l=m;r=n
      }
      if(s>0)index.push(caps[1],l.cap,r.cap)
      else index.push(caps[0],r.cap,l.cap)
    }
    cut.u+=length
    if(!marks.length){
      index.push(rim[0],rim[1],rim[2],rim[0],rim[2],rim[3])
      return
    }

    // Partition the veneer around each rub. Only the centre of a nick cuts
    // into the clear finish. The grain runs through it continuously.
    const outline=[[0,-h],[length,-h],[length,h],[0,h]].map(p=>new T.Vector2(...p))
    const holes=[]
    for(const [cx,cy,rx,ry,slope,wear,depth] of marks){
      const dx=cx-a.x*a.nz,dy=cy-center
      const loop=[[1,.12],[.37,.86],[-.43,1],[-1,-.15],[-.23,-.84],[.58,-.63]]
        .map(([i,j])=>new T.Vector2(dx+i*rx,dy+j*ry+i*rx*slope))
      holes.push(loop)
      const at=({x,y},dip=0,rub=0)=>vertex(a.x+a.nz*x,y,a.z-a.nz*dip,0,0,a.nz,u+x,v+y,tone,rub)
      const inside=at({x:dx,y:dy},depth,wear)
      const edge=loop.map(p=>at(p))
      rim.push(...edge)
      for(let i=0;i<edge.length;i++)index.push(inside,edge[i],edge[(i+1)%edge.length])
    }
    for(const tri of T.ShapeUtils.triangulateShape(outline,holes))index.push(...tri.map(i=>rim[i]))
  }

  // Traverse each face left to right as seen from that side, then wrap
  // the solid lipping around both corners with continuous vertical grain.
  for(const s of [-1,1]){
    const frontF=id==='F'&&s===swing, latch=-hinge*s
    const shift=(rand()-.5)*.055
    // At 03:11.5–03:12.5 two lighter strips flank a darker one under the
    // plaque. Use its width to register the joins and the fine scratch.
    const seams=frontF ? [-x,-.27,-.145,-.03,.071,.192,.307,x]
      : [-x,...[-2,-1,0,1,2].map(i=>i*x/3+shift),x]
    const tones=frontF ? [.96,.98,1.06,.96,1.06,.97,1] : null
    const marks=[
      [latch*(x-.012),.82+rand()*.53,.0013,.003+rand()*.004,.3,.29,.00011],
      [latch*(x-.198),.936+rand()*.045,.016,.007,-latch*.29,.085,0]
    ]
    if(frontF)marks.push([.146,1.345,.0052,.0009,.07,.38,.00006])
    const flat=t=>({x:s*t,z:s*thick/2,nx:0,nz:s})
    const start=frontF ? 0 : Math.floor(rand()*4)
    for(let i=0;i<seams.length-1;i++){
      const lo=seams[i],hi=seams[i+1]
      const cut=stock(start+i,hi-lo,tones?.[i]??(.94+rand()*.12))
      strip(flat(lo),flat(hi),cut,marks.filter(([cx,,rx])=>cx-rx>lo&&cx+rx<hi))
    }
    const edge=stock(start+2,2*z+Math.PI*radius,.91)
    let last=flat(x)
    for(let j=1;j<=4;j++){
      const a=j*quarter/4
      const nx=s*Math.sin(a),nz=s*Math.cos(a)
      const p={x:s*x+radius*nx,z:s*z+radius*nz,nx,nz}
      strip(last,p,edge)
      last=p
    }
    for(let j=0;j<=4;j++){
      const a=j*quarter/4
      const nx=s*Math.cos(a),nz=-s*Math.sin(a)
      const p={x:s*x+radius*nx,z:-s*z+radius*nz,nx,nz}
      strip(last,p,edge)
      last=p
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  return mesh(panel,finish,g,0,center)
}
