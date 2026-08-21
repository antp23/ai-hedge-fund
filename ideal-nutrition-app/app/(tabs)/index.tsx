import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MealCard } from '@/src/components/MealCard';
import { Card, SectionHeader } from '@/src/components/ui';
import { api } from '@/src/api/client';
import { selectUnreadCount, useSession } from '@/src/store/sessionStore';
import { categoryMeta, theme } from '@/src/theme/theme';
import type { Meal } from '@/src/types';

const STATUS_COPY: Record<string, string> = {
  placed: 'Order received',
  preparing: 'Being prepared',
  'ready-for-pickup': 'Ready for pickup',
  'out-for-delivery': 'Out for delivery',
};

export default function HomeScreen() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const account = useSession((s) => s.account);
  const orders = useSession((s) => s.orders);
  const unread = useSession(selectUnreadCount);
  const refreshOrders = useSession((s) => s.refreshOrders);

  useEffect(() => {
    api().getMeals().then(setMeals);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([api().getMeals().then(setMeals), refreshOrders()]);
    setRefreshing(false);
  };

  const newThisWeek = useMemo(
    () =>
      [...meals]
        .filter((m) => m.newAsOf)
        .sort((a, b) => (b.newAsOf ?? '').localeCompare(a.newAsOf ?? ''))
        .slice(0, 8),
    [meals],
  );
  const bestSellers = useMemo(
    () => meals.filter((m) => m.bestSeller).slice(0, 8),
    [meals],
  );
  const activeOrder = orders.find(
    (o) => o.status !== 'completed' && o.status !== 'cancelled',
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.hello}>
              {account ? `Hi ${account.firstName} 👋` : 'Welcome'}
            </Text>
            <Text style={styles.tagline}>Fresh, never frozen. Chef-crafted.</Text>
          </View>
          <Pressable
            onPress={() => router.push('/notifications')}
            style={styles.bell}
            hitSlop={8}
          >
            <SymbolView
              name={{ ios: 'bell.fill', android: 'notifications', web: 'notifications' }}
              tintColor={theme.colors.primary}
              size={22}
            />
            {unread > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {activeOrder ? (
          <Pressable onPress={() => router.push(`/order/${activeOrder.id}`)}>
            <Card style={styles.orderCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderCardTitle}>
                  {STATUS_COPY[activeOrder.status] ?? activeOrder.status}
                </Text>
                <Text style={styles.orderCardBody}>
                  Order {activeOrder.id} ·{' '}
                  {activeOrder.method === 'pickup' ? 'Pickup' : 'Delivery'} — tap to
                  track
                </Text>
              </View>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                tintColor={theme.colors.primary}
                size={18}
              />
            </Card>
          </Pressable>
        ) : null}

        <View style={styles.quickRow}>
          <QuickAction
            emoji="🍽️"
            label="Browse Menu"
            onPress={() => router.push('/(tabs)/menu')}
          />
          <QuickAction
            emoji="📦"
            label="Weekly Box"
            onPress={() => router.push('/subscription')}
          />
          <QuickAction
            emoji="📍"
            label="Locations"
            onPress={() => router.push('/locations')}
          />
        </View>

        <SectionHeader
          title="New this week"
          action="See all"
          onAction={() =>
            router.push({ pathname: '/(tabs)/menu', params: { category: 'new' } })
          }
        />
        <FlatList
          horizontal
          data={newThisWeek}
          keyExtractor={(m) => m.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12 }}
          renderItem={({ item }) => (
            <View style={{ width: 200 }}>
              <MealCard meal={item} />
            </View>
          )}
        />

        <SectionHeader
          title="Best sellers"
          action="See all"
          onAction={() =>
            router.push({ pathname: '/(tabs)/menu', params: { category: 'all' } })
          }
        />
        <FlatList
          horizontal
          data={bestSellers}
          keyExtractor={(m) => m.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12 }}
          renderItem={({ item }) => (
            <View style={{ width: 200 }}>
              <MealCard meal={item} />
            </View>
          )}
        />

        <SectionHeader title="Shop by lifestyle" />
        <View style={styles.categoryGrid}>
          {Object.entries(categoryMeta).map(([key, meta]) => (
            <Pressable
              key={key}
              style={styles.categoryTile}
              onPress={() =>
                router.push({ pathname: '/(tabs)/menu', params: { category: key } })
              }
            >
              <Text style={{ fontSize: 22 }}>{meta.emoji}</Text>
              <Text style={styles.categoryLabel}>{meta.short}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function QuickAction({
  emoji,
  label,
  onPress,
}: {
  emoji: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.quickAction} onPress={onPress}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  container: { padding: theme.spacing(4) },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(4),
  },
  hello: { ...theme.text.hero, color: theme.colors.text },
  tagline: { ...theme.text.body, color: theme.colors.textMuted, marginTop: 2 },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: theme.colors.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.accentSoft,
    marginBottom: theme.spacing(3),
  },
  orderCardTitle: { ...theme.text.heading, color: theme.colors.text },
  orderCardBody: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 2 },
  quickRow: { flexDirection: 'row', gap: theme.spacing(2.5) },
  quickAction: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    paddingVertical: theme.spacing(3.5),
    gap: 4,
    ...theme.shadow.card,
  },
  quickActionLabel: { ...theme.text.label, color: theme.colors.text, fontSize: 12 },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(2.5),
  },
  categoryTile: {
    width: '31%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    paddingVertical: theme.spacing(4),
    gap: 4,
    ...theme.shadow.card,
  },
  categoryLabel: {
    ...theme.text.caption,
    color: theme.colors.text,
    textAlign: 'center',
  },
});
