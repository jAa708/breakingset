// What the AI needs from the engine, and nothing else. The real engine is plugged in with an adapter
// (see engine-adapter.ts); tests plug in a tiny fake.

/** What the library of blows needs to know and the Company does not hold: the same names as Context in core/src/types.ts.
 *  A missing share takes the library's typical value. */

export const EVENT_TYPES = [
  'customer_lost', 'customer_late', 'demand_fall', 'supplier_fails', 'input_price', 'cyberattack', 'key_person', 'credit_cut', 'rates_up',
  'premises_stop', 'lawsuit', 'channel_closed', 'staff_cost', 'currency',
]         ;

/** One entry of data/blows.json as this library needs it. */

/** A blow of the library already aimed at this company, at its bad size and duration. */

/** Room = cash plus what is left of the credit line, at its lowest day. */

/** A blow of the AI as core takes it in `extra_blows`: the form in which it is judged and in which it is accepted. */

/** Its worst year, found by the search of the page: the day on which it starts, the day on which cash runs out or null, and the room on the lowest day. */
                                                                                                                                  // missing: what is short on its worst day

/** What the list of protections has against a proposal, looking for its worst dates again with the measure in place. The cheapest one that gets the company
 *  through, or, when none is enough alone, the one that leaves the smallest hole (`got_through` false). */

