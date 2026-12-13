import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { disc, pi, tau, turn } from '../common/forms.js'

const mm = .001
const resin = (color,roughness=.31,metalness=0) => mat(color,{roughness,metalness})
const milk = resin(0xf4f2e9), alloy = resin(0xd5d1d7,.23,.57)
const orange = resin(0xf58218,.27), red = resin(0xc60622,.24)

// One wrap per mould. Keep printing on the actual skin of the plastic so
// silhouettes and shadows stay clean even at grazing angles. The artwork is
// invented. The bright stock and two blocks of ink on the tipped bottle are
// especially visible from the threshold.
const stock = {
  pearl:0xf0eee7, lagoon:0x729da4, oat:0xf8eed9, refill:0xe3e3d7,
  pewter:0x96949d, mint:0xf3f6f2, berry:0x381e30, ruby:0xda0627,
  violet:0xae88cb, lilac:0xb198d5
}
let atlas
function wrappers() {
  if (atlas) return atlas
  const w=1024, h=1280, pixels=new Uint8Array(w*h*4)
  for (const [i,[name,color]] of Object.entries(stock).entries()) {
    // Origin at front centre, 16 pixels of bleed on all four sides.
    const ox=512*(i%2)+136, oy=256*Math.floor(i/2)+16
    function rect(ink,x,y,width,height) {
      for (let j=0;j<height;j++) {
        let a=4*((oy+y+j)*w+ox+x)
        for (let k=0;k<width;k++) {
          pixels[a++]=ink>>16; pixels[a++]=ink>>8; pixels[a++]=ink; pixels[a++]=255
        }
      }
    }
    function oval(ink,x,y,rx,ry,slant=0) {
      for (let j=1-ry;j<ry;j++) {
        const span=Math.round(rx*Math.sqrt(1-(j/ry)**2))
        rect(ink,x-span+Math.round(j*slant),y+j,2*span,1)
      }
    }
    function lines(ink,x,y,width,n,stride=4) {
      for (let j=0;j<n;j++) rect(ink,x,y+j*stride,width-(j*11+3)%17,1)
    }
    rect(color,-136,-16,512,256)
    const white=0xf7f5ef, graphite=0x45434a
    // A compact instruction panel on the reverse, clear of the UV seam.
    const type=i===6||i===7?0xe0beab:0x635e6b
    lines(type,200,49,79,9)
    lines(type,200,97,79,15)
    rect(type,200,164,34,3)
    switch (name) {
      case 'pearl':
        lines(0x807a79,-42,109,83,10)
        rect(0xb5afa4,-46,95,92,8)
        for (const x of [-29,-10,9]) oval(graphite,x,78,5,5)
        rect(0x37333a,6,19,52,6)
        lines(0x827e7d,6,30,50,4)
        break
      case 'lagoon':
        oval(0x689298,0,112,50,65)
        oval(0xc3d8cb,-11,137,8,23,-.34)
        oval(0xa6cdc7,12,127,9,17,.57)
        rect(0x305966,-34,94,68,6)
        lines(0x436b70,-28,60,57,6)
        break
      case 'oat':
        rect(0xefe2c8,-42,44,84,100)
        oval(0xdfb064,0,129,11,8)
        rect(graphite,-37,105,74,7)
        rect(0x473f37,-27,96,54,4)
        rect(0xc7a371,-35,75,70,12)
        lines(0x755a45,-27,51,54,5)
        break
      case 'refill':
        rect(0xf1efe5,-59,31,118,139)
        oval(0x82b9cd,34,141,25,29,.38)
        oval(0x5899b9,47,153,13,18,.42)
        rect(0x35495d,-49,118,60,9)
        lines(0x495e73,-48,84,85,6)
        rect(0xb0c9cd,-49,44,99,21)
        break
      case 'pewter':
        rect(0x25262c,-43,60,86,84)
        rect(0x474653,-60,52,6,100)
        for (let j=0;j<6;j++) rect(0x484452,-72,58+14*j,8,9)
        rect(0xd7d3d3,-31,121,62,4)
        rect(0xbbb4bd,-20,112,40,2)
        rect(0x978ca5,-42,96,84,3)
        lines(0xa9a4aa,-31,70,62,5)
        break
      case 'mint':
        oval(0xb3dbd2,-23,105,21,60,.29)
        oval(0x69b6a9,-25,116,13,52,.38)
        rect(0x315569,-16,134,62,9)
        lines(0x507379,-9,82,60,9)
        rect(0x64b7ad,-52,38,105,10)
        break
      case 'berry':
        rect(0x592036,-120,38,480,97)
        rect(0xe69a34,-120,109,480,18)
        rect(0xecbd80,-120,104,480,3)
        oval(0x963f47,0,69,46,27)
        rect(0xf8d99d,-31,71,62,6)
        lines(0xefb683,-26,49,52,4)
        break
      case 'ruby':
        oval(0xb30924,0,112,52,76)
        oval(0xc20c2a,0,113,49,73)
        rect(0xe6b5a7,-30,133,60,4)
        rect(0xf1dcd1,-21,122,42,3)
        lines(0xf0797d,-29,62,59,6)
        break
      case 'violet':
        oval(0xb998d4,0,112,48,74)
        rect(0x4c355f,-38,138,76,6)
        rect(0x674777,-29,129,58,3)
        for (const side of [-1,1]) {
          oval(0x9263ab,side*16,91,8,23,.48*side)
          oval(0xd1afd8,side*10,79,6,13,.69*side)
        }
        lines(0x75558c,-30,45,60,4)
        break
      case 'lilac':
        rect(0xa387c5,-57,19,114,172)
        lines(0x634a84,-50,27,105,12)
        rect(0xe0d7e7,-6,49,23,46)
        lines(0x776094,-4,52,22,10)
        rect(0x856aa2,-45,104,94,25)
        lines(0xd0b9df,-39,108,81,5)
        lines(0x624a76,-45,136,90,12)
        rect(0xede7ee,-45,151,55,30)
        for (let k=0;k<48;k+=3) rect(0x80758e,-42+k,157,1+(k%2),18)
        rect(0xd2bfdf,-42,129,30,23)
        for (const x of [-36,-27,-18]) oval(0x645477,x,141,3,4)
        break
    }
  }
  atlas=new T.DataTexture(pixels,w,h)
  atlas.name='Shower toiletries · abstract wraps'
  atlas.colorSpace=T.SRGBColorSpace
  atlas.minFilter=T.LinearMipmapLinearFilter
  atlas.magFilter=T.LinearFilter
  atlas.anisotropy=4
  atlas.generateMipmaps=true
  atlas.needsUpdate=true
  return atlas
}

