import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/src/api/client';
import { Button, Card, Divider, EmptyState, Row } from '@/src/components/ui';
import { useSession } from '@/src/store/sessionStore';
import { theme } from '@/src/theme/theme';
import type { Meal, Order, OrderStatus, StoreLocation } from '@/src/types';

const STEPS: { key: OrderStatus | 'fulfill'; label: string; emoji: string }[] = [
  { key: 'placed', label: 'Order received', emoji: '🧾' },
  { key: 'preparing', label: 'Preparing your meals', emoji: '👨‍🍳' },
  { key: 'fulfill', label: 'Ready / on the way', emoji: '📦' },
  { key: 'completed', label: 'Enjoy!', emoji: '😋' },
];

function stepIndex(status: OrderStatus): number {
  switch (status) {
    case 'placed':
      return 0;
    case 'preparing':
      return 1;
    case 'ready-for-pickup':
    case 'out-for-delivery':
      return 2;
    case 'completed':
      return 3;
    default:
      return 0;
  }
}

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [checked, setChecked] = useState(false);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const refreshOrders = useSession((s) => s.refreshOrders);

  useEffect(() => {
    api().getMeals().then(setMeals);
    api().getLocations().then(setLocations);
  }, []);

  // Poll while the order is live so the demo timeline visibly advances.
  useEffect(() => {
    if (!id) return;
    let active = true;
    let interval: ReturnType<typeof setInterval> | null = null;
    const stop = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
    const tick = async () => {
      const o = await api().getOrder(id);
      if (!active) return;
      setOrder(o);
      setChecked(true);
      if (!o || o.status === 'completed' || o.status === 'cancelled') stop();
    };
    tick();
    interval = setInterval(async () => {
      await tick();
      await refreshOrders();
    }, 15_000);
    return () => {
      active = false;
      stop();
    };
  }, [id, refreshOrders]);

  const mealById = useMemo(() => new Map(meals.map((m) => [m.id, m])), [meals]);

  if (!order) {
    return (
      <View style={styles.safe}>
        {checked ? (
          <View style={{ padding: theme.spacing(4) }}>
            <EmptyState
              emoji="🔎"
              title="Order not found"
              body="We couldn't find that order — it may be from a cleared demo session."
            />
            <Button label="Back home" onPress={() => router.replace('/(tabs)')} />
          </View>
        ) : null}
      </View>
    );
  }

  const location = locations.find((l) => l.id === order.locationId);
  const current = stepIndex(order.status);

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
      <Card style={styles.headerCard}>
        <Text style={styles.orderId}>Order {order.id}</Text>
        <Text style={styles.orderMeta}>
          {order.kind === 'subscription' ? 'Weekly subscription box' : 'One-time order'}{' '}
          · {order.method === 'pickup' ? 'Pickup' : 'Delivery'}
        </Text>
        {order.method === 'pickup' && location ? (
          <Text style={styles.orderMeta}>
            {location.name}
            {order.pickupSlot
              ? ` · ${order.pickupSlot.date} · ${order.pickupSlot.window}`
              : ''}
          </Text>
        ) : null}
        {order.method === 'delivery' && order.deliveryAddress ? (
          <Text style={styles.orderMeta}>
            {order.deliveryAddress.street}, {order.deliveryAddress.city}{' '}
            {order.deliveryAddress.zip}
          </Text>
        ) : null}
      </Card>

      <Card style={{ marginTop: theme.spacing(3) }}>
        {STEPS.map((step, i) => {
          const done = i <= current;
          const isCurrent = i === current;
          const label =
            step.key === 'fulfill'
              ? order.method === 'pickup'
                ? 'Ready for pickup'
                : 'Out for delivery'
              : step.label;
          return (
            <View key={step.key} style={styles.stepRow}>
              <View style={styles.stepRail}>
                <View
                  style={[
                    styles.stepDot,
                    done && { backgroundColor: theme.colors.primary },
                    isCurrent && styles.stepDotCurrent,
                  ]}
                >
                  <Text style={{ fontSize: 12 }}>{done ? step.emoji : ''}</Text>
                </View>
                {i < STEPS.length - 1 ? (
                  <View
                    style={[
                      styles.stepLine,
                      i < current && { backgroundColor: theme.colors.primary },
                    ]}
                  />
                ) : null}
              </View>
              <View style={{ flex: 1, paddingBottom: theme.spacing(4) }}>
                <Text
                  style={[
                    theme.text.heading,
                    { color: done ? theme.colors.text : theme.colors.textFaint },
                  ]}
                >
                  {label}
                </Text>
                {isCurrent && order.status !== 'completed' ? (
                  <Text style={styles.stepNow}>Happening now</Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </Card>

      <Card style={{ marginTop: theme.spacing(3) }}>
        <Text style={theme.text.heading}>Items</Text>
        {order.lines.map((line) => {
          const meal = mealById.get(line.mealId);
          return (
            <Row
              key={line.mealId}
              style={{ justifyContent: 'space-between', marginTop: theme.spacing(2) }}
            >
              <Text style={[theme.text.body, { color: theme.colors.text, flex: 1 }]}>
                {line.quantity} × {meal?.displayTitle ?? 'Meal'}
              </Text>
              <Text style={[theme.text.body, { color: theme.colors.textMuted }]}>
                ${((meal?.price ?? 0) * line.quantity).toFixed(2)}
              </Text>
            </Row>
          );
        })}
        <Divider />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={theme.text.heading}>Total</Text>
          <Text style={theme.text.heading}>${order.total.toFixed(2)}</Text>
        </Row>
        <Text style={styles.points}>
          +{order.pointsEarned} points earned 🎉
        </Text>
      </Card>

      <Button
        label="Back home"
        variant="secondary"
        onPress={() => router.replace('/(tabs)')}
        style={{ marginTop: theme.spacing(4) }}
      />
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  headerCard: { backgroundColor: theme.colors.accentSoft },
  orderId: { ...theme.text.title, color: theme.colors.text },
  orderMeta: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 3 },
  stepRow: { flexDirection: 'row', gap: theme.spacing(3) },
  stepRail: { alignItems: 'center', width: 28 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotCurrent: {
    borderWidth: 3,
    borderColor: theme.colors.accent,
  },
  stepLine: { flex: 1, width: 3, backgroundColor: theme.colors.border, marginVertical: 2 },
  stepNow: { ...theme.text.caption, color: theme.colors.primary, marginTop: 2 },
  points: { ...theme.text.label, color: theme.colors.primary, marginTop: theme.spacing(2) },
});
