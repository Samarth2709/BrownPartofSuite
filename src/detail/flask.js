import * as T from 'three'
import {group, mat, mesh, uv} from '../kit.js'
import {sheet, turn, tau} from '../common/forms.js'

const sides=32, mm=.001
const seal=mat('rubber',{color:0x18191b,roughness:.72})
const graphite=mat('steel',{color:0x292b2d,metalness:.43,roughness:.48,vertexColors:true})
const lid=mat('plastic',{color:0x1b1d20,roughness:.47})
const collar=mat('steel',{color:0xc7c8c6,metalness:.79,roughness:.31})
const tip=mat('plastic',{color:0xe2e3df,roughness:.34})

// Stations are [radius, height] in mm. Adjacent pieces share the same
// boundary ring, including the bottom recess and the inside of the valve.
function spin(g,name,finish,rows) {
  const part=turn(g,finish,0,0,0,rows.map(([r,y])=>[r*mm,y*mm]),sides)
  part.name=name
  return part.geometry
}

function end(g,r,y,down=false) {
  const face=new T.CircleGeometry(r*mm,sides,Math.PI/2)
  face.rotateX((down?1:-1)*Math.PI/2)
  mesh(g,seal,uv(face),0,y*mm,0)
}

function body(g) {
  end(g,28,1.5,true)
  spin(g,'Recessed foot',seal,[
    [28,1.5],[31.5,1.3],[32.8,.18],[33.5,0],[34.8,0],[35.7,.52],[36.2,2.4]
  ])
  const shell=spin(g,'Brushed graphite shell',graphite,[
    [36.2,2.4],[37,2.65],[37.5,3.3],[37.7,4.6],[38.9,19],[39,24],
    [39,183],[38.97,188.5],[38.65,189.6],[37.85,190.25],[36.55,190.55]
  ])
  // Wrap one full repeat of the brushed surface around the wall. Only
  // the two rolled edges have small patches of rubbed-through finish.
  const {position,uv:tex}=shell.attributes
  const tint=[]
  for(let i=0;i<position.count;i++){
    const u=(i%(sides+1))/sides,a=tau*u,y=position.getY(i)/mm
    tex.setXY(i,.48*u,tex.getY(i)*2)
    const rub=Math.max(0,1-Math.abs(y-3.3)/.9,.58-Math.abs(y-189.6)/1.2)
    const wear=rub*(.12+.68*Math.max(0,Math.cos(5*a+.07*y))**12+.28*Math.sin(3*a)**8)
    tint.push(1+wear,1+.96*wear,1+.9*wear)
  }
  shell.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  spin(g,'Lid gasket',seal,[[36.55,190.55],[36.4,190.9],[36.4,192]])
}

function cap(g) {
  // The broad screw cap has a short grip skirt. Ease the shallow finger
  // scallops out before the domed shoulder meets the spout.
  const rows=[
    [36.4,192],[38.65,192.35],[39.35,193.1],[39.65,194.5,.3],
    [39.65,196,.8],[39.65,204,.8],[39.4,206,.3],[38.55,208.4],
    [36.2,210.95],[31.4,213.5],[21,217.6],[17.4,219.2],
    [15.9,220.6],[15.3,221.95],[13.4,222.4]
  ]
  const arc=[0]
  for(let j=1;j<rows.length;j++){
    const [r,y]=rows[j],[prevR,prevY]=rows[j-1]
    arc.push(arc[j-1]+mm*Math.hypot(r-prevR,y-prevY))
  }
  sheet(g,lid,sides,rows.length-1,(u,v,i,j)=>{
    const [radius,y,depth=0]=rows[j],a=tau*u
    const r=mm*(radius-depth*(.5+.5*Math.cos(8*a)))
    return [r*Math.sin(a),y*mm,r*Math.cos(a),.249*u,arc[j]]
  },1,1,true).name='Scalloped screw cap'

  // The overhead pass at 1:37 shows a pale stepped lip with a dark bore.
  spin(g,'Spout ferrule',collar,[
    [13.4,222.4],[13.68,222.85],[13.7,224.8],[13.22,225.5],[12.25,225.8]
  ])
  spin(g,'Drinking lip',tip,[
    [12.25,225.8],[11.53,226.4],[11.55,227.35],[12.1,228.35],
    [12.12,232.4],[11.35,234.65],[9.85,235.75],[7.55,236],
    [6.5,235.6],[5.85,234.64],[5.3,233.12],[5.15,226.4]
  ])
  end(g,5.15,226.4)
}

export function flask(desk) {
  const g=group(desk,'Graphite flask',.119,0,.483)
  body(g)
  cap(g)
  return g
}
