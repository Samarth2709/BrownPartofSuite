import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { sheet } from '../common/forms.js'

// Sections in mm from the middle of the vanity. The rolled end runs across
// the counter. Each row follows the underside, back, crown and tucked edge
// of the roll in (depth, height), starting at the x in the first column.
const roll = [
  [-75,  58,23, 53,24, 51,27, 51,30, 52,32, 54,34, 57,35, 61,35, 63,34, 65,32, 66,29, 65,26, 63,24],
  [-71,  58,14, 43,17, 37,23, 36,30, 38,36, 42,41, 54,44, 64,44, 72,41, 77,35, 78,28, 75,20, 69,16],
  [-60,  55, 5, 33, 8, 24,18, 23,27, 25,34, 30,43, 40,52, 55,54, 72,50, 82,42, 84,26, 79,12, 70, 7],
  [-45,  50, 0, 26, 5, 17,16, 17,26, 20,32, 24,43, 36,53, 54,56, 74,48, 79,40, 73,29, 82,13, 73, 4],
  [-30,  46, 0, 23, 4, 17,12, 16,21, 20,29, 24,40, 37,49, 53,50, 70,46, 78,37, 75,26, 82,12, 71, 2],
  [-12,  43, 0, 21, 1, 14, 9, 11,17, 14,25, 18,39, 31,51, 50,53, 66,49, 78,42, 81,30, 84,14, 72, 1],
  [  4,  44, 0, 20, 1, 10, 7,  8,14, 12,21, 17,39, 33,53, 53,58, 72,53, 84,43, 85,30, 88,13, 76, 0],
  [ 21,  45, 0, 20, 0,  9, 6,  6,13, 10,20, 16,31, 35,44, 61,55, 84,51, 93,40, 87,31, 97,14, 80, 1],
  [ 41,  44, 0, 21, 0,  8, 5,  4,13,  7,19, 17,28, 36,42, 58,53, 81,48, 88,39, 77,28, 97,16, 83, 2],
  [ 56,  47, 0, 24, 0,  8, 4,  1,15,  3,20, 13,29, 31,39, 51,50, 69,45, 77,39, 67,29, 94,22, 84, 3],
  [ 66,  45, 0, 26, 0,  8, 5, -2,19,  0,23, 15,31, 28,35, 45,39, 55,38, 61,33, 59,27, 89,29, 89, 6],
  [ 74,  44, 0, 25, 1, 10, 6, -4,22, -3,26, 13,31, 25,33, 39,30, 48,28, 56,27, 66,34, 87,31, 89, 7],
  [ 82,  45, 0, 24, 2,  9, 9, -6,22, -6,26, 12,31, 26,36, 41,37, 51,34, 59,36, 72,38, 89,30, 90, 8],
  [ 95,  49, 0, 29, 4, 20,11, 15,18, 16,25, 23,32, 34,37, 46,39, 57,37, 66,38, 79,36, 91,26, 86, 7],
  [104,  56, 4, 41, 7, 35,12, 33,18, 35,24, 41,29, 49,33, 59,34, 66,33, 74,32, 81,28, 86,20, 80, 9],
  [108,  63,12, 58,13, 55,15, 54,17, 55,20, 57,22, 61,24, 66,25, 70,24, 73,23, 75,21, 75,17, 71,14]
]

// The front corner lies almost flat. A little of the woven border is
// visible below the loose fold, particularly at the left corner at 1:50.
const hem = [
  [ 72, -23,5,   5,4, 40,4, 57,5, 60,7, 50, 9, 24,10, -7,13,-23,10,-26,7],
  [ 98, -19,1,  -1,0, 38,0, 59,0, 63,4, 55, 9, 26,10,-10,11,-18, 8,-21,4],
  [130, -16,0,  -2,0, 37,0, 60,0, 64,4, 53, 8, 29, 8,  4,11,-12, 7,-18,4],
  [159, -17,0,   6,0, 42,0, 66,0, 69,4, 59, 7, 30, 7,  2,10,-13, 6,-19,3],
  [180, -19,0,   4,0, 42,0, 71,1, 74,4, 62, 6, 33, 6,  0, 8,-16, 6,-21,3],
  [187, -20,0,   5,0, 44,0, 73,1, 75,4, 60, 6, 31, 5,  1, 6,-17, 5,-22,3],
  [190, -20,0,   3,0, 42,0, 73,1, 76,4, 60, 7, 30, 6,  0, 7,-18, 6,-22,3],
  [193, -20,1,   3,1, 42,1, 73,2, 76,4, 60, 7, 30, 6,  0, 7,-18, 6,-22,3],
  [195, -19,3,   2,3, 41,3, 72,4, 74,5, 60, 5, 30, 4,  0, 5,-17, 5,-20,4]
]

