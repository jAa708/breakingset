// The reserve never reaches its quoted target
import {assert, tiny, make, level, simulate} from './helpers.mjs'
const c=tiny({owner_month:12000}), k=make(c), l=level(k,'cash_reserve')
l.apply(k.state)
assert.equal(simulate(k).cash[364]-simulate(make(c)).cash[364],l.kept.first_year)