// Sections are [height, half width, half depth, centre offset in Z] in mm.
// The same loft works along a pump nose after a quarter turn. A small fan
// closes each end without collapsed rings at the poles.
function loft(parent,finish,rows,power,n,wrap=-1) {
  const pos=[], uv=[], idx=[], last=rows.length-1
  const h=rows[last][0], painted=wrap>=0
  const col=wrap%2, row=Math.floor(wrap/2)
  function vertex(x,y,z,u,v) {
    pos.push(x*mm,y*mm,z*mm)
    if (painted) uv.push((col*512+16+u*480)/1024,(row*256+16+v*224)/1280)
    else uv.push(u*rows[1][1]*tau*mm,v*h*mm)
  }
  for (let j=0;j<=last;j++) {
    const [y,w,d=w,dz=0]=rows[j]
    for (let i=0;i<=n;i++) {
      const u=i/n, a=(u-.25)*tau, s=Math.sin(a), c=Math.cos(a)
      const f=(Math.abs(s)**power+Math.abs(c)**power)**(-1/power)
      vertex(w*s*f,y,d*c*f+dz,u,y/h)
      if (i===n || j===last) continue
      const l=j*(n+1)+i, r=l+n+1
      idx.push(l,l+1,r,r,l+1,r+1)
    }
  }
  for (const j of [0,last]) {
    const k=pos.length/3, r=j*(n+1), y=rows[j][0]
    vertex(0,y,rows[j][3]??0,.5,y/h+(j?.025:-.025))
    for (let i=r;i<r+n;i++) {
      if (j) idx.push(k,i,i+1)
      else idx.push(k,i+1,i)
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  const normal=geom.attributes.normal, a=new T.Vector3(), b=new T.Vector3()
  for (let j=0;j<=last;j++) {
    const i=j*(n+1)
    a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+n)).normalize()
    normal.setXYZ(i,a.x,a.y,a.z)
    normal.setXYZ(i+n,a.x,a.y,a.z)
  }
  return mesh(parent,finish,geom)
}

