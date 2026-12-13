import * as T from 'three'
import { box, group, mat, mesh, pipe } from '../kit.js'
import { disc, pi, tau, turn } from '../common/forms.js'

const resin = (color, roughness=.32, metalness=0) => mat(color,{roughness,metalness})
const white=resin(0xf5f4ee), black=resin(0x20232a), rubber=resin(0x272931,.58)
const silver=resin(0xc7c8ca,.29,.69), lime=resin(0xb5cb22), blue=resin(0x275ba6)
const mm=.001

// A single sheet of original packaging. Horizontal zero is the front of
// each mould. Keep a gutter around the print so mipmaps can soften the type.
const stock = {
  plum:0xf1eee9, stick:0xf6f4f2, charcoal:0x212127, foam:0x24262b,
  paste:0x21529d, rinse:0x2881b7, lotion:0xf3f2ee, violet:0x8c749f,
  butter:0xf7efaa, foil:0xe5e4df, marine:0x132e67, tide:0x7d9895
}
const tileW=320, tileH=256, width=3*tileW, height=4*tileH
let atlas
function packaging() {
  if (atlas) return atlas
  const pixels=new Uint8Array(width*height*4)
  for (const [k,[name,base]] of Object.entries(stock).entries()) {
    const ox=k%3*tileW+160, oy=Math.floor(k/3)*tileH+8
    function rect(c,x,y,w,h) {
      const color=[c>>16,c>>8&255,c&255,255]
      for (let j=y;j<y+h;j++) {
        let i=4*((oy+j)*width+ox+x)
        for (let a=0;a<w;a++,i+=4) pixels.set(color,i)
      }
    }
    function oval(c,x,y,w,h,tilt=0) {
      for (let j=1-h;j<h;j++) {
        const r=Math.round(w*Math.sqrt(1-(j/h)**2))
        rect(c,x-r+Math.round(tilt*j),y+j,r*2,1)
      }
    }
    function copy(c,x,y,w,n,step=4) {
      for (let j=0;j<n;j++) {
        const end=x+w-(j*13+k*5)%Math.floor(w*.32)
        for (let a=x;a<end;) {
          const d=3+Math.abs(a*3+j*7)%11
          rect(c,a,y+j*step,Math.min(d,end-a),step>5?2:1)
          a+=d+2
        }
      }
    }
    function bars(x,y) {
      rect(cream,x-3,y-4,42,28)
      for (let j=0;j<35;j+=3) rect(ink,x+j,y,1+j%2,18+j%3)
    }
    const cream=0xf9f8f1, ink=0x363940, gray=0x777578
    rect(base,-160,-8,320,256)
    switch (name) {
      case 'plum':
        rect(0x79306f,-92,112,171,96)
        rect(0x652b68,-92,112,171,17)
        oval(0xa55890,24,161,9,38,.37)
        copy(cream,-49,141,55,5,6)
        copy(gray,-46,31,89,12)
        break
      case 'stick':
        rect(0x49384a,-53,180,106,6)
        copy(ink,-48,194,87,3)
        copy(0x514451,-40,36,79,7,5)
        for (let j=0;j<4;j++) rect(ink,-34+j*19,91,5+j%3,63-j*6)
        break
      case 'charcoal':
        rect(0xe5e4dc,-31,32,62,103)
        copy(ink,-26,90,55,9)
        copy(gray,-25,48,51,6)
        rect(0x407d79,-34,142,64,9)
        break
      case 'foam':
        rect(0xb13b35,-160,0,320,83)
        rect(0x181a1c,-160,83,320,6)
        copy(0xc4beb5,-58,99,108,12)
        copy(0x878683,-59,155,115,7)
        rect(0x928e83,-56,137,101,4)
        oval(0xe0ccad,30,62,9,14)
        oval(0x7a2f26,30,62,5,9)
        copy(0xf9dac2,-48,17,96,6)
        bars(62,111)
        break
      case 'paste':
        rect(0x297a3a,-160,0,320,100)
        rect(0x4b9c42,-160,100,320,14)
        for (let j=0;j<240;j++) {
          rect(0x67b2ce,Math.round(-43+12*Math.sin(j*.041)),j,6,1)
        }
        oval(0xf4f7ed,10,175,21,51,-.25)
        oval(0x2667bc,10,175,16,46,-.25)
        oval(0xec4242,16,191,7,25,-.30)
        for (let j=0;j<6;j++) oval(cream,1,36+12*j,14,4,-.54)
        copy(cream,37,146,33,13)
        break
      case 'rinse':
        rect(0xeeeae3,-160,21,320,195)
        for (const y of [25,205]) rect(0xcc6335,-160,y,320,5)
        rect(0x365750,-160,197,320,5)
        rect(0x215b41,-35,158,33,37)
        oval(cream,-18,174,6,11,.27)
        copy(ink,-67,43,61,24)
        copy(gray,6,99,60,22)
        for (const x of [14,33,52]) oval(0x7d9962,x,87,6,8)
        bars(14,44)
        break
      case 'lotion':
        for (let j=64;j<206;j++) {
          const left=Math.round(47-(j-64)*.36)
          rect(0x1899b5,left,j,51-left,1)
        }
        rect(ink,-58,170,47,6)
        rect(0x994a58,-58,180,25,4)
        for (let j=0;j<7;j++) rect(j<4?ink:cream,-55+j*13,145,9,16-j%3*3)
        copy(gray,-55,76,70,13)
        rect(0x4b535a,-55,49,80,5)
        copy(ink,-55,29,90,4)
        copy(gray,74,60,62,31)
        break
      case 'violet':
        rect(0x765d88,-160,2,320,57)
        rect(0xc6b8bc,-160,130,320,28)
        copy(0x5c5262,-42,135,92,4)
        copy(0xd4bfd2,-38,77,78,8)
        rect(0x665473,-160,226,320,4)
        break
      case 'butter':
      case 'foil': {
        const yellow=name==='butter'
        const type=yellow?0x746832:0x5b5b5e
        copy(type,-47,118,96,17)
        rect(type,-46,106,63,4)
        copy(type,-46,74,90,6)
        if (yellow) bars(-25,40)
        else rect(0x3a393a,-39,42,78,6)
        copy(type,-40,191,78,3)
        break
      }
      case 'marine':
      case 'tide': {
        const deep=name==='marine'
        oval(0xdae6b6,0,116,60,103)
        oval(0x1f442e,0,116,58,100)
        oval(deep?0x286339:0x188281,3,101,51,76,.08)
        oval(0xb8d548,-3,184,40,21,.15)
        for (let j=0;j<7;j++) oval(cream,-41+j*13,144+j*2,5,12,.17)
        rect(0xe6edce,-36,116,77,6)
        copy(cream,-35,79,74,5,6)
        oval(deep?0xb83961:0x76c6c4,1,61,27,8)
        break
      }
    }
  }
  atlas=new T.DataTexture(pixels,width,height)
  atlas.name='Vanity · printed wraps'
  atlas.colorSpace=T.SRGBColorSpace
  atlas.minFilter=T.LinearMipmapLinearFilter
  atlas.magFilter=T.LinearFilter
  atlas.generateMipmaps=true
  atlas.anisotropy=4
  atlas.needsUpdate=true
  return atlas
}

