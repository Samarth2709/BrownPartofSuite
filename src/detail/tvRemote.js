import * as T from 'three'
import { group, mat, mesh, uv } from '../kit.js'
import { seeded, tau } from '../common/forms.js'

// Millimetres on the mould. The transmitter is at -Z. Keep the lettering on
// the actual key surfaces so it follows the bevels and filters at room scale.
const deck = 18.4
const { abs, cos, sin, min, max, hypot } = Math

function surface() {
  const positions = [], normals = [], colors = [], uvs = [], indices = []
  function point(x,y,z,n,shade=1) {
    positions.push(x*.001,y*.001,z*.001)
    normals.push(...n)
    colors.push(shade,shade,shade)
    uvs.push(x*.001,-z*.001)
    return positions.length/3-1
  }
  function quad(a,b,c,d) {
    indices.push(a,b,d, b,c,d)
  }
  function geometry() {
    const g = new T.BufferGeometry()
    for (const [name,data,size] of [['position',positions,3],['normal',normals,3],
      ['color',colors,3],['uv',uvs,2]]) g.setAttribute(name,new T.Float32BufferAttribute(data,size))
    g.setIndex(indices)
    return g
  }
  return { point, quad, geometry }
}

// Longitudinal stations [Z, half width, sole, crown]. Two flats bear on
// the table, separated by the shallow hollow under the hand grip.
const stations = [
  [-108,15.8,6.4,14.9],[-107.4,18.3,4.4,16.6],[-105.5,20.7,2.8,17.8],
  [-102,22,1.8,18.2],[-97.6,22.25,1.28,18.32],[-97.2,22.05,1.25,18.06],
  [-96.8,22.25,1.18,deck],[-84,22.45,0,deck],[-70,22.5,0,deck],
  [-48,22.32,.8,deck],[-15,22,1.82,deck],[14,21.9,1.72,deck],
  [43,22.2,.69,deck],[65,22.62,0,deck],[84,22.75,0,deck],
  [97,22.64,1.05,deck],[101,22.35,1.9,deck],[104,21.2,3,18.21],
  [106.3,19.05,4.3,17.62],[107.6,16.5,5.8,16.38],[108,14,7.35,14.8]
]

function housing(body,lens,face) {
  const rows = stations.map(([z,w,low,top]) => {
    const height = top-low
    const seam = low+.535*height
    // A narrow stepped parting line between satin top and rounded back.
    // Values in the third column are local tint, including rubbed shoulders.
    const half = [
      [w-3.15,top,1],[w-1.42,top-.037*height,1.27],[w-.38,top-.108*height,1.48],
      [w,top-.21*height,1.12],[w,seam+.51,.93],[w-.22,seam+.18,.67],
      [w-.59,seam+.1,.24],[w-.59,seam-.22,.21],[w-.23,seam-.34,.7],
      [w-.18,seam-.59,.88],[w-.7,low+.295*height,.79],
      [w-2.7,low+.123*height,.82],[w-5.4,low+.035*height,.88],[w-9,low,.87]
    ]
    return [...half,...half.slice().reverse().map(([x,y,s])=>[-x,y,s])]
      .map(([x,y,s])=>({p:new T.Vector3(x,y,z),s}))
  })
  const n=rows[0].length
  const tangent=(a,b,c)=>b.clone().sub(a).normalize().add(c.clone().sub(b).normalize())
  // Angle bisectors keep the tightening end radii independent of the long
  // flat spans. Cut the end faces separately for a crisp rim highlight.
  const bands = new Map()
  for (const part of [body,lens,face]) bands.set(part,new Map())
  function corner(part,j,i) {
    const v=rows[j][i], ids=bands.get(part)
    if (!ids.has(v)) {
      const across=tangent(rows[j][(i+n-1)%n].p,v.p,rows[j][(i+1)%n].p)
      const along=tangent(rows[max(0,j-1)][i].p,v.p,rows[min(rows.length-1,j+1)][i].p)
      const normal=along.cross(across).normalize()
      ids.set(v,part.point(...v.p,normal,part===lens?1:v.s))
    }
    return ids.get(v)
  }
  for (let j=0;j<rows.length-1;j++) for (let i=0;i<n;i++) {
    const k=(i+1)%n
    const part=j<5?lens:k===0 && j>=6 && j<16?face:body
    part.quad(corner(part,j,i),corner(part,j+1,i),corner(part,j+1,k),corner(part,j,k))
  }
  for (const front of [false,true]) {
    const part=front?lens:body
    const ids=(front?rows[0]:rows.at(-1)).map(v=>part.point(...v.p,[0,0,front?-1:1],v.s))
    if (!front) ids.reverse()
    for(let i=0;i<n/2-1;i++) part.quad(ids[i],ids[i+1],ids[n-2-i],ids[n-1-i])
  }
}

