import {box,group,light,mat,rod} from '../kit.js'
import {sheet,slab,turn} from '../common/forms.js'

const axis=.069

// The unlit fixtures at 1:49 show a square plate about a quarter of the span.
function bracket(p,steel,chrome,seal) {
  slab(p,seal,0,0,.001,.137,.003,.135,.006,.0005,2).rotation.x=Math.PI/2
  slab(p,steel,0,0,.0105,.142,.018,.14,.007,.0018,4).rotation.x=Math.PI/2
  box(p,chrome,0,0,.021,.071,.043,.004,.0016,2)
  box(p,steel,0,0,.035,.064,.036,.029,.003,2)
  // The retaining screws sit on the underside of the folded return.
  for(const x of [-.048,.048]){
    rod(p,chrome,x,-.0696,.01,x,-.0713,.01,.0031,.0025,12)
    box(p,seal,x,-.07135,.01,.0036,.00017,.00061).rotation.y=x*8
  }
}

// A continuous rear channel rolls into the opal lens along both long edges.
// The section runs from the top around the wall side, leaving the bottom open.
function channel(p,steel) {
  const section=[[86,.0269],[86,.0276],[87,.028]]
  for(let a=88;a<=256;a+=7)section.push([a,.0281])
  section.push([257,.028],[258,.0276],[258,.0269])
  const path=section.map(([degrees,r])=>{
    const a=degrees*Math.PI/180
    return [r*Math.sin(a),axis+r*Math.cos(a)]
  })
  const arc=[0]
  for(let j=1;j<path.length;j++){
    const [y,z]=path[j], [py,pz]=path[j-1]
    arc.push(arc[j-1]+Math.hypot(y-py,z-pz))
  }
  const rear=sheet(p,steel,1,path.length-1,(u,v,i,j)=>{
    const x=(u-.5)*.503
    return [x,...path[j],x,arc[j]]
  })
  rear.name='Rolled reflector'
  // Match the normals across each long strip to keep the highlight straight.
  for(let j=0;j<path.length;j++){
    const [y,z]=path[Math.max(0,j-1)], [ny,nz]=path[Math.min(path.length-1,j+1)]
    const d=Math.hypot(ny-y,nz-z)
    for(let i=0;i<2;i++)rear.geometry.attributes.normal.setXYZ(2*j+i,0,(z-nz)/d,(ny-y)/d)
  }
}

export function tube(g) {
  const l=group(g,'Linear mirror light',0,2.047,-.3)
  const steel=mat('steel',{color:0xc3c4c5,roughness:.357,metalness:.821})
  const chrome=mat('chrome',{color:0xd4d7d6,roughness:.206})
  const seal=mat('rubber',{color:0x494947,roughness:.58})
  bracket(l,steel,chrome,seal)
  channel(l,steel)

  const source=mat('diffuser',{emissive:0xfff9eb,emissiveIntensity:3.82}).clone()
  source.userData.circuit=1
  const lens=turn(l,source,0,0,axis,[
    [.0262,-.253],[.02715,-.2505],[.0274,-.249],
    [.0274,.249],[.02715,.2505],[.0262,.253]
  ],40)
  lens.name='Opal tube'
  lens.rotation.z=-Math.PI/2

  // Spun collars capture the lens on a thin seal. Each outer edge curls
  // over a flat brushed disc, leaving a shallow recess inside the lip.
  for(const k of [-1,1]){
    rod(l,seal,k*.2506,0,axis,k*.2525,0,axis,.02845,.02845,32)
    const rim=turn(l,steel,0,0,axis,[
      [.028,.25155],[.02865,.25155],[.029,.2518],[.02913,.25225],
      [.02913,.2619],[.0288,.263],[.028,.26375],[.0269,.264],
      [.02595,.264],[.0253,.26355],[.0253,.2632]
    ],32)
    rim.rotation.z=-k*Math.PI/2
    rim.name='Spun end collar'
    rod(l,steel,k*.252,0,axis,k*.2634,0,axis,.0254,.0254,32)
  }
  // The folded reflector leaves the bottom open. Aim the broad lobe
  // down onto the counter, a little out from the mirror and its tray.
  const emitter=light(l,0,-.043,.135,0xfff2dc,2.17,.143,3.61)
  Object.assign(emitter.userData.source,{circuit:1,direction:[0,-.995,.105],distribution:'downlight'})
}
