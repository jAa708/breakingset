#!/usr/bin/env bash
# Copies the code and data that decide a result to a folder of the workshop:  bash freeze.sh <folder>
set -e
root="$(cd "$(dirname "$0")/../../.." && pwd)"; to="$1"; rm -rf "$to"; mkdir -p "$to/engine" "$to/core" "$to/data/sales"
cp -r "$root/engine/src" "$to/engine/src"; cp -r "$root/core/src" "$to/core/src"
cp "$root"/data/{blows,protections,sectors}.json "$to/data/"; cp "$root"/data/sales/{library,sectors}.json "$to/data/sales/"
