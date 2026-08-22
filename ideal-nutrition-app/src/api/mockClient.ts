/**
 * Local mock backend seeded from the live idealnutritionnow.com catalog.
 *
 * Simulates the full commerce loop — quotes, orders, pickup slots,
 * subscriptions, loyalty points, notifications — with state persisted to
 * AsyncStorage so the demo survives app restarts. Orders auto-advance
 * through their status timeline in real time so "track my order" feels live.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  Account,
  AppNotification,
  CompanyInfo,
  DeliveryZone,
  Faq,
  Meal,
  MenuCollection,
  Order,
  OrderStatus,
  PickupSlot,
  RewardsProgram,
  StoreLocation,
  Subscription,
  SubscriptionPlan,
} from '../types';
import type { ApiClient, OrderQuote, PlaceOrderInput } from './client';

import collectionsSeed from '../data/collections.json';
import companySeed from '../data/company.json';
import faqsSeed from '../data/faqs.json';
import locationsSeed from '../data/locations.json';
import mealsSeed from '../data/meals.json';
import plansSeed from '../data/plans.json';
import rewardsSeed from '../data/rewards.json';
import zonesSeed from '../data/zones.json';

const STORAGE_KEY = 'ideal-nutrition-mock-state-v1';
const LATENCY_MS = 120;

const meals = mealsSeed as unknown as Meal[];
const collections = collectionsSeed as unknown as MenuCollection[];
const locations = locationsSeed as unknown as StoreLocation[];
const zones = zonesSeed as unknown as DeliveryZone[];
const plans = plansSeed as unknown as SubscriptionPlan[];
const rewards = rewardsSeed as unknown as RewardsProgram;
const faqs = faqsSeed as unknown as Faq[];
const company = companySeed as unknown as CompanyInfo;

interface MockState {
  account: Account;
  orders: Order[];
  subscription: Subscription | null;
  notifications: AppNotification[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const uid = () => Math.random().toString(36).slice(2, 10);

function isoDaysFromNow(days: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function defaultAccount(): Account {
  return {
    id: 'demo-account',
    firstName: 'Alex',
    lastName: 'Rivera',
    email: 'alex@example.com',
    phone: '(561) 555-0192',
    points: 240,
    lifetimePoints: 620,
    tierId: rewards.tiers[2]?.id ?? rewards.tiers[0]?.id ?? 'base',
    referralCode: 'ALEX-IDEAL',
    defaultZip: '33401',
    favoriteMealIds: [],
  };
}

function seedNotifications(): AppNotification[] {
  const now = Date.now();
  const at = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString();
  const newMeals = meals.filter((m) => m.newAsOf).slice(0, 3);
  const list: AppNotification[] = [
    {
      id: uid(),
      kind: 'menu-drop',
      title: 'New menu just dropped 🍽️',
      body: newMeals.length
        ? `This week: ${newMeals.map((m) => m.displayTitle).join(' · ')}`
        : 'Fresh meals rotate onto the menu every week.',
      at: at(60),
      read: false,
      href: '/menu',
    },
    {
      id: uid(),
      kind: 'rewards',
      title: 'You earned points',
      body: 'Your last order added points toward your next reward.',
      at: at(60 * 26),
      read: false,
      href: '/(tabs)/rewards',
    },
    {
      id: uid(),
      kind: 'subscription',
      title: 'Swap deadline reminder',
      body: 'Customize next week’s box before Thursday 11:59 PM.',
      at: at(60 * 49),
      read: true,
      href: '/subscription',
    },
  ];
  return list;
}

function initialState(): MockState {
  return {
    account: defaultAccount(),
    orders: [],
    subscription: null,
    notifications: seedNotifications(),
  };
}

/** Minutes after placement at which each status begins (demo pacing). */
const STATUS_PACE: { status: OrderStatus; afterMin: number }[] = [
  { status: 'placed', afterMin: 0 },
  { status: 'preparing', afterMin: 2 },
  { status: 'ready-for-pickup', afterMin: 6 },
  { status: 'completed', afterMin: 90 },
];