// Sections in millimetres along the long axis of the package. The optional
// offset bows the handle or pinches a flattened tube against its support.
// Duplicate the cap rims so their normals do not soften the straight sides.
function mould(parent,finish,rows,n=20,power=2) {
  const tile=Object.keys(stock).indexOf(finish)
  const [low,high]=[rows[0][0],rows.at(-1)[0]]
  const pos=[],uv=[],idx=[]
  function vertex(x,y,z,u,v) {
    pos.push(x*mm,y*mm,z*mm)
    if (tile>=0) uv.push(((tile%3)*tileW+8+304*u)/width,
      (Math.floor(tile/3)*tileH+8+240*v)/height)
    else uv.push(u*tau*rows[1][1]*mm,v*(high-low)*mm)
  }
  for (const [j,[y,w,d=w,offset=0]] of rows.entries()) {
    for (let i=0;i<=n;i++) {
      const a=(i/n-.5)*tau, s=Math.sin(a), c=Math.cos(a)
      const f=(Math.abs(s)**power+Math.abs(c)**power)**(-1/power)
      // A few soft longitudinal dents on the exposed side of the used tubes.
      // The lower seam and the contact line on the counter stay straight.
      const crease=finish==='foil'||finish==='butter'||finish==='paste'
      const wrinkle=crease && c>0 && y>7 && y<118 ?
        Math.sin(pi*(y-7)/111)*c*(Math.sin(5*a+.15*y)+.56*Math.cos(8*a-.044*y)) : 0
      vertex(w*f*s,y,d*f*c+offset+wrinkle,i/n,(y-low)/(high-low))
      if (i===n || j===rows.length-1) continue
      const l=j*(n+1)+i, r=l+n+1
      idx.push(l,l+1,r,r,l+1,r+1)
    }
  }
  for (const j of [0,rows.length-1]) {
    const k=pos.length/3, [y,w,d=w,offset=0]=rows[j]
    vertex(0,y,offset,.5,j?1:0)
    for (let i=0;i<n;i++) {
      const b=3*(j*(n+1)+i), x=pos[b]/mm, z=pos[b+2]/mm
      vertex(x,y,z,.5+.2*x/w,(j?1:0)+.018*(z-offset)/d)
      const a=k+1+i, next=k+1+(i+1)%n
      if (j) idx.push(k,a,next)
      else idx.push(k,next,a)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  const normal=geometry.attributes.normal, a=new T.Vector3(), b=new T.Vector3()
  for (let j=0;j<rows.length;j++) {
    const i=j*(n+1)
    a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+n)).normalize()
    normal.setXYZ(i,a.x,a.y,a.z)
    normal.setXYZ(i+n,a.x,a.y,a.z)
  }
  if (tile>=0) {
    const skin=new T.MeshStandardMaterial({map:packaging(),roughness:finish==='foil'?.39:.31,
      metalness:finish==='foil'?.26:0})
    skin.name='Vanity · '+finish
    skin.userData.bakeColor=({rinse:0xb5c8ca,foam:0x72433e,plum:0xd4afc6})[finish]??stock[finish]
    finish=skin
  }
  return mesh(parent,finish,geometry)
}

