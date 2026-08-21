import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CartLine, FulfillmentMethod, OrderKind } from '../types';

interface CartState {
  lines: CartLine[];
  kind: OrderKind;
  planId: string | null;
  method: FulfillmentMethod;
  locationId: string | null;
  pickupSlotId: string | null;
  deliveryAddress: { street: string; city: string; zip: string } | null;
  redeemPoints: number;

  add: (mealId: string, qty?: number) => void;
  remove: (mealId: string) => void;
  setQuantity: (mealId: string, qty: number) => void;
  clear: () => void;
  setKind: (kind: OrderKind) => void;
  setPlan: (planId: string | null) => void;
  setMethod: (method: FulfillmentMethod) => void;
  setLocation: (locationId: string | null) => void;
  setPickupSlot: (slotId: string | null) => void;
  setDeliveryAddress: (a: CartState['deliveryAddress']) => void;
  setRedeemPoints: (points: number) => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
  lines: [],
  kind: 'one-time',
  planId: null,
  method: 'pickup',
  locationId: null,
  pickupSlotId: null,
  deliveryAddress: null,
  redeemPoints: 0,

  add: (mealId, qty = 1) =>
    set((s) => {
      const existing = s.lines.find((l) => l.mealId === mealId);
      if (existing) {
        return {
          lines: s.lines.map((l) =>
            l.mealId === mealId ? { ...l, quantity: l.quantity + qty } : l,
          ),
        };
      }
      return { lines: [...s.lines, { mealId, quantity: qty }] };
    }),

  remove: (mealId) =>
    set((s) => ({ lines: s.lines.filter((l) => l.mealId !== mealId) })),

  setQuantity: (mealId, qty) =>
    set((s) => ({
      lines:
        qty <= 0
          ? s.lines.filter((l) => l.mealId !== mealId)
          : s.lines.map((l) => (l.mealId === mealId ? { ...l, quantity: qty } : l)),
    })),

  clear: () =>
    set({
      lines: [],
      kind: 'one-time',
      planId: null,
      pickupSlotId: null,
      redeemPoints: 0,
    }),

  setKind: (kind) => set({ kind }),
  setPlan: (planId) => set({ planId }),
  setMethod: (method) => set({ method, pickupSlotId: null }),
  setLocation: (locationId) => set({ locationId, pickupSlotId: null }),
  setPickupSlot: (pickupSlotId) => set({ pickupSlotId }),
  setDeliveryAddress: (deliveryAddress) => set({ deliveryAddress }),
  setRedeemPoints: (redeemPoints) => set({ redeemPoints }),
    }),
    {
      name: 'ideal-nutrition-cart-v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export const selectCartCount = (s: CartState): number =>
  s.lines.reduce((n, l) => n + l.quantity, 0);
