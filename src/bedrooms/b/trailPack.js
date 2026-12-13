import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace, Vector2, Vector3 } from 'three'
import { box, group, mat, mesh, pipe } from '../../kit.js'
import { sheet } from '../../common/forms.js'
import { cloth } from './finishes.js'

// Pattern dimensions in mm. The top sliders land on the shag, the opposite
// end on the timber under the bed. The binding cuts diagonally across the back.
const { sin, cos, exp, min, max, hypot } = Math
const bell = x => exp(-x*x)
function ramp(t) {
  t = min(1,max(0,t))
  return t*t*(3-2*t)
}
const yaw = .535, breadth = 1.55, length = 1.08, centreZ = 1.647
function support(x,z) {
  const pastRug = 1000*(centreZ-1.615) + cos(yaw)*length*z - sin(yaw)*breadth*x
  return 12*(1-ramp(pastRug/32))
}
const metres = v => [v.x*.001,v.y*.001,v.z*.001]

// z, centre, half breadth, compressed lower edge, height, roll
const ribs = [
  [-222,-17, 23, 40, 70,-2], [-218,-19, 45, 28, 77,-4],
  [-207,-20, 65, 11, 89,-8], [-192,-16, 77,  3, 98,-9],
  [-171,-10, 85,  1,108,-5], [-143,-13, 94,  0,117, 1],
  [-118,-12, 96,  0,115, 4], [ -90,-10, 97,  0,112, 7],
  [ -62, -6,101,  0,121, 5], [ -38, -7,102,  0,127, 0],
  [ -17, -4,104,  0,123,-5], [   0, -1,104,  0,126,-4],
  [  19,  4,103,  0,134,-3], [  38,  5,100,  0,132, 2],
  [  65,  7, 99,  0,134, 5], [  96,  8, 98,  0,139, 9],
  [ 123, 12, 98,  0,134, 7], [ 154, 13, 96,  0,128, 4],
  [ 182, 16, 94,  0,126,-2], [ 215, 15, 90,  0,124,-7],
  [ 239, 17, 79,  3,118,-8], [ 252, 13, 62, 11,107,-5],
  [ 260, 12, 45, 24, 89,-2], [ 263, 10, 24, 41, 74, 1]
]
function section(z) {
  let i = 1
  while (ribs[i][0]<z) i++
  const a=ribs[i-1], b=ribs[i], t=(z-a[0])/(b[0]-a[0])
  const mix = k => a[k]+t*(b[k]-a[k])
  return {x:mix(1), w:mix(2), low:mix(3), high:mix(4), roll:mix(5)}
}

// A fitted run of fabric. Each ring is ordered around the advancing axis.
// Duplicate the cut for UVs, with the same normal at the two edges.
function sweep(p,name,material,rows) {
  const n=rows[0].length
  const g=new BufferGeometry(), pos=[], uv=[], indices=[]
  function vertex(v,u,t) {
    pos.push(...metres(v))
    uv.push(u*.001,t*.001)
    return pos.length/3-1
  }
  let length=0
  rows.forEach((row,j)=>{
    let around=0
    if(j) length+=row[0].distanceTo(rows[j-1][0])
    for(let i=0;i<=n;i++) {
      if(i) around+=row[i%n].distanceTo(row[i-1])
      const a=vertex(row[i%n],around,length)
      if(i && j) indices.push(a-n-2,a-n-1,a-1,a-1,a-n-1,a)
    }
  })
  // Each end has its own cut face, including the loose ends of the straps.
  for(const end of [0,1]) {
    const row=end ? rows.at(-1) : rows[0]
    const centre=row.reduce((v,q)=>v.add(q),new Vector3()).divideScalar(n)
    const x=row[0].clone().sub(centre).normalize()
    const y=row[Math.floor(n/4)].clone().sub(centre)
    y.addScaledVector(x,-y.dot(x)).normalize()
    const c=vertex(centre,0,0)
    row.forEach((v,i)=>{
      const d=v.clone().sub(centre)
      const a=vertex(v,d.dot(x),d.dot(y)), b=c+1+(i+1)%n
      if(end) indices.push(c,a,b)
      else indices.push(c,b,a)
    })
  }
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normal=g.attributes.normal, v=new Vector3(), w=new Vector3()
  for(let a=0;a<(n+1)*rows.length;a+=n+1) {
    v.fromBufferAttribute(normal,a).add(w.fromBufferAttribute(normal,a+n)).normalize()
    for(const i of [a,a+n]) normal.setXYZ(i,v.x,v.y,v.z)
  }
  mesh(p,material,g).name=name
}

