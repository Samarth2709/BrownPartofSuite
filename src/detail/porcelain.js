import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {tau} from '../common/forms.js'

const {sin, cos, hypot}=Math

// The shelf and range views show a small blue transfer on white glaze.
let porcelain
function glaze(){
  if(porcelain)return porcelain
  const n=384, pixels=new Uint8Array(4*n*n).fill(255)
  const blue=0x465675, mist=0x8c9db2
  function stroke(ink,r,...points){
    for(let i=2;i<points.length;i+=2){
      const x=points[i-2], y=points[i-1], dx=points[i]-x, dy=points[i+1]-y
      const steps=Math.ceil(hypot(dx,dy)*2)
      for(let j=0;j<=steps;j++){
        const u=Math.round(192+x+dx*j/steps),v=Math.round(137+y+dy*j/steps)
        for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
          if(a*a+b*b>r*r)continue
          const k=4*((v+b)*n+u+a)
          pixels[k]=ink>>16
          pixels[k+1]=ink>>8
          pixels[k+2]=ink
        }
      }
    }
  }
  // Broken arch, distant ridges and their reflections, without lettering.
  for(let i=-5;i<=5;i++){
    const a=.145*i
    stroke(i%3?blue:mist,1,50*sin(a),50*cos(a)-19,56*sin(a),56*cos(a)-19)
  }
  stroke(mist,1,-44,-5,-20,13,-12,5,0,10,14,-4,29,8,43,-6)
  stroke(blue,1,-42,-12,-17,3,-10,-3,8,17,19,3,23,4,41,-12)
  stroke(blue,2,-17,-11,-9,-7,-1,2,-3,-6,9,-2,17,-10)
  stroke(mist,1,-30,-12,0,-8,33,-12)
  for(let i=0;i<5;i++){
    const x=37-i*5, y=-16-i*4
    stroke(i%2?mist:blue,1,-x,y,-9+i*3,y+1)
    stroke(i%2?blue:mist,1,-3+i*3,y,x,y-1)
  }
  const map=new T.DataTexture(pixels,n,n)
  map.name='Blue landscape on ivory porcelain'
  map.colorSpace=T.SRGBColorSpace
  map.repeat.setScalar(1/.244)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  porcelain=mat('porcelain',{map,color:0xf5f4ef,roughness:.172,vertexColors:true,
    userData:{bakeColor:0xf1f0ec}})
  return porcelain
}

// Radius and height in mm. Both ends are closed by planar discs. The
// unglazed bearing ring sits at zero and clears the sink cutout by 6 mm.
const section=[
  [23.2,3],[24.8,2.55],[25.45,.55],[26.15,0],[29.35,0],[30.05,.48],
  [30.7,2.25],[33.5,2.97],[35.71,4.65],[36.82,7.05],
  [37.1,10.3],[37.23,17.1],[37.39,24.5],[37.51,31.3],
  [38.18,65.4],[38.3,72.2],[38.44,79.6],[38.56,86.4],
  [38.68,93.5],[38.11,94.85],[36.7,95.45],[35.41,94.89],[34.81,93.55],
  [33.42,18.7],[32.55,13.8],[29.77,10.37],[24.66,8.86]
]

// From the lower joint, over the flattened thumb rest and back into the
// upper joint. Each station gives centre, tangent angle and ellipse radii.
const grip=[
  [37.85,20.8,0,8.45,9.8],[39.3,20.8,0,6.5,8.45],[41.9,21,9,5.5,7.75],
  [46.2,22.4,25,5.02,7.65],[51.2,25.35,37,4.72,7.45],[55.65,29.6,51,4.7,7.48],
  [59.15,35.25,65,4.8,7.68],[61.64,41.72,73,4.93,7.94],[63.2,48.6,82,5,8.15],
  [63.6,55.1,92,5.15,8.35],[62.79,60.9,104,5.29,8.4],[60.86,66.14,118,5.48,8.49],
  [57.69,70.41,135,5.62,8.52],[53.47,73.45,151,5.64,8.47],[48.84,75.13,166,5.5,8.41],
  [45.14,75.76,174,5.53,8.35],[42.57,75.9,180,5.74,8.39],
  [40.35,75.9,180,6.61,9.22],[38.85,75.9,180,8.47,10.05]
]

