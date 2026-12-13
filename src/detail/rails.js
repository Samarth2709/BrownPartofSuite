import * as T from 'three'
import {group, mat, rod} from '../kit.js'
import {extrude, slab} from '../common/forms.js'

// Section dimensions in mm. The second coordinate is depth behind the
// plaster face. Turn the section about Z to run it across the opening.
function section(p,m,name,x,y,length,points,angle=0) {
  const shape=new T.Shape(points.map(([u,d])=>new T.Vector2(u*.001,d*.001)))
  const part=extrude(p,m,shape,x,y,0,length,0)
  part.rotation.z=angle
  part.name=name
  return part
}

// The contact edges lose their dark finish first. Keep the brushing parallel
// to the extrusion, and fade to the unpolished finish down in the recesses.
function burnish(part,tone) {
  const {position,uv}=part.geometry.attributes, colors=[]
  for(let i=0;i<position.count;i++){
    const v=tone(1000*position.getX(i),-1000*position.getZ(i))
    colors.push(v,v,v)
    uv.setXY(i,uv.getY(i),-uv.getX(i))
  }
  part.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}

function channel(p,W,H,common,top,metal) {
  const y=top?H:0, sign=top?-1:1
  const wear=mat('aluminum',{color:0x484c4c,metalness:.46,roughness:.37,vertexColors:true})
  function run(m,name,x,w,points) {
    return section(p,m,name,x,y,w,points,sign*Math.PI/2)
  }
  // Sloping returns into the track bed, with a rebate against the pane.
  run(metal,top?'Head channel':'Bottom channel',0,W,[
    [-.5,177],[.6,175.6],[2,175],[38.7,175],[41,175.6],[42.5,177],
    [42.5,178],[41.9,178.6],[32,178.6],[31.5,179.1],[31.5,209.7],
    [32,210.2],[39.7,210.2],[40.3,210.8],[40.3,216],[42.5,216],
    [42.5,263],[42,264.3],[40.5,265],[1.5,265],[-.5,263.5]
  ])
  const lip=run(wear,'Snap-in pull lip',0,W,[
    [14.5,176],[14.5,162.2],[15,161.1],[16.2,160.5],[25.9,160.5],
    [27,161],[27.5,162],[27.5,164.2],[26.8,165],[24,165],
    [22.7,165.8],[22.2,167.1],[22.2,176]
  ])
  burnish(lip,(h,d)=>.48+.50*T.MathUtils.smoothstep(167-d,0,6)+.28*T.MathUtils.smoothstep(h,25,27.5))
  const at=y+sign*.0402
  rod(p,'rubber',-W/2,at,-.2132,W/2,at,-.2132,.0023,.0023,10).name='Glazing bead'

  // Only the two side lights slide. The infill under the fixed pane
  // carries both feet of the folded sill card at 42.5 mm above the wood.
  const fixed=common ? .422*W : 0
  if(common)run(metal,'Fixed light infill',0,fixed,[
    [31.5,179.4],[41.5,179.4],[42.5,180.4],[42.5,209.1],
    [41.7,209.9],[31.5,209.4]
  ])
  const track=[
    [31.5,179.6],[33.5,179.6],[34.1,182],[35.2,182.9],[40.8,182.9],
    [42,183.5],[42.5,184.6],[42,185.7],[40.8,186.3],[35,186.3],
    [34,187.3],[34,201.1],[35,202.1],[40.8,202.1],[42,202.7],
    [42.5,203.8],[42,204.9],[40.8,205.5],[35,205.5],[34,206.5],
    [33.4,209.1],[31.5,209.1]
  ]
  for(const side of common?[-1,1]:[0]){
    const runners=run(wear,'Twin runners',side*(W+fixed)/4,common?(W-fixed)/2:W,track)
    burnish(runners,h=>.36+1.2*T.MathUtils.smoothstep(h,39.8,42.5))
  }
}