// The strip twists towards the front right, doubles back on itself, then
// relaxes onto the hem. The hollow between the two lips opens to the front.
// These and the hem sections are (depth, x, height, x, height, ...).
const turn = [
  [ 38, -40,31,-29,25,-16,29,-12,36,-13,40,-15,42,-17,43,-17,45,-16,47,-17,49,-22,51,-30,52,-38,50,-43,45,-45,40,-44,35],
  [ 53, -44,24,-24,16, -6,20,  0,32, -1,40, -4,44, -7,46, -6,48, -3,50, -4,55,-12,59,-27,60,-40,56,-47,48,-48,36,-47,29],
  [ 68, -37,19,-18, 8,  2,15, 11,28, 11,37,  6,41,  2,44,  4,48,  7,52,  5,58, -6,61,-19,64,-33,59,-40,48,-42,33,-39,26],
  [ 85, -28,11, -6, 6, 13, 9, 22,23, 24,31, 20,36, 13,38, 15,43, 17,49, 15,56,  5,61, -8,62,-22,59,-32,49,-33,33,-24,24],
  [100, -22,13,  5, 6, 26, 8, 37,18, 36,29, 32,35, 24,35, 21,41, 26,44, 27,51, 19,58,  5,59, -9,55,-19,46,-19,35,-10,25],
  [118, -15,13, 12, 5, 40, 8, 50,17, 48,27, 42,33, 33,29, 30,35, 40,41, 42,46, 35,51, 21,54,  4,51, -6,44, -4,31,  4,22],
  [132,  -9,13, 19, 6, 49, 8, 58,15, 56,25, 48,30, 41,25, 34,29, 49,36, 54,42, 46,49, 31,52, 17,48,  6,41,  8,30, 15,21],
  [143,  -4,12, 21, 5, 52, 7, 60,15, 59,26, 52,31, 46,26, 39,22, 38,29, 48,37, 44,42, 32,44, 21,41, 13,34, 16,24, 20,19],
  [155,   1,12, 29, 6, 57, 6, 65,12, 63,23, 55,28, 48,25, 46,17, 39,21, 39,28, 35,34, 28,35, 22,32, 18,25, 21,18, 18,15],
  [165,  10,11, 36, 5, 61, 5, 68,10, 65,19, 59,23, 53,21, 49,14, 43,16, 41,21, 38,25, 33,26, 29,24, 26,20, 25,17, 18,15],
  [177,  35, 7, 54, 5, 66, 6, 72,10, 70,14, 65,16, 60,15, 57,13, 53,15, 51,17, 49,18, 45,18, 41,16, 37,14, 33,12, 29,10],
  [186,  57, 6, 62, 6, 70, 7, 74, 9, 74,12, 71,14, 68,14, 65,13, 63,13, 61,14, 59,14, 56,14, 53,13, 51,11, 52, 9, 55, 8],
  [191,  69,6.9, 71,6.7, 74,7.4, 76,9, 76,11, 75,12, 73,12.5, 72,12.6,
         71,12.5, 70,12.3, 69,12.4, 68,12.3, 66,11.7, 65,10, 66,8.4, 67,7.6]
]

