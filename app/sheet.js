// The one sheet that opens over the page: letters, and the choice of a model.
import { $, el } from './format.js'

export function openSheet(title, ...content) {
  const sheet = $('sheet')
  sheet.replaceChildren(el('div', { class: 'sheetTop' }, el('h2', { id: 'sheetTitle' }, title), el('button', { class: 'plain', onclick: () => sheet.close() }, 'Close')), el('div', { class: 'sheetBody' }, content))
  if (!sheet.open) sheet.showModal()
  return sheet
}
export const closeSheet = () => $('sheet').close()
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close() })