// Slightly cupped tape with rolled edges. The width axis follows the
// harness as it twists from the flat back pad up around the gusset.
function tape(p,name,material,points,width,thickness,across,grounded=false) {
  const path=points.map(a=>new Vector3(...a))
  const rows=path.map((c,i)=>{
    const tangent=path[min(i+1,path.length-1)].clone().sub(path[max(0,i-1)]).normalize()
    const hint=new Vector3(...across)
    const y=tangent.clone().cross(hint).normalize(), x=y.clone().cross(tangent)
    const r=thickness*.5, w=(points[i][3]??width)*.5
    return [[w,0],[w-r,r],[r-w,r],[-w,0],[r-w,-r],[w-r,-r]].map(([u,v])=>
      c.clone().addScaledVector(x,u).addScaledVector(y,v))
  })
  if (grounded) for(const row of rows) for(const v of row) v.y=max(0,v.y)+support(v.x,v.z)
  sweep(p,name,material,rows)
}

function hull(p,nylon) {
  // The concave middle strip is where the coil zipper closes. Small radial
  // folds in the gussets die out at the denser bottom fabric.
  const side = [[.74,.01],[.91,.09],[.98,.22],[.97,.34],[1,.48],
    [.99,.55],[.94,.59],[.99,.64],[1,.76],[.94,.89],[.79,.97],[.58,1]]
  const ring = [[-.51,0],[-.25,0],[0,0],[.25,0],[.51,0],...side,[0,1],
    ...side.slice().reverse().map(([x,y])=>[-x,y])]
  const rows=ribs.map(([z])=>{
    const {x,w,low,high,roll}=section(z)
    return ring.map(([u,v])=>{
      const f = ramp((w-45)/38)*(sin(.087*z+u+8*v)+.7*cos(.106*z+17*v-5*u))
      const pinch = 1-.12*bell((z+108+32*u+v*50)/22)*sin(v*Math.PI)
      const px=x+u*w*pinch+3.8*u*f*sin(v*Math.PI)
      const base=low+support(px,z)
      return new Vector3(px,base+v*(high-base+roll*u)+6*f*v*(1-v),z)
    })
  })
  sweep(p,'Slumped nylon gussets',nylon,rows)
}

let ink
function faceMaterial() {
  if (ink) return ink
  const color=0x171821
  ink=mat('cotton',{name:'Printed black ripstop', color, roughness:.49,
    normalScale:new Vector2(.19,.19)}).clone()
  if (typeof document!=='undefined') {
    const canvas=document.createElement('canvas')
    canvas.width=1024
    canvas.height=512
    const c=canvas.getContext('2d')
    c.scale(2,2)
    c.fillStyle='#171821'
    c.fillRect(0,0,512,256)
    // A fine ripstop check follows the same grain as the print.
    c.fillStyle='rgba(89,92,98,.13)'
    for(let x=0;x<512;x+=6) c.fillRect(x,0,.36,256)
    for(let y=0;y<256;y+=6) c.fillRect(0,y,512,.36)
    c.translate(235,182)
    c.rotate(-.10)
    c.font='bold 25px Georgia, serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#535665'
    c.fillText('patagonia',0,0,151)
    ink.color.set(0xffffff)
    ink.map=new CanvasTexture(canvas)
    ink.map.colorSpace=SRGBColorSpace
    ink.map.anisotropy=8
    ink.map.repeat.set(1/.512,1/.256)
  }
  return ink
}

function pocket(z,u) {
  const {x,w,high,roll}=section(z)
  const end=ramp((z+194)/54)*ramp((235-z)/65)
  const span=w*(.76+.13*end)-5*bell((z+83)/31)
  const dx=u*span, edge=Math.abs(u)
  // The loose centre sinks between two crests. Smaller fans converge at
  // the webbing anchor and the rolled corner beneath the duvet.
  const ridge=dx-32-.19*z
  const folds = 19*bell(ridge/26) - 34*bell((ridge+31)/17)
    - 16*bell((dx+20-.36*z)/11)*bell((z-15)/86)
    - 23*bell((z+82-.71*dx)/16)*bell((dx+10)/65)
    - 13*bell((z+103+.27*dx)/10)*bell((dx-20)/55)
    - 18*bell((z-149+.54*dx)/18) + 3*sin(.054*z+u*5)
    - 14*bell((z+144-.42*dx)/9)*bell((dx-21)/39)
    + 7*bell((z+132-.59*dx)/15)*bell((dx-25)/53)
  const rise=max(3,40+folds+13*u)*end*(1-edge**5)
  return new Vector3(x+dx,high+roll*u+rise-14*edge**9-11*(1-end),z)
}