// Small stencil set for the pad print. Each digit encodes a three-dot row.
const marks = {
  0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'74757',7:'71122',
  8:'75757',9:'75717',A:'25755',B:'65656',C:'74447',D:'65556',E:'74647',
  F:'74644',G:'74557',H:'55755',I:'72227',K:'55655',L:'44447',M:'57755',
  N:'57775',O:'25552',P:'75744',R:'65655',S:'74717',T:'72222',U:'55557',
  V:'55552',X:'55255',Y:'55222',Z:'71247','-':'00700','+':'02720',
  '<':'12421',' ':'00000'
}
const chalk=0xe8e6df, ink=0x252936, keyGray=0x3c3d40

function printing() {
  const scale=5, w=48*scale, h=220*scale
  const data=new Uint8Array(w*h*4), rand=seeded(23058)
  // The first row of a DataTexture is V=0, the heel of the handset.
  function paint(x,z,width,depth,fn) {
    const left=max(0,Math.round(w/2+(x-width/2)*scale))
    const right=min(w,Math.round(w/2+(x+width/2)*scale))
    const top=max(0,Math.round(h/2-(z+depth/2)*scale))
    const bottom=min(h,Math.round(h/2-(z-depth/2)*scale))
    for (let j=top;j<bottom;j++) for(let i=left;i<right;i++) {
      const u=(i+.5-w/2)/scale-x, v=(h/2-j-.5)/scale-z
      const color=typeof fn==='number'?fn:fn(u,v)
      if (color==null) continue
      const k=4*(j*w+i), grain=(rand()-.5)*7
      data[k]=(color>>16)+grain
      data[k+1]=(color>>8&255)+grain
      data[k+2]=(color&255)+grain
      data[k+3]=255
    }
  }
  paint(0,0,48,220,(x,z)=>{
    const edge=max(0,abs(x)-16)
    const rub=sin(z*.19+x*.07)+sin(z*.51-x*.52)
    return 0x272829+Math.round(edge*(1.1+rub*.5)+rub)*0x010101
  })
  // Worn corners, fine interrupted scuffs near the battery end.
  for (let i=0;i<42;i++) {
    const x=(i%2?1:-1)*(16+rand()*3), z=rand()*186-92
    const slope=rand()*.6-.3
    paint(x,z,2,1+rand()*6,(u,v)=>abs(u-v*slope)<.11 && rand()>.32?0x444446:null)
  }
  function label(text,x,z,size,color=chalk) {
    for (let i=0;i<text.length;i++) {
      const glyph=marks[text[i]]
      for(let r=0;r<5;r++) for(let c=0;c<3;c++) {
        if (glyph[r] & (4>>c)) paint(x+(4*i+c+1-2*text.length)*size,
          z+(r-2)*size,size,size,color)
      }
    }
  }
  function arrow(x,z,angle,r,color=chalk) {
    paint(x,z,r*2.5,r*2.5,(u,v)=>{
      const right=u*cos(angle)+v*sin(angle), up=u*sin(angle)-v*cos(angle)
      if (up>-.76*r && up<r-abs(right)*1.5) return color
    })
  }
  function well(x,z,width,depth,r,color) {
    paint(x,z,width+1.8,depth+1.8,(u,v)=>{
      const a=abs(u)-width/2+r,b=abs(v)-depth/2+r
      const d=hypot(max(0,a),max(0,b))+min(max(a,b),0)-r
      if (d<-.18) return color
      if (d<.48) return 0x101114
      if (d<.72) return v<0?0x191b1f:0x444447
    })
  }
  function finish() {
    const map = new T.DataTexture(data,w,h)
    map.name='Remote · pad print and rubbed key wells'
    map.colorSpace=T.SRGBColorSpace
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.anisotropy=4
    map.repeat.set(1/.048,1/.220)
    map.offset.set(.5,.5)
    map.needsUpdate=true
    return map
  }
  return {paint,label,arrow,well,finish}
}

