// Which letter goes with each protection of a plan: [task of the AI side, name on the page]. Apart, because web/tests/record.ts needs it without a page.
const LETTER = {
  credit_line: ['bank_credit_line', 'To the bank, about a credit line'], faster_collection: ['customer_shorter_terms', 'To the customer, about paying sooner'], supplier_terms: ['supplier_longer_terms', 'To the supplier, about more time to pay'],
  second_supplier: ['second_supplier', 'To a second supplier'], credit_insurance: ['insurance_quote', 'To an insurer, about unpaid invoices'], business_interruption: ['insurance_quote', 'To an insurer, about days closed'],
  cyber_cover: ['insurance_quote', 'To an insurer, about a cyberattack'], liability_insurance: ['insurance_quote', 'To an insurer, about claims'], variable_costs: ['landlord_terms', 'To the landlord']
}
/** With an advance on the invoices, the letter goes to who gives it and not to the customer. null: this protection has no letter. */
export const letterOf = i => (i.protection === 'faster_collection' && i.level > 1 ? ['invoice_finance', 'To an invoice finance company'] : LETTER[i.protection] ?? null)
