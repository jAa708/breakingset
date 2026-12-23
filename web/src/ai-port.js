// The page asks the AI side here. The worker starts the first time somebody needs it.
import { HOSTED_AI, READER_FILES } from '../config.js'
import { READING } from './reading.js'

let worker = null, next = 1
const waiting = new Map()

export function askAI(op, message = {}, tell) {
  if (!worker) {
    worker = new Worker(new URL('./ai.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => {
      const job = waiting.get(data.id)
      if (!job) return
      if ('news' in data) { job.tell?.(data.news); return }
      waiting.delete(data.id)
      'error' in data ? job.no(new Error(data.error)) : job.yes(data.result)
    }
    worker.onerror = () => { for (const job of waiting.values()) job.no(new Error('The AI side could not start')); waiting.clear(); worker = null }
  }
  const id = next++
  return new Promise((yes, no) => { waiting.set(id, { yes, no, tell }); worker.postMessage({ ...message, id, op }) })
}

/** What the large model answered for this example and was kept, when no model is connected: { on, model, blows, paragraphs }, else null. */
export const recordedFor = async app => (hasAI() || !app.example ? null : askAI('whatWasRecorded', { example: app.example }).catch(() => null))
/** «recorded on 23 December with Qwen4 35B» */
export const recordedWords = kept => `recorded on ${kept.on} with ${kept.model}`

// ---- which model may be used: chosen by the person, kept in the memory of the page ----------------------------------

export const door = { kind: HOSTED_AI ? 'hosted' : 'none', address: HOSTED_AI, model: '', key: '' }
export const hasAI = () => door.kind !== 'none'
/** Address, model and key are for technical people, who find the way in the evidence page: nobody else is shown them. */
export const technical = typeof location !== 'undefined' && new URLSearchParams(location.search).get('model') === 'own'
/** Is there somebody here who can read words, or at least a reading that was kept? Without either that door is not shown. */
export const canRead = () => hasAI() || Boolean(READER_FILES) || Boolean(READING) || technical
/** Where it goes and what exactly goes: `what` names it whole. */
export function whereItGoes(what) {
  if (door.kind === 'hosted') return `Sent to a hosted model: ${what}.`
  if (door.kind === 'own') { let host = door.address; try { host = new URL(door.address).hostname } catch { /* shown as written */ } const here = ['127.0.0.1', 'localhost'].includes(host); return here ? `Sent to the model of this computer: ${what}.` : `Sent to ${host}${door.key ? ', with your key' : ''}: ${what}.` }
  return 'No AI is connected.'
}