function form(){
  const pos=[], normal=[], uv=[], color=[], index=[]
  const sides=32, last=section.length-1
  function vertex(p,n,u,v,tint){
    pos.push(p.x*.001,p.y*.001,p.z*.001)
    normal.push(n.x,n.y,n.z)
    uv.push(u*.001,v*.001)
    color.push(...tint)
    return pos.length/3-1
  }
  function quad(a,b,c,d){
    index.push(a,b,c,c,b,d)
  }
  const slopes=section.slice(1).map(([r,y],i)=>
    new T.Vector2(y-section[i][1],section[i][0]-r).normalize())
  const wall=[]
  let v=section[0][0]
  for(let j=0;j<=last;j++){
    const [r,y]=section[j]
    if(j)v+=hypot(r-section[j-1][0],y-section[j-1][1])
    const slope=j===0||j===last ? new T.Vector2(0,j?1:-1)
      : slopes[j-1].clone().add(slopes[j]).normalize()
    // Two 3 by 3 openings in the outer wall. Each perimeter becomes a
    // twelve-sided section of the handle, with matching normals at the cut.
    const row=[], cut=j>=10&&j<=17 ? (j-10)%4 : 0
    for(let i=0;i<=sides;i++){
      if(cut>0&&cut<3&&i>6&&i<9){
        row.push(null)
        continue
      }
      const a=tau*((i%sides)+.5)/sides, x=sin(a), z=cos(a)
      const p=new T.Vector3(x*r,y,z*r), n=new T.Vector3(x*slope.x,slope.y,z*slope.x)
      const clay=Math.max(0,1-y/2.4)
      const pool=j>=22 ? .035+.022*(1-y/94) : j<10 ? .027 : .008
      const tone=1-.006*(1+sin(3*a+y*.026))
      const tint=[tone-pool-.14*clay,tone-pool*.67-.18*clay,tone-pool*.3-.25*clay]
      const id=vertex(p,n,i*244/sides,v,tint)
      row.push({p,n,tint,id})
      if(!i||!j||(cut&&i>6&&i<=9))continue
      quad(wall[j-1][i-1].id,wall[j-1][i].id,row[i-1].id,id)
    }
    wall.push(row)
  }
  for(const j of [0,last]){
    const sign=j?1:-1, n=new T.Vector3(0,sign,0)
    const centre=vertex(new T.Vector3(0,section[j][1],0),n,40,190,wall[j][0].tint)
    const rim=wall[j].slice(0,sides).map(({p,tint})=>vertex(p,n,40+p.x,190-sign*p.z,tint))
    for(let i=0;i<sides;i++){
      const a=rim[i],b=rim[(i+1)%sides]
      if(j)index.push(centre,a,b)
      else index.push(centre,b,a)
    }
  }

  function joint(j,dir){
    const loop=[[0,0],[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1]]
    return loop.map(([u,v])=>wall[j+v*dir][6+u])
  }
  const rings=[joint(10,1)]
  for(const [x,y,angle,h,w] of grip){
    const t=angle*tau/360, row=[]
    for(let i=0;i<12;i++){
      const a=tau*(i-1.5)/12, z=-w*sin(a), d=h*cos(a)
      // Conform the two flared ends to the cylindrical wall.
      const bend=Math.max(0,1-(x-38)/5)*z*z/76
      const p=new T.Vector3(x+d*sin(t)-bend,y-d*cos(t),z)
      const pool=Math.max(0,1-(x-36)/7)*.055
      row.push({p,tint:[.985-pool,.99-pool*.75,.995-pool*.46]})
    }
    rings.push(row)
  }
  rings.push(joint(17,-1))
  function tangent(a,b,c){
    return b.clone().sub(a).normalize().add(c.clone().sub(b).normalize())
  }
  // Keep the UV columns parallel through the flares and use the mean
  // length around each bend so the inside of the grip cannot fold over.
  let prev, length=0
  for(let j=0;j<rings.length;j++){
    const ring=rings[j], row=[]
    if(j)for(let i=0;i<12;i++)length+=ring[i].p.distanceTo(rings[j-1][i].p)/12
    for(let i=0;i<=12;i++){
      const k=i%12, {p,n,tint}=ring[k]
      const before=ring[(k+11)%12].p, after=ring[(k+1)%12].p
      const outward=n??tangent(before,p,after)
        .cross(tangent(rings[j-1][k].p,p,rings[j+1][k].p)).normalize()
      row.push(vertex(p,outward,i*3.6,length,tint))
      if(i&&j)quad(prev[i-1],prev[i],row[i-1],row[i])
    }
    prev=row
  }
  const g=new T.BufferGeometry()
  for(const [key,array,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(array,size))
  g.setIndex(index)
  return g
}

let shape
export function cup(p,x,y,z,finish='porcelain',yaw=0){
  const g=group(p,'Mug',x,y,z,yaw)
  mesh(g,finish==='porcelain'?glaze():finish,shape??=form()).name='Glazed mug with pulled handle'
  return g
}
