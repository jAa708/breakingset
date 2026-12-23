// One search for everybody: what the referee of the AI says of an idea, the cell of the triangle after accepting it and the year that is played are the same.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EXAMPLES, example, json, sales, near } from './helpers.ts'
import type { ExtraBlow, Options } from '../src/types.ts'
import { oneSet, runNow } from '../src/run.ts'
import { portFromCore } from '../src/port.ts'
import { oneBlow } from '../src/library.ts'
import { adversary, toExtraBlows } from '../../ai/src/adversary.ts'

const extra = (type: ExtraBlow['type'], size = 1, target: string | null = null, more: Partial<ExtraBlow> = {}): ExtraBlow => ({ id: 'ai_' + type, name: type, sentence: type, type, target, per_year: 0.5, size: { median: size, bad: size, max: size }, duration: { median: 20, bad: 20 }, ...more })

test('one search for everybody: an idea of the AI is judged on the dates of the triangle, and its row plays that very year', async () => {
  const recorded = json('web/recorded.json').examples, replay = (texts: string[]) => { let k = 0; return { id: 'recorded', where: 'this-computer', says: '', async ask() { if (k >= texts.length) throw new Error('nothing more was recorded'); return texts[k++] } } as any }
  let ideas = 0, pairs = 0, broke = 0, screen = 0
  for (const e of EXAMPLES) {
    const known: any = { channels: [], in_place: [], ...e.context }, port = portFromCore(e.company, known, sales), out = await adversary(e.company, known, port, replay(recorded[e.file.replace('.json', '')].adversary), { lang: 'en' }), shown = new Set(out.found.map((f) => f.proposal.id))
    // all that reach the screen, and one more of each company
    for (const f of [...out.found, ...out.judged.filter((v) => !shown.has(v.proposal.id)).slice(0, 1)]) {
      const p = f.proposal, parts = toExtraBlows(p, port.library), blow = oneBlow(parts, p.later, p.fact.text), said = port.judge(parts, p.later), o: Options = { sales, years: 1, extra_blows: [blow] }, r = runNow(e.company, known, { ...o, parts: ['average', 'blows'] }), B = r.blows!, me = r.library.length - 1, what = `${e.file} ${p.id}`
      const playedYear = (events: { blow: number; day: number }[]) => oneSet(e.company, known, o, events), agrees = (v: typeof said.alone, s: ReturnType<typeof playedYear>, who: string) => { assert.equal(v.ran_out ?? -1, s.ran_out, who); assert.equal(v.ran_out_date ?? '', s.ran_out_date, who); assert.ok(near(v.missing, s.hole.deepest), who) }
      ideas++
      assert.equal(said.without.ran_out, r.average!.ran_out, what)
      // alone: the entry of the blow in the list of the page, and that year played
      assert.equal(said.alone.day, B.alone[me].start, what); assert.equal(said.alone.ran_out, B.alone[me].ran_out, what); agrees(said.alone, playedYear([{ blow: me, day: said.alone.day }]), what)
      const own = B.sets.find((s) => s.blows.length === 1 && s.blows[0] === me)
      if (r.average!.ran_out === null && said.alone.ran_out !== null) { assert.ok(own, what); agrees(said.alone, own!, what) }
      // with each blow of the library: the cell, its set and the year that is played
      for (const c of B.pairs.filter((c) => c.a === me || c.b === me)) {
        const other = c.a === me ? c.b : c.a, w = said.with_each.find((v) => v.id === r.library[other].key), who = `${what} with ${r.library[other].key}`
        if (c.state === 'one-is-enough' || c.state === 'impossible') { assert.equal(w, undefined, who); continue }
        pairs++
        assert.ok(w, who); assert.equal(c.state === 'breaks', w!.ran_out !== null, who)
        const row = playedYear([{ blow: me, day: w!.days[0] }, { blow: other, day: w!.days[1] }]); agrees(w!, row, who)
        if (c.set !== null) { broke++; const s = B.sets[c.set]; assert.deepEqual([me, other].map((b) => s.events.find((v) => v.blow === b)!.day), w!.days, who); agrees(w!, s, who); assert.equal(s.text, row.text, who) } else assert.ok(Math.abs(c.lowest! - w!.min_room) <= 1e-6 * Math.max(1, Math.abs(c.lowest!)), who)
      }
      // and what the AI side says on the screen is that same year
      if (!shown.has(p.id) || !f.lethal) continue
      screen++
      assert.equal(f.lethal.broke, f.lethal.with.length ? said.with_each.find((w) => w.id === f.lethal!.with[0].id)?.ran_out : said.alone.ran_out, `${what}: the sentence of the AI`)
    }
  }
  assert.ok(ideas > 10 && pairs > 100 && broke > 10 && screen > 4, `${ideas} ideas, ${pairs} pairs, ${broke} break, ${screen} on the screen`)
})
test('one search for everybody: the referee gives the triangle back for the blows of the library, also with ideas already accepted and edits', () => {
  let cells = 0
  for (const name of ['transport', 'cleaning', 'seller']) {
    const e = example(name), kept: ExtraBlow = extra('demand_fall', 0.2, null, { id: 'ai_kept' }), o: Options = { extra_blows: [kept], edits: { credit_cut: { size_bad: 0.5 } }, regain: { part: 0.5, days: 60 } }, port = portFromCore(e.company, e.context, sales, o), r = runNow(e.company, e.context, { ...o, sales, years: 1, parts: ['blows'] }), i = r.library.findIndex((b) => b.id === 'ai_kept'), said = port.judge(kept)
    assert.equal(said.alone.ran_out, r.blows!.alone[i].ran_out); assert.equal(said.alone.day, r.blows!.alone[i].start)
    for (const c of r.blows!.pairs.filter((v) => v.a === i || v.b === i)) { const w = said.with_each.find((v) => v.id === r.library[c.a === i ? c.b : c.a].key); if (c.state !== 'breaks' && c.state !== 'gets-through') continue; cells++; assert.equal(w!.ran_out, c.set === null ? null : r.blows!.sets[c.set].ran_out, `${name} ${w!.id}`) }
    for (const s of port.singles()) { const j = r.library.findIndex((b) => b.key === s.id), a = r.blows!.alone[j]; assert.deepEqual([s.day, s.ran_out], [a.start, a.ran_out], `${name} ${s.id}`) }
    assert.deepEqual(port.judge(kept, 0, null).with_each, []); assert.deepEqual(port.judge(kept, 0, 'credit_cut').with_each, said.with_each.filter((w) => w.id === 'credit_cut'))
  }
  assert.ok(cells > 30, String(cells))
})
