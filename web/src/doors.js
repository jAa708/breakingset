// Which model may help, if any. Three doors; the page works with none of them.
import { door } from './ai-port.js'
import { el } from './format.js'
import { closeSheet, openSheet } from './sheet.js'

/** Opens the choice and answers when it is made. */
export function chooseDoor() {
  return new Promise(done => {
    const field = (name, id, props) => el('label', { class: 'line' }, el('span', {}, name), el('input', { id, class: 'wide', autocomplete: 'off', spellcheck: 'false', ...props }))
    const problem = el('p', { class: 'problem', role: 'alert' })
    const use = () => {
      const address = document.getElementById('doorAddress').value.trim(), model = document.getElementById('doorModel').value.trim(), key = document.getElementById('doorKey').value
      let url
      try { url = new URL(address) } catch { problem.textContent = 'Write the whole address, starting with https:// (or http://127.0.0.1 for a model on this computer).'; return }
      if (url.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(url.hostname)) { problem.textContent = 'The address has to start with https://, so that nobody on the way can read it.'; return }
      Object.assign(door, { kind: 'own', address, model, key }); closeSheet()
    }
    const sheet = openSheet('Which AI may help',
      el('p', { class: 'lead' }, 'The AI has three jobs: it reads your words, it proposes blows, and it looks for one cause that would bring two of them. The engine gives every result, and code writes the letters. Everything else works without it.'),
      el('div', { class: 'choice' }, el('h3', {}, 'Your own model or key'),
        el('p', { class: 'small' }, 'Any service that speaks the common chat format, or a model on this computer (http://127.0.0.1). The key stays in the memory of this page and is gone when you close it.'),
        field('Address', 'doorAddress', { placeholder: 'https://…/v1', value: door.kind === 'own' ? door.address : '', inputmode: 'url' }), field('Model', 'doorModel', { value: door.model }), field('Key', 'doorKey', { type: 'password', value: door.key }), problem,
        el('button', { class: 'plain', onclick: use }, 'Use this one')),
      el('div', { class: 'choice' }, el('h3', {}, 'No AI'), el('p', { class: 'small' }, 'Nothing is sent anywhere.'), el('button', { class: 'plain', onclick: () => { Object.assign(door, { kind: 'none', key: '' }); closeSheet(); document.querySelector('[data-way=form]')?.click() } }, 'Go on without AI')))
    sheet.addEventListener('close', () => done(door), { once: true })
  })
}
