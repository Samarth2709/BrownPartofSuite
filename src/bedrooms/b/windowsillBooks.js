import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace } from 'three'
import { group, mat, mesh } from '../../kit.js'
import { seeded } from '../../common/forms.js'

// The flattened jackets run from the back cover across the spine to the
// front. All print coordinates and bindery dimensions below are in mm.
function artwork(c, { title, depth, width, height }) {
  const end = 2*depth + width, front = depth + width
  const red = '#be1124', orange = '#d64426'
  function rect(x,y,w,h,ink) {
    c.fillStyle = ink
    c.fillRect(x,y,w,h)
  }
  function type(text,x,y,size,length,ink,serif=false) {
    c.font = serif ? 'bold '+size+'px "Times New Roman", serif' : size+'px Arial, sans-serif'
    c.fillStyle = ink
    c.fillText(text,x,y,length)
  }
  if (title === 'REENTRY') {
    const sky = c.createLinearGradient(0,0,0,height)
    for (const [at,color] of [[0,'#424858'],[.34,'#b6b0a8'],[.72,'#cdc6b6'],
      [.88,'#e79238'],[.95,'#74412e'],[1,'#21212a']]) sky.addColorStop(at,color)
    rect(0,0,end,height,sky)
    // Two orbital tracks graze a dark limb, extending around the back.
    for (const r of [98,102]) {
      c.beginPath()
      c.ellipse(front+48,165,r,32,-.62,0,2*Math.PI)
      c.strokeStyle = '#fff3d498'
      c.lineWidth = r===98 ? .65 : .24
      c.stroke()
    }
    c.beginPath()
    c.arc(end*.54,height+472,493,0,2*Math.PI)
    c.fillStyle = '#222432'
    c.fill()
    type(title,front+8,47,26,depth-16,'#ff7145')
    c.save()
    c.translate(depth,0)
    c.rotate(Math.PI/2)
    type(title,12,-6,27,height*.58,orange)
    c.restore()
  } else {
    rect(0,0,end,height,'#faf8ef')
    // An original two-ink suspension bridge across the lower jacket.
    for (const x of [depth*.43,front+depth*.48]) {
      rect(x-7,123,2,70,'#333743')
      rect(x+5,123,2,70,'#333743')
      for (const y of [126,141,156]) rect(x-6,y,12,1.6,'#333743')
      for (const side of [-1,1]) {
        c.beginPath()
        c.moveTo(x+6*side,126)
        c.quadraticCurveTo(x+29*side,164,x+depth*.51*side,164)
        c.lineWidth = 1.15
        c.strokeStyle = red
        c.stroke()
        for (let k=1;k<=10;k++) {
          const t=k/10, y=164-38*(1-t)**2
          rect(x+side*(6*(1-t)**2+58*(1-t)*t+depth*.51*t*t),y,.35,172-y,'#454651')
        }
      }
    }
    rect(0,172,end,2.8,'#333743')
    rect(depth,113,width,86,'#faf8ef')
    type('THE POWER',front+9,47,36,depth-18,red,true)
    type('BROKER',front+9,78,41,depth-18,red,true)
    rect(front+9,85,depth-18,.85,'#333743')
    c.save()
    c.translate(depth,0)
    c.rotate(Math.PI/2)
    type('THE POWER',9,-width*.54,27,height*.60,red,true)
    type('BROKER',9,-width*.10,27,height*.44,red,true)
    c.restore()
  }
  // Glaze worn through at the two scored shoulders and the upper fold.
  const rand = seeded(721)
  for (const x of [depth-7,front+7]) {
    rect(x,0,.65,height,'#31292129')
    rect(x+.7,0,.44,height,'#fffde09a')
    for (let i=0;i<49;i++) rect(x+rand()*1.5-1,rand()*height,.32,rand()*4,'#fff5da78')
  }
  for (let i=0;i<100;i++) rect(rand()*end,rand()**4*2,rand()*3,.25,'#aea79d56')
}

