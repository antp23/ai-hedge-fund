#!/usr/bin/env python3
"""Build the app's seed data from the captured idealnutritionnow.com catalog.

Inputs (data-pipeline/raw/):
  products.json     - Shopify /products.json snapshot (full storefront catalog)
  collections.json  - Shopify /collections.json snapshot
  nutrition.json    - per-handle macros extracted from the product macro-icon
                      images (optional; merged when present)

Output:
  ../src/data/meals.json
  ../src/data/collections.json

Re-run this after re-snapshotting the storefront to pick up the week's menu
rotation. The same transform applies against the live Shopify Storefront API.
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

RAW = Path(__file__).parent / "raw"
OUT = Path(__file__).parent.parent / "src" / "data"

ALLERGEN_TAGS = {
    "dairy": "Dairy",
    "milk": "Milk",
    "eggs": "Eggs",
    "wheat": "Wheat",
    "soy": "Soy",
    "fish": "Fish",
    "shellfish": "Shellfish",
    "tree-nuts": "Tree Nuts",
    "peanuts": "Peanuts",
    "sesame": "Sesame",
}

CATEGORY_LABELS = {
    "traditional": "traditional",
    "keto": "keto",
    "paleo": "paleo",
    "vegan-vegetarian": "vegan-vegetarian",
    "vegan": "vegan-vegetarian",
    "vegetarian": "vegan-vegetarian",
    "breakfast": "breakfast",
    "comfort-cravings": "comfort-cravings",
    "protein-by-the-oz": "protein-by-the-oz",
}


def strip_html(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", "\n", raw or "")
    txt = html.unescape(txt)
    txt = re.sub(r"[ \t]+", " ", txt)
    txt = re.sub(r"\n\s*\n+", "\n", txt)
    return txt.strip()


def parse_body(body_html: str) -> tuple[str, str | None, list[str]]:
    """Split body copy into description, ingredients, and 'Contains' allergens."""
    # Treat each <p>/<li> block as one logical line so inline tags
    # (<strong>Ingredients:</strong> <em>...</em>) stay on a single line.
    blocks = re.split(r"</\s*(?:p|li|div)\s*>", body_html or "", flags=re.I)
    lines = []
    for b in blocks:
        t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", b))).strip()
        if t:
            lines.append(t)

    description_parts: list[str] = []
    ingredients: str | None = None
    contains: list[str] = []

    for ln in lines:
        low = ln.lower()
        if low.startswith("ingredients:") or low.startswith("ingredients "):
            ingredients = re.sub(r"(?i)^ingredients:?\s*", "", ln).strip()
        elif low.startswith("contains:") or low.startswith("contains "):
            raw = re.sub(r"(?i)^contains:?\s*", "", ln)
            contains = [c.strip() for c in re.split(r",|\band\b", raw) if c.strip()]
        elif "🟢" in ln or "✅" in ln:
            continue  # marketing bullets; surfaced via dietTags/badges instead
        else:
            description_parts.append(ln)

    description = " ".join(description_parts).strip()
    return description, ingredients, contains


def categorize(product: dict) -> str | None:
    ptype = product.get("product_type", "")
    if ptype == "Parfaits":
        return "parfaits"
    if ptype == "Beverage":
        return "juices"
    if ptype != "Meals":
        return None
    tags = [t.lower() for t in product.get("tags", [])]
    for tag in tags:
        if tag.startswith("label:"):
            mapped = CATEGORY_LABELS.get(tag.split(":", 1)[1])
            if mapped:
                return mapped
    for tag in tags:
        mapped = CATEGORY_LABELS.get(tag)
        if mapped:
            return mapped
    return "traditional"


def menu_number(title: str) -> str | None:
    m = re.match(r"^(\d{2})\s*-\s*", title)
    return m.group(1) if m else None


def display_title(title: str) -> str:
    return re.sub(r"^\d{2}\s*-\s*", "", title).strip()


def build_meals(products: list[dict], nutrition: dict[str, dict]) -> list[dict]:
    meals = []
    for p in products:
        category = categorize(p)
        if category is None:
            continue
        tags = p.get("tags", [])
        tags_lower = [t.lower() for t in tags]
        description, ingredients, contains = parse_body(p.get("body_html", ""))

        canonical = {
            "egg": "Eggs", "eggs": "Eggs", "milk": "Milk", "dairy": "Milk",
            "wheat": "Wheat", "soy": "Soy", "fish": "Fish",
            "shellfish": "Shellfish", "tree nuts": "Tree Nuts",
            "tree-nuts": "Tree Nuts", "peanuts": "Peanuts", "sesame": "Sesame",
            "coconut": "Coconut", "gluten": "Wheat",
        }
        raw_allergens = {t for t in tags_lower if t in ALLERGEN_TAGS} | {
            re.sub(r"[^a-z ]", "", c.lower()).strip() for c in contains
        }
        canonical.update({"treenuts": "Tree Nuts", "nuts": "Tree Nuts"})
        allergens = sorted(
            {canonical.get(a, a.title()) for a in raw_allergens if a}
        )

        new_as_of = None
        for t in tags_lower:
            m = re.match(r"new:(\d{2})-(\d{2})-(\d{4})", t)
            if m:
                new_as_of = f"{m.group(3)}-{m.group(1)}-{m.group(2)}"

        diet_tags = sorted(
            {
                t
                for t in tags_lower
                if t
                in {"keto", "paleo", "vegan", "vegetarian", "non-gmo", "glp1", "glp-1", "high-protein"}
            }
        )
        title = p["title"].strip()
        gf = "(gf)" in title.lower() or "gluten-free" in tags_lower

        variant = (p.get("variants") or [{}])[0]
        images = [img["src"] for img in p.get("images", [])]
        # Macro-icon and UPC label graphics are catalog metadata, not gallery shots.
        gallery = [
            src
            for src in images
            if not re.search(r"_icons_|upc-a|_upc", src, re.I)
        ]
        n = nutrition.get(p["handle"], {})

        meals.append(
            {
                "id": str(p["id"]),
                "menuNumber": menu_number(title),
                "handle": p["handle"],
                "title": title,
                "displayTitle": display_title(title),
                "description": description,
                "ingredients": ingredients,
                "allergens": allergens,
                "category": category,
                "dietTags": diet_tags,
                "glutenFree": gf,
                "nonGmo": "non-gmo" in tags_lower,
                "bestSeller": "best-seller" in tags_lower,
                "newAsOf": new_as_of,
                "price": float(variant.get("price", 0) or 0),
                "macros": {
                    "calories": n.get("calories"),
                    "proteinG": n.get("protein_g"),
                    "carbsG": n.get("carbs_g"),
                    "fatG": n.get("fat_g"),
                },
                "heroImage": gallery[0] if gallery else (images[0] if images else None),
                "images": gallery or images,
            }
        )

    meals.sort(key=lambda m: (m["menuNumber"] is None, m["menuNumber"] or "", m["title"]))
    return meals


def build_collections(collections: list[dict]) -> list[dict]:
    keep = {
        "traditional": "traditional",
        "keto": "keto",
        "paleo": "paleo",
        "vegan-vegetarian": "vegan-vegetarian",
        "breakfast": "breakfast",
        "comfort-cravings": "comfort-cravings",
        "protein-by-the-oz": "protein-by-the-oz",
        "parfaits": "parfaits",
        "cold-pressed-juices": "juices",
        "gluten-free": None,
        "glp1": None,
        "non-gmo": None,
    }
    # The store's own collection titles have defects (their "keto" collection
    # is literally titled "Traditional"); prefer canonical display titles.
    canonical_titles = {
        "keto": "Keto",
        "glp1": "GLP-1 Friendly",
        "non-gmo": "Non-GMO",
        "gluten-free": "Gluten-Free",
    }
    out = []
    for c in collections:
        if c["handle"] not in keep:
            continue
        out.append(
            {
                "id": str(c["id"]),
                "handle": c["handle"],
                "title": canonical_titles.get(c["handle"], c["title"]),
                "description": strip_html(c.get("body_html") or "")[:400],
                "category": keep[c["handle"]],
            }
        )
    return out


def main() -> None:
    products = json.loads((RAW / "products.json").read_text())["products"]
    collections = json.loads((RAW / "collections.json").read_text())["collections"]
    nutrition_path = RAW / "nutrition.json"
    nutrition = (
        json.loads(nutrition_path.read_text()) if nutrition_path.exists() else {}
    )

    meals = build_meals(products, nutrition)
    colls = build_collections(collections)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "meals.json").write_text(json.dumps(meals, indent=1))
    (OUT / "collections.json").write_text(json.dumps(colls, indent=1))

    with_macros = sum(1 for m in meals if m["macros"]["calories"] is not None)
    print(f"meals: {len(meals)} ({with_macros} with macros) | collections: {len(colls)}")


if __name__ == "__main__":
    main()
