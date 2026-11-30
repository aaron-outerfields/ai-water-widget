#!/usr/bin/env python3
"""Tally Claude Code token usage from local session logs and estimate water use.

Reads ~/.claude/projects/**/*.jsonl (Claude Code session transcripts), keeps only
the per-request token counts and timestamps, and writes monthly totals to
data/usage.json. No prompts, file names, or project names are written out.

Factors and their sources live in factors.json.
"""
import collections
import datetime as dt
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
LOG_ROOTS = os.environ.get("AI_WATER_LOG_ROOTS", os.path.expanduser("~/.claude/projects")).split(":")
OUT = os.path.join(HERE, "data", "usage.json")

TOKEN_KEYS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")


def load_factors():
    with open(os.path.join(HERE, "factors.json")) as f:
        return json.load(f)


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


def estimate(c, f):
    wh = (
        c["output_tokens"] * f["wh_per_output_token"]
        + (c["input_tokens"] + c["cache_creation_input_tokens"]) * f["wh_per_input_token"]
        + c["cache_read_input_tokens"] * f["wh_per_cached_input_token"]
    )
    liters = wh / 1000.0 * (f["onsite_liters_per_kwh"] + f["offsite_liters_per_kwh"])
    return wh / 1000.0, liters


def main():
    f = load_factors()["factors"]
    months = scan()
    rows = []
    for m in sorted(months):
        c = months[m]
        kwh, liters = estimate(c, f)
        rows.append({
            "month": m,
            "requests": c["requests"],
            "tokens": sum(c[k] for k in TOKEN_KEYS),
            "kwh": round(kwh, 2),
            "liters": round(liters, 1),
        })
    out = {
        "updated_at": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),
        "scope": "Claude Code on the Outerfields studio Mac",
        "months": rows,
        "total_liters": round(sum(r["liters"] for r in rows), 1),
        "total_kwh": round(sum(r["kwh"] for r in rows), 2),
        "liters_per_kwh": f["onsite_liters_per_kwh"] + f["offsite_liters_per_kwh"],
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as fh:
        json.dump(out, fh, indent=2)
        fh.write("\n")
    cur = rows[-1] if rows else None
    print("wrote %s; %s so far: %s L" % (OUT, cur and cur["month"], cur and cur["liters"]))


if __name__ == "__main__":
    sys.exit(main())
