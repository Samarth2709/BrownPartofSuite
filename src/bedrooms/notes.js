import { box, group, mat } from '../kit.js'
import { sheet, slab, tau, turn } from '../common/forms.js'

// The diagonal of each quad follows the crease at the near left corner.
// Bend both faces through the same angle so the cut edge keeps its thickness.
function cover(p, white) {
  const blue = mat('paper',{color:0xbcd6ec,roughness:.73})
  const corner = [0,2,4,6,8,10,12,14,16,18,20,28]
  const across = [...corner,74,142,197,217,224,228]
  const back = [...corner,61,112,143,155,161,164]
  const w = across.length-1, d = back.length-1
  function page(i,j,face) {
    const x=across[i], z=back[j], r=3.5
    const run=Math.max(0,(20-x-z)*Math.SQRT1_2)
    const angle=Math.min(run/r,2.78), tip=run-r*angle
    const radius=r-.24*face
    const inset=(run-radius*Math.sin(angle)-tip*Math.cos(angle))*Math.SQRT1_2
    const lift=r-radius*Math.cos(angle)+tip*Math.sin(angle)
    const curl=(x/228)**16*(1.8+1.2*Math.cos(z*.036))+(z/164)**12*(1.4-x/200)
    return [(x-114+inset)*.001,(.15+lift+curl)*.001,(82-z-inset)*.001,x*.001,z*.001]
  }
  sheet(p,blue,w,d,(u,v,i,j)=>page(i,j,1))
  sheet(p,white,d,w,(u,v,i,j)=>page(j,i,0))
  const edge=[]
  for(let i=0;i<w;i++) edge.push([i,0])
  for(let j=0;j<d;j++) edge.push([w,j])
  for(let i=w;i>0;i--) edge.push([i,d])
  for(let j=d;j>0;j--) edge.push([0,j])
  sheet(p,white,edge.length,1,(u,v,i,j)=>{
    const [x,y,z]=page(...edge[i%edge.length],j)
    return [x,y,z]
  },.784,.00024,true)
}

function book(p) {
  const g=group(p,'Blue book and papers',2.769,0,.515,-.023)
  const white=mat('paper',{color:0xf2f2ed})
  const binding=mat('paper',{color:0x8eaabc,roughness:.65})
  slab(g,binding,0,.0006,0,.238,.0012,.179,.002,.00032,2)
  box(g,binding,0,.020,-.088,.237,.038,.004,.00115,2)
  slab(g,mat('paper',{color:0xe4e3dc}),0,.0107,.0008,.235,.019,.1736,.0016,.00055,2)
  slab(g,mat('paper',{color:0xeaeae4}),0,.02935,.001,.235,.0183,.174,.0016,.00055,2)
  slab(g,white,0,.03925,0,.238,.0015,.179,.002,.00032,2)
  cover(group(g,'Turned corner',-.001,.040,-.002,.018),white)
}

function bottle(p) {
  const g=group(p,'Small water bottle',2.848,0,.383)
  const clear=mat('glass',{color:0xc6e1ee,roughness:.145,opacity:.36})
  // Radius and elevation in mm. The five raised channels under the base
  // fade out below the first pair of moulded grip rings.
  const profile=[
    [.2,6],[14,4],[20,0],[24,0],[28,2],[29.5,6],[30,12],
    [30,17],[29,18],[29,20],[30,21],[30,27],[29,28],[29,30],[30,31],
    [30,39],[29,41],[29,79],[30,81],[30,86],[29,87],[29,89],[30,90],
    [29.6,94],[28,98],[25,102],[17,108],[14,111],[13,114],
    [13,116],[16,116.6],[16,118],[13,118.5],[13,123]
  ]
  sheet(g,clear,20,profile.length-1,(u,v,i,j)=>{
    const a=u*tau, [r,h]=profile[j]
    const groove=.5*(1-Math.cos(5*a))*Math.max(0,1-h/12)*Math.min(1,r/20)
    const radius=(r-1.8*groove)*.001
    return [radius*Math.sin(a),(h+4*groove)*.001,radius*Math.cos(a),.188*u,.001*h]
  },1,1,true)
  turn(g,clear,0,0,0,[[.029,.094],[.0275,.0925],[.0002,.0925]],20).name='Water line'

  // Two sweeping fields of colour on an otherwise unprinted wrap.
  function band(color,bottom,top) {
    sheet(g,mat('plastic',{color,roughness:.32}),20,1,(u,v)=>{
      const a=u*tau
      return [.02955*Math.sin(a),v?top(a):bottom(a),.02955*Math.cos(a)]
    },.186,.04,true)
  }
  const wave=a=>.053+.004*Math.sin(2*a+.4)+.002*Math.sin(3*a)
  band(0xd7e7ec,()=>.041,wave)
  band(0x4e82ad,wave,()=>.079)

  const cap=mat('plastic',{color:0xf0f1e8,roughness:.37})
  turn(g,cap,0,0,0,[[.013,.119],[.0146,.119],[.0146,.122],[.013,.122]],20)
  const rim=[[13,122],[14.9,122.6],[15,123.5],[15,132],[14.6,133],[13.6,133.5],[.2,133.5]]
  sheet(g,cap,48,rim.length-1,(u,v,i,j)=>{
    const [r,h]=rim[j], a=u*tau
    const radius=.001*(r-(i%2 && (j===2 || j===3) ? .48 : 0))
    return [radius*Math.sin(a),h*.001,radius*Math.cos(a),u*.094,h*.001]
  },1,1,true)
}

export function notes(parent,id) {
  if(id!=='C') return
  const p=group(parent,'Desk notes · C',.230,.748)
  book(p)
  bottle(p)
  return p
}
