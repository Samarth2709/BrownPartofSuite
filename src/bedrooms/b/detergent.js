import { BufferGeometry, CanvasTexture, CylinderGeometry, Float32BufferAttribute,
  SRGBColorSpace, Vector2, Vector3 } from 'three'
import { box, group, mat, mesh } from '../../kit.js'
import { tau } from '../../common/forms.js'

const { abs, cos, sin, exp, sign } = Math
const width = 408, height = 212
const orange = '#f4510c', white = '#fffdf8', blue = '#12387f'
let atlas

// The two side panels and the round seal share a print sheet. The outward
// panel is the back of the pack. Its fine print isn't resolved in the clip.
function artwork(c) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = c.lineCap = 'round'
  function type(word,x,y,size,limit,color=blue) {
    c.fillStyle = color
    c.font = 'bold '+size+'px Arial, sans-serif'
    c.fillText(word,x,y,limit)
  }
  function gradient(x,y,w,h,...colors) {
    const g = c.createLinearGradient(x,y,x+w,y+h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function panel(x,y,w,h,r,ink) {
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fillStyle = ink
    c.fill()
  }
  function circle(x,y,r,ink) {
    c.beginPath()
    c.arc(x,y,r,0,tau)
    c.fillStyle = ink
    c.fill()
  }
  function line(ink,size) {
    c.strokeStyle = ink
    c.lineWidth = size
    c.stroke()
  }

  // A translucent pillow of film enclosing a curl of dark and pale gel.
  function pod(x,y,scale) {
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    c.rotate(.16)
    panel(-40,-40,80,80,21,gradient(-38,-35,77,61,'#9cdfee','#136ac7','#78def8','#3f9edc'))
    panel(-36,-36,72,72,18,gradient(-23,-30,49,61,'#b6edf9',white,'#e6f3ff','#81bef3'))
    c.beginPath()
    c.moveTo(1,-4)
    c.bezierCurveTo(16,10,-15,26,-32,7)
    c.bezierCurveTo(-42,-6,-35,-35,-16,-36)
    c.bezierCurveTo(1,-38,28,-39,34,-16)
    c.bezierCurveTo(25,-32,-4,-30,-5,-13)
    c.quadraticCurveTo(-6,-8,1,-4)
    c.fillStyle = gradient(-33,-34,43,50,'#3679da','#172982','#0938a1','#54ceff')
    c.fill()
    c.beginPath()
    c.moveTo(-22,3)
    c.bezierCurveTo(-7,13,6,3,-5,-6)
    c.bezierCurveTo(20,6,-8,19,-22,3)
    c.fillStyle = '#39bdf4'
    c.fill()
    c.beginPath()
    c.moveTo(-35,14)
    c.bezierCurveTo(-15,32,15,18,28,-10)
    c.bezierCurveTo(32,11,15,31,-8,31)
    c.quadraticCurveTo(-32,32,-35,14)
    c.fillStyle = gradient(-29,23,54,4,'#106cdc','#5dcafc','#eefaff')
    c.fill()
    c.beginPath()
    c.moveTo(-29,-13)
    c.bezierCurveTo(-26,-28,-14,-32,4,-31)
    c.moveTo(34,7)
    c.quadraticCurveTo(35,34,11,34)
    line('#ffffffaa',1.7)
    for (const [u,v,r] of [[-22,-18,1.8],[-17,-22,.95],[23,23,1.6],[27,18,1]])
      circle(u,v,r,'#ffffffbd')
    c.restore()
  }

  panel(0,0,width,height,0,orange)
  // Face toward the mirror. White stock and two flowing blue bands.
  panel(12,54,112,128,19,gradient(8,54,96,115,'#b8e5ff',white,white,'#97d6fa'))
  for (const [h,ink] of [[156,'#2b96da'],[163,blue]]) {
    c.beginPath()
    c.moveTo(12,h)
    c.bezierCurveTo(40,h-17,85,h+20,124,h-11)
    c.lineTo(124,164)
    c.quadraticCurveTo(124,182,105,182)
    c.lineTo(31,182)
    c.quadraticCurveTo(12,182,12,h)
    c.fillStyle = ink
    c.fill()
  }
  type('Laundry',68,73,17,86)
  type('Detergent Pods',68,89,13.4,96)
  pod(68,126,.62)

  // Small white identification field, wash pictograms and lid instructions.
  const peach = '#ffe2c4'
  panel(154,54,100,128,10,gradient(0,54,0,128,'#ec530b','#f57828','#ee5913'))
  panel(161,61,56,23,3,white)
  type('Laundry',189,68,7.9,50)
  type('Detergent Pods',189,77.5,7.1,50)
  for (const y of [89,136]) panel(161,y,86,.8,.4,peach)
  // Shirt, water and drum symbols on the orange field.
  c.beginPath()
  c.moveTo(235,67)
  c.quadraticCurveTo(232,73,228,67)
  for (const [x,y] of [[221,71],[223,75],[226,74],[226,82],[237,82],
    [237,74],[240,75],[242,71],[235,67]]) c.lineTo(x,y)
  line(white,1.5)
  for (let i=0;i<3;i++) {
    const y = 109+i*4
    c.beginPath()
    c.moveTo(162,y)
    c.bezierCurveTo(169,y-7,175,y+7,182,y)
    c.bezierCurveTo(189,y-7,195,y+7,202,y)
    line(peach,1.1)
  }
  panel(213,96,28,32,3,peach)
  panel(216,99,10,3,.8,orange)
  circle(236,100.5,1.7,orange)
  circle(227,115,10.5,orange)
  circle(227,115,8,peach)
  c.beginPath()
  c.arc(227,115,6.5,.1,Math.PI-.1)
  line(orange,1.2)
  for (const [x,word,d] of [[182,'Open',-1],[226,'Close',1]]) {
    type(word,x,166,7.5,34,white)
    c.beginPath()
    c.moveTo(x-d*13,156)
    c.quadraticCurveTo(x,144,x+d*13,156)
    c.lineTo(x+d*7,156)
    c.moveTo(x+d*13,156)
    c.lineTo(x+d*12,150)
    line(white,1.7)
  }

  // White circular stock, an illustrated pod and two opposed twist arrows.
  c.translate(340,106)
  circle(0,0,64,white)
  circle(0,0,50,'#e1f6ff')
  pod(0,0,1)
  for (const [d,word] of [[-1,'Open'],[1,'Close']]) {
    const end = d<0 ? -2.76 : 1.60
    c.save()
    c.beginPath()
    c.arc(0,0,55,end-d*1.18,end,d<0)
    line('#f68a36',2.3)
    c.rotate(end)
    c.scale(1,d)
    c.beginPath()
    c.moveTo(50,-2)
    c.lineTo(55,6)
    c.lineTo(60,-2)
    c.fillStyle = '#e86113'
    c.fill()
    c.restore()
    c.save()
    c.translate(-d*22,d*50)
    c.rotate(.43)
    type(word,0,0,8.5,29,'#df4f0d')
    c.restore()
    c.save()
    c.translate(d*54,-d*5)
    c.beginPath()
    c.arc(0,-1,2.8,Math.PI,d<0 ? -.7 : 0)
    line(blue,1.4)
    panel(-4,-.9,8,6,1,'#e76b15')
    circle(0,1.9,1,white)
    c.restore()
  }
}

function printed(name,color,roughness) {
  // Retain the shared fine-grain normal and roughness maps under the ink.
  const m = mat('plastic',{name,color,map:null,roughness,normalScale:new Vector2(.085,.085)}).clone()
  if (typeof document !== 'undefined') {
    if (!atlas) {
      const canvas = document.createElement('canvas')
      canvas.width = width*3
      canvas.height = height*3
      const c = canvas.getContext('2d')
      c.scale(3,3)
      artwork(c)
      atlas = new CanvasTexture(canvas)
      atlas.colorSpace = SRGBColorSpace
      atlas.anisotropy = 8
    }
    m.map = atlas
    m.color.setHex(0xffffff)
  }
  return m
}

// Each row gives height and half-widths in mm, squareness, and grip depth.
// The recessed underside leaves a broad contact ring. A shallow seam runs
// all around the transition from the rounded belly to the square shoulder.
const shell = [
  [4,38,24,2.5],[3.4,55,34,2.5],[.6,62,40,2.5],[0,66,43,2.5],
  [0,70,46,2.5],[1,74,49,2.5],[4.5,78,52,2.5],[10,82,55,2.5,.03],
  [16,86,58,2.48,.23],[22,89,61,2.46,.65],[31,93,64,2.44,.91],
  [49,96.5,68,2.42,1],[74,98.7,70,2.4,1],[94,98.7,70,2.4,1],
  [109,97.9,69.5,2.43,.95],[118,97,69,2.49,.77],[124,96.3,68.5,2.56,.42],
  [129,95.5,68,2.64,.12],[135,94.2,67,2.78],[146,91,65.5,3.06],
  [155,87.5,64,3.3],[158,86,63.4,3.4],[159,84.7,62.1,3.4],
  [160,86,63.2,3.4],[163,85.5,63,3.4],[173,80.5,61.5,3.28],
  [181,73,59,3.04],[186,65,56.5,2.76],[188,59,54,2.46],
  [188.6,54,51,2.14],[188.6,48,48,2]
]
const cap = [
  [188.3,47],[189,50],[190.2,52.2],[191.3,53.2],[193,53.7],
  [205.4,53.7],[207.2,53.3],[208.7,52.1],[209.55,50],[209.85,47]
]

function loft(rows,n) {
  const body = rows===shell
  const pos=[], tex=[], index=[], stride=n+1
  for (let j=0;j<rows.length;j++) for (let i=0;i<=n;i++) {
    const [h,rx,rz=rx,power=2,depth=0] = rows[j]
    const a = tau*(i%n)/n, u=cos(a), v=sin(a)
    const k = (abs(u)**power+abs(v)**power)**(-1/power)
    // Two vertical thumb wells displaced into the aisle-side corners.
    const grip = depth*exp(-(((Math.acos(v)-.96)/.234)**2))
    const x = rx*u*k - sign(u)*17*grip
    const z = -rz*v*k + 19*grip
    pos.push(x*.001,h*.001,z*.001)
    if (body) {
      // The room reflects Z. Lettering on the low-Z face reads along +X,
      // on the high-Z face along -X. Compress only the unprinted flanks.
      const across = abs(u)<.5 ? 108*u : sign(u)*(40+28*abs(u))
      const y = j<4 ? j*2.5-10 : j===rows.length-1 ? 192 : h
      tex.push((i<=n/2 ? 204+across : 68-across)/width,(12+y)/height)
    } else tex.push(i/n*tau*.0537,h*.001)
    if (!j || !i) continue
    const b = j*stride+i
    index.push(b-stride-1,b-stride,b-1,b-1,b-stride,b)
  }
  const g = new BufferGeometry()
  // Close the base and top with individual fans, avoiding collapsed poles.
  for (const j of [0,rows.length-1]) {
    const center=pos.length/3, first=j*stride
    pos.push(0,rows[j][0]*.001,0)
    tex.push(.25,j ? .987 : .005)
    for (let i=first;i<first+n;i++)
      if (j) index.push(center,i,i+1)
      else index.push(center,i+1,i)
  }
  const position = new Float32BufferAttribute(pos,3)
  g.setAttribute('position',position)
  g.setAttribute('uv',new Float32BufferAttribute(tex,2))
  g.setIndex(index)
  // Bisect the tangents at each ring. Area-weighting would let the large
  // panels swallow the narrow highlights at the rolled edges and seam.
  const normals=[], point=i=>new Vector3().fromBufferAttribute(position,i)
  for (let j=0;j<rows.length;j++) for (let i=0;i<=n;i++) {
    const row=j*stride, at=row+i%n, p=point(at)
    const around=point(row+(i+1)%n).sub(point(row+(i+n-1)%n))
    const rise=j ? p.clone().sub(point(at-stride)).normalize() : p.clone().setY(0).normalize()
    rise.add(j<rows.length-1 ? point(at+stride).sub(p).normalize() : p.setY(0).normalize().negate())
    normals.push(...around.cross(rise).normalize().toArray())
  }
  normals.push(0,-1,0,0,1,0)
  g.setAttribute('normal',new Float32BufferAttribute(normals,3))
  return g
}

export function detergent(p) {
  const tub = group(p,'Orange laundry detergent pod container',1.724,.655,2.246,.215)
  const plastic = printed('Printed orange detergent tub',0xf5611d,.295)
  mesh(tub,plastic,loft(shell,72)).name = 'Molded body with twin finger wells'
  const lid = mat('plastic',{color:0xf34c0a,roughness:.25})
  mesh(tub,lid,loft(cap,56)).name = 'Rolled twist lid'
  for (const side of [-1,1]) {
    box(tub,lid,side*.053,.199,0,.0039,.0118,.022,.0014,2).name = 'Thumb tab'
    for (let i=-2;i<=2;i++)
      box(tub,lid,side*.055,.199,i*.0036,.0017,.008,.0018,.0007,1).name = 'Grip rib'
  }
  // B reverses Z, so the top of the printed words points toward local +Z.
  const seal = new CylinderGeometry(.036,.0362,.00025,56)
  const {position,uv}=seal.attributes
  for (let i=0;i<position.count;i++)
    uv.setXY(i,(340+62*position.getX(i)/.036)/width,(106+62*position.getZ(i)/.036)/height)
  mesh(tub,printed('White cap label with blue gel illustration',0xc0d3e8,.36),
    seal,0,.209875,0).name = 'Open and Close instructions'
  return tub
}
