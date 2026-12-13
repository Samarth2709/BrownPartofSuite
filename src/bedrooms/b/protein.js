import { CanvasTexture, SRGBColorSpace } from 'three'
import { box, group, mat } from '../../kit.js'

// One sheet of coated stock. Coordinates in mm, with a gutter between
// the broad panel, the two closing flaps and the smaller spine print.
const width = 368, height = 220
const red = '#c92240', plum = '#602338', blue = '#2c5089'
let stock

function artwork(c) {
  const gradient = (x,y,w,h,...colors) => {
    const paint = c.createLinearGradient(x,y,x+w,y+h)
    colors.forEach((color,i) => paint.addColorStop(i/(colors.length-1),color))
    return paint
  }
  function label(text,x,y,size,color,limit) {
    c.font = '700 ' + size + 'px Arial, sans-serif'
    c.fillStyle = color
    c.fillText(text,x,y,limit)
  }
  function oval(x,y,w,h,color,angle=0) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fill()
  }
  function badge(x,y) {
    c.fillStyle = red
    c.beginPath()
    c.roundRect(x-14,y-12,28,24,2)
    c.fill()
    label('30g',x,y+1,13,'#fff',23)
    label('PROTEIN',x,y+8,4.3,'#fff',23)
  }
  // An orchid, two curved pods and a pool of vanilla shake.
  function vanilla(x,y,scale) {
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    oval(0,9,43,13,gradient(0,-4,0,26,'#e8c793','#fff9e7','#dab57a'))
    oval(-4,7,38,9,'#fff5d9')
    for (const a of [-.42,-.25]) {
      c.save()
      c.rotate(a)
      c.beginPath()
      c.moveTo(-25,1)
      c.quadraticCurveTo(8,7,41,-8)
      c.quadraticCurveTo(15,9,-25,1)
      c.fillStyle = '#825330'
      c.fill()
      c.restore()
    }
    c.translate(-6,-2)
    for (let i=0;i<5;i++) {
      c.rotate(Math.PI*.4)
      const silk = gradient(-7,0,13,0,'#dfc481','#fffef5','#ffeecc')
      oval(0,-11,7,12,silk)
    }
    oval(0,0,7,6,'#f2b833')
    oval(0,1,4,4,'#ffea9e')
    oval(0,1,2,2,'#b36e1b')
    c.restore()
  }

  c.textAlign = 'center'
  c.fillStyle = '#faf9f6'
  c.fillRect(0,0,width,height)
  c.save()
  c.translate(4,4)
  c.fillStyle = gradient(0,0,0,102,'#70a4ea','#9dc8ff','#cadffa')
  c.fillRect(-4,-4,368,110)
  c.fillStyle = gradient(0,46,0,60,'#fffefd','#fff8e5','#eed6aa')
  c.beginPath()
  c.moveTo(97,-4)
  c.lineTo(280,-4)
  c.bezierCurveTo(275,43,241,80,335,106)
  c.lineTo(-4,106)
  c.lineTo(-4,79)
  c.bezierCurveTo(65,94,81,46,97,-4)
  c.fill()

  // A single serving printed on the blue panel, with a ribbed red cap.
  oval(54,91,27,4,'#b9a887')
  c.fillStyle = gradient(31,0,44,0,'#cad6e3','#fff','#fffef4','#dbd9d3')
  c.beginPath()
  c.moveTo(42,19)
  c.lineTo(66,19)
  c.bezierCurveTo(66,34,76,29,76,44)
  c.lineTo(76,85)
  c.quadraticCurveTo(76,92,69,92)
  c.lineTo(39,92)
  c.quadraticCurveTo(32,92,32,85)
  c.lineTo(32,44)
  c.bezierCurveTo(32,29,42,34,42,19)
  c.fill()
  c.fillStyle = gradient(41,0,26,0,'#9c162a','#ee4159','#ad142e')
  c.fillRect(41,9,26,12)
  c.fillStyle = '#ffffff42'
  for (let i=42;i<67;i+=1.6) c.fillRect(i,10,.45,9)
  label('Vanilla',54,52,9,plum,37)
  vanilla(54,71,.43)

  vanilla(238,74,1.05)
  for (const [x,y,r] of [[234,42,3],[249,34,1.7],[268,73,4],[284,80,2.3]])
    oval(x,y,r,r*1.3,'#efcf95',-.64)
  label('Premier',166,26,29,red,124)
  label('Protein',166,51,29,plum,124)
  badge(128,70)
  label('Protein Shake',179,73,9.4,plum,65)
  label('VANILLA',141,96,10,blue,79)
  // A pair of scoop and droplet illustrations in the outside column.
  for (const y of [19,48]) oval(297,y,8,8,blue)
  oval(296,18,4,3,'#fff',-.65)
  oval(300,22,1,4,'#fff',-.65)
  oval(297,49,3.6,4.4,'#fff')
  c.fillStyle = '#fff'
  c.beginPath()
  c.moveTo(294,48)
  c.lineTo(297,41.7)
  c.lineTo(300,48)
  c.fill()
  label('30g',329,18,10,'#fff',39)
  label('PROTEIN',329,26,5.5,'#fff',40)
  label('VANILLA',329,47,7,'#fff',41)
  label('SHAKE',329,55,6,'#fff',39)
  // A few breaks in the ink along the scores and the rubbed aisle corner.
  for (const [x,y,r,a] of [[21,1,8,0],[80,1,13,0],[357,87,10,-1.42],
    [354,96,7,-.84],[350,100,6,-.35],[341,101,3,0]]) {
    oval(x,y+.5,r,.38,'#6958433b',a)
    oval(x,y,r,.42,'#fff8e6bf',a)
  }
  c.restore()

  c.save()
  c.translate(4,114)
  c.fillStyle = gradient(0,51,0,51,'#fdfcf7','#f1ddb7')
  c.fillRect(-4,-4,154,110)
  for (const x of [0,146]) {
    c.fillStyle = blue
    c.beginPath()
    c.moveTo(x,0)
    c.lineTo(x ? 126 : 20,0)
    c.lineTo(x,15)
    c.fill()
  }
  label('Premier',73,21,21,red,105)
  label('Protein',73,41,21,plum,105)
  badge(73,70)
  vanilla(30,79,.52)
  label('VANILLA',73,95,10,plum,67)
  c.restore()

  c.fillStyle = '#947f68' // fibre visible through the gap between flaps
  c.fillRect(154,114,4,102)
  c.fillStyle = '#acd1f8'
  c.fillRect(162,110,206,16)
  c.fillRect(162,204,206,16)
  label('Premier Protein',265,160,21,plum,178)
  label('VANILLA',265,184,12,blue,110)
}

