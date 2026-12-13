import {range} from '../detail/range.js'
import {espresso} from '../detail/espresso.js'
import {freezer} from '../detail/freezer.js'
import {microwave} from '../detail/microwave.js'
import {blender} from '../detail/blender.js'

export function appliances(p,f) {
  freezer(p,f)
  range(p,f)
  microwave(p,f)
  espresso(p,f)
  blender(p,f)
}
