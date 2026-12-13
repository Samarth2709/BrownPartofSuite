import * as T from 'three'
import {box, group, mat, mesh, rod, uv} from '../kit.js'
import {turn} from '../common/forms.js'

// Mould dimensions in mm. The front (+Z) flares, the back tapers and the
// waist of the two covers drifts slightly to the right above the stand.
const wave=t=>Math.sin(Math.PI*t)
const roof=z=>363+35*(z+132)/261+5*wave((z+132)/261)
function flank(side,y,z,inset=0){
  const u=(z+132)/261, v=(y-24)/(roof(z)-24)
  const center=4+4*u+2*v+2*wave(v)
  const radius=37+3*u-6*wave(v)+(18*u-11)*v*v+3.5*wave(u)
  return center+side*(radius-inset)
}

function surface(parent,finish,name,build){
  const positions=[],indices=[]
  const point=(x,y,z)=>positions.push(x*.001,y*.001,z*.001)/3-1
  const split=i=>positions.push(positions[3*i],positions[3*i+1],positions[3*i+2])/3-1
  const quad=(a,b,c,d)=>indices.push(a,b,d,d,b,c)
  build(point,quad,indices,split)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  mesh(parent,finish,uv(geometry)).name=name
}

function covers(p){
  const ivory=mat('plastic',{color:0xf0f1f4,roughness:.44})
  surface(p,ivory,'Satin covers · rolled perimeter',(point,quad)=>{
    const us=[0,.012,.032,.1,.22,.36,.5,.64,.78,.9,.968,.988,1]
    const vs=[0,.009,.024,.075,.16,.265,.38,.5,.62,.735,.84,.925,.976,.991,1]
    const w=us.length,h=vs.length
    const rim=[]
    for(let i=0;i<w-1;i++)rim.push([i,0])
    for(let j=0;j<h-1;j++)rim.push([w-1,j])
    for(let i=w-1;i>0;i--)rim.push([i,h-1])
    for(let j=h-1;j>0;j--)rim.push([0,j])
    for(const side of [-1,1]){
      function sample(i,j,dx,lip=0){
        // Round just the four corners in the sheet's unbent coordinates.
        const a=us[i],b=vs[j]
        const u=Math.max(0,1-Math.min(a,1-a)*261/8)
        const v=Math.max(0,1-Math.min(b,1-b)*350/8)
        const dz=8*u*(1-Math.sqrt(1-v*v*.5))
        const dy=8*v*(1-Math.sqrt(1-u*u*.5))
        const z=-132+261*a+(2*a-1)*(lip-dz-5*wave(b))
        const bottom=28-8*a
        const y=bottom+b*(roof(z)-bottom)+(2*b-1)*(lip-dy)
        return point(flank(side,y,z,1.6)+dx,y,z)
      }
      function face(sign){
        const rows=vs.map((v,j)=>us.map((u,i)=>sample(i,j,1.6*sign)))
        for(let j=1;j<h;j++)for(let i=1;i<w;i++){
          const a=rows[j-1],b=rows[j]
          if(sign<0)quad(a[i-1],a[i],b[i],b[i-1])
          else quad(b[i-1],b[i],a[i],a[i-1])
        }
        return rim.map(([i,j])=>rows[j][i])
      }
      let last=face(-1)
      for(const row of [rim.map(([i,j])=>sample(i,j,-1,.6)),
        rim.map(([i,j])=>sample(i,j,1,.6)),face(1)]){
        for(let i=0;i<rim.length;i++){
          const j=(i+1)%rim.length
          quad(last[i],row[i],row[j],last[j])
        }
        last=row
      }
    }
  })
}

// Longitudinal section of the dark insert, from the rear up over the
// crown to the polished front. The two intake channels follow this roll.
const outline=[
  [-121,43],[-121,75],[-121,116],[-121,160],[-121,208],[-121,256],[-121,303],
  [-121,329],[-119.7,336],[-115,342.5],[-109,346.6],[-101,roof(-101)-17],
  ...[-81,-58,-34,-10,14,38,58,74].map(z=>[z,roof(z)-17]),
  [85,374],[96,372.4],[106,367.6],[113.6,360],[118.5,350],[120,339],
  [120,316],[120,278],[120,237],[120,196],[120,155],[120,114],[120,75],
  [120,43],[118.7,36.5],[115,31],[109.5,27.3],[103,26],
  [72,26],[36,26],[0,26],[-36,26],[-72,26],[-104,26],
  [-110.5,27.3],[-116,31],[-119.7,36.5]
]

