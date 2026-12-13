import * as T from 'three'
import { box, group, mat, pipe } from '../kit.js'
import { pi, sheet } from '../common/forms.js'

const { sin, cos, exp, max, min, hypot } = Math
const mix = (a,b,t) => a+(b-a)*t
const point = p => new T.Vector3(...p)

// Chair coordinates. The front of the bag looks across the seat towards -X.
// Match the seat bolsters under the flattened base, then lean into the back.
function seat(x,z) {
  const t=(z+.044)/.209, s=x/(.222*(1-.046*t))
  return .4694+.014*s*s*(1-.52*t*t)+.005*t*t-.011*max(0,-t)**4
}

// Both faces use the same cut pattern. The lining side is much flatter
// against the shoulder pads. The top seam falls away under the carry loop.
function face(u,v,back=false) {
  const arch = v**5, toe = (1-v)**6, bend = sin(pi*v)
  const z = -.031+.079*v*v+.01*v
    +u*(.113-.014*v+.006*bend-.005*arch)
    +.026*(1-(1-v)**5)*((1+u)/2)**2
    +.004*sin(9*v+u*3)+.002*sin(23*v-u*4)
  const pleat = .004*sin(11*u+8*v)+.003*sin(6*u-23*v)+.002*cos(19*u-15*v)
  const diagonal = v-.738+.18*u-.032*cos(4*u)
  const pinch = .017*exp(-((diagonal/.044)**2))-.01*exp(-(((diagonal-.075)/.056)**2))
  const drape = back ? .4*pleat : pleat+pinch*(1-u*u)
  const depth = (.061-.012*v+.004*bend)*(1-.32*u**4-.23*(toe+arch))
  const x = .146+.011*bend-.017*u+.009*sin(5*v+u)+drape+(back ? depth : -depth)
  const y = mix(seat(x,z)+.013,.877,v)+.016*toe*u**6
    -arch*(.02*u+.036*u**4+.005*cos(6*u))
    +.003*bend*sin(6*u+14*v)+.004*v*cos(8*u-3*v)
  return [x,y,z]
}

// The zipper runs up one side, over the crown and down the other side.
// Each row spans from the front welt to the back, including the recessed
// tape, raised coil and the two folded lips that cover it.
const section = [
  [0,0,.78],[.008,.002,1.22],[.028,.004,.62],[.056,.007,1],
  [.15,.012,1.08],[.32,.015,1],[.416,.014,.85],[.431,.011,.44],
  [.479,.011,.49],[.485,.013,1.75],[.515,.013,1.75],[.521,.011,.49],
  [.569,.011,.44],[.59,.014,.85],[.74,.015,1.03],[.906,.01,1],
  [.978,.004,.67],[1,0,.92]
]

// Follow each straight segment of the underlying mesh, including the
// kinks in the pocket binding. Sink each trough just below the cloth.
function stitch(g,name,path,width,rise) {
  const samples=[], colors=[]
  let length=0
  for (let i=1;i<path.length;i++) {
    const [a,na]=path[i-1], [b,nb]=path[i], span=a.distanceTo(b)
    const steps=2*max(1,Math.round(span/.0043))
    for (let j=0;j<steps;j++) {
      const t=j/steps
      const p=a.clone().lerp(b,t).addScaledVector(na.clone().lerp(nb,t),j%2 ? rise : -.00016)
      samples.push([p,length+t*span,j%2 ? 1.24 : .35])
    }
    length+=span
  }
  samples.push([path.at(-1)[0],length,.35])
  const thread=mat('plastic',{color:0x3c3e41,roughness:.48,vertexColors:true})
  const line=sheet(g,thread,samples.length-1,1,(u,v,i)=>{
    const [p,s,tone]=samples[i]
    colors.push(tone,tone,tone)
    return [...p.clone().addScaledVector(width,v-.5),s,v*width.length()]
  })
  line.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  line.name=name
}

