"""Command line of the second engine.

  python -X utf8 cli.py case.json                {company, events, sales_path?, H?, opts?}  -> daily cash
  python -X utf8 cli.py --compare FILE           one company, one future: cases written by the other engine
  python -X utf8 cli.py --compare-stress FILE    many paths, why, reverse, protect and exact of the other engine
      --every-plan    checks its protections against all the plans, not against a search (slow)
      --whole-cuts    for files of version 1.2 or before, where the size of a credit cut did nothing
  python -X utf8 cli.py --bad-inputs FILE        companies that both engines have to refuse
  python -X utf8 cli.py --good-inputs FILE       companies that both have to accept

against.py makes new companies, runs them in the other engine and compares. The exact shape of the files is at the top of
engine_check/compare.py. Exit code 0 = everything matches.
"""
import argparse
import sys

from engine_check.compare import compare, compare_inputs, compare_stress, load, options, path_of
from engine_check.simulate import simulate
from engine_check.stress import ones


def show(path):
    case = load(path)[0]
    H, opts = options(case)
    r = simulate(case["company"], case.get("events") or [], path_of(case) or ones(H), H, opts)
    print("day\tcash\tdrawn\tlimit")
    for day in range(r["last_day"] + 1):
        print(f"{day}\t{r['cash'][day]:.6f}\t{r['drawn'][day]:.6f}\t{r['limit'][day]:.6f}")
    print(f"# broke: {r['broke']}  reacted: {r['reacted']}  payroll_cut: {r['payroll_cut']}  "
          f"min_cash: {r['min_cash']:.6f} on day {r['min_cash_day']}  "
          f"min_room: {r['min_room']:.6f} on day {r['min_room_day']}  sales_total: {r['sales_total']:.6f}"
          + (f"  short_days: {r['short_days']}  deepest: {r['deepest']:.6f}  recovered: {r['recovered']}"
             if "short_days" in r else ""))
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("case", nargs="?", help="JSON with one company and its events")
    parser.add_argument("--compare", metavar="FILE", help="cases of the other engine")
    parser.add_argument("--compare-stress", metavar="FILE", help="paths, why and reverse of the other engine")
    parser.add_argument("--every-plan", action="store_true", help="measures all the plans of protections")
    parser.add_argument("--whole-cuts", action="store_true", help="the size of a credit cut counts as 1")
    parser.add_argument("--bad-inputs", metavar="FILE", help="inputs that have to be refused")
    parser.add_argument("--good-inputs", metavar="FILE", help="inputs that have to be accepted")
    args = parser.parse_args(argv)
    if args.bad_inputs or args.good_inputs:
        return max(compare_inputs(file, refused)
                   for file, refused in ((args.bad_inputs, True), (args.good_inputs, False)) if file)
    if args.compare:
        return compare(args.compare, old_cuts=args.whole_cuts)
    if args.compare_stress:
        return compare_stress(args.compare_stress, old_cuts=args.whole_cuts, search=not args.every_plan)
    if not args.case:
        parser.error("give a case, --compare FILE or --compare-stress FILE")
    return show(args.case)


if __name__ == "__main__":
    sys.exit(main())
