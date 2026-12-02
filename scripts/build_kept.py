#!/usr/bin/env python3
"""Which county and town pages the site keeps (client request, Nov 2026).

Rule: a county keeps its page when it has at least MIN_COUNTY_KIDS children
(Census ACS under-18). A town keeps its page when its county is kept and the
town has at least MIN_TOWN_POP people. Everything else is served (the team
covers both states) but has no page: its old URL 301s to the county or state
page (src/middleware.ts) and its name appears as plain text on the county
and city pages.

Writes src/data/kept.json. Re-run after changing a threshold:
    python3 scripts/build_kept.py
"""
import json
from pathlib import Path

MIN_COUNTY_KIDS = 5000
MIN_TOWN_POP = 2500

root = Path(__file__).resolve().parent.parent / "src" / "data"
local = json.loads((root / "local.json").read_text())
towns = json.loads((root / "towns.json").read_text())

out = {}
for state, data in local.items():
    kept, gone_counties, gone_towns = {}, [], {}
    for slug, c in sorted(data["counties"].items()):
        kids = (c.get("stats") or {}).get("under18", 0)
        if kids >= MIN_COUNTY_KIDS:
            kept[slug] = []
            gone_towns[slug] = []
        else:
            gone_counties.append(slug)
    for t in towns[state]["towns"]:
        if t["county"] not in kept:
            continue
        (kept if t["pop"] >= MIN_TOWN_POP else gone_towns)[t["county"]].append(t["slug"])
    out[state] = {
        "counties": kept,
        "goneCounties": gone_counties,
        "goneTowns": {k: v for k, v in gone_towns.items() if v},
    }
    print(state, "counties kept", len(kept), "removed", len(gone_counties),
          "| towns kept", sum(map(len, kept.values())),
          "folded into county page", sum(map(len, gone_towns.values())))

(root / "kept.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
