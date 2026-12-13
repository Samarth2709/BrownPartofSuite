import * as T from 'three'
import { mat, mesh, paint, seeded } from './kit.js'

// Keep the recessed layers on a single indexed mesh per opening. The court
// batch multiplies the white finish by these linear-light corner colors.
function interiors(g,x,y){
  const position=[],color=[],index=[],tint=new T.Color()
  function panel(l,b,r,t,z,low,high=low,lean=0){
    const j=position.length/3
    position.push(l,b,z, r,b,z, l+lean,t,z, r+lean,t,z)
    index.push(j,j+1,j+2, j+2,j+1,j+3)
    for(const c of [low,high]){
      tint.setHex(c)
      color.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b)
    }
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    mesh(g,mat(0xffffff,{vertexColors:true}),geo,x,y,0)
  }
  return {panel,finish}
}

export function windows(g,x,y,w,h,k,n,rand,lit=false,tall=false){
  const seed=Math.imul(Math.round(x*1000),73856093)^Math.imul(Math.round(y*1000),19349663)
  const local=seeded(seed^Math.round(g.position.z*1000))
  const {panel,finish}=interiors(g,x,y)
  const d=w/k, casing=0x312c2c, sash=0x3a3535, sillDepth=lit?.314:.184
  const landing=k===5 && lit, walk=n===2 && !tall
  // Along the top storey a loose curtain, drawn blinds and pale end
  // windows form landmarks even when individual panes are only 12 px wide.
  const upper=k===1 && !tall && y>3
  const curtain=upper && x<-4
  const pale=upper && ((x>22 && x<27)||(x>31 && x<34))
  const closed=pale || (upper && x>-4 && x<6)
  const horizon=.56+.24*local()

  // Dark returns carry the glazing back to the brick face. The lintel,
  // projecting sill and horizontal meeting rails keep their original seats.
  paint(g,0x252326,x,y,.017,w+.108,h+.085,.021)
  for(const side of [-1,1])paint(g,casing,x+side*(w/2+.015),y,.087,.078,h+.045,.122)
  paint(g,casing,x,y+h/2-.01,.085,w,.064,.117)
  paint(g,0x493b37,x,y-h/2-.064,.112,w+.19,.101,sillDepth)
  paint(g,0x634f45,x,y+h/2+.047,.091,w+.136,.05,.115)
  for(let i=1;i<n;i++)paint(g,sash,x,y+h*(i/n-.5),.163,w,.041,.034)

  for(let i=0;i<k;i++){
    // Match the shared stream, including the blind check on lit and tall
    // bays. Only a blind consumes the extra draw before the trim/fixture.
    const split=rand()<.35, coat=rand()
    const blind=(rand()<.4||lit)&&!tall
    const drop=blind?rand():0, detail=rand(), furnished=rand()<.36 && n>0
    const a=x-w/2+d*(i+.5)
    if(i)paint(g,casing,a-d/2,y,.089,.059,h,.119)
    if(split||tall||upper)paint(g,sash,a,y,.13,upper?.035:.024,h-.025,.025)

    // Panes share a reflected roofline. A lighter return, ceiling light and
    // low furniture sit at different depths behind the blind and its hem.
    const left=a-x-d/2+.017, width=d-.034, height=h-.04
    const pane=(l,b,r,t,z,low,high,lean=0)=>panel(left+l*width,(b-.5)*height,
      left+r*width,(t-.5)*height,z,low,high,lean*width)
    const warm=landing ? y<3 && (i===2||i===3) : lit
    const reflection=curtain?.2:coat
    const sky=warm ? (walk?0x9d7857:0xc59965) : (reflection>.6?0x677178:0x525c64)
    const room=warm ? (walk?0x735440:0xa07854) :
      reflection>.68?0x505154:reflection>.3?0x424347:0x363539
    pane(0,0,1,horizon,.037,warm?0x463438:0x29292e,room)
    pane(0,horizon,1,1,.037,sky,room)
    const edge=.08+.22*local(), side=local()<.5
    pane(side?0:1-edge,.08,side?edge:1,.94,.047,room,warm?0xd9af78:0x626262)
    if(k===4 && y>0 && x<0 && (i===1||i===2)){
      // Amber light just above the parapet in the first strip window.
      pane(0,.12,1,.67,.057,room,0x89664e)
    }else if(!blind && detail<.37){
      const u=.1+.43*local(), v=.62+.23*local()
      pane(u,v,u+.21+.22*local(),v+.034,.057,warm?0xf5d194:0x917253,room)
    }
    if(furnished){
      const u=.04+.51*local(), r=u+.14+.25*local(), v=.14+.22*local()
      pane(u,0,r,v,.067,0x242126,warm?0x574033:0x373639)
      pane(u,v-.027,r,v,.077,warm?0x92694a:0x535153)
    }

    // In the upper landing the two left shades transmit soft daylight.
    // The third is drawn partway across, with dark slats beyond it.
    const daylight=landing && y>3 && i<3
    if(curtain){
      pane(.71,.14,.8,.43,.087,0x545257,0xb7aba2,.05)
      pane(.76,.43,.85,.58,.087,0xb7aba2,0x77777b,.14)
    }else if(blind||closed){
      const bottom=landing && y>3 ? .015 : landing||walk ? .94-drop*.23 :
        closed ? .07+.19*local() : 1-(.1+.79*drop)
      const partial=daylight && i===2, end=partial?.54:.983
      const neutral=closed && x<0 ? 0x747e80 : coat>.38?0x72706a:0x625d56
      const cloth=daylight||pale ? 0xd3cdb7 : warm ? 0x997f65 : neutral
      const shadow=daylight||pale ? 0x95958d : warm ? 0x5b4941 : 0x434448
      pane(.017,bottom,end,1,.087,cloth,shadow)
      if(partial)pane(end,bottom,.983,1,.087,0x625d56,0x434448)
      if(partial || (!daylight && !pale && (landing||local()<.58))){
        for(let v=bottom+.073;v<.96;v+=.083)
          pane(partial?end:.017,v,.983,v+.023,.097,0x464446,0x726d64)
      }
      pane(.017,bottom,end,bottom+.023,.107,detail<.33?0x82796a:0x484444)
    }

    // Narrow reflections break across the seams of the neighboring sashes.
    if(!daylight && !pale && local()<.66){
      const u=.08+.65*local(), v=.09+.29*local()
      pane(u,v,u+.034+.092*local(),.95,.117,room,sky,.025*local())
    }
  }
  finish()
}
