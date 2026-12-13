import { Vector3 } from 'three'
import { box, group, mat, pipe, rod } from '../../kit.js'
import { slab } from '../../common/forms.js'

const shell = mat('plastic', { color: 0xefeee9, roughness: .34 })
const white = mat('rubber', { color: 0xe9e6de, roughness: .51 })
const black = mat('rubber', { color: 0x1c1b20, roughness: .55 })
const graphite = mat('plastic', { color: 0x29282d, roughness: .44 })

// Knots are in room coordinates. Use the moulding's own axes for the short
// straight portions at each connector, independent of the room reflection.
function strip(p) {
  const body = group(p, 'White power strip with USB ports', 1.930, 0, .322, -.58)
  body.updateMatrix()
  for (const x of [-.043, .043]) for (const z of [-.027, .027])
    box(body, 'rubber', x, .0008, z, .012, .0016, .008)
  slab(body, white, 0, .0056, 0, .113, .008, .079, .009, .0017, 3)
  slab(body, 0xaba8a3, 0, .010, 0, .111, .0008, .077, .008, 0, 2)
  slab(body, shell, 0, .0222, 0, .114, .0236, .080, .009, .002, 4)
  box(body, 0xbdbab5, .032, .0343, -.023, .025, .0006, .012, .0002, 1)
  box(body, white, .032, .0349, -.023, .023, .0016, .010, .0006, 1).rotation.x = -.066
  rod(body, 0x4b9987, .010, .034, -.023, .010, .0345, -.023, .0016, .0015, 8)
    .name = 'Status lens'

  for (const x of [.003, .037]) {
    const face = group(body, 'Polarized outlet', x, .020, .040)
    for (const sign of [-1, 1])
      box(face, 'black', .00635 * sign, .004, 0, .0022, sign > 0 ? .0084 : .0071, .0005)
    rod(face, 'black', 0, -.0063, 0, 0, -.0063, .0003, .0027, .0027, 8)
  }
  for (const y of [.016, .026]) {
    box(body, 'steel', -.033, y, .040, .015, .0064, .0008)
    box(body, 'black', -.033, y, .0404, .0135, .0052, .0004)
  }
  box(body, shell, -.033, .016, .049, .016, .008, .017, .0014)
  rod(body, white, -.033, .016, .0575, -.033, .016, .067, .0033, .00215, 9)

  // The descending mouse lead ends at (1.885, .055, .343).
  box(body, shell, -.026, .0375, .033, .022, .007, .026, .0016)
  box(body, graphite, -.0261, .0445, .0422, .0135, .009, .007, .001, 1)
  rod(body, black, -.0261, .049, .0422, -.0261, .055, .0422, .003, .0017, 8)
  box(body, graphite, -.011, .0415, -.016, .015, .015, .0075, .0014, 1)
  rod(body, black, -.011, .049, -.016, -.011, .056, -.016, .0034, .0024, 7)
  box(body, graphite, .031, .020, -.051, .025, .021, .022, .003)
  rod(body, black, .031, .020, -.062, .031, .020, -.074, .006, .0033, 10)
  rod(body, white, .057, .020, -.024, .071, .020, -.024, .0062, .00375, 10)
  return (x, y, z) => new Vector3(x, y, z).applyMatrix4(body.matrix)
}

function usbLead(p, at) {
  // The black cable beside the glasses curls back to the silver crossbar.
  // A clip holds that turn and lets the slack fall outside the frame.
  box(p, graphite, 1.912, .732, .4035, .012, .021, .011, .002)
    .name = 'Cable clip on crossbar'
  pipe(p, mat('rubber', { color: 0x29292e, roughness: .53 }), [
    [1.911,.723,.4035], [1.909,.669,.398], [1.897,.567,.370],
    [1.880,.464,.324], [1.888,.366,.290], [1.908,.260,.273],
    [1.935,.171,.269], [1.940,.117,.285], [1.933,.080,.299],
    at(-.011,.055,-.016)
  ], .002, 34, 7).name = 'Black USB return'
}

function looseLead(p, at) {
  const cable = group(p, 'Loose white charging lead', 1.400, .0033, .490)
  // Curve out past the high-X corner before curving back across the foot.
  // The white return rests on the floor, with the plug just short of the bin.
  const path = [
    at(-.033, .016, .0665), [1.855,.020,.375], [1.848,.030,.390],
    [1.830,.038,.394], [1.791,.043,.391], [1.742,.042,.396],
    [1.702,.033,.412], [1.655,.017,.473], [1.616,.006,.512],
    [1.590,.0026,.527], [1.546,.0025,.544], [1.519,.0025,.545],
    [1.486,.006,.525], [1.453,.009,.493], [1.429,.006,.484],
    [1.414,.0038,.485], [1.400,.0033,.490]
  ].map(v => (v.isVector3 ? v : new Vector3(...v)).sub(cable.position))
  pipe(cable, white, path, .00212, 58, 8).name = 'Loop in front of mirror'
  const tip = group(cable, 'USB-C plug', 0, 0, 0, .33)
  rod(tip, white, 0, 0, 0, -.008, 0, 0, .0022, .0029, 8)
  box(tip, shell, -.015, 0, 0, .014, .0066, .011, .0016)
  box(tip, 'steel', -.0253, 0, 0, .0066, .0027, .0086, .0009, 1)
  box(tip, 'black', -.0286, 0, 0, .0002, .0016, .0069)
}

