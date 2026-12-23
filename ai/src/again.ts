// The second look of the reader as data. The frozen reader writes it as a message; the hosted door takes that message apart, and the
// hosted function writes it again from the pieces, after checking each one.

/** What the second look is about, piece by piece: no free text travels (finding H12). */
export interface Again {
  first: object;             // the checked reading
  broken?: true;             // the first answer was not JSON
  refused: { path: string; reason: DoubtCode; quote?: string }[];
  unused: { text: string; cell?: string; context: string }[];
}
/** The words that the frozen reader uses for each reason; a test compares both. */
const DOUBTS = {
  'quote-not-found': 'the quote is not written like that in the text', 'no-number-in-quote': 'there is no figure in the quote', 'number-differs': 'the figure in the quote is another one', 'wrong-kind': 'the figure in the quote measures something else',
  'counts-people': 'that figure counts people', 'name-not-found': 'the name is not in the text', 'no-quote': 'it has no quote', 'not-said': 'the text does not say it', 'bad-shape': 'bad-shape',
} as const;
export type DoubtCode = keyof typeof DOUBTS;
export const DOUBT_CODES = Object.keys(DOUBTS) as DoubtCode[];
const BROKEN = 'The first answer was not valid JSON. Give the whole reading again.';

export function writeAgain(a: Again): string {
  const lines = a.broken ? [BROKEN] : [
    ...(a.refused.length > 0 ? ['Refused fields:', ...a.refused.map((r) => `- ${r.path}: ${DOUBTS[r.reason]}${r.quote !== undefined ? `. Quote given: ${JSON.stringify(r.quote)}` : ''}`)] : []),
    ...(a.unused.length > 0 ? ['Unused figures:', ...a.unused.map((u) => `- ${JSON.stringify(u.text)}${u.cell ? ` (cell ${u.cell})` : ''} in ${JSON.stringify(u.context)}`)] : []),
  ];
  return `First reading:\n${JSON.stringify(a.first)}\n\n${lines.join('\n')}`;
}
/** The message of the frozen reader, taken apart. null when it is not one of its own. */
export function readAgain(message: string): Again | null {
  const m = /^First reading:\n(\{.*\})\n\n([\s\S]+)$/.exec(message);
  if (!m) return null;
  try {
    const a: Again = { first: JSON.parse(m[1]), refused: [], unused: [] };
    if (m[2] === BROKEN) return { ...a, broken: true };
    let part = '';
    for (const line of m[2].split('\n')) {
      if (line === 'Refused fields:' || line === 'Unused figures:') { part = line; continue; }
      if (part === 'Refused fields:') {
        const r = /^- ([\w.]+): (.*?)(?:\. Quote given: (".*"))?$/.exec(line), code = DOUBT_CODES.find((c) => DOUBTS[c] === r?.[2]);
        if (!r || !code) return null;
        a.refused.push({ path: r[1], reason: code, ...(r[3] ? { quote: JSON.parse(r[3]) as string } : {}) });
      } else if (part === 'Unused figures:') {
        const u = /^- ("(?:[^"\\]|\\.)*")(?: \(cell ([A-Z]{1,3}\d{1,5})\))? in (".*")$/.exec(line);
        if (!u) return null;
        a.unused.push({ text: JSON.parse(u[1]) as string, ...(u[2] ? { cell: u[2] } : {}), context: JSON.parse(u[3]) as string });
      } else return null;
    }
    return a;
  } catch { return null; }
}
