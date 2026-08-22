/**
 * Server-mirrored state: account, orders, subscription, notifications.
 * All mutations flow through the ApiClient so swapping the mock for a real
 * backend keeps this store unchanged.
 */
import { create } from 'zustand';

import { api } from '../api/client';
import type {
  Account,
  AppNotification,
  Order,
  Subscription,
} from '../types';

interface SessionState {
  account: Account | null;
  orders: Order[];
  subscription: Subscription | null;
  notifications: AppNotification[];
  hydrated: boolean;

  refresh: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  toggleFavorite: (mealId: string) => Promise<void>;
}

export const useSession = create<SessionState>((set, get) => ({
  account: null,
  orders: [],
  subscription: null,
  notifications: [],
  hydrated: false,

  refresh: async () => {
    const [account, orders, subscription, notifications] = await Promise.all([
      api().getAccount(),
      api().getOrders(),
      api().getSubscription(),
      api().getNotifications(),
    ]);
    set({ account, orders, subscription, notifications, hydrated: true });
  },

  refreshOrders: async () => {
    const [orders, notifications, account] = await Promise.all([
      api().getOrders(),
      api().getNotifications(),
      api().getAccount(),
    ]);
    set({ orders, notifications, account });
  },

  refreshNotifications: async () => {
    set({ notifications: await api().getNotifications() });
  },

  markNotificationRead: async (id) => {
    await api().markNotificationRead(id);
    set({
      notifications: get().notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    });
  },

  markAllRead: async () => {
    await api().markAllNotificationsRead();
    set({
      notifications: get().notifications.map((n) => ({ ...n, read: true })),
    });
  },

  toggleFavorite: async (mealId) => {
    const account = get().account;
    if (!account) return;
    const favorites = account.favoriteMealIds.includes(mealId)
      ? account.favoriteMealIds.filter((id) => id !== mealId)
      : [...account.favoriteMealIds, mealId];
    const updated = await api().updateAccount({ favoriteMealIds: favorites });
    set({ account: updated });
  },
}));

export const selectUnreadCount = (s: SessionState): number =>
  s.notifications.filter((n) => !n.read).length;
