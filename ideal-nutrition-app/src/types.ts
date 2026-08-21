/**
 * Ideal Nutrition domain model.
 *
 * Mirrors the live idealnutritionnow.com Shopify catalog so the mock API can
 * be swapped for the Shopify Storefront API without touching the UI.
 */

export type MealCategory =
  | 'traditional'
  | 'keto'
  | 'paleo'
  | 'vegan-vegetarian'
  | 'breakfast'
  | 'comfort-cravings'
  | 'protein-by-the-oz'
  | 'parfaits'
  | 'juices';

export interface Macros {
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface Meal {
  id: string;
  /** Menu number as printed on the label, e.g. "10". Null for juices/parfaits. */
  menuNumber: string | null;
  handle: string;
  title: string;
  /** Title without the leading menu number. */
  displayTitle: string;
  description: string;
  ingredients: string | null;
  allergens: string[];
  category: MealCategory;
  dietTags: string[];
  glutenFree: boolean;
  nonGmo: boolean;
  bestSeller: boolean;
  /** ISO date the item joined the rotating menu, from `new:` tags. */
  newAsOf: string | null;
  price: number;
  macros: Macros;
  heroImage: string | null;
  images: string[];
}

export interface MenuCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  category: MealCategory | null;
}

export type LocationKind = 'store' | 'pickup-point' | 'delivery-area';

export interface StoreHours {
  days: string;
  open: string;
  close: string;
}

export interface StoreLocation {
  id: string;
  name: string;
  city: string;
  kind: LocationKind;
  address: string | null;
  phone: string | null;
  hours: StoreHours[];
  services: string[];
  /** Weekday codes (Sun/Mon/...) this store offers reserved online pickup. */
  pickupDays: string[];
  latitude: number | null;
  longitude: number | null;
  comingSoon: boolean;
}

export interface DeliveryZone {
  id: string;
  name: string;
  counties: string[];
  zips: string[];
  deliveryDays: string[];
  notes: string | null;
}

export interface SubscriptionPlan {
  id: string;
  /** Minimum meals per week to qualify (12 local / 16 carrier-shipped). */
  mealsPerWeek: number;
  label: string;
  /** Fractional item discount vs one-time. 0 on the live site — the
   * subscription benefit is free delivery, not cheaper meals. */
  discount: number;
  freeDelivery: boolean;
  description: string;
}

export interface RewardTier {
  id: string;
  name: string;
  /** Lifetime points required to reach the tier. */
  threshold: number;
  /** Points earned per $1 spent at this tier. */
  earnRate: number;
  perks: string[];
}

export interface RewardRedemption {
  id: string;
  points: number;
  label: string;
  /** Dollar value applied at checkout. */
  amountOff: number;
}

export interface RewardsProgram {
  earnRules: { action: string; points: number; unit: string }[];
  redemptions: RewardRedemption[];
  tiers: RewardTier[];
  referral: { give: string; get: string } | null;
}

export interface CartLine {
  mealId: string;
  quantity: number;
}

export type FulfillmentMethod = 'pickup' | 'delivery';

export interface PickupSlot {
  id: string;
  locationId: string;
  date: string; // ISO date
  window: string; // e.g. "10:00 AM – 12:00 PM"
  available: boolean;
}

export type OrderKind = 'one-time' | 'subscription';

export type OrderStatus =
  | 'placed'
  | 'preparing'
  | 'ready-for-pickup'
  | 'out-for-delivery'
  | 'completed'
  | 'cancelled';

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string; // ISO timestamp
}

export interface Order {
  id: string;
  kind: OrderKind;
  lines: CartLine[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  pointsEarned: number;
  method: FulfillmentMethod;
  locationId: string | null;
  pickupSlot: PickupSlot | null;
  deliveryAddress: { street: string; city: string; zip: string } | null;
  status: OrderStatus;
  timeline: OrderStatusEvent[];
  placedAt: string;
}

export interface Subscription {
  id: string;
  planId: string;
  status: 'active' | 'paused' | 'cancelled';
  method: FulfillmentMethod;
  locationId: string | null;
  deliveryZip: string | null;
  /** Meal handle -> quantity for next box. */
  selections: CartLine[];
  nextBillingDate: string;
  nextDeliveryDate: string;
  weeksActive: number;
}

export interface Account {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  points: number;
  lifetimePoints: number;
  tierId: string;
  referralCode: string;
  defaultZip: string | null;
  favoriteMealIds: string[];
}

export type NotificationKind =
  | 'order'
  | 'menu-drop'
  | 'subscription'
  | 'rewards'
  | 'promo';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  read: boolean;
  /** Optional deep link route, e.g. "/meal/10-crispy-italian-chicken". */
  href: string | null;
}

export interface Faq {
  question: string;
  answer: string;
  topic: string;
}

export interface CompanyInfo {
  founded: number;
  tagline: string;
  story: string;
  timeline: { year: string; event: string }[];
  foodSafety: string[];
  heatingInstructions: string | null;
  shelfLife: string | null;
}
