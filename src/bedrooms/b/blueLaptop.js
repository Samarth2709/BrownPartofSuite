import * as T from 'three'
import { box, group, mat, mesh, pipe, rod } from '../../kit.js'
import { disc, extrude, pi, roundPlan, slab } from '../../common/forms.js'

const blue = mat(0x343e5b, { roughness:.375, metalness:.34 })
const shell = mat(0x252b40, { roughness:.44, metalness:.23 })
const trim = mat(0x596078, { roughness:.315, metalness:.48 })
const black = mat(0x101117, { roughness:.64 })
const rubber = mat(0x23232a, { roughness:.8 })

function finishMap(map, name) {
  map.name = name
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// An unlabelled desktop. The indigo folds and pale lower rail are generated
// in display space so the idle panel needs neither a DOM nor an image file.
let wallpaper
function desktop() {
  if (wallpaper) return wallpaper
  const w = 640, h = 360, pixels = new Uint8Array(w*h*4)
  for (let x=0; x<w; x++) {
    const u = x/w, crest = .52 + .19*Math.cos(5*u-.3)
    for (let y=0; y<h; y++) {
      const v = y/h, d = v-crest
      const veil = Math.exp(-8*(u-.79)**2 - 12*(v-.32)**2)
      const glow = .36*(1-v) + .38*veil + .15*Math.exp(-34*d*d)
      const fold = .46*Math.exp(-Math.abs(d)*(d>0 ? 54 : 9)) +
        .26*Math.exp(-Math.abs(d+.14*u+.08)*18)
      let r = 17+23*glow+11*fold, g = 41+77*glow+100*fold, b = 100+143*glow+70*fold
      if (y<16) {
        r = 104+14*u; g = 185+17*u; b = 242
        const i = Math.floor((x-278)/14), dx = (x-278)%14-7, dy = y-8
        if (i>=0 && i<6 && Math.abs(dx)**4 + Math.abs(dy)**4 < 300) {
          const c = [0x2265b9,0xf4da85,0xf7faff,0x4b6de0,0x13a7b7,0x46528d][i]
          r=c>>16; g=c>>8&255; b=c&255
          if ((i===0 || i===3) && dx*dx+dy*dy<=4) { r=157; g=216; b=251 }
        }
      }
      const k = (y*w+x)*4
      pixels[k]=r; pixels[k+1]=g; pixels[k+2]=Math.min(b,255); pixels[k+3]=255
    }
  }
  wallpaper = finishMap(new T.DataTexture(pixels,w,h), 'Indigo waves')
  return wallpaper
}

function display(g) {
  const lid = group(g,'Hinged matte display',0,.0152,-.108)
  lid.rotation.x = -.087
  const frame = group(lid,'Midnight blue lid',0,.112)
  frame.rotation.x = pi/2
  slab(frame,shell,0,-.001,0,.357,.0051,.224,.006,.00115,4)
  slab(frame,mat(0x1c1c22,{roughness:.51}),0,.00238,0,.3558,.0017,.223,.0055,.00042,3)
  const plane = new T.PlaneGeometry(.344,.1935)
  const uv = plane.attributes.uv
  // Facing the reflected room, the viewer's left is the high-X edge.
  for (let i=0; i<uv.count; i++) uv.setX(i,1-uv.getX(i))
  const lcd = new T.MeshBasicMaterial({map:desktop(),toneMapped:false})
  mesh(lid,lcd,plane,0,.1155,.00343).name = 'B blue display'

  for (const s of [-1,1]) {
    rod(lid,black,s*.101,0,0,s*.146,0,0,.0048,.0048,12)
    rod(lid,trim,s*.115,0,0,s*.139,0,0,.0051,.0051,12)
    box(g,blue,s*.127,.0153,-.1029,.024,.0068,.011,.001,1)
  }
  rod(lid,blue,-.1148,0,0,.1148,0,0,.005,.005,14)
  const camera = group(lid,'Webcam and privacy slider',0,.218,.00323)
  box(camera,black,-.002,0,.00034,.032,.007,.0007,.00032,1)
  rod(camera,trim,0,0,.0007,0,0,.00088,.00252,.00237,12)
  rod(camera,mat(0x101e38,{roughness:.13,metalness:.24}),0,0,.00088,0,0,.001,
    .00178,.00178,12)
  for (const x of [-.022,.022]) rod(camera,black,x,0,0,x,0,.00027,.00067,.00067,8)
  box(camera,mat(0xc74242,{roughness:.42}),-.0097,0,.00094,.0084,.005,.00061,.0003,1)
    .name = 'Red shutter tab'
}

// Standard staggered ANSI rows and the narrower four-column keypad. Row
// positions and legends drive both the physical keycaps and the print atlas.
function keys(add) {
  const pitch = .0173, left = .1625
  function row(i, parts) {
    let edge = left
    for (const item of parts) {
      const [label,width=1] = Array.isArray(item) ? item : [item]
      add(edge-width*pitch/2,-.056+i*.0176,width*pitch-.0019,.0157,label)
      edge -= width*pitch
    }
  }
  const fn = ['Esc',...Array.from({length:12},(_,i)=>'F'+(i+1)),'PrtSc','Insert','Delete']
  fn.forEach((name,i)=>add(left-(i+.5)*pitch*15/16,-.0709,.01445,.0103,name))
  row(0,['~`','!1','@2','#3','$4','%5','^6','&7','*8','(9',')0','_-','+=',['Backspace',2]])
  row(1,[['Tab',1.5],...'QWERTYUIOP','{[','}]',['|\\',1.5]])
  row(2,[['Caps Lock',1.75],...'ASDFGHJKL',':;',"\"'",['Enter',2.25]])
  row(3,[['Shift',2.25],...'ZXCVBNM','<,','>.','?/',['Shift',2.75]])
  row(4,[['Ctrl',1.25],'Fn','Super',['Alt',1.25],['',5.25],'Alt',['Ctrl',1.25],'←'])
  add(left-13.5*pitch,.0101,.0154,.007,'↑')
  add(left-13.5*pitch,.0187,.0154,.007,'↓')
  add(left-14.5*pitch,.0144,.0154,.0157,'→')
  const pad = [
    ['Home','End','PgUp','PgDn'], ['Num Lock','/','*','−'],
    ['7','8','9','+'], ['4','5','6'], ['1','2','3','Enter'], ['0',null,'.']
  ]
  pad.forEach((row,i)=>row.forEach((name,j)=>{
    if (!name) return
    const wide = name==='0', tall = name==='+' || name==='Enter'
    const x = -.1005-(j+(wide ? 1 : .5))*.0155
    const z = i===0 ? -.0709 : -.056+(i-1+(tall ? .5 : 0))*.0176
    add(x,z,wide ? .0292 : .0137,i===0 ? .0103 : tall ? .0333 : .0157,name)
  }))
}

let print
function keyPrint() {
  if (print || typeof document==='undefined') return print
  const canvas = document.createElement('canvas')
  canvas.width=2048; canvas.height=1024
  const c = canvas.getContext('2d')
  c.scale(canvas.width/360,canvas.height/180)
  c.fillStyle='#484d5c'
  c.fillRect(0,0,360,180)
  c.textAlign='center'; c.textBaseline='middle'
  function text(s,x,y,size,w,color='#f1f3f8') {
    c.font='600 '+size+'px Arial, sans-serif'
    c.fillStyle=color
    c.fillText(s,x,y,w)
  }
  keys((x,z,w,d,s)=>{
    const cx=180-1000*x, cy=100+1000*z, fit=w*1000-3
    if (s==='Num Lock') {
      text('Num',cx,cy-1.7,2.8,fit)
      text('Lock',cx,cy+1.7,2.8,fit)
    } else if (s.length===2 && !s.startsWith('F')) {
      text(s[0],cx,cy-2.7,3.8,fit)
      text(s[1],cx,cy+2.6,4.1,fit)
    } else if (s) {
      const size = s.length===1 ? (d<.01 ? 4.3 : 4.9) : d<.012 ? 3 : 3.4
      text(s,cx,cy+.2,size,fit)
    }
  })
  // Two original foil decals share the unused lower part of the atlas.
  const foil = c.createLinearGradient(3,130,26,151)
  foil.addColorStop(0,'#1485bb'); foil.addColorStop(.56,'#c1f0fa'); foil.addColorStop(1,'#5594c0')
  c.fillStyle=foil; c.fillRect(3,130,23,21)
  c.fillStyle='#edf7ff'; c.fillRect(6,132,17,15)
  text('CPU',14.5,139.7,5.2,13,'#256193')
  c.fillStyle='#252a39'; c.fillRect(30,126,18,52)
  c.fillStyle='#d6dce3'; c.fillRect(30,162,18,16)
  text('HD',39,170,5,14,'#51576b')
  c.strokeStyle='#d4dbe6'; c.lineWidth=.6
  c.strokeRect(35,129,8,5); c.strokeRect(35,152,7.4,3.7)
  c.fillStyle='#d4dbe6'; c.fillRect(37,135,4,.7); c.fillRect(42.8,153,1,1.7)
  for (let i=-2;i<=2;i++) {
    const height = 7-2*Math.abs(i)
    c.fillRect(38.6+1.65*i,142.5-height/2,.8,height)
  }
  print = finishMap(new T.CanvasTexture(canvas),'Laptop key legends and palm rest foils')
  return print
}

function keyboard(g) {
  const points=[], normals=[], colors=[], tex=[], indices=[]
  const arc=[]
  for (let side=0; side<4; side++) for (let i=0; i<3; i++) {
    const a = (side+i/2)*pi/2
    arc.push([side<2 ? 1 : -1, side===0 || side===3 ? 1 : -1, Math.sin(a),Math.cos(a)])
  }
  function vertex(x,y,z,nx,ny,nz,tone) {
    points.push(x,y,z)
    normals.push(nx,ny,nz)
    colors.push(tone,tone,tone)
    tex.push(.5-x/.36,(.08-z)/.18)
  }
  // A dark skirt, rolled shoulder and very shallow concave face. The UVs
  // continue across the dish so the legends cannot float above the keys.
  keys((x,z,w,d,key)=>{
    const first=points.length/3, r=Math.min(.0021,d*.22), n=arc.length
    for (const [inset,h,tilt,tone] of [[0,.0131,1.48,.24],[.00026,.0153,1.06,.74],
      [.00094,.01592,-.045,1]]) {
      const s=Math.sin(tilt)
      for (const [sx,sz,u,v] of arc) {
        vertex(x+sx*(w/2-r)+(r-inset)*u,h,z+sz*(d/2-r)+(r-inset)*v,
          u*s,Math.cos(tilt),v*s,tone)
      }
    }
    const middle = points.length/3
    vertex(x,.01573,z,0,1,0,['A','S','D','E','W',''].includes(key) ? .91 : .97)
    for (let i=0; i<n; i++) {
      const j=(i+1)%n
      for (const a of [first,first+n]) indices.push(a+i,a+j,a+n+i,a+n+i,a+j,a+n+j)
      indices.push(first+2*n+i,first+2*n+j,middle)
    }
    if (key==='F' || key==='J' || (key==='5' && x<-.1)) {
      box(g,trim,x,.01597,z+.005,.0042,.00039,.00084,.00016,1)
    }
  })
  const geo = new T.BufferGeometry()
  for (const [name,values,size] of [['position',points,3],['normal',normals,3],['color',colors,3],['uv',tex,2]]) {
    geo.setAttribute(name,new T.Float32BufferAttribute(values,size))
  }
  geo.setIndex(indices)
  const map = keyPrint()
  function printed(color,options) {
    // Preserve the offline albedo and keep the canvas out of kit's JSON cache key.
    const finish = mat(color,options)
    if (!map) return finish
    const surface = finish.clone()
    surface.color.set(0xffffff)
    surface.map = map
    return surface
  }
  mesh(g,printed(0x4b505d,{vertexColors:true,roughness:.52}),geo)
    .name = 'Dished keyboard and number pad'

  function sticker(name,x,z,w,d,u,v,tw,th,color) {
    const face = new T.PlaneGeometry(w,d)
    const uv = face.attributes.uv
    for (let i=0; i<uv.count; i++) {
      uv.setXY(i,(u+tw*(1-uv.getX(i)))/360,1-(v+th*(1-uv.getY(i)))/180)
    }
    const foil = printed(color,{roughness:.31,metalness:.29})
    const decal = mesh(g,foil,face,x,.01505,z)
    decal.rotation.x = -pi/2
    decal.name = name
  }
  sticker('Processor foil',.151,.096,.022,.020,3.2,130.2,22.6,20.6,0x78c3de)
  sticker('Display and audio features',.104,.070,.018,.052,30.2,126.2,17.6,51.6,0x687081)
  box(g,trim,-.168,.01499,.078,.009,.00022,.038).name = 'Satin inset'
}

// A recessed spine behind each punched rail leaves genuine depth in the
// ports. Local X on the rail runs along the side of the computer.
function ports(g) {
  const body = roundPlan(.356,.229,.0075)
  for (const s of [-1,1]) {
    const x = s*.178, notch=new T.Path()
    notch.moveTo(x,-s*.107)
    notch.lineTo(x-s*.002,-s*.107)
    notch.lineTo(x-s*.002,s*.107)
    notch.lineTo(x,s*.107)
    body.curves.splice(s>0 ? 2 : 6,1,...notch.curves)
    const rail = group(g,'Recessed connectors',s*.176,.0089,0,s*pi/2)
    const strip = roundPlan(.214,.008,.00025)
    const holes = s>0
      ? [[-.079,.0045,.0045],[-.055,.014,.0055],[-.031,.0093,.0036],[-.008,.004,.004]]
      : [[-.077,.014,.0055],[-.046,.026,.0025],[-.008,.0093,.0036]]
    box(rail,black,s*.044,0,.00012,.095,.0076,.00024)
    for (const [z,w,h] of holes) {
      const center=-s*z
      const loop=roundPlan(w,h,w===h || w<.01 ? h*.49 : .00065).getPoints(2)
      strip.holes.push(new T.Path(loop.map(v=>v.setX(v.x+center))))
      if (w===.014) box(rail,trim,center,.001,.00091,.011,.0014,.00138)
      if (w===.0093 && s>0) box(rail,trim,center,0,.00084,.0069,.00076,.00125)
    }
    extrude(rail,blue,strip,0,0,.001,.002,0,2).rotation.x=pi/2
  }
  extrude(g,blue,body,0,.0089,0,.008,0,3)
}

function chassis(g) {
  for (const x of [-.154,.154]) for (const z of [-.093,.093]) {
    disc(g,rubber,x,0,z,.0057,.0018,10,.0064).name = 'Rubber foot'
  }
  slab(g,shell,0,.0031,0,.352,.0026,.225,.0075,.001,3)
  slab(g,black,0,.00465,0,.353,.0005,.226,.0075,0,2)
  ports(g)
  const plate = roundPlan(.3562,.2292,.0071)
  function cut(x,z,w,d,r) {
    const loop = roundPlan(w,d,r).getPoints(3)
    plate.holes.push(new T.Path(loop.map(v=>v.set(v.x+x,v.y-z))))
    box(g,black,x,.013,z,w+.002,.00025,d+.002)
  }
  cut(0,-.027,.327,.101,.003)
  cut(.027,.0675,.124,.075,.0046)
  extrude(g,blue,plate,0,.0139,0,.002,.0004,4).name = 'Anodized keyboard deck'
  slab(g,mat(0x363f58,{roughness:.43,metalness:.15}),.027,.0139,.0675,
    .1225,.00155,.0735,.0041,.00032,3).name = 'Offset trackpad'
  keyboard(g)
}

function lead(g) {
  const cable = group(g,'Charging cable')
  const cord = mat(0x272734,{roughness:.66})
  box(cable,trim,-.178,.0089,-.008,.003,.0029,.0084)
  box(cable,rubber,-.1867,.0089,-.008,.016,.0063,.011,.0015,1)
  rod(cable,cord,-.1947,.0089,-.008,-.201,.0089,-.008,.0026,.00165,8)

  // Bend over the near corner, rest on the maple, and drop on the knee
  // side of the divider. The last section curls back onto the rug.
  g.updateMatrix()
  const inverse = g.matrix.clone().invert()
  const route = [
    [2.606,.790,.371], [2.588,.792,.377], [2.582,.795,.396],
    [2.589,.797,.422], [2.606,.797,.453], [2.621,.7967,.488],
    [2.632,.797,.521], [2.637,.795,.536], [2.644,.785,.558],
    [2.647,.7822,.578], [2.648,.7818,.599], [2.650,.7818,.623], [2.653,.7818,.643],
    [2.655,.7825,.651], [2.656,.781,.661], [2.657,.770,.664],
    [2.658,.748,.668], [2.663,.637,.674], [2.664,.433,.673],
    [2.658,.195,.652], [2.661,.075,.625], [2.662,.034,.603],
    [2.659,.0165,.572], [2.654,.0143,.550], [2.647,.0139,.517], [2.647,.015,.470]
  ].map(v=>new T.Vector3(...v).applyMatrix4(inverse))
  route.unshift(new T.Vector3(-.201,.0089,-.008))
  pipe(cable,cord,route,.00165,106,7).name = 'Lead over desk edge'
  const end = group(cable,'Loose plug')
  end.position.copy(route.at(-1))
  end.rotation.y = -g.rotation.y
  box(end,rubber,0,0,-.011,.014,.006,.022,.0015,1)
  box(end,trim,0,0,-.025,.0118,.00435,.006,.0005,1)
  box(end,black,0,0,-.028,.0102,.0028,.00024)
}

export function blueLaptop(p) {
  // The front left corner just overhangs the desk, the foot is inset.
  const g = group(p,'Blue laptop and charging cable',2.792,.780,.478,-.49)
  const computer = group(g,'Blue laptop')
  chassis(computer)
  display(computer)
  lead(g)
  return g
}
