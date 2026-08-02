#!/usr/bin/env python3
"""Build the slim weekly CSV used by the narrative viz."""

import csv
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = Path.home() / "CS416" / "covid_confirmed_long.csv"
OUT = ROOT / "data" / "covid_story.csv"

KEEP = {
    "US",
    "India",
    "Brazil",
    "France",
    "Germany",
    "United Kingdom",
    "Italy",
    "Spain",
    "Japan",
    "Korea, South",
}


def main():
    if not SRC.exists():
        raise SystemExit(f"Missing source CSV: {SRC}")

    by_c = defaultdict(dict)
    with SRC.open() as f:
        for row in csv.DictReader(f):
            c = row["Country"]
            d = row["Date"]
            v = float(row["Confirmed"])
            if c in KEEP:
                by_c[c][d] = v
            by_c["World"][d] = by_c["World"].get(d, 0.0) + v

    all_dates = sorted(by_c["World"])
    sampled = all_dates[::7]
    if all_dates[-1] not in sampled:
        sampled.append(all_dates[-1])

    rows_out = []
    for c in ["World"] + sorted(KEEP):
        series = by_c[c]
        prev = 0.0
        for d in sampled:
            cum = series.get(d)
            if cum is None:
                cum = prev
                for dd in reversed(all_dates):
                    if dd <= d and dd in series:
                        cum = series[dd]
                        break
            new = max(0.0, cum - prev)
            rows_out.append(
                {
                    "country": c,
                    "date": d,
                    "confirmed": int(cum),
                    "new_cases": int(new),
                }
            )
            prev = cum

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["country", "date", "confirmed", "new_cases"])
        w.writeheader()
        w.writerows(rows_out)

    print(f"wrote {OUT} ({len(rows_out)} rows, {OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
