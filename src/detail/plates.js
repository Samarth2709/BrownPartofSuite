import * as T from 'three'
import {mat, mesh} from '../kit.js'
import {tau} from '../common/forms.js'

const {sin,cos}=Math

// From the recessed underside, across the ground foot and rolled lip, back
// to the well. The flat contact ring is 3 mm wide.
function section(r,bowl,lift) {
  const f=r*(bowl ? .409 : .493), h=bowl ? .0046 : .0061
  const foot=[
    [f-.0052,h],[f-.0034,h-.0008],[f-.0023,.00065],
    [f-.0015,0],[f+.0015,0],[f+.0024,.0008],[f+.0037,h-.0004]
  ]
  if(bowl)return [
    ...foot,[f+.006,.0058],[r*.60,.0093],[r*.74,.0214],[r*.85,.034],
    [r-.004,.0418],[r-.001,.0432],[r,.0448],[r-.00065,.04645],
    [r-.0021,.047],[r-.004,.0465],[r*.825,.0387],[r*.695,.024],
    [r*.55,.0128],[r*.39,.0094]
  ]
  return [
    ...foot,[f+.006,.0068],[r*.70,.0074],[r*.84,.0104],
    [r-.0022,.0138],[r-.00065,.0148],[r,.01645],[r-.00053,.01807],
    [r-.00218,.019],[r-.0056,.0187],[r*.795,.01367+lift*.68],[r*.63,.012+lift]
  ]
}

// Bisect the unit profile normals so the long shallow wall doesn't flatten
// the highlight on the tiny lip. Both centre discs have planar metric UVs.
function spun(profile,r,n,phase) {
  const pos=[], normals=[], tex=[], colors=[], indices=[]
  const sides=profile.slice(1).map(([d,y],j)=>
    new T.Vector2(y-profile[j][1],profile[j][0]-d).normalize())
  const last=profile.length-1
  let arc=0
  for(let j=0;j<=last;j++){
    const [d,y]=profile[j]
    if(j)arc+=Math.hypot(d-profile[j-1][0],y-profile[j-1][1])
    const normal=j===0||j===last ? new T.Vector2(0,j?1:-1)
      : sides[j-1].clone().add(sides[j]).normalize()
    const edge=Math.max(0,(d/r-.72)/.28)
    for(let i=0;i<=n;i++){
      const a=tau*(i%n)/n, s=sin(a), c=cos(a)
      // Slight firing variation, fading out before either contact surface.
      const radius=d-edge*.00013*(1+cos(2*a+phase))
      const height=y-edge*.00009*(1+sin(3*a-phase))
      pos.push(radius*s,height,radius*c)
      normals.push(normal.x*s,normal.y,normal.x*c)
      tex.push(i/n*tau*r,arc)

      // Unglazed clay at the foot, with a little uneven wear along one arc.
      const rub=((1+cos(a-phase))*.5)**12
      const clay=Math.max(0,1-y/.0015)
      const tone=1-clay*(.115+.09*rub)-edge*(.006+.036*rub)
      colors.push(tone,tone-.036*clay,tone-.086*clay)
      if(j<last && i<n){
        const k=j*(n+1)+i, next=k+n+1
        indices.push(k,k+1,next,next,k+1,next+1)
      }
    }
  }
  for(const j of [0,last]){
    const sign=j?1:-1, centre=pos.length/3
    pos.push(0,profile[j][1],0)
    normals.push(0,sign,0)
    tex.push(0,0)
    colors.push(1,1,1)
    for(let i=0;i<n;i++){
      const k=3*(j*(n+1)+i), v=centre+1+i, w=centre+1+(i+1)%n
      pos.push(pos[k],pos[k+1],pos[k+2])
      normals.push(0,sign,0)
      tex.push(pos[k],-sign*pos[k+2])
      colors.push(1,1,1)
      if(j)indices.push(centre,v,w)
      else indices.push(centre,w,v)
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',pos,3],['normal',normals,3],['uv',tex,2],['color',colors,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(indices)
  return g
}

export function plate(p,x,y,z,r=.107,finish='porcelain',bowl=false) {
  // At the 12 mm stack pitch the first two wells support the next foot.
  // The shallower top plate supports the small bowl at 24 + 14 = 38 mm.
  const top=!bowl && x===.682 && y===.024
  const oval=bowl && r===.078
  const phase=x*31+y*197+z*23
  const color=oval?0xefe9d8:bowl?0xf3f3f0:sin(phase)>0?0xeeeade:0xf0eee5
  const glaze=finish==='porcelain'
    ? mat(finish,{color,roughness:.196+.014*sin(phase),vertexColors:true}) : finish
  const shape=section(r,bowl,top ? .002 : 0)
  const dish=mesh(p,glaze,spun(shape,r,bowl?28:32,phase),x,y,z)
  dish.name=bowl?'Glazed bowl':'Glazed side plate'
  if(oval){
    // Short axis points toward the black jar behind the sink shelf bowl.
    dish.scale.z=.79
    dish.rotation.y=-Math.atan2(.039,.106)
  }
  return dish
}
