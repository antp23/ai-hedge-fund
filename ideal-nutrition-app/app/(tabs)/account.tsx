import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge, Card, Divider, Row } from '@/src/components/ui';
import { useSession } from '@/src/store/sessionStore';
import { theme } from '@/src/theme/theme';
import type { Order } from '@/src/types';

const STATUS_LABEL: Record<string, string> = {
  placed: 'Placed',
  preparing: 'Preparing',
  'ready-for-pickup': 'Ready for pickup',
  'out-for-delivery': 'Out for delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export default function AccountScreen() {
  const account = useSession((s) => s.account);
  const orders = useSession((s) => s.orders);
  const subscription = useSession((s) => s.subscription);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Account</Text>

        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {account ? account.firstName[0] + account.lastName[0] : '–'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={theme.text.title}>
              {account ? `${account.firstName} ${account.lastName}` : 'Guest'}
            </Text>
            <Text style={styles.muted}>{account?.email}</Text>
            <Text style={styles.muted}>{account?.phone}</Text>
          </View>
        </Card>

        <Card style={{ marginTop: theme.spacing(3) }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={theme.text.heading}>Weekly subscription</Text>
            {subscription ? (
              <Badge
                label={
                  subscription.status === 'active'
                    ? 'Active'
                    : subscription.status === 'paused'
                      ? 'Paused'
                      : 'Cancelled'
                }
                tone={subscription.status === 'active' ? 'green' : 'neutral'}
              />
            ) : (
              <Badge label="Not started" tone="neutral" />
            )}
          </Row>
          <Text style={[styles.muted, { marginTop: 4 }]}>
            {subscription
              ? `Next box: ${new Date(subscription.nextDeliveryDate).toLocaleDateString()}`
              : 'Subscribe from your cart to save on every box.'}
          </Text>
          <Pressable onPress={() => router.push('/subscription')}>
            <Text style={styles.link}>
              {subscription ? 'Manage subscription →' : 'Learn more →'}
            </Text>
          </Pressable>
        </Card>

        <Text style={styles.section}>Order history</Text>
        {orders.length === 0 ? (
          <Card>
            <Text style={styles.muted}>No orders yet — your history lives here.</Text>
          </Card>
        ) : (
          <View style={{ gap: theme.spacing(2) }}>
            {orders.slice(0, 10).map((o: Order) => (
              <Pressable key={o.id} onPress={() => router.push(`/order/${o.id}`)}>
                <Card style={styles.orderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={theme.text.heading}>{o.id}</Text>
                    <Text style={styles.muted}>
                      {new Date(o.placedAt).toLocaleDateString()} ·{' '}
                      {o.lines.reduce((n, l) => n + l.quantity, 0)} items · $
                      {o.total.toFixed(2)}
                    </Text>
                  </View>
                  <Badge
                    label={STATUS_LABEL[o.status] ?? o.status}
                    tone={
                      o.status === 'completed'
                        ? 'neutral'
                        : o.status === 'cancelled'
                          ? 'neutral'
                          : 'mint'
                    }
                  />
                </Card>
              </Pressable>
            ))}
          </View>
        )}

        <Text style={styles.section}>More</Text>
        <Card>
          <MenuLink label="📍  Store locations & delivery areas" href="/locations" />
          <Divider />
          <MenuLink label="🔔  Notifications" href="/notifications" />
          <Divider />
          <MenuLink label="❓  FAQs & food safety" href="/faqs" />
        </Card>
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuLink({ label, href }: { label: string; href: string }) {
  return (
    <Pressable onPress={() => router.push(href as never)}>
      <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
        <Text style={[theme.text.body, { color: theme.colors.text }]}>{label}</Text>
        <Text style={{ color: theme.colors.textFaint }}>›</Text>
      </Row>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  title: { ...theme.text.hero, color: theme.colors.text, marginBottom: theme.spacing(3) },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing(3) },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  muted: { ...theme.text.caption, color: theme.colors.textMuted },
  link: { ...theme.text.label, color: theme.colors.primary, marginTop: theme.spacing(2) },
  section: {
    ...theme.text.title,
    color: theme.colors.text,
    marginTop: theme.spacing(6),
    marginBottom: theme.spacing(2.5),
  },
  orderRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing(2) },
});
