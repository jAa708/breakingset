// The sentences that the page shows about the reader, by code. {size} and {left} are filled by the page.
export const SAY = {
  offer: 'Let a small model fill in part of it, on this computer', offerSize: 'A small model runs on your own graphics card. It is downloaded once ({size}) and your browser keeps it. Your words are not sent anywhere.',
  goOn: 'Go on with the download ({left} left)', downloading: 'Downloading: {loaded} of {size}', paused: 'Paused. What arrived is kept.', preparing: 'Preparing the graphics card…', ready: 'Ready. From here on, reading makes no request to any site.',
  notKept: 'This browser did not keep the files. They stay while this page is open; if you close it, they are downloaded again.', reading: 'Reading on this computer…', restarted: 'The graphics card had to start again. Reading…', slow: 'This computer needs more time. You can wait, stop and use what has been read, or fill in the form.',
  // the button before anything is there, and the line under it on a narrow screen
  download: 'Download the reader ({size})', wifi: 'It is {size}: use wifi and not mobile data. The form does the same job and downloads nothing.',
  // beside the choice of who buys and who sells. {words} are literal, from the text of the visitor. It is never the choice itself
  sign: { buys: 'You wrote «{words}»: that sounds like somebody who buys from you.', sells: 'You wrote «{words}»: that sounds like somebody you buy from.', none: 'Your words do not say it clearly.', other: 'The small model had it the other way round.' },
  // each figure that no line uses. {was} is a name of WAS
  left: 'It did not know where to put {figure}: «{sentence}».', leftSame: 'It says the same as «{same}», which is used already.', leftWas: 'The small model had put it in {was}, and your words say something else.', leftHint: { customer: '«{words}» sounds like a customer.', supplier: '«{words}» sounds like a supplier.' },
  leftOut: 'There is no box for this one: it is not used.', leftFirst: 'Say first what {name} buys from you.', period: 'A month or a year?', leftCount: { one: '1 figure of your text is not used', many: '{n} figures of your text are not used' },
  short: 'Short texts full of figures go worse than longer ones: read every line.',
  // the words of the plan of the exam for its result (model/EXAM_PLAN.md, second row); the figures come from evidence/reader-exam/browser.json, «without the sector»
  exam: 'It fills in part of the form and makes mistakes (80 right and 2 wrong of every 100 in our exam, without counting your trade, which it asks you). Check every line before going on.',
  examMore: 'In the same exam, 11 of every 100 lines that it wrote do not match what the owner said: about half have the right figure under a name cut in another way, the rest put it in the wrong place.',
  forget: 'Delete the files from this computer', sales: 'Is this the total of everything you sell? The small model sometimes misses it or takes another figure for it.', loan: 'Is this a loan that you pay back?',
  who: 'Does this company buy from you, or do you buy from it?', sector: 'What does your business do? The small model often gets this wrong, so please choose it.',
};
// why it cannot run here, and the way out: the form always works and needs no model
const FORM = ' The form does the same job without any model.';
export const WHY = {
  'no-webgpu': 'This browser cannot use the graphics card. A recent Chrome or Edge on a computer can.' + FORM, 'no-adapter': 'The browser found no graphics card that it can use on this computer.' + FORM, 'no-f16': 'This graphics card lacks a feature that the model needs (half precision).' + FORM,
  'small-gpu': 'The graphics card of this computer is too small for the model.' + FORM, 'small-device': 'Reading here needs about 2 GB of free memory, so it is not offered on phones or on computers with little memory.' + FORM,
  download: 'The download stopped. What arrived is kept, and it goes on from there when you try again.', memory: 'There was not enough memory. Close other tabs and try again, or use the form.', lost: 'The graphics card stopped answering, and starting it again did not help.' + FORM, failed: 'It could not run on this computer.' + FORM,
};
// How good it is, for an owner who is not technical: the figures of the sealed exam, whole form (evidence/reader-exam/browser.json; measure/test_texts.mjs checks them). They go together, beside the button and above what it filled in.
export const OWNER = {
  en: ['We tested it with 60 invented businesses that it had never seen. Of every 10 facts that their owners gave, it got 8 right.', 'About 1 in 7 of the lines it wrote did not match what the owner had said. So it shows your own words beside each line, and nothing is used until you say yes.', 'What it misses most is the total of your sales and your trade: those it asks you.'],
  es: ['La probamos con 60 negocios inventados que nunca había visto. De cada 10 datos que dieron sus dueños, acertó 8.', 'Más o menos 1 de cada 7 líneas que escribió no era lo que el dueño había dicho. Por eso te muestra tus propias palabras al lado de cada línea, y nada se usa hasta que digas que sí.', 'Lo que más se le escapa es el total de tus ventas y a qué te dedicas: eso te lo pregunta.'],
};
// Where a figure that no line uses can go. {name} is the name of a line that is already there
export const PLACES = {
  ask: 'It is…', out: 'leave it out', people: 'how many people work here', sales: 'everything I sell', customer: 'what one customer buys from me', supplier: 'what I buy from one supplier', channel: 'what I sell through one site or shop', loan: 'what I pay back on a loan', aLoan: 'the loan', instead: ', instead of {days}', atOnce: 'at once', aCustomer: 'A customer', aSupplier: 'A supplier', aChannel: 'A place where it sells',
  rent: 'my rent', payroll: 'the wages', owner: 'what I take for myself', other_fixed: 'my other bills', cash: 'the cash that I have', 'line.limit': 'the limit of my credit line', 'small_customers.pays_in': 'when the others pay me', 'small_customers.amount': 'what the small customers buy',
  premises_share: 'the sales that need my premises', systems_share: 'the sales that stop without computers', 'key_person.share': 'the sales that depend on one person', 'customers.N.pays_in': 'when «{name}» pays me', 'suppliers.N.paid_in': 'when I pay «{name}»', 'suppliers.N.replace_in': 'how long it takes to replace «{name}»', 'loans.N.months_left': 'how long is left of «{name}»', 'loans.N.balance': 'what I still owe of «{name}»',
};
/** For {was}: the box where the small model had put a figure. */
export const WAS = { sales: 'your total sales', payroll: 'the wages', rent: 'the rent', other_fixed: 'the other bills', owner: 'what you take for yourself', cash: 'your cash' };
/** The languages of the sealed exam. The words of an owner in another language are read too, and nobody has measured how well. */
export const LANGUAGES = ['English', 'Spanish', 'Portuguese', 'French', 'German', 'Hindi'];
// Beside the reading, the exam in the language of the text: whole form (evidence/reader-exam/grade_browser.txt; measure/test_texts.mjs checks each figure). «hg» is Hindi in Latin letters
const inExam = (language, right, all, texts) => `Your text is in ${language}. In our exam, with ${texts} texts in ${language}, it got ${right} of ${all} facts right: ${Math.round(100 * right / all)} of every 100.${texts < 10 ? ' With so few texts, take it as a rough figure.' : ''}`;
export const EXAM = {
  en: inExam('English', 201, 252, 24), es: inExam('Spanish', 106, 122, 12), pt: inExam('Portuguese', 56, 67, 6), fr: inExam('French', 45, 55, 6), de: inExam('German', 51, 76, 6), hi: inExam('Hindi', 54, 72, 6), hg: inExam('Hindi', 54, 72, 6),
};
// Beside a recorded reading (recorded/print-shop.json). {date} is the date of the recording
export const RECORDED = {
  en: 'Recorded on {date}: what the small model of this page read in the words of an invented print shop. Your computer is not reading anything now.', es: 'Grabado el {date}: lo que el modelo pequeño de esta página leyó en las palabras de una imprenta inventada. Tu computador no está leyendo nada ahora.',
  unused: { en: 'It did not know where to put {figure}: «{context}».', es: 'No supo dónde poner {figure}: «{context}».' },
};