// Leave a strip of unprinted stock for the cut edges and inside faces.
const gutter = 8
const jackets = new Map()
function stock(book) {
  const { title, color, depth, width, height } = book
  if (!title) return mat('paper',{color,roughness:.57,vertexColors:true})
  if (jackets.has(title)) return jackets.get(title)
  const m = mat(color,{name:title+' · printed jacket',vertexColors:true,roughness:.43}).clone()
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = (gutter+2*depth+width)*4
    canvas.height = height*4
    const c = canvas.getContext('2d')
    c.scale(4,4)
    c.fillStyle = book.open ? '#f6f1e6' : '#363644'
    c.fillRect(0,0,gutter,height)
    c.translate(gutter,0)
    artwork(c,book)
    m.map = new CanvasTexture(canvas)
    m.map.colorSpace = SRGBColorSpace
    m.map.anisotropy = 8
    m.color.setHex(0xffffff)
  }
  jackets.set(title,m)
  return m
}

// Keep each book centred for pickup. Independent patches give sharp cut
// edges but continuous normals around the bent parts of the binding.
function surface(p, material, name, {depth,height}) {
  const pos=[], uv=[], tone=[], index=[]
  const g = new BufferGeometry()
  mesh(p,material,g).name = name
  function patch(n,m,point,reverse=false) {
    for (let j=0;j<=m;j++) for (let i=0;i<=n;i++) {
      const [x,y,z,u,v,t=1] = point(i,j)
      const a=pos.length/3, b=a+n+1
      pos.push((x-depth/2)*.001,(y-height/2)*.001,z*.001)
      uv.push(u,v)
      tone.push(t,t,t)
      if (i<n && j<m) {
        if (reverse) index.push(a,b,a+1,a+1,b,b+1)
        else index.push(a,a+1,b,b,a+1,b+1)
      }
    }
  }
  function finish() {
    g.setAttribute('position',new Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setAttribute('color',new Float32BufferAttribute(tone,3))
    g.setIndex(index)
    g.computeVertexNormals()
  }
  return {patch,finish}
}

// The thick paperback is open a little at the head. The split dies away
// at the glue line, leaving the base almost closed against the sill.
function spread(book,x,y) {
  const u=Math.max(0,(x-9)/(book.depth-9)), v=y/book.height
  return u*(.48*Math.sin(Math.PI*u)+(book.open || 0)*(.14+.86*v*v))
}

function jacket(p,book) {
  const {depth:d,height:h,width:w,board:t,title}=book
  const {patch,finish}=surface(p,stock(book),'Scored cover and turned edges',book)
  const half=w/2, r=t+1.35, crown=t*.53, path=[]
  // From the front fore-edge to the back fore-edge, with a rounded
  // shoulder and a pressed hinge hollow on either side of the spine.
  for (const side of [-1,1]) {
    const strip=[]
    function station(x,z,dx,dz,offset,tint=1) {
      strip.push([x,side*z,dx,side*dz,d+half-side*offset,tint])
    }
    for (const [x,dip] of [[d,0],[d-2,0],[d*.8,0],[d*.45,0],[12,0],[9,.05],[7,.46],[5.5,0]])
      station(x,half-dip,0,-t,half+x,1-dip*.36)
    for (let i=0;i<=4;i++) {
      const a=i*Math.PI/8, s=Math.sin(a), c=Math.cos(a)
      station(crown+r*(1-s),half-r*(1-c),t*s,-t*c,half-r+(r+crown)*(1-i/4))
    }
    station(crown*.26,(half-r)*.5,t,0,(half-r)*.5)
    if (side<0) station(0,0,t,0,0)
    path.push(...(side<0 ? strip : strip.reverse()))
  }
  const rows=[0,2,h*.43,h*.8,h-5,h], last=rows.length-1, n=path.length-1
  function point(i,j,inner,edge='') {
    const [x,z,dx,dz,u,tone]=path[i]
    const y=rows[j], outer=x/d, tip=outer**12*(y/h)**9
    const bend=z<0 ? -spread(book,x,y)-tip*1.4 : .27*tip
    const px=x+inner*dx-.46*tip, py=y-.59*tip
    // Local -Z is the front. In the mirrored room increasing X reads
    // right on that face, and decreasing Z reads right on the spine.
    const length=2*d+w
    let a=u, b=py
    if (edge==='fold') b=inner*t
    if (edge==='end') a=inner*t
    if (title) {
      a=inner || edge ? 1+6*a/(edge==='end' ? t : length) : gutter+a
      a/=gutter+length
      b/=h
    } else {
      a*=.001
      b*=.001
    }
    return [px,py,z+inner*dz+bend,a,b,tone*(inner ? .79 : 1)]
  }
  for (const side of [0,1]) {
    patch(n,last,(i,j)=>point(i,j,side),side)
    patch(n,1,(i,k)=>point(i,side*last,k,'fold'),!side)
    patch(last,1,(j,k)=>point(side*n,j,k,'end'),side)
  }
  finish()
}

function pages(p,book) {
  const {depth:d,height:h,width:w,board:t,paper,open}=book
  const cut=mat('paper',{color:paper,roughness:.91,vertexColors:true})
  const {patch,finish}=surface(p,cut,'Trimmed pages and folded sections',book)
  const rand=seeded(h), trim=t>1 ? 2.55 : .66, half=w/2-t-.59
  const xs=[t+1.6,10,d*.45,d*.8,d-trim], ys=[trim,h*.43,h*.8,h-trim]
  const nx=xs.length-1, ny=ys.length-1
  // The parted leaves form real openings, visible from above and from
  // the far end. Slightly staggered sections catch light along each cut.
  const sections=open ? [[0,.165,1],[.168,.178,.95],[.181,.19,.89],[.193,.205,.74],
    [.208,.219,.18],[.222,1,0]] : [[0,1,0]]
  for (const [start,end,lift] of sections) {
    const count=Math.ceil((end-start)*w*.65)
    const cuts=Array.from({length:count+1},(_,i)=>{
      const f=start+(end-start)*i/count
      return [half*(2*f-1),.23*rand()+.52*Math.sin(Math.PI*f),.13*rand(),.78+.22*rand()]
    })
    function at(i,j,k) {
      const [z,recess,drop,tone]=cuts[k]
      const x=xs[i]-(i===nx ? recess : 0), y=ys[j]-(j===ny ? drop : 0)
      const shift=spread(book,x,y)*(open ? lift : .5-z/(2*half))
      return [x,y,z-shift,(x+y)*.001,z*.001,tone]
    }
    for (const side of [0,1]) {
      patch(nx,count,(i,k)=>at(i,side*ny,k),side)
      patch(ny,count,(j,k)=>at(side*nx,j,k),!side)
      patch(nx,ny,(i,j)=>{
        const [x,y,z]=at(i,j,side*count)
        return [x,y,z,x*.001,y*.001]
      },!side)
    }
  }
  // The backing strip binds all the sections to the curved inside spine.
  // Its two recessed ends are exposed just below the cut page edges.
  function backing(i,j,k) {
    const z=(k/2-1)*(half-.76), y=j ? h-trim-.32 : trim+.32
    const crown=[1,.26,0,.26,1][k]*t*.53
    const x=i ? xs[0] : t+crown
    return [x,y,z,(x+y)*.001,z*.001,.55]
  }
  for (const side of [0,1]) {
    patch(1,4,(i,k)=>backing(i,side,k),side)
    patch(1,4,(j,k)=>backing(side,j,k),!side)
    patch(1,1,(i,j)=>{
      const [x,y,z]=backing(i,j,side*4)
      return [x,y,z,x*.001,y*.001,.55]
    },!side)
  }
  finish()
}

export function windowsillBooks(p) {
  const shelf=group(p,'Books on the window ledge',4.916,1.010,1.264)
  function volume(name,x,z,yaw,book) {
    const g=group(shelf,name,x-shelf.position.x,book.height*.0005,z-shelf.position.z,yaw)
    jacket(g,book)
    pages(g,book)
  }
  volume('Reentry',4.9305,1.339,-.006,{
    title:'REENTRY',depth:115,width:32,height:232,board:2.15,color:0x877e78,paper:0xded1b8
  })
  volume('Slim paperback with pages facing out',4.931,1.311,Math.PI+.003,{
    depth:118,width:19,height:228,board:.61,color:0xecebe6,paper:0xf5f3ed
  })
  volume('Burgundy pocket book',4.9455,1.284,-.014,{
    depth:89,width:32,height:179,board:1.7,color:0x66162a,paper:0xe3d6b9
  })
  volume('The Power Broker',4.921,1.237,.097,{
    title:'THE POWER BROKER',depth:127,width:43,height:232,board:.74,open:18,
    color:0xe7d9ce,paper:0xf4f1e9
  })
  return shelf
}
