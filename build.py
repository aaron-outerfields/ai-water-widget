#!/usr/bin/env python3
"""Merge data/machines/*.json with factors.json into data/usage.json (what the widget reads).

Runs in the GitHub Pages deploy workflow on every push, and locally for previews.
"""
import collections
import datetime as dt
import glob
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
TOKEN_KEYS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")


def main():
    f = json.load(open(os.path.join(HERE, "factors.json")))["factors"]
    l_per_kwh = f["onsite_liters_per_kwh"] + f["offsite_liters_per_kwh"]
    months = collections.defaultdict(collections.Counter)
    machines = sorted(glob.glob(os.path.join(HERE, "data", "machines", "*.json")))
    for path in machines:
        for m, c in json.load(open(path))["months"].items():
            months[m].update(c)

    rows = []
    for m in sorted(months):
        c = months[m]
        wh = (
            c["output_tokens"] * f["wh_per_output_token"]
            + (c["input_tokens"] + c["cache_creation_input_tokens"]) * f["wh_per_input_token"]
            + c["cache_read_input_tokens"] * f["wh_per_cached_input_token"]
        )
        rows.append({
            "month": m,
            "requests": c["requests"],
            "tokens": sum(c[k] for k in TOKEN_KEYS),
            "kwh": round(wh / 1000.0, 2),
            "liters": round(wh / 1000.0 * l_per_kwh, 1),
        })

    n = len(machines)
    out = {
        "updated_at": dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat(),
        "scope": "Claude Code across the Outerfields team (%d %s)" % (n, "computer" if n == 1 else "computers"),
        "machines": n,
        "months": rows,
        "total_liters": round(sum(r["liters"] for r in rows), 1),
        "total_kwh": round(sum(r["kwh"] for r in rows), 2),
        "liters_per_kwh": l_per_kwh,
    }
    path = os.path.join(HERE, "data", "usage.json")
    with open(path, "w") as fh:
        json.dump(out, fh, indent=2)
        fh.write("\n")
    print("wrote %s from %d machine file(s)" % (path, n))


if __name__ == "__main__":
    main()
