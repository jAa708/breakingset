# Interpretation notes · v1.4

The decisions in ENGINE_SPEC.md §§8–13 take precedence over earlier rules. The examples below explain how the engine handles the remaining choices.

## Insurance and credit

**Which interruption takes sales first?** Only events past their waiting period qualify. Apply them in order of start day, then by the original zero-based index in the list after expanding targets. Each takes its share of the sales left by earlier interruptions, even when its cover is zero. All other restrictions stay in the base. Cyber interruption cover defaults to premises cover. Equal covers use the original combined calculation to preserve rounding.

**Where does the index come from?** The sampler already emits events in this order. `reverse` carries the original index through every trial and subset, even when it ranks the blows differently. It includes `blow_index` on the exported events when a simultaneous pair appears in reverse index order. For direct calls without a library, supply `event.blow_index` if you have reordered events. An omitted index defaults to the event's position in the input. This rule only changes the allocation of interruption claims.

**In what order do payments enter cash?** Other same-day events follow input order. The ledger books known refunds of cyber charges first, then adds credit and interruption claims as they arise. It adds receipts for each buyer before adding buyers in company order. Near zero, regrouping these payments can change the sign of a balance. See the two rounding examples in [Hand calculations](tests/hand.md).

**What does a missing credit cut size mean?** An omitted event size means 1. For a library row without a size, all three quantiles are 1. An explicit event value of `null` means 0 under S3. Since v1.4 a size above 1 is refused (§13.5).

**How do overlapping credit cuts work?** Each uses the limit in force when it starts, including any temporary limit. The frozen limit is the larger of its target and opening debt that day. Ordinary repayments leave it unchanged. After 60 days the lower of the current limit and the maturing target applies. The company pays only the excess. Simultaneous maturities use the lowest target. Even a zero cut calls any debt already above the limit at maturity.

**How do the old credit cuts compare?** The old generator wrote a random size that had no effect. Seeds 7, 8 and 9 now write 1 to reproduce a full closure. This was the only input adjustment. `tests/legacy.test.ts` compares all result bytes with fingerprints taken before the upgrade. The previous engine was labeled v1.1. The v1.2 search decisions do not affect those daily balances.

**When does the index decide?** As soon as one event of a list brings a `blow_index`, the list is put in order of day, index and place before anything else (§13.4). An event without index takes its place in the list as index. A list without any index runs as it comes, as before v1.4. Two halves of one blow share the index and keep the order in which they come.

## Company, payments and recovery

**What moves forward for stock and advances?** Only the season moves. Demand shocks, monthly sales multipliers, stops and active customers all belong to today. A replacement has the original normalized share times `regain`. With zero stock days, purchases use actual sales. Customers who prepay leave no receivables and ignore delays.

**What if the same customer is lost twice?** Each loss reduces the remaining invoices under §11. The first payroll notice still expires on its original date. Only the latest loss determines when and how much of the original sales and wages return. For simultaneous losses the last input wins. Zero delay allows sales that day. Existing delays also apply to the replacement on the same terms. The company keeps advances already collected. Negative scheduled payments are invalid.

**What if sales return before notice expires?** Payroll stays whole until the deadline. After that, subtract `payroll_share × (1 − current fraction regained)`. Management severance still uses base payroll. Losing a customer adds no separate severance payment.

**What does `keep_going` measure?** It keeps the first failure date and tracks minima, sales and management action to the end. Only this mode adds three fields. `short_days` counts cash below −10⁻⁹. `deepest` is the lower of zero and minimum cash. A negative final balance makes `recovered` null. Otherwise it is 0 if there were no short days, or the day after the last negative balance. The `stress` bands count zero from the failure date under §6. The examples retain actual balances.

**What does `payroll_cut_on` see?** It is called with the day of the reaction and nothing else. The caller keeps the events and the sales of that year. The value it returns is used for the one-off cost of that day and for the wages of every later payday, and comes back as `payroll_cut`. `protect` cannot bound such a year in advance and always runs it.

**What does `limit` hold?** The credit limit after the maturities and before the next day. In the 60 days after a cut it is the frozen limit. After a stop without `keep_going` it is NaN, like cash.

## Sales and identifiers

**Which sales model runs?** The folder had neither `data/sales_model.json` nor its definition. The default follows §5 and B6. A caller can fill the monthly array with `options.salesPath(p,out)`. Return the same values for each path index and let the engine reuse the array. Missing, negative or nonfinite months raise errors. `reverse` uses path 0 when supplied and ones otherwise. The worker accepts a table of monthly rows because messages cannot carry functions.

**How are unknown channels detected?** IDs are unique within each list. Operations with context generate blows only for its channels and reject changes to unknown IDs. Pass `opts.context` to `simulate` or `simulateReference` to check membership. Without a catalog, a direct channel event needs a nonempty ID and a share. The company has no second channel list.

## Searches

**How does `why` count repeated causes?** Each event counts separately for removal and blow counts. Within a cause, each pair of type and target counts once. Equal counts retain the order of first observation. Removal passes continue until no event can be removed.

**What does the `reverse` size limit mean?** For a type unaffected by size or a delay on a prepayment, it is `null`. Otherwise test zero first. Bisect from zero to the bad size if the bad size causes failure. If only the maximum causes failure, bisect from the bad size to the maximum. Keep the upper end after 24 steps. Management action can make the response nonmonotonic, so the search may miss other intervals of failure.

**Which ties survive?** Minima keep the first day. Select the 12 surviving blows with the lowest room, breaking ties by index. For each lethal set, keep the first schedule tied on all V1 criteria. Skip starts outside the horizon and check subsets that fall outside the smaller search grid. `without_blows` is a boolean. `baseline.broke` gives the failure day.

**What can a protection change?** Eligible targets and indices come from the unprotected company. They persist below the thresholds. New buyers or suppliers change cash flows without adding blows. Exposed targets must remain present. A zero rate disables an exposure. Plan charges are paid separately and excluded from both reaction thresholds. Actual changes to opening cash, credit or company expenses affect the underlying amounts.

**How are plans compared?** The first-year budget includes the initial and annual costs. It defaults to the sum of group maxima. One additional surviving path counts as a gain. For equal survival, prefer the cheaper plan, then fewer active groups, then the earliest selected pairs of group and level in input order. For example, [1,0,0,1] precedes [0,1,1,0]. The same ranking applies before pruning candidates. Free gains come first in the greedy stage. Each winning plan can lead to one or two changes up to the full budget, including two downgrades. A target selects the cheapest frontier plan that reaches it or `null`. Only exhaustive enumeration guarantees a global optimum.

## Whole-result exchange

**Which context field is omitted?** The examples rotate through `systems_share`, `premises_share` and `key_person_share` so the library default applies under B2. The channel keeps its ID. Count blows after expanding targets and before drawing a path.

**Where is the frontier?** Seeds 21 and 22 export the nine keys in §11. Each operation keeps its result object, including `protect.frontier`. As in earlier batches, `stress` also includes `blows` and `break_days` for all 200 paths. Examples keep actual balances after failure.

**When is `exact` exported?** The exchange limit is 512 plans. Two levels plus the option to omit each of six protections give (2 + 1)⁶ = 729 plans, so these files omit that key. The function itself supports up to 4,096 plans under §6.
