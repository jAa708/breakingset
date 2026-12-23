// The engine that judges the questions and the proposals is the one of the page: core's own port, with the same context, the same sales
// and the same rules. There is no second way of running a blow here: a copy of the rules once gave another answer (finding M29).

import type { Company, CompanyContext, EnginePort, EventType } from './engine-port.ts';

export const NAMES: Record<EventType, string> = {
  customer_lost: 'a customer stops buying', customer_late: 'a customer pays late', demand_fall: 'sales fall', supplier_fails: 'a supplier stops delivering', input_price: 'an input gets dearer', cyberattack: 'the computers are attacked',
  key_person: 'a key person leaves', credit_cut: 'the bank cuts the credit line', rates_up: 'interest rates go up', premises_stop: 'the premises cannot be used', lawsuit: 'a claim has to be paid', channel_closed: 'a sales channel closes',
  staff_cost: 'wages go up', currency: 'a weaker currency makes purchases dearer',
};

export interface CoreModule { portFromCore(company: Company, context: CompanyContext, sales?: any, options?: any): EnginePort }

/** `core.portFromCore` under the name the page already uses. The second argument (the bare engine) is not used any more. */
export function engineFromCore(core: CoreModule, _engine: unknown, company: Company, context: CompanyContext, options: { sales?: unknown } & Record<string, unknown> = {}): EnginePort {
  const { sales, ...rest } = options;
  return core.portFromCore(company, context, sales, rest);
}
