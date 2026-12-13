import * as T from 'three'
import { block, box, group, mat, mesh, rod, uv } from '../kit.js'
import { sheet, tau } from '../common/forms.js'
import { L } from '../layout.js'

const back = 4.906, inside = 4.915, shelf = 5.36, stile = 5.362, lip = 5.369, front = 5.37
const north = -.158, south = 2.111, pitch = .45, thickness = .019
const levels = [3.662, 4.006, 4.266, 4.525, 4.840]
// Double sidewalls where neighbouring cases meet. Outside walls are single.
const post = i => i>0 && i<5 ? .034 : thickness
const divider = i => -.1485 + pitch*i
const pinRadius = .0025, pinInset = .037, boreRadius = pinRadius+.00015

// Both ranks of drillings follow the same pitch as the occupied peg positions.
// Use real blind recesses so the dots foreshorten into the side panels.
function drilledFace(width, height, radius, centerY) {
  const w = width/2 - radius, h = height/2 - radius
  const outline = [[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y]) => new T.Vector2(x,y))
  const holes = [], cups = [], indices = []
  for (const side of [-1,1]) for (let row=1; row<levels.length; row++) {
    const x = side*(width/2-pinInset)
    for (let step=1; step<=3; step++) {
      const y = levels[row]-centerY-thickness-pinRadius-step*(levels[row]-levels[row-1])/4
      const rim = [], start = cups.length/3
      cups.push(x,y,-.004)
      for (let i=0; i<6; i++) {
        const angle = tau*i/6
        const p = new T.Vector2(x+boreRadius*Math.cos(angle), y+boreRadius*Math.sin(angle))
        rim.push(p)
        cups.push(p.x,p.y,0)
        indices.push(start, start+1+i, start+1+(i+1)%6)
      }
      holes.push(rim)
    }
  }
  const face = new T.BufferGeometry(), bores = new T.BufferGeometry()
  face.setIndex(T.ShapeUtils.triangulateShape(outline,holes).flat())
  face.setFromPoints(outline.concat(...holes))
  bores.setAttribute('position',new T.Float32BufferAttribute(cups,3))
  bores.setIndex(indices)
  return [uv(face),uv(bores)]
}

function uprights(p) {
  const w = stile-inside, h = levels[4]-thickness-levels[0], bevel = .0011
  const y = levels[0]+h/2, x = (inside+stile)/2
  const [face,bores] = drilledFace(w,h,bevel,y)
  const core = mat(0x816d55,{roughness:.94})
  for (let i=0; i<=5; i++) {
    const panel = group(p,'Upright '+i,x,y,divider(i))
    const board = box(panel,'white',0,0,0,w,h,post(i),bevel)
    // Replace just the two broad flats facing into bays. Leave the rolled
    // edges and outer ends intact, without modifying kit's cached geometry.
    const g = board.geometry.clone(), index = g.index.array, keep = []
    const normal = g.attributes.normal
    for (let j=0; j<index.length; j+=3) {
      const tri = index.subarray(j,j+3)
      if (i<5 && tri.every(k=>normal.getZ(k)===1)) continue
      if (i>0 && tri.every(k=>normal.getZ(k)===-1)) continue
      keep.push(...tri)
    }
    g.setIndex(keep)
    board.geometry = g
    for (const side of [-1,1]) {
      if ((side<0 && i===0) || (side>0 && i===5)) continue
      const z = side*post(i)/2
      const wall = mesh(panel,'white',face,0,0,z)
      wall.rotation.y = side<0 ? Math.PI : 0
      mesh(wall,core,bores)
      for (const top of levels.slice(1,4)) for (const end of [-1,1]) {
        const px = end*(w/2-pinInset), py = top-y-thickness-pinRadius
        rod(wall,'steel',px,py,0,px,py,.011,pinRadius,pinRadius,6)
      }
    }
  }
}

function cupboards(p, floor, mid, span) {
  const kick = floor+.084, under = levels[0]-thickness
  const body = 5.349, plinth = 5.305
  const base = group(p,'Recessed plinth and flush cupboard fronts')
  box(base,mat('white',{color:0xd7d4cc,roughness:.62}),
    (back+plinth)/2,(floor+kick)/2,mid,plinth-back,kick-floor,span-.044,.001,1)
  box(base,'white',(back+body)/2,(kick+under)/2,mid,body-back,under-kick,span,.001,1)
  // Narrow shadow line behind the overlay doors, visible at the joints.
  box(base,0x817f78,body+.001,(kick+under)/2,mid,.002,under-kick-.004,span-.008)
  const finish = mat('white',{color:0xebeae5,roughness:.39})
  for (let i=0; i<5; i++) {
    const a = i===0 ? north : divider(i), b = i===4 ? south : divider(i+1)
    box(base,finish,front-thickness/2,(kick+under)/2,(a+b)/2,
      thickness,under-kick-.005,b-a-.0026,.0015)
  }
}

// Short, tapered rubs on the edge tape where bins slide past the lip.
function wear(p) {
  const rub = mat('white',{color:0xcac5b9,roughness:.73})
  for (const [x,y,z,length] of [
    [lip,3.648,.564,.022], [lip,3.649,.592,.006], [lip,3.658,1.03,.011],
    [shelf,4.003,.372,.014], [shelf,4.254,1.105,.009], [stile,4.116,divider(4),.005]
  ]) {
    sheet(p,rub,3,1,(u,v)=>[
      x+.00009, y+.0011*u+(v-.5)*(.00025+.00095*Math.sin(u*Math.PI)), z-length*u
    ],length,.001)
  }
}

export function cubbies(parent) {
  const p = group(parent,'North storage · fitted cupboards and open cubbies')
  const floor = L.closets.storage.y, mid = (north+south)/2, span = south-north
  const high = levels[4], low = levels[0]
  block(p,(back+front)/2,(floor+high)/2,mid,front-back,high-floor,span)
  cupboards(p,floor,mid,span)
  const lining = mat('white',{color:0xe8e7e1,roughness:.55})
  box(p,lining,(back+inside)/2,(low+high-thickness)/2,mid,inside-back,high-thickness-low,span)
  for (const [y,edge] of [[low,lip],[high,stile]]) {
    box(p,'white',(back+edge)/2,y-thickness/2,mid,edge-back,thickness,span,.0012)
  }
  uprights(p)
  for (let i=0; i<5; i++) {
    const a=post(i), b=post(i+1)
    const bay = group(p,'Adjustable shelves '+i,0,0,divider(i)+pitch/2+(a-b)/4)
    for (const y of levels.slice(1,4)) {
      box(bay,'white',(inside+shelf)/2,y-thickness/2,0,
        shelf-inside,thickness,pitch-(a+b)/2-.0016,.0009,1)
    }
  }
  wear(p)
  return p
}
