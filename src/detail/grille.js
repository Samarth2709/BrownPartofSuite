import * as T from 'three'
import {group, mat, mesh, uv} from '../kit.js'
import {roundPlan, seeded, tau} from '../common/forms.js'

// Forming dimensions in mm. The face of the mounting surface is Z = 0.
const enamel=mat('whiteMetal',{color:0xe9e8e2,roughness:.39,vertexColors:true})

function pressing() {
  const pos=[],color=[],index=[]
  function face(points,shade=1) {
    const base=pos.length/3
    for(const [x,y,z,tint=shade] of points) {
      pos.push(x*.001,y*.001,z*.001)
      color.push(tint,tint,tint)
    }
    for(let i=2;i<points.length;i++)index.push(base,base+i-1,base+i)
  }
  // Separate the normals either side of a crease, even on short hems.
  function band(a,b,shade) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      face([a[i],a[j],b[j],b[i]],shade)
    }
    return b
  }
  function finish() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setIndex(index)
    return uv(g)
  }
  return {face,band,finish}
}

function screw({face,band},x,y,angle) {
  const point=(u,v,z)=>[x+u*Math.cos(angle)-v*Math.sin(angle),y+v*Math.cos(angle)+u*Math.sin(angle),z]
  const head=(radius,z)=>Array.from({length:12},(_,i)=>{
    const a=(i<6?0:Math.PI)+.16+(i%6)*(Math.PI-.32)/5
    return point(radius*Math.cos(a),radius*Math.sin(a),z)
  })
  const seat=band(head(3.18,15.74),head(2.94,15.92),.35)
  const rim=band(seat,head(2.81,16.58),.81)
  const crown=band(rim,head(2.1,17.328),.96)
  face(crown.slice(0,6),.92)
  face(crown.slice(6),.92)
  const slot=[crown[5],crown[6],crown[11],crown[0]]
  const floor=[[-1.88,.23],[-1.88,-.23],[1.88,-.23],[1.88,.23]].map(([u,v])=>point(u,v,16.8))
  face(band(slot,floor,.42),.09)
}

function louvers({face},w,h,rand) {
  const count=Math.min(12,Math.max(1,Math.round(h/8.5))), pitch=h/count
  // Each section runs out from the dark throat, turns over at the leading
  // edge and returns under the blade. The rail captures both pinched ends.
  // [offset in pitches, depth, enamel shade on the following facet]
  const fold=[[-.34,4.7,.19],[-.30,8.5,.36],[.14,15.72,.73],[.195,16.31,.91],
    [.266,16.46,.84],[.334,16.22,.68],[.32,15.64,.39],[.232,15.55,.32],
    [-.22,8.29,.19],[-.26,4.64,.13]]
  for(let j=0;j<count;j++) {
    const mid=(j+.5)*pitch-h/2, lift=.26*(rand()-.5), paint=.95+.05*rand()
    function end(x,t) {
      return fold.map(([y,z])=>[x,mid+y*pitch,4+(z+lift-4)*t])
    }
    const rails=[end(-w/2,.69),end(5-w/2,1),end(w/2-5,1),end(w/2,.69)]
    for(let k=1;k<rails.length;k++) {
      const a=rails[k-1],b=rails[k]
      for(let i=0;i<fold.length;i++) {
        const next=(i+1)%fold.length
        face([a[i],b[i],b[next],a[next]],fold[i][2]*paint*(k===2?1:.71))
      }
    }
  }
}

// The bathroom returns at 1:57 and 2:03.5 have fine staggered punches.
// Filter a two-row cell down to the mean open area at walking distance.
function punchedSteel() {
  const w=32,h=56,albedo=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4)
  let mean=0
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i+.5-(j<28?(i<16?0:w):16),y=j%28-13.5,r=Math.hypot(x,y)
    const shade=r<11.4?30:r<12.4?121:247
    const k=Math.max(0,1-Math.abs(r-12.1)/1.45)*.84
    const offset=4*(i+j*w)
    albedo.set([shade,shade,shade,255],offset)
    normal.set([128-127*k*x/r,128-127*k*y/r,128+127*Math.sqrt(1-k*k),255],offset)
    mean+=shade/255
  }
  function cell(data) {
    const t=new T.DataTexture(data,w,h)
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.repeat.set(1/.0056,1/.0098)
    t.generateMipmaps=true
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  const color=0xe4e5e3,bakeColor=new T.Color(color).multiplyScalar(mean/(w*h)).getHex()
  return mat(color,{map:cell(albedo),normalMap:cell(normal),roughness:.49,metalness:.06,
    vertexColors:true,userData:{bakeColor}})
}

let screen
function perforatedFace(p,edge,radius) {
  // Soft impression of the circular duct behind the perforations. Keep
  // the pressed sheet in front of the 12.5 mm suspended ceiling runners.
  const {face,band,finish}=pressing()
  const circle=(r,z,shade)=>Array.from({length:32},(_,i)=>{
    const a=tau*i/32
    return [radius*r*Math.cos(a),radius*r*Math.sin(a),z,shade]
  })
  const outer=circle(1.2,14.2,.99)
  const shoulder=band(outer,circle(1.075,14.31,.87))
  const collar=band(shoulder,circle(.97,14.33,.41))
  const throat=band(collar,circle(.855,14.22,.47))
  face(band(throat,circle(.65,14.18,.65)))
  const path=points=>points.map(([x,y])=>new T.Vector2(x,y))
  const points=edge.concat(outer)
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(path(edge),[path(outer)]))
    face([points[a],points[b],points[c]],1)
  mesh(p,screen??=punchedSteel(),finish()).name='Perforated intake screen'
}

export function grille(parent,x,y,z,yaw,width,height,ceiling=false) {
  const p=group(parent,'Louvered grille',x,y,z,yaw)
  if(ceiling)p.rotation.x=Math.PI/2
  const w=width*1000,h=height*1000,d=ceiling?18:11.4
  const rand=seeded(Math.round(w*31+h*17)), steel=pressing()
  const rim=(inset,depth,r)=>roundPlan(w-2*inset,h-2*inset,r).getPoints(2)
    .slice(0,-1).map(({x,y})=>[x,y,depth])
  // Folded perimeter, broad mounting flat and recessed joint around the insert.
  let edge=rim(0,-.5,3.2)
  for(const [inset,depth,r,shade] of [
    [0,1.1,3.2,.43],[.12,12.5,3,.89],[.63,14.18,2.65,.98],
    [1.8,15.42,2.2,1],[2.5,15.74,2,1],[d-2.2,15.74,1.55,.99],
    [d-1.6,15.25,1.4,.89],[d-1.42,13.24,1.2,.46],[d-1,13.24,1,.16],
    [d-.78,14.84,.95,.58],[d-.36,15.02,.87,.94],[d,14.6,.77,.73],
    [d,ceiling?14.2:2.3,.77,.29]
  ])edge=steel.band(edge,rim(inset,depth,r),shade)
  const a=w-2*d,b=h-2*d
  if(ceiling)perforatedFace(p,edge,Math.min(a,b)*.26)
  else {
    steel.face(edge,.046)
    louvers(steel,a,b,rand)
  }
  for(const side of [-1,1])for(const row of ceiling?[-1,1]:[0])
    screw(steel,side*(w/2-d*.51),row*(h/2-d*.57),rand()*Math.PI)
  mesh(p,enamel,steel.finish()).name=ceiling?'Enamel screen flange':'Folded steel return and louvers'
  return p
}
