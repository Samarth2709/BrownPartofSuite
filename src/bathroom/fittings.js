import {washcloth} from './washcloth.js'
import {showerGrate} from './grate.js'
import {box,rod,mat} from '../kit.js'

export function fittings(p){
  const seal=mat('porcelain',{roughness:.279,color:0xf2eee5})
  box(p,seal,7.84,.924,-.289,1.556,.102,.022,.003)
  rod(p,seal,7.066,.874,-.277,8.615,.874,-.277,.004,.004,8)
  showerGrate(p)
  washcloth(p)
}
