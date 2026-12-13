import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {sheet, tau} from '../common/forms.js'

const {sin,cos,exp,abs,hypot}=Math
const bell=(x,r)=>exp(-((x/r)**2))
const mix=(a,b,t)=>a+(b-a)*t

// Chair-local millimetres. The back is at -Z, the seat at +Z. Every
// third column coincides with a station on the twelve-piece maple bow.
// Follow the inside of the turn, then the uncompressed outer surface.
//           y, z, spread at posts, added height, added depth
const bend=[
  [-41,-23,-12, 0,-13], [-17,-17,-12, 3,-14], [-5,-13,-6, 8,-12],
  [ .6, -8,  0,13, -7], [ 0,  0, 0,16,  0], [ .6, 8, 0,14, 7],
  [ -5, 17, 17, 9, 12], [-17,25,22, 4, 15], [-41,28,23, 0,14]
]
// Fractional drops, then distances above the edge for the turned welt.
const back=[.06,.14,.23,.33,.44,.55,.65,.74,.81,-56,-50,-47,-44,-20,-5,0]
const front=[.08,.17,.28,.39,.50,.61,.70,.77,-50,-45,-42,-39,-17,-5,0]

function panel(a,j,outer) {
  const x=224*a, y=839-8*a*a, z=-265+43*a*a
  const post=bell(abs(x)-176,52)
  const nap=.027*sin(12*a+j*.67)+.019*cos(21*a-.47*j)
  const loft=1+.30*bell(x-134,42)+.18*bell(x+37,56)+.09*cos(23*a)
  if(j>=0 && j<bend.length) {
    const [h,d,p,dy,dz]=bend[j]
    const fill=outer*loft
    return [x,y+h+dy*fill,z+d+p*post+dz*fill,1+nap]
  }
  const rear=j<0
  const row=rear?back[-1-j]:front[j-bend.length]
  const length=rear ? 386+43*a+42*bell(x-37,65)-24*bell(x+103,41)
                    : 295-17*a+27*bell(x+99,65)-19*bell(x-156,48)
  const t=row>0?row:1+row/length
  const release=1-(1-t)**4
  const hem=row<=0, stitch=row===(rear?-47:-42)
  const gauge=hem ? (stitch?9.5:row===0?8:11) : 10+4*bell(t-.72,.20)
  const h=y-41-length*t+t*(6*sin(6*a+1.8*t)+3*cos(11*a-t))
  let X,depth,shade
  if(rear) {
    // The lifted right corner pulls a diagonal valley across the broad
    // back. A second, shorter fold opens towards the low cuff.
    X=x+t*(14-19*a+6*sin(6*t+2*a))+20*t*(2*t-1)*bell(x+221,90)
    const pull=x+162-103*t+24*t*t
    const tuck=x-155+39*t
    depth=38+8*sin(5*a-3*t)+17*bell(pull-51,42)-15*bell(pull,21)
      +bell(t-.48,.32)*(18*bell(tuck+33,37)-12*bell(tuck,19))
      +11*bell(x+40,94)*sin(7*t+2*a)+5*sin(9*a+2*t)*t
      +10*bell(1-t,.21)*sin(8*a-.7)+7*bell(t-.72-.13*a,.06)
      -10*bell(t-.59-.32*a,.056)*bell(x+136,70)
    shade=1-release*(.29*bell(pull,24)+.20*bell(tuck,21)*bell(t-.4,.4))
  } else {
    // The seat side has one deep curved tuck, fading into a much
    // flatter stretched area over the centre of the rail.
    X=x+t*(9-33*a+7*sin(5*t-a))
    const tuck=x+68+94*t-13*sin(4*t)
    depth=75+18*bell(tuck+44,37)-31*bell(tuck,23)+12*bell(tuck-31,32)
      +11*cos(4*a-2*t)+13*bell(x-164+45*t,35)*sin(4*t)
      +t*t*(33+14*cos(8*a+t)+23*bell(t+.13*a-.78,.09))
    shade=1-.38*release*bell(tuck,26)
  }
  // Ease the underarm out over the end of the bow before it pulls in
  // at the elbow. The sleeve and torso overlap inside the seam.
  X-=23*bell(x+234,48)*bell(t-.29,.24)*release
  const base=rear?23+12*post:28+23*post
  const outward=mix(base,depth,release)+outer*mix((rear?13:14)*loft,gauge,release)
  return [X,h,z+(rear?-outward:outward),(shade+nap)*(stitch ? .68 : hem ? .88 : 1)]
}