function flat(parent,name,x,y,z,yaw=0) {
  const g=group(parent,name,x,y,z,yaw)
  g.rotation.order='YXZ'
  g.rotation.x=-pi/2
  return g
}

// Clear, pinched-waist bottles between the toothbrush caddy and the east tap.
// Each pool of soap has a horizontal free surface under the clear shoulders.
function soaps(p) {
  const pet=mat('glass',{color:0xc8d9d7,opacity:.22,roughness:.18})
  const frost=mat('glass',{color:0xe7e5df,opacity:.54,roughness:.25})
  const neck=resin(0xc3c7c3,.25)
  for (const deep of [true,false]) {
    const g=deep?group(p,'Cobalt soap',8.004,0,-.216,.07)
                :group(p,'Sea glass soap',8.085,0,-.184,-.36)
    const belly=[[0,25,18],[1,30,21],[5,33,23],[23,37,27],[43,39,28],
      [59,38,27],[75,34,24],[90,28,20]]
    const shoulder=deep?[[105,23,18],[114,24,18],[124,31,20],[138,32,21],
      [148,27,18],[155,15,13],[158,12,11]]:[[102,26,19],[116,25,18],
      [126,22,16],[133,15,13],[136,12,11]]
    mould(g,pet,[...belly,...shoulder])
    const liquid=belly.slice(0,deep?7:8).map(([y,w,d])=>[Math.max(1,y+.7),w-1.4,d-1.4])
    liquid.push(deep?[81,30,21]:[97,25.4,17.5])
    mould(g,deep?'marine':'tide',liquid)
    const h=shoulder.at(-1)[0]*mm
    disc(g,neck,0,h-.004,0,.0115,.008,14)
    turn(g,frost,0,h,0,[[.010,.001],[.012,.001],[.013,.002],[.013,.013],[.012,.015],
      [.009,.015],[.009,.019],[.006,.020],[0,.020]],14)
    if (deep) {
      const rose=resin(0xd35c84,.36)
      const seal=group(g,'Pink neck seal',0,.132,.0208)
      mould(seal,rose,[[-9,10,1],[-6,16,1.2],[0,18,1.3],[6,16,1.2],[9,10,1]],12)
      for (const y of [-.002,.002]) box(seal,white,0,y,.0014,.018,.0014,.00045)
    }
  }
}

