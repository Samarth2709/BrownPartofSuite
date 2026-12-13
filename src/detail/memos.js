import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded } from '../common/forms.js'

const { sin, cos, min, max, hypot } = Math
const tileW = 192, tileH = 144 // millimetres

// The two rows and the turned lower edges are visible at 66.5 and 77.5 s.
// The individual cuts, curl radii and faint marks are estimates.
// Centre, rotation, size, tint, then [reach, radius] at each bottom corner.
const notes = [
  [1272,1412,-.044,167,125,0xf3f2ee, [37,40],[27,46]],
  [1450,1409, .014,172,125,0xf4f3ef, [30,44],[39,45]],
  [1281,1274, .028,178,126,0xf1f1ed, [40,47],[24,53]],
  [1467,1272,-.021,172,126,0xf8f7f2, [43,51],[31,79]]
]

// A single atlas of broken grey strokes. Their baselines wander a little,
// with dry gaps where the pressure lets up. No fonts or source imagery.
let atlas
function traces() {
  if (atlas) return atlas
  const random = seeded(49237)
  const width = tileW*4, height = tileH*4
  const data = new Uint8Array(width*height*4).fill(255)
  function dab(x,y,r,weight) {
    for (let j=Math.floor(y-r); j<=y+r; j++) {
      for (let i=Math.floor(x-r); i<=x+r; i++) {
        const amount = min(1,r-hypot(i-x,j-y))
        if (amount<=0) continue
        const k = 4*(i+j*width)
        const tone = 255-Math.round(weight*amount*(.78+.22*random()))
        data[k] = data[k+1] = data[k+2] = min(data[k],tone)
      }
    }
  }
  // Start, baseline and span of the visible patches, from each tile centre.
  const patches = [
    [[-65,40,98],[-66,22,121],[-66,6,87],[-62,-9,110],[-30,-29,72]],
    [[-70,42,28],[-56,29,105],[-53,10,116],[-57,-7,86],[-36,-28,90]],
    [[-56,44,102],[-56,26,118],[-58,7,115],[-51,-9,94],[-28,-30,72]],
    [[-49,37,89],[-48,19,110],[-49,4,62]]
  ]
  patches.forEach((rows,id) => {
    const ox = (1+2*(id%2))*tileW, oy = (id<2 ? 1 : 3)*tileH
    for (const [start,y,span] of rows) {
      const slope = .06*(random()-.5), phase = 6*random()
      for (let x=start; x<start+span-2;) {
        const length = min(start+span-x,4+random()*20)
        const weight = (id===3 ? 13 : 25)+random()*23
        // Unequal lengths and slants keep adjacent runs from repeating.
        let offset = random()-.5
        for (let s=0; s<length;) {
          const step = min(length-s,1.4+random()*4.6)
          const bend = (random()-.43)*5, next = (random()-.5)*3.2
          const slant = random()*2-1
          for (let k=0; k<20; k++) {
            const t = k/20, arch = 4*t*(1-t), d = s+t*step
            const u = x+d+slant*arch
            const v = y+u*slope+1.3*sin(.085*u+phase)+offset*(1-t)+next*t+bend*arch
            const pressure = sin(Math.PI*d/length)
            dab(ox+2*u,oy+2*v,1.05+pressure+.3*arch,weight*(.64+.36*pressure))
          }
          offset = next
          s += step
        }
        x += length+1.5+random()**2*9
      }
    }
  })
  atlas = new T.DataTexture(data,width,height)
  atlas.name = 'Faint pencil traces'
  atlas.colorSpace = T.SRGBColorSpace
  atlas.repeat.set(500/tileW,500/tileH)
  atlas.generateMipmaps = true
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.magFilter = T.LinearFilter
  atlas.anisotropy = 4
  atlas.needsUpdate = true
  return atlas
}

// Concentrate sections near the loose corners. The upper strip lies flush
// and the free part bows gently between two diagonal, cylindrical bends.
const us = [0,.029,.074,.14,.23,.35,.5,.65,.77,.86,.926,.971,1]
const vs = [0,.036,.084,.15,.24,.35,.49,.65,.79,.91,1]
const ply = .29
function leaf(id,w,h,left,right) {
  const pos = [], uv = [], index = []
  const n = us.length, rows = vs.length, count = n*rows
  function vertex(i,j,depth,lip=0) {
    const u = us[i], v = vs[j]
    const a = w*(u-.5) + (u===0 ? -lip : u===1 ? lip : 0)
    const b = h*(v-.5) + (v===0 ? -lip : v===1 ? lip : 0)
    let x = a, y = b, z = depth
    const side = a<0 ? -1 : 1
    const [reach,radius] = side<0 ? left : right
    const dx = side*.56, dy = -Math.sqrt(1-dx*dx)
    const arc = max(0,reach+dx*(a-side*w/2)+dy*(b+h/2))
    const angle = arc/radius
    const tuck = arc-(radius-depth)*sin(angle)
    x -= dx*tuck
    y -= dy*tuck
    z += (radius-depth)*(1-cos(angle))
    const fall = max(0,.91-v)
    z += fall*fall*(2.1+.86*sin(u*8+id*3)+.44*cos(u*17+v*3-id))
    pos.push(.001*x,.001*y,.001*z)
    uv.push(.001*(a+tileW*(.5+id%2)),.001*(b+tileH*(id<2 ? .5 : 1.5)))
    return pos.length/3-1
  }
  for (const depth of [ply,0]) {
    for (let j=0; j<rows; j++) for (let i=0; i<n; i++) vertex(i,j,depth)
  }
  for (let j=0; j<rows-1; j++) for (let i=0; i<n-1; i++) {
    const a = j*n+i, b = a+n, c = a+count, d = b+count
    index.push(a,a+1,b, b,a+1,b+1, c,d,c+1, d,d+1,c+1)
  }

  // One continuous half-round cut edge joins both skins. Share the corner
  // vertices so the profile stays closed even at the most lifted tips.
  const edge = []
  for (let i=0; i<n; i++) edge.push(i)
  for (let j=1; j<rows; j++) edge.push(j*n+n-1)
  for (let i=n-2; i>=0; i--) edge.push(count-n+i)
  for (let j=rows-2; j>0; j--) edge.push(j*n)
  const mid = edge.map(k => vertex(k%n,Math.floor(k/n),ply/2,.095))
  for (let i=0; i<edge.length; i++) {
    const j = (i+1)%edge.length
    const a = edge[i], b = edge[j], c = mid[i], d = mid[j]
    index.push(a,c,b, b,c,d, c,a+count,d, d,a+count,b+count)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function memos(p) {
  const g = group(p,'Kitchen wall papers')
  notes.forEach(([x,y,angle,w,h,color,left,right],id) => {
    const paper = mat('paper',{color,roughness:.92,map:traces()})
    const note = mesh(g,paper,leaf(id,w,h,left,right),x*.001,y*.001,0)
    note.name = ['Upper left','Upper right','Lower left','Lower right'][id]+' paper'
    note.rotation.z = angle
  })
  return g
}
