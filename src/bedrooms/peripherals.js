import * as T from 'three'
import { box, group, mat, mesh, rod, uv } from '../kit.js'
import { disc, sheet, slab, tau } from '../common/forms.js'

// Five rows of three bits per legend. Keep the dye faint on the dark caps.
const glyphs = {
  A:'25755', B:'65656', C:'34443', D:'65556', E:'74647', F:'74644',
  G:'34553', H:'55755', I:'72227', J:'71152', K:'55655', L:'44447',
  M:'57555', N:'57575', O:'25552', P:'65644', Q:'25573', R:'65655',
  S:'34216', T:'72222', U:'55557', V:'55552', W:'55775', X:'55255',
  Y:'55222', Z:'71247', 0:'75557', 1:'26227', 2:'61647', 3:'61216',
  4:'55711', 5:'74616', 6:'34752', 7:'71122', 8:'25252', 9:'25716',
  '-':'00700', '=':'07070', '+':'02720', '/':'11244', '*':'05250',
  '[':'64446', ']':'31113', ';':'02024', "'":'22000', ',':'00024',
  '.':'00002', '^':'25722', '<':'24720', '>':'21720', v:'22752',
  '~':'35000', '|':'44211', b:'50505', t:'01710', c:'07070', ' ':'00000',
  '↵':'01172', '◇':'25752', '×':'05250'
}
const functionKeys=Array.from({length:12},(_,i)=>'F'+(i+1))
const symbols = [...Object.keys(glyphs), ...functionKeys]
const tilesHigh = Math.ceil(symbols.length/8)
const pitch = .01905
const caps = new Map()

function keyFinish(dark) {
  if (caps.has(dark)) return caps.get(dark)
  const height = tilesHigh*32, data = new Uint8Array(256*height*4)
  const color = dark ? 0x26272b : 0xb7bec6
  for (let y=0; y<height; y++) for (let x=0; x<256; x++) {
    const i = 4*(y*256+x)
    const label = symbols[(x>>5)+8*(y>>5)] ?? ' '
    const column = ((x%32)-17+4*label.length)>>1
    const u = column%4, v = (20-y%32)>>1
    const row = glyphs[label[column>>2]]?.[v]
    const ink = u>=0 && u<3 && (row & (4>>u))
    const rgb = ink ? (dark ? 0x999b9c : 0x464c55) : color
    data[i]=rgb>>16; data[i+1]=rgb>>8; data[i+2]=rgb; data[i+3]=255
  }
  const map = new T.DataTexture(data,256,height)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  const finish = mat(0xffffff,{map,roughness:.52,userData:{bakeColor:color}})
  caps.set(dark,finish)
  return finish
}

// A common switch pitch, staggered ANSI rows, a half-unit gutter before
// the number pad. Widths and offsets here are in key units.
function layout(full, key) {
  const left = full ? 9.75 : 7.5
  function row(y,x,...pieces) {
    for (const item of pieces) {
      const [letters,w=1,h=1] = Array.isArray(item) ? item : [item]
      for (const letter of letters) {
        key((x+w/2-left)*pitch,(y+(h-1)/2)*pitch,letter,w,h)
        x+=w
      }
    }
  }
  row(-2,0,'~1234567890-=', ['<',2])
  row(-1,0,['t',1.5],'QWERTYUIOP[]',['|',1.5])
  row( 0,0,['c',1.75],"ASDFGHJKL;'",['↵',2.25])
  row( 1,0,['^',2],'ZXCVBNM,./','^^×')
  row( 2,0,['c◇b',1.25],[' ',6.25],'bc<v>')
  if (!full) return
  row(-3.28,0,'c')
  for(let i=0;i<3;i++) row(-3.28,1.5+i*4.5,[functionKeys.slice(4*i,4*i+4)])
  row(-3.28,15.5,'cbc')
  row(-2,15.5,'c/*-')
  row(-1,15.5,'789',['+',1,2])
  row( 0,15.5,'456')
  row( 1,15.5,'123',['↵',1,2])
  row( 2,15.5,['0',2],'.')
}

