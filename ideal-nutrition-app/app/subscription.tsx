import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/src/api/client';
import { Badge, Button, Card, Divider, Row } from '@/src/components/ui';
import { useSession } from '@/src/store/sessionStore';
import { theme } from '@/src/theme/theme';
import type { Meal, SubscriptionPlan } from '@/src/types';

export default function SubscriptionScreen() {
  const subscription = useSession((s) => s.subscription);
  const refresh = useSession((s) => s.refresh);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api().getSubscriptionPlans().then(setPlans);
    api().getMeals().then(setMeals);
  }, []);

  const mealById = useMemo(() => new Map(meals.map((m) => [m.id, m])), [meals]);
  const plan = plans.find((p) => p.id === subscription?.planId);

  const setStatus = async (status: 'active' | 'paused' | 'cancelled') => {
    setBusy(true);
    try {
      await api().updateSubscription({ status });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  if (!subscription) {
    return (
      <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
        <Text style={styles.h1}>Your weekly box</Text>
        <Text style={styles.lead}>
          Subscribe and save on every order — fresh meals on your schedule, with
          free delivery. Swap meals weekly, pause or skip anytime.
        </Text>
        <View style={{ gap: theme.spacing(2.5), marginTop: theme.spacing(4) }}>
          {plans.map((p) => (
            <Card key={p.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={theme.text.title}>{p.label}</Text>
                <Badge
                  label={p.freeDelivery ? 'Free delivery' : `${p.mealsPerWeek}+ meals`}
                  tone="green"
                />
              </Row>
              <Text style={styles.planBody}>{p.description}</Text>
            </Card>
          ))}
        </View>
        <Button
          label="Build your box from the menu →"
          onPress={() => router.push('/(tabs)/menu')}
          style={{ marginTop: theme.spacing(5) }}
        />
        <Text style={styles.note}>
          Add meals to your order and choose “Weekly subscription” in the cart.
        </Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.container}>
      <Card style={styles.statusCard}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={theme.text.title}>{plan?.label ?? 'Weekly box'}</Text>
          <Badge
            label={subscription.status === 'active' ? 'Active' : 'Paused'}
            tone={subscription.status === 'active' ? 'green' : 'neutral'}
          />
        </Row>
        <Text style={styles.meta}>
          Next billing: {new Date(subscription.nextBillingDate).toLocaleDateString()}
        </Text>
        <Text style={styles.meta}>
          Next box: {new Date(subscription.nextDeliveryDate).toLocaleDateString()} ·{' '}
          {subscription.method === 'pickup' ? 'Pickup' : 'Delivery'}
        </Text>
        <Text style={styles.cutoff}>
          ✏️ Swap meals or change your pickup/delivery day anytime. Orders
          process Friday 11 PM – Saturday 6 AM (subscriptions lock briefly).
        </Text>
      </Card>

      <Text style={styles.section}>Next box ({subscription.selections.reduce((n, l) => n + l.quantity, 0)} meals)</Text>
      <Card>
        {subscription.selections.map((line, i) => {
          const meal = mealById.get(line.mealId);
          return (
            <View key={line.mealId}>
              {i > 0 ? <Divider /> : null}
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[theme.text.body, { color: theme.colors.text, flex: 1 }]}>
                  {line.quantity} × {meal?.displayTitle ?? 'Meal'}
                </Text>
              </Row>
            </View>
          );
        })}
      </Card>
      <Button
        label="Swap meals for next week"
        variant="secondary"
        onPress={() => router.push('/(tabs)/menu')}
        style={{ marginTop: theme.spacing(3) }}
      />

      <Text style={styles.section}>Manage</Text>
      <View style={{ gap: theme.spacing(2) }}>
        {subscription.status !== 'active' ? (
          <Button
            label="Reactivate subscription"
            loading={busy}
            onPress={() => setStatus('active')}
          />
        ) : null}
        <Button
          label="Skip next delivery"
          variant="secondary"
          onPress={() => {
            const when = new Date(
              subscription.nextDeliveryDate,
            ).toLocaleDateString();
            Alert.alert(
              'Skip next delivery?',
              `By proceeding, you are skipping your delivery for ${when}.`,
              [
                { text: 'Keep it', style: 'cancel' },
                {
                  text: 'Skip',
                  onPress: async () => {
                    const next = new Date(subscription.nextDeliveryDate);
                    next.setDate(next.getDate() + 7);
                    const nextBilling = new Date(subscription.nextBillingDate);
                    nextBilling.setDate(nextBilling.getDate() + 7);
                    await api().updateSubscription({
                      nextDeliveryDate: next.toISOString(),
                      nextBillingDate: nextBilling.toISOString(),
                    });
                    await refresh();
                  },
                },
              ],
            );
          }}
        />
        <Button
          label="Cancel subscription"
          variant="danger"
          onPress={() =>
            Alert.alert(
              'Cancel subscription?',
              'No contracts — you can cancel anytime and restart whenever you like.',
              [
                { text: 'Keep Subscription', style: 'cancel' },
                {
                  text: 'Cancel Subscription',
                  style: 'destructive',
                  onPress: () => setStatus('cancelled'),
                },
              ],
            )
          }
        />
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  h1: { ...theme.text.hero, color: theme.colors.text },
  lead: {
    ...theme.text.body,
    color: theme.colors.textMuted,
    lineHeight: 22,
    marginTop: theme.spacing(2),
  },
  planBody: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 4 },
  note: {
    ...theme.text.caption,
    color: theme.colors.textFaint,
    textAlign: 'center',
    marginTop: theme.spacing(2),
  },
  statusCard: { backgroundColor: theme.colors.accentSoft },
  meta: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 4 },
  cutoff: { ...theme.text.label, color: theme.colors.primary, marginTop: theme.spacing(2) },
  section: {
    ...theme.text.title,
    color: theme.colors.text,
    marginTop: theme.spacing(5),
    marginBottom: theme.spacing(2.5),
  },
});
