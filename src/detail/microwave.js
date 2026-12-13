import * as T from 'three'
import {box, group, mat, rod} from '../kit.js'
import {pi, sheet, slab, turn} from '../common/forms.js'

const {sin,cos,min,max,hypot} = Math
const bottom=.054, top=.325, mid=(top+bottom)/2

function texture(data,w,h) {
  const map=new T.DataTexture(data,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

// Two offset rows in one repeating cell. Filter the holes into the average
// screen colour at a distance instead of drawing thousands of small discs.
let perforations
function screenMap() {
  if(perforations) return perforations
  const w=32,h=56,data=new Uint8Array(4*w*h)
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const x=i+.5,y=j+.5
    const r=hypot(y<28?min(x,w-x):x-16,y%28-14)
    const c=r<10.3?251:r<11.4?121:163
    data.set([c,c,c,255],4*(i+w*j))
  }
  perforations=texture(data,w,h)
  perforations.wrapS=perforations.wrapT=T.RepeatWrapping
  perforations.repeat.set(1/.0021,1/.00364)
  return perforations
}

// Follow a folded steel skin from the side return, around the crown and
// down the rolled lip to the glass. The narrow ends meet at the door seam.
function fascia(p,steel,x0,x1,left,right,fixed) {
  const outer=(t,z,a)=>[x0+t*(fixed?.002:.008), x1-t*(fixed?.016:.002),
    .001+.007*t,.424-.007*t,.008-.006*t,z,a]
  const inner=(t,z,a)=>[left-t*(fixed?.0015:.005), right+t*(fixed?.005:.0015),
    bottom-.006*t,top+.006*t,.012+.006*t,z,-a]
  const rings=[
    outer(0,.331,90),outer(0,.359,90),outer(.08,.365,68),outer(.30,.370,45),
    outer(.62,.373,22),outer(1,.374,0),inner(1,.374,0),inner(.55,.3735,18),
    inner(.19,.372,42),inner(0,.369,90),inner(0,.364,90)
  ]
  const steps=5, count=4*(steps+1)
  function normal(i) {
    const k=i%count, a=(Math.floor(k/(steps+1))+k%(steps+1)/steps)*pi/2
    return [cos(a),sin(a)]
  }
  const frame=sheet(p,steel,count,rings.length-1,(u,v,i,j)=>{
    const [l,r,b,t,radius,z]=rings[j], [nx,ny]=normal(i)
    const corner=Math.floor(i%count/(steps+1))
    const x=(corner===0 || corner===3?r-radius:l+radius)+radius*nx
    const y=(corner<2?t-radius:b+radius)+radius*ny
    const fold=(.374-z)*Math.sign(rings[j][6])
    return [x,y,z,x+nx*fold,y+ny*fold]
  })
  // Long flats adjoining millimetre radii need independent tangent normals.
  const n=frame.geometry.attributes.normal
  rings.forEach((row,j)=>{
    const a=row[6]*pi/180
    for(let i=0;i<=count;i++) {
      const [x,y]=normal(i)
      n.setXYZ(i+j*(count+1),x*sin(a),y*sin(a),cos(a))
    }
  })
  frame.name=fixed?'Formed control surround':'Rolled stainless door'
}

function glazing(p,left,right) {
  const w=right-left, x=(left+right)/2
  box(p,mat('screen',{color:0x19191b,roughness:.142,metalness:.12}),
    x,mid,.350,w+.005,top-bottom+.009,.033,.002,2)
  const glass=mat('smoke',{color:0xffffff,map:screenMap(),roughness:.184,metalness:.13,
    vertexColors:true,userData:{bakeColor:0x403e3b}})
  // Subtle depth inside the unlit cavity. Keep the continuous specular
  // surface of the glass over both the perforated area and the black frit.
  const cols=[-1,-.982,-.937,-.84,-.58,0,.58,.84,.937,.982,1]
  const rows=[-1,-.96,-.88,-.78,-.66,-.58,-.49,0,.67,.86,.97,1]
  const levels=[.37,.56,.69,.68,.88,.85,.79,.91,1,.88,.62,.39]
  const colors=[], tint=new T.Color(0x5b5751)
  const pane=sheet(p,glass,cols.length-1,rows.length-1,(u,v,i,j)=>{
    const a=cols[i], b=rows[j]
    const inset=Math.max(0,(Math.abs(b)-.9)*10)**2
    const px=a*((w-.070)/2-.009*inset), py=b*.109
    const side=1-.59*Math.abs(a)**15
    const plate=(j===4 || j===5) ? max(0,1-1.3*a*a)*.14 : 0
    const brightness=side*levels[j]+plate
    colors.push(tint.r*brightness,tint.g*brightness,tint.b*brightness)
    return [x+.005+px,mid-.004+py,.3668,px,py]
  })
  pane.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  pane.name='Perforated screen behind smoked glass'
}

function pull(p,x) {
  const g=group(p,'Brushed tube with cast end shoes',x,mid,.401)
  const satin=mat('steel',{color:0xd7d5d0,roughness:.29,metalness:.68})
  const alloy=mat('aluminum',{color:0xc4c2bd,roughness:.35,metalness:.61})
  rod(g,satin,0,-.092,0,0,.092,0,.011,.011,24)
  for(const s of [-1,1]) {
    const foot=group(g,'Grip collar',0,s*.091)
    if(s<0) foot.rotation.z=pi
    box(foot,'black',0,.027,-.034,.026,.042,.004,.0016,1)
    box(foot,alloy,0,.0265,-.018,.023,.041,.036,.006,3)
    turn(foot,'blackMetal',0,0,0,[[.011,0],[.0114,.0006],[.0114,.0023]],20)
    turn(foot,alloy,0,0,0,[[.0114,.0023],[.0119,.003],[.0119,.045],
      [.0115,.047],[.0095,.048],[.0003,.048]],24)
  }
}

// Centreline strokes on a 4 x 6 grid, ordered from the top left. The
// membrane and the small warranty label share a single mipmapped print.
const strokes={
  0:'103041453616050110',1:'022026 0646',2:'0110304142230646',
  3:'003041423313 334445361605',4:'36300444',5:'400003334445361605',
  6:'403010010516364544331303',7:'004016',8:'103041423313020110 1304051636454433',
  9:'434130100102133343453616', '+':'2125 0343',
  A:'060110304146 0444', B:'06003041423303 3344453606', C:'4130100105163645',
  D:'06003041453606',E:'40000646 0333',F:'400006 0333', G:'41301001051636454323',
  H:'0006 0343 4046', I:'0040 2026 0646',K:'0006 4004 1246',L:'000646',
  M:'0600234046',N:'06004640',O:'103041453616050110',P:'06003041423303',
  R:'06003041423303 2346',S:'413010010213334445361605',T:'0040 2026',
  U:'000516364540',V:'002640',W:'0005234540',X:'0046 4006',Y:'002340 2326',Z:'00400646'
}
const printHeight=312
let printMap
function legends() {
  if(printMap) return printMap
  const scale=4, w=80*scale, h=printHeight*scale, data=new Uint8Array(4*w*h)
  const white=0xeeeae1, silver=0xb4b2b0
  function pixel(x,y,c) {
    const k=4*(x+w*(h-1-y))
    data[k]=c>>16; data[k+1]=c>>8; data[k+2]=c; data[k+3]=255
  }
  function rect(cx,cy,width,height,c) {
    for(let j=Math.round((cy-height/2)*scale);j<(cy+height/2)*scale;j++)
      for(let i=Math.round((cx-width/2)*scale);i<(cx+width/2)*scale;i++) pixel(i,j,c)
  }
  function label(text,x,y,size,color=white) {
    const unit=size*scale/6, radius=unit*.54
    for(let i=0;i<text.length;i++) {
      const x0=x*scale+unit*((i-(text.length-1)/2)*6.6-2), y0=y*scale-3*unit
      for(const path of strokes[text[i]].split(' ')) {
        for(let j=2;j<path.length;j+=2) {
          const ax=x0+path[j-2]*unit, ay=y0+path[j-1]*unit
          const dx=(path[j]-path[j-2])*unit, dy=(path[j+1]-path[j-1])*unit
          const count=Math.ceil(hypot(dx,dy))
          for(let k=0;k<=count;k++) {
            const cx=ax+dx*k/count,cy=ay+dy*k/count
            for(let v=Math.ceil(cy-radius);v<=cy+radius;v++)
              for(let u=Math.ceil(cx-radius);u<=cx+radius;u++)
                if((u-cx)**2+(v-cy)**2<=radius**2) pixel(u,v,color)
          }
        }
      }
    }
  }
  rect(40,h/scale/2,80,h/scale,0x121316)
  const key=(s,x,y,size=3.2)=>label(s,x,y,size)
  for(const y of [55,98,121,204,242]) rect(40,y,63,.35,0x696767)
  for(const [i,words] of ['POPCORN POTATO PIZZA','REHEAT COOK DEFROST'].entries()) {
    words.split(' ').forEach((word,j)=>key(word,17+j*23,67+19*i,2.75))
  }
  for(const [i,word] of ['TIME','POWER','TIMER'].entries()) key(word,17+23*i,110)
  for(let j=0;j<4;j++) for(let i=0;i<3;i++) {
    const x=17+23*i, y=136+18*j
    if(j===3 && i!==1) {
      key(i?'SEC':'CLOCK',x,y+(i?3:0))
      if(i) key('+30',x,y-2)
    } else {
      rect(x,y,17,14,0x1c1d20)
      key(j===3?'0':String(j*3+i+1),x,y,6.5)
    }
  }
  for(const i of [0,1]) {
    const x=24+32*i
    rect(x,221,27,20,0x292a2c)
    label(i?'CANCEL':'START',x,221,3.6)
    rect(x,230,22,.8,i?0xac574c:0xa8b9a6)
  }
  key('FAN',17,254); key('HOLD',40,254); key('LIGHT',63,254)
  rect(40,293,69,22,0x424349)
  rect(40,293,65,19,0x25252a)
  label('10',21,293,11)
  label('YEAR',51,290,4.5)
  label('LIMITED',51,297,3.2,silver)
  printMap=texture(data,w,h)
  return printMap
}

function controls(p,x) {
  const g=group(p,'Touch controls and smoked display',x,0,0)
  const ink=legends()
  function print(y,z,w,h,offset,roughness,bakeColor) {
    const paper=mat(0xffffff,{map:ink,roughness,userData:{bakeColor}})
    const face=sheet(g,paper,1,1,(u,v)=>[(u-.5)*w,y+(v-.5)*h,z,u,1-(offset+(1-v)*h*1000)/printHeight])
    face.name=offset?'Warranty label':'Membrane keypad'
  }
  box(g,'screen',0,mid,.35,.086,.279,.033,.002,1)
  print(mid,.3668,.080,.272,0,.16,0x242427)
  // The adjoining range has a green clock. This LCD appears dark at 1:12.
  slab(g,'black',0,.295,.367,.062,.002,.041,.005,.0006,3).rotation.x=pi/2
  slab(g,mat('smoke',{color:0x49423a,roughness:.19,metalness:.16}),
    0,.295,.368,.057,.0013,.036,.003,.0004,3).rotation.x=pi/2
  box(g,'black',0,.025,.374,.076,.028,.0014,.0006,1)
  print(.025,.3749,.075,.027,279.5,.41,0x666565)
}

function hood(p,w) {
  const g=group(p,'Hood filters and work light')
  const grille=mat(0x686762,{map:screenMap(),roughness:.55,metalness:.42,userData:{bakeColor:0x50504c}})
  box(g,'blackMetal',0,.008,.169,w-.017,.009,.324,.003,2)
  for(const s of [-1,1]) {
    const x=s*.208
    box(g,'steel',x,.0048,.165,.24,.006,.232,.002,1)
    box(g,grille,x,.0019,.165,.228,.002,.22)
    for(let j=-3;j<=3;j++) box(g,'blackMetal',x,.001,.165+.029*j,.23,.002,.0025)
    box(g,'aluminum',x,.002,.268,.043,.004,.015,.0012,1)
  }
  box(g,'black',0,.005,.261,.146,.007,.068,.003,1)
  const lens=mat('plastic',{color:0xbbb7ac,roughness:.36})
  box(g,lens,0,.003,.261,.124,.004,.056,.0018,2)
  sheet(g,lens,60,1,(u,v,i)=>[(u-.5)*.116,i%2?0:.0011,.235+v*.052],.116,.052)
  for(const s of [-1,1]) rod(g,'steel',s*.067,.0007,.261,s*.067,.003,.261,.0026,.003,8)
  for(let i=-4;i<=4;i++) {
    box(g,'black',0,.003,.121+i*.015,.134,.003,.009)
    box(g,'blackMetal',0,.0026,.116+i*.015,.135,.003,.004,.001,1).rotation.x=.32
  }
}

export function microwave(p,f) {
  const g=group(p,'Microwave · vent grille and keypad',f.rangeX,1.435,f.wall)
  const w=f.rangeW-.012, half=w/2, seam=half-.104, pad=half-.058
  const steel=mat('steel',{color:0xd2d0cc,roughness:.34,metalness:.59})
  const side=mat('steel',{color:0x9d9d99,roughness:.45,metalness:.56})
  box(g,side,0,.216,.165,w-.003,.412,.33,.006,2)
  box(g,'rubber',0,.212,.333,w-.002,.421,.010,.004,1)
  box(g,'blackMetal',0,.212,.348,w-.02,.406,.028,.005,1)
  const left=.017-half, right=seam-.007
  fascia(g,steel,-half,seam-.0015,left,right,false)
  fascia(g,steel,seam+.0015,half,pad-.039,pad+.035,true)
  glazing(g,left,right)
  pull(g,seam-.016)
  controls(g,pad)
  hood(g,w)
  box(g,'aluminum',0,.369,.375,.079,.026,.003,.0012,2)
  box(g,mat(0x58585d,{metalness:.38,roughness:.4}),0,.369,.3765,.075,.022,.002,.0008,1)
  return g
}