function supply(p, at) {
  // The reading lamp uses the lower socket. Tuck the supply into the
  // gap behind the pedestal, turning up to the upper socket from the side.
  const plug = group(p, 'Low-profile wall plug', 3.135, .328, .012)
  box(plug, shell, 0, 0, .009, .034, .034, .018, .005)
  rod(plug, white, -.014, 0, .011, -.032, -.003, .013, .006, .0038, 9)
  pipe(p, white, [
    at(.0705,.020,-.024), [2.021,.021,.350], [2.048,.027,.345],
    [2.051,.035,.320], [2.031,.041,.301], [1.979,.047,.279],
    [1.924,.041,.252], [1.880,.019,.214], [1.858,.008,.163],
    [1.861,.0043,.109], [1.886,.0042,.068], [1.932,.010,.046],
    [2.044,.022,.034], [2.222,.029,.037], [2.402,.039,.034],
    [2.562,.063,.030], [2.679,.102,.035], [2.833,.175,.029],
    [2.970,.260,.031], [3.067,.313,.027], [3.104,.325,.025]
  ], .0036, 96, 7).name = 'White supply cord behind rear desk leg'
}

function monitorLeads(p, at) {
  // Anchor both drops to the ends of the existing ultrawide's leads.
  const brick = group(p, 'Monitor power adapter on the rug', 2.523, .012, .133)
  box(brick, graphite, 0, .018, 0, .154, .036, .065, .004)
  box(brick, black, -.080, .019, 0, .012, .018, .027, .002, 1)
  rod(brick, black, -.086, .019, 0, -.099, .019, 0, .006, .0035, 9)
  rod(brick, black, .077, .019, 0, .092, .019, 0, .005, .0028, 9)
  pipe(p, black, [
    [2.607,.695,.019], [2.585,.602,.021], [2.588,.493,.046],
    [2.610,.351,.055], [2.625,.220,.048], [2.651,.127,.061],
    [2.658,.061,.096], [2.642,.036,.123], [2.614,.031,.133]
  ], .00265, 32, 8).name = 'Monitor power drop'
  pipe(p, black, [
    at(.031,.020,-.073), [2.013,.017,.260], [2.023,.009,.234],
    [2.007,.0039,.208], [1.970,.0035,.191], [1.922,.0034,.184],
    [1.895,.0036,.168], [1.902,.0035,.143], [1.931,.0034,.134],
    [1.968,.005,.153], [1.986,.0084,.187], [1.978,.014,.222],
    [1.952,.009,.242], [1.928,.0034,.233], [1.927,.004,.211],
    [1.964,.014,.195], [2.015,.019,.192], [2.071,.020,.203],
    [2.155,.016,.204], [2.258,.016,.177], [2.288,.018,.188],
    [2.290,.017,.214], [2.268,.016,.225], [2.235,.018,.215],
    [2.234,.025,.185], [2.266,.025,.162], [2.344,.018,.138],
    [2.397,.028,.133], [2.425,.031,.133]
  ], .0031, 104, 7).name = 'Black cord crossing the rug binding'
  pipe(p, black, [
    [2.243,.706,.021], [2.249,.627,.025], [2.235,.480,.041],
    [2.209,.309,.043], [2.181,.177,.061], [2.148,.065,.082],
    [2.108,.025,.104], [2.063,.016,.117], [2.021,.007,.130],
    [1.987,.016,.163], [1.971,.026,.208], [1.979,.028,.240],
    [2.004,.025,.255], [2.030,.018,.266], [2.046,.007,.261],
    [2.052,.003,.237], [2.031,.005,.211], [2.006,.011,.188],
    [1.963,.013,.165], [1.925,.012,.177], [1.898,.005,.199]
  ], .002, 83, 7).name = 'Loose monitor signal lead'
  const end = group(p, 'Loose video connector', 1.898, .005, .199, .68)
  rod(end, black, 0, 0, 0, -.009, 0, 0, .0023, .0038, 8)
  box(end, graphite, -.019, 0, 0, .020, .010, .019, .002, 1)
  box(end, 'steel', -.034, 0, 0, .010, .0048, .014, .0008, 1)
  box(end, 'black', -.039, 0, 0, .0002, .0034, .0126)
}

export function deskLead(p) {
  const g = group(p, 'Floor power strip and tangled desk leads · B')
  const at = strip(g)
  usbLead(g, at)
  looseLead(g, at)
  supply(g, at)
  monitorLeads(g, at)
  return g
}