function paper() {
  if (stock) return stock
  // Attach the atlas after the kit's cache lookup to avoid serializing it.
  stock = mat(0xffffff,{roughness:.5,name:'Coated vanilla shake carton',
    userData:{bakeColor:0xe2dfe0}}).clone()
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = width*3
    canvas.height = height*3
    const c = canvas.getContext('2d')
    c.scale(3,3)
    artwork(c)
    stock.map = new CanvasTexture(canvas)
    stock.map.colorSpace = SRGBColorSpace
    stock.map.anisotropy = 8
  }
  return stock
}

// Project the print per triangle so the UV cuts run along the rounded
// edges. The kit caches the original solid for reuse by other models.
function wrap(part,end=0) {
  const geometry = part.geometry.toNonIndexed()
  part.geometry = geometry
  const {position,normal,uv} = geometry.attributes
  for (let i=0;i<position.count;i+=3) {
    const nx = normal.getX(i)+normal.getX(i+1)+normal.getX(i+2)
    const ny = normal.getY(i)+normal.getY(i+1)+normal.getY(i+2)
    const nz = normal.getZ(i)+normal.getZ(i+1)+normal.getZ(i+2)
    const axis = Math.max(Math.abs(nx),Math.abs(ny),Math.abs(nz))
    for (let j=i;j<i+3;j++) {
      const x = (position.getX(j)+part.position.x)*1000
      const y = (position.getY(j)+part.position.y)*1000
      const z = (position.getZ(j)+part.position.z)*1000
      // The pack lies on its side. Letter tops point toward the mattress
      // (+X). B reverses Z, so the top reads from high Z toward the aisle.
      let u,v
      if (end && axis===Math.abs(nz)) {
        u = 77+end*y
        v = 165-x
      } else if (end) {
        // The cut edges expose the stock under the ink.
        u = 156+(z-end*179.3)
        v = 165+(axis===Math.abs(nx) ? y : x)*.67
      } else if (axis===Math.abs(ny)) {
        u = 184-Math.sign(ny)*z
        v = 55-x
      } else if (axis===Math.abs(nx)) {
        u = 265+Math.sign(nx)*z*.55
        v = 165-y*.7
      } else {
        u = 156+x*.024
        v = 165-y*.69
      }
      uv.setXY(j,u/width,1-v/height)
    }
  }
}

export function protein(p) {
  const carton = group(p,'Premier Protein vanilla multipack',2.800,.565,1.970)
  const board = paper()
  wrap(box(carton,board,0,0,0,.102,.146,.3578,.0012,3))
  // Two folded ends, each with a narrow exposed score down the middle.
  for (const end of [-1,1]) for (const half of [-1,1]) {
    const flap = box(carton,board,half*.0255,0,end*.1793,.0502,.1452,.0014,.00034,2)
    wrap(flap,end)
  }
  return carton
}
