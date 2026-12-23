// The page asks the AI side here. The worker starts the first time somebody needs it.
import { HOSTED_AI } from '../config.js'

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

// ---- which model may be used: chosen by the person, kept in the memory of the page ----------------------------------

export const door = { kind: HOSTED_AI ? 'hosted' : 'none', address: HOSTED_AI, model: '', key: '' }
export const hasAI = () => door.kind !== 'none'
export function whereItGoes(what = 'only this text') {
  if (door.kind === 'hosted') return `Sent to a hosted model: ${what}.`
  if (door.kind === 'own') { let host = door.address; try { host = new URL(door.address).host } catch { /* shown as written */ } return `Sent to ${host} with your key: ${what}. The key stays in the memory of this page.` }
  if (door.kind === 'browser') return 'Read on this computer. Nothing is sent.'
  return 'No AI is connected.'
}
