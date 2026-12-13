import { CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'
import { block, box, group, mat } from '../kit.js'
import { pi, sheet } from '../common/forms.js'

// Pattern dimensions in mm, relative to X=2, Z=2. The shoulder side faces
// the runner. Keep the fabric UVs in metres, including around the binding.
const { sin, cos, exp, min, max, hypot } = Math
const bell = x => exp(-x*x)
const vec = (x,y,z) => new Vector3(x,y,z)

function fabric(g,m,name,n,k,point,loop=false) {
  const colors=[]
  const panel=sheet(g,m,n,k,(u,v,i,j)=>{
    const [p,s,t,shade=1]=point(u,v,i,j)
    colors.push(shade,shade,shade)
    return [p.x*.001,p.y*.001,p.z*.001,s*.001,t*.001]
  },1,1,loop)
  panel.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  panel.name=name
  return panel
}

// The lower corners spread out on the floor. Above them, two darts pull
// the fabric up to the shoulder roots and the crown rolls towards the wood.
function face(u,v,far=false) {
  const crown=v**4, heel=(1-v)**5, side=u**6, fullness=sin(pi*v)
  const x=247+6*sin(4*v)+8*crown+u*(137+7*fullness-18*crown)
    +2.8*sin(15*v+u)+1.6*cos(7*u-9*v)
  const y=(14+9*side)*heel+396*v-v**3*(29*u*u+65*side+7*u-5*cos(5*u+1))
    +fullness*(3*sin(5*u+13*v)+2*cos(8*u-6*v))+(far ? 11*crown : 0)
  const dart=bell((u-.75+.46*v)/.11)+.8*bell((u+.91-.57*v)/.14)
  const crush=bell((v-.18-.086*u)/.048)-.63*bell((v-.26-.09*u)/.05)
  const slack=3.2*sin(10*u+11*v)+2.2*cos(19*v-8*u)+1.4*sin(19*u-16*v)
  const folds=(slack+12*crush+10*dart*fullness)*(1-.71*crown)
  const z=far ? 112+10*v-11*side-.72*folds
    : -25+28*v+54*v**3+14*side+8*heel+4*u+folds
  return vec(x,y,z)
}

// From one welt to the other across the side gusset. The two rolled lips
// separate at the zipper, revealing the darker tape and the coil between.
const gusset=[
  [0,0,.68],[.018,3,1.28],[.045,5,.57],[.09,10,1],[.24,16,1.08],
  [.44,19,1],[.52,19,.95],[.55,15,.48],[.59,15,.45],[.605,17,1.84],
  [.635,17,1.84],[.65,15,.45],[.69,15,.48],[.72,19,1],[.86,15,.95],
  [.95,8,1],[.981,4,.65],[1,0,.9]
]

function shell(g,cloth,trim) {
  const n=18, h=18, rim=[]
  for (const far of [false,true]) {
    fabric(g,cloth,far ? 'Soft outer panel' : 'Darted back panel',n,h,(s,v)=>{
      const u=(2*s-1)*(far ? 1 : -1)
      return [face(u,v,far),u*141,v*396,1-.18*u**8-.28*(1-v)**6]
    })
  }
  for(let i=0;i<n;i++) rim.push([2*i/n-1,0])
  for(let j=0;j<h;j++) rim.push([1,j/h])
  for(let i=0;i<n;i++) rim.push([1-2*i/n,1])
  for(let j=0;j<h;j++) rim.push([-1,1-j/h])
  const count=rim.length, edge=rim.map(([u,v])=>face(u,v))
  let length=0
  const rows=rim.map(([u,v],i)=>{
    const a=edge[(i+count-1)%count], b=edge[i], c=edge[(i+1)%count]
    const ab=hypot(b.x-a.x,b.y-a.y), bc=hypot(c.x-b.x,c.y-b.y)
    const out=vec((b.y-a.y)/ab+(c.y-b.y)/bc,(a.x-b.x)/ab+(b.x-c.x)/bc,0).normalize()
    if(i) length+=a.distanceTo(b)
    return {a:b,b:face(u,v,true),out,v,length}
  })
  length+=edge[0].distanceTo(edge.at(-1))
  function band(i,t,r) {
    const {a,b,out,v}=rows[i]
    const wrinkle=3*sin(1.16*i+8*t)+2.1*cos(.66*i-10*t)+1.2*sin(17*t-i)
    const rise=r+sin(pi*t)*(min(1,v*6)*wrinkle+7*v**8)
    const p=a.clone().lerp(b,t).addScaledVector(out,rise)
    p.y=max(0,p.y)
    return p
  }
  fabric(g,trim,'Compressed base, side welts and coil zip',count,gusset.length-1,(_,v,k,j)=>{
    const i=k%count, [t,r,shade]=gusset[j], row=rows[i]
    const zip=j<6 || j>13 ? 1 : min(1,max(0,(row.v-.34)*12))
    const p=band(i,t,19+(r-19)*zip)
    return [p,k===count ? length : row.length,t*row.a.distanceTo(row.b),
      (1+(shade-1)*zip)*(.72+.28*min(1,row.v*7))]
  },true)

  // A gathered side sleeve, open at the top with its elastic doubled back.
  const sleeve=[[1,-3],[2,10],[3,18],[4,14],[5,21],[6,13],[7,17],[8,21],
    [8,20,5],[8,22,10],[8,20,13],[8,16,12],[8,15,6],[7,7],[6,-7]]
  fabric(g,cloth,'Folded side sleeve',14,sleeve.length-1,(u,v,i,j)=>{
    const [level,depth,dy=0]=sleeve[j], s=2*u-1, mid=1-s*s
    const t=.5+.44*s, p=band(count-level,t,18-11*s**4)
    p.x+=4-mid**.57*(depth+4*sin(10*s+.68*level)+2.6*cos(16*s-level))+2*max(0,j-9)*s**8
    p.y+=dy+mid*(4*sin(6*s+.55*level)-8)
    const shade=j>10 ? .38 : j===8 ? .54 : j===9 ? 1.28 : .89
    return [p,u*111,j<8 ? 20*j : 140+6*(j-7),shade]
  })
  return j=>band(count-j,.62,17)
}

// The padded straps have raised, darker bound edges. On the loose tape
// keep the broad face parallel to the floor as its centreline changes course.
const foam=[[0,1,1],[.72,.8,.95],[.76,.81,1.6],[.8,.75,.94],[.84,.58,.54],
  [.93,.74,1.27],[1,0,.8],[.9,-.73,.68],[0,-1,.73],[-.9,-.73,.68],
  [-1,0,.8],[-.93,.74,1.27],[-.84,.58,.54],[-.8,.75,.94],[-.76,.81,1.6],[-.72,.8,.95]]
const tape=[[0,1,1],[.84,.93,1],[1,.62,.63],[1,-.6,.76],[.82,-1,.86],
  [-.82,-1,.86],[-1,-.6,.76],[-1,.62,.63],[-.84,.93,1]]

// Each knot gives [x,y,z, optional twist, width, thickness].
function webbing(g,m,name,knots,width,thickness,axis,steps=2) {
  const curve=new CatmullRomCurve3(knots.map(([x,y,z])=>vec(x,y,z)))
  const section=thickness>8 ? foam : tape
  const n=(knots.length-1)*steps, frames=[]
  let length=0
  // Closely spaced stations turn out a narrow woven keeper on each pad.
  const samples=Array.from({length:n+1},(_,j)=>[j])
  if(section===foam) samples.splice(14,1,[13.72],[13.78,1,.64],[13.84,1.6,1.7],
    [14.16,1.6,1.7],[14.22,1,.64],[14.28])
  for(const [j,rise=0,tint=1] of samples){
    const t=j/n, p=curve.getPoint(t), along=curve.getTangent(t)
    if(j) length+=p.distanceTo(frames.at(-1).p)
    const i=min(knots.length-2,Math.floor(j/steps)), f=j/steps-i
    const lerp=(k,fallback)=>(knots[i][k]??fallback)*(1-f)+(knots[i+1][k]??fallback)*f
    const across=axis ? axis.clone().addScaledVector(along,-axis.dot(along))
      : vec(-along.z,0,along.x)
    across.normalize().applyAxisAngle(along,lerp(3,0))
    const out=across.clone().cross(along)
    frames.push({p,across,out,length,w:lerp(4,width)+rise,h:lerp(5,thickness)+rise,tint})
  }
  const last=frames.length-1
  function sample(i,j) {
    const {p,across,out,length,w,h,tint}=frames[j], [a,b,dye]=section[i%section.length]
    const q=p.clone().addScaledVector(across,a*w/2).addScaledVector(out,b*h/2)
    if(!axis) q.y=max(q.z<-208 ? 15 : 0,q.y)
    return [q,2*width*i/section.length,length,dye*tint]
  }
  fabric(g,m,name,section.length,last,(_,v,i,j)=>sample(i,j),true)
  // Close the cut edge, keeping its normals separate from the woven face.
  if(section===tape) {
    const tip=tape.map((_,i)=>sample(i,last)[0])
    const lower=[tip[6],tip[5],tip[5].clone().lerp(tip[4],.5),tip[4],tip[3]]
    fabric(g,m,'Bound webbing end',4,1,(u,v,i,j)=>
      [j ? lower[i] : tip[(7+i)%tape.length],u*width,v*thickness,.71])
  }
}

function harness(g,trim) {
  const across=vec(1,0,0)
  webbing(g,trim,'Collapsed carry loop',[
    [201,402,87,.1],[205,431,99,.14],[221,442,108,.54],
    [276,449,113,.66],[300,443,111,.32],[305,403,95,0]
  ],20,4,vec(0,0,1),4)

  webbing(g,trim,'Turned shoulder pad',[
    [207,388,66,0,43,6],[199,373,42,.12,52],[188,335,21,.26],
    [166,287,1,.45],[149,226,-14,.4],[150,158,-29,.26],
    [137,113,-43,.43],[127,65,-53,.15,46],[125,42,-66,0,30,7],
    [125,21,-76,0,23,5]
  ],57,13,across,3)
  webbing(g,trim,'Slack shoulder pad',[
    [296,391,69,0,42,6],[310,376,47,-.2,52],[325,330,26,-.34],
    [332,282,6,-.13],[352,227,-10,-.42],[368,170,-43,-.6],
    [389,114,-81,-.52],[399,74,-111,-.72,49],[374,41,-140,-.68,39,10],
    [341,20,-156,-.82,23,5]
  ],56,14,across,3)

  // Floor tape doubles through the two slides. The long end bridges the
  // rolled binding before settling onto the 15 mm pile.
  webbing(g,trim,'Short return at heel',[
    [121,36,-5],[120,16,-40],[125,11,-64],[125,18,-77]
  ],21,3,null)
  webbing(g,trim,'Loose end over rug binding',[
    [125,19,-77],[124,7,-99,.12],[125,1.55,-122],[130,1.5,-156],
    [134,2,-178],[136,9,-196],[138,15.6,-209],[140,16.5,-227],
    [146,16.5,-273],[153,16.5,-309],[154,17.7,-320],[154,18,-323]
  ],21,3,null,3)
  webbing(g,trim,'Folded lower return',[
    [309,45,-3],[280,17,-51,-.31],[236,3,-73,-.08],[202,1.5,-81],
    [181,2,-99],[197,2.6,-124,.1],[258,1.5,-155],[290,4,-175,.12],
    [317,8,-174,.24],[341,17,-156]
  ],20,3,null,3)
  webbing(g,trim,'Crossed adjustment tail',[
    [341,20,-156],[320,8,-132,-.24],[279,1.5,-112],
    [249,2.5,-112],[220,6.5,-123],[197,6.6,-141],[173,2.2,-159],
    [152,5.5,-178,-.08],[141,10.2,-188,-.25],[136,12.6,-193,-.32]
  ],20,3,null,3)
}

function hardware(g,m,zip) {
  for (const [x,y,z,yaw,tilt] of [[125,20,-76,0,-.55],[341,19,-156,.98,-.48]]) {
    const slide=group(g,'Ladder lock',x*.001,y*.001,z*.001,yaw)
    slide.rotation.order='YXZ'
    slide.rotation.x=tilt
    for(const s of [-1,1]) box(slide,m,.013*s,0,0,.004,.006,.025,.0013,1)
    for(const z of [-.01,0,.01]) box(slide,m,0,0,z,.025,.006,.004,.0012,1)
  }
  const p=zip(14)
  box(g,m,(p.x-2)*.001,p.y*.001,p.z*.001,.007,.014,.012,.0018,1)
  webbing(g,m,'Zipper pull',[
    [p.x,p.y+3,p.z],[p.x-8,p.y,p.z],[p.x-10,p.y-14,p.z-3],
    [p.x-13,p.y-31,p.z-9],[p.x-10,p.y-33,p.z-10]
  ],7,2.4,vec(0,0,1))
}

export function dresserBag(parent,id) {
  if(id!=='D') return
  const g=group(parent,'Black bag by dresser · D',2,0,2)
  const cloth=mat('cotton',{color:0x242529,roughness:.73,vertexColors:true})
  const trim=mat('denim',{color:0x1d1e21,roughness:.59,vertexColors:true})
  const zip=shell(g,cloth,trim)
  harness(g,trim)
  hardware(g,trim,zip)
  // Match the solid shell. The empty sleeve and floor straps yield underfoot.
  block(g,.253,.219,.048,.336,.438,.152)
  return g
}
