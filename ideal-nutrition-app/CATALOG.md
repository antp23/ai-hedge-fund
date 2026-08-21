# Ideal Nutrition — Full Site Catalog

Structured catalog of every customer-facing function, meal, and detail on
idealnutritionnow.com, captured 2026-08-21. This is the factual basis for the
app's seed data (`src/data/`) and the integration plan (`INTEGRATION.md`).

> Note: the company's site is **idealnutritionnow.com**. The bare domain
> idealnutrition.com belongs to an unrelated Kansas City supplement shop.

## 1. Menu (this week's rotation)

- **44 numbered meals** (01–44), flat **$8.49** each — one-time and
  subscription price identical
- **3 parfaits** at $5.99 (Strawberry, Blueberry, Mango Coconut)
- **5 cold-pressed juices** at $8.49 (Greens, Zest, Amber, Roots, Citrus)
- Gift cards ($50 / $100 / $150)
- Menu **rotates weekly** (`new:MM-DD-YYYY` tags; the current drop is dated
  08-22-2026), with `swap:N` tags mapping subscription meal swaps
- Categories: Traditional (16), Keto (5), Paleo (5), Vegan/Vegetarian (7),
  Breakfast (8), Comfort Cravings (2), Protein by the Oz (1), plus GLP-1,
  Gluten-Free and Non-GMO cross-cutting collections
- Per-meal data captured: description, full ingredients, allergen declaration
  (Eggs/Milk/Wheat/Soy/Sesame/Fish/Shellfish/Tree Nuts), macro icons
  (calories, protein, carbs, fat — extracted from the official label graphics
  for all 52 items), serving size/net weight, and for most items the full
  Nutrition Facts panel (sat fat, cholesterol, sodium, fiber, sugars) plus UPC
- Tag conventions in the Shopify catalog: `label:<category>`, allergens,
  `best-seller`, `new:<date>`, `swap:<n>`, `non-gmo`

## 2. Ordering model