// Short, broad dark shaver lying across the back strip of the west basin.
function shaver(p) {
  const g=flat(p,'Black shaver and guard',7.544,.017,-.204,-pi/2)
  mould(g,black,[[10,15,11],[16,17,15],[27,16,17],[62,15,15],
    [92,16,16],[126,19,17],[149,18,16],[157,15,12],[160,11,8]],16,2.8)
  mould(g,rubber,[[0,19,6],[2,21,9],[6,21,11],[12,18,12],[16,16,12]],12,3)
  box(g,silver,0,.001,.006,.038,.002,.005,.0004,1)
  // Silver reveal traces the bottom and two rounded ends of the thumb grip.
  pipe(g,silver,[[.016,.03,-.009],[.016,.031,.004],[.016,.036,.007],
    [.015,.08,.007],[.016,.085,.003],[.016,.085,-.009]],.0013,10,6)
  box(g,rubber,0,.118,.0168,.016,.038,.003,.0014,1)
  box(g,silver,0,.122,.0184,.002,.013,.0005)
  const guard=group(g,'Detachable comb',.035,.11,-.002)
  guard.rotation.z=.12
  box(guard,rubber,0,0,0,.028,.033,.03,.004,2)
  for (let j=-3;j<=3;j++)
    box(guard,black,.018,.0044*j,.007,.012,.0024,.012,.001,1)
}

function westBottles(p) {
  const flosser=group(p,'Black water flosser',7.119,0,-.242,.37)
  mould(flosser,black,[[0,22,25],[2,28,30],[8,30,32],[46,31,32],
    [69,29,30],[93,24,28],[147,23,26],[182,26,27],[189,24,25],[193,18,21]],16,2.7)
  const bezel=resin(0x85888a,.34,.34)
  box(flosser,bezel,0,.123,.027,.021,.109,.004,.0018,2)
  box(flosser,rubber,0,.128,.029,.017,.093,.003,.0014,2)
  for (const y of [.139,.158]) {
    disc(flosser,bezel,0,y,.030,.005,.002,12).rotation.x=pi/2
  }
  disc(flosser,black,-.009,.193,0,.010,.009,12,.005)
  pipe(flosser,black,[[-.009,.202,0],[-.01,.226,0],[-.012,.246,0],
    [-.015,.254,.001],[-.024,.261,.003]],.0025,9,7)
  const dark=group(p,'Narrow dark bottle',7.126,0,-.176,.49)
  mould(dark,'charcoal',[[0,18],[2,22],[5,23],[76,23],[84,21],[90,15],[96,10],[101,10]],16)
  mould(dark,white,[[100,10],[102,12],[131,12],[132,10]],12)
  disc(dark,resin(0x6aa89f),0,.129,0,.0123,.009,12)
  const plum=group(p,'Plum label spray',7.185,0,-.242,.28)
  mould(plum,'plum',[[0,20],[2,24],[7,25],[158,25],[167,24],[174,21],[179,14]],16)
  mould(plum,white,[[178,14],[180,16],[193,16],[195,12],[196,8],[208,8],[211,5]],12)
  box(plum,black,0,.203,.008,.005,.004,.001)
  const stick=group(p,'White pump tube',7.192,0,-.184,.18)
  mould(stick,'stick',[[0,14],[1,18],[4,19],[131,19],[135,18],[137,14]],16)
  mould(stick,white,[[136,14],[138,16],[152,16],[154,14]],12)
  const can=group(p,'Red cap foam can',7.268,0,-.193,.47)
  mould(can,'foam',[[0,30],[1,35],[4,36],[110,36],[119,35],[126,31],[131,25],[133,21]])
  turn(can,silver,0,0,0,[[.034,0],[.0364,.001],[.0364,.003],[.035,.004]],20)
  mould(can,white,[[130,24],[131,28],[135,28],[138,21],[140,17]],16)
  mould(can,resin(0xbb2231,.25),[[139,17],[140,19],[151,18],[154,15],[155,12]],16)
}

