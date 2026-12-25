// The kinds of pair for which a cause can be written beforehand, by trade: two blows on roles (one large customer, another one, the main supplier…), and not on anybody.
// They are the ones that the engine really found in companies of each trade made by program, without the blows that need no cause of the trade (a cyberattack, a person who is missing).
import type { EventType } from './engine-port.ts';

export type Role = 'C1' | 'C2' | 'S1' | 'S2' | 'CH1' | null;
export interface Kind { key: string; blows: [{ type: EventType; target: Role }, { type: EventType; target: Role }] }
const kind = (a: EventType, ra: Role, b: EventType, rb: Role): Kind => ({ key: `${a}${ra ? ':' + ra : ''}+${b}${rb ? ':' + rb : ''}`, blows: [{ type: a, target: ra }, { type: b, target: rb }] });
const ANY = [
  kind('customer_lost', 'C1', 'customer_lost', 'C2'), kind('customer_lost', 'C1', 'customer_late', 'C2'), kind('customer_late', 'C1', 'credit_cut', null), kind('customer_lost', 'C1', 'demand_fall', null), kind('customer_late', 'C1', 'demand_fall', null),
  kind('customer_lost', 'C1', 'supplier_fails', 'S1'), kind('customer_late', 'C1', 'supplier_fails', 'S1'), kind('supplier_fails', 'S1', 'demand_fall', null), kind('supplier_fails', 'S1', 'input_price', 'S1'), kind('supplier_fails', 'S1', 'supplier_fails', 'S2'),
  kind('lawsuit', null, 'demand_fall', null), kind('lawsuit', null, 'customer_lost', 'C1'), kind('lawsuit', null, 'supplier_fails', 'S1'), kind('staff_cost', null, 'demand_fall', null), kind('input_price', 'S1', 'customer_lost', 'C1'),
];
const PREMISES = [kind('premises_stop', null, 'supplier_fails', 'S1'), kind('premises_stop', null, 'customer_lost', 'C1')], CHANNEL = [kind('channel_closed', 'CH1', 'customer_lost', 'C1'), kind('channel_closed', 'CH1', 'supplier_fails', 'S1')];
const WITH_PREMISES = ['food', 'retail', 'manufacturing', 'health services', 'education', 'tourism', 'farming', 'repairs', 'transport'], WITH_CHANNEL = ['food', 'retail', 'software', 'tourism'];
export const firstKindsOf = (trade: string): Kind[] => [...ANY, ...(WITH_PREMISES.includes(trade) ? PREMISES : []), ...(WITH_CHANNEL.includes(trade) ? CHANNEL : [])];
/** Asked in a second question: the bank that lends on the invoices of a company lends less when there are fewer of them (the fourth exception of adversary.ts). */
export const BANK = [kind('customer_lost', 'C1', 'credit_cut', null), kind('demand_fall', null, 'credit_cut', null), kind('supplier_fails', 'S1', 'credit_cut', null), kind('premises_stop', null, 'credit_cut', null), kind('channel_closed', 'CH1', 'credit_cut', null)];
export const kindsOf = (trade: string): Kind[] => [...firstKindsOf(trade), ...BANK.filter((k) => (k.blows[0].type !== 'premises_stop' || WITH_PREMISES.includes(trade)) && (k.blows[0].type !== 'channel_closed' || WITH_CHANNEL.includes(trade)))];