function keycaps(p,full) {
  const xyz=[], normal=[], uv=[], index=[]
  const count = full ? 8 : 4
  layout(full,(x,z,letter,w,h)=>{
    const tile = symbols.indexOf(letter)
    const cx = (tile%8+.5)/8, cy = (Math.floor(tile/8)+.5)/tilesHigh
    const a = w*pitch/2-.00075, b = h*pitch/2-.00075
    const height = (full ? .0108 : .0063)+.00032*(z/.05)**2
    const rake = .035+.068*(z/.05)
    function vertex(dx,dz,y,nx,ny,nz,radius) {
      xyz.push(x+dx,y-dz*rake,z+dz)
      nz+=ny*rake
      const len=Math.hypot(nx,ny,nz)
      normal.push(nx/len,ny/len,nz/len)
      uv.push(cx+radius*dx/a,cy-radius*dz/b*8/tilesHigh)
    }
    // Draw a tapered skirt, bevel its lip, then dish the top into a fan.
    function ring(inset,y,ny,radius) {
      const i0=xyz.length/3
      const A=a-inset, B=b-inset, r=.00112
      const profile = full
        ? [[-A+r,B,0,1],[A-r,B,0,1],[A,B-r,1,0],[A,-B+r,1,0],
           [A-r,-B,0,-1],[-A+r,-B,0,-1],[-A,-B+r,-1,0],[-A,B-r,-1,0]]
        : [[-A,B,-1,1],[A,B,1,1],[A,-B,1,-1],[-A,-B,-1,-1]]
      for(const [dx,dz,sx,sz] of profile){
        const n = ny===1 ? -.08 : 1
        vertex(dx,dz,y,n*sx,ny,n*sz,radius)
      }
      if(inset) for(let i=0;i<count;i++) {
        const a=i0+i, b=i0+(i+1)%count
        index.push(a-count,b-count,a,b-count,b,a)
      }
    }
    ring(0,-.0015,.19,.060)
    ring(full ? .00146 : .00088,height-.00085,.34,.056)
    ring(full ? .00222 : .0014,height,1,.052)
    const center=xyz.length/3
    vertex(0,0,height+(letter===' ' ? .00046 : -.00044),0,1,0,0)
    for(let i=0;i<count;i++) index.push(center-count+i,center-count+(i+1)%count,center)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  mesh(p,keyFinish(full),g,0,full ? .0158 : .0093,full ? .012 : 0)
}

function keyboard(p,full) {
  const width = (full ? 19.5 : 15)*pitch+.014
  const depth = full ? .135 : .109
  const base = mat('blackMetal',{color:full ? 0x252629 : 0x858e98,roughness:.38})
  const rise = full ? .075 : .023
  const bottom = .0012+depth*.5*Math.sin(rise)
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const z = sz*(depth*.5-.011)
    const h = bottom-z*Math.tan(rise)+.0006
    box(p,'rubber',sx*(width*.5-.018),h/2,z,.019,h,.012)
  }
  const deck=group(p,'Switch deck',0,bottom,0)
  deck.rotation.x=rise
  if(full) {
    slab(deck,'black',0,.004,0,width-.003,.008,depth-.003,.008,.0015,3)
    slab(deck,base,0,.011,0,width,.007,depth,.008,.0011,3)
    slab(deck,0x101116,0,.015,0,width-.009,.0016,depth-.009,.004,.00035,2)
    const x=9.22*pitch,z=-.0505
    disc(deck,'black',x,.0158,z,.009,.002,16)
    disc(deck,base,x,.0178,z,.0081,.0108,24,.0077)
    disc(deck,'black',x,.0286,z,.0072,.0005,20)
    box(deck,0xc1bfb8,x,.0292,z-.005,.0008,.0002,.003)
    // Tactile bars on the two home keys and the middle of the number pad.
    for(const u of [-4.5,-1.5,7.25])
      box(deck,base,u*pitch,.02644,.0167,.0046,.00054,.00086,.00023,1)
  } else {
    slab(deck,base,0,.00475,0,width,.0095,depth,.006,.0014,2)
  }
  keycaps(deck,full)
}

const padHeight=.0032

function mouseMat(p,full) {
  const n = full ? 44 : 20
  const fabric=mat('cotton',{color:full ? 0x1e1f21 : 0x667484,roughness:.88})
  const edge=mat('denim',{color:full ? 0x17181b : 0x4c5867,roughness:.78})
  // The binding rounds over at the edge, just proud of the cloth. A slight
  // waist at the heel leaves the front corners broader than the centre.
  const profile = full
    ? [[.002,0],[.0006,.00035],[0,.00165],[.0005,.0031],[.0018,.0038],[.003,.0037],[.004,padHeight]]
    : [[.001,0],[0,.0017],[.0011,.0034],[.003,padHeight]]
  function rim(i,j) {
    const a=tau*(i%n)/n, x=Math.sin(a), z=Math.cos(a)
    const k=(x**4+z**4)**(-.25)
    const [inset,y]=profile[j]
    const waist=full ? .012*Math.exp(-(((k*z-.28)/.33)**2)) : 0
    return [x*k*((full ? .122 : .091)-waist-inset),y,z*k*((full ? .128 : .103)-inset)]
  }
  const top=profile.length-1
  sheet(p,edge,n,top,(u,v,i,j)=>rim(i,j),.904,.008,true)
  const points=[new T.Vector3(0,padHeight,0)], index=[]
  for(let i=0;i<n;i++){
    points.push(new T.Vector3(...rim(i,top)))
    index.push(0,i+1,(i+1)%n+1)
  }
  const face=new T.BufferGeometry().setFromPoints(points)
  face.setIndex(index)
  mesh(p,fabric,uv(face))
}

// Longitudinal stations in mm: distance from centre, half width, crown
// height, extra width of the thumb ledge, half gap between click plates.
const contour = [
  [-61,15,11,0,.65],[-59,23,14,0,.65],[-54,28,18,0,.65],
  [-48,30,21,0,1.5],[-43,31,24,2,4.9],[-34,31,29,6,5.2],
  [-24,30,34,11,5.2],[-18,29,37,14,4.8],[-8,28,41,17,3.9],
  [-3,28,42,18,3.4],[-2,28,42.3,18,3.4],[7,29,44,18,3.4],
  [17,31,44,16,3.4],[29,33,41,11,3.4],[40,33,36,6,3.4],
  [50,29,28,2,3.4],[57,23,19,0,3.4],[61,15,11,0,3.4],[62,9,6,0,3.4]
]

function mouse(p,full) {
  const shell=mat('plastic',{color:full ? 0x393b40 : 0x9ea6b1,roughness:.41})
  const grip=mat('rubber',{color:full ? 0x232529 : 0x67717c,roughness:.64})
  const gap=mat(0x0e0f12,{roughness:.48})
  const rows=full ? contour : contour.filter((s,i)=>!(i%2))
  const across=full ? [0,.32,.62,.83,.95,1] : [0,.55,.91,1]
  const last=rows.length-1, mid=across.length-1, wide=2*mid+1
  // Tilt the arch toward the index finger. The flared, undercut side
  // below it is part of the same outline, including at the pointed nose.
  function crown(i,j) {
    const [z,w,h,,slot]=rows[j]
    const side=i<=mid ? 1 : -1
    const q=across[side>0 ? mid-i : i-mid-1]
    const x=side*(slot+(w-slot)*q)
    const t=x/w
    const y=h*(1-(full ? .155 : .035)*t-.255*t**4)
    return [x*.001,y*.001,z*.001]
  }
  function panel(m,x,z,w,d) {
    sheet(p,m,w,d,(u,v,i,j)=>{
      const [px,py,pz]=crown(x+i,z+j)
      return [px,py,pz,px,-pz]
    })
  }
  const split=full ? 9 : 4
  panel(shell,0,0,mid,split)
  panel(gap,mid,0,1,split)
  panel(shell,mid+1,0,mid,split)
  panel(gap,0,split,wide,1)
  panel(shell,0,split+1,wide,last-split-1)

  const boundary=[]
  for(let i=wide;i>0;i--) boundary.push([i,0])
  for(let j=0;j<last;j++) boundary.push([0,j])
  for(let i=0;i<wide;i++) boundary.push([i,last])
  for(let j=last;j>0;j--) boundary.push([wide,j])
  const profile = full
    ? [[1,1,0],[.94,1.027,0],[.78,1.018,0],[.4,.91,.07],
       [.19,.96,.8],[.125,1,1],[.07,.987,1],[0,.924,.94]]
    : [[1,1,0],[.84,1.035,0],[.25,.98,.72],[0,.89,.66]]
  sheet(p,grip,boundary.length,profile.length-1,(u,v,i,j)=>{
    const [s,k]=boundary[i%boundary.length]
    const [x,y,z]=crown(s,k)
    const [h,r,flare]=profile[j]
    const wing=s===wide && full ? rows[k][3]*.001 : 0
    return [x*r-wing*flare,y*h,z*(1-.065*v**3)]
  },.303,.036,true)

  // The wheel sits partly inside the dark centre channel.
  const y=.026, z=-.034
  rod(p,grip,-.0037,y,z,.0037,y,z,.0095,.0095,full ? 18 : 10)
  if (full) {
    const alloy=mat('steel',{color:0x96999f,roughness:.31})
    for(const sign of [-1,1])
      rod(p,alloy,sign*.00265,y,z,sign*.00335,y,z,.0097,.0097,16)
    for(let i=-6;i<=2;i++){
      const a=i*.24
      box(p,'black',0,y+.00953*Math.cos(a),z+.00953*Math.sin(a),.005,.00051,.00081).rotation.x=a
    }
    box(p,'black',0,.0391,-.013,.0057,.0028,.008,.0011,1).rotation.x=-.37
    for (const [x,y,z] of [[-.0296,.022,-.019],[-.0286,.025,-.005]])
      box(p,'black',x,y,z,.0034,.0043,.012,.0014,1).rotation.set(-.21,.08,-.12)
  }
}

export function peripherals(parent,id) {
  if (id!=='D' && id!=='C') return
  const full=id==='D'
  const p=group(parent,'Desk peripherals · '+id,full?0:.261,.748)
  const keys=group(p,'Keyboard',full ? 3.147 : 3.105,0,.42,full ? -.038 : .022)
  const pad=group(p,'Bound mouse mat',full ? 2.763 : 3.379,0,full ? .469 : .432,full ? .036 : -.012)
  const pointer=group(p,'Mouse',full ? 2.755 : 3.394,padHeight,full ? .469 : .447,full ? -.38 : .13)
  // D's parent mirrors Z. Keep the number pad and thumb ledge right-handed.
  if (full) keys.scale.x=pointer.scale.x=-1
  keyboard(keys,full)
  mouseMat(pad,full)
  mouse(pointer,full)
  return p
}
