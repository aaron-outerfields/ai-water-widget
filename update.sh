#!/bin/bash
# Recount this computer's Claude Code usage and push it if it changed.
# Runs every 3 hours via the launchd agent co.outerfields.ai-water (see install.sh).
set -euo pipefail
cd "$(dirname "$0")"
git pull -q --rebase origin main
/usr/bin/env python3 collect.py
MID=$(cat "$HOME/.config/ai-water/machine-id")
F="data/machines/$MID.json"
git add "$F"
if git diff --cached --quiet; then
  echo "$(date) no change"
  exit 0
fi
git commit -q -m "Update usage for $MID"
for i in 1 2 3; do
  git push -q origin main && { echo "$(date) pushed"; exit 0; }
  git pull -q --rebase origin main
done
echo "$(date) push failed" >&2; exit 1
