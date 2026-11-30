#!/bin/bash
# One-time setup for a teammate's Mac. Counts that Mac's Claude Code usage toward the
# Outerfields AI water widget, refreshed every 3 hours. Only monthly token totals leave
# the computer. Needs: GitHub CLI logged in with push access to aaron-outerfields/ai-water-widget.
set -euo pipefail
REPO=aaron-outerfields/ai-water-widget
DIR="${1:-$HOME/ai-water-widget}"
LABEL=co.outerfields.ai-water
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"

command -v git >/dev/null || { echo "git is missing. Run: xcode-select --install"; exit 1; }
command -v python3 >/dev/null || { echo "python3 is missing. Run: xcode-select --install"; exit 1; }
command -v gh >/dev/null || { echo "GitHub CLI is missing. Run: brew install gh"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Log in first: gh auth login"; exit 1; }
gh auth setup-git >/dev/null 2>&1 || true
[ -d "$HOME/.claude/projects" ] || echo "Note: no Claude Code logs found yet in ~/.claude/projects."

if [ ! -d "$DIR/.git" ]; then gh repo clone "$REPO" "$DIR" -- -q; fi
mkdir -p "$DIR/logs" "$HOME/Library/LaunchAgents"

cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$DIR/update.sh</string></array>
  <key>StartInterval</key><integer>10800</integer>
  <key>RunAtLoad</key><true/>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
  <key>StandardOutPath</key><string>$DIR/logs/update.log</string>
  <key>StandardErrorPath</key><string>$DIR/logs/update.log</string>
</dict>
</plist>
PL

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
launchctl kickstart -k "gui/$(id -u)/$LABEL"
echo "Installed. First run started; check $DIR/logs/update.log in a minute."