function shell(g,cloth,twill) {
  const n=20, h=20
  const rows=[]
  for (let j=0;j<h;j++) rows.push([-1,j/h])
  for (let i=0;i<n;i++) rows.push([2*i/n-1,1])
  for (let j=h;j>0;j--) rows.push([1,j/h])
  for (let i=n;i>0;i--) rows.push([2*i/n-1,0])
  for (const back of [false,true]) {
    const panel=sheet(g,cloth,n,h,(a,v)=>{
      const u=(back ? -1 : 1)*(2*a-1)
      return [...face(u,v,back),.12*u,.4*v]
    })
    panel.name=back ? 'Padded back panel' : 'Creased nylon shell'
  }
  const total=rows.length, edge=rows.map(([u,v])=>face(u,v))
  let len=0
  const stations=rows.map(([u,v],i)=>{
    const a=edge[(i+total-1)%total], b=edge[i], c=edge[(i+1)%total]
    const before=hypot(b[1]-a[1],b[2]-a[2]), after=hypot(c[1]-b[1],c[2]-b[2])
    const dy=(b[2]-a[2])/before+(c[2]-b[2])/after
    const dz=(a[1]-b[1])/before+(b[1]-c[1])/after
    const mag=hypot(dy,dz)
    if (i) len+=hypot(...b.map((x,j)=>x-a[j]))
    return {front:b,back:face(u,v,true),ny:dy/mag,nz:dz/mag,v,len}
  })
  len+=point(edge[0]).distanceTo(point(edge.at(-1)))
  function band(i,t,r) {
    const {front,back,ny,nz,v}=stations[i%total]
    const squash=sin(pi*t)*min(1,8*v)
    const fold=.0028*sin(i*1.34+4*t)+.0017*cos(i*.69-8*t)
    const d=r+squash*fold
    const x=mix(front[0],back[0],t)+.002*squash*sin(i*.72)
    const z=front[2]+nz*d
    const y=max(seat(x,z)+.0003,mix(front[1],back[1],t)+ny*d)
    return [x,y,z]
  }
  const colors=[]
  const side=sheet(g,twill,total,section.length-1,(a,b,i,j)=>{
    const [t,r,tone]=section[j], st=stations[i%total]
    const zip=min(1,max(0,(st.v-.4)*14))
    const tape=j>=6 && j<=13, shade=tape ? mix(1,tone,zip) : tone
    colors.push(shade,shade,shade)
    return [...band(i,t,tape ? mix(.015,r,zip) : r),i===total ? len : st.len,t*.104]
  },1,1,true)
  side.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  side.name='Bound seams and inset coil zipper'
  const coil=[]
  for (let i=9;i<=51;i++) {
    const {ny,nz}=stations[i]
    coil.push([point(band(i,.5,.013)),new T.Vector3(0,ny,nz)])
  }
  stitch(g,'Zipper teeth',coil,new T.Vector3(.0027,0,0),.00068)
  return band
}