function lid(p) {
  const columns=[-1,-.972,-.924,-.85,-.75,-.63,-.51,-.39,-.28,-.18,-.09,
    0,.09,.18,.28,.39,.51,.63,.75,.85,.924,.972,1]
  // B reflects Z. The tops of the letters point toward +X and reading
  // progresses from under the bed (-world Z) out toward the aisle.
  sheet(p,faceMaterial(),columns.length-1,40,(_,v,i)=>{
    const a=pocket(235-429*v,columns[i])
    return [...metres(a),.256-a.z*.001,.128+a.x*.001]
  }).name='Gathered front pocket · patagonia'
}

function zips(p,twill,coil,metal) {
  // The two tracks follow the same side cut and roll continuously around
  // the crown. The upper welt stands proud of the folded front panel.
  const tracks=[[],[]]
  for(const side of [-1,1]) {
    const lower=[], upper=[]
    for(const [z] of ribs.slice(1,20)) {
      const {x,w,low,high,roll}=section(z)
      const pinch=1-.12*bell((z+138+32*side)/22)
      const base=low+support(x+side*w,z)
      const y=base+.59*(high-base+roll*side)
      lower.push([x+side*(w*pinch*.976+1),y,z])
      upper.push([x+side*(w*pinch*.84+2),high+roll*side-2+5*sin(.06*z+side),z])
    }
    if (side===-1) {
      tracks[0].push(...lower.reverse(),[-41,56,-223],[-16,56,-224],[6,55,-223])
      tracks[1].push(...upper.reverse(),[-37,77,-221],[-14,75,-222],[6,72,-221])
    } else {
      tracks[0].push(...lower)
      tracks[1].push(...upper)
    }
  }
  for(const [i,track] of tracks.entries()) {
    tape(p,i?'Rolled pocket binding':'Recessed zipper tape',twill,track,i?13:17,i?5:3,[0,1,0])
    const line=track.map(([x,y,z],j)=>{
      const a=track[max(0,j-1)], b=track[min(j+1,track.length-1)]
      const dx=b[2]-a[2], dz=a[0]-b[0], r=(i?3:2)/hypot(dx,dz)
      return metres(new Vector3(x+r*dx,y+(i?3:0),z+r*dz))
    })
    pipe(p,coil,line,.00165,61,5).name='Nylon zipper coil'
  }
  // Twin gunmetal sliders. The knotted pulls fall in opposite directions.
  for(const s of [-1,1]) {
    const x=-15+9*s, y=56-s
    box(p,metal,x*.001,y*.001,-.227,.015,.009,.007,.0018,1).name='Zipper slider'
    const loop=[[x-4*s,y,-228],[x-2*s,43,-235],[x+9*s,30,-241],
      [x+16*s,27,-243],[x+20*s,30,-240],[x+19*s,35,-236],
      [x+9*s,45,-234],[x+4*s,y,-228]]
    pipe(p,twill,loop.map(a=>a.map(t=>t*.001)),.00135,20,6).name='Cord pull'
    box(p,coil,(x+17*s)*.001,.029,-.242,.014,.006,.006,.002,1).rotation.z=-s*.44
  }
}

