import * as T from 'three'
import { mat, mesh } from '../kit.js'

// Outside (-Z), in mm from the centreline and floor. Faint wiped streaks
// beside the plaque, a darker thumb rub near the lever and a fine low scrape.
// The distinct pale chip under the plaque is already part of that assembly.
const rubs = [
  // x, y, half-width, half-height, slope, change in linear reflectance
  [264,1513,29,7,.17,.092],
  [171,1442,13,11,.14,.084],
  [165,1413,27,4,.17,.053],
  [206,1392,5,2,-.13,.14],
  [284,974,32,12,.07,-.087],
  [268,942,8,9,-.38,-.18],
  [52,837,42,3,.24,.062]
]

export function entryLeaf(panel,w,height,thick) {
  const X=(w-.007)*500, Y=height*500, Z=thick*500
  const pos=[], normal=[], uv=[], color=[], index=[]
  function vertex(x,y,z,nx,ny,nz,u,v,tone=1,rub=0) {
    pos.push(x*.001,y*.001,z*.001)
    normal.push(nx,ny,nz)
    uv.push(u*.001,v*.001)
    color.push(tone+rub*1.28,tone+rub,tone+rub*.84)
    return pos.length/3-1
  }

  // Sweep the two skins round the same four corner centres. Stop the
  // folded returns at 2.7 mm to leave the full edge flat for the fittings.
  const corners=[[1,1],[-1,1],[-1,-1],[1,-1]]
  const rim=[]
  for(const [k,[sx,sy]] of corners.entries()){
    for(let j=0;j<=4;j++){
      const a=(4*k+j)*Math.PI/8
      rim.push([sx*(X-2.7),sy*(Y-2.7),Math.cos(a),Math.sin(a)])
    }
  }

  function skin(s) {
    function tri(a,b,c) {
      if(s>0)index.push(a,b,c)
      else index.push(a,c,b)
    }
    let previous
    // Develop the UVs along the bend so the paint grain continues round it.
    function ring(radius,depth,across,out,travel,tone=1) {
      const row=rim.map(([x,y,a,b])=>vertex(
        x+a*radius,y+b*radius,s*(Z-depth),a*across,b*across,s*out,
        s*(x+a*travel),y+b*travel,tone))
      if(previous)for(let i=0;i<row.length;i++){
        const j=(i+1)%row.length
        tri(previous[i],row[i],row[j])
        tri(previous[i],row[j],previous[j])
      }
      previous=row
      return row
    }
    const edge=ring(.8,0,0,1,.8)
    for(let j=1;j<=5;j++){
      const a=j*Math.PI/10, u=Math.sin(a), v=Math.cos(a)
      ring(.8+1.9*u,1.9*(1-v),u,v,.8+1.9*a,1+.024*u)
    }
    // Narrow painted fold, with a softened shoulder on each side.
    const arc=.8+1.9*Math.PI/2
    ring(2.68,2.10,.96,-.28,arc+.21,.95)
    ring(2.57,2.30,1,0,arc+.44,.66)
    ring(2.68,2.50,.96,.28,arc+.67,.95)
    ring(2.70,2.70,1,0,arc+.88)

    // Keep the broad planes at exactly +/-Z. The paint map supplies the
    // fine grain, with mild variation over the larger sprayed surface.
    function flat(x,y,rub=0) {
      const tone=1+.013*Math.sin(.014*x+.004*y)*Math.cos(.019*y+s)
        +.008*Math.sin(.032*x-.017*y+s)
      return vertex(x,y,s*Z,0,0,s,s*x,y,tone,rub)
    }
    const point=i=>new T.Vector2(pos[3*i],pos[3*i+1])
    function cell(quad,marks) {
      if(!marks.length){
        tri(quad[0],quad[1],quad[2])
        tri(quad[0],quad[2],quad[3])
        return
      }
      // Subdivide the face itself. Each soft-edged rub shares its boundary
      // with the enamel, even when viewed at grazing incidence.
      const ids=[...quad], holes=[]
      for(const [x,h,rx,ry,slope,gain] of marks){
        const y=h-10-Y, center=flat(x,y,gain)
        const loop=[[1,.12],[.68,.71],[-.14,1],[-.79,.62],[-1,-.17],
          [-.37,-.87],[.08,-.79],[.72,-.55]]
        const band=(r,value)=>loop.map(([a,b])=>flat(x+r*rx*a,y+r*(ry*b+slope*rx*a),value))
        const outer=band(1,0), inner=band(.43,.74*gain)
        for(let i=0;i<loop.length;i++){
          const j=(i+1)%loop.length
          tri(center,inner[i],inner[j])
          tri(inner[i],outer[i],outer[j])
          tri(inner[i],outer[j],inner[j])
        }
        holes.push(outer.map(point))
        ids.push(...outer)
      }
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(quad.map(point),holes))
        tri(ids[a],ids[b],ids[c])
    }
    const xs=Array.from({length:9},(_,i)=>(X-33)*(i/4-1))
    const ys=Array.from({length:15},(_,j)=>(Y-33)*(j/7-1))
    const grid=ys.map(y=>xs.map(x=>flat(x,y)))
    for(let j=1;j<ys.length;j++)for(let i=1;i<xs.length;i++){
      const marks=s>0?[]:rubs.filter(([x,h,rx,ry,slope])=>{
        const y=h-10-Y, dy=ry+Math.abs(slope*rx)
        return x-rx>xs[i-1] && x+rx<xs[i] && y-dy>ys[j-1] && y+dy<ys[j]
      })
      cell([grid[j-1][i-1],grid[j-1][i],grid[j][i],grid[j][i-1]],marks)
    }

    // Join each straight run to the curved perimeter without propagating
    // the face grid through every millimetre-wide roll.
    const sides=[grid.at(-1).slice().reverse(),grid.map(row=>row[0]).reverse(),
      grid[0],grid.map(row=>row.at(-1))]
    for(const [k,side] of sides.entries()){
      const a=5*k+4, b=(a+1)%edge.length, mid=(side.length-1)/2
      for(let j=5*k;j<a;j++)tri(side[0],edge[j],edge[j+1])
      tri(edge[a],edge[b],side[mid])
      for(let i=1;i<side.length;i++)tri(edge[i<=mid?a:b],side[i],side[i-1])
    }
  }
  skin(-1)
  skin(1)

  // Unroll the narrow edge separately, keeping metre UVs through the corners.
  let length=0, lastX, lastY
  for(let i=0;i<=rim.length;i++){
    const [x,y,a,b]=rim[i%rim.length]
    const u=x+2.7*a, v=y+2.7*b
    if(i)length+=Math.hypot(u-lastX,v-lastY)
    lastX=u
    lastY=v
    const p=vertex(u,v,2.7-Z,a,b,0,length,2.7-Z)
    vertex(u,v,Z-2.7,a,b,0,length,Z-2.7)
    if(i)index.push(p-2,p,p+1,p-2,p+1,p-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(index)
  const leaf=mesh(panel,mat('frontDoor',{vertexColors:true}),g,0,.01+height/2,0)
  leaf.name='Folded graphite enamel door'
  leaf.userData.planarBake=true
  return leaf
}
