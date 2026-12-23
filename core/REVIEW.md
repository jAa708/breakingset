# The blind review of version 1: what was core's

A reader of another family of models read the code of version 1 and left 55 findings with their reproductions. These are the ones of `core/`. «There» = the same fault was still in version 2 when the review arrived; «gone» = the
redesign had already removed it, and the test proves it. Tests: `core/tests/version2.test.ts` unless another file is named.

| Id | In version 2 | What was done | Test |
|---|---|---|---|
| M01 | There. The search of plans skipped pairs looking only at the ends of months | The short cut now adds up day by day, and only serves to look for plans. What is published (triangle, marks, every plan shown) is searched whole, with the same rule, days and sizes; a mark that the whole search does not confirm is not shown | M01 and M23 |
| M02 | Gone: the engine 1.3 pays on the invoices that are really unpaid | - | M02, M07, M08; `engine.test.ts` |
| M06 | Same method. With exchanges tried on 49 companies (six examples with four levels of cash, 25 random ones) no cheaper mark appeared | One part changed for another is tried in every round, and the words say «the least money we found», never «the cheapest» | M06, M20, M21, M22 |
| M07 | Gone: two covers in the engine 1.3 | - | M02, M07, M08 |
| M08 | There | What goes back is what the customer owed at its real term less what the settlement already takes away: in all, what it owed | M02, M07, M08 |
| M09 | There | No sales is not a company to simulate: it stops with a sentence. A result that is not a number stops too | M09, M11, H14; `core.test.ts` |
| M11 (core) | There | An empty currency stops with a sentence. A currency without an exchange rate prices nothing: those protections are left out and say why | M09, M11, H14 |
| M15 | There | DISCOUNT and DISCOUNT_DAYS only with the discount; ADVANCE, ADVANCE_DAYS and RECOURSE only with invoice finance; the terms asked of a supplier, those of the plan | `round2.test.ts`, 4 |
| M20 | There | The plans close to the frontier are counted too, before choosing. The words speak of the plans compared | M06, M20, M21, M22 |
| M21 | There (`plans` mixed steps and marks) | `plans.slider`: more money, more years, always. The marks are apart and may give fewer years: neither counts on the bank | M06, M20, M21, M22; `core.test.ts` |
| M22 | There | Two counts: `got_through` is what the simulation gives with the whole plan; `credited` leaves out years saved by a protection that has nothing to do with them, and only the search uses it. Both equal running the 2,500 years one by one | `core.test.ts`, «a plan is run on every year» |
| M23 | There | `blows.how` says sizes, days and sets tried, and the words say «we found no set» and «in every pair we tried» | M01 and M23 |
| M24 | There | One count of pairs for the triangle, the first step and the plans: the cells that end without cash, the two together. `pairs_new` lists the ones that a plan adds | M24 and M25 |
| M25 | There | `changed` holds every year that ends otherwise, also when cash runs out on another day | M24 and M25 |
| M26 | There (unpaid invoices after a delay, a payment of an insurer that owes nothing, savings and bills worked out apart) | The story asks the settlement: what is owed that day with the delays that there are, the bills of that month with its rises and interest, the savings that are applied. A payment of zero is not told | M26 and R03 |
| M27 | Gone: the rate said and the rate applied are the same variable | - | A8 |
| M28 | Gone: no reserve is borrowed and none yields anything. `price_next` is the second year | - | A7; M28, H01, H02, H03 |
| M29 | Gone: the page's worker uses `portFromCore` | Every blow of the library on day 0, in the six examples, gives the same day in the port and in the page | `round2.test.ts`, 3 |
| H01 | There | The best level of each protection is run on the years that ran out, and whole when it is near the limit; `estimated` marks the others | M28, H01, H02, H03 |
| H02 | Gone: the bills of a day count the payments left | - | M28, H01, H02, H03 |
| H03 | There | The new small customers pay like the small ones there are | M28, H01, H02, H03 |
| H04 | There | A trait that cannot be worked out takes the usual value, and the note says how many months are missing | H04 and H05 |
| H05 | There | Three months in a row, each one under 80% | H04 and H05 |
| H14 | There | An amount over 10^15 stops with a sentence | M09, M11, H14 |
| R02 | There | Thresholds are rounded to the side that breaks, and the printed figure is tried again; if it does not break, it is not printed | R02 and R04 |
| R03 | There | «The currency falls and all it buys costs 30% more» | M26 and R03 |
| R04 | There, a matter of convention | Said in the contract: the first day by which half of those years had run out | R02 and R04 |

**Found on the way, with nobody's help but the tests:** the engine writes every year on the same arrays, so a year could be read after another one had been written over it. Fixed in `settle`, and said in the contract of `run`.