function harness(p,pad,twill,binding,hardware) {
  for (const s of [-1,1]) {
    // The two shoulder pads flatten under the back and curl out at the
    // sides. Keep their contact rows level on either side of the rug.
    const path=[[-197,38,27,27],[-179,61,21,39],[-157,77,14,47],
      [-127,92,8,51],[-92,100,6,54],[-60,107,6,53],[-30,115,6,49],
      [0,115,6,46],[19,110,6,45],[38,106,6,45],[73,93,6,44],
      [103,80,7,42],[124,78,11,37],[142,76,16,29],[155,73,23,23]]
      .map(([z,x,y,w])=>[s*x+3*sin(z*.024)+8*bell((z+54)/85),y,z,w])
    tape(p,'Compressed shoulder pad',pad,path,45,12,[1,0,0],true)
    const piping=path.map(([x,y,z,w])=>{
      const rim=x+s*(w/2-1)
      return [rim*.001,(y+support(rim,z)+1)*.001,z*.001]
    })
    pipe(p,binding,piping,.0018,22,5).name='Bound harness edge'
    const offset=s===1 ? 15 : -4
    tape(p,'Adjustment tail',twill,[[s*72,20,130],[s*90+offset,21,145],
      [s*100+offset,27,162],[s*99+offset,28,182],[s*87+offset,31,204],
      [s*54,41,213]],20,2.5,[0,1,0])
    const buckle=group(p,'Ladder lock',(s*100+offset)*.001,.027,.163,s*.17)
    for(const y of [-.011,.011])
      box(buckle,hardware,0,y,0,.006,.0035,.026,.001,1)
    for (const z of [-.011,0,.011])
      box(buckle,hardware,0,0,z,.006,.021,.004,.001,1)
  }
  // One padded strap has flopped up over the near end. The thin carrying
  // loop behind it is crushed against the rug.
  tape(p,'Folded grab loop',twill,[[-60,40,-201],[-62,37,-221],[-57,31,-238],
    [-43,24,-249],[-21,22,-253],[7,22,-248],[26,30,-234],[33,39,-211],
    [33,42,-198]],16,3,[0,1,0])
  // The far carry handle stands clear of the print. On the aisle side
  // the matching handle has tipped outwards over the unfastened cinch.
  tape(p,'Arched side handle',twill,[[-79,88,145],[-89,122,124],[-92,146,91],
    [-97,162,47],[-101,172,0],[-105,177,-45],[-106,174,-84],[-101,164,-122],
    [-94,151,-148],[-81,135,-171],[-65,118,-190],[-42,105,-196],
    [-23,94,-197]],26,4,[0,1,0])
  tape(p,'Loose folded webbing',binding,[[-25,90,-203],[2,110,-201],[27,121,-187],
    [54,130,-167],[74,142,-140],[92,146,-110],[108,142,-74],[116,137,-39],
    [117,137,0],[115,130,34],[110,107,63],[99,75,88],[94,55,93]],32,7,[0,1,0])
  tape(p,'Narrow grab tab',twill,[[-15,57,-220],[-16,77,-225],[-14,100,-216],
    [-8,119,-203],[0,131,-189],[5,130,-178],[5,115,-166]],16,3,[1,0,0])
  tape(p,'Folded cinch tail',twill,[[78,84,-98],[94,85,-113],[106,83,-124],
    [115,76,-118],[118,64,-112],[124,53,-100],[133,44,-87],[145,36,-71],
    [151,32,-57],[156,29,-49],[157,27,-43],[155,26,-36],[149,25,-34],
    [144,24,-41],[127,25,-56],[114,27,-57],[101,29,-49]],23,2.8,[0,1,0])
  tape(p,'Turned side adjuster',pad,[[104,134,-85],[112,113,-88],
    [116,90,-95],[121,68,-99],[124,46,-104],[127,32,-108],[128,28,-119],
    [127,27,-128],[122,27,-136],[114,26,-144],[106,26,-148]],28,4,[0,0,1])
  const adjuster=group(p,'Side strap buckle',.116,.087,-.095)
  adjuster.rotation.z=.22
  for(const side of [-1,1]) {
    box(adjuster,hardware,0,0,side*.015,.006,.027,.004,.001,1)
    box(adjuster,hardware,0,side*.011,0,.007,.005,.03,.001,1)
  }
}

function strap(p,web,thread) {
  // A short folded retainer immediately beyond the last printed letter.
  const points=[[-96,69,-106],[-110,91,-105],[-112,113,-105],[-105,129,-105],
    [-93,138,-105],[-78,147,-105],[-65,151,-106],[-54,153,-107],
    [-42,154,-109],[-30,152,-111],[-16,151,-112],[-10,149,-113],
    [-9,143,-114],[-10,122,-115]]
  tape(p,'Crosswise webbing keeper',web,points,31,3,[0,0,1])
  for(const side of [-1,1]) {
    const hem=points.slice(4).map(([x,y,z])=>[x*.001,(y+1.4)*.001,(z+side*13)*.001])
    pipe(p,thread,hem,.00058,11,4).name='Keeper hem'
  }
  tape(p,'Woven edge tag',cloth(0x2c2d4c),[[-107,115,-89],[-107,119,-102],
    [-103,125,-116],[-99,128,-120]],6,1.7,[0,1,0])
}

export function trailPack(p) {
  const pack=group(p,'Black Patagonia daypack',3.035,0,centreZ,yaw)
  pack.scale.set(breadth,1,length)
  const nylon=mat('cotton',{color:0x12131a,roughness:.56,normalScale:new Vector2(.29,.29)})
  const web=cloth(0x101118,'canvas'), binding=cloth(0x1e1e27,'canvas')
  const coil=mat('plastic',{color:0x282a30,roughness:.45})
  const metal=mat('blackMetal',{color:0x484852,roughness:.39,metalness:.54})
  hull(pack,nylon)
  lid(pack)
  zips(pack,web,coil,metal)
  harness(pack,cloth(0x1a1b20,'knit'),web,binding,coil)
  strap(pack,web,binding)
  return pack
}
