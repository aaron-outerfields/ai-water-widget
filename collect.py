#!/usr/bin/env python3
"""Tally this computer's Claude Code token usage into data/machines/<id>.json.

Reads ~/.claude/projects/**/*.jsonl (Claude Code session transcripts) and keeps
only per-request token counts and timestamps, summed by month. No prompts, file
names, project names, or personal names are written out. The machine id is a
random code stored in ~/.config/ai-water/machine-id.

build.py merges every machine file into data/usage.json.
"""
import collections
import glob
import json
import os
import secrets

HERE = os.path.dirname(os.path.abspath(__file__))
LOG_ROOTS = os.environ.get("AI_WATER_LOG_ROOTS", os.path.expanduser("~/.claude/projects")).split(":")
ID_FILE = os.path.expanduser("~/.config/ai-water/machine-id")
TOKEN_KEYS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")


def machine_id():
    if os.path.exists(ID_FILE):
        return open(ID_FILE).read().strip()
    os.makedirs(os.path.dirname(ID_FILE), exist_ok=True)
    mid = "m-" + secrets.token_hex(4)
    with open(ID_FILE, "w") as fh:
        fh.write(mid + "\n")
    return mid


def scan():
    months = collections.defaultdict(collections.Counter)
    seen = set()
    for root in LOG_ROOTS:
        for path in glob.glob(os.path.join(root, "**", "*.jsonl"), recursive=True):
            try:
                fh = open(path, errors="ignore")
            except OSError:
                continue
            with fh:
                for line in fh:
                    if '"usage"' not in line:
                        continue
                    try:
                        d = json.loads(line)
                    except ValueError:
                        continue
                    msg = d.get("message") or {}
                    usage = msg.get("usage")
                    ts = d.get("timestamp")
                    if not isinstance(usage, dict) or not ts or msg.get("model") == "<synthetic>":
                        continue
                    # One API response can be logged as several lines; count it once.
                    key = (msg.get("id"), d.get("requestId"))
                    if key in seen:
                        continue
                    seen.add(key)
                    c = months[ts[:7]]
                    c["requests"] += 1
                    for k in TOKEN_KEYS:
                        c[k] += usage.get(k) or 0
    return months


def main():
    mid = machine_id()
    months = scan()
    out = {
        "machine": mid,
        "months": {m: dict(months[m]) for m in sorted(months)},
    }
    path = os.path.join(HERE, "data", "machines", mid + ".json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as fh:
        json.dump(out, fh, indent=2, sort_keys=True)
        fh.write("\n")
    print("wrote %s" % path)


if __name__ == "__main__":
    main()
