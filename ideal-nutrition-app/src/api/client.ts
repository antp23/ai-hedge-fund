/**
 * API boundary for the Ideal Nutrition app.
 *
 * Every screen talks to this interface only. The MVP ships with a local
 * mock implementation seeded from the live idealnutritionnow.com catalog;
 * production swaps in a client backed by the Shopify Storefront API +
 * subscription/loyalty apps without changing any UI code.
 */
import type {
  Account,
  AppNotification,
  CartLine,
  CompanyInfo,
  DeliveryZone,
  Faq,
  FulfillmentMethod,
  Meal,
  MenuCollection,
  Order,
  PickupSlot,
  RewardsProgram,
  StoreLocation,
  Subscription,
  SubscriptionPlan,
} from '../types';

export interface PlaceOrderInput {
  lines: CartLine[];
  kind: 'one-time' | 'subscription';
  method: FulfillmentMethod;
  locationId?: string;
  pickupSlotId?: string;
  deliveryAddress?: { street: string; city: string; zip: string };
  redeemPoints?: number;
  planId?: string;
}

export interface OrderQuote {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  pointsDiscount: number;
  /** Points deducted for the applied redemption (0 if none). */
  pointsSpent: number;
  total: number;
  pointsToEarn: number;
}

export interface ApiClient {
  getMeals(): Promise<Meal[]>;
  getMeal(handle: string): Promise<Meal | null>;
  getCollections(): Promise<MenuCollection[]>;
  getLocations(): Promise<StoreLocation[]>;
  getDeliveryZones(): Promise<DeliveryZone[]>;
  /** Returns the zone serving a zip, or null when out of range. */
  checkZip(zip: string): Promise<DeliveryZone | null>;
  getPickupSlots(locationId: string): Promise<PickupSlot[]>;
  getSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getRewardsProgram(): Promise<RewardsProgram>;
  getFaqs(): Promise<Faq[]>;
  getCompanyInfo(): Promise<CompanyInfo>;

  getAccount(): Promise<Account>;
  updateAccount(patch: Partial<Account>): Promise<Account>;

  quoteOrder(input: PlaceOrderInput): Promise<OrderQuote>;
  placeOrder(input: PlaceOrderInput): Promise<Order>;
  getOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | null>;

  getSubscription(): Promise<Subscription | null>;
  startSubscription(input: PlaceOrderInput): Promise<Subscription>;
  updateSubscription(patch: Partial<Subscription>): Promise<Subscription>;

  getNotifications(): Promise<AppNotification[]>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
}

let client: ApiClient | null = null;

export function setApiClient(c: ApiClient): void {
  client = c;
}

export function api(): ApiClient {
  if (!client) {
    throw new Error('ApiClient not initialized — call setApiClient() at app start.');
  }
  return client;
}
