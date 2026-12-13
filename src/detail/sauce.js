import {Color, Float32BufferAttribute} from 'three'
import {group, mat} from '../kit.js'
import {sheet, tau, turn} from '../common/forms.js'

const sides=24

function spin(g,name,finish,rows){
  const part=turn(g,finish,0,0,0,rows,sides)
  part.name=name

  // Average the slopes of adjacent profile segments, independent of their
  // lengths. This keeps the glint continuous over the neck and meniscus.
  const slope=rows.slice(1).map(([r,y],j)=>Math.atan2(rows[j][0]-r,y-rows[j][1]))
  const {position,normal}=part.geometry.attributes, faces=[]
  for(let j=0;j<rows.length;j++){
    const tilt=j===0?slope[0]:j===slope.length?slope[j-1]:(slope[j-1]+slope[j])/2
    const [radius,y]=rows[j]
    for(let i=0;i<=sides;i++){
      const k=j*(sides+1)+i, a=tau*i/sides
      if(radius===0){
        position.setXYZ(k,0,y,0)
        normal.setXYZ(k,0,j===0?-1:1,0)
      } else {
        normal.setXYZ(k,Math.sin(a)*Math.cos(tilt),Math.sin(tilt),Math.cos(a)*Math.cos(tilt))
      }
      // At a closed end use a fan instead of a strip of collapsed quads.
      if(i===sides || j===rows.length-1)continue
      const next=k+sides+1
      if(radius>0)faces.push(k,k+1,next)
      if(rows[j+1][0]>0)faces.push(next,k+1,next+1)
    }
  }
  part.geometry.setIndex(faces)
}

// The rim of the dark paper is just visible over the jar in front at 1:15.
// Keep its facets in phase with the glass and leave the join at the back.
function wrap(g,r,h,label){
  const wine=0x672a25, ochre=0xbb9055
  const rows=[
    [.128,label],[.136,wine],[.141,ochre],[.146,ochre],[.151,wine],
    [.174,label],[.528,label],[.552,wine],[.556,ochre],[.563,ochre],
    [.566,wine],[.582,wine]
  ]
  const paper=mat('paper',{color:0xffffff,roughness:.57,vertexColors:true,userData:{bakeColor:label}})
  const colors=[],normals=[],ink=new Color()
  const band=sheet(g,paper,sides-1,rows.length-1,(u,v,i,j)=>{
    const [level,dye]=rows[j],a=tau*((i+1)/sides-.5)
    const radius=r*.994
    ink.set(dye).toArray(colors,colors.length)
    normals.push(Math.sin(a),0,Math.cos(a))
    return [radius*Math.sin(a),h*level,radius*Math.cos(a),radius*a,h*level]
  })
  band.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  band.geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
  band.name='Wine paper with ochre rules'
}

export function sauce(p,x,y,z,h,r,color,lid,label){
  const g=group(p,'Glass condiment bottle',x,y,z)
  const metric=profile=>profile.map(([radius,level])=>[r*radius,h*level])

  // Shared shoulder stations keep the fill behind the glass all the way
  // through the transition from the cylindrical body to the short neck.
  const shoulder=[
    [.986,.592],[.999,.608],[1,.634],[.988,.664],[.951,.697],
    [.879,.731],[.761,.767],[.598,.805],[.451,.837],[.375,.86],[.347,.877]
  ]
  spin(g,'Pressed heel, shoulder and neck bead',
    mat('glass',{color:0x3c3b30,roughness:.085,metalness:.025,opacity:.27}),metric([
      [0,.018],[.54,.015],[.78,0],[.86,0],[.932,.004],[.98,.016],
      [1,.035],[1,.093],[.986,.109],...shoulder,
      [.344,.89],[.373,.895],[.377,.902],[.345,.908],[.345,.921],
      [.295,.921],[.295,.883]
    ]))
  spin(g,'Dark contents and meniscus',mat(color,{roughness:.116}),metric([
    [0,.035],[.795,.027],[.89,.032],[.94,.048],[.94,.109],
    ...shoulder.map(([radius,level])=>[radius-.047,level-.006]),
    [.295,.883],[.268,.878],[0,.877]
  ]))
  if(label!=null) wrap(g,r,h,label)

  // Rolled lower seal, narrow recessed thread and a shallow stamped crown.
  spin(g,'Champagne screw cap',mat(lid,{roughness:.285,metalness:.62}),metric([
    [0,.913],[.352,.913],[.389,.917],[.39,.929],[.367,.932],[.367,.937],
    [.393,.94],[.393,.951],[.377,.955],[.377,.959],[.386,.962],
    [.386,.989],[.38,.995],[.355,1],[.322,1],[.301,.996],[.27,.995],[0,.995]
  ]))
  return g
}
