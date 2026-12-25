import { stressSteps } from './stress.js'
import { whySteps } from './why.js'
import { reverseSteps } from './reverse.js'
import { protectSteps } from './protect.js'

// A table crosses the worker boundary. Functions cannot be cloned by postMessage.

function buffers(value         , found                  )       {
  if (ArrayBuffer.isView(value)) {
    if (value.buffer instanceof ArrayBuffer) found.add(value.buffer)
  } else if (value && typeof value === 'object') {
    for (const child of Object.values(value)) buffers(child, found)
  }
}

function start(req                                  )                                     {
  const {company, context = {}} = req
  const {salesPath: table, ...rest} = req.options ?? {}
  const options                 = rest
  if (table !== undefined) {
    if (!Array.isArray(table)) throw new TypeError('Expected a salesPath table')
    options.salesPath = (p, out) => {
      const row = table[p]
      if (!row || row.length !== out.length) throw new RangeError('Invalid salesPath row ' + p)
      for (let i = 0; i < out.length; i++) {
        if (typeof row[i] !== 'number') throw new TypeError('Invalid salesPath value')
        out[i] = row[i]
      }
    }
  }
  switch (req.op) {
    case 'stress': return stressSteps(company, context, options)
    case 'why': return whySteps(company, context, options)
    case 'reverse': return reverseSteps(company, context, options)
    case 'protect': return protectSteps(company, context, req.protections ?? [], options)
    default: throw new Error('Unknown worker operation')
  }
}

// Each worker owns one job. Yield to the message queue so cancel can run.
export function attachWorker(port      )       {
  let active
  port.onmessage = ({ data }) => {
    const {id} = data
    if (data.op === 'cancel') {
      if (active?.id === id) active?.stop()
      return
    }
    active?.stop()
    const report = (type        , fields         = {}) => port.postMessage({id, type, ...fields})
    try {
      const steps = start(data)
      let timer
      let last = performance.now()
      let progress           = {done: 0, total: 1}
      const tick = () => {
        try {
          const until = performance.now() + 8
          do {
            const step = steps.next()
            if (step.done) {
              const transfer = new Set             ()
              buffers(step.value, transfer)
              active = undefined
              report('progress', {done: progress.total, total: progress.total})
              port.postMessage({id, type: 'result', result: step.value}, [...transfer])
              return
            }
            progress = step.value
          } while (performance.now() < until)
          if (performance.now() - last >= 32) {
            report('progress', progress)
            last = performance.now()
          }
          timer = setTimeout(tick, 0)
        } catch (error) {
          active = undefined
          report('error', {message: String(error)})
        }
      }
      active = { id, stop() {
        clearTimeout(timer)
        active = undefined
        report('cancelled')
      } }
      report('progress', progress)
      timer = setTimeout(tick, 0)
    } catch (error) {
      report('error', {message: String(error)})
    }
  }
}

const scope = globalThis
if (typeof scope.postMessage === 'function' && scope.document === undefined) attachWorker(scope)