function advanceOrder(order: Order): Order {
  if (order.status === 'cancelled' || order.status === 'completed') return order;
  const elapsedMin = (Date.now() - new Date(order.placedAt).getTime()) / 60_000;
  const pace = STATUS_PACE.map((s) =>
    s.status === 'ready-for-pickup' && order.method === 'delivery'
      ? { ...s, status: 'out-for-delivery' as OrderStatus }
      : s,
  );
  const reached = pace.filter((s) => elapsedMin >= s.afterMin);
  const target = reached[reached.length - 1];
  if (!target || target.status === order.status) return order;
  const timeline = pace
    .filter((s) => elapsedMin >= s.afterMin)
    .map((s) => ({
      status: s.status,
      at: new Date(new Date(order.placedAt).getTime() + s.afterMin * 60_000).toISOString(),
    }));
  return { ...order, status: target.status, timeline };
}

function earnRateFor(account: Account): number {
  const tier = rewards.tiers.find((t) => t.id === account.tierId);
  return tier?.earnRate ?? 1;
}

function recomputeTier(account: Account): Account {
  if (!rewards.tiers.length) return account;
  const sorted = [...rewards.tiers].sort((a, b) => a.threshold - b.threshold);
  let current = sorted[0];
  for (const t of sorted) {
    if (account.lifetimePoints >= t.threshold) current = t;
  }
  return { ...account, tierId: current.id };
}

export class MockApiClient implements ApiClient {
  private state: MockState | null = null;
  private loading: Promise<MockState> | null = null;

  private async load(): Promise<MockState> {
    if (this.state) return this.state;
    if (!this.loading) {
      this.loading = (async () => {
        try {
          const raw = await AsyncStorage.getItem(STORAGE_KEY);
          this.state = raw ? (JSON.parse(raw) as MockState) : initialState();
        } catch {
          this.state = initialState();
        }
        return this.state;
      })();
    }
    return this.loading;
  }