function eastBottles(p) {
  const rinse=group(p,'Blue rinse with orange cup',8.349,0,-.186,-.33)
  mould(rinse,'rinse',[[0,35],[1,40],[5,43],[11,44],[18,44],[23,43],
    [158,43],[161,44],[168,44],[177,42],[184,37],[189,29],[192,20],[195,18]],24)
  const cup=resin(0xf27a18,.25)
  mould(rinse,cup,[[194,18],[196,22],[199,22],[200,21],[202,22],
    [232,19],[234,17],[235,14]],20)
  const wash=group(p,'White cleanser with turquoise panel',8.453,0,-.151,-.62)
  mould(wash,'lotion',[[0,34,18],[2,40,23],[6,42,24],[17,42,24],[122,42,24],
    [134,40,23],[141,35,21],[145,27,18],[147,16,14]],24,3.8)
  turn(wash,white,0,0,0,[[.014,.146],[.016,.148],[.016,.161],
    [.015,.163],[.007,.163],[.006,.175]],16)
  const pump=flat(wash,'White pump',0,.177,0,2.88)
  mould(pump,white,[[-10,5,3],[-7,10,5],[0,11,6],[8,9,5],
    [17,6,4,1],[30,4,3,-1],[34,3,2,-2]],12,2.4)
  disc(wash,white,-.008,.168,.030,.003,.006,10)
  disc(wash,rubber,-.008,.1678,.030,.0014,.0004,8)
  const tube=group(p,'Lavender tube',8.562,0,-.239,-.47)
  mould(tube,resin(0x69577a),[[0,18],[1,21],[7,21],[8,20.5],[9,21],[22,21]],16)
  mould(tube,'violet',[[21,20],[23,22],[40,22.5,22],[72,24,19],
    [107,27,14],[139,30,7],[151,31,1],[157,31,.8]],20)
}

// Two matching lime grips, viewed from opposite sides. The heel and belly
// touch the slab while the narrower sprung head curves slightly upward.
function trimmer(p,x,z,yaw,faceUp) {
  const g=flat(p,faceUp?'Lime trimmer':'Lime trimmer · reverse',x,.014,z,yaw)
  mould(g,lime,[[0,7,7],[3,12,12],[9,14,14],[43,15,14],[74,14,13],
    [96,12,10,1],[111,11,8,2],[123,10,7,4],[130,8,5,6]],16,2.4)
  const inset=group(g,'Textured grip')
  if (!faceUp) inset.rotation.y=pi
  mould(inset,rubber,[[4,4,1,faceUp?12:11],[11,9,2,faceUp?13:12],
    [44,10,2,faceUp?13:12],[73,9,2,12],[94,7,2,faceUp?10:8],
    [109,6,2,faceUp?9:5],[122,4,1.5,faceUp?10:2]],12)
  box(g,black,0,.001,.001,.008,.0024,.004,.001,1)
  if (faceUp) {
    box(g,black,0,.09,.012,.009,.017,.003,.0014,2)
    box(g,white,0,.092,.0136,.001,.004,.0004)
  }
  box(g,black,0,.131,.006,.018,.016,.011,.002,1)
  const tip=group(g,'Pivot head',0,.142,.007)
  tip.rotation.x=.17
  box(tip,rubber,0,0,0,.033,.014,.008,.002,1)
  box(tip,lime,0,0,.0036,.035,.012,.003,.001,1)
  box(tip,silver,0,0,.005,.033,.008,.001,.0004,1)
  for (const side of [-1,1]) box(tip,black,0,.003*side,.0056,.031,.0008,.0004)
}