function bottle(parent,name,key,x,z,yaw,rows,power=2,roughness=.34,metalness=0) {
  const g=group(parent,name,x,0,z,yaw)
  // Keep the atlas pixels out of the shared material cache's JSON key.
  const skin=new T.MeshStandardMaterial({map:wrappers(),roughness,metalness})
  skin.name='Shower wrap · '+key
  skin.userData.bakeColor=stock[key]
  loft(g,skin,rows,power,24,Object.keys(stock).indexOf(key))
  return group(g,'Closure',0,rows.at(-1)[0]*mm)
}

// Captive collar, sliding plunger, thumb pad and downturned outlet.
function pump(neck,yaw,collar,head,reach,lift,r=17,width=13) {
  const g=group(neck,'Pump',0,0,0,yaw-neck.parent.rotation.y)
  turn(g,collar,0,0,0,[
    [13,-1],[r,.7],[r,3],[r-.8,3.6],[r,4.1],[r,15],
    [r-.7,16.6],[r-2,17.3],[10,17.8],[9,20.6],[8,21.4],[5,21.4]
  ].map(([x,y])=>[x*mm,y*mm]),14)
  disc(g,head,0,.020,0,.0066,(lift-20)*mm,12,.006)
  const arm=loft(g,head,[
    [-13,3,2,1],[-11,width*.68,5],[-6,width,7],[1,width,7.4],
    [9,width*.88,6.7],[reach*.53,width*.55,4.7,-1],
    [reach-6,4.6,3.8,.1],[reach-1,4.1,3.7,1.3],[reach,3,2.4,1.4]
  ],2.7,12)
  arm.rotation.x=pi/2
  arm.position.y=lift*mm
  const y=(lift-7.2)*mm, z=(reach-3.7)*mm
  disc(g,head,0,y,z,.0031,.004,10,.0036)
  disc(g,0x43393e,0,y-.0002,z,.00165,.0004,8)
}

function west(parent) {
  const pearl=bottle(parent,'Pearl white round bottle','pearl',6.279,-.163,.48,[
    [0,36],[.8,40],[3,43],[8,44],[143,44],[163,43.5],[175,41],
    [186,35],[193,26],[196,19],[198,16],[200,15]
  ],2,.32,.08)
  pump(pearl,1.19,resin(0xb6aaa0,.36,.17),milk,41,50,18)

  const sea=bottle(parent,'Muted blue wash','lagoon',6.229,-.066,1.29,[
    [0,39,28],[2,43,32],[7,46,34],[48,47,35],[124,46,34],
    [161,44,32],[188,40,31],[203,33,26],[211,26,21],[216,22,18]
  ],2.4,.29)
  const frost=resin(0xd5d5cc,.39)
  loft(sea,frost,[[-1,21,17],[1,24,18],[17,24,18],[20,22,17],[20.4,20,15]],2.6,16)
  loft(sea,milk,[[20,21,16],[21,24,18],[30,23,17],[33,19,15],[34,15,11]],2.6,16)

  const oat=bottle(parent,'Ivory lotion with orange pump','oat',6.224,.056,.94,[
    [0,39,24],[1,44,28],[5,47,30],[18,48,31],[79,46,30],[156,42,29],
    [200,38,28],[216,36,27],[228,31,25],[234,25,22],[237,18,17],[239,16,16]
  ],2.45,.41)
  pump(oat,1.07,orange,orange,46,48,17,14)

  const refill=bottle(parent,'Blue collar refill by west tile','refill',6.169,.865,1.23,[
    [0,41,21],[1,46,26],[5,49,28],[12,50,30],[95,50,30],[161,49,30],
    [183,47,28],[191,42,26],[196,33,24],[199,19,18],[202,16,16]
  ],3.25,.37)
  pump(refill,.97,resin(0x679cba),milk,35,43)
}