function upright(p,x,H,width,slider,jamb,metal) {
  const half=width/2, back=slider?225:263, length=H-.085
  // A pair of interlocking noses leave a narrow shadow line down the
  // centre of the mullion. The outer jamb has one continuous face.
  const face=half*.74
  const edge=[
    [face-1.4,173.5],[face-.45,173.9],[face,174.9],[face,176.5],
    [face+.5,177],[half-1.7,177],[half-.5,177.5],[half,178.7],
    [half,209.9],[half-.6,210.5],[half-2.3,210.5],[half-2.3,216],
    [half,216],[half,back-1.6],[half-1.6,back]
  ]
  const seam=jamb?[]:[[-1.9,173.5],[-1.1,174.3],[-.9,178.6],
    [.9,178.6],[1.1,174.3],[1.9,173.5]]
  const profile=[...edge.map(([u,d])=>[-u,d]).reverse(),...seam,...edge]
  section(p,metal,jamb?'Jamb':slider?'Meeting stiles':'Paired mullion',x,H/2,length,profile)
  for(const side of [-1,1]){
    if(jamb && side*x>0)continue
    const u=x+side*(half-2.3)*.001
    rod(p,'rubber',u,.0425,-.2132,u,H-.0425,-.2132,.0023,.0023,10).name='Bulb seal'
  }
}

function latch(parent,x,y,metal) {
  // Both pulls face the fixed light. Keep the folded thumb piece inside
  // the original 26 mm projection from the stile.
  const p=group(parent,'Sliding sash catch',x,y)
  if(x>0)p.rotation.z=Math.PI
  const pin=mat('steel',{color:0x686b6c,metalness:.61,roughness:.33})
  const plate=slab(p,metal,.005,0,-.171,.020,.005,.085,.0045,.00075,2)
  plate.rotation.x=Math.PI/2
  plate.name='Mounting plate'
  for(const s of [-1,1]){
    const y=s*.0356
    rod(p,pin,.005,y,-.1685,.005,y,-.16755,.0029,.0023,10)
    rod(p,'rubber',.005,y,-.16755,.005,y,-.1674,.00115,.001,6)
    // The two ears wrap around the same pin as the rocking lever.
    section(p,metal,'Pivot ear',0,s*.025,.009,[
      [-2,168.5],[-2,159.4],[-1.2,156.7],[1.2,154.6],[4.3,154],
      [7.6,154.9],[9.8,157.1],[14,166.2],[14,168.5]
    ])
  }
  rod(p,pin,.004,-.0301,-.160,.004,.0301,-.160,.00255,.00255,10).name='Pivot pin'
  section(p,metal,'Rocker',0,0,.0405,[
    [-1,163],[-1.8,160],[-1,157],[1,154.8],[6,153],
    [13,150.5],[20.5,149.7],[22,150.6],[23,152.7],[23,157.2],
    [22.4,158.2],[21,158.8],[16,158.6],[12,159],[10,161],
    [8.7,164.1],[6.4,165.6],[3.1,166],[.6,165]
  ])
  // The raised ridges polish first. Leave the valleys dark like the casting.
  const thumb=mat('aluminum',{color:0x535553,metalness:.53,roughness:.28,vertexColors:true})
  const pad=section(p,thumb,'Burnished thumb pad',0,0,.037,[
    [12,151],[12,149.5],[13.2,148.2],[14.5,148.1],[15,149],
    [15.8,149],[16.4,147.8],[17.9,147.7],[18.5,148.8],[19.3,148.8],
    [19.9,147.5],[21,147.5],[22,148.3],[22,151.5]
  ])
  burnish(pad,(u,d)=>.32+T.MathUtils.smoothstep(149-d,0,1.5))
}

// +Z is roomward. Keep the measured divider centres and clear openings
// shared by the window assembly, daylight paths and independently hung blinds.
export function rails(p,r,W,H) {
  const common=!r.id
  const metal=mat('blackMetal',{color:0x242727,roughness:.31})
  const frame=group(p,'Anodized window frame')
  for(const top of [false,true])channel(frame,W,H,common,top,metal)
  for(const t of common?[-.5,-.348,-.211,.211,.348,.5]:[-.5,0,.5]){
    const jamb=Math.abs(t)===.5, slider=!jamb&&Math.abs(t)!==.211
    const width=jamb?(common?47:35):slider?38:74
    upright(frame,W*t,H,width,slider,jamb,metal)
    if(slider)latch(frame,W*t,H/2,metal)
  }
  return frame
}