function tubes(p) {
  // The sealed ends drop onto the stone, the round shoulders sit higher.
  const paste=flat(p,'Green and blue toothpaste',7.12,.018,.054,-.082)
  mould(paste,'paste',[[0,25,.7,-17.3],[6,25,1,-17],[14,24,4,-14],
    [36,23,9,-9],[70,21,13,-5],[98,20,16,-2],[130,18,18],
    [152,18,18],[158,17,17],[162,13,13],[164,10,10]],16)
  mould(paste,white,[[163,10],[164,12],[177,12],[179,10]],12)
  trimmer(p,7.169,.027,-.057,false)

  const yellow=flat(p,'Pale yellow squeeze tube',8.565,.0225,-.002,-.024)
  mould(yellow,'butter',[[0,31,.7,-21.8],[7,31,1,-21.5],[12,30,4,-18.5],
    [34,29,10,-12.5],[75,27,17,-5.5],[111,25,21,-1.5],[133,23,22.5],
    [156,22.5,22.5],[162,21,21],[167,17,17]],20)
  mould(yellow,white,[[166,17],[168,20],[182,20],[183,19.3],[184,20],[190,19],[191,17]],16)
  trimmer(p,8.578,.169,.037,true)

  const foil=flat(p,'Rolled silver tube',8.463,.015,.11,.034)
  mould(foil,'foil',[[0,23,1,-10],[5,23,1.3,-11],[18,22,3,-12],
    [36,21,4,-11],[53,20,8,-7],[69,19,8,-7],[85,18,12,-3],
    [120,16,14,-1],[142,15,15],[163,15,15],[168,13,13],[172,8,8]],16)
  mould(foil,black,[[171,8],[173,10],[187,10],[188,9]],12)
  box(foil,silver,0,.0008,-.0105,.047,.005,.006,.0018,1)
  pipe(foil,silver,[[-.004,0,-.011],[-.006,-.013,-.012],[0,-.021,-.013],
    [.006,-.013,-.012],[.004,0,-.011]],.0017,10,6)
}

function brushes(p) {
  const amber=flat(p,'Amber handled brush',7.111,.007,.212,-.058)
  mould(amber,resin(0x84563d,.29),[[0,4,3],[3,8,5],[10,10,7],[30,10,7],
    [61,7,6],[78,6,5],[91,8,6],[101,10,6]],12)
  mould(amber,white,[[96,9,6],[102,13,7],[136,13,7],[141,11,6],[144,6,4]],12,2.5)
  for (let j=0;j<8;j++)
    box(amber,j%3?0xe1d7be:0xd1c9af,0,.104+.0048*j,.009,.021,.004,.011,.0009,1)
  disc(amber,0xc6a778,0,.015,.007,.002,.001,8).rotation.x=pi/2

  // The blue brush has its heel on the counter and its neck over the foil.
  const brush=flat(p,'Blue and white toothbrush',8.54,.0043532,.137,.555)
  brush.rotation.x+=.1485
  mould(brush,blue,[[0,3,2],[4,6,5],[15,7,6],[60,6,5],[84,5,4,1],
    [108,6,4,2],[132,6,4,3],[153,4,3,3],[174,3,2.5,2],
    [181,5,2.5,2],[202,5,2.5,2],[206,3,2,2]],12)
  mould(brush,white,[[71,3,1,4],[88,5,2,4],[109,5,2,5],[132,4,2,6],
    [146,3,1.6,5.5],[159,2,1,5]],10)
  for (let j=0;j<7;j++) {
    const y=.014+.0078*j
    disc(brush,white,0,y,.0059-.00015*j,.0014,.0009,7).rotation.x=pi/2
  }
  for (let j=0;j<6;j++) {
    const dark=j===0 || j===5
    box(brush,dark?blue:j%2?0x93b4df:white,0,.182+.004*j,.0088,
      .008,.0035,dark?.011:.009,.00065,1)
  }
}

function contacts(p) {
  const g=group(p,'Green and white lens case',8.522,0,.186,.94)
  box(g,white,0,.005,0,.033,.004,.014,.0014,1)
  for (const s of [-1,1]) {
    const x=.015*s
    disc(g,white,x,0,0,.0105,.009,14,.012)
    turn(g,s<0?resin(0x78cf98):white,x,0,0,[[.012,.008],[.014,.009],[.014,.014],
      [.013,.015],[.0115,.0154],[.0105,.0149],[0,.0149]],16)
  }
}

export function buildToiletries(parent) {
  const p=group(parent,'Vanity · toiletries',0,.873,0)
  westBottles(p)
  shaver(p)
  soaps(p)
  eastBottles(p)
  tubes(p)
  brushes(p)
  contacts(p)
  return p
}
