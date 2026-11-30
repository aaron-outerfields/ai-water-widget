#!/bin/bash
# Recount usage and push fresh numbers to GitHub Pages. Run by launchd every 3 hours.
set -euo pipefail
cd "$(dirname "$0")"
/usr/bin/python3 collect.py
git add data/usage.json
# Only push when a monthly figure changed (not just the timestamp).
if git diff --cached -U0 data/usage.json | grep -E '^[+-] ' | grep -vq 'updated_at'; then
  git commit -q -m "Update usage $(date -u +%Y-%m-%dT%H:%MZ)"
  git push -q origin main
  echo "pushed"
else
  git reset -q data/usage.json
  git checkout -q -- data/usage.json
  echo "no change"
fi
