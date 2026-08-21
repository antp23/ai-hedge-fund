import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '@/src/api/client';
import type { OrderQuote } from '@/src/api/client';
import { Button, Card, Chip, Divider, EmptyState, Row, Stepper } from '@/src/components/ui';
import { useCart } from '@/src/store/cartStore';
import { theme } from '@/src/theme/theme';
import type { Meal, SubscriptionPlan } from '@/src/types';

export default function CartScreen() {
  const cart = useCart();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [quote, setQuote] = useState<OrderQuote | null>(null);

  useEffect(() => {
    api().getMeals().then(setMeals);
    api().getSubscriptionPlans().then(setPlans);
  }, []);

  const mealById = useMemo(
    () => new Map(meals.map((m) => [m.id, m])),
    [meals],
  );
  const count = cart.lines.reduce((n, l) => n + l.quantity, 0);

  const activePlan = useMemo(() => {
    if (cart.kind !== 'subscription') return null;
    if (cart.planId) return plans.find((p) => p.id === cart.planId) ?? null;
    return null;
  }, [cart.kind, cart.planId, plans]);

  // Live model: local weekly subscription unlocks at 12 meals (16 if shipped).
  const minMeals = activePlan?.mealsPerWeek ?? 12;
  const subscriptionQualified = count >= minMeals;

  // Default to the local weekly plan when subscribing.
  useEffect(() => {
    if (cart.kind !== 'subscription' || plans.length === 0) return;
    const target = plans.find((p) => p.id === 'weekly-local') ?? plans[0];
    if (cart.planId !== target.id) cart.setPlan(target.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.kind, plans]);

  useEffect(() => {
    if (cart.lines.length === 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    api()
      .quoteOrder({
        lines: cart.lines,
        kind: cart.kind,
        method: cart.method,
        planId: cart.planId ?? undefined,
        redeemPoints: cart.redeemPoints,
      })
      .then((q) => {
        if (!cancelled) setQuote(q);
      });
    return () => {
      cancelled = true;
    };
  }, [cart.lines, cart.kind, cart.planId, cart.method, cart.redeemPoints]);

  if (cart.lines.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Text style={styles.title}>Your Order</Text>
        <EmptyState
          emoji="🛒"
          title="Your order is empty"
          body="Browse this week’s menu and add some meals."
        />
        <View style={{ paddingHorizontal: theme.spacing(4) }}>
          <Button label="Browse menu" onPress={() => router.push('/(tabs)/menu')} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={cart.lines}
        keyExtractor={(l) => l.mealId}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            <Text style={styles.title}>Your Order</Text>
            <Row style={{ gap: 8, marginBottom: theme.spacing(3) }}>
              <Chip
                label="One-time"
                selected={cart.kind === 'one-time'}
                onPress={() => cart.setKind('one-time')}
              />
              <Chip
                label="Weekly subscription"
                selected={cart.kind === 'subscription'}
                onPress={() => cart.setKind('subscription')}
              />
            </Row>
            {cart.kind === 'subscription' ? (
              <Card style={styles.planCard}>
                <Text style={styles.planTitle}>
                  {subscriptionQualified
                    ? '✅ You’ve qualified for subscription & free delivery'
                    : `${count}/${minMeals} meals · Add ${minMeals - count} more for subscription & free delivery`}
                </Text>
                <Text style={styles.planBody}>
                  {activePlan?.description ??
                    'Pick 12+ meals each week for free delivery. Swap meals anytime; skip or cancel whenever.'}
                </Text>
              </Card>
            ) : null}
          </>
        }
        renderItem={({ item }) => {
          const meal = mealById.get(item.mealId);
          if (!meal) return null;
          return (
            <Card style={styles.lineCard}>
              {meal.heroImage ? (
                <Image
                  source={{ uri: meal.heroImage }}
                  style={styles.lineImage}
                  contentFit="cover"
                />
              ) : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.lineTitle} numberOfLines={2}>
                  {meal.displayTitle}
                </Text>
                <Text style={styles.linePrice}>${meal.price.toFixed(2)}</Text>
              </View>
              <Stepper
                value={item.quantity}
                onChange={(v) => cart.setQuantity(item.mealId, v)}
              />
            </Card>
          );
        }}
        ListFooterComponent={
          quote ? (
            <Card style={{ marginTop: theme.spacing(3) }}>
              <SummaryRow label={`Subtotal (${count} items)`} value={quote.subtotal} />
              {quote.discount > 0 ? (
                <SummaryRow label="Subscription savings" value={-quote.discount} accent />
              ) : null}
              {quote.pointsDiscount > 0 ? (
                <SummaryRow label="Points redeemed" value={-quote.pointsDiscount} accent />
              ) : null}
              <Divider />
              <SummaryRow label="Total (before fulfillment)" value={quote.total} bold />
              <Text style={styles.pointsNote}>
                You’ll earn {quote.pointsToEarn} points with this order
              </Text>
              <Button
                label={
                  cart.kind === 'subscription' && !subscriptionQualified
                    ? `Add ${minMeals - count} more meals to subscribe`
                    : 'Choose pickup or delivery →'
                }
                disabled={cart.kind === 'subscription' && !subscriptionQualified}
                onPress={() => router.push('/checkout')}
                style={{ marginTop: theme.spacing(3) }}
              />
            </Card>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

function SummaryRow({
  label,
  value,
  bold,
  accent,
}: {
  label: string;
  value: number;
  bold?: boolean;
  accent?: boolean;
}) {
  return (
    <Row style={{ justifyContent: 'space-between', marginVertical: 3 }}>
      <Text
        style={[
          theme.text.body,
          { color: accent ? theme.colors.primary : theme.colors.textMuted },
          bold && { ...theme.text.heading, color: theme.colors.text },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          theme.text.body,
          { color: accent ? theme.colors.primary : theme.colors.text },
          bold && theme.text.heading,
        ]}
      >
        {value < 0 ? `−$${Math.abs(value).toFixed(2)}` : `$${value.toFixed(2)}`}
      </Text>
    </Row>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: theme.spacing(4), paddingBottom: theme.spacing(10) },
  title: { ...theme.text.hero, color: theme.colors.text, marginBottom: theme.spacing(3) },
  planCard: { backgroundColor: theme.colors.accentSoft, marginBottom: theme.spacing(3) },
  planTitle: { ...theme.text.heading, color: theme.colors.text },
  planBody: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 4, lineHeight: 18 },
  lineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
    marginBottom: theme.spacing(2.5),
    padding: theme.spacing(2.5),
  },
  lineImage: { width: 64, height: 64, borderRadius: theme.radius.md },
  lineTitle: { ...theme.text.label, color: theme.colors.text },
  linePrice: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 2 },
  pointsNote: {
    ...theme.text.caption,
    color: theme.colors.primary,
    marginTop: theme.spacing(2),
  },
});