function body(p,cloth,stitches) {
  const nx=39, ny=back.length+bend.length+front.length, layer=nx*ny
  const pos=[],uv=[],colors=[],idx=[]
  function add(x,y,z,u,v,c){
    pos.push(x*.001,y*.001,z*.001)
    uv.push(u*.001,v*.001)
    colors.push(c,c,c)
  }
  function quad(a,b,c,d){idx.push(a,b,d,b,c,d)}
  for(const outside of [1,0]){
    const arc=new Float32Array(nx)
    for(let j=0;j<ny;j++){
      let u=0
      for(let i=0;i<nx;i++){
        const [x,y,z,c]=panel((19-i)/18,j-back.length,outside)
        const id=pos.length/3
        const distance=k=>hypot(x-pos[3*k]*1000,y-pos[3*k+1]*1000,z-pos[3*k+2]*1000)
        // Carry the knit over the edge with a 12 mm allowance on the lining.
        if(outside){
          if(i)u+=distance(id-1)
          if(j)arc[i]+=distance(id-nx)
          add(x,y,z,u,arc[i],c)
        } else {
          const k=(id-layer)*2
          add(x,y,z,uv[k]*1000+12*(2*i/(nx-1)-1),uv[k+1]*1000+12*(2*j/(ny-1)-1),c*.68)
        }
        if(i&&j){
          const a=id-nx-1
          if(outside)quad(a,a+1,id,id-1)
          else quad(a,id-1,id,a+1)
        }
      }
    }
  }
  // Rolled binding around both cut edges and the two hems. Leave the
  // inner and outer faces joined so no line of daylight cuts the fold.
  const edge=[]
  for(let i=0;i<nx-1;i++)edge.push(i)
  for(let j=0;j<ny-1;j++)edge.push(j*nx+nx-1)
  for(let i=nx-1;i>0;i--)edge.push(layer-nx+i)
  for(let j=ny-1;j>0;j--)edge.push(j*nx)
  let last=edge
  for(const f of [.25,.75,1]){
    const ring=edge.map(id=>{
      if(f===1)return id+layer
      const i=id%nx,j=Math.floor(id/nx)
      const dx=i===0?1:i===nx-1?-1:0, dy=j===0||j===ny-1?-1:0
      const coord=k=>1000*mix(pos[id*3+k],pos[(id+layer)*3+k],f)
      const tex=k=>1000*mix(uv[id*2+k],uv[(id+layer)*2+k],f)
      add(coord(0)+3*dx,coord(1)+2.6*dy,coord(2),tex(0),tex(1),.81)
      return pos.length/3-1
    })
    for(let i=0;i<edge.length;i++){
      const k=(i+1)%edge.length
      quad(last[k],last[i],ring[i],ring[k])
    }
    last=ring
  }
  const geo=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(p,cloth,geo).name='Folded jersey and waistband'
  stitches(geo,4*nx,nx-1)
  stitches(geo,(ny-5)*nx,nx-1)
}

// Centre, two flattened radii, pitch towards the seat, sideways bend,
// twist. The trailing sleeve hangs free. The other elbow tips forward
// and the forearm comes to rest across the seat. Angles in degrees.
const hanging=[
  [219,842,-225,  3, 5,  0,  58,  0],
  [240,836,-225, 12,24,  0,  25,  4],
  [249,813,-228, 21,58, -4,   9,  6],
  [256,767,-235, 25,71, -8,   5, 10],
  [257,710,-244, 25,71, -8,   0,  6],
  [259,637,-253, 27,69,-11,   5, 12],
  [262,553,-269, 29,67,-18,   9, 24],
  [259,509,-287, 29,61,-15,   0, 36],
  [256,457,-298, 27,56, -8,   3, 56],
  [261,397,-302, 24,55, -6,   9, 82],
  [270,332,-303, 22,52,  0,   8,105],
  [275,270,-301, 19,53,  4,   3,111],
  [276,229,-296, 18,51,  7,   5,109]
]
const tucked=[
  [-218,842,-224,  3, 5,   0,-60,  0],
  [-241,836,-220, 13,25,   3,-24,  5],
  [-253,810,-208, 24,57,   8, -9,  5],
  [-263,757,-201, 29,76,  11, -1,  6],
  [-262,704,-181, 31,67,  21,  6,  9],
  [-256,648,-148, 30,65,  30, 12, 20],
  [-232,599,-111, 32,59,  35, 11, 46],
  [-211,552, -82, 36,65,  40, 16, 65],
  [-194,515, -51, 33,58,  56, 23, 83],
  [-163,494, -20, 29,58,  79, 37, 89],
  [-124,485,   1, 26,60,  90, 59, 90],
  [ -79,484,  19, 26,53,  90, 73, 90],
  [ -35,482.7,26, 24,52,  90, 83, 90]
]

// Radius steps at the gathered seam and recessed return of the cuff.
const cuff=[
  [9,.94,1],[13,.84,.67],[15,.84,1.1],[18,.86,.89],
  [48,.82,.88],[56,.84,.93],[59,.81,.92],[60,.74,.69],
  [57,.69,.49],[41,.67,.30],[34,.36,.20],[33,.03,.17]
]