  private async save(): Promise<void> {
    if (!this.state) return;
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // demo persistence is best-effort
    }
  }

  private pushNotification(n: Omit<AppNotification, 'id' | 'at' | 'read'>): void {
    if (!this.state) return;
    // Replace (never mutate) the array so store equality checks see the change.
    this.state.notifications = [
      { ...n, id: uid(), at: new Date().toISOString(), read: false },
      ...this.state.notifications,
    ];
  }

  // ---- Catalog ----------------------------------------------------------

  async getMeals(): Promise<Meal[]> {
    await sleep(LATENCY_MS);
    return meals;
  }

  async getMeal(handle: string): Promise<Meal | null> {
    await sleep(LATENCY_MS);
    return meals.find((m) => m.handle === handle) ?? null;
  }

  async getCollections(): Promise<MenuCollection[]> {
    return collections;
  }

  async getLocations(): Promise<StoreLocation[]> {
    await sleep(LATENCY_MS);
    return locations;
  }

  async getDeliveryZones(): Promise<DeliveryZone[]> {
    return zones;
  }

  async checkZip(zip: string): Promise<DeliveryZone | null> {
    await sleep(LATENCY_MS);
    const clean = zip.trim().slice(0, 5);
    // Some ZIPs appear in multiple zones (per the live data); merge their
    // delivery days so the user sees every day their address is served.
    const matches = zones.filter((z) => z.zips.includes(clean));
    if (matches.length === 0) return null;
    if (matches.length === 1) return matches[0];
    const dayOrder = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const days = [...new Set(matches.flatMap((z) => z.deliveryDays))].sort(
      (a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b),
    );
    return { ...matches[0], deliveryDays: days };
  }

  async getPickupSlots(locationId: string): Promise<PickupSlot[]> {
    await sleep(LATENCY_MS);
    const location = locations.find((l) => l.id === locationId);
    // Mirrors the live model: each store offers reserved pickup only on the
    // weekdays its availability API lists, during that day's store hours.
    if (!location || location.pickupDays.length === 0) return [];
    const hoursFor = (weekday: string) => {
      const label =
        weekday === 'Sat' ? 'Saturday' : weekday === 'Sun' ? 'Sunday' : 'Mon–Fri';
      return (
        location.hours.find((h) => h.days === label) ?? location.hours[0] ?? null
      );
    };
    const slots: PickupSlot[] = [];
    for (let offset = 1; offset <= 14 && slots.length < 6; offset++) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
      if (!location.pickupDays.includes(weekday)) continue;
      const hours = hoursFor(weekday);
      slots.push({
        id: `${locationId}-${d.toISOString().slice(0, 10)}`,
        locationId,
        date: d.toISOString().slice(0, 10),
        window: hours ? `${hours.open} – ${hours.close}` : 'Store hours',
        // Orders close ~2 days before a pickup date on the live site.
        available: offset >= 2,
      });
    }
    return slots;
  }

  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return plans;
  }

  async getRewardsProgram(): Promise<RewardsProgram> {
    return rewards;
  }

  async getFaqs(): Promise<Faq[]> {
    return faqs;
  }

  async getCompanyInfo(): Promise<CompanyInfo> {
    return company;
  }

  // ---- Account ----------------------------------------------------------

  async getAccount(): Promise<Account> {
    const s = await this.load();
    return s.account;
  }

  async updateAccount(patch: Partial<Account>): Promise<Account> {
    const s = await this.load();
    s.account = recomputeTier({ ...s.account, ...patch });
    await this.save();
    return s.account;
  }

  // ---- Ordering ---------------------------------------------------------

  private priceLines(input: PlaceOrderInput): number {
    return input.lines.reduce((sum, line) => {
      const meal = meals.find((m) => m.id === line.mealId);
      return sum + (meal ? meal.price * line.quantity : 0);
    }, 0);
  }

  async quoteOrder(input: PlaceOrderInput): Promise<OrderQuote> {
    const s = await this.load();
    const subtotal = this.priceLines(input);
    const plan = plans.find((p) => p.id === input.planId);
    const discount =
      input.kind === 'subscription' && plan ? subtotal * plan.discount : 0;

    let deliveryFee = 0;
    if (input.method === 'delivery') {
      // Live site: subscriptions ship free; one-time delivery is charged at
      // checkout via Shopify rates (amount not published — $9.99 demo value).
      const freeBySubscription =
        input.kind === 'subscription' && (plan?.freeDelivery ?? true);
      // Tier-preview perk: Platinum and Ideal members ship one-time orders free.
      const tierIndex = rewards.tiers.findIndex((t) => t.id === s.account.tierId);
      const platinumIndex = rewards.tiers.findIndex((t) => t.id === 'platinum');
      const freeByTier =
        platinumIndex >= 0 && tierIndex >= platinumIndex;
      deliveryFee = freeBySubscription || freeByTier ? 0 : 9.99;
    }

    const redeemable = Math.min(input.redeemPoints ?? 0, s.account.points);
    const redemption = [...rewards.redemptions]
      .sort((a, b) => b.points - a.points)
      .find((r) => r.points <= redeemable);
    const pointsDiscount = redemption ? redemption.amountOff : 0;
    const pointsSpent = redemption ? redemption.points : 0;

    const total = Math.max(0, subtotal - discount - pointsDiscount + deliveryFee);
    const pointsToEarn = Math.floor(total * earnRateFor(s.account));
    return {
      subtotal,
      discount,
      deliveryFee,
      pointsDiscount,
      pointsSpent,
      total,
      pointsToEarn,
    };
  }

  async placeOrder(input: PlaceOrderInput): Promise<Order> {
    const s = await this.load();
    const quote = await this.quoteOrder(input);
    await sleep(LATENCY_MS * 3);

    let pickupSlot: PickupSlot | null = null;
    if (input.method === 'pickup' && input.locationId && input.pickupSlotId) {
      const slots = await this.getPickupSlots(input.locationId);
      pickupSlot = slots.find((sl) => sl.id === input.pickupSlotId) ?? null;
    }

    const now = new Date().toISOString();
    const order: Order = {
      id: `IN-${Date.now().toString(36).toUpperCase()}`,
      kind: input.kind,
      lines: input.lines,
      subtotal: quote.subtotal,
      discount: quote.discount + quote.pointsDiscount,
      deliveryFee: quote.deliveryFee,
      total: quote.total,
      pointsEarned: quote.pointsToEarn,
      method: input.method,
      locationId: input.locationId ?? null,
      pickupSlot,
      deliveryAddress: input.deliveryAddress ?? null,
      status: 'placed',
      timeline: [{ status: 'placed', at: now }],
      placedAt: now,
    };
    s.orders.unshift(order);

    if (quote.pointsSpent > 0) {
      s.account.points = Math.max(0, s.account.points - quote.pointsSpent);
    }
    s.account.points += quote.pointsToEarn;
    s.account.lifetimePoints += quote.pointsToEarn;
    s.account = recomputeTier(s.account);

    this.pushNotification({
      kind: 'order',
      title: 'Order confirmed ✅',
      body:
        input.method === 'pickup'
          ? `Order ${order.id} confirmed. We'll let you know when it's ready for pickup.`
          : `Order ${order.id} confirmed. We'll let you know when it's out for delivery.`,
      href: `/order/${order.id}`,
    });

    await this.save();
    return order;
  }

  async getOrders(): Promise<Order[]> {
    const s = await this.load();
    let changed = false;
    s.orders = s.orders.map((o) => {
      const advanced = advanceOrder(o);
      if (advanced !== o) {
        changed = true;
        if (
          advanced.status === 'ready-for-pickup' ||
          advanced.status === 'out-for-delivery'
        ) {
          this.pushNotification({
            kind: 'order',
            title:
              advanced.status === 'ready-for-pickup'
                ? 'Your order is ready for pickup 🛍️'
                : 'Your order is out for delivery 🚚',
            body: `Order ${advanced.id} — ${
              advanced.status === 'ready-for-pickup'
                ? 'see you soon!'
                : 'fresh meals headed your way.'
            }`,
            href: `/order/${advanced.id}`,
          });
        }
      }
      return advanced;
    });
    if (changed) await this.save();
    return [...s.orders];
  }

  async getOrder(id: string): Promise<Order | null> {
    const orders = await this.getOrders();
    return orders.find((o) => o.id === id) ?? null;
  }

  // ---- Subscription -----------------------------------------------------

  async getSubscription(): Promise<Subscription | null> {
    const s = await this.load();
    return s.subscription;
  }

  async startSubscription(input: PlaceOrderInput): Promise<Subscription> {
    const s = await this.load();
    const sub: Subscription = {
      id: `SUB-${Date.now().toString(36).toUpperCase()}`,
      planId: input.planId ?? plans[0]?.id ?? 'plan',
      status: 'active',
      method: input.method,
      locationId: input.locationId ?? null,
      deliveryZip: input.deliveryAddress?.zip ?? null,
      selections: input.lines,
      nextBillingDate: isoDaysFromNow(7),
      nextDeliveryDate: isoDaysFromNow(9),
      weeksActive: 0,
    };
    s.subscription = sub;
    this.pushNotification({
      kind: 'subscription',
      title: 'Subscription started 🎉',
      body: 'Your weekly box is set. Swap meals any week before the Thursday cutoff.',
      href: '/subscription',
    });
    await this.save();
    return sub;
  }

  async updateSubscription(patch: Partial<Subscription>): Promise<Subscription> {
    const s = await this.load();
    if (!s.subscription) throw new Error('No active subscription');
    s.subscription = { ...s.subscription, ...patch };
    await this.save();
    return s.subscription;
  }

  // ---- Notifications ----------------------------------------------------

  async getNotifications(): Promise<AppNotification[]> {
    const s = await this.load();
    return [...s.notifications];
  }

  async markNotificationRead(id: string): Promise<void> {
    const s = await this.load();
    const n = s.notifications.find((x) => x.id === id);
    if (n) {
      n.read = true;
      await this.save();
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    const s = await this.load();
    s.notifications.forEach((n) => (n.read = true));
    await this.save();
  }

  /** Demo helper: wipe persisted state back to the seeded experience. */
  async resetDemo(): Promise<void> {
    this.state = initialState();
    this.loading = Promise.resolve(this.state);
    await this.save();
  }
}
