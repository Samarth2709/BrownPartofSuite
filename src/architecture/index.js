import {group} from '../kit.js'
import {shell} from './shell.js'
import {stairwell} from './stairs.js'
import {joinery} from './doors.js'
import {windows} from './windows.js'
import {services} from './services.js'
import {fixtures} from './fixtures.js'

export function buildArchitecture(parent){
  const root=group(parent,'H206 · architecture')
  shell(root)
  stairwell(root)
  joinery(root)
  windows(root)
  fixtures(root)
  services(root)
  return root
}