// The front pouch is caught in the side seams. Two folded shelves run
// obliquely across it with a deeper V-shaped crease between them.
function pocket(g,coated,trim) {
  const profile = [
    [0,0],[.026,.014],[.06,.027],[.14,.041],[.196,.045],
    [.213,.038],[.23,.021],[.257,.032],[.315,.041],[.383,.05],
    [.442,.045],[.48,.024],[.50,.019],[.517,.028],[.58,.043],
    [.66,.053],[.71,.047],[.81,.032],[.88,.044],[.945,.047],
    [.967,.042],[.979,.045],[.996,.046],[1,.042],[.993,.037],
    [.966,.036],[.928,.035],[.84,.023],[.76,.004]
  ]
  const n=24, colors=[], lip=[], hem=[]
  const pouch=sheet(g,coated,n,profile.length-1,(a,b,i,j)=>{
    const [height,relief]=profile[j], s=j<19 ? height : .945, u=2*a-1, mid=1-u*u
    const t=s+.086*sin(2*pi*s)*u+.032*sin(pi*s)*cos(5*u+4*s)
    const v=.023+.658*t-(.067*u*u+.025*u+.029*cos(5*u-1))*s*s+.035*(1-s)**3*u**4
    const w=.86-.087*s-.044*s**5-.082*(1-s)**6
    const p=face(w*u-.025+.067*s,v)
    const pucker=.006*cos(13*u+7*t)+.004*sin(7*u-11*t)+.0027*sin(23*u-10*t)
    const dart=.027*exp(-(((u-.33+.72*(1-t))/.14)**2))*sin(pi*s)**2
    const tension=mid**.48
    p[0]-=tension*(max(.008,relief+min(1,s*8)*pucker-dart))-.004
    if (!j || j===profile.length-1) p[0]+=.01
    p[1]+=.26*(height-s)
    p[2]+=.003*mid*sin(15*s+4*u)
    if (j===19 && i && i<n) hem.push([point(p),new T.Vector3(-1,0,0)])
    if (j===22) lip.push(p)
    const tone=(j>24 ? .28 : j===20 || j===12 || j===6 ? .58 : 1)*(1-.37*u**8)
    colors.push(tone,tone,tone)
    return [...p,a*.201,.272*height+(j>23 ? .272*(1-height)*2 : 0)]
  })
  pouch.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  pouch.name='Crushed coated front pocket and folded lining'
  pipe(g,trim,lip,.00165,n,5).name='Rolled pocket binding'
  stitch(g,'Pocket topstitching',hem,new T.Vector3(0,.00075,0),.00046)
}

function sleeve(g,band,twill) {
  // Elasticated bottle sleeve caught under the lower zipper stop.
  const rows=[[1,-.003],[2,.016],[3,.021],[4,.016],[5,.024],[6,.019],
    [7,.018],[8,.022],[8,.023,.005],[8,.021,.009],[8,.017,.009],
    [8,.016,.004],[7,.012],[6,-.005]]
  const colors=[]
  const sock=sheet(g,twill,12,rows.length-1,(a,b,i,j)=>{
    const [k,out,dy=0]=rows[j], t=1-2*a, mid=1-t*t
    const p=band(k,.5+.414*t,.012-.009*t**6)
    p[1]+=dy+.006*sin(t*4+j*.28)*mid-.009*mid
    p[2]+=.004+max(0,j-9)*.001-mid**.62*(out+.004*sin(t*11+j*.54)+.002*cos(5*t-j))
    const tone=j>=11 ? .27 : j===7 ? .6 : j===9 ? 1.42 : 1
    colors.push(tone,tone,tone)
    return [...p,a*.089,j<8 ? j*.018 : .126+.005*(j-7)]
  })
  sock.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  sock.name='Gathered side pocket'
}

// Sweep a gently crowned webbing section. Hold the wide axis across the
// strap as it curls around the edge of the seat or over the top seam.
function strap(g,m,name,knots,width,thick,n,axis,twist) {
  const path=new T.CatmullRomCurve3(knots.map(point))
  const length=path.getLength()
  const cross=[[0,1],[.89,.8],[1,0],[.89,-.8],[0,-1],[-.89,-.8],[-1,0],[-.89,.8]]
  const frames=Array.from({length:n+1},(_,i)=>{
    const v=i/n, tangent=path.getTangentAt(v)
    const across=point(axis)
    across.addScaledVector(tangent,-across.dot(tangent)).normalize()
    across.applyAxisAngle(tangent,twist*sin(pi*v))
    return {p:path.getPointAt(v),across,out:across.clone().cross(tangent)}
  })
  sheet(g,m,cross.length,n,(u,v,i,j)=>{
    const [a,b]=cross[i%cross.length], {p,across,out}=frames[j]
    const w=width*(thick>.008 ? 1-.37*v**4 : 1)
    const pos=p.clone().addScaledVector(across,.5*w*a).addScaledVector(out,.5*thick*b)
    return [...pos,u*2*width,v*length]
  },1,1,true).name=name
}

