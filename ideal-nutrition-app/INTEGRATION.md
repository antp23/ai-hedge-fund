# Production Integration Plan

The MVP runs on a local mock backend seeded from the live site catalog. This
document maps each mock capability to its production implementation against
Ideal Nutrition's existing stack, so the demo → production path is concrete.

## Current site stack (observed 2026-08-21)

- **Platform:** Shopify (`ideal-nutrition-now.myshopify.com`), custom theme +
  PageFly landing pages, Shop Pay enabled, English + Spanish (`/es/`) locales
- **Order app:** custom Vue application (`in-menu.*.js`) driving the whole
  Select Meals → Review → Checkout flow
- **Their own backend already exists** — the order app talks to
  `api.idealnutritionnow.com` (locations, delivery-limits, validate-cart-dates,
  checkout, subscriptions, orders) and `api-v2.idealnutritionnow.com`
  (skip-request, cancellation-request). This is the single most important
  integration fact: the mobile app can consume the same first-party API the
  website already uses, which shortens the integration dramatically.
- **Subscriptions:** Recharge (`/tools/recurring/login`, customer/recharge API),
  weekly interval selling plans on every product
- **Marketing/CRM:** Klaviyo; **Support:** Zendesk widget + live chat;
  **Analytics:** GA4 via Analyzify, Shoplift A/B testing; **Forms:** Hulk Form
  Builder (B2B, wholesale, franchise, ambassador)
- **Loyalty:** in-store POS points program (1 pt / $2.50, 100 pts = free meal);
  five tier products (Bronze/Silver/Gold/Platinum/Ideal) exist in the catalog
  but are not yet a published program
- The full catalog of pages, programs, and data is in `CATALOG.md`.

## Mapping mock → production

| App capability (mock today) | Production implementation |
| --- | --- |
| `getMeals` / `getCollections` | Shopify Storefront API (GraphQL) `products` / `collections`; the tag conventions already in use (`label:*`, allergens, `new:MM-DD-YYYY`, `best-seller`, `swap:N`) drive the same filters — the seed pipeline's transform is the spec |
| Macro data | Move macros from label images into Shopify **metafields** (one-time backfill; our vision-extracted `nutrition.json` is the starting dataset) so the app and site render them natively |
| Cart + one-time checkout | Their existing `api.idealnutritionnow.com` checkout flow (same API the website's Vue order app calls), or Storefront API Cart + Shopify Checkout Sheet Kit for native Apple Pay / Google Pay |
| Subscription box | Recharge via their existing endpoints: `/subscriptions/{id}/update-allergens`, `update-address`, `POST /account/skip-request`, `POST /account/cancellation-request` — already built for the website |
| Pickup dates | `GET shop/locations` on their API already returns per-store pickup dates; `shop/delivery-limits` returns per-date slot capacity (sold-out thresholds included) |
| Delivery ZIP check | Their live zone data (mirrored in `src/data/zones.json`); the site currently validates client-side and logs to `reports.idealnutritionnow.com/api/zip-code` |
| Rewards balance/redemption | POS loyalty program integration (enrolled at retail checkout today); the app extends it online — tier products already exist in their catalog when they launch tiers |
| Push notifications | Expo Push (APNs + FCM) triggered by Shopify order webhooks + Klaviyo events (menu drop, swap deadline); deep links already wired (`href` on every notification) |
| Order tracking timeline | Shopify order + fulfillment webhooks feeding the same `OrderStatus` model; they already text customers on delivery completion |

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
