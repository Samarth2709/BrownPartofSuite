import { Color, Float32BufferAttribute, Shape, ShapeGeometry, Vector2 } from 'three'
import { group, mat, mesh, pi, seeded, sheet } from './kit.js'

export function parapet(g){
  const wall=group(g,'Service roof · brick parapet and limestone coping')
  const cx=-7.608, cz=-2.355, deck=-.5015, ground=-9.64, end=-.216
  const rand=seeded(7304), path=[]
  const stone=mat('concrete',{color:0xffffff,vertexColors:true})
  const brick=mat('brick',{color:0xffffff,vertexColors:true})

  // Walk from the far leg around to the near one. Both contours use the
  // same radial cuts. The fuller outside shoulders contain the rectangular
  // slab corners. The inside radius ends at the slab's west edge.
  function station(angle,run,joint,tone){
    const s=Math.sin(angle), c=Math.cos(angle)
    const radius=(a,b,n)=>((s/a)**n+(Math.abs(c)/b)**n)**(-1/n)
    const outer=radius(4.752,3.475,3.11), inner=radius(3.0065,2.665,2)
    const x=cx+run-outer*s, z=cz+outer*c, w=outer-inner
    const last=path.at(-1), u=last?last.u+Math.hypot(x-last.x,z-last.z):0
    const ix=x+w*s, iz=z-w*c
    const inside=last?last.inside+Math.hypot(ix-last.ix,iz-last.iz):0
    const far=Math.min(0,c)**2
    const top=.407+.043*s*s-far*(.042+.005*run)
    path.push({x,z,w,u,s,c,ix,iz,inside,top,lip:top-.016-.052*far,bed:.081-.065*far,
      joint,tone:tone*(.964+.072*rand()),wash:joint ? .61 : .78+.28*rand()})
  }

  // Sample both edges of each recessed mortar joint so the joint turns
  // down both faces of the stone without a separate overlay.
  const cuts=[[end,-1.35,-2.45,-3.52,-4.61,-5.86,cx].map(x=>[pi,x-cx]),
    Array.from({length:12},(_,i)=>[pi*(11-i)/12,0]),
    [-6.61,-5.41,-4.08,-2.79,-1.58,end].map(x=>[0,x-cx])].flat()
  for(let i=1;i<cuts.length;i++){
    const [a,x]=cuts[i-1], [b,y]=cuts[i]
    const n=a===b?4:5, tone=.947+.093*rand()
    const sample=(t,joint=false)=>station(a+(b-a)*t,x+(y-x)*t,joint,tone)
    sample(0,i>1)
    if(i>1)sample(.009)
    for(let j=1;j<n;j++)sample(j/n)
    if(i<cuts.length-1)sample(.991)
    else sample(1)
  }

  // Sections run up the courtyard face, over the cap and down to the roof.
  // Separate strips retain sharp profile creases and smooth plan curvature.
  // Each point gives distance inward, height, albedo and local weathering.
  const bodyEnds=[[],[]], capEnds=[[],[]]
  function sweep(material,section,uv,ends=bodyEnds){
    const rows=path.map(section), color=new Color()
    for(const [i,at] of [0,path.length-1].entries()){
      const p=path[at]
      for(const [d,h] of rows[at]){
        const point=new Vector2(Math.fround(d*p.c-p.z),Math.fround(h))
        if(!ends[i].at(-1)?.equals(point))ends[i].push(point)
      }
    }
    for(let k=1;k<rows[0].length;k++){
      const colors=[]
      const panel=sheet(wall,material,path.length-1,1,(a,v,i,j)=>{
        const p=path[i], [d,h,tint,gain=1]=rows[i][k-1+j]
        const x=p.x+d*p.s, z=p.z-d*p.c
        color.setHex(tint).multiplyScalar(gain).toArray(colors,colors.length)
        return [x,h,z,...uv(p,h,x,z,k,j)]
      })
      panel.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
    }
  }

  // Running bond below a single course of dark upright bricks. Rotate the
  // existing bond map and span one stretcher between the two mortar beds.
  const face=(p,h)=>[p.u,h+.164]
  sweep(brick,()=>[[.034,ground,0x955749],[.034,-.164,0x945447]],face)
  sweep(stone,()=>[[.034,-.164,0x99776a],[.024,-.153,0x92766d]],face)
  sweep(brick,p=>[[.024,-.153,0x56464a],[.024,p.bed-.012,0x46393e]],
    (p,h,x,z,k,j)=>[j ? .202 : .002,p.u*.55])
  sweep(stone,p=>[[.024,p.bed-.012,0x463b39],[.024,p.bed,0x514341]],face)

  sweep(stone,p=>{
    const {top,lip,bed,w,joint,tone}=p
    const recess=joint ? .006 : 0, edge=joint ? 1.37 : tone, crown=joint ? .47 : tone
    return [
      [.024,bed,0x74655f],[.006+recess,bed,0x877973],
      [recess,bed+.007,0x948783,edge],[recess,top-.008-recess,0xbcb1ac,edge],
      [.009,top-recess,0xc7bdb6,crown],[w-.009,lip-recess,0xc4bab5,crown],
      [w-recess,lip-.008-recess,0xbeb5b0,edge],[w-recess,bed+.006,0x988a82,edge],
      [w-.006-recess,bed,0x837872],[w-.046,bed,0x71655d]
    ]
  },(p,h,x,z,k)=>k===5?[2*x,2*z]:[2*(k<5?p.u:p.inside),2*h],capEnds)

  // The roof side is parged. Runoff below the joints darkens the render,
  // especially at the overhang and the turned-up edge of the roof flashing.
  sweep(stone,p=>{
    const d=p.w-.046, f=p.wash
    return [[d,p.bed,0x675c59,f],[d,p.bed-.04,0x8b807a,f],
      [d,-.27,0xaca39b,f],[d,-.346,0x877a73,.8+.2*f],
      [d+.014,-.35,0x685d59],[d+.014,-.371,0x938780],
      [d+.009,-.374,0x635957],[d+.009,-.434,0x776d67,f],
      [p.w+.031,deck,0x4c4240]]
  },(p,h)=>[p.inside,h])
  sweep(brick,p=>[[p.w+.031,deck,0x664740],[p.w+.031,ground,0x6d473d],
    [.034,ground,0x463737]],(p,h,x,z,k)=>k===1?[p.inside,h]:[x,z])

  // Close the two abutments from the same sections as the long faces.
  for(const [ends,finish] of [[bodyEnds,mat('brick',{color:0x814a41})],
    [capEnds,mat('concrete',{color:0xb2a69f})]]){
    for(const points of ends){
      const profile=new ShapeGeometry(new Shape(points)).rotateY(pi/2).translate(end,0,0)
      mesh(wall,finish,profile)
    }
  }
}
