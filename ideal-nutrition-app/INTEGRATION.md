# Production Integration Plan

The MVP runs on a local mock backend seeded from the live site catalog. This
document maps each mock capability to its production implementation against
Ideal Nutrition's existing stack, so the demo → production path is concrete.

## Current site stack (observed 2026-08-21)

- **Platform:** Shopify (`nutrition-now.myshopify.com`), custom theme, Shop Pay
  enabled, subscriptions supported at checkout (`supportsSubscriptions: true`)
- **Storefront:** English + Spanish (`/es/`) locales
- **Loyalty:** five membership tiers (Bronze, Silver, Gold, Platinum, Ideal)
  modeled as Shopify "Loyalty" products; rewards pages at `/pages/rewards`
- **Subscriptions:** "Ideal Nutrition Subscription" products (dynamic bundle +
  $500 fixed bundle) on the storefront
- The full app inventory detected on the site is listed in `CATALOG.md`.

## Mapping mock → production

| App capability (mock today) | Production implementation |
| --- | --- |
| `getMeals` / `getCollections` | Shopify Storefront API (GraphQL) `products` / `collections`; the tag conventions already in use (`label:*`, allergens, `new:MM-DD-YYYY`, `best-seller`, `swap:N`) drive the same filters — the seed pipeline's transform is the spec |
| Macro data | Move macros from label images into Shopify **metafields** (one-time backfill; our vision-extracted `nutrition.json` is the starting dataset) so the app and site render them natively |
| Cart + one-time checkout | Storefront API Cart + Shopify Checkout Sheet Kit (native Apple Pay / Google Pay); customer auth via Shopify Customer Account API |
| Subscription box | The store's subscription app's API (create/update/pause/skip/swap); cutoffs enforced server-side |
| Pickup slots | Shopify local pickup availability per location + a lightweight slot service (Shopify only models pickup availability, not time windows) |
| Delivery ZIP check | The site's existing zip/zone data (captured in `src/data/zones.json`) exposed via an app-proxy endpoint, kept authoritative on the store |
| Rewards balance/tiers/redemption | The store's loyalty app API; redemptions become discount codes applied to the cart |
| Push notifications | Expo Push (APNs + FCM): order webhooks (`orders/fulfilled`, pickup-ready), weekly menu-drop broadcast, subscription cutoff reminders; deep links already wired (`href` on every notification) |
| Order tracking timeline | Shopify order + fulfillment webhooks feeding the same `OrderStatus` model |

## Sequence

1. **Week 1 — read-only:** Storefront API client behind `ApiClient`
   (menu, collections, locations); app ships browsing against live data.
2. **Week 2 — commerce:** cart + native checkout; customer accounts; order
   history via Customer Account API.
3. **Week 3 — subscriptions + loyalty:** wire the store's subscription and
   loyalty apps; macro metafield backfill.
4. **Week 4 — notifications + polish:** webhook-driven push, pickup slot
   service, App Store / Play submission.

The UI never changes during this sequence — every screen already consumes the
`ApiClient` interface only.
