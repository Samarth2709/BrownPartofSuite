import {BufferGeometry,Float32BufferAttribute} from 'three'
import {group,mat,mesh,uv} from '../kit.js'
import {L} from '../layout.js'

// The existing lid is the panel face. Only the folded edges and underside
// of each runner project into the room. Stop cross tees at the main flanges.
function grid(parent,name,room,east,runners,lamp) {
  const pos=[],shade=[],index=[]
  const edge=.019, half=.009, joint=.0004
  const {y,h}=room, x0=room.x0+joint, x1=east-joint
  const z0=room.z0+joint, z1=room.z1-.003-joint // south tile liner
  function face(points) {
    const start=pos.length/3
    for(const [x,drop,z,v] of points){
      pos.push(x,-drop,z)
      shade.push(v,v,v)
    }
    for(let i=2;i<points.length;i++)index.push(start,start+i-1,start+i)
  }

  function rail(axis,a,b,center,width=2*half) {
    const r=width/2
    // Dark contact edge, rolled shoulder, flat enamel face. The back is
    // open against the slab so there are no coincident ceiling polygons.
    const rim=[[r,0,.42],[r,.0015,.58],[r-.0006,.0036,.82],[r-.0016,.0045,1]]
    const profile=[...rim.map(([u,d,v])=>[-u,d,v]),...rim.reverse()]
    const end=s=>profile.map(([u,d,v])=>axis==='x'?[s,d,center+u,v]:[center-u,d,s,v])
    const start=end(a), finish=end(b)
    for(let i=1;i<start.length;i++)face([start[i-1],finish[i-1],finish[i],start[i]])
    face(start)
    face(finish.reverse())
  }

  for(const x of [x0+edge/2,x1-edge/2])rail('z',z0,z1,x,edge)
  for(const z of [z0+edge/2,z1-edge/2])rail('x',x0+edge+joint,x1-edge-joint,z,edge)
  for(const x of runners)rail('z',z0+edge+joint,z1-edge-joint,x)

  const edges=[[x0,x0+edge],...runners.map(x=>[x-half,x+half]),[x1-edge,x1]]
  for(const z of lamp?[.13,.862]:[.0694,.7181]){
    for(let i=1;i<edges.length;i++){
      const a=edges[i-1][1]+joint, b=edges[i][0]-joint
      // The vanity diffuser straddles one cross tee. Leave its mounting
      // lip clear. Both WC fittings sit entirely inside the open bays.
      if(lamp && Math.abs(z-lamp.z)<lamp.r+half && lamp.x>a && lamp.x<b){
        rail('x',a,lamp.x-lamp.r,z)
        rail('x',lamp.x+lamp.r,b,z)
      }else rail('x',a,b,z)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('color',new Float32BufferAttribute(shade,3))
  g.setIndex(index)
  const enamel=mat('whiteMetal',{color:0xdeddd7,roughness:.41,vertexColors:true})
  mesh(parent,enamel,uv(g),0,y+h,0).name=name
}

export function ceiling(p) {
  const {wc,vanity}=L.baths
  const trim=group(p,'Washroom · ceiling channels and tees')
  // Fitted to the WC corners and intersections at 2:03.5–2:04. The
  // narrow cut bay is against the east liner, beside the return grille.
  grid(trim,'WC ceiling',wc,wc.x1-.002,[8.8733,9.522])
  // Use the wider bays across the vanity as seen in the mirrors. The
  // shower has a smooth soffit around its intake at 1:57.
  grid(trim,'Vanity ceiling',vanity,vanity.x1,[7.308,8.04],{x:7.89,z:.88,r:.097})
}
