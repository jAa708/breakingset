#!/usr/bin/env bash
# Second run (SECOND_RUN.md): code frozen from the commits, the same companies as the first run, and what has to be true before running.
#   bash prepare_second.sh <workshop of the first run> <workshop of the second> <commit of core and data> <commit of engine> [<file of the plan>]
set -e
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../../.." && pwd)"; one="$1"; two="$2"
[ -e "$two" ] && { echo "$two already exists"; exit 1; }
mkdir -p "$two/frozen_test"; cp "$one"/{companies_fit.ndjson,companies_test.ndjson,notes.parquet} "$two/"
git -C "$root" archive "$3" core/src data | tar -x -C "$two/frozen_test"; git -C "$root" archive "$4" engine/src | tar -x -C "$two/frozen_test"; cp -r "$two/frozen_test" "$two/frozen_fit"
say() { git -C "$root" log -1 --format="$1 (commit of %ad)" --date=format:'%d-%b-%Y %H:%M' "$2"; }
printf '{"core": "%s", "engine": "%s", "plan": "%s"}\n' "$(say "core $(git -C "$root" rev-parse --short "$3^{commit}")" "$3")" "$(say "engine $(git -C "$root" rev-parse --short "$4^{commit}")" "$4")" "${5:-SECOND_RUN.md}, $(git -C "$root" log -1 --format='commit of %ad' --date=format:'%d-%b-%Y %H:%M' -- "evidence/real-engine/${5:-SECOND_RUN.md}"), over the plan of the first run (REGISTRO.md)" > "$two/code.json"
cat "$two/code.json"
python -X utf8 -B "$here/seal.py" "$two" check
cd "$here"; STRESS_ROOT="$two/frozen_test" python -X utf8 -B -m unittest test_translate test_report; STRESS_ROOT="$two/frozen_test" node same_as_page.ts "$two/companies_fit.ndjson" 24