function keypad(keys,print) {
  const {paint,label,arrow,well}=print
  // Roll the outer lip of each silicone key into the crown. The longer
  // channel and volume bars have a saddle with raised ends for the thumb.
  function button(x,z,w,d,r,color=keyGray,height=1.9,rocker=false) {
    well(x,z,w,d,r,color)
    const half=[]
    function arc(a,ox,oz) {
      half.push([ox+r*sin(a),oz+r*cos(a),sin(a),cos(a)])
    }
    if (w===2*r && d===2*r) {
      for (let i=0;i<8;i++) arc((i+.5)*tau/16,0,0)
    } else {
      for(let i=0;i<3;i++) arc(i*tau/8,w/2-r,d/2-r)
      if (rocker) for(const v of [.2,0,-.2]) half.push([w/2,d*v,1,0])
      for(let i=2;i<=4;i++) arc(i*tau/8,w/2-r,r-d/2)
    }
    const loop=[...half,...half.slice().reverse().map(([u,v,a,b])=>[-u,v,-a,b])]
    let last
    for (const [inset,h,angle,shade] of [[0,-.06,90,.38],[.12,height-.62,69,.79],[.79,height,0,1]]) {
      const side=sin(angle*tau/360)
      const ring=loop.map(([u,v,a,b])=>{
        const dz=v-inset*b, bow=rocker && h>0?4.4/(d*d):0
        const n=new T.Vector3(side*a,cos(angle*tau/360),side*b-2*bow*dz).normalize()
        return keys.point(x+u-inset*a,deck+h+bow*dz*dz,z+dz,n,shade)
      })
      if(last) for(let i=0;i<ring.length;i++) {
        const k=(i+1)%ring.length
        keys.quad(last[i],last[k],ring[k],ring[i])
      }
      last=ring
    }
    for(let i=0;i<half.length-1;i++) keys.quad(last[i],last[i+1],last.at(-2-i),last.at(-1-i))
  }
  function row(z,items,w,d,pitch,size) {
    items.forEach((text,i)=>{
      const x=(i-(items.length-1)/2)*pitch
      button(x,z,w,d,min(2.55,d*.4))
      if (text) label(text,x,z,size)
    })
  }
  button(-12.7,-88,9.4,9.4,4.7,0xb63c38,2.35)
  paint(-12.7,-88,6,6,(x,z)=>{
    if (abs(x)<.34 && z<0 && z>-2.8) return chalk
    if (abs(hypot(x,z-.22)-2.15)<.37 && (z>0 || abs(x)>1.03)) return chalk
  })
  button(0,-88,9.35,7,2.4,0x6d7074)
  label('TV',0,-88,.56)
  button(12.7,-88,9.3,8.5,2.5,0xc5ad76)
  label('AV',12.7,-88,.58,ink)
  row(-78.3,['SAT','DVD','AUX'],10.2,5.75,12.45,.47)
  for(let j=0;j<4;j++) row(-68.6+j*11,j===3?['-','0','<']:[1,2,3].map(i=>String(i+j*3)),
    10.3,7.75,12.5,.9)
  for(const sign of [-1,1]) {
    const x=sign*11.8, z=-15.1
    button(x,z,11.45,24,2.8,0xa1aecb,1.84,true)
    label(sign<0?'VOL':'CH',x,z,.58,ink)
    if (sign<0) {
      label('+',x,z-6.9,1.07,ink)
      label('-',x,z+6.9,1.07,ink)
    } else {
      arrow(x,z-6.9,0,2.34,ink)
      arrow(x,z+6.9,tau/2,2.34,ink)
    }
    button(sign*12.7,3.3,9.5,6.3,2.4)
    label(sign<0?'INFO':'EXIT',sign*12.7,3.3,.43)
  }
  for (const [z,text] of [[-20.6,'MUTE'],[-10.2,'PRE']]) {
    button(0,z,8.6,7.35,2.3)
    label(text,0,z,.4)
  }
  button(0,1.6,10.4,10.4,5.2,0xcfc8b0)
  label('MENU',0,1.6,.44,ink)

  // A floating directional ring slopes down to the separate centre switch.
  const center=24.15
  well(0,center,30,30,15,0x45474b)
  let previous
  for (const [r,h,a,s] of [[15,-.05,90,.33],[14.9,1.49,80,.75],[14,2.36,11,.96],
    [12,2.43,-4,1],[7.1,1.82,-19,.89],[6.52,1.34,-70,.56],[6.52,-.05,-90,.25]]) {
    const side=sin(a*tau/360)
    const ring=Array.from({length:28},(_,i)=>{
      const angle=tau*i/28, x=sin(angle),z=cos(angle)
      return keys.point(r*x,deck+h,center+r*z,[x*side,cos(a*tau/360),z*side],s)
    })
    if(previous) for (let i=0;i<ring.length;i++) {
      const k=(i+1)%ring.length
      keys.quad(previous[i],previous[k],ring[k],ring[i])
    }
    previous=ring
  }
  for(let i=0;i<4;i++) {
    const a=i*tau/4
    arrow(10.8*sin(a),center-10.8*cos(a),a,2.13)
  }
  button(0,center,11.55,11.55,5.775,0x71757a,2.12)
  label('OK',0,center,.82)
  row(45.3,['BACK','EPG','CC'],10.6,6.35,12.2,.46)
  const accents=[0xad4141,0x53836c,0xb99a42,0x476999]
  accents.forEach((color,i)=>{
    const x=(i-1.5)*9.15
    button(x,55,7.6,5.9,2.4,color,1.64)
    label('ABCD'[i],x,55,.55)
  })
  row(64.8,['','','',''],7.75,6.6,9.25)
  for (const s of [-1,1]) {
    for(const offset of [-1.25,1.25]) arrow(s*13.875+offset,64.8,s*tau/4,1.34)
    paint(4.625+s*.91,64.8,.94,3.15,chalk)
  }
  arrow(-4.625,64.8,tau/4,1.92)
  row(74.3,['','REC',''],10.1,6.15,12.5,.49)
  paint(-12.5,74.3,3.05,3.05,chalk)
  paint(12.5,74.3,3.7,3.7,(x,z)=>hypot(x,z)<1.73?0xc9403d:null)
  row(84.1,['SIZE','SLEEP','MODE'],10.6,6.25,12.2,.4)
  // The original pale heel print is indistinct. Use a generic function label.
  label('DIGITAL TV',0,95,.61,0xadada8)
}