function fold(p, name, rows, around, steps) {
  const across = rows === roll
  const contours = rows.map(([s,...xy]) => {
    const pts = []
    for (let i=0;i<xy.length;i+=2)
      pts.push(across ? new T.Vector3(s,xy[i+1],xy[i]) : new T.Vector3(xy[i],xy[i+1],s))
    return new T.CatmullRomCurve3(pts,true)
  })
  const rails = Array.from({length:around},(_,i) =>
    new T.CatmullRomCurve3(contours.map(c=>c.getPoint(i/around))))
  const pos=[], tex=[], colors=[], index=[]
  const end = (rows.length-1)*steps, stride=around+1
  const {sin,cos} = Math
  // Preserve the scale of the pile as the sections compress. The longitudinal
  // coordinate follows mean travel to keep the UVs ordered inside the curl.
  let prev, travel=0
  for (let j=0;j<=end;j++) {
    const ring = rails.map(c=>c.getPoint(j/end))
    if (prev) travel+=ring.reduce((d,q,i)=>d+q.distanceTo(prev[i]),0)/around
    const free=Math.min(1,j/3,(end-j)/3)
    let perimeter=0
    for (let i=0;i<=around;i++) {
      const k=i%around, q=ring[k]
      if (i) perimeter+=q.distanceTo(ring[i-1])
      const {x,y,z} = q
      const nap=sin(.42*x+.35*y-.52*z)*cos(.31*x-.49*y+.18*z)
      const ripple=sin(.12*x+.061*z-.1*y+.84*cos(.13*z))+.61*cos(.27*y+.19*z-.08*x)+.46*nap
      const loft=T.MathUtils.smoothstep(y,0,17)
      const contact=.085*(1+cos(.21*z-.18*x))
      const h=Math.max(contact<.012 ? 0 : contact,y+loft*ripple*free)
      const edge=rows===hem ? 1.2*sin(.074*x)*free+.012*x : .5*nap*free
      pos.push(.001*(x+.73*loft*ripple*free),.001*h,.001*(z+edge))
      tex.push(.001*perimeter,.001*travel)
      const band=rows===hem && j>=end-3*steps ? (j===end-3*steps ? .72 : 1.16) : 1
      // Shorter, denser loops where the folded edges are pressed together.
      const tuck = rows===turn ? k/around*16-7 : k/around*13-10
      const pile = rows===hem ? 1 : 1-.19*Math.exp(-tuck*tuck)
      const tone=band*pile*(.88+.12*loft+.11*nap+.04*ripple)
      colors.push(tone,tone,tone)
      const a=j*stride+i, b=a+stride
      if (i<around && j<end) index.push(a,a+1,b,b,a+1,b+1)
    }
    prev=ring
  }

  // Close both ends with planar UVs. Share shading across the hidden
  // longitudinal cut so the weave runs all the way around each fold.
  for (const offset of [0,end*stride]) {
    const start=pos.length/3, outline=[]
    for (let i=0;i<around;i++) {
      const a=(offset+i)*3, x=pos[a], y=pos[a+1], z=pos[a+2]
      const u=across ? y : x, v=across ? z : y
      outline.push(new T.Vector2(u,v))
      pos.push(x,y,z)
      tex.push(offset?u:-u,v)
      colors.push(colors[a],colors[a],colors[a])
    }
    for (const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[]))
      index.push(start+a,start+(offset?b:c),start+(offset?c:b))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  // Equal face weights keep the long triangles on the flat hem from
  // flattening the normals around the millimetre turn of its binding.
  const normal=new T.Float32BufferAttribute(new Float32Array(pos.length),3)
  const n=new T.Vector3(), v=new T.Vector3(), tri=new T.Triangle()
  for (let f=0;f<index.length;f+=3) {
    tri.setFromAttributeAndIndices(geo.attributes.position,index[f],index[f+1],index[f+2])
    tri.getNormal(n)
    for (let l=f;l<f+3;l++) {
      const i=index[l]
      v.fromBufferAttribute(normal,i).add(n)
      normal.setXYZ(i,v.x,v.y,v.z)
    }
  }
  for (let i=0;i<=end*stride;i+=stride) {
    n.fromBufferAttribute(normal,i).add(v.fromBufferAttribute(normal,i+around)).normalize()
    for (const k of [i,i+around]) normal.setXYZ(k,n.x,n.y,n.z)
  }
  geo.setAttribute('normal',normal)
  geo.normalizeNormals()
  mesh(p,mat('terry',{color:0x676769,vertexColors:true}),geo).name=name
}

export function washcloth(p) {
  const g=group(p,'Grey cotton washcloth',7.848,.873,-.005,-.037)
  g.scale.y=.95
  fold(g,'Rolled end',roll,39,3)
  fold(g,'Woven border',hem,20,2)
  fold(g,'Turned corner',turn,48,3)
  const tape=mat('cotton',{color:0x9f9e9c,side:T.DoubleSide,vertexColors:true})
  const shades=[]
  const tag=sheet(g,tape,12,5,(u,v,i)=>{
    const c=(i%3===2 && i<11 && v<1) ? .5 : 1
    shades.push(c,c,c)
    return [-.045+.012*u-.015*v,.029-.016*v-.006*u-.003*Math.sin(v*Math.PI),
      .072+.008*u+.017*v,.016*u,.029*v]
  })
  tag.geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  tag.name='Folded care tag'
  return g
}