function insert(p){
  const piano=mat('black',{color:0x14151a,roughness:.19})
  const graphite=mat('black',{color:0x292b30,roughness:.51})
  const n=outline.length
  surface(p,piano,'Rolled fascia and inset air channels',(point,quad,indices,split)=>{
    // [distance from cover, depth below crown]. The outer lips seat
    // inside the covers, leaving the floor of the vents in shadow.
    const section=[[2.5,10],[14,10],[15,9],[15,2],[15.55,.55],[17,0]]
    const rows=outline.map(([z,y],i)=>{
      const [za,ya]=outline[(i+n-1)%n], [zb,yb]=outline[(i+1)%n]
      const len=Math.hypot(zb-za,yb-ya)
      function strip(side){
        return section.map(([inset,d])=>{
          const Y=y-d*(zb-za)/len,Z=z+d*(yb-ya)/len
          return point(flank(side,Y,Z,inset),Y,Z)
        })
      }
      return [...strip(-1),...strip(1).reverse()]
    })
    for(let i=0;i<n;i++){
      const a=rows[i],b=rows[(i+1)%n]
      for(let j=1;j<a.length;j++)quad(a[j-1],b[j-1],b[j],a[j])
    }
    for(const s of [-1,1]){
      const c=point(6+s*14,188,0)
      // Keep the large concealed side faces out of the vent lip normals.
      const ends=rows.map(row=>split(s<0?row[0]:row.at(-1)))
      ends.forEach((a,i)=>{
        const b=ends[(i+1)%n]
        if(s<0)indices.push(c,b,a)
        else indices.push(c,a,b)
      })
    }
  })

  // Separate vanes with actual gaps, all in one mesh. Lean the lower
  // ends towards the rear so the grille reads even at a grazing angle.
  surface(p,graphite,'Paired banks of cooling vanes',(point,quad)=>{
    const flat=(...corners)=>quad(...corners.map(q=>point(...q)))
    function vane(z,y,dz,dy){
      for(const side of [-1,1]){
        const edges=[2.6,15.4].map(inset=>[[0,1],[1.75,1],[.1,10.6],[-1.65,10.6]].map(([t,d])=>{
          const Y=y+t*dy-d*dz, Z=z+t*dz+d*dy
          return [flank(side,Y,Z,inset),Y,Z]
        }))
        const [a,b]=side<0?edges:edges.reverse()
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          flat(a[i],a[j],b[j],b[i])
        }
        flat(...a.slice().reverse())
        flat(...b)
      }
    }
    for(let z=-98;z<73;z+=6.5)vane(z,roof(z)-17,.99,(roof(z+1)-roof(z-1))*.5)
    for(let y=42;y<328;y+=8)vane(-121,y,0,1)
  })
}

export function upright(g){
  const p=group(g,'Upright game console',.59,0,-.111,-.42)
  turn(p,'black',.005,0,.013,[[.001,0],[.064,0],[.069,.003],[.07,.007],
    [.069,.01],[.064,.013],[.038,.016],[.034,.019],[.031,.026],
    [.029,.027],[.001,.027],[.001,0]],32).name='Low circular stand'
  covers(p)
  insert(p)
  const alloy=mat('steel',{color:0x888c94,roughness:.37})
  const dark=mat('black',{color:0x07080a,roughness:.65})
  // Unmarked front sockets, with a recessed tongue and a slim power key.
  for(const [y,h] of [[.151,.014],[.182,.009]]){
    box(p,alloy,.009,y,.1202,.006,h,.001,.00045,1)
    box(p,dark,.009,y,.1207,.0049,h-.001,.0007,.00032,1)
    box(p,'black',.0097,y,.121,.0012,h-.003,.0005)
  }
  box(p,dark,.009,.064,.1202,.004,.024,.0012,.0005,1)
  box(p,alloy,.009,.064,.1209,.002,.021,.001,.00045,1)

  // The parent routes the lead from the strain relief, in g coordinates.
  box(p,dark,.005,.084,-.121,.021,.014,.003,.0014,1)
  box(p,'rubber',.005,.084,-.130,.017,.011,.018,.002,2)
  rod(p,'rubber',.005,.084,-.138,.005,.084,-.151,.0053,.0043,10)
  p.updateMatrix()
  return new T.Vector3(.005,.084,-.151).applyMatrix4(p.matrix).toArray()
}