function build() {
  const body=surface(), lens=surface(), face=surface(), keys=surface()
  const print=printing()
  housing(body,lens,face)
  keypad(keys,print)
  const map=print.finish()
  const parts=[
    ['Moulded ABS · recessed seam',uv(body.geometry()),mat('black',{
      color:0x272829,roughness:.43,vertexColors:true})],
    ['Smoked infrared cover',uv(lens.geometry()),mat('smoke',{
      color:0x19151a,roughness:.137,metalness:.06,vertexColors:true})],
    ['Key wells and heel print',face.geometry(),mat(0xffffff,{
      map,roughness:.415,vertexColors:true,userData:{bakeColor:0x292a2c}})],
    ['Silicone keypad and rockers',keys.geometry(),mat(0xffffff,{
      map,roughness:.68,vertexColors:true,userData:{bakeColor:0x686b72}})]
  ]
  return parts
}

let parts
export function remoteControl(p,x,y,z,yaw) {
  // The table layout gives the clockwise bearing of the leading end. In
  // Three the local -Z transmitter needs the opposite Y rotation so it
  // points toward the passage and the handset runs alongside the hub lead.
  const g=group(p,'Remote · navigation rocker',x,y,z,-yaw)
  parts??=build()
  for (const [name,geometry,material] of parts) mesh(g,material,geometry).name=name
  return g
}
