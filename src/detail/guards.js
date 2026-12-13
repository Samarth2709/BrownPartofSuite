import * as T from 'three'
import {group,mat,mesh} from '../kit.js'
import {seeded} from '../common/forms.js'
import {levels} from '../layout.js'

// Plan section in mm, measured out from the side and end of the plaster.
// Follow the exposed enamel from the rolled side hem around the nose, then
// fold the 1.9 mm sheet back onto the wall. Both feet bed into the finish.
const profile=[], ease=.22
function arc(x,z,r,from,to,n,tone=1){
  const sign=Math.sign(to-from)
  for(let i=0;i<=n;i++){
    const a=(from+(to-from)*i/n)*Math.PI/180, c=Math.cos(a), s=Math.sin(a)
    profile.push([x+r*c,z+r*s,sign*c,sign*s,tone])
  }
}
arc(1.52,-10.3,1.7,180,360,6)
const side=profile.length-1
arc(-.8,7.7,4.3,0,90,5)
// Slightly taper the side into its hem. The flat then clears the coping
// bed, which also projects 3.5 mm at the head of the partition.
for(const i of [side,side+1])profile[i][3]=-(3.5-3.22)/18
const front=profile.length-1
arc(-16.9,9.4,2.6,90,180,4)
arc(-18.55,.8,.95,180,360,4,.71)
arc(-16.9,9.4,.7,180,90,2,.72)
arc(-.8,7.7,2.4,90,0,3,.72)
profile.push([1.6,3.04,-1,0,.72],[1.3,2.19,-.78,.62,.72],
  [.12,.91,-.78,.62,.72],[-.18,.06,-1,0,.72])

function angle(sx,sz,height,landings,seed,wide){
  const pos=[],norm=[],uv=[],color=[],index=[]
  const random=seeded(seed), offset=610*random()
  function vertex(x,h,z,nx,ny,nz,u,v,k){
    pos.push(sx*x*.001,h*.001,sz*z*.001)
    const inv=1/Math.hypot(nx,ny,nz)
    norm.push(sx*nx*inv,ny*inv,sz*nz*inv)
    uv.push((u+offset)*.001,v*.001)
    color.push(k,k,k)
    return pos.length/3-1
  }
  const tri=(a,b,c)=>sx===sz?index.push(a,b,c):index.push(a,c,b)

  // Feather the odd shoe rub and light paint streak into the two flats.
  // The outlines are part of the sheet, with no overlaid decal geometry.
  function rubbed(i,face,point){
    const outline=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>new T.Vector2(u,v))
    const holes=[]
    for(const floor of landings){
      const low=i===front
      const x=.34+.32*random(), y=floor+(low?85+180*random():730+610*random())
      const w=.18+.13*random(), h=1.2+2.3*random(), slope=8*random()-4
      const center=point(x,y,low?.70:.83+.5*random())
      const ring=[[-1,0],[-.45,-1],[.72,-.42],[1,.23],[-.16,1]].map(([a,b])=>{
        const u=x+a*w, v=y+b*h+a*slope
        face.push(point(u,v,1))
        return new T.Vector2(u,(v-ease)/(height-2*ease))
      })
      const start=face.length-ring.length
      for(let j=0;j<ring.length;j++)tri(center,face[start+(j+1)%ring.length],face[start+j])
      holes.push(ring)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,holes))tri(face[c],face[b],face[a])
  }

  // Continuous UVs over the bends, with a small bevel on each cut end.
  // A wider wrap protects the high-traffic outside corner at the lounge.
  // Extend the two flats only, preserving both rolled lips and the bend.
  const section=wide?profile.map(([x,z,nx,nz,k],i)=>{
    if(i<=side)z-=23
    if(x<-12)x-=26.5
    if(i===side||i===side+1)nz=-.28/41
    return [x,z,nx,nz,k]
  }):profile
  const path=[...section,section[0]]
  let prev
  for(const [h,end] of [[0,-1],[ease,0],[height-ease,0],[height,1]]){
    const inset=ease*Math.abs(end)
    const cut=path.map(([x,z,nx,nz])=>[x-inset*nx,z-inset*nz])
    let length=0
    const row=[]
    for(const [j,[,,nx,nz,k]] of path.entries()){
      const [x,z]=cut[j]
      const span=j?Math.hypot(x-cut[j-1][0],z-cut[j-1][1]):0
      length+=span
      const id=vertex(x,h,z,nx,end,nz,-sx*sz*length,h,k)
      row.push(id)
      if(prev && j){
        const i=j-1
        if(!end && h>ease && (i===side || i===front)){
          const [a,b]=cut[i]
          rubbed(i,[prev[i],prev[j],id,row[i]],(u,v,tone)=>
            vertex(a+u*(x-a),v,b+u*(z-b),nx,0,nz,-sx*sz*(length-span+u*span),v,tone))
        }else{
          tri(prev[i],row[i],id)
          tri(prev[i],id,prev[j])
        }
      }
    }
    if(end){
      const rim=cut.slice(0,-1).map(([x,z])=>new T.Vector2(x,z))
      const cap=rim.map(({x,y:z})=>vertex(x,h,z,0,end,0,sx*x,-end*sz*z,.93))
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(rim,[]))
        tri(cap[a],cap[end<0?b:c],cap[end<0?c:b])
    }
    prev=row
  }
  const g=new T.BufferGeometry()
  for(const [name,data,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  g.setIndex(index)
  return g
}

export function stairGuards(p){
  const g=group(p,'Stair corners · folded enamel guards')
  const paint=mat('rail',{color:0x686e71,roughness:.253,metalness:.19,vertexColors:true})
  const {entry,ab,common,cd,ef}=levels
  for(const [west,east,z,sz,b,t] of [
    [7.21,7.37,2.72,-1,entry,3.808],[7.21,7.37,4.47,1,ab,2.406],
    [6,6.22,2.72,-1,common,5.27],[8.36,8.50,4.47,1,ab,3.87]
  ]){
    for(const sx of [-1,1]){
      const x=sx<0?west:east
      // The east face of the centre partition continues bare into the lobby.
      const start=x===7.37 && sz<0 ? common : b
      const landings=(sz<0?[common,ef]:[ab,cd]).filter(y=>y+1.34<t).map(y=>(y-start)*1000)
      const geometry=angle(sx,sz,(t-start)*1000,landings,Math.round(1000*(x+17*z)),x===6.22)
      const finish=x===6?mat('trim',{vertexColors:true}):paint
      mesh(g,finish,geometry,x,start,z).name='Rolled corner · '+(sx<0?'west':'east')
    }
  }
  return g
}