function sleeve(p,cloth,path,stitches){
  const n=24, steps=2*(path.length-1)
  const rows=[]
  let length=0
  for(let i=0;i<=steps;i++){
    const k=Math.floor(i/2), b=path[k], c=path[k+1]
    const prev=path[k-1]||b, next=path[k+2]||c
    const row=i%2?b.map((v,j)=>(9*(v+c[j])-prev[j]-next[j])/16):b
    const last=rows.at(-1)
    if(i)length+=hypot(row[0]-last[0],row[1]-last[1],row[2]-last[2])
    rows.push([...row,1,length])
  }
  const rad=Math.PI/180
  const [x,y,z,w,h,tilt,bend,twist]=path.at(-1)
  const a=tilt*rad,b=bend*rad
  for(const [d,r,shade] of cuff){
    const arc=length+(r<.75?124-d:d)
    rows.push([x+d*sin(b),y-d*cos(a)*cos(b),z+d*sin(a)*cos(b),
      w*r,h*r,tilt,bend,twist,shade,arc])
  }
  const color=[]
  const sleeve=sheet(p,cloth,n,rows.length-1,(u,v,i,j)=>{
    const [x,y,z,w,h,tilt,bend,twist,shade,arc]=rows[j]
    const a=rad*tilt,b=rad*bend,c=rad*twist
    const angle=tau*u, t=j/steps
    const groove=bell(sin(angle-.67+1.1*t),.26)
    const gather=bell(t-.56-.09*cos(angle+.6),.08)
    const ripple=sin(3*angle+5*t)+.52*sin(5*angle-4*t)
    const loose=j<=steps?1:.17
    const pull=t-.55-.057*cos(angle+.6)
    const shape=1+loose*(.067*ripple-.21*groove+.13*gather
      +.091*bell(pull,.043)-.11*bell(pull-.073,.036)
      +.09*sin(36*t+3*cos(angle))*bell(t-.83,.17))
    const dx=w*shape*cos(angle),dz=h*shape*sin(angle)
    const across=dx*cos(c)-dz*sin(c), up=dz*cos(c)+dx*sin(c)
    const tone=shade*(1-.19*groove*loose+.033*ripple+.08*gather)
    color.push(tone,tone,tone)
    // The bottom of the folded forearm flattens on the seat.
    const height=y+across*sin(b)*cos(a)+up*sin(a)
    return [(x+across*cos(b))*.001,
      (path===tucked ? Math.max(457.5,height) : height)*.001,
      (z-across*sin(b)*sin(a)+up*cos(a))*.001,u*.257,arc*.001]
  },1,1,true)
  const geo=sleeve.geometry
  // Close the shoulder inside the body and the tiny, dark end of the
  // cuff recess. Round the normals over the two rings.
  const index=[...geo.index.array]
  const {position,normal,uv}=geo.attributes
  const pos=[...position.array],norm=[...normal.array],tex=[...uv.array]
  for(const end of [0,rows.length-1]){
    const start=end*(n+1),h=end?1:-1,id=pos.length/3
    const [x,y,z,,,tilt,bend,,,arc]=rows[end],a=tilt*rad,b=bend*rad
    const axis=new T.Vector3(sin(b),-cos(a)*cos(b),sin(a)*cos(b)).multiplyScalar(h)
    pos.push(x*.001,y*.001,z*.001)
    norm.push(axis.x,axis.y,axis.z)
    tex.push(.1285,arc*.001+h*.003)
    color.push(.18,.18,.18)
    for(let i=start;i<=start+n;i++){
      new T.Vector3().fromBufferAttribute(normal,i).lerp(axis,.29).normalize().toArray(norm,i*3)
    }
    for(let i=start;i<start+n;i++){
      if(end)index.push(id,i,i+1)
      else index.push(id,i+1,i)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setIndex(index)
  sleeve.name=path===hanging?'Loose sleeve':'Turned sleeve'
  stitches(geo,(steps+3)*(n+1),n)
}

// Short, flat topstitches follow the tessellated edge so the thread
// stays attached through the tightest turns. All four runs batch together.
export function pullover(g){
  const p=group(g,'Navy pullover on chair')
  const cloth=mat('cotton',{color:0x17234b,roughness:.94,vertexColors:true})
  const pos=[],uv=[],index=[]
  function stitches(geo,start,n){
    const {position,normal}=geo.attributes
    const point=i=>new T.Vector3().fromBufferAttribute(position,i)
    for(let i=start;i<start+n;i++){
      const l=point(i),r=point(i+1)
      const count=Math.max(1,Math.round(l.distanceTo(r)/.0038))
      const along=r.clone().sub(l)
      const normalAt=k=>new T.Vector3().fromBufferAttribute(normal,k)
      for(let j=0;j<count;j++){
        const id=pos.length/3
        const up=normalAt(i).lerp(normalAt(i+1),(j+.5)/count).normalize()
        const across=up.clone().cross(along).setLength(.00028)
        for(const end of [.09,.85]){
          const pt=l.clone().lerp(r,(j+end)/count).addScaledVector(up,.00034)
          pos.push(...pt.clone().sub(across).toArray(),...pt.add(across).toArray())
          const u=along.length()*end/count
          uv.push(u,0,u,.00056)
        }
        index.push(id,id+2,id+1,id+1,id+2,id+3)
      }
    }
  }
  body(p,cloth,stitches)
  sleeve(p,cloth,hanging,stitches)
  sleeve(p,cloth,tucked,stitches)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(p,mat(0x34436b,{roughness:.89}),geo).name='Tonal stitching'
  return p
}