**Two order types** (site's own copy):
- **Weekly Subscription** — "(Free delivery)": unlocks at **12+ meals/week**
  (local delivery or pickup) or **16+ meals/week** (carrier-shipped). No
  per-meal discount — the benefit is free delivery, preferred delivery dates,
  weekly billing. Swap meals or change pickup/delivery day anytime; skip next
  delivery; cancel anytime with a reason ("no contracts"). No pause feature.
  Allergen exclusions and protein preferences per subscription.
- **One-time Order** — "(No minimum order)": same menu, delivery fee charged
  per order (in-store pickup free); per-date capacity limits with
  "almost sold out" (≤15 slots) and sold-out states.

**Order flow:** Select Meals → Review Order → Checkout (custom Vue order app).

**Operational rules found in the order app:**
- Subscription management blackout: **Friday 11 PM – Saturday 6 AM** (weekly
  order processing); week boundary Monday 00:00 ET
- Delivery dates offered ~2+ days out, zone-dependent
- Fulfillment types: local courier delivery (own refrigerated fleet), in-store
  pickup (13 stores with per-store pickup days), carrier shipping (configured,
  test-only today), and tag-gated school/team dropoff programs

## 3. Delivery zones (live API data)

10 zones, 469 deliverable ZIP codes, each with fixed delivery days:

| Zone | Days |
| --- | --- |
| Broward / North Miami-Dade | Mon, Wed, Thu |
| North Broward | Sun, Mon, Wed, Thu |
| Palm Beach County | Sun, Wed |
| Martin County | Mon, Wed, Thu |
| St. Lucie County | Mon, Wed, Thu |
| Miami-Dade | Thu |
| Vero Beach / Sebastian | Wed |
| Vero Beach / Fort Pierce | Thu |
| Extended: Orange, Osceola, Brevard | Wed |
| Extended: Lee, Collier | Wed |

Delivery window 8 AM – 8 PM; chilled insulated bags with gel packs,
refrigerated vans, delivery-complete text notifications. Free for subscribers;
fee per order otherwise.

## 4. Retail locations

**16 open stores** (locator JSON with addresses, phones, coordinates):
Downtown WPB, Palm Beach Gardens, Downtown Boca Raton, Wellington, Stuart,
Tradition Port St. Lucie, East Boynton Beach, Downtown Miami, Downtown Fort
Lauderdale, Miramar, Gainesville, St. Petersburg, Lake Nona, Estero,
Lake Mary, Tampa NoHo.

**Coming soon:** Brandon (Tampa), Oviedo, Ocoee.

Standard hours: Mon–Fri 7 AM–8 PM, Sat 9 AM–6 PM, Sun 9 AM–8 PM. Shelves
restocked 7 days a week; reserved online pickup on per-store weekdays
(Sun/Mon/Wed/Thu pattern from the live availability API).

## 5. Rewards & programs

**Live loyalty program** (retail): 1 point per $2.50 spent; 100 points = 1
free meal; enrollment at store checkout. No third-party loyalty app — POS-side.

**In the catalog but unpublished:** five tier products
(Bronze / Silver / Gold / Platinum / Ideal) — shown in the app as a
"membership preview," a natural launch vehicle for tiers.

**Other programs:**
- Special pricing for first responders, teachers, military, veterans,
  healthcare workers (ID verification via live chat; individual discount codes)
- Ambassador/influencer signup; corporate accounts and wholesale via
  application forms; franchise inquiry form
- Free-delivery subscription benefits (preferred delivery dates, weekly billing)

## 6. FAQs & food safety (39 Q&As captured)

- Meals fresh (never frozen) up to **12 days refrigerated**, printed
  Consume-By date, freezable after
- Microwave-only heating; sauce cups out first; "ideal seal" cracked open
- Packaging: PFAS-free, BPA-free, 100% recyclable, microwave/dishwasher-safe
  trays; new compartmentalized packaging (10 tons of plastic eliminated in 2025)
- USDA- and Florida DBPR-approved temperature-controlled facilities
  (35°F plating room), daily sanitation, refrigerated logistics below 40°F

## 7. Site tech stack (observed)

- Shopify Plus store `ideal-nutrition-now.myshopify.com`; custom theme +
  PageFly; EN/ES locales
- Custom Vue order app (`in-menu.*.js`) with first-party backend:
  `api.idealnutritionnow.com` + `api-v2.idealnutritionnow.com`
  (locations, delivery limits, cart date validation, checkout, subscriptions,
  skip/cancellation requests) and `reports.idealnutritionnow.com` (zip lookups)
- Recharge subscriptions; Klaviyo; Zendesk; GA4 (Analyzify); Shoplift A/B;
  Hulk Form Builder; Consentmo GDPR
- Support: support@idealnutritionnow.com · 888-557-2018 · live chat

## 8. Company

- **Ideal Nutrition LLC**, founded 2016 by **Wolfgang Brunet** (Founder/CEO,
  former South Florida law-enforcement officer); 2026 is the 10-year
  anniversary (anniversary logo currently on-site)
- Growth arc: 900 sq ft kitchen + 4 vehicles (2016) → first retail store WPB
  (2019) → **first franchise location March 2020** → 43,000 sq ft flagship
  kitchen (2022) → Inc. 5000 **#1757** national / #176 FL (2025) → 16 stores,
  28+ refrigerated vehicles, new 45,000+ sq ft distribution center (2026)
- Partnerships: **Miami Heat** (official partner since 2022), **Florida
  Panthers** (official meal-prep company since 2024), **Miami Marlins**
  (2025), Cognizant Classic (since 2021)
- Community: 1,000+ lbs of meals donated weekly to shelters; Little Smiles;
  "Save Lives, Save Money" discounts (military, veterans, first responders,
  teachers, healthcare workers)
- Employees: careers page claims "over 300" in one place and "200 (and
  counting)" in another — inconsistent on their own site
- Juices: **Ideal Juices** line launched 2026, powered by Monday Juicery
  (Miami third-party cold-press supplier)
- **Franchising:** public inquiry form plus a password-gated NDA franchise
  portal at `api-v2.idealnutritionnow.com/franchise`; no public FDD/fee terms
- Brand: green leaf identity with black/brand-yellow (#f7ca00) CTA palette,
  Montserrat + Hanson Bold type

## 9. Data-quality notes

- Macros for meals 34–36 (muffins, pancakes) are **per serving**, not per
  container (e.g. pancakes: 4 servings × 80 cal), matching the label
- The bare domain idealnutrition.com is an unrelated Kansas City site
- Tier products (Bronze→Ideal) exist in the catalog but no public tier program
- The employees figure conflicts on their own careers page (200 vs 300+)
