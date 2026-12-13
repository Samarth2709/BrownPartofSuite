import { group, mat, pipe } from '../kit.js'
import { sheet, tau, turn } from '../common/forms.js'

// Profiles use millimetres. The wall folds back down the inside of each
// bottle so the thick heel and the far shoulder catch separate reflections.
const metric = rows => rows.map(([r,h]) => [r*.001,h*.001])

function water(p,r,h) {
  const clear = mat('glass',{color:0xbcd5d9,roughness:.058,metalness:0,opacity:.19})
  turn(p,clear,0,0,0,metric([
    [.2,5.3],[r-3.5,5.3],[r,8.4],[r,h-2],[r,h+1.3],
    [r-.7,h+.35],[r-2,h],[.2,h]
  ]),32).name = 'Water and raised meniscus'
}

function flask(p) {
  const glass = mat('glass',{color:0xd0e1df,roughness:.085,metalness:.04,opacity:.235})
  // The shallow flutes fade into a smooth standing ring and a narrow neck.
  const rows = [
    [.2,2.6],[24,2.6],[27,0],[31,0],[33.6,1.6],[34.5,5],[34.5,10],
    [34.5,19,.8],[34.5,156,.8],[34.5,165],[34,171],[31.5,177],
    [20,190],[17.3,195],[17.3,204],[15.5,204],[15.5,194],[18.5,189],
    [29,175],[31.3,168],[31.3,8],[28,5],[.2,5]
  ]
  sheet(p,glass,56,rows.length-1,(u,v,i,j) => {
    const [r,h,depth=0] = rows[j], a = tau*u
    const radius = .001*(r-depth*(1-Math.cos(14*a)))
    return [radius*Math.sin(a),h*.001,radius*Math.cos(a)]
  },.0345*tau,.42,true).name = 'Fluted clear glass'
  water(p,31,119)

  const sage = mat('plastic',{color:0x8b998d,roughness:.37})
  turn(p,sage,0,0,0,metric([
    [0,202],[19,202],[19.7,202.7],[19.7,205],[19.1,205.5],[19.9,206.1],
    [19.9,220.5],[19.4,222],[18,222.7],[16,222.7],[0,222.7]
  ]),28).name = 'Sage screw cap'
}

function reusable(p) {
  const blue = mat('glass',{color:0x476d87,roughness:.145,metalness:0,opacity:.42})
  turn(p,blue,0,0,0,metric([
    [.2,2],[32,2],[35,0],[38,0],[40.5,2],[41.5,6],[41.5,92],
    [40.8,102],[38,121],[38,132],[39,143],[38.5,149],[36,155],
    [30,161],[29,164],[29,171],[27,171],[27,163],[28.5,159],
    [34,154],[36.5,148],[36,132],[36,121],[38.8,102],[39.5,92],
    [39.5,8],[36.2,5],[.2,5]
  ]),32).name = 'Smoky blue shell with recessed grip'
  water(p,39,75)

  const slate = mat('plastic',{color:0x303f4a,roughness:.35})
  turn(p,slate,0,0,0,metric([
    [0,168],[31,168],[32,169],[32,172],[31,172.7],[32.8,173.5],
    [33,175],[33,189],[32.1,191],[30,192],[26,192],[24,191],[0,191]
  ]),32).name = 'Wide mouth lid'
  const loop = pipe(p,mat('rubber',{color:0x536976,roughness:.54}),[
    [-.016,.189,0],[-.014,.207,0],[-.005,.218,0],[.009,.219,0],
    [.018,.209,0],[.016,.189,0]
  ],.0028,20,8)
  loop.scale.z = 1.65
  loop.name = 'Soft carry loop'
}

// Estimated desk details for the two unseen rooms.
export function fluid(parent,id) {
  if (id !== 'B' && id !== 'F') return
  const p = id === 'B' ? group(parent,'Fluted water flask · B',3.62,.748,.16,.12)
    : group(parent,'Blue water bottle · F',3.58,.748,.36,-.53)
  if (id === 'B') flask(p)
  else reusable(p)
  return p
}
