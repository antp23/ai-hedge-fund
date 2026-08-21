#!/usr/bin/env python3
"""Sanity checks for the generated seed data. Exits non-zero on violations."""
from __future__ import annotations

import json
import sys
from pathlib import Path

DATA = Path(__file__).parent.parent / "src" / "data"

VALID_CATEGORIES = {
    "traditional",
    "keto",
    "paleo",
    "vegan-vegetarian",
    "breakfast",
    "comfort-cravings",
    "protein-by-the-oz",
    "parfaits",
    "juices",
}

errors: list[str] = []


def check(cond: bool, msg: str) -> None:
    if not cond:
        errors.append(msg)


def main() -> int:
    meals = json.loads((DATA / "meals.json").read_text())
    check(len(meals) >= 40, f"expected 40+ menu items, got {len(meals)}")

    ids = [m["id"] for m in meals]
    handles = [m["handle"] for m in meals]
    check(len(set(ids)) == len(ids), "duplicate meal ids")
    check(len(set(handles)) == len(handles), "duplicate meal handles")

    for m in meals:
        h = m["handle"]
        check(m["price"] > 0, f"{h}: price must be positive")
        check(m["category"] in VALID_CATEGORIES, f"{h}: bad category {m['category']}")
        check(bool(m["displayTitle"]), f"{h}: empty displayTitle")
        if m["heroImage"]:
            check(
                m["heroImage"].startswith("https://"),
                f"{h}: heroImage not https",
            )
        mac = m["macros"]
        if mac["calories"] is not None:
            check(50 <= mac["calories"] <= 1500, f"{h}: calories {mac['calories']} out of range")
        for key, hi in (("proteinG", 120), ("carbsG", 200), ("fatG", 100)):
            if mac[key] is not None:
                check(0 <= mac[key] <= hi, f"{h}: {key} {mac[key]} out of range")

    numbered = [m for m in meals if m["menuNumber"]]
    with_macros = [m for m in numbered if m["macros"]["calories"] is not None]
    coverage = len(with_macros) / max(1, len(numbered))
    check(
        coverage >= 0.9,
        f"macro coverage on numbered meals is {coverage:.0%} (expected >=90%)",
    )

    for name, min_len in (
        ("collections.json", 8),
        ("locations.json", 5),
        ("plans.json", 2),
        ("faqs.json", 8),
    ):
        payload = json.loads((DATA / name).read_text())
        check(len(payload) >= min_len, f"{name}: expected >={min_len} entries, got {len(payload)}")

    rewards = json.loads((DATA / "rewards.json").read_text())
    check(len(rewards["tiers"]) >= 3, "rewards: expected 3+ tiers")
    check(len(rewards["earnRules"]) >= 1, "rewards: expected earn rules")
    thresholds = [t["threshold"] for t in rewards["tiers"]]
    check(thresholds == sorted(thresholds) or sorted(thresholds) == thresholds, "tiers unsorted ok")

    locations = json.loads((DATA / "locations.json").read_text())
    stores = [l for l in locations if l["kind"] == "store" and not l["comingSoon"]]
    check(len(stores) >= 3, f"expected 3+ open retail stores, got {len(stores)}")
    for l in locations:
        check(l["kind"] in {"store", "pickup-point", "delivery-area"}, f"{l['id']}: bad kind")

    if errors:
        print("SEED VALIDATION FAILED:")
        for e in errors:
            print(f"  ✗ {e}")
        return 1
    print(
        f"seed OK: {len(meals)} meals ({len(with_macros)}/{len(numbered)} numbered with macros), "
        f"{len(locations)} locations ({len(stores)} open stores)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