function east(parent) {
  const silver=bottle(parent,'Pewter round shampoo','pewter',6.799,-.148,.27,[
    [0,40],[1,45],[4,48],[9,50],[130,50],[157,49.5],[171,48],
    [185,42],[195,33],[201,23],[204,18],[206,16]
  ],2,.335,.36)
  const gray=resin(0x707074,.32,.19)
  pump(silver,2.09,gray,gray,48,42,19,14)

  const mint=bottle(parent,'Narrow white dispenser','mint',6.882,.060,-1.42,[
    [0,38,20],[1,42,25],[4,44,27],[11,45,28],[161,45,28],[184,44,27],
    [191,42,26],[198,36,25],[201,25,21],[204,17,17]
  ],3.5,.365)
  pump(mint,-1.08,resin(0x5cc4ad,.29),milk,36,47,18)

  const berry=bottle(parent,'Plum jar with turquoise lid','berry',6.886,.207,-.41,[
    [0,30],[1,35],[5,38],[16,39],[83,39],[99,38],[105,36],[110,30],[111,28]
  ],2,.24)
  turn(berry,milk,0,0,0,[[.027,-.002],[.033,.001],[.032,.007],[.028,.011],[.019,.013]],20)
  const cyan=resin(0x088b9d,.24)
  turn(berry,cyan,0,0,0,[
    [.020,.011],[.022,.014],[.022,.027],[.021,.029],[.019,.030],
    [.021,.031],[.021,.034],[.019,.036],[.016,.0365],[.015,.035]
  ],20)
  disc(berry,cyan,0,.033,0,.0152,.0021,20)

  const ruby=bottle(parent,'Scarlet wash','ruby',6.888,.328,-.44,[
    [0,41,25],[1,46,29],[5,49,31],[24,50,32],[70,47,31],[111,51,34],
    [152,54,36],[174,52,35],[188,46,32],[200,33,26],[205,21,18],[207,17,16]
  ],2.1,.265)
  pump(ruby,-1.35,red,red,40,39,19,17)

  const violet=bottle(parent,'Lavender wash with silver pump','violet',6.895,.444,-.26,[
    [0,46,27],[1,50,30],[5,53,33],[15,54,34],[87,57,35],[156,56,34],
    [179,53,33],[190,47,31],[197,37,26],[201,24,20],[203,17,16]
  ],2.25,.315,.06)
  pump(violet,-1.11,alloy,alloy,53,48,18,16)

  // The broad back faces up. Two full-depth rings, 108 mm apart, rest on
  // the tile. The neck points north-west and clears the base of the pump.
  const fallen=group(parent,'Fallen lilac bottle',6.919,.034,.715,.701)
  fallen.rotation.order='YXZ'
  fallen.rotation.x=-pi/2
  const cap=bottle(fallen,'Lilac · printed back','lilac',0,0,0,[
    [0,32,24],[1,36,28],[6,39,31],[20,41,33],[43,43,34],[105,44,34],
    [151,43,34],[167,41,33],[178,35,30],[186,25,23],[188,18,17],[191,16,16]
  ],2.35,.30,.045)
  turn(cap,alloy,0,0,0,[
    [.015,-.001],[.017,.001],[.017,.009],[.016,.011],
    [.018,.012],[.018,.014],[.016,.015],[.013,.015]
  ],20)
  disc(cap,resin(0x9f8eaa),0,.013,0,.0134,.0023,18)
}

export function buildShampoo(parent) {
  const floor=group(parent,'Shower floor · toiletries')
  west(floor)
  east(floor)
  return floor
}