function harness(g,trim) {
  strap(g,trim,'Folded grab handle',[
    [.161,.875,.012],[.173,.911,.026],[.166,.919,.039],[.153,.92,.065],
    [.15,.913,.084],[.142,.876,.099]
  ],.024,.005,16,[1,0,0],.55)
  const foam=mat('wool',{color:0x1e2023,roughness:.89})
  for (const s of [-1,1]) {
    const z=s<0 ? -.126 : .069, x=s<0 ? .273 : .254
    strap(g,foam,'Contoured shoulder pad',[
      [.168,.845,.036+.047*s],[.215,.827,.027+.059*s],
      [x-.005,.766,.009+.078*s],[x+.016,.706,-.004+.088*s],
      [x+.01,.651,z],[x,.595,z]
    ],.058,.013,18,[0,0,1],.24*s)
    strap(g,trim,'Adjustable lower webbing',[
      [.181,.52,z-.012*s],[.219,.514,z-.005*s],[x-.016,.53,z],
      [x-.005,.562,z],[x,.597,z]
    ],.024,.003,10,[0,0,1],-.31*s)
    // A sliding bar on the ladder lock captures the return of the tape.
    for (const side of [-1,1]) {
      box(g,'black',x,.584,z+.016*side,.008,.036,.005,.0014,1)
    }
    for (const y of [.568,.582,.6]) {
      box(g,'black',x,y,z,.009,.005,.029,.0014,1)
    }
    const drop=s<0 ? .422 : .475
    strap(g,trim,'Loose strap end',[
      [x-.003,.582,z],[x+.006,.579,z],[x+.009,.55,z],
      [x+.001,.506,z-.008*s],[x-.009,drop,z-.02*s]
    ],.024,.0026,13,[0,0,1],.46*s)
    box(g,trim,x-.009,drop,z-.02*s,.004,.009,.024,.001,1)
  }
}

function slider(g,band) {
  const at=i=>point(band(i,.5,.013))
  const alloy=mat('steel',{color:0x68696b,metalness:.72,roughness:.39})
  const cord=mat('cotton',{color:0x313237,roughness:.65})
  for (const i of [16,17]) {
    const up=at(i+1).sub(at(i-1)).normalize()
    const across=point(band(i,0,0)).sub(point(band(i,1,0))).normalize()
    const out=across.clone().cross(up).normalize()
    const pull=group(g,'Zipper slider and cord',...at(i))
    pull.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(out),up,out))
    box(pull,alloy,0,0,.002,.011,.014,.005,.0013,1)
    pipe(pull,alloy,[[0,.005,.004],[0,.002,.008],[0,-.004,.008],[0,-.005,.004]],.0014,6,5)
    const dx=i===16 ? -.014 : .018
    pipe(pull,cord,[[dx+.002,-.045,.024],[.006,-.009,.012],[.004,-.003,.007],
      [0,-.002,.006],[-.004,-.003,.007],[-.006,-.009,.012],[dx-.002,-.045,.024]],.0014,20,5)
    box(pull,'rubber',dx,-.046,.024,.009,.015,.005,.0018,1).rotation.z=dx*19
  }
}

export function backpack(parent,id) {
  if (id!=='D') return
  const chair=parent.getObjectByName('Desk chair D')
  const g=chair ? group(chair,'Black backpack') : group(parent,'Black backpack',3.391,0,1.276,.33)
  const cloth=mat('cotton',{color:0x1d1e21,roughness:.76,normalScale:new T.Vector2(.34,.34)})
  const twill=mat('denim',{color:0x1a1b1e,roughness:.61,vertexColors:true,normalScale:new T.Vector2(.4,.4)})
  const coated=mat('cotton',{color:0x202125,roughness:.4,vertexColors:true,normalScale:new T.Vector2(.19,.19)})
  const trim=mat('denim',{color:0x222327,roughness:.68,normalScale:new T.Vector2(.55,.55)})
  const band=shell(g,cloth,twill)
  pocket(g,coated,trim)
  sleeve(g,band,twill)
  harness(g,trim)
  slider(g,band)
  return g
}
